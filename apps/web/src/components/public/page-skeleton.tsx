import { useTranslation } from 'react-i18next';

/**
 * Placeholder shown while the code of a route loads (React.lazy fallback). Generic on purpose:
 * a title bar and a few text blocks inside the page frame, so the header and footer stay put and
 * the page does not jump. Announced to screen readers through a polite status.
 */
export function PageSkeleton() {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-busy="true"
      className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16"
      style={{ minHeight: '60vh' }}
    >
      <span className="sr-only">{t('site.lazy.loading')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-3 w-24 rounded-full bg-tierra/10 motion-safe:animate-pulse" />
        <div className="h-10 w-3/4 max-w-md rounded-md bg-tierra/10 motion-safe:animate-pulse" />
        <div className="space-y-3 pt-4">
          <div className="h-4 w-full rounded bg-tierra/10 motion-safe:animate-pulse" />
          <div className="h-4 w-11/12 rounded bg-tierra/10 motion-safe:animate-pulse" />
          <div className="h-4 w-2/3 rounded bg-tierra/10 motion-safe:animate-pulse" />
        </div>
        <div className="grid gap-4 pt-6 sm:grid-cols-2">
          <div className="h-40 rounded-xl bg-tierra/10 motion-safe:animate-pulse" />
          <div className="h-40 rounded-xl bg-tierra/10 motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
