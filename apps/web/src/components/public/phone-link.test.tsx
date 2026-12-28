import { RESTAURANT_INFO } from '@pachamama/shared';
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import i18n from '@/i18n';
import { PhoneLink } from './phone-link';

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

it('calls with the number and opens a WhatsApp chat with the icon', () => {
  render(<PhoneLink />);
  expect(screen.getByRole('link', { name: RESTAURANT_INFO.phone.display })).toHaveAttribute(
    'href',
    `tel:${RESTAURANT_INFO.phone.e164}`,
  );
  const chat = screen.getByRole('link', { name: 'Per WhatsApp schreiben (öffnet in neuem Tab)' });
  expect(chat).toHaveAttribute('href', 'https://wa.me/4915214982818');
  expect(chat).toHaveAttribute('rel', 'noopener noreferrer');
});
