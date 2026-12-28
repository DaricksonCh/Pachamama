import { describe, expect, it } from 'vitest';
import { customerWhatsappUrl } from './whatsapp-url';

describe('customerWhatsappUrl', () => {
  it.each([
    ['+49 170 1234567', '491701234567'],
    ['0049 170 1234567', '491701234567'],
    ['0170 1234567', '491701234567'],
    ['+49 0170 1234567', '491701234567'],
    ['+34 600 123 456', '34600123456'],
  ])('turns %s into an international number', (phone, number) => {
    expect(customerWhatsappUrl(phone)).toBe(`https://wa.me/${number}`);
  });

  it.each(['170 1234567', '+0 123456', '12+34567', ''])('gives no link for %s', (phone) => {
    expect(customerWhatsappUrl(phone)).toBeNull();
  });

  it.each(['06 12 34 56 78', '0664 1234567', '07700 900123', '0421 123456'])(
    'does not guess the country of %s',
    (phone) => {
      expect(customerWhatsappUrl(phone)).toBeNull();
    },
  );
});
