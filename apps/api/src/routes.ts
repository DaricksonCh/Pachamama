import { Router } from 'express';
import { adminEventsRouter, publicEventsRouter } from './modules/events/events.routes';
import { adminDashboardRouter } from './modules/dashboard/dashboard.routes';
import { healthRouter } from './modules/health/health.routes';
import { adminUsersRouter, meRouter } from './modules/staff/staff.routes';
import { adminMenuRouter } from './modules/menu/menu.routes';
import { publicMenuRouter } from './modules/menu/public-menu.routes';
import { adminShopRouter, publicShopRouter } from './modules/shop/shop.routes';
import { publicHoursRouter } from './modules/reservations/public-hours.routes';
import { publicReservationsRouter } from './modules/reservations/public-reservations.routes';
import { adminReservationSettingsRouter } from './modules/reservations/settings.routes';
import { adminReservationsRouter } from './modules/reservations/reservations.routes';

/** Rutas de negocio bajo /api/v1. Cada módulo registra aquí su router. */
export const apiV1Router = Router();

apiV1Router.use('/health', healthRouter);
apiV1Router.use('/me', meRouter);
apiV1Router.use('/menu', publicMenuRouter);
apiV1Router.use('/events', publicEventsRouter);
apiV1Router.use('/shop', publicShopRouter);
apiV1Router.use('/reservations', publicReservationsRouter);
apiV1Router.use('/opening-hours', publicHoursRouter);
apiV1Router.use('/admin/users', adminUsersRouter);
apiV1Router.use('/admin/dashboard', adminDashboardRouter);
apiV1Router.use('/admin/menu', adminMenuRouter);
apiV1Router.use('/admin/events', adminEventsRouter);
apiV1Router.use('/admin/shop', adminShopRouter);
apiV1Router.use('/admin/reservation-settings', adminReservationSettingsRouter);
apiV1Router.use('/admin/reservations', adminReservationsRouter);
