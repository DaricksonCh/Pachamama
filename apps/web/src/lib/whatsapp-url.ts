import { RESTAURANT_INFO } from '@pachamama/shared';

/** Link that opens a WhatsApp chat with the restaurant, optionally with the message written. */
export function whatsappUrl(text?: string): string {
  const url = `https://wa.me/${RESTAURANT_INFO.phone.e164.replace('+', '')}`;
  return text ? `${url}?text=${encodeURIComponent(text)}` : url;
}
