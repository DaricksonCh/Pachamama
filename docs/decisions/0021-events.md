# 0021 — Eventos: modal al llegar y bloque en Inicio

- **Fecha:** 2026-12-28
- **Estado:** Aceptada (reemplaza a 0019 en lo que toca a la página Events)

## Contexto

El cliente no quiere una página de eventos. Quiere anunciar cada evento con su cartel: en un modal al entrar en la web y en el bloque de eventos de Inicio.

## Decisión

- **Fuera la página:** se borran la vista, sus rutas (`/de/events`, `/es/eventos`, `/en/events`, que ahora llevan a Inicio), el enlace del menú y el botón de Inicio.
- **Datos:** tabla `events` (migraciones `2026_12_28_002_events` y `2026_12_28_003_event_dates`). Obligatorios: imagen, primer día y último día (sin hora: si importa, va en el cartel o en la descripción). Título y descripción, opcionales en cada idioma; si falta uno se usa otro (`firstLocalizedText`), marcado con su `lang`.
- **Visibilidad:** se ve desde que se publica hasta el final de su último día, sin pasos manuales. El panel (`/admin/events`) permite ocultar y borrar; el borrado es definitivo. Solo `admin` escribe; `staff` consulta.
- **Modal:** muestra el evento más próximo, una vez por carga de la web y cuando la página ha terminado de cargar. Cambiar de vista o de idioma no lo repite. No sale si se entra directamente en reservas, Impressum o Datenschutz.
  Si el visitante cambia de vista antes de que se abra, o la primera respuesta no trae eventos, ya no sale.
- **Sin guardar nada en el dispositivo:** el «ya mostrado» vive en memoria. Recordarlo entre visitas pediría `localStorage`, y eso puede exigir consentimiento (TDDDG § 25).
- **Diseño «Cartel colgado»** (elegido entre 3 maquetas): el cartel cuelga de un cordón. El modal enseña solo el cartel, lo más grande posible, y el botón de reservar; título, fecha y descripción quedan para lectores de pantalla y a la vista en Inicio. Espera a que la imagen esté descargada y aparece con un fundido de algo más de un segundo. La imagen nunca se recorta: se guardan su ancho y su alto para reservar el hueco.
- **Imágenes:** el código de subida de la carta pasa a `apps/api/src/lib/images` y lo comparten los dos módulos.

## Consecuencias

- Quien recarga la página vuelve a ver el modal.
- El botón de reservar abre el formulario normal, sin la fecha del evento.
- El texto que va dentro de la imagen no lo lee un lector de pantalla: el formulario pide repetirlo en la descripción.
- Un evento visible en la BD de los e2e abriría el modal en los demás tests: `events.spec.ts` simula la respuesta pública y crea los suyos ocultos.
