import type { Language } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { WhatsAppLink } from '@/components/whatsapp-link';
import { customerWhatsappUrl } from '@/lib/whatsapp-url';

/** Teléfono de un cliente: el número llama y el icono abre su chat de WhatsApp. */
export function CustomerPhone({ name, phone }: { name: string; phone: string }) {
  const { t } = useTranslation();
  // Las reservas anonimizadas ya no tienen teléfono.
  if (!phone) return <span>—</span>;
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

/**
 * Comentario del cliente, entero: ahí puede pedir que no se le escriba por WhatsApp, así que
 * tiene que verse donde está el icono.
 */
export function CustomerComment({ comment, lang }: { comment: string | null; lang: Language }) {
  const { t } = useTranslation();
  if (!comment) return null;
  return (
    <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
      <span className="sr-only">{t('admin.reservations.detail.comment')}: </span>
      <span lang={lang}>{comment}</span>
    </p>
  );
}
