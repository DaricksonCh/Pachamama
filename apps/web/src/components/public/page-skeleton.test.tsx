import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { PageSkeleton } from './page-skeleton';

describe('PageSkeleton', () => {
  it('is a busy status with a translated screen-reader text (de)', async () => {
    await i18n.changeLanguage('de');
    render(<PageSkeleton />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status).toHaveTextContent('Seite wird geladen');
  });

  it('translates the text to Spanish', async () => {
    await i18n.changeLanguage('es');
    render(<PageSkeleton />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando la página');
    await i18n.changeLanguage('de');
  });

  it('hides the decorative blocks and stops pulsing with reduced motion', () => {
    const { container } = render(<PageSkeleton />);
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    for (const bar of container.querySelectorAll('.animate-pulse')) {
      expect(bar.className).toContain('motion-safe:');
    }
  });
});
