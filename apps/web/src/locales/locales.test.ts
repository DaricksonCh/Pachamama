import { SUPPORTED_LANGUAGES } from '@pachamama/shared';
import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';

/** "a.b.c" → text, for every string of a language. */
function flatten(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') return { [prefix]: value };
  return Object.assign(
    {},
    ...Object.entries(value as object).map(([key, child]) =>
      flatten(child, prefix ? `${prefix}.${key}` : key),
    ),
  );
}
const textsOf = (lang: string) => flatten(i18n.getResourceBundle(lang, 'common'));
const variables = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort();

const german = textsOf('de');

describe.each(SUPPORTED_LANGUAGES.filter((lang) => lang !== 'de'))('translations: %s', (lang) => {
  const texts = textsOf(lang);

  it('has exactly the same keys as German', () => {
    expect(Object.keys(texts).sort()).toEqual(Object.keys(german).sort());
  });

  it('has no empty texts and uses the same variables', () => {
    for (const [key, text] of Object.entries(german)) {
      expect(texts[key], key).toBeTruthy();
      expect(variables(texts[key] ?? ''), key).toEqual(variables(text));
    }
  });
});
