import { matchesText, normalizeText } from '@/lib/search-text';
import type { ReservationListItem } from './api';

/** Reservas cuyo nombre, correo o teléfono (sin espacios) contiene el texto. */
export function searchReservations(items: ReservationListItem[], text: string) {
  if (!text.trim()) return items;
  const compact = normalizeText(text).replace(/\s/g, '');
  return items.filter(
    (item) =>
      matchesText(text, item.name, item.email) || item.phone.replace(/\s/g, '').includes(compact),
  );
}
