import { MapPin } from 'lucide-react';
import { RESTAURANT_INFO, publicPath } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { Photo } from '../photo';
import { ReserveButton } from '../reserve-button';
import { useLang } from '../use-lang';
import { CtaLink } from './cta-link';

/**
 * Home block 1 (Figma): "Von der Erde. Auf deinen Tisch." over a full-bleed photo with a selva
 * gradient from the left. The photo is the first screen's image, so it loads eagerly.
 */
export function HomeHero() {
  const { t } = useTranslation();
  const lang = useLang();
  const { address } = RESTAURANT_INFO;

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[calc(100svh-var(--site-header-h,96px))] items-center overflow-hidden px-6 py-20 md:px-16 lg:px-24"
    >
      <Photo
        photo="stockFestin"
        alt=""
        sizes="100vw"
        priority
        className="absolute inset-0 -z-20 motion-safe:animate-slow-zoom"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-selva/55 md:hidden" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-selva via-selva/90 to-selva/20"
      />
      <div className="mx-auto w-full max-w-[1250px] text-papel">
        <p className="mb-7 flex items-center gap-3 text-xs font-semibold tracking-[.22em] text-maiz uppercase motion-safe:animate-hero-in">
          <span aria-hidden="true" className="h-px w-8 bg-maiz" />
          {t('landing.hero.eyebrow')}
        </p>
        <h1
          id="hero-title"
          className="max-w-3xl font-display text-[60px] leading-[1.03] font-medium tracking-[-.045em] motion-safe:animate-hero-in motion-safe:[animation-delay:120ms] md:text-[88px] lg:text-[108px]"
        >
          {t('landing.hero.title1')}
          <br />
          <span className="text-maiz italic">{t('landing.hero.title2')}</span>
        </h1>
        <p className="mt-7 max-w-md text-base leading-8 motion-safe:animate-hero-in motion-safe:[animation-delay:240ms]">
          {t('landing.hero.lead')}
        </p>
        <div className="mt-9 flex flex-wrap gap-4 motion-safe:animate-hero-in motion-safe:[animation-delay:360ms]">
          <ReserveButton tone="onDark" className="min-h-12 rounded-sm px-6 py-3 text-sm" />
          <CtaLink to={publicPath('menu', lang)}>{t('landing.hero.seeMenu')}</CtaLink>
        </div>
        <p className="mt-12 flex items-center gap-2 text-sm">
          <MapPin aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.5} />
          {address.street} · {address.city}
        </p>
      </div>
    </section>
  );
}
