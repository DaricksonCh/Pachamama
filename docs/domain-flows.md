# Flujos de negocio — Pachamama

Tres procesos **independientes** (tablas, endpoints y pantallas separados). No se mezclan aunque se parezcan.

Reglas comunes:

- Todo se **paga en el local**. No hay pagos online.
- El cliente **no necesita cuenta**: deja nombre, email, teléfono y acepta la política de privacidad.
- Cada solicitud nace en `pending` y la confirma o rechaza el personal desde `/admin`.
- Cada cambio de estado relevante envía un email al cliente (en su idioma) y queda registrado (quién y cuándo).
- Las transiciones válidas las controla el **service**; cualquier otra devuelve error.

## 1. Reservas

```
pending ──► confirmed ──► completed
   │            ├──────► no_show
   │            └──────► cancelled
   └──────► rejected
(pending también puede pasar a cancelled)
```

| Dato         | Notas                                                   |
| ------------ | ------------------------------------------------------- |
| Fecha y hora | Dentro del horario y fuera de cierres (`opening-hours`) |
| Personas     | Mín./máx. configurable                                  |
| Contacto     | Nombre, email, teléfono                                 |
| Comentario   | Opcional (alergias, ocasión…)                           |

**Decidido (ADR 0012):** confirmación manual **y** aforo por franja. Toda reserva entra como `pending`; el aforo (30 por franja por defecto) se comprueba al crearla y se serializa con `SELECT … FOR UPDATE` (409 `SLOT_FULL`). Franjas de 30 min en hora de Berlín, fechas en UTC.

**Panel (`/admin/reservations`):** calendario mensual por defecto (en móvil, la semana del día elegido) con el día al lado, franja a franja, y una lista como segunda vista. La ocupación cuenta pendientes, confirmadas y completadas, aunque haya un filtro puesto. La búsqueda no sale del navegador ni va a la URL.

**Inicio del panel (`/admin`):** primero lo que espera respuesta (se confirma ahí mismo, con el mismo mensaje al cliente) y los avisos: correos fallidos, reservas pasadas sin cerrar y solicitudes pasadas sin responder. Al lado, las llegadas de hoy; debajo, los próximos 7 días y lo que falta en la carta y la tienda.

**Correos y mensaje al cliente:**

1. Al crear la reserva: correo `received` al cliente (en su idioma) y aviso al personal. Un fallo de correo no anula la reserva.
2. Al confirmar, rechazar o cancelar, el panel muestra el texto predeterminado (plantilla editable, variables `{name} {date} {time} {party}`); el personal puede cambiar asunto y cuerpo, o no enviar correo.
3. Se guarda en el historial el asunto y el cuerpo enviados y el resultado (`sent`, `failed`, `skipped`). Si falló, se puede reenviar.
4. Anonimización 90 días después de la fecha (`db:cleanup`).

## 2. Pedidos gastronómicos (para recoger)

```
pending ──► confirmed ──► ready ──► picked_up
   │            └───────────┴────► cancelled
   └──────► rejected
```

| Dato                | Notas                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------- |
| Platos y cantidades | Del menú activo; el precio se **copia** al pedido (no cambia si luego cambia la carta) |
| Hora de recogida    | Franja dentro del horario; límites de pedidos por franja a decidir                     |
| Contacto            | Nombre, email, teléfono                                                                |
| Total               | Calculado en el servidor, nunca el que envía el navegador                              |

## 3. Tienda (pedido por WhatsApp, ADR 0022)

```
catálogo ──► carrito en el navegador ──► mensaje de WhatsApp ──► el personal confirma en el chat
```

- La web no guarda pedidos, contactos ni estados: no se aplican aquí las reglas comunes de solicitudes y correos.
- El carrito guarda solo id y cantidad; precios y disponibilidad salen siempre de la API.
- Lo agotado, oculto o borrado que siga en un carrito no entra en el total ni en el mensaje; se avisa y se puede quitar.
- Sin stock numérico: el personal marca cada producto como disponible o agotado.
- El total del mensaje es orientativo; el restaurante confirma, y se recoge y se paga en el local.

## Contenido gestionado desde el panel

| Contenido          | Notas                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| Horarios y cierres | Horario semanal + excepciones (festivos, vacaciones)                                                     |
| Menú               | Categorías, platos, precios, alérgenos, imagen, disponible sí/no, textos de/es/en                        |
| Eventos            | Imagen, inicio y fin obligatorios; título y descripción opcionales de/es/en. Visibles hasta que terminan |
| Tienda             | Categorías y productos: precio, contenido, alérgenos, alcohol, foto, orden, visible y agotado            |
| Noticias y avisos  | Publicación con fecha; avisos destacados (p. ej. "cerrado el lunes")                                     |
| Multimedia         | Fotos y vídeos de la galería                                                                             |
| Historia y legales | Textos de/es/en                                                                                          |

## Roles

| Rol     | Puede                                                                         |
| ------- | ----------------------------------------------------------------------------- |
| `admin` | Todo, incluido gestionar usuarios del personal                                |
| `staff` | Gestionar reservas, pedidos, compras, horarios del día, menú (disponibilidad) |

Roles definitivos pendientes de confirmar.
