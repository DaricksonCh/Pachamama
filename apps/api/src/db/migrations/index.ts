import type { Migration } from 'kysely/migration';
import * as authTables from './2026_11_22_001_auth_tables';
import * as menu from './2026_11_24_001_menu';
import * as reservations from './2026_11_25_001_reservations';
import * as reservationEventSubject from './2026_11_26_001_reservation_event_subject';
import * as english from './2026_12_28_001_english';
import * as events from './2026_12_28_002_events';
import * as eventDates from './2026_12_28_003_event_dates';
import * as shop from './2026_12_28_004_shop';

/**
 * Registro explícito de migraciones (en orden). Se importan en lugar de leer la carpeta
 * para que funcionen también dentro del bundle de producción (tsup).
 * Regla: nunca editar una migración ya aplicada; añadir siempre una nueva al final.
 */
export const migrations: Record<string, Migration> = {
  '2026_11_22_001_auth_tables': authTables,
  '2026_11_24_001_menu': menu,
  '2026_11_25_001_reservations': reservations,
  '2026_11_26_001_reservation_event_subject': reservationEventSubject,
  '2026_12_28_001_english': english,
  '2026_12_28_002_events': events,
  '2026_12_28_003_event_dates': eventDates,
  '2026_12_28_004_shop': shop,
};
