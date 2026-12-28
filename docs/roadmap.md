# Roadmap — Pachamama

Fuente de verdad del avance del proyecto. **Se actualiza al cerrar cada fase.**

Regla: cada fase termina con verificación → commit → push → actualizar este archivo, y **no se empieza la siguiente sin el visto bueno del usuario**.

## ⚠ Siguiente paso: M4, publicar la web

La fecha límite era el **01.12.2026** (el restaurante se quedaba sin web) y **ha vencido sin publicar**. Todo lo que hacía falta programar está hecho; M4 es la prioridad absoluta y necesita el visto bueno del usuario. Lo que la bloquea:

- Hosting en la UE, dominio y proveedor de correo con AVV: propuesta en [`pendientes.md`](pendientes.md#publicación-m4-hosting-y-correo-propuesto-el-2026-12-10).
- Datos del restaurante: Impressum, horario real, textos y platos provisionales ([`pendientes.md`](pendientes.md)).
- `npm run check:publish` en verde y las listas «Antes de publicar» de más abajo.

## Hechas

| #   | Fase                         | Contenido                                                                                         |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------- |
| 0   | Auditoría de herramientas    | Node, npm, Git, VS Code y extensiones; proyecto fuera de OneDrive; repo GitHub; `gh`              |
| 1   | Repositorio y contexto de IA | `AGENTS.md`, `CLAUDE.md`, `docs/`, ADRs, `.mcp.json`, skills y subagentes                         |
| 2   | Andamiaje técnico            | Monorepo web + API + shared, `GET /api/v1/health`, i18n de/es, ESLint/Prettier/Vitest, CI         |
| 3   | BD y autenticación           | Kysely + migraciones, Better Auth (admin/staff), login `/admin`, BD de tests aislada, MySQL en CI |

## Entrega de la primera versión (plan revisado el 2026-11-21)

**Cambio de plan:** el restaurante ya no tiene web ni dominio, así que la nueva sale **directamente con base de datos y panel admin** para que el personal gestione su carta (platos, precios, alérgenos, fotos y el PDF descargable) sin depender del desarrollador. El diseño avanza **en paralelo** porque no depende de la BD.

| Bloque | Contenido                                                                                                                             | Previsto | Estado    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- |
| F3     | **BD y login**: Kysely + migraciones, Better Auth + plugin admin, login de `/admin`, primer admin, permisos (ADR 0007)                | 22–23.11 | ✅ Hecha  |
| F5     | **Carta editable**: categorías y platos (de/es, precio, alérgenos, foto, visible, orden), carga inicial desde el PDF, PDF descargable | 24–26.11 | ✅ Hecha  |
| M1     | **Diseño** (en paralelo): paleta y estilo del logo, tokens Tailwind, decidir shadcn, maquetas                                         | 22–26.11 | ✅ Hecha  |
| M2     | **Páginas públicas (de/es)**: Inicio, Carta (desde la BD), Historia (lorem), Contacto + mapa, Impressum, Datenschutz                  | 27–28.11 | ✅ Hecha  |
| M4     | **Publicación**: servidor en la UE (Node + MySQL), dominio nuevo, HTTPS, copias de seguridad, SEO básico                              | 29.11    | Pendiente |

**Después de publicar:** noticias, pedidos, multimedia y textos legales editables.

**Datos provisionales:** horario, Impressum, historia (lorem) y alérgenos dudosos de la carta llevan datos genéricos marcados como provisionales. Un test bloquea la publicación mientras queden.

## Fases posteriores

| #   | Fase                  | Contenido                                                                         | Estado                 |
| --- | --------------------- | --------------------------------------------------------------------------------- | ---------------------- |
| 4   | Horarios y cierres    | Horario semanal y cierres editables desde el panel                                | ✅ Hecha con la fase 7 |
| 6   | Noticias y avisos     | Publicaciones y avisos destacados desde el panel                                  | Pendiente              |
| 6b  | Eventos               | Cartel con fecha desde el panel, modal al entrar y bloque en Inicio               | ✅ Hecha (ADR 0021)    |
| 7   | Reservas              | Formulario con email y luego en BD, con gestión y confirmación desde el panel     | ✅ Hecha (ADR 0012)    |
| 8   | Pedidos gastronómicos | Pedido para recoger, franjas horarias, estados, emails                            | Pendiente              |
| 9   | Tienda                | Catálogo desde el panel, carrito en el navegador y pedido por WhatsApp (ADR 0022) | ✅ Hecha (ADR 0022)    |
| 10  | Multimedia            | Galería de fotos y vídeos                                                         | Pendiente              |
| 11  | Contenidos editables  | Historia y textos legales editables desde el panel                                | Pendiente              |
| 12  | Producción madura     | Evaluar Docker, monitorización                                                    | Pendiente              |

## Información necesaria del restaurante (urgente)

- [x] Dominio: el anterior caducó; se compra uno nuevo al publicar
- [x] Carta (PDF de/en). Faltan alérgenos y precios de algunos platos (provisionales)
- [ ] Horario real
- [x] Teléfono y email (confirmados el 2026-11-23)
- [x] Logo (PDF, sin vectorial ni manual de marca) y 11 fotos (la cocinera autoriza su foto)
- [ ] Texto de la historia (por ahora lorem)
- [ ] Datos del Impressum: razón social, titular, dirección, USt-IdNr.
- [ ] Email que recibe las reservas
- [x] Webs de referencia: muchosmas.eu, aioli-schnoor.de, Instagram del restaurante
- [x] Dirección: Am Gaswerk 1, 28197 Bremen

## Decisiones pendientes

**MVP**

- Hosting en la UE con Node + MySQL (p. ej. un VPS pequeño) y proveedor de email (SMTP con contrato AVV).
- Herramienta de prerender/SEO para la SPA.
- ✅ shadcn/ui: sí (ADR 0008), ya usado en el panel.
- Anti-bot del formulario (honeypot + rate-limit; Turnstile opcional).

**Fase 3**

- ✅ Base de datos: **MySQL 8.4 LTS Community** en local (puerto 3307), base `pachamama` con usuario propio.
- ✅ Capa de datos: **Kysely + mysql2** (ADR 0007).
- ✅ `disableSignUp`: solo un admin crea usuarios.

**Seguridad (anotado en la revisión de la fase 3)**

- Antes de publicar: cron diario de `npm run db:cleanup`, nginx con `X-Forwarded-For $remote_addr`, `API_HOST=127.0.0.1`, información al personal sobre sus datos de acceso.
- Valorar: límite de intentos también por email, lista local de contraseñas comunes, sesión más corta en dispositivos compartidos, colación `utf8mb4_0900_as_ci` en `users.email`, manejo global de 401 en la web.

**Antes de publicar (anotado en la revisión de la fase 5)**

- nginx: CSP y HSTS para la SPA y `/admin`, `/uploads` servido bajo el mismo origen que la web (helmet pone `Cross-Origin-Resource-Policy: same-origin`), `client_max_body_size` ≈ 11 MB, reenviar `Origin` y `Sec-Fetch-*` (CSRF).
- `UPLOADS_DIR` absoluto, fuera del repo, permisos 0750 y dentro de las copias de seguridad. Ejecutar `npm run db:seed:menu` en el servidor con las fotos y reiniciar la API.
- Copia de seguridad de la BD antes de `npm run db:migrate`. Si la carta ya estaba cargada sin inglés: `npm run db:seed:menu -- --fill-en` y reiniciar la API.
- `npm audit --omit=dev` (sharp, multer, @react-pdf) y test de humo del build (`dist/assets` con fuentes y logo).
- Resolver los platos provisionales de [`pendientes.md`](pendientes.md) (alérgenos, precios dudosos, Chaufa "vegano" con salsa de ostión).

**Antes de publicar (anotado en la revisión final de la fase 7, checklist M4)**

- En producción la API y `db:cleanup` no arrancan sin `SMTP_HOST`, `MAIL_FROM` y `RESERVATIONS_NOTIFY_EMAIL` reales, y con TLS (`SMTP_SECURE=true` o `SMTP_REQUIRE_TLS=true`).
- Hacer un `mysqldump` antes de ejecutar las migraciones en producción (MySQL no tiene DDL transaccional).
- Programar el cron diario de `npm run db:cleanup`.
- Fijar el plazo de conservación del buzón de avisos y rellenar `legal.mailboxRetention` (Datenschutz).
- Ejecutar `npm audit --omit=dev`.
- Ejecutar `npm run check:publish`: tiene que estar en verde.

**Más adelante**

- Docker · almacenamiento de imágenes/vídeos · franjas y límites de pedidos · reservas con confirmación manual vs. aforo automático · roles definitivos · plazo de retención de datos.

## Historial

| Fecha      | Hito                                                                                                                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-10 | Fase 0: plan de arquitectura y auditoría de herramientas. Repo GitHub creado.                                                                                                                                              |
| 2026-11-18 | Proyecto movido fuera de OneDrive a `C:\claude-code`. Fase 1 completada.                                                                                                                                                   |
| 2026-11-18 | Flujo de ramas `main` + `development` + ramas cortas. Herramientas de IA en `docs/tooling.md`.                                                                                                                             |
| 2026-11-18 | Skills y subagentes `code-reviewer` y `qa-tester`.                                                                                                                                                                         |
| 2026-11-18 | Fase 2 completada: monorepo, `GET /api/v1/health`, i18n, lint, tests y CI.                                                                                                                                                 |
| 2026-11-18 | MySQL 8.4 instalado (puerto 3307). Plan MVP aprobado.                                                                                                                                                                      |
| 2026-11-21 | Pruebas: Playwright, axe WCAG 2.2 AA, tests de seguridad de la API y `db:check`.                                                                                                                                           |
| 2026-11-21 | Material del restaurante recibido. Plan revisado: BD y carta editable antes de publicar (ADR 0007).                                                                                                                        |
| 2026-11-22 | Inicio: «Aus unserer Küche» rediseñada (fondo selva oscuro, 3 clásicos con precio de la carta) y movida tras «Pachamama heißt Mutter Erde» para no repetir el verde del hero. Fotos provisionales en `docs/pendientes.md`. |
| 2026-11-22 | M2 completada: páginas públicas de/es, textos legales y `check:publish` (ADR 0011).                                                                                                                                        |
| 2026-11-22 | M1 completada: sistema de diseño público (ADR 0010).                                                                                                                                                                       |
| 2026-11-22 | Fase 5 completada: carta editable en `/admin`, fotos, carta pública y PDF (ADR 0008 y 0009).                                                                                                                               |
| 2026-11-22 | Fase 3 completada: Kysely, Better Auth y login `/admin` (ADR 0003 y 0007).                                                                                                                                                 |
| 2026-11-23 | Fase 7 completada: reservas propias con gestión, horario y cierres en el panel (ADR 0012).                                                                                                                                 |
| 2026-11-23 | Historia rediseñada por bloques (ADR 0013).                                                                                                                                                                                |
| 2026-11-23 | Contacto rediseñado: postal, quipu y horario vivo (ADR 0014).                                                                                                                                                              |
| 2026-11-23 | Inicio rediseñada por bloques (ADR 0015).                                                                                                                                                                                  |
| 2026-11-23 | Carta rediseñada como manta (ADR 0016).                                                                                                                                                                                    |
| 2026-11-24 | PDF de la carta «El recetario» (ADR 0017).                                                                                                                                                                                 |
| 2026-12-10 | Inicio y Carta rediseñadas desde Figma, Events y Shop «próximamente» (ADR 0019) y carga progresiva (ADR 0018).                                                                                                             |
| 2026-12-28 | Limpieza: `AGENTS.md` reducido, `docs/design.md`, documentos obsoletos y código sin uso fuera.                                                                                                                             |
| 2026-12-28 | Inglés como tercer idioma en web, reservas, correos, PDF, BD y panel (ADR 0020).                                                                                                                                           |
| 2026-12-28 | Eventos desde el panel: modal al entrar y bloque en Inicio; fuera la página Events (ADR 0021).                                                                                                                             |
| 2026-12-28 | Tienda «La libreta»: catálogo desde el panel, carrito en el navegador y pedido por WhatsApp (ADR 0022).                                                                                                                    |
| 2026-12-28 | Panel: misma tabla y filtros en todos los listados, de 10 en 10 y con «Mostrar todos». WhatsApp junto al teléfono (también el de los clientes en Reservas) y horario agrupado en Contacto.                                 |
| 2026-12-28 | Inicio del panel: reservas por responder y avisos, llegadas de hoy, próximos 7 días y contenido por completar.                                                                                                             |
