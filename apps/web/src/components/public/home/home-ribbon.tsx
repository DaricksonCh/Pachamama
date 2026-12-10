import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

const WORDS = ['tierra', 'familia', 'tradicion', 'pachamama'] as const;

/** Maíz ribbon under the hero: four words of the house, kept in Spanish in both languages. */
export function HomeRibbon() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap justify-center gap-x-9 gap-y-3 bg-maiz px-5 py-5 text-xs font-semibold tracking-[.2em] text-selva">
      {WORDS.map((word, i) => (
        <Fragment key={word}>
          {i > 0 && (
            <span aria-hidden="true" className={i === 3 ? 'hidden md:block' : undefined}>
              /
            </span>
          )}
          <span className={i === 3 ? 'hidden md:block' : undefined}>
            {t(`landing.ribbon.${word}`)}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
