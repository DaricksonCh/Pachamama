import { RESTAURANT_INFO } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { whatsappUrl } from '@/lib/whatsapp-url';

/** WhatsApp glyph (inline SVG: lucide ships no brand icons, and no third-party requests). */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

/**
 * The restaurant's phone number, always with the WhatsApp icon: the number calls, the icon opens a
 * chat. A plain link, so WhatsApp receives nothing until it is clicked.
 */
export function PhoneLink({
  className,
  iconClassName,
  label,
}: {
  className?: string;
  iconClassName?: string;
  /** Read before the number by screen readers. */
  label?: string;
}) {
  const { t } = useTranslation();
  const { phone } = RESTAURANT_INFO;

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <a href={`tel:${phone.e164}`} className={className}>
        {label ? <span className="sr-only">{label}: </span> : null}
        {phone.display}
      </a>
      <a
        href={whatsappUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${t('social.whatsapp')} ${t('social.newTab')}`}
        className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md transition-colors hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <WhatsAppIcon className={cn('size-5', iconClassName)} />
      </a>
    </span>
  );
}
