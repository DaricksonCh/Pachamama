import { useTranslation } from 'react-i18next';
import { WhatsAppLink } from '@/components/whatsapp-link';
import { customerWhatsappUrl } from '@/lib/whatsapp-url';

/** Teléfono de un cliente: el número llama y el icono abre su chat de WhatsApp. */
export function CustomerPhone({ name, phone }: { name: string; phone: string }) {
  const { t } = useTranslation();
  const chat = customerWhatsappUrl(phone);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
      <a className="underline" href={`tel:${phone.replace(/\s+/g, '')}`}>
        {phone}
      </a>
      {chat ? (
        <WhatsAppLink href={chat} label={t('admin.reservations.whatsappNamed', { name })} />
      ) : null}
    </span>
  );
}
