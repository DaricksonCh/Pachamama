import { RESTAURANT_INFO } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { WhatsAppLink } from '@/components/whatsapp-link';
import { whatsappUrl } from '@/lib/whatsapp-url';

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
      <WhatsAppLink
        href={whatsappUrl()}
        label={t('social.whatsapp')}
        iconClassName={iconClassName}
      />
    </span>
  );
}
