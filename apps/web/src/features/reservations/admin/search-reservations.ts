import type { ReservationListItem } from './api';

/** Sin mayúsculas ni acentos: "perez" encuentra "Pérez". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Reservas cuyo nombre, correo o teléfono (sin espacios) contiene el texto. */
export function searchReservations(items: ReservationListItem[], text: string) {
  const needle = normalize(text.trim());
  if (!needle) return items;
  const compact = needle.replace(/\s/g, '');
  return items.filter(
    (item) =>
      normalize(item.name).includes(needle) ||
      normalize(item.email).includes(needle) ||
      item.phone.replace(/\s/g, '').includes(compact),
  );
}
