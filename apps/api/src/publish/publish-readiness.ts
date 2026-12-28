import { legalHasPlaceholders, RESTAURANT_INFO } from '@pachamama/shared';

export type RestaurantInfo = typeof RESTAURANT_INFO;

export interface PublishDish {
  nameDe: string;
  isProvisional: boolean;
  imageKey: string | null;
}

export interface PublishInput {
  info: Pick<RestaurantInfo, 'isProvisional' | 'provisionalFields' | 'phone' | 'email'>;
  legalPending: boolean;
  /** Flattened translation strings of every locale (values only). */
  translations: string[];
  /** Visible dishes of the public menu. */
  dishes: PublishDish[];
  /** Visible products of the public shop. */
  products: PublishDish[];
  /** Returns true when the photo files of an image key exist on disk. */
  imageExists: (key: string, folder: 'dishes' | 'shop') => boolean;
  reservations: {
    /** `reservation_settings.hours_confirmed`: true once the hours were saved from /admin. */
    hoursConfirmed: boolean;
    /** `RESERVATIONS_NOTIFY_EMAIL`. */
    notifyEmail: string;
  };
}

const PLACEHOLDER_PATTERNS: [RegExp, string][] = [
  [/lorem ipsum/i, 'placeholder text (lorem ipsum)'],
  [/example\.(com|org)/i, 'example.com address'],
];

/**
 * Everything that must be resolved before the site goes public (docs/pendientes.md).
 * An empty list means the site can be published.
 */
export function collectPublishIssues(input: PublishInput): string[] {
  const issues: string[] = [];
  const { info } = input;

  if (info.isProvisional || info.provisionalFields.length > 0) {
    issues.push(`Restaurant data still provisional: ${info.provisionalFields.join(', ')}`);
  }
  if (input.legalPending) issues.push('Impressum / privacy data still has placeholders');
  if (/0{3}/.test(info.phone.e164)) issues.push('Phone number is a placeholder');
  if (/example\./i.test(info.email)) issues.push('Email address is a placeholder');

  for (const [pattern, label] of PLACEHOLDER_PATTERNS) {
    const count = input.translations.filter((t) => pattern.test(t)).length;
    if (count > 0) issues.push(`Translations contain ${label}: ${count} string(s)`);
  }

  const groups = [
    { items: input.dishes, folder: 'dishes', plural: 'dishes', photos: 'Dish' },
    { items: input.products, folder: 'shop', plural: 'shop products', photos: 'Product' },
  ] as const;
  for (const { items, folder, plural, photos } of groups) {
    const provisional = items.filter((d) => d.isProvisional).map((d) => d.nameDe);
    if (provisional.length > 0) {
      issues.push(
        `Visible ${plural} marked provisional (${provisional.length}): ${provisional.join(', ')}`,
      );
    }
    const missing = items
      .filter((d) => d.imageKey && !input.imageExists(d.imageKey, folder))
      .map((d) => d.nameDe);
    if (missing.length > 0) {
      issues.push(`${photos} photos missing on disk (${missing.length}): ${missing.join(', ')}`);
    }
  }

  if (!input.reservations.hoursConfirmed) {
    issues.push(
      'Reservation opening hours are still the seeded ones: save the real hours in /admin',
    );
  }
  if (/localhost|example/i.test(input.reservations.notifyEmail)) {
    issues.push('RESERVATIONS_NOTIFY_EMAIL is still an example address');
  }

  return issues;
}

/** Default input from the shared restaurant data. */
export function restaurantPublishInfo() {
  return { info: RESTAURANT_INFO, legalPending: legalHasPlaceholders() };
}

/** Flattens a nested translation object into its string values. */
export function flattenTranslations(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(flattenTranslations);
  if (value && typeof value === 'object') return Object.values(value).flatMap(flattenTranslations);
  return [];
}
