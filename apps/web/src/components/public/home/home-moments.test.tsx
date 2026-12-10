import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { HomeMoments } from './home-moments';

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

describe('home moments carousel', () => {
  it('starts on the first photo and only moves with the controls', () => {
    vi.useFakeTimers();
    render(<HomeMoments />);
    expect(screen.getByText('Die Menschen hinter Pachamama.')).toBeVisible();
    expect(screen.getByText(/01 \/ 03/)).toBeInTheDocument();

    // No autoplay (WCAG 2.2.2): time passing changes nothing.
    vi.advanceTimersByTime(60_000);
    expect(screen.getByText(/01 \/ 03/)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('goes next, previous (wrapping) and straight to a photo', () => {
    render(<HomeMoments />);
    fireEvent.click(screen.getByRole('button', { name: 'Nächstes Foto' }));
    expect(screen.getByText('Ein Platz zum Zusammenkommen.')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Vorheriges Foto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Vorheriges Foto' }));
    expect(screen.getByText('Unsere Wurzeln. Bis ins Detail.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Foto 3' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Foto 1' }));
    expect(screen.getByText(/01 \/ 03/)).toBeInTheDocument();
  });

  it('hides the slides that are not showing from assistive technology', () => {
    const { container } = render(<HomeMoments />);
    const slides = container.querySelectorAll('[role="group"]');
    expect([...slides].map((s) => s.getAttribute('aria-hidden'))).toEqual([
      'false',
      'true',
      'true',
    ]);
  });

  it('changes photo on a swipe', () => {
    const { container } = render(<HomeMoments />);
    const track = container.querySelector('.overflow-hidden') as HTMLElement;
    fireEvent.touchStart(track, { touches: [{ clientX: 300 }] });
    fireEvent.touchEnd(track, { changedTouches: [{ clientX: 100 }] });
    expect(screen.getByText(/02 \/ 03/)).toBeInTheDocument();
  });

  it('is in Spanish too', async () => {
    await i18n.changeLanguage('es');
    render(<HomeMoments />);
    expect(screen.getByRole('button', { name: 'Foto siguiente' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Así se vive Pachamama.' })).toBeVisible();
  });
});
