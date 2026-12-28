import { Router } from 'express';
import { env } from '../../config/env';
import { db } from '../../db/database';
import { createDiskImageStorage } from '../../lib/images/image-storage';
import { imageUpload } from '../../lib/images/upload';
import { imageUploadLimiter } from '../../middlewares/rate-limit';
import { requireAuth, requireRole } from '../../middlewares/require-auth';
import { createShopController } from './shop.controller';
import { createShopRepository } from './shop.repository';
import { createShopService } from './shop.service';

const c = createShopController(
  createShopService(createShopRepository(db), createDiskImageStorage(env.UPLOADS_DIR, 'shop')),
);

/** /api/v1/shop — catálogo público. No hay ruta de pedidos: terminan en WhatsApp (ADR 0022). */
export const publicShopRouter = Router();
publicShopRouter.get('/', c.publicShop);

/** /api/v1/admin/shop — el admin gestiona; el personal consulta y marca visible y agotado. */
export const adminShopRouter = Router();
adminShopRouter.use(requireAuth);

const any = requireRole('admin', 'staff');
const adminOnly = requireRole('admin');

adminShopRouter.get('/categories', any, c.listCategories);
adminShopRouter.post('/categories', adminOnly, c.createCategory);
adminShopRouter.put('/categories/order', adminOnly, c.reorderCategories);
adminShopRouter.get('/categories/:id', any, c.getCategory);
adminShopRouter.patch('/categories/:id', adminOnly, c.updateCategory);
adminShopRouter.delete('/categories/:id', adminOnly, c.removeCategory);

adminShopRouter.get('/products', any, c.listProducts);
adminShopRouter.post('/products', adminOnly, c.createProduct);
adminShopRouter.put('/products/order', adminOnly, c.reorderProducts);
adminShopRouter.get('/products/:id', any, c.getProduct);
// staff puede llamar, pero el service limita lo que puede cambiar.
adminShopRouter.patch('/products/:id', any, c.updateProduct);
adminShopRouter.delete('/products/:id', adminOnly, c.removeProduct);
adminShopRouter.put(
  '/products/:id/image',
  imageUploadLimiter(env.RATE_LIMIT_IMAGE_PER_10MIN),
  adminOnly,
  imageUpload(0),
  c.setProductImage,
);
adminShopRouter.delete('/products/:id/image', adminOnly, c.removeProductImage);
