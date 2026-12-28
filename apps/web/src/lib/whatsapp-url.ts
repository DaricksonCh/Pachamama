import { RESTAURANT_INFO } from '@pachamama/shared';

/** Link that opens a WhatsApp chat with the restaurant, optionally with the message written. */
export function whatsappUrl(text?: string): string {
  const url = `https://wa.me/${RESTAURANT_INFO.phone.e164.replace('+', '')}`;
  return text ? `${url}?text=${encodeURIComponent(text)}` : url;
}

/**
 * Link that opens a WhatsApp chat with a customer. The form accepts numbers written in any way:
 * without an international prefix only German mobiles (015, 016, 017) are recognised. Anything
 * else could be a number from another country and gets no link (null), so a message does not
 * reach the wrong person.
 */
export function customerWhatsappUrl(phone: string): string | null {
  const compact = phone.replace(/\s/g, '');
  const international = /^(?:\+|00)([1-9]\d{6,14})$/.exec(compact)?.[1];
  const german = /^0(1[5-7]\d{7,9})$/.exec(compact)?.[1];
  // «+49 0170…»: the 0 is only dialled inside Germany.
  const number = international?.replace(/^490/, '49') ?? (german && `49${german}`);
  return number ? `https://wa.me/${number}` : null;
}
