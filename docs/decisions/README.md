# Registro de decisiones (ADR)

Cada decisión técnica importante se registra aquí: qué se decidió, por qué y qué alternativas se descartaron. Así cualquier persona o agente entiende el porqué sin rehacer la discusión.

- Un archivo por decisión: `NNNN-titulo-corto.md` (numeración correlativa).
- No se editan decisiones antiguas: si cambia algo, se crea un ADR nuevo que **reemplaza** al anterior y se marca el viejo como `Reemplazada por NNNN`.
- Plantilla: [`0000-template.md`](0000-template.md).

| #    | Decisión                                                                                | Estado                        |
| ---- | --------------------------------------------------------------------------------------- | ----------------------------- |
| 0001 | [Stack: React + Vite, Express, MySQL](0001-stack.md)                                    | Aceptada                      |
| 0002 | [Sin Docker en desarrollo](0002-no-docker-dev.md)                                       | Aceptada                      |
| 0003 | [Autenticación con Better Auth](0003-better-auth.md)                                    | Aceptada                      |
| 0004 | [Monorepo con npm workspaces](0004-npm-workspaces.md)                                   | Aceptada                      |
| 0005 | [Contexto de IA agnóstico (AGENTS.md)](0005-agents-md.md)                               | Aceptada                      |
| 0006 | [Herramientas de build y versiones](0006-build-tooling.md)                              | Aceptada                      |
| 0007 | [Capa de datos: Kysely + mysql2](0007-kysely-data-layer.md)                             | Aceptada                      |
| 0008 | [Componentes de interfaz: shadcn/ui](0008-shadcn-ui.md)                                 | Aceptada                      |
| 0009 | [PDF de la carta y fotos de los platos](0009-menu-pdf-and-images.md)                    | Aceptada                      |
| 0010 | [Sistema de diseño de la web pública](0010-public-design-system.md)                     | Aceptada                      |
| 0011 | [Mapa de Contacto sin terceros](0011-map-without-third-parties.md)                      | Aceptada                      |
| 0012 | [Reservas de mesa propias](0012-reservations.md)                                        | Aceptada                      |
| 0013 | [Historia por bloques y animación](0013-story-blocks-and-motion.md)                     | Aceptada                      |
| 0014 | [Contacto: postal, quipu y horario del panel](0014-contact-postcard-and-quipu.md)       | Aceptada                      |
| 0015 | [Inicio por bloques y horario vivo](0015-home-blocks-and-live-hours.md)                 | Reemplazada en parte por 0019 |
| 0016 | [Carta como manta: bandas y telar](0016-menu-woven-bands.md)                            | Reemplazada por 0019          |
| 0017 | [PDF de la carta «El recetario»](0017-menu-pdf-recipe-album.md)                         | Aceptada                      |
| 0018 | [Carga progresiva: rutas en trozos y bloques bajo demanda](0018-progressive-loading.md) | Aceptada                      |
| 0019 | [Inicio y Carta desde el diseño de Figma](0019-figma-home-and-menu.md)                  | Aceptada                      |
| 0020 | [Inglés como tercer idioma](0020-english-language.md)                                   | Aceptada                      |
| 0021 | [Eventos: modal al llegar y bloque en Inicio](0021-events.md)                           | Aceptada                      |
| 0022 | [Tienda: carrito en el navegador y pedido por WhatsApp](0022-shop-whatsapp-cart.md)     | Aceptada                      |
