# Diseño — Pachamama

**Lectura obligatoria antes de tocar cualquier vista pública, PDF o impreso.** Las skills de diseño están en la tabla de [`AGENTS.md`](../AGENTS.md).

## Punto de partida

Todavía no hay diseño definitivo en Figma (plan gratuito, MCP muy limitado). El diseño puede crearse con la skill `frontend-design`, tomando como referencia webs que indique el usuario; si más adelante llega un Figma, este manda. Los tokens de diseño (colores, tipografías, espaciados) se centralizan en la configuración de Tailwind.

## Cómo diseñar cualquier vista pública (obligatorio, haya o no referencias)

Decidido por el usuario el 2026-11-23 (amplía el ADR 0013). Toda vista pública nueva o rediseñada debe tener **identidad** y **dinamismo**. Nunca se entrega una plantilla genérica.

**Proceso**

1. Cargar las skills de diseño de la tabla (`brainstorming`, `frontend-design`, `web-design-guidelines`, `accessibility`…).
2. Referencias: si el usuario las da, se toman como espíritu, nunca como calco (por ejemplo muchosmas.eu). Si no las da, el agente busca por su cuenta 2–3 webs de buen nivel (restaurantes, gastronomía, marcas con carácter) y explica qué toma de cada una.
3. Presentar **3–4 maquetas distintas** en el navegador, con nuestras fotos, colores, tipografías y textos reales. Cada una con su idea y la recomendación del agente. No se programa hasta que el usuario elija o mezcle.
4. Después: plan → código → verificación (ver `AGENTS.md`) → ADR.

**Identidad**

- Cada vista cuenta algo de Pachamama: Perú, la manta andina, la familia, la cocina, Bremen. Cada bloque debe responder a la pregunta «¿por qué esto es de Pachamama y no de cualquier restaurante?».
- Se usan siempre nuestros recursos: la paleta, la franja de manta (`WovenStripe`), las tipografías y la fuente manuscrita para frases cortas. Los símbolos peruanos (quipu, chicha, sellos…) se usan con sentido, no como adorno.

**Dinamismo**

- La página se recorre como una historia, por bloques. Cada bloque tiene su toque (composición, fondo, detalle o animación) y no se repite la misma plantilla dos veces seguidas.
- Movimiento con intención: aparición al hacer scroll (`useReveal`), hover y microinteracciones que acompañan el contenido.

**Límites (no negociables)**

- `prefers-reduced-motion` se respeta: con él activado, todo se ve sin animar. El contenido también se ve sin JavaScript de animación.
- Nada avanza solo (WCAG 2.2.2), el contraste es AA, se diseña primero para móvil y todos los textos llevan i18n de/es/en.
- Nada de librerías de animación pesadas sin ADR.

## Cómo diseñar un PDF o impreso (carta, folletos…)

Decidido por el usuario el 2026-11-24. Se sigue el **mismo proceso** que en las vistas públicas (skills, referencias, 3–4 maquetas con contenido real, elegir antes de programar, plan → código → verificación → ADR), con estas diferencias:

- **Skills:** además de las de diseño, `react-pdf` (el PDF se genera con `@react-pdf/renderer`, ADR 0009).
- **Maquetas:** páginas A4 a tamaño real en el navegador (portada + al menos una página de platos y una de categoría corta), con nuestras fotos y la carta real de la BD.
- **Identidad sin calco:** se puede partir de la web (bandas de la manta, ADR 0016), pero el PDF es un objeto de papel: se diseña para leerse impreso y en el móvil, no se copia la página.
- **La carta lleva fotos de los platos** (decidido el 2026-11-24): cada foto con su hueco fijo en la maquetación (nunca se montan unas sobre otras) y con la resolución justa para su hueco (miniaturas de ~400 px, fotos grandes de ~800 px, en JPEG) para que el PDF pese poco.
- **Lo que react-pdf permite:** solo flexbox y posición absoluta (sin CSS grid, sin `clip-path`, sin filtros), SVG propio para los adornos y fuentes locales incrustadas (incluida la manuscrita si se usa). Nada se diseña que no se pueda generar.
- **Imprimible:** contraste AA, texto mínimo de 8 pt, márgenes seguros de impresión y ningún dato que dependa del color (alérgenos y dieta también con letra o texto). Todo en alemán, español e inglés.
