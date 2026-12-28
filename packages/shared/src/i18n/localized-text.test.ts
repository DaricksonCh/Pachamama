import { describe, expect, it } from 'vitest';
import { firstLocalizedText, localizedText } from './localized-text';

const texts = { de: 'Huhn', es: 'Pollo', en: 'Chicken' };

describe('localizedText', () => {
  it.each(['de', 'es', 'en'] as const)('returns the %s text', (lang) => {
    expect(localizedText(lang, texts)).toEqual({ text: texts[lang], lang });
  });

  it('falls back to German only when the English text is missing', () => {
    expect(localizedText('en', { ...texts, en: null })).toEqual({ text: 'Huhn', lang: 'de' });
    expect(localizedText('en', { ...texts, en: '' })).toEqual({ text: 'Huhn', lang: 'de' });
    expect(localizedText('es', { ...texts, es: null })).toEqual({ text: '', lang: 'es' });
  });

  it('keeps the requested language when there is no text at all', () => {
    expect(localizedText('en', { de: null, es: null, en: null })).toEqual({ text: '', lang: 'en' });
  });
});

describe('firstLocalizedText', () => {
  it('prefers the page language, then German, then any other; null when all are empty', () => {
    expect(firstLocalizedText('es', { de: 'A', es: 'B', en: null })?.text).toBe('B');
    expect(firstLocalizedText('es', { de: 'A', es: null, en: 'C' })).toEqual({
      text: 'A',
      lang: 'de',
    });
    expect(firstLocalizedText('de', { de: null, es: null, en: 'C' })).toEqual({
      text: 'C',
      lang: 'en',
    });
    expect(firstLocalizedText('de', { de: '', es: null, en: undefined })).toBeNull();
  });
});
