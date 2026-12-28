# Créditos de fotos de stock (provisionales)

Fotos usadas **mientras llegan las fotos profesionales del restaurante**. Todas son de [Pexels](https://www.pexels.com/license/) (licencia de Pexels: uso gratuito, también comercial, sin atribución obligatoria; no se pueden vender sin modificar ni dar a entender que las personas o marcas que salen respaldan el restaurante). Descargadas el 2026-11-23 a 2600 px de ancho.

- **Originales:** `material/fotos-stock/` (fuera del repo, como el resto de `material/`).
- **Versiones WebP:** `apps/web/public/images/photos/stock-*` (generadas con `npx tsx apps/api/scripts/optimize-public-images.ts`).
- **Registro en el código:** claves `stock*` en `apps/web/src/components/public/photo.tsx`.

Son fotos de platos de otros restaurantes: se usan como ambientación, **no** como foto del plato concreto de la carta (los platos de la carta llevan las fotos propias subidas desde `/admin`). Para retirarlas: sustituir las claves `stock*` en los componentes, borrar las entradas de `STOCK_PHOTOS` en el script y los archivos `stock-*`.

| Archivo WebP              | Dónde se usa                         | Autor                    | Original en Pexels                                                                                      |
| ------------------------- | ------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `stock-festin-peruano`    | Inicio (cabecera), Historia (cocina) | Jaime Joel Vargas Huacre | [35449183](https://www.pexels.com/photo/peruvian-feast-with-traditional-dishes-and-drinks-35449183/)    |
| `stock-ceviche`           | Inicio, «Aus unserer Küche»          | Nano Erdozain            | [28448389](https://www.pexels.com/photo/delicious-peruvian-ceviche-with-fried-fish-28448389/)           |
| `stock-lomo-saltado`      | Inicio, «Aus unserer Küche»          | Nano Erdozain            | [28503593](https://www.pexels.com/photo/delicious-peruvian-lomo-saltado-with-fries-28503593/)           |
| `stock-tamales`           | Historia (cocina)                    | Nano Erdozain            | [29465177](https://www.pexels.com/photo/traditional-tamales-with-ingredients-on-wooden-table-29465177/) |
| `stock-empanadas`         | Historia (galería)                   | Caleb Oquendo            | [40108720](https://www.pexels.com/photo/delicious-empanadas-on-white-plate-40108720/)                   |
| `stock-causa-langostinos` | Historia (galería)                   | Nano Erdozain            | [30766464](https://www.pexels.com/photo/gourmet-shrimp-causa-on-blue-plate-30766464/)                   |
| `stock-jalea-mixta`       | Historia (galería)                   | Nano Erdozain            | [30766476](https://www.pexels.com/photo/delicious-peruvian-seafood-platter-with-fries-30766476/)        |
| `stock-ensalada-quinua`   | Historia (galería)                   | Galiya Tenisheva         | [20590326](https://www.pexels.com/photo/herbs-vegetables-and-rice-on-plate-20590326/)                   |
| `stock-papa-huancaina`    | Historia (galería)                   | Nano Erdozain            | [28448378](https://www.pexels.com/photo/delicious-peruvian-papa-a-la-huancaina-dish-close-up-28448378/) |
| `stock-maiz-morado`       | Historia (galería)                   | Nano Erdozain            | [28490839](https://www.pexels.com/photo/close-up-of-fresh-purple-corn-on-cutting-board-28490839/)       |
| `stock-mercado-andino`    | Historia (galería)                   | Ernesto Rosas            | [32407761](https://www.pexels.com/photo/traditional-andean-market-foods-in-tuti-peru-32407761/)         |

Se mantienen las fotos propias del restaurante con personas (cocinera, equipo) y las del local (comedor), que no se sustituyen por stock.

## Fotos de la tienda (provisionales)

Descargadas el 2026-12-28 a 1600 px en `material/fotos-tienda/` (fuera del repo) y cargadas con `npm run db:seed:shop`. Son ilustrativas: **no** muestran el producto que se vende y deben cambiarse en `/admin/shop` antes de publicar.

| Archivo           | Producto              | Autor             | Original en Pexels                                                                                           |
| ----------------- | --------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `vino`            | Nuestro vino          | Markus Spiske     | [121191](https://www.pexels.com/photo/table-wine-shadow-macro-121191/)                                       |
| `chicha-morada`   | Chicha morada         | Laura Chouette    | [28283603](https://www.pexels.com/photo/a-glass-of-purple-drink-on-a-bed-28283603/)                          |
| `maracuya`        | Sirope de maracuyá    | Michael Kucharski | [5854663](https://www.pexels.com/photo/photo-of-a-halved-passion-fruit-5854663/)                             |
| `galletas-lucuma` | Casino lúcuma         | alleksana         | [6431596](https://www.pexels.com/photo/stack-of-cookie-sandwiches-on-a-plate-6431596/)                       |
| `aji-amarillo`    | Ají amarillo en pasta | Allec Gomes       | [6346326](https://www.pexels.com/photo/chili-pepper-on-yellow-background-6346326/)                           |
| `maiz-morado`     | Maíz morado           | Nano Erdozain     | [28490839](https://www.pexels.com/photo/close-up-of-fresh-purple-corn-on-cutting-board-28490839/)            |
| `tres-leches`     | Tres leches           | Cristian Arteaga  | [37228442](https://www.pexels.com/photo/37228442/)                                                           |
| `alfajores`       | Alfajores             | MPC Fotografia    | [5241512](https://www.pexels.com/photo/stacks-of-cookies-with-chocolate-filling-on-a-white-surface-5241512/) |
| `manjar-blanco`   | Manjar blanco         | Angele J          | [128399](https://www.pexels.com/photo/shallow-photo-of-caramel-128399/)                                      |
