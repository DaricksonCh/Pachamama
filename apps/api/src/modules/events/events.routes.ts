import { Router } from 'express';
import { env } from '../../config/env';
import { db } from '../../db/database';
import { createDiskImageStorage } from '../../lib/images/image-storage';
import { imageUpload } from '../../lib/images/upload';
import { imageUploadLimiter } from '../../middlewares/rate-limit';
import { requireAuth, requireRole } from '../../middlewares/require-auth';
import { createEventsController } from './events.controller';
import { createEventsRepository } from './events.repository';
import { createEventsService } from './events.service';

const c = createEventsController(
  createEventsService(
    createEventsRepository(db),
    createDiskImageStorage(env.UPLOADS_DIR, 'events'),
  ),
);

/** /api/v1/events — eventos visibles que no han terminado. */
export const publicEventsRouter = Router();
publicEventsRouter.get('/', c.listPublic);

/** /api/v1/admin/events — el personal consulta; solo el admin crea, cambia y borra. */
export const adminEventsRouter = Router();
adminEventsRouter.use(requireAuth);

const any = requireRole('admin', 'staff');
const adminOnly = requireRole('admin');
const uploadLimiter = imageUploadLimiter(env.RATE_LIMIT_IMAGE_PER_10MIN);

adminEventsRouter.get('/', any, c.list);
adminEventsRouter.get('/:id', any, c.get);
// 9 campos de texto: título y descripción en 3 idiomas, inicio, fin y estado.
adminEventsRouter.post('/', uploadLimiter, adminOnly, imageUpload(9), c.create);
adminEventsRouter.patch('/:id', adminOnly, c.update);
adminEventsRouter.put('/:id/image', uploadLimiter, adminOnly, imageUpload(0), c.replaceImage);
adminEventsRouter.delete('/:id', adminOnly, c.remove);
