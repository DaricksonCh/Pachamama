import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/**
 * WhatsApp icon that opens a chat (inline SVG: lucide ships no brand icons). A plain link, so
 * WhatsApp receives nothing until it is clicked.
 */
export function WhatsAppLink({
  href,
  label,
  iconClassName,
}: {
  href: string;
  label: string;
  iconClassName?: string;
}) {
  const { t } = useTranslation();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} ${t('social.newTab')}`}
      className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md transition-colors hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={cn('size-5', iconClassName)}
      >
        <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
        <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
      </svg>
    </a>
  );
}
