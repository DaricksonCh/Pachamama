import { isSupportedLanguage, pageFromSlug, type PublicPage } from '@pachamama/shared';
import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, useParams } from 'react-router';
import { PageSkeleton } from '@/components/public/page-skeleton';

// Each page is its own chunk (ADR 0018): a visitor only downloads the page they open.
const ContactPage = lazy(() => import('./contact-page').then((m) => ({ default: m.ContactPage })));
const EventsPage = lazy(() => import('./events-page').then((m) => ({ default: m.EventsPage })));
const ImprintPage = lazy(() => import('./imprint-page').then((m) => ({ default: m.ImprintPage })));
const MenuPage = lazy(() => import('./menu-page').then((m) => ({ default: m.MenuPage })));
const PrivacyPage = lazy(() => import('./privacy-page').then((m) => ({ default: m.PrivacyPage })));
const ReservationsPage = lazy(() =>
  import('./reservations-page').then((m) => ({ default: m.ReservationsPage })),
);
const ShopPage = lazy(() => import('./shop-page').then((m) => ({ default: m.ShopPage })));
const StoryPage = lazy(() => import('./story-page').then((m) => ({ default: m.StoryPage })));

/** Pages routed today. The header button reaches `reservations` because RESERVATIONS_MODE is 'form'. */
const PAGES: Partial<Record<PublicPage, ComponentType>> = {
  menu: MenuPage,
  story: StoryPage,
  contact: ContactPage,
  imprint: ImprintPage,
  privacy: PrivacyPage,
  reservations: ReservationsPage,
  events: EventsPage,
  shop: ShopPage,
};

/**
 * Resolves `/:lang/:slug` with the localized slugs of `PUBLIC_PAGES` (e.g. `/de/speisekarte`,
 * `/es/carta`). A slug from the other language or an unknown one goes to the home page.
 */
export function PublicPageRoute() {
  const { lang, slug = '' } = useParams();
  const page = isSupportedLanguage(lang) ? pageFromSlug(slug, lang) : undefined;
  const Page = page ? PAGES[page] : undefined;

  if (!Page) return <Navigate to={`/${lang ?? ''}`} replace />;
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Page key={page} />
    </Suspense>
  );
}
