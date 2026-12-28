# 0020 — Inglés como tercer idioma

- **Fecha:** 2026-12-28
- **Estado:** Aceptada (completa a 0019: el inglés deja de estar desactivado)

## Contexto

El cliente quiere la web en inglés. El usuario decidió hacerlo de una vez en todo el proyecto: web, reservas, correos, PDF, base de datos y panel.

## Decisión

- **Alcance:** `en` se trata igual que `de` y `es` en todas partes. El alemán sigue siendo el idioma por defecto (`/` → `/de`). El aviso de reserva al personal sigue en alemán.
- **Contenido del panel:** columnas `*_en` opcionales (migración `2026_12_28_001_english`). Si falta el inglés, se muestra el alemán marcado con `lang="de"`; así se puede publicar un plato sin esperar a la traducción. La lista de platos avisa con «Sin inglés».
- **Un solo sitio para elegir el texto:** `localizedText` (`packages/shared`) y `<Localized>` (web). Formato regional `en-GB`: 24 h y `€12.90`.
- **Rutas:** `/en/menu`, `/en/story`, `/en/contact`, `/en/events`, `/en/shop`, `/en/reservations`, `/en/legal-notice` y `/en/privacy`.
- **Textos legales:** traducción de cortesía con aviso; la versión alemana es la vinculante.
- **Carta ya cargada:** `npm run db:seed:menu -- --fill-en` rellena solo lo que falta y no pisa lo escrito en el panel. No traduce una descripción si su alemán ha cambiado, para no anunciar ingredientes equivocados.

## Consecuencias

- Cada texto nuevo de la web necesita tres idiomas: `locales.test.ts` falla si falta una clave o una variable.
- Un cuarto idioma pide columnas nuevas. Con tres, una tabla de traducciones no compensa.
- Deshacer la migración borra los textos en inglés y pasa a alemán las reservas hechas en inglés.
- Las traducciones de la carta y las legales están sin revisar (`docs/pendientes.md`).
- `hreflang` y sitemap quedan para M4.
