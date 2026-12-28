# Arquitectura — Pachamama

## Visión general

```
Navegador ──► apps/web (React + Vite, SPA)
                 │  fetch /api/...  (en dev: proxy de Vite → mismo origen, cookies sin CORS)
                 ▼
              apps/api (Express 5)
                 ├── /api/auth/*   → Better Auth (sesiones, login, usuarios)
                 └── /api/v1/*     → módulos de negocio
                 ▼
              MySQL 8
```

`packages/shared` contiene los **schemas Zod** y tipos que comparten web y API: el mismo schema valida el formulario en el navegador y el body en el servidor.

## Monorepo (npm workspaces)

| Paquete             | Ruta              | Rol                                             |
| ------------------- | ----------------- | ----------------------------------------------- |
| `@pachamama/web`    | `apps/web`        | Sitio público + panel `/admin`                  |
| `@pachamama/api`    | `apps/api`        | API REST + autenticación                        |
| `@pachamama/shared` | `packages/shared` | Schemas Zod, tipos, constantes (estados, roles) |

## Frontend (`apps/web`)

- React + Vite + TypeScript, **React Router** (rutas públicas y `/admin/*` protegidas).
- **TanStack Query** para datos del servidor (caché, reintentos, invalidación).
- **react-hook-form** + `zodResolver` con schemas de `shared`.
- **Tailwind CSS + shadcn/ui** para la interfaz; diseño responsive mobile-first.
- **react-i18next**: `de` (por defecto), `es` y `en`; rutas con prefijo de idioma (`/de/...`, `/es/...`, `/en/...`). Los textos en inglés de la BD (`*_en`) son opcionales: si faltan se muestra el alemán marcado con `lang="de"` (ADR 0020).
- SEO: al ser SPA, las páginas públicas se **prerenderizan** (herramienta por decidir en M4).

## Backend (`apps/api`)

- Express 5, **ESM** (`"type": "module"`, requisito de Better Auth).
- Orden de middlewares: `helmet` → `cors` → **Better Auth** (`app.all("/api/auth/*splat", toNodeHandler(auth))`, **antes** de `express.json()`) → `express.json()` → rate-limit → rutas `/api/v1` → manejador de errores.
- Cada módulo sigue `routes → controller → service → repository`:
  - **routes**: URL, middlewares (`validate(schema)`, `requireAuth`, `requireRole`).
  - **controller**: traduce HTTP ↔ service. Sin lógica de negocio.
  - **service**: reglas de negocio y transiciones de estado.
  - **repository**: único lugar con acceso a BD.
- Errores con una clase `AppError` (código, status HTTP, mensaje i18n) y un manejador central. Respuestas de error con formato uniforme.
- Logs con **pino** (sin datos personales en los logs).

### Módulos

**Hechos** (`apps/api/src/modules/`): `health`, `events`, `menu`, `reservations` (incluye horario, cierres y ajustes), `shop` y `staff` (usuario de la sesión y listado del personal). **Previstos** (ver roadmap): `news`, `food-orders` y `media`. La autenticación está en `apps/api/src/auth/`.

| Módulo                      | Público                                       | Admin                                                                                                              |
| --------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Horario (en `reservations`) | Ver horario y cierres                         | Editar                                                                                                             |
| `menu`                      | Ver carta + PDF (de/es/en, `no-cache` + ETag) | Categorías y platos (archivar en vez de borrar), orden, fotos (`UPLOADS_DIR`, sharp → WebP sin metadatos), resumen |
| `events`                    | Ver eventos vigentes (modal e Inicio)         | CRUD con imagen (`admin`), consulta (`staff`)                                                                      |
| `news`                      | Ver noticias/avisos                           | CRUD                                                                                                               |
| `reservations`              | Crear reserva                                 | Listar, confirmar, rechazar, cerrar                                                                                |
| `food-orders`               | Crear pedido                                  | Listar y cambiar estado                                                                                            |
| `shop`                      | Ver el catálogo (el pedido sale por WhatsApp) | Categorías y productos con foto y orden (`admin`); el `staff` marca visible y agotado                              |
| `media`                     | Ver galería                                   | Subir/borrar                                                                                                       |
| `auth`                      | — (login)                                     | Better Auth                                                                                                        |
| `staff`                     | —                                             | Alta/baja de usuarios y roles (solo `admin`)                                                                       |

## Autenticación (Better Auth)

- Adaptador MySQL: pool de `mysql2/promise` (`timezone: "Z"`).
- Plugin `admin()` con roles **`admin`** (todo) y **`staff`** (operación diaria). Sin registro público: los usuarios los crea un admin.
- Sesión en rutas propias: `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })` → middlewares `requireAuth` / `requireRole`.
- Cookies `httpOnly`, `secure` (en producción), `sameSite=lax`.
- Detalle y alternativas: [ADR 0003](decisions/0003-better-auth.md).

## Base de datos

- MySQL 8.4, `utf8mb4`, fechas en UTC.
- Capa de datos: **Kysely + mysql2**, migraciones en `apps/api/src/db/migrations/` ([ADR 0007](decisions/0007-kysely-data-layer.md)).
- Un solo sistema de migraciones para tablas de Better Auth y propias.

## Flujo típico (ej. reserva)

Formulario (schema `shared`) → TanStack Query → `POST /api/v1/reservations` → rate-limit + `validate` → service (comprueba horario, crea en `pending`) → repository → MySQL → email al personal y acuse al cliente → el personal confirma desde `/admin` → email de confirmación.

Estados y reglas de cada proceso: [domain-flows.md](domain-flows.md).

## Entornos

| Entorno    | Cómo                                                                              |
| ---------- | --------------------------------------------------------------------------------- |
| Desarrollo | `npm run dev` (web en :5173 con proxy a API en :3000), MySQL local, sin Docker    |
| Producción | Hosting en la UE (por decidir en M4; propuesta en [pendientes.md](pendientes.md)) |
