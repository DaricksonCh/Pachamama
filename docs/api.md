# API — Pachamama

Base: `/api/v1` (negocio) y `/api/auth` (Better Auth). Respuestas de error siempre con el formato `{ "error": { "code", "message", "details?" } }`.

**Límite de peticiones** (por IP, 429 `RATE_LIMITED`, cabeceras `RateLimit`/`RateLimit-Policy`): `/api/v1` 300/min; `PUT …/image` de platos, eventos y tienda 30 por 10 min cada uno; `GET /api/v1/menu/pdf` 30/min; `POST /api/v1/reservations` 5 por 10 min. Configurable por entorno (`RATE_LIMIT_*`, ver `.env.example`).

## Listados paginados del panel

Categorías y platos de la carta, eventos, productos y reservas aceptan `page` (desde 1) y `limit` (1–100) y responden `{ data, total }`; `total` cuenta las filas de todas las páginas. Sin `limit` devuelven la lista entera («Mostrar todos»). El panel pide 10 filas y solo pide otra página al abrirla. En reservas no hay `q`: el texto buscado son datos personales, así que el panel pide el periodo entero y busca en el navegador.

## Autenticación (`/api/auth`, Better Auth)

Solo para el personal del restaurante. **No hay registro público**: los usuarios los crea un admin (`npm run admin:create` o, más adelante, el panel).

| Método | Ruta                      | Descripción                                                                          |
| ------ | ------------------------- | ------------------------------------------------------------------------------------ |
| POST   | `/api/auth/sign-in/email` | Login `{ email, password }`. Cookie de sesión httpOnly. Máx. 5 intentos/min/IP → 429 |
| POST   | `/api/auth/sign-out`      | Cierra la sesión                                                                     |
| GET    | `/api/auth/get-session`   | Sesión actual (lo usa el cliente de Better Auth)                                     |
| POST   | `/api/auth/admin/*`       | Gestión de usuarios del plugin admin (solo rol `admin`)                              |

Protecciones: comprobación de origen (CSRF) con `WEB_ORIGIN` como origen de confianza, Fetch Metadata contra login por navegación cruzada, mismo error para email desconocido y contraseña incorrecta.

## Negocio (`/api/v1`)

| Método | Ruta                  | Acceso      | Respuesta                                   |
| ------ | --------------------- | ----------- | ------------------------------------------- |
| GET    | `/api/v1/health`      | Público     | `{ status, service, version, timestamp }`   |
| GET    | `/api/v1/me`          | Con sesión  | `{ data: { id, name, email, role } }` · 401 |
| GET    | `/api/v1/admin/users` | Rol `admin` | `{ data: StaffUser[] }` · 401 · 403         |

Los schemas de respuesta viven en `packages/shared` (`healthResponseSchema`, `staffUserSchema`).

## Inicio del panel (`/api/v1/admin/dashboard`)

Solo lectura, para admin y staff. Lo consulta el inicio al abrirse y cada minuto. Responde `{ data: Dashboard }` (`dashboardSchema`) con `Cache-Control: no-store`, porque lleva nombres y comentarios de clientes; nunca el email ni el teléfono.

| Campo     | Contenido                                                                                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pending` | Pendientes futuras: total y las 4 más próximas                                                                                                                                                                                                             |
| `issues`  | Total y hasta 5 de cada aviso: `emailFailed` (último correo fallido, reservas de hoy en adelante), `unclosed` (confirmadas de hace más de 2 h sin marcar como completada o no presentada) y `unanswered` (pendientes cuya hora pasó). Sin las anonimizadas |
| `today`   | Llegadas de hoy desde hace 30 min, franja más llena entre ellas y aforo por franja                                                                                                                                                                         |
| `week`    | Hoy y los 6 días siguientes (hora de Berlín): personas confirmadas (con las completadas) y pendientes, descanso o cierre con su motivo y eventos visibles                                                                                                  |
| `gaps`    | Lo que falta en la carta (sin archivados) y en la tienda. Cada cifra coincide con el filtro del mismo nombre en su listado                                                                                                                                 |

## Carta — pública (`/api/v1/menu`)

Sin sesión ni datos personales. Solo categorías y platos **visibles** (nunca `status`, `isProvisional` ni `provisionalNote`). Ambas rutas responden `Cache-Control: no-cache` + `ETag` con la versión de la carta: el navegador revalida siempre y recibe **304** si nada cambió; cualquier escritura en el panel cambia la versión.

| Método | Ruta                     | Respuesta                                                                                                                                                                                                      |
| ------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/menu`           | `{ data: PublicMenu }` · `ETag: "<versión>-json"`                                                                                                                                                              |
| GET    | `/api/v1/menu/pdf?lang=` | PDF A4 generado (`application/pdf`, `inline`; `pachamama-karte-de.pdf` / `pachamama-carta-es.pdf` / `pachamama-menu-en.pdf`). `lang`: `de`, `es` o `en`; ausente o inválido → `de`. `ETag: "<versión>-<lang>"` |

El PDF se genera con `@react-pdf/renderer` (ADR 0009) y se guarda en memoria por idioma hasta el siguiente cambio de la carta. `<versión>` = `<arranque>.<n>`: cambia también al reiniciar el proceso, así un ETag antiguo nunca coincide con otra carta.

## Carta — panel (`/api/v1/admin/menu`)

Requieren sesión. Las escrituras exigen `Origin` de la web y `Content-Type: application/json` (CSRF). Respuestas `{ data }`; los PUT de orden devuelven 204. Archivar/restaurar = `PATCH { status }`; no hay `DELETE`.

| Método | Ruta                                                                                                     | Acceso                                          | Notas                                                                                                                                      |
| ------ | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/admin/menu/categories?status=&q=`                                                                      | admin, staff                                    | `AdminCategory[]` con `dishCount`, por `sortOrder`                                                                                         |
| POST   | `/admin/menu/categories`                                                                                 | admin                                           | 201; se añade al final del orden                                                                                                           |
| GET    | `/admin/menu/categories/:id`                                                                             | admin, staff                                    | 404 `NOT_FOUND`; id no numérico → 400                                                                                                      |
| PATCH  | `/admin/menu/categories/:id`                                                                             | admin                                           | Archivar con platos no archivados → 409 `CATEGORY_HAS_DISHES`                                                                              |
| PUT    | `/admin/menu/categories/order`                                                                           | admin                                           | `{ ids: number[] }`; id desconocido → 400 `INVALID_ORDER`                                                                                  |
| GET    | `/admin/menu/dishes?categoryId=&status=&q=&provisional=&withoutImage=&withoutAllergens=&withoutEnglish=` | admin, staff                                    | Sin `status` excluye archivados. `q`: nombre de/es/en, sin distinguir mayúsculas ni acentos                                                |
| POST   | `/admin/menu/dishes`                                                                                     | admin                                           | 201; el precio acepta `"12,90"`; `categoryId` inexistente → 400 `INVALID_CATEGORY`                                                         |
| GET    | `/admin/menu/dishes/:id`                                                                                 | admin, staff                                    | `AdminDish`; 404                                                                                                                           |
| PATCH  | `/admin/menu/dishes/:id`                                                                                 | admin (staff: solo `status` `visible`/`hidden`) | Otro campo de staff → 403 `FORBIDDEN`; `imageAlt*` sin foto → 400 `NO_IMAGE`                                                               |
| PUT    | `/admin/menu/dishes/order`                                                                               | admin                                           | `{ ids: number[] }`                                                                                                                        |
| PUT    | `/admin/menu/dishes/:id/image`                                                                           | admin                                           | multipart: `image` (JPEG/PNG/WebP, ≤10 MB) + `altDe` + `altEs`; WebP 400/800/1600 sin EXIF; 415 `UNSUPPORTED_IMAGE`, 413 `IMAGE_TOO_LARGE` |
| DELETE | `/admin/menu/dishes/:id/image`                                                                           | admin                                           | Quita la foto y borra los archivos; las fotos se sirven en `/uploads/dishes/<key>-<w>.webp` (`UPLOADS_DIR`)                                |

## Horario — público (`/api/v1/opening-hours`)

Sin sesión, solo lectura (ADR 0014). Lo usa la página Contacto para el quipu y el estado «abierto ahora».

| Método | Ruta             | Notas                                                                                                                                                                                                                                                                      |
| ------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/opening-hours` | `{ hours: { weekday, opens, closes }[], closures: { from, to }[] }` (`publicOpeningHoursSchema`): horario semanal del panel (0 = domingo, `HH:mm` hora de Berlín, varios tramos por día posibles) y cierres que terminan hoy o después. Nunca incluye el motivo del cierre |

## Eventos (`/api/v1/events` y `/api/v1/admin/events`)

ADR 0021. `startsOn` y `endsOn` son días del restaurante (`YYYY-MM-DD`), ambos incluidos. Respuestas `{ data }`.

| Método | Ruta                                  | Acceso       | Notas                                                                                                                                         |
| ------ | ------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/events`                             | público      | Visibles que no han terminado, el más próximo primero (`publicEventsSchema`), sin estado ni fechas internas                                   |
| GET    | `/admin/events` · `/admin/events/:id` | admin, staff | Todos, también ocultos y terminados. Lista paginada; `state` (`visible`, `hidden`, `ended`) y `q` (título) opcionales                         |
| POST   | `/admin/events`                       | admin        | Multipart: `image` (JPEG, PNG o WebP, 10 MB) + campos de `eventInputSchema` → 201. Sin imagen, último día antes del primero o ya pasado → 400 |
| PATCH  | `/admin/events/:id`                   | admin        | JSON parcial (`eventUpdateSchema`)                                                                                                            |
| PUT    | `/admin/events/:id/image`             | admin        | Multipart `image`: sustituye la imagen y borra la anterior                                                                                    |
| DELETE | `/admin/events/:id`                   | admin        | 204; borra también los archivos                                                                                                               |

## Tienda (`/api/v1/shop` y `/api/v1/admin/shop`)

ADR 0022. No hay endpoint de pedidos: el carrito vive en el navegador y el pedido termina en WhatsApp. Respuestas `{ data }`.

| Método       | Ruta                                               | Acceso       | Notas                                                                                                                                                   |
| ------------ | -------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET          | `/shop`                                            | público      | Categorías visibles con sus productos visibles, también los agotados (`publicShopSchema`); sin las vacías ni campos internos                            |
| GET          | `/admin/shop/categories` · `/:id`                  | admin, staff | Con `productCount`                                                                                                                                      |
| POST · PATCH | `/admin/shop/categories` · `/:id`                  | admin        | `shopCategoryInputSchema`                                                                                                                               |
| DELETE       | `/admin/shop/categories/:id`                       | admin        | 204; con productos → 409 `CATEGORY_HAS_PRODUCTS`                                                                                                        |
| GET          | `/admin/shop/products` · `/:id`                    | admin, staff | Todos, también ocultos. Lista paginada; `categoryId`, `state` (`visible`, `hidden`, `soldOut`, `provisional`, `withoutImage`) y `q` (nombre) opcionales |
| POST         | `/admin/shop/products`                             | admin        | `productInputSchema` → 201; categoría inexistente → 400 `INVALID_CATEGORY`                                                                              |
| PATCH        | `/admin/shop/products/:id`                         | admin, staff | Parcial. El staff solo `status` e `isAvailable`; otra cosa → 403                                                                                        |
| PUT          | `/admin/shop/categories/order` · `/products/order` | admin        | `{ ids }` → 204; lista incompleta, con ids desconocidos o de varias categorías → 400 `INVALID_ORDER`                                                    |
| PUT · DELETE | `/admin/shop/products/:id/image`                   | admin        | Multipart `image`; sustituye o quita la foto y borra los archivos                                                                                       |
| DELETE       | `/admin/shop/products/:id`                         | admin        | 204; borra también la foto                                                                                                                              |

## Reservas — público (`/api/v1/reservations`)

Sin sesión. Respuestas `{ data }`. Fechas `YYYY-MM-DD` y horas `HH:mm` en la zona del restaurante (Europe/Berlin); `startsAt` en ISO UTC. La respuesta nunca incluye email, teléfono, nombre ni comentario.

| Método | Ruta                                        | Notas                                                                                                                                                                                                                                                                                                 |
| ------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/reservations/availability?month=YYYY-MM`  | `{ days: string[], partyMin, partyMax, sameDayOnline }`: días del mes con al menos una franja futura (el aforo no cuenta)                                                                                                                                                                             |
| GET    | `/reservations/availability?date=…&party=N` | `{ slots: { time, startsAt, available }[] }` con el aforo aplicado para ese tamaño de grupo; `party` fuera de `partyMin..partyMax`, ambas formas a la vez o ninguna → 400 `VALIDATION_ERROR`                                                                                                          |
| POST   | `/reservations`                             | Cuerpo `reservationRequestSchema` (`website` es el honeypot: relleno → 201 falso sin guardar ni enviar nada) → 201 `{ publicId, startsAt, partySize, status: 'pending' }`. Envía correo `received` al cliente y aviso al personal (un fallo de correo no anula la reserva). Límite: 5 por 10 min e IP |

Errores de `POST`: `partySize` fuera de rango o cuerpo inválido → 400 `VALIDATION_ERROR`; franja inexistente, pasada, cerrada o fuera de plazo → 400 `SLOT_UNAVAILABLE`; sin aforo (también bajo concurrencia: la comprobación se serializa con un bloqueo de `reservation_settings`) → 409 `SLOT_FULL`; demasiadas solicitudes → 429 `RATE_LIMITED`.

## Reservas — configuración (`/api/v1/admin/reservation-settings`)

Requieren sesión; lectura para admin y staff, escritura solo admin. Las escrituras exigen `Origin` de la web y `Content-Type: application/json`. Respuestas `{ data }`. Días 0 = domingo; horas `HH:mm` en rejilla :00/:30; fechas `YYYY-MM-DD` (Europe/Berlin).

| Método | Ruta                                                | Acceso       | Notas                                                                                                                                 |
| ------ | --------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/admin/reservation-settings/hours`                 | admin, staff | `{ hours: OpeningHours, hoursConfirmed }`                                                                                             |
| PUT    | `/admin/reservation-settings/hours`                 | admin        | `{ hours }`: reemplaza la semana entera en una transacción y marca `hoursConfirmed`; solape o rango inválido → 400 `VALIDATION_ERROR` |
| GET    | `/admin/reservation-settings/closures`              | admin, staff | Cierres con `toDate` de hoy en adelante, por `fromDate`; cada uno con `id`                                                            |
| POST   | `/admin/reservation-settings/closures`              | admin        | `{ from, to, reasonDe?, reasonEs? }` → 201; `from > to` → 400                                                                         |
| DELETE | `/admin/reservation-settings/closures/:id`          | admin        | 204; 404 `NOT_FOUND`                                                                                                                  |
| GET    | `/admin/reservation-settings/settings`              | admin, staff | `ReservationSettings`                                                                                                                 |
| PATCH  | `/admin/reservation-settings/settings`              | admin        | Parcial; se fusiona con lo actual y se valida el conjunto (p. ej. `partyMin ≤ partyMax`); clave desconocida → 400                     |
| GET    | `/admin/reservation-settings/templates`             | admin, staff | Las 8 plantillas `{ kind, lang, subject, body }`                                                                                      |
| PUT    | `/admin/reservation-settings/templates/:kind/:lang` | admin        | `kind`: received, confirmed, rejected, cancelled; `lang`: de, es; `subject` ≤ 150, `body` ≤ 4000; kind o lang inválidos → 400         |

## Reservas — gestión (`/api/v1/admin/reservations`)

Todo para `admin` y `staff`. `:id` es el id numérico; inválido → 400 `VALIDATION_ERROR`.

| Método | Ruta                                               | Descripción                                                                                                                                                                                                                                                                                                                                                                      |
| ------ | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/admin/reservations?from=&to=&status=` (paginada) | Reservas entre dos días locales, ambos incluidos (`YYYY-MM-DD`, hora de Berlín), por fecha y hora; `from` obligatorio, `to` opcional (sin él, el máximo: 366 días; más → 400), `status` opcional. Cada una: `id, publicId, startsAt, partySize, name, phone, email, comment, lang, status, decidedAt, lastEmailFailed`                                                           |
| GET    | `/admin/reservations/pending-count`                | `{ count }`: pendientes con `startsAt` futuro                                                                                                                                                                                                                                                                                                                                    |
| GET    | `/admin/reservations/:id`                          | La reserva + `events: [{ id, fromStatus, toStatus, actorName, subject, message, emailStatus, createdAt }]`; 404 `NOT_FOUND`                                                                                                                                                                                                                                                      |
| GET    | `/admin/reservations/:id/message-preview?status=`  | `status`: confirmed, rejected o cancelled (otro → 400). `{ subject, body, lang }`: plantilla del idioma del cliente ya rellenada                                                                                                                                                                                                                                                 |
| PATCH  | `/admin/reservations/:id/status`                   | Cuerpo `reservationStatusChangeSchema`: `{ status, message? ≤2000, subject? ≤150, notify? = true }` → `{ reservation, emailStatus }`. `message`/`subject` solo con confirmed, rejected o cancelled (si no, 400). En una reserva ya anonimizada nunca se envía correo (`emailStatus: skipped`; con `message`/`subject` → 400). Transición no permitida → 409 `INVALID_TRANSITION` |
| POST   | `/admin/reservations/:id/resend-email`             | Reenvía el último mensaje de decisión (si el estado actual sigue siendo ese) y añade un evento; si no hay nada que reenviar → 409 `NOTHING_TO_RESEND`; si el último evento tiene menos de 60 s → 429 `RESEND_TOO_SOON`                                                                                                                                                           |

Al decidir (confirmed, rejected, cancelled) con `notify` el cliente recibe un correo: asunto y texto salen de la plantilla de su idioma, salvo que el personal envíe `subject`/`message` (se envían tal cual, sin rellenar variables: la vista previa ya lo hizo). Se guarda el texto enviado en el evento. `emailStatus`: `sent`, `failed` (el cambio de estado **no** se revierte; usar `resend-email`), `skipped` (`notify: false`) o `null` (completed, no_show). Se guardan `decidedBy` y `decidedAt`.

## Códigos de error

| Código                | HTTP | Cuándo                                                  |
| --------------------- | ---- | ------------------------------------------------------- |
| `UNAUTHORIZED`        | 401  | Sin sesión o sesión caducada                            |
| `FORBIDDEN`           | 403  | Rol insuficiente o cuenta bloqueada                     |
| `NOT_FOUND`           | 404  | Ruta inexistente                                        |
| `INVALID_JSON`        | 400  | Cuerpo JSON mal formado                                 |
| `VALIDATION_ERROR`    | 400  | Entrada inválida; `details` = errores por campo         |
| `SLOT_UNAVAILABLE`    | 400  | Franja de reserva inexistente, pasada o cerrada         |
| `SLOT_FULL`           | 409  | La franja ya no tiene aforo para el grupo               |
| `INVALID_TRANSITION`  | 409  | Cambio de estado de reserva no permitido                |
| `NOTHING_TO_RESEND`   | 409  | No hay mensaje de decisión que reenviar                 |
| `RESEND_TOO_SOON`     | 429  | Reenvío a menos de 60 s del último evento de la reserva |
| `RATE_LIMITED`        | 429  | Demasiadas peticiones desde la misma IP                 |
| `INVALID_CATEGORY`    | 400  | El plato apunta a una categoría inexistente             |
| `INVALID_ORDER`       | 400  | La lista de orden incluye ids desconocidos              |
| `NO_IMAGE`            | 400  | Texto alternativo de un plato sin foto                  |
| `CATEGORY_HAS_DISHES` | 409  | Archivar una categoría con platos no archivados         |
| `PAYLOAD_TOO_LARGE`   | 413  | Cuerpo de más de 100 kB                                 |
| `INTERNAL_ERROR`      | 500  | Error no controlado (sin detalles en producción)        |
