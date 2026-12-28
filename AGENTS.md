# AGENTS.md — Pachamama

Contexto y reglas para cualquier agente de IA (Claude Code, Codex, Cursor, Copilot…) y para cualquier persona que trabaje en este repo. **Léelo entero antes de hacer cambios.** Solo contiene lo que hace falta siempre; el detalle está en `docs/` y se lee cuando la tarea lo pide.

## Qué es

Web del restaurante **Pachamama** (comida peruana, Bremen). Contenido público (inicio, menú, historia, noticias, multimedia) y tres procesos **distintos** que no se deben mezclar:

1. **Reservas** de mesa.
2. **Pedidos gastronómicos** (comida para recoger).
3. **Compras en la tienda** (productos, con stock).

Todo se paga **en el local** (sin pasarela de pagos). El personal gestiona todo desde un **panel admin propio** (`/admin`). Idiomas: **alemán (por defecto) y español** → aplica **DSGVO/RGPD**.

**Estado:** la web pública, la carta editable y las reservas están hechas; falta publicar (M4). El estado vive **solo** en [`docs/roadmap.md`](docs/roadmap.md) y los datos que faltan en [`docs/pendientes.md`](docs/pendientes.md): no copiarlo aquí.

## Forma de trabajar (obligatorio)

- **Fase por fase.** No empezar una fase sin el visto bueno explícito del usuario. No escribir código ni tocar la base de datos fuera de la fase aprobada.
- Antes de una decisión técnica importante, proponer y esperar aprobación; después, registrarla en `docs/decisions/` (ADR).
- Cada fase termina con: verificación → commit → push → actualizar `docs/roadmap.md`.
- Comunicación con el usuario en **español**. Código, nombres de variables y commits en **inglés**.

### Verificación

| Cuándo                                               | Qué tiene que estar en verde                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Cada tarea y cada push de una rama                   | `npm run typecheck`, los tests del paquete afectado y el spec e2e afectado           |
| Antes de un PR o fusión, y cuando el usuario lo pida | `npm run check:all` (tarda: no lanzarlo en otros momentos), que cierra módulo o fase |
| Si toca la BD                                        | Además, `npm run db:check`                                                           |
| Si solo toca documentación (`.md`)                   | Basta con `npm run format:check`                                                     |

- **Nada se da por terminado con pruebas en rojo.** Se arregla la causa y se vuelve a ejecutar; nunca se borra, salta ni debilita un test para que pase.
- Cada cambio incluye los tests que exige [`docs/testing.md`](docs/testing.md).

## Git

```
main           ← producción (estable)
 └ development ← integración y pruebas
    └ feat/<tema>, fix/<tema>, docs/<tema>, chore/<tema>   ← ramas cortas, una por fase o tarea
```

- Nunca trabajar directamente en `main` ni en `development`.
- Cada fase o tarea: rama desde `development` → commits → Pull Request a `development` → borrar la rama (también en GitHub).
- `development` → `main` solo cuando el usuario lo apruebe (hito estable).
- El agente puede hacer commits y push de su rama por sí mismo (autorizado por el usuario).
- Commits: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`…).

## Subagentes y modelos

El trabajo de implementación, revisión y QA se delega **por defecto** en subagentes (decidido por el usuario el 2026-12-10); cada uno trabaja con contexto propio y devuelve un resumen.

| Cuándo                                                        | Cómo                                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Ejecutar un plan con tareas independientes                    | Skill `subagent-driven-development` (uno por tarea + revisión entre ellas) |
| 2+ tareas sin dependencias entre sí                           | Skill `dispatching-parallel-agents`                                        |
| Revisar una rama antes de fusionar en `development`           | Subagente `code-reviewer`                                                  |
| Verificar una fase (typecheck, lint, tests, build, navegador) | Subagente `qa-tester`                                                      |
| Formularios, datos personales, auth, páginas legales, deploy  | Subagente `security-privacy-reviewer` (OWASP + DSGVO)                      |
| Buscar en mucho código                                        | Subagente integrado `Explore`                                              |

- Un subagente que **escribe** código nunca comparte archivos con otro en paralelo; los de revisión y QA solo leen y reportan. El agente principal comprueba siempre el resultado.
- **Sesión principal:** Sonnet u Opus (lo elige el usuario). Si es Opus, **coordina**: reparte el trabajo y no implementa salvo bloqueo.
- **Modelo del subagente** (indicarlo siempre): **Haiku** para re-revisiones pequeñas y tareas mecánicas; **Sonnet** para implementar y revisar; **Opus** solo si una tarea falla 2 veces o es diseño difícil, **avisando antes al usuario**.
- **Revisión completa** solo en seguridad, BD o permisos. En UI y datos, ligera; las correcciones pequeñas las verifica el agente principal leyendo el diff.
- **Hallazgos menores:** se apuntan en `docs/pendientes.md` y no se corrigen en el momento, salvo seguridad o accesibilidad.
- **E2e:** una vez por línea de trabajo al final, no tras cada tarea.
- **Informes al usuario:** cortos; solo al terminar una tarea o cuando haga falta una decisión.
- **Si tras 3 intentos distintos no se avanza**, o el fallo no parece causado por el cambio: parar, resumir lo probado y preguntar.
- **Contexto:** `/clear` (o chat nuevo) al cerrar cada fase; a mitad de fase, `/compact` si crece.

## Skills obligatorias por tipo de tarea

Antes de empezar, el agente **carga las skills que correspondan** aunque el usuario no las nombre, y al terminar indica cuáles usó. Si encajan varias filas, se usan todas. Origen e instalación: [`docs/tooling.md`](docs/tooling.md).

- **Planificar una fase o funcionalidad nueva:** `brainstorming`, `writing-plans`
- **Diseño visual, maquetación, tokens, componentes UI:** `frontend-design`, `tailwind-design-system`, `web-design-guidelines`, `accessibility`, `shadcn`
- **Páginas o funcionalidades del frontend:** `web-feature`, `vercel-react-best-practices`, `tanstack-query-best-practices`, `loading-states`, `accessibility`
- **Formularios (reservas, pedidos, contacto, login):** `react-hook-form`, `owasp-security`, `gdpr-dsgvo-expert`, `accessibility`
- **Endpoints o módulos de la API:** `api-module`, `nodejs-backend-patterns`, `owasp-security`
- **Base de datos (esquema, migraciones, consultas):** `db-change`, `mysql`
- **Autenticación y panel admin:** `better-auth-best-practices`, `better-auth-security-best-practices`, `email-and-password-best-practices`, `shadcn`, `web-feature`
- **Datos personales, cookies, textos legales (DSGVO):** `gdpr-dsgvo-expert`, `gdpr-data-handling`
- **Escribir tests:** `testing-strategy`, `test-driven-development`, `vitest`, `playwright-best-practices`, `e2e-testing-patterns`
- **Probar la web en el navegador:** `webapp-testing`, `playwright-cli`
- **SEO, rendimiento, auditoría antes de publicar:** `seo`, `performance`, `core-web-vitals`, `best-practices`, `web-quality-audit`
- **PDF (carta descargable):** `react-pdf`
- **Configurar Vite:** `vite`
- **Un bug o un test que falla:** `systematic-debugging`
- **Antes de decir "terminado" o hacer commit:** `verification-before-completion`
- **Revisión de código y cierre de rama:** `requesting-code-review`, `receiving-code-review`, `finishing-a-development-branch`
- **Trabajo extenso o tareas en paralelo:** `subagent-driven-development`, `dispatching-parallel-agents`
- **Buscar una skill que falte:** `find-skills` (verificar la fuente antes de instalar; documentarla en `docs/tooling.md` y añadirla a esta lista)

## Diseño

**Antes de tocar cualquier vista pública, PDF o impreso, leer [`docs/design.md`](docs/design.md)** (obligatorio). Lo esencial: 3–4 maquetas y elección del usuario **antes** de programar, identidad propia y nunca una plantilla genérica, contraste AA, `prefers-reduced-motion`, móvil primero y todo en de/es.

## Stack (decidido — no cambiar sin ADR nuevo)

- **Frontend:** React + Vite, TypeScript, React Router, TanStack Query, react-hook-form, Tailwind CSS + shadcn/ui, react-i18next
- **Backend:** Node.js + Express 5 (ESM), TypeScript, Zod, helmet, cors, express-rate-limit, pino
- **Base de datos:** MySQL 8.4 + **Kysely** (mysql2, migraciones de Kysely; ADR 0007)
- **Autenticación:** Better Auth + plugin `admin` (roles `admin`, `staff`)
- **Monorepo:** npm workspaces (sin pnpm) · **Tests:** Vitest, Supertest, Playwright
- **Versiones fijadas:** Node 24, npm 11, **TypeScript 6.0** (TS 7 aún no es compatible con typescript-eslint; ADR 0006)
- **Descartado:** Next.js, Prisma, Drizzle, Docker en desarrollo (se evaluará al desplegar), pasarelas de pago, CMS externo

## Estructura

```
apps/web/          # @pachamama/web    — React + Vite (sitio público + /admin); e2e/ con Playwright
apps/api/          # @pachamama/api    — Express (API REST /api/v1, auth en /api/auth); scripts/ de BD y mantenimiento
packages/shared/   # @pachamama/shared — schemas Zod, tipos y datos compartidos
docs/              # estado, arquitectura, diseño, seguridad, pruebas y decisiones
.claude/           # skills y subagentes del proyecto
```

Solo en local (ignorados por git): `material/` (originales del restaurante), `.local/`, `.superpowers/`, `apps/api/uploads/`.

## Convenciones

- **TypeScript strict**, solo `.ts` / `.tsx`. Sin `any` salvo justificación en comentario.
- Backend por módulos: `routes → controller → service → repository`. La lógica de negocio va en `service`; el SQL solo en `repository`.
- Todo input externo se valida con **Zod**; los schemas viven en `packages/shared` y los usan web y API.
- Rutas: API pública en `/api/v1/...`; endpoints admin con `requireAuth` + `requireRole`.
- Textos visibles siempre traducidos (claves i18n, `de` y `es`); nunca texto fijo en componentes.
- Fechas en UTC en BD y API; se convierten a la zona del restaurante solo en la UI.
- Secretos solo en `.env` (ver `.env.example`). Nunca en el código ni en el repo.
- Al sustituir una pieza, borrar en el mismo cambio lo que queda sin uso (código, tests, textos, fotos y estilos).

## Comandos

Desde la raíz del repo (`-w @pachamama/api` para un solo paquete):

```bash
npm install            # instala las dependencias de todos los paquetes
npm run dev            # API en :3000 + web en :5173 (proxy)
npm run typecheck      # TypeScript · npm run lint · npm run format (format:check solo comprueba)
npm test               # Vitest en todos los paquetes
npm run test:e2e       # Playwright, escritorio y móvil
npm run build          # build de producción (API con tsup, web con Vite)
npm run check          # typecheck + lint + formato + tests unitarios
npm run check:all      # check + build + e2e
npm run check:publish  # falla mientras queden datos provisionales (en verde antes de publicar)
npm run db:check       # comprueba la BD local (versión, utf8mb4, mínimo privilegio)
npm run db:migrate     # aplica migraciones pendientes (db:migrate:down deshace una)
npm run db:cleanup     # borra sesiones y verificaciones caducadas (DSGVO; cron diario en producción)
npm run db:seed:menu -- [--photos <dir>]           # carta inicial si está vacía; reiniciar la API después
npm run admin:create -- --email <e> --name "<n>"   # crea un admin (pide la contraseña sin mostrarla)
```

## Documentación

Leer solo lo que pida la tarea:

- [`docs/roadmap.md`](docs/roadmap.md) — fases, estado y decisiones pendientes
- [`docs/pendientes.md`](docs/pendientes.md) — datos que faltan y mejoras menores anotadas
- [`docs/architecture.md`](docs/architecture.md) — arquitectura técnica
- [`docs/domain-flows.md`](docs/domain-flows.md) — reservas, pedidos y tienda: estados y reglas
- [`docs/api.md`](docs/api.md) — endpoints, accesos y códigos de error
- [`docs/design.md`](docs/design.md) — cómo se diseñan vistas públicas y PDF
- [`docs/security-privacy.md`](docs/security-privacy.md) — seguridad y DSGVO
- [`docs/testing.md`](docs/testing.md) — estrategia de pruebas y qué exige cada cambio
- [`docs/tooling.md`](docs/tooling.md) — skills, subagentes, plugins y MCP
- [`docs/creditos-fotos.md`](docs/creditos-fotos.md) — autores de las fotos de stock
- [`docs/decisions/`](docs/decisions/) — registro de decisiones (ADR)

## Entorno del desarrollador

Windows 11, Node.js 24 LTS, npm 11, Git, VS Code. Base de datos del proyecto: **MySQL 8.4 Community**, servicio `MySQL84`, puerto **3307**, base `pachamama` con usuario propio (credenciales solo en `.env`). Ojo: el servicio `mysql` del puerto 3306 es MariaDB de XAMPP con otros proyectos del usuario: **no tocarlo**. `MySQL80` es un servicio huérfano deshabilitado. El proyecto vive en `C:\claude-code` (fuera de OneDrive a propósito: OneDrive bloquea `node_modules`).
