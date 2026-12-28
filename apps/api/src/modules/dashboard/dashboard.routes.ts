import { type RequestHandler, Router } from 'express';
import { db } from '../../db/database';
import { requireAuth, requireRole } from '../../middlewares/require-auth';
import { createEventsRepository } from '../events/events.repository';
import { createMenuRepository } from '../menu/menu.repository';
import { createSettingsRepository } from '../reservations/settings.repository';
import { createShopRepository } from '../shop/shop.repository';
import { createDashboardRepository } from './dashboard.repository';
import { createDashboardService } from './dashboard.service';

const service = createDashboardService({
  dashboard: createDashboardRepository(db),
  settings: createSettingsRepository(db),
  events: createEventsRepository(db),
  menu: createMenuRepository(db),
  shop: createShopRepository(db),
});

const overview: RequestHandler = async (_req, res) => {
  // Lleva nombres y comentarios de clientes: que no quede en la caché del navegador.
  res.set('Cache-Control', 'no-store').json({ data: await service.overview() });
};

/** /api/v1/admin/dashboard — inicio del panel (admin y staff, solo lectura). */
export const adminDashboardRouter = Router();
adminDashboardRouter.get('/', requireAuth, requireRole('admin', 'staff'), overview);
