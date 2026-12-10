# 0018 — Carga progresiva: rutas en trozos y bloques bajo demanda

- **Fecha:** 2026-12-10
- **Estado:** Aceptada

## Contexto

La web se empaquetaba en un solo archivo JavaScript de 1.132 kB (340,8 kB comprimido) que incluía todas las páginas públicas **y el panel /admin**. Un visitante del móvil descargaba y ejecutaba código del personal y de páginas que no abría, y Vite avisaba de que el trozo superaba los 500 kB. Además, la Inicio y la carta pintaban todos sus bloques de golpe, aunque la mayoría quedan fuera de la primera pantalla.

## Decisión

- **Una página, un trozo.** `PublicPageRoute` carga cada página pública con `React.lazy` y `Suspense`; mientras llega el código se pinta `PageSkeleton` (accesible: `role="status"`, `aria-busy`, texto solo para lectores de pantalla en `site.lazy.loading`, de/es; la animación respeta `prefers-reduced-motion`). La cabecera y el pie no cambian, así que la página no salta.
- **El panel /admin, aparte.** `AdminLayout`, `LoginPage` y todas las páginas del panel se cargan con `lazy` en `router.tsx`: el público no las descarga.
- **La Inicio sigue siendo eager.** Es la primera pantalla de la mayoría de las visitas; un trozo propio solo añadiría una petición al camino crítico (LCP). Sus bloques por debajo del pliegue se cargan con `LazySection`.
- **`LazySection` (`components/public/lazy-section.tsx`).** Monta sus hijos la primera vez que el bloque se acerca al viewport (`rootMargin` 400 px por defecto) y no los desmonta. Hasta entonces pinta un `fallback` o un hueco con `minHeight` para evitar saltos de maquetación (CLS). Sin `IntersectionObserver` monta enseguida, y si el hash de la URL apunta a su `id` también, para que los enlaces ancla aterricen en contenido real. No anima nada, así que no necesita reglas de movimiento.
- **Sin `manualChunks`.** El agrupado automático de Vite 8 (Rolldown) con los imports dinámicos basta: el trozo de entrada baja a 367 kB y comparte lo común (React, i18n, zod) en trozos propios. Forzar agrupaciones a mano arriesga cargar de más. `@react-pdf/renderer` no está en la web (el PDF lo genera la API), así que no hay nada que diferir.

## Resultado

| Medida                | Antes                    | Después                |
| --------------------- | ------------------------ | ---------------------- |
| Trozo de entrada (JS) | 1.132 kB / 340,8 kB gzip | 367 kB / 118,8 kB gzip |
| Aviso de >500 kB      | sí                       | no                     |

## Consecuencias

- La primera visita a una página descarga un trozo pequeño extra (se puede precargar si hiciera falta); las siguientes ya lo tienen en caché.
- Los tests que recorren rutas deben esperar con `findBy*` (el contenido llega de forma asíncrona).
- Todo bloque nuevo bajo el pliegue debería ir en `LazySection` con una altura reservada.
