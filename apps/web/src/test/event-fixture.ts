import type { PublicEvent } from '@pachamama/shared';

export function makeEvent(extra: Partial<PublicEvent> = {}): PublicEvent {
  return {
    id: 1,
    titleDe: 'Noche Criolla',
    titleEs: null,
    titleEn: null,
    descriptionDe: 'Musik und Pisco.',
    descriptionEs: null,
    descriptionEn: null,
    startsOn: '2027-01-16',
    endsOn: '2027-01-16',
    image: {
      url: { w400: '/uploads/events/a-400.webp', w800: '/a-800.webp', w1600: '/a-1600.webp' },
      width: 800,
      height: 1000,
    },
    ...extra,
  };
}

/** `fetch` mock that answers every request with the same `{ data }`. */
export const respondWith =
  (data: unknown, status = 200) =>
  () =>
    Promise.resolve(new Response(JSON.stringify({ data }), { status }));
