/**
 * Productos de muestra de la tienda (no hace nada si ya hay categorías).
 *   npm run db:seed:shop                          → fotos de <raíz del repo>/material/fotos-tienda si existe
 *   npm run db:seed:shop -- --photos <carpeta>    → otra carpeta de fotos
 * Usa la BD de DATABASE_URL y guarda las fotos en UPLOADS_DIR (como la API).
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { env } from '../src/config/env';
import { db } from '../src/db/database';
import { createDiskImageStorage } from '../src/lib/images/image-storage';
import { createShopRepository } from '../src/modules/shop/shop.repository';
import { createShopService } from '../src/modules/shop/shop.service';
import { seedShop } from './data/shop-seed';

const { values } = parseArgs({ options: { photos: { type: 'string' } } });
const photosDir = values.photos ?? resolve(import.meta.dirname, '../../../material/fotos-tienda');
const warn = (message: string) => console.warn(`⚠ ${message}`);

try {
  const hasPhotos = existsSync(photosDir);
  if (!hasPhotos) warn(`Sin carpeta de fotos (${photosDir}): los productos se cargan sin foto.`);
  const service = createShopService(
    createShopRepository(db),
    createDiskImageStorage(env.UPLOADS_DIR, 'shop'),
  );
  const result = await seedShop(service, { photosDir: hasPhotos ? photosDir : undefined, warn });
  console.log(
    result.created
      ? `✔ Tienda cargada: ${result.products} productos provisionales, ${result.photos} fotos (ver docs/pendientes.md).`
      : 'La tienda ya tiene categorías: no se ha cargado nada (se gestiona en /admin/shop).',
  );
} catch (err) {
  console.error('✖', err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
