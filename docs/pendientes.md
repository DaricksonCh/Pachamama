# Pendientes del restaurante

Datos que **faltan o son provisionales**. Aquí se van anotando a medida que aparecen; cuando el restaurante confirme un dato, se cambia en la web (o en el panel `/admin`) y se marca como hecho.

Regla: **no se publica** la web con datos marcados como provisionales sin que el usuario lo apruebe. `npm run check:publish` lo comprueba (datos del restaurante y legales, teléfono/email de relleno, lorem ipsum, platos y productos de la tienda provisionales visibles y fotos que faltan en disco) y debe estar en verde antes de publicar (M4).

Leyenda: ⏳ pendiente · ✅ confirmado

## Datos de contacto y horario

| Dato      | Valor provisional                                                                                              | Estado |
| --------- | -------------------------------------------------------------------------------------------------------------- | ------ |
| Horario   | Martes a domingo, 13:00–22:00 · Lunes cerrado (el horario real se guarda desde `/admin/reservations/settings`) | ⏳     |
| Dirección | Am Gaswerk 1, 28197 Bremen                                                                                     | ✅     |
| Teléfono  | +49 1521 4982818 (confirmado por el usuario el 2026-11-23)                                                     | ✅     |
| Email     | pachamamarestaurantperu@gmail.com (confirmado por el usuario el 2026-11-23)                                    | ✅     |
| Reservas  | Email que recibe los avisos de reservas: PENDIENTE                                                             | ⏳     |
| Dominio   | Se compra uno nuevo al publicar (el anterior caducó)                                                           | ⏳     |
| Logo SVG  | Solo hay PNG de 600 px; falta el vectorial original                                                            | ⏳     |

## Técnico antes de publicar

| Tema                           | Situación                                                                                                                                                                                                                                                           | Estado |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Fotos de platos                | 5 platos visibles apuntan a fotos que no están en `apps/api/uploads` (Tamal de Pollo, Causa veggie, Solterito, Empanadas, Jalea Mixta). Volver a subirlas desde el panel o recargar la carta con `--photos` en el servidor.                                         | ⏳     |
| Mapa de Contacto               | `apps/web/public/images/map/kontakt-karte.webp`: 9 teselas de tile.openstreetmap.org (zoom 16, descarga única autorizada el 2026-11-22, coordenadas de Nominatim 53.07536, 8.78354), unidas en local. © OpenStreetMap-Mitwirkende, ODbL.                            | ✅     |
| Proveedor SMTP + AVV           | Elegir proveedor SMTP en la UE y firmar el contrato de encargo; rellenar `legal.smtpProvider` (Datenschutz) y las variables SMTP del servidor. `check:publish` falla hasta entonces.                                                                                | ⏳     |
| Retención del buzón de avisos  | Fijar cuánto tiempo se conservan los correos de aviso en el buzón del restaurante y en el proveedor de correo; rellenar `legal.mailboxRetention` (Datenschutz). `check:publish` falla hasta entonces.                                                               | ⏳     |
| Conexión a MySQL en producción | Si MySQL no está en la misma máquina que la API (p. ej. otro contenedor), `mysql2` exige TLS o la clave pública del servidor (`apps/api/src/db/connection-security.ts`). Configurarlo al montar el servidor.                                                        | ⏳     |
| Cron de `db:cleanup`           | Programar a diario en el servidor (sesiones caducadas y anonimización de reservas a los 90 días)                                                                                                                                                                    | ⏳     |
| Logs del servidor (IPs)        | Cuadrar la Datenschutzerklärung con la configuración real de nginx (qué se guarda y cuánto tiempo)                                                                                                                                                                  | ⏳     |
| Fotos más grandes              | Causa y quinua solo tienen versión de 640 px (se ven algo blandas en pantallas retina)                                                                                                                                                                              | ⏳     |
| Fotos de stock provisionales   | Cabecera de Inicio (mercado andino), cocina de Inicio (3 rombos), bloque de cocina y galería de Historia usan 11 fotos de Pexels (`stock-*`, lista y autores en `docs/creditos-fotos.md`). Sustituirlas por las fotos profesionales del restaurante cuando lleguen. | ⏳     |
| Precios de la portada          | Los 3 platos de la portada toman el precio de la carta buscando su nombre en alemán. Si se renombra uno en `/admin`, su tarjeta sale sin precio: actualizar `FEATURED` en `home-kitchen.tsx`.                                                                       | ⏳     |

## Impressum (obligatorio en Alemania)

| Dato                                                                             | Valor                           | Estado |
| -------------------------------------------------------------------------------- | ------------------------------- | ------ |
| Razón social / nombre                                                            | PENDIENTE                       | ⏳     |
| Titular o representante                                                          | PENDIENTE                       | ⏳     |
| Dirección legal                                                                  | PENDIENTE                       | ⏳     |
| USt-IdNr. (número de IVA)                                                        | PENDIENTE                       | ⏳     |
| Registro mercantil (si hay)                                                      | PENDIENTE                       | ⏳     |
| Forma jurídica                                                                   | PENDIENTE                       | ⏳     |
| Responsable del contenido (§ 18 Abs. 2 MStV)                                     | PENDIENTE                       | ⏳     |
| Confirmar que la dirección legal es la del local                                 | Provisional (usa Am Gaswerk 1)  | ⏳     |
| Confirmar «ni dispuestos ni obligados» a arbitraje de consumo (§ 36 VSBG)        | Texto provisional               | ⏳     |
| Proveedor de hosting (UE) y contrato de encargo (AVV)                            | PENDIENTE                       | ⏳     |
| Plazo de conservación de los logs del servidor web (nginx)                       | PENDIENTE (la API no guarda IP) | ⏳     |
| Revisión jurídica de Impressum y Datenschutzerklärung por el titular o un asesor | Textos en borrador (22.11.2026) | ⏳     |

## Contenidos

| Contenido                                      | Situación                                                                | Estado |
| ---------------------------------------------- | ------------------------------------------------------------------------ | ------ |
| Historia del restaurante                       | Texto de relleno (lorem ipsum)                                           | ⏳     |
| Inicio: Historia y Cocina                      | Texto de relleno (lorem ipsum, ADR 0015)                                 | ⏳     |
| Textos en español de la carta                  | Traducidos del alemán/inglés por la IA; revisar                          | ⏳     |
| Textos en inglés (web, carta, correos y panel) | Traducidos del alemán por la IA (ADR 0020); revisar, sobre todo la carta | ⏳     |
| Textos legales en español e inglés             | Traducciones de cortesía; revisarlas con la versión alemana              | ⏳     |

## Carta (del PDF `material/menu/menu.pdf`)

Dudas encontradas al pasar la carta a la base de datos (`npm run db:seed:menu`). Cada plato afectado se carga visible con el valor más probable, marcado como "provisional" y con la duda en la nota, para corregirlo desde el panel.

| Plato                                     | Duda                                                                                                                                                                                                                 | Estado |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Papa rellena vegan                        | Aparecen dos precios: 8,50 € y 8,00 €. Cargado con 8,50 € (junto al nombre)                                                                                                                                          | ⏳     |
| Tamal de Pollo                            | Sin precio claro: cargado con 8,00 € (precio suelto de la página)                                                                                                                                                    | ⏳     |
| Causa Acevichada                          | Dos precios: 13,00 € y 10,00 €. Cargado con 13,00 € (junto al nombre)                                                                                                                                                | ⏳     |
| Tiradito                                  | Sin precio en el PDF: se pone 13,00 € provisional (decidido el 2026-11-21)                                                                                                                                           | ⏳     |
| Anticuchos Veganos / de Carne             | Precios 15,00 € y 17,90 €: ¿cuál es de cada uno? Cargados veganos 15,00 € y de carne 17,90 €                                                                                                                         | ⏳     |
| Crema de Oliva / Crema Pikante            | Precios 4,00 € y 1,90 €: ¿cuál es de cada uno? Cargadas Oliva 4,00 € y Pikante 1,90 €                                                                                                                                | ⏳     |
| Arroz Chaufa Vegano / Vegetarian          | Alérgeno "R" no existe en la lista (A–N): descartado (el Mixto no lo lleva)                                                                                                                                          | ⏳     |
| Platos sin alérgenos                      | Tamal vegan, Causa veggie, Ceviche de Setas, Seco a la Norteña, Seco a la limeña, Arroz con Pollo, Anticuchos (los 4), Tostones, Yuca frita, extras y dips                                                           | ⏳     |
| Ceviche de Setas / Aji de Champiñones     | El PDF dice "Pilsen/Pilse" (cerveza): se interpreta como "Pilze" (setas)                                                                                                                                             | ⏳     |
| Arroz con Marisco                         | La versión inglesa dice "chocolate"; se interpreta como "choclo"                                                                                                                                                     | ⏳     |
| Alérgenos que faltan según la descripción | Leche de Tigre (apio → I), Ceviche entrante (apio, calamar, pulpo, mejillones → I, N), Arroz Chaufa (sésamo → K; el vegetariano lleva huevo → C), Ají de Gallina (huevo → C), Causa veggie y Huevo frito (huevo → C) | ⏳     |
| Arroz Chaufa Vegano                       | Lleva salsa de ostión (N): no es vegano. Mientras tanto va SIN etiqueta vegana. ¿Se cambia la salsa (y se pone la etiqueta) o se renombra el plato?                                                                  | ⏳     |
| Chicharrón de Calamar                     | En el PDF está en la página de sopas y ensaladas; se ha dejado ahí (se mueve desde el panel)                                                                                                                         | ⏳     |

## Diseño y PDF (anotado por el usuario el 2026-11-22)

| Tarea                          | Detalle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Estado |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Fotos provisionales en platos  | El 24.11.2026 se puso una foto a los 45 platos que no tenían, en rotación con las fotos propias y las de stock (`material/fotos-stock`): **no coinciden con el plato**. Cambiarlas desde `/admin` por las fotos reales. Las de stock no deben quedarse como foto de un plato (ver `docs/creditos-fotos.md`).                                                                                                                                                                                                                                                                                                            | ⏳     |
| Revisar diseño en dispositivos | Revisar la web en distintos dispositivos; el diseño actual no resulta muy agradable y puede cambiar. Idea de referencia: [muchosmas.eu/la-historia](https://www.muchosmas.eu/la-historia): bloques alternos en bucle (texto a la izquierda y foto a la derecha; debajo, foto a la izquierda y texto a la derecha), con texto principal (lorem por ahora) y foto de fondo. **Historia rediseñada el 23.11.2026 (ADR 0013, maqueta D) y Contacto el mismo día (ADR 0014, postal + quipu)**; Inicio rediseñada el mismo día (ADR 0015) con horario vivo del panel; faltan las demás páginas con la misma regla de bloques. | ⏳     |

## Fase 7 — mejoras menores

Hallazgos de las revisiones que no se corrigieron en el momento (ni seguridad ni accesibilidad).

- "1 personas/Personen" en plural en las plantillas de correo.
- Carrera en la caché de ajustes mientras hay una carga en curso.
- La caché de ajustes es por proceso (se asume un único proceso de la API).
- El tiempo de respuesta del honeypot se distingue del de una reserva real.
- El límite por IP puede afectar a quienes comparten NAT.
- Un reenvío entre el commit del PATCH y el envío del correo puede duplicar el mensaje.
- El calendario de la web se limita a 12 meses.
- La disponibilidad del mes ignora el tamaño del grupo.
- Faltan tests: refresco de «hoy», tramos del contador, formulario de añadir cierre y payload al guardar una plantilla.
- `check:publish` no comprueba las variables SMTP (`SMTP_HOST`, `MAIL_FROM`, TLS); solo las valida el arranque en producción.
- `closureSchema` no limita el rango máximo de un cierre.
- El SQL de la retención (anonimización) vive fuera del repositorio de reservas.
- Tipos duplicados: `EmailKind`, `ReservationLang` y `ReservationMessageKind` existen en la API y en `shared`.
- `PATCH` de ajustes se ejecuta sin transacción.
- El límite de reservas por IP y las redes con NAT compartido: revisar antes de M4.
- La guarda de publicación comprueba la subcadena `/example/`.
- La retención usa una lista IN sin límite si hay un atraso enorme.
- `createMemoryMailer` vive en un archivo de producción.

## Historia (ADR 0013) — mejoras menores

- Pista de teclado (`aria-describedby`) en la pista de fotos de la galería.
- El bloque del nombre se lee «Pacha igual tierra»: valorar una lista de definiciones o un `aria-label`.

## Inicio (ADR 0015) — pendientes

- **Turnos partidos** (mañana y tarde-noche): el horario de Inicio ya los muestra (una línea por grupo de días), pero hay que revisar cómo se ven cuando el restaurante tenga su horario real. Decidido por el usuario el 2026-11-23: no entrar en detalle por ahora.
- Textos reales de los bloques Historia y Cocina de Inicio (ahora lorem).

## Rediseño Figma de Inicio y carta (2026-12-10) — pendientes

- Cabecera estrecha en ventanas de unos 1024 px (visto el 2026-12-28): el nombre se sale de su recuadro, toca «Speisekarte» y aparece desplazamiento horizontal. Subir el punto de corte del menú o reducir los espacios.
- Fotos provisionales de platos y productos en la Inicio: sustituir por las reales.
- Nombres de la familia en la Inicio: confirmar con el restaurante.
- Separación comida/bebida en la carta: hoy por palabras clave; lo robusto sería una columna `kind` en la BD.

## Tienda (ADR 0022) — antes de publicar

- **Productos, precios, cantidades y alérgenos:** los 9 son de muestra e inventados (`npm run db:seed:shop`), marcados como provisionales. Sustituirlos en `/admin/shop`; `check:publish` falla hasta entonces.
- **Fotos:** son de stock (`docs/creditos-fotos.md`), no del producto real. Cambiarlas por las propias.
- **Alimentos envasados (LMIV):** en venta a distancia hay que dar antes del pedido ingredientes, alérgenos, cantidad neta y operador responsable; en el vino, también grado alcohólico y origen. Decidir con el restaurante qué se vende y añadir lo que falte (hoy cabe en la descripción).
- **IVA:** la web dice «Precios con IVA incluido»; si el restaurante es Kleinunternehmer (§ 19 UStG), cambiar `shop.prices`.
- **Alérgenos sin marcar:** la web no distingue «no contiene» de «sin rellenar»; repasar cada producto antes de publicar.
- **Destilados:** si se venden, conviene una edad mínima por producto (16 o 18) en vez del aviso general.
- **Desistimiento (§§ 312c, 312g, 355 BGB; Art. 246a EGBGB):** si el pedido se cierra por WhatsApp puede ser un contrato a distancia con 14 días para desistir. El abogado debe decidir entre dar esa información o dejar el mensaje como reserva sin compromiso y cerrar la compra en el local; también si aplica el botón de desistimiento (§ 356a BGB).
- **Envases:** confirmar si alguna botella lleva Pfand (hay que mostrarlo aparte del precio, § 7 PAngV) y el registro LUCID (VerpackG).
- **Accesibilidad (BFSG):** confirmar que el restaurante es microempresa; si no, falta la declaración de accesibilidad.
- **WhatsApp Business:** confirmar que +49 1521 4982818 lo usa, aceptar su contrato de encargo (DPA) y fijar cuándo se borran los chats.
- **WhatsApp a clientes de reservas:** el abogado debe confirmar la base legal de escribirles por WhatsApp (o pedir consentimiento) y el texto añadido en «Tischreservierungen».
- **Privacidad:** el apartado «Shop und Bestellung per WhatsApp» es un borrador; falta la revisión legal, como en el resto de la página.
- **Permisos de venta:** confirmar con el restaurante que puede vender vino y productos envasados para llevar.

## Publicación (M4): hosting y correo (propuesto el 2026-12-10)

Idea aceptada por el usuario; falta convertirla en ADR al empezar M4.

- **Hosting:** VPS de Hetzner en Alemania (CX pequeño, ≈4–8 €/mes, con copias automáticas). Cuenta y AVV a nombre del restaurante.
- **Docker solo en producción** (Caddy con HTTPS automático + API + MySQL); en desarrollo se sigue sin Docker.
- **Demo para el cliente:** en el propio servidor de Hetzner, no en Vercel (Vercel no tiene API ni MySQL y el plan Hobby no permite uso comercial).
- **Dominio:** comprarlo a nombre del restaurante (≈10 €/año).
- **Correo de envío:** Brevo (UE, plan gratuito de 300 correos/día, con AVV), desde una dirección del dominio (p. ej. `reservas@<dominio>`). El Gmail gratuito no sirve para enviar (no tiene AVV); se queda para **recibir** los avisos de reservas. Alternativa: Google Workspace (≈7 €/mes, con AVV).
- **Mantenimiento:** actualizaciones de seguridad automáticas, copias diarias de MySQL fuera del servidor (p. ej. Storage Box) con prueba de restauración, aviso de caídas (p. ej. UptimeRobot) y revisión de unos 15 min al mes.
- **Coste aproximado:** 5–9 €/mes en total.

## Inglés (ADR 0020) — mejoras menores

- El aviso de traducción de las páginas legales (es/en) no enlaza a la versión alemana.
- El panel no avisa si cambia la descripción alemana de un plato y la inglesa se queda antigua; «Sin inglés» solo mira el nombre, no la descripción.
- Falta un test de `--fill-en` con fotos (rellenar el texto alternativo inglés y no pisar uno ya escrito).
- `migrations.test.ts` deshace siempre la última migración: con la siguiente dejará de probar la vuelta atrás de la de inglés.
- Entre 1024 y 1279 px Instagram solo está en el pie, para que la cabecera quepa en una línea.
- A 320 px de ancho el pie de página se sale unos 4 px (WCAG 1.4.10, en toda la web).

## Panel: reservas (revisión del 2026-12-28) — mejoras menores

- El calendario muestra como abiertos («Libre») los días pasados que tuvieron un cierre: la API solo devuelve cierres vigentes o futuros.
- «Ver las N pendientes» del inicio del panel puede abrir una lista con más de N: la lista incluye las de hoy cuya hora ya pasó.
- La política de privacidad no dice cuánto se guardan los chats de WhatsApp sobre reservas (Art. 13 DSGVO): añadirlo en de/es/en cuando el restaurante fije el plazo y pasarlo al abogado.

## Panel: sesión (revisión del 2026-12-28)

- **Duración de la sesión (falta decidir):** el sondeo cada minuto cuenta como actividad y alarga la sesión en el servidor sin nadie delante; además, `requireAuth` parece no reenviar la cookie renovada, así que caducaría a los 7 días del login pese a lo que dice `security-privacy.md` (sin comprobar en ejecución). Lo más simple: máximo fijo de 7 días.
