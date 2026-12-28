import { isSupportedLanguage, pageFromSlug, type PublicPage } from '@pachamama/shared';

/**
 * Whether this page load has already used its one chance to show the event modal. It lives in
 * memory on purpose: nothing is stored on the visitor's device (TDDDG § 25), so a reload or a
 * new visit shows the modal again and moving between pages does not.
 */
export const arrival = { handled: false };

/** Pages where the visitor is in the middle of something or reading legal texts. */
const QUIET_PAGES: readonly PublicPage[] = ['reservations', 'imprint', 'privacy'];

export function isQuietPath(pathname: string): boolean {
  const [, lang, slug = ''] = pathname.split('/');
  const page = isSupportedLanguage(lang) ? pageFromSlug(slug, lang) : undefined;
  return page !== undefined && QUIET_PAGES.includes(page);
}
