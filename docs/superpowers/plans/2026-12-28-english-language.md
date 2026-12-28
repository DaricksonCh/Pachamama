# Inglés en la web pública: plan de implementación

> **Para agentes:** ejecutar tarea a tarea con `subagent-driven-development` o `executing-plans`. Los pasos usan casillas (`- [ ]`). Este archivo se borra al cerrar la fase; lo duradero va al ADR 0020.

**Objetivo:** que el visitante use toda la web pública en inglés (`/en`): páginas, carta, PDF, reserva y correos.

**Enfoque:** primero la BD y la API aceptan textos ingleses opcionales; después se quitan los «si no es alemán, español»; luego se cargan los textos, y `en` se activa al final, en un solo cambio. Hasta entonces la web funciona igual que hoy.

**Stack:** el actual, sin dependencias nuevas.

**Base:** análisis aprobado por el usuario el 2026-12-28. No hay documento de diseño aparte: las decisiones están aquí.

## Decisiones

| Tema                 | Decisión                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Panel `/admin`       | Sigue solo en `de`/`es`, pero permite editar la carta y los correos en inglés                                                  |
| Carta sin traducir   | El inglés es opcional. Si falta, se muestra el alemán marcado con `lang="de"`                                                  |
| Motivos de cierre    | **Sin inglés:** solo se ven en el panel, la API pública no los envía                                                           |
| Variante de inglés   | Británico (`en-GB`), hora de 24 h, precio `€12.90`                                                                             |
| Direcciones          | `/en`, `/en/menu`, `/en/story`, `/en/contact`, `/en/events`, `/en/shop`, `/en/legal-notice`, `/en/privacy`, `/en/reservations` |
| Idioma por defecto   | Alemán, como ahora; `/` sigue llevando a `/de`                                                                                 |
| Textos legales       | Traducción de cortesía; es vinculante la versión alemana                                                                       |
| Historia provisional | El lorem ipsum se copia tal cual: `check:publish` debe seguir detectándolo                                                     |
| Fuera de esta fase   | `hreflang`, sitemap y prerender (van con el SEO de M4), detección del idioma del navegador, traducir el panel                  |

## Restricciones globales

- Rama `feat/english-language`; PR a `development`. Nunca `check:all` por iniciativa propia.
- Por tarea: `npm run typecheck` y los tests del paquete afectado. Con BD, además `npm run db:check`. E2e afectado una vez, al final.
- No editar migraciones aplicadas. Código y commits en inglés; TypeScript strict, sin `any`.
- Skills: `db-change` (1), `owasp-security` (1 y 3), `web-feature` (2, 3 y 5), `gdpr-dsgvo-expert` (4), `testing-strategy` (todas). Leer `docs/design.md` antes de la 5.

## Casos de riesgo

1. Un plato nuevo sin inglés: `/en/menu` y el PDF muestran el alemán, nunca un hueco (tareas 1 y 2).
2. Pasar de `/en` a `/admin`: el panel se ve en alemán o en el idioma guardado, no a medias (tarea 3).
3. Buscar «chicken» en la carta encuentra el plato; buscar en alemán o español sigue funcionando (tarea 2).
4. El personal decide una reserva hecha en inglés: correo, vista previa y asunto de reserva salen en inglés (tareas 1 y 5).
5. Deshacer la migración con reservas en `en`: no falla ni borra reservas (tarea 1).

---

### Tarea 1: BD y API admiten inglés

**Archivos**

- Crear: `apps/api/src/db/migrations/2026_12_28_001_english.ts`
- Modificar: `db/migrations/index.ts`, `db/types.ts`, `modules/menu/menu.repository.ts`, `modules/menu/menu.service.ts` (en `apps/api/src/`), la ruta o controlador que recibe `altDe`/`altEs`, `modules/reservations/{emails,admin-reservations.service,settings.controller}.ts`; `packages/shared/src/menu/menu.schema.ts`; `apps/web/src/features/reservations/admin/settings-api.ts` (acepta plantillas `en`; si no, la pantalla fallaría al recibir 12)
- Tests: `migrations.test.ts`, `menu.admin.test.ts`, `public-menu.test.ts`, `images.test.ts`, `menu.schema.test.ts`

**Produce**

- Columnas `NULL`: `menu_categories.name_en varchar(80)`, `description_en varchar(500)`; `dishes.name_en varchar(120)`, `description_en varchar(1000)`, `image_alt_en varchar(200)`. Mismos tipos que las columnas `_es`.
- `reservations.lang` y `reservation_message_templates.lang`: `enum('de','es','en') NOT NULL`.
- En `packages/shared/src/i18n/localized-text.ts` (nuevo, exportado en `index.ts`): `CONTENT_LANGUAGES = ['de', 'es', 'en'] as const`, `type ContentLanguage` e `INTL_LOCALES: Record<ContentLanguage, string>` (`de-DE`, `es-ES`, `en-GB`).
- `ReservationLang = ContentLanguage`. Correos y plantillas aceptan ya `en`; el formulario público lo rechaza hasta la tarea 5.
- Etiquetas del correo en inglés: `Date`, `Time`, `Guests`, `Address`. Asunto de reserva: `Your reservation at Pachamama`.
- Entrada: `nameEn`, `descriptionEn`, `imageAltEn`, `altEn` opcionales (`''` → `null`), con los mismos límites que en español. Salida admin y pública: esos campos como `string | null`.

**Pasos**

- [ ] Tests que fallan:
  - la migración crea las columnas como anulables, y hay 4 plantillas `en`;
  - con una reserva y las plantillas en `en`, `down` deja la reserva con `lang = 'de'`, borra las plantillas `en` y no pierde ninguna reserva;
  - alta de plato sin `nameEn` → 201 y `nameEn: null`; con `nameEn: ' Beef stew '` → `'Beef stew'`; con 121 caracteres → 400;
  - `GET` público devuelve `nameEn`, `descriptionEn` e `image.altEn`; `?q=` del panel también busca en `nameEn`;
  - `PUT` de la plantilla `confirmed`/`en` → 200; el correo de una reserva `en` lleva etiquetas inglesas, fecha `en-GB` y hora de 24 h.
- [ ] Escribir la migración. `down`, en este orden: `UPDATE reservations SET lang='de' WHERE lang='en'`, borrar plantillas `en`, reducir los `enum`, quitar columnas.
- [ ] Insertar las plantillas con este texto:

| `kind`      | Asunto                                      | Cuerpo (`¶` = línea en blanco)                                                                                                                                                                                                                                                                            |
| ----------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `received`  | We have received your reservation request   | Hello {name}, ¶ Thank you for your request! We have received your reservation for a party of {party} on {date} at {time} and will review it as soon as possible. We will write to you again once it is confirmed. ¶ Kind regards, / The Pachamama team                                                    |
| `confirmed` | Your reservation at Pachamama is confirmed  | Hello {name}, ¶ We are happy to confirm your reservation: a party of {party} on {date} at {time}. We look forward to welcoming you to Pachamama. ¶ If anything changes, please give us a quick call. ¶ Kind regards, / The Pachamama team                                                                 |
| `rejected`  | About your reservation request at Pachamama | Hello {name}, ¶ Unfortunately, we cannot confirm your reservation for a party of {party} on {date} at {time}. We will gladly help you find another option: just call us or choose a different time. ¶ Thank you for your understanding. We hope to welcome you soon. ¶ Kind regards, / The Pachamama team |
| `cancelled` | Your reservation at Pachamama was cancelled | Hello {name}, ¶ Your reservation for a party of {party} on {date} at {time} has been cancelled. If you would like another date, you are welcome to book again or call us. ¶ Kind regards, / The Pachamama team                                                                                            |

- [ ] Actualizar tipos, repositorio, servicio y schemas; `npm run db:migrate`, `npm run db:check`, tests de `shared` y `api` en verde.
- [ ] Commit: `feat(api): store English menu texts and email templates (migration 2026_12_28_001)`

### Tarea 2: un solo criterio para elegir idioma

**Archivos**

- Modificar: `packages/shared/src/i18n/localized-text.ts` (de la tarea 1) y crear su test
- Modificar en `apps/web/src/`: `components/public/menu/{menu-groups,menu-section,menu-nav}`, `components/public/home/home-kitchen.tsx`, `features/menu/price-format.ts`, `features/reservations/{dates.ts,steps/date-step.tsx}`, `features/opening-hours/weekday-names.ts`, `pages/{privacy,imprint}-page.tsx`
- Modificar en `apps/api/src/`: `modules/menu/pdf/{menu-pdf.tsx,labels.ts}`

**Produce**

```ts
export function localizedText(
  lang: ContentLanguage,
  texts: { de: string | null; es: string | null; en: string | null },
): { text: string; lang: ContentLanguage };
```

Solo el inglés recurre al alemán si está vacío; `de` y `es` devuelven lo suyo o `''`, como hoy.

**Pasos**

- [ ] Tests que fallan:
  - `localizedText('en', { de: 'Huhn', es: 'Pollo', en: null })` → `{ text: 'Huhn', lang: 'de' }`; con `en: 'Chicken'` → `{ text: 'Chicken', lang: 'en' }`; `localizedText('es', { de: 'Huhn', es: null, en: null })` → `{ text: '', lang: 'es' }`;
  - `formatPrice('en', 12.9)` → `€12.90`; `de` y `es` no cambian;
  - `dishMatches` encuentra por `nameEn` y `descriptionEn`.
- [ ] Sustituir `pickText` y todos los ternarios de idioma públicos. Los textos que caen al alemán llevan `lang="de"` (WCAG 3.1.2), también el `alt` de la foto.
- [ ] Casos particulares: el segundo nombre de la categoría es el español en `de` y `en`, y el alemán en `es`; en `home-kitchen`, si falta `descriptionEn` se usa el texto i18n, no el alemán; la nota de traducción legal sale con `lang !== 'de'`; el calendario usa `enGB` de `react-day-picker/locale/en-GB`.
- [ ] En el PDF, `formatPrice(value, lang)`: `€13.00` en inglés, `13,00 €` en el resto.
- [ ] `git grep -nE "=== '(de|es)'"` en código público y API no deja ningún ternario de contenido. Tests de `shared`, `web` y `api` en verde.
- [ ] Commit: `refactor: resolve content language in one place`

### Tarea 3: panel

**Archivos**

- Modificar en `packages/shared/src/i18n/languages.ts`: `ADMIN_LANGUAGES = ['de', 'es'] as const` y `type AdminLanguage`
- Modificar en `apps/web/src/`: `components/language-menu.tsx` (recibe `languages`), `features/admin/{admin-language.tsx,use-admin-language.ts}`, `features/menu/{dish-form,category-form}.tsx`, `features/menu/api.ts`, `pages/admin/menu/dishes-page.tsx`, `features/reservations/admin/templates-form.tsx`, sección `admin` de los `common.json` de/es
- Tests: los `*.test.tsx` contiguos y `use-admin-language.test.tsx` (nuevo)

**Pasos**

- [ ] Tests que fallan:
  - con i18n en `en` y nada guardado, el panel pasa a `de`; con `es` guardado, a `es`; un `en` guardado se ignora;
  - el selector del panel ofrece solo Deutsch y Español;
  - los formularios guardan con el inglés vacío y envían `nameEn`, `descriptionEn` y `altEn` cuando se rellenan;
  - un plato con `nameEn: null` muestra «Sin inglés» / «Ohne Englisch» en el listado, y uno traducido no;
  - la pantalla de plantillas muestra 12 textos (4 × 3) y guarda uno en `en`.
- [ ] Implementar. Los campos ingleses van después de los españoles, sin marca de obligatorio y con la ayuda «Si lo deja vacío, se mostrará el texto alemán».
- [ ] El enlace al PDF del panel sigue en el idioma del panel.
- [ ] Tests de `web` en verde. Commit: `feat(web): edit English menu and email texts in the panel`

### Tarea 4: traducciones

**Archivos**

- Crear: `apps/web/src/locales/en/{common,landing,menu-page,site}.json`, `apps/web/src/locales/locales.test.ts`
- Modificar: `apps/api/scripts/data/menu-seed.ts` y su test, `apps/api/scripts/seed-menu.ts`

**Produce:** `fillEnglishMenu(service, { warn }): Promise<{ updated: number; unmatched: string[] }>`, disponible con `npm run db:seed:menu -- --fill-en`.

**Pasos**

- [ ] Tests que fallan:
  - `en` tiene las mismas claves que `de` salvo `admin`, y las mismas variables `{{…}}` en cada texto; `es` tiene las mismas claves que `de`;
  - los 50 platos y las 7 categorías del seed tienen `nameEn`, y tiene `descriptionEn` todo el que tiene `descriptionDe`;
  - `fillEnglishMenu` empareja por `nameDe`, rellena solo lo que está en `null`, no pisa un texto del personal, no cambia nada en una segunda ejecución y devuelve los platos sin pareja.
- [ ] Traducir desde el alemán, con el español como contraste. Los platos conservan su nombre peruano y la descripción los explica. Usar el inglés de `material/menu/menu.pdf` solo como referencia: contiene errores («chocolate» por «choclo»).
- [ ] No añadir ni quitar ingredientes o alérgenos respecto al alemán. Las dudas se apuntan en `docs/pendientes.md`.
- [ ] Traducir Impressum y privacidad sin cambiar su contenido, con la nota de cortesía. La autoridad de control conserva su nombre alemán.
- [ ] Ejecutar `--fill-en` en local y revisar `unmatched`.
- [ ] Commit: `feat: add English texts for the site and the menu`

**Parada:** enviar al usuario la carta alemán/inglés en una tabla para que la revise el restaurante. No bloquea la tarea 5, pero sí la publicación.

### Tarea 5: activar el inglés

**Archivos**

- Modificar en `packages/shared/src/`: `i18n/languages.ts` (`['de', 'es', 'en']`), `i18n/localized-text.ts`, `site/public-routes.ts`, `menu/allergens.ts`, `restaurant/restaurant-info.ts`
- Modificar en `apps/web/src/`: `i18n.ts`, `components/{flag-icon,language-menu,language-switcher}.tsx`, `components/public/site-header.tsx`, `language.en` en los `common.json`
- Modificar en `apps/api/`: `src/modules/menu/pdf/labels.ts`, `scripts/publish-check.ts`
- Tests: los contiguos y `apps/web/e2e/{language-helpers,accessibility,navigation,public-menu,public-pages,reservations}*`

**Valores**

- Alérgenos A–N: Cereals containing gluten · Crustaceans · Eggs · Fish · Peanuts · Soya · Milk and lactose · Tree nuts · Celery · Mustard · Sesame · Sulphur dioxide and sulphites · Lupin · Molluscs.
- Horario de reserva: `Tue–Sun 13:00–22:00 · Closed Mondays`.
- PDF: `pachamama-menu-en.pdf`.
- Bandera del Reino Unido en SVG propio, sin peticiones externas.

**Pasos**

- [ ] Tests que fallan:
  - `publicPath('menu', 'en')` → `/en/menu`; `pageFromSlug('legal-notice', 'en')` → `'imprint'`;
  - desde `/de/speisekarte#ceviches`, English lleva a `/en/menu#ceviches`;
  - `/en/privacy` muestra la nota de cortesía;
  - `POST /reservations` con `lang: 'en'` → 201 y correo en inglés; la vista previa de la decisión también sale en inglés;
  - `/api/v1/menu/pdf?lang=en`: 200, nombre de archivo inglés y, con un plato sin inglés, su texto alemán.
- [ ] Activar `en`, sustituir `ContentLanguage` y `CONTENT_LANGUAGES` por `Language` y `SUPPORTED_LANGUAGES` y completar los `Record<Language, …>` que señale TypeScript.
- [ ] Borrar lo que queda sin uso: `showUpcoming`, `available`, `site.language.*` y sus tests.
- [ ] `publish-check` recorre `SUPPORTED_LANGUAGES` y **todos** los JSON (hoy solo lee `common.json`).
- [ ] Añadir `en` a los bucles e2e de accesibilidad, páginas, carta y reserva; `switchLanguage` admite `English` y el nombre `Language:` del botón.
- [ ] Ver en el navegador, a 375 px y en escritorio: `/en`, `/en/menu`, `/en/contact`, `/en/reservations` y el PDF. Ningún texto cortado ni en otro idioma por error.
- [ ] Commit: `feat: launch English on the public site`

### Tarea 6: cierre

- [ ] ADR `docs/decisions/0020-english-public-site.md` con la tabla de decisiones, y su línea en el `README.md` de esa carpeta.
- [ ] Actualizar `AGENTS.md` (idiomas), `docs/{architecture,api,domain-flows,design,testing,security-privacy}.md`, `docs/roadmap.md` y `docs/pendientes.md`. En este último: quitar «Textos en inglés» y añadir la revisión del restaurante y la legal.
- [ ] Anotar para M4: copia de la BD antes de migrar.
- [ ] E2e afectados, `typecheck`, tests de los tres paquetes, `db:check` y `format:check` en verde.
- [ ] `security-privacy-reviewer` (formulario de reserva y páginas legales) y `code-reviewer` sobre la rama. Borrar este plan.
- [ ] Push y PR a `development`.

## Lo que depende del restaurante

- Revisar la carta en inglés antes de publicar.
- Entregar los textos reales de la historia; se traducirán cuando lleguen.
- Completar los datos del Impressum y encargar la revisión legal, ya pendientes en alemán.
