# Seguridad y privacidad (DSGVO / RGPD) — Pachamama

El sitio está dirigido a público de habla alemana y trata datos personales (nombre, email, teléfono) ⇒ aplica el **RGPD / DSGVO**. Este documento es la guía técnica; los textos legales finales (Impressum, Datenschutzerklärung) deben revisarse por el responsable del restaurante o un asesor.

## Seguridad de la aplicación

| Tema         | Medida                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Validación   | Todo input externo validado con Zod en el servidor (aunque ya se valide en el navegador)                                                                                                    |
| Autorización | Cada endpoint admin con `requireAuth` + `requireRole`; denegar por defecto                                                                                                                  |
| Sesiones     | Better Auth; cookies `httpOnly`, `secure` (`__Secure-pachamama.*`) en producción, `sameSite=lax`. Ver "Autenticación del personal"                                                          |
| Contraseñas  | Hash scrypt (Better Auth); 12–128 caracteres, sin reglas de complejidad (NIST SP 800-63B); sin registro público                                                                             |
| Cabeceras    | `helmet` con Content-Security-Policy estricta                                                                                                                                               |
| CORS         | Origen explícito (`WEB_ORIGIN`) y `credentials: true`; en dev, proxy de Vite (mismo origen)                                                                                                 |
| Abuso / spam | `express-rate-limit` en formularios públicos y login; honeypot; anti-bot (Turnstile u otro) a decidir                                                                                       |
| SQL          | Solo consultas parametrizadas (query builder/ORM), nunca concatenar SQL                                                                                                                     |
| Subidas      | Solo usuarios autenticados; lista blanca de tipos MIME y tamaño máximo; nombres de archivo generados                                                                                        |
| Importes     | Precios y totales calculados en el servidor                                                                                                                                                 |
| Secretos     | Solo en `.env` (fuera de Git); `.env.example` sin valores reales                                                                                                                            |
| Errores      | Sin trazas ni detalles internos en respuestas de producción                                                                                                                                 |
| Logs         | Sin datos personales ni tokens: los logs de peticiones solo guardan método, ruta (sin query) y estado; nada de IP, user agent ni cabeceras. La auditoría de login registra solo el `userId` |
| Dependencias | `npm audit` en CI; actualizaciones periódicas                                                                                                                                               |

## Autenticación del personal (fase 3)

| Tema                 | Medida                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Alta de usuarios     | Solo un admin (`npm run admin:create` o el panel). Sin registro público                                                                                                                                                                                                                                                                                                                                            |
| Roles                | `admin` (gestiona usuarios, **sin** permiso de suplantar a otros) y `staff`. Rol desconocido o vacío → sin acceso                                                                                                                                                                                                                                                                                                  |
| Sesión               | 7 días, se renueva una vez al día con actividad; acciones sensibles exigen login de menos de 1 hora                                                                                                                                                                                                                                                                                                                |
| Fuerza bruta         | 5 intentos de login por minuto e IP → 429. Contador en memoria (válido con un solo proceso de la API)                                                                                                                                                                                                                                                                                                              |
| CSRF                 | Better Auth: comprobación de origen y Fetch Metadata. `/api/v1`: middleware `csrf` (Origin = `WEB_ORIGIN`, o `Sec-Fetch-Site: same-origin`; cuerpo solo JSON/multipart) en POST/PUT/PATCH/DELETE                                                                                                                                                                                                                   |
| Bloqueo              | Un usuario bloqueado pierde el acceso al momento, también con la sesión abierta                                                                                                                                                                                                                                                                                                                                    |
| Cierre de sesión     | Al cerrarla o caducar, el login borra de la memoria de la pestaña los datos del panel (`login-page.tsx`). Las consultas con datos privados llevan siempre la clave `['admin', …]`                                                                                                                                                                                                                                  |
| Caché                | Todas las respuestas de `/api` llevan `Cache-Control: no-store` (equipos compartidos del local). Excepción: `/api/v1/menu` y `/api/v1/menu/pdf` (sin datos personales) usan `no-cache` + ETag                                                                                                                                                                                                                      |
| Límite de peticiones | `/api/v1`: 300/min por IP; subida de fotos (platos, eventos y tienda): 30 por 10 min cada una; `GET /menu/pdf`: 30/min (429 `RATE_LIMITED`, cabeceras `RateLimit`). Configurable con `RATE_LIMIT_API_PER_MIN`, `RATE_LIMIT_IMAGE_PER_10MIN`, `RATE_LIMIT_PDF_PER_MIN`; contador en memoria (un solo proceso) y IP real vía `TRUST_PROXY`                                                                           |
| `/uploads`           | Fotos de la carta y de la tienda y carteles de eventos con `X-Content-Type-Options: nosniff`. Ocultar un evento no retira su imagen (quien tenga la URL la sigue viendo): para retirarla hay que borrarlo. En producción deben servirse **desde el mismo origen que la web** (nginx hace de proxy de `/uploads`): helmet pone `Cross-Origin-Resource-Policy: same-origin` y un origen distinto no podría cargarlas |

### Despliegue: IP real del cliente (obligatorio)

El límite de intentos depende de conocer la IP real. Express solo se fía de `X-Forwarded-For` si viene de un proxy de confianza (`TRUST_PROXY`, por defecto `loopback`), y pasa a Better Auth una única IP calculada por él.

- La API escucha **solo en local**: `API_HOST=127.0.0.1` (la validación de entorno lo exige en producción).
- nginx en el mismo servidor: `proxy_set_header X-Forwarded-For $remote_addr;` (sobrescribir).
- Si hubiera otro proxy delante (CDN), añadir su rango a `TRUST_PROXY`.

### Datos personales del personal (Beschäftigtendaten, § 26 BDSG)

| Dato                        | Dónde      | Para qué                              | Plazo                                                                                     |
| --------------------------- | ---------- | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| Nombre, email, rol          | `users`    | Acceso al panel                       | Mientras trabaje en el restaurante                                                        |
| IP y navegador de la sesión | `sessions` | Seguridad (detectar accesos extraños) | Hasta que caduca la sesión (máx. 7 días sin uso); `npm run db:cleanup` las borra a diario |

**Pendiente antes de publicar:** programar `npm run db:cleanup` a diario (cron) e incluir este tratamiento en la información al personal.

### Retención de reservas

Las reservas se anonimizan tras la fecha de la reserva: 90 días por defecto (`RESERVATIONS_RETENTION_DAYS`, mínimo 30). La tarea diaria `npm run db:cleanup` sustituye nombre, email, teléfono y comentario por valores vacíos (nombre `—`) y borra el texto y el asunto de los mensajes del historial. Se conservan estado, fecha y número de personas solo para estadísticas.

## Privacidad (DSGVO)

| Principio                   | Cómo se aplica                                                                                                                                                                                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Minimización                | Solo los datos necesarios: nombre, email, teléfono, comentario opcional. Sin cuentas de cliente                                                                                                                                                                             |
| Base legal / consentimiento | Casilla de aceptación de la política de privacidad en cada formulario; se guarda fecha y versión aceptada                                                                                                                                                                   |
| Retención limitada          | Reservas: anonimizadas 90 días después de su fecha (`db:cleanup`); pedidos: plazo a definir                                                                                                                                                                                 |
| Derechos del interesado     | Posibilidad de localizar y borrar/exportar los datos de una persona desde el panel                                                                                                                                                                                          |
| Cookies                     | Solo cookies técnicas (sesión del panel) ⇒ sin banner obligatorio mientras no haya analítica/terceros. Si se añaden, banner con opt-in                                                                                                                                      |
| Carrito de la tienda        | `localStorage` `pachamama.cart`: solo ids, cantidades y fecha del último cambio. Se crea al añadir el primer producto, se borra al vaciar y caduca a los 30 días. Imprescindible para lo que pide el visitante (§ 25 Abs. 2 Nr. 2 TDDDG) ⇒ sin consentimiento               |
| Pedido por WhatsApp         | Enlace `wa.me` (pedido e icono junto al teléfono) que solo contacta con WhatsApp al pulsarlo; la API no recibe ni guarda el pedido. El restaurante trata el chat (borrarlo cuando ya no haga falta) y debe usar WhatsApp **Business** con su DPA                            |
| WhatsApp a clientes         | En Reservas, icono `wa.me` junto al teléfono del cliente. Al pulsarlo, su número pasa a WhatsApp (Meta): solo para asuntos de esa reserva, desde WhatsApp **Business** con DPA, sin importar contactos y borrando el chat al terminar. Lo explica la política de privacidad |
| Terceros                    | Fuentes, mapas y vídeos embebidos pueden enviar datos a terceros: alojar fuentes en local; mapas/vídeos con carga tras consentimiento                                                                                                                                       |
| Hosting                     | Servidor y backups en la UE                                                                                                                                                                                                                                                 |
| Emails                      | Proveedor SMTP con contrato de encargo de tratamiento (AVV)                                                                                                                                                                                                                 |

## Páginas legales obligatorias

- **Impressum** (aviso legal, obligatorio en Alemania/Austria).
- **Datenschutzerklärung** (política de privacidad).
- Ambas en alemán, español e inglés (español e inglés: traducción de cortesía, la versión alemana es la vinculante), accesibles desde todas las páginas (pie de página).

## Revisión

Antes de cada despliegue a producción: ejecutar `/security-review` en Claude Code (o revisión equivalente) sobre los cambios.
