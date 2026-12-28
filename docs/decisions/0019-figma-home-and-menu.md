# 0019 — Inicio y Carta desde el diseño de Figma

- **Fecha:** 2026-12-10 (registrada el 2026-12-28 a partir del código y del historial)
- **Estado:** Aceptada (reemplaza a 0016 y, en los bloques de Inicio, a 0015)

## Contexto

El usuario aportó un prototipo en Figma para Inicio y Speisekarte. Según la regla de diseño (`docs/design.md`), si llega un Figma, este manda sobre las maquetas anteriores.

## Decisión

- **Se copia la estructura del prototipo con los colores del proyecto** (tokens de ADR 0010).
- **Inicio** (`pages/home-page.tsx`), en este orden: portada, cinta, Madre Tierra, origen, familia, momentos, cocina, eventos, tienda y visita. El horario vivo de ADR 0015 se mantiene.
- **Carta** (`components/public/menu/`): cabecera verde con el PDF, menú lateral fijo, comida antes que bebida, buscador y filtro de dieta, tarjetas de plato con foto y leyenda de alérgenos. Desaparecen las bandas de color, la rejilla compacta y la barra «telar» de ADR 0016.
- **Events y Shop** existen como páginas «próximamente».
- **Selector de idioma** con EN preparado pero desactivado (activado en ADR 0020).
- Los bloques bajo la primera pantalla se cargan bajo demanda (ADR 0018).

## Consecuencias

- La BD no distingue comida de bebida: `menu-groups.ts` lo deduce por palabras del nombre de la categoría. Lo robusto sería una columna `kind` (`docs/pendientes.md`).
- Fotos, precios de la tienda y nombres de la familia son provisionales (`docs/pendientes.md`).
- El PDF conserva su propio diseño (ADR 0017).
