import { useTranslation } from 'react-i18next';
import { HomeEarth } from '@/components/public/home/home-earth';
import { HomeEvents } from '@/components/public/home/home-events';
import { HomeFamily } from '@/components/public/home/home-family';
import { HomeHero } from '@/components/public/home/home-hero';
import { HomeKitchen } from '@/components/public/home/home-kitchen';
import { HomeMoments } from '@/components/public/home/home-moments';
import { HomeOrigin } from '@/components/public/home/home-origin';
import { HomeRibbon } from '@/components/public/home/home-ribbon';
import { HomeShop } from '@/components/public/home/home-shop';
import { HomeBlockSkeleton } from '@/components/public/home/home-skeleton';
import { HomeVisit } from '@/components/public/home/home-visit';
import { LazySection } from '@/components/public/lazy-section';
import { usePageMeta } from '@/components/public/use-page-meta';

/**
 * Home page, copied from the Figma design (2026-12): hero, ribbon and the story blocks, then
 * moments, kitchen, events, shop and, last, the visit block (address, today's hours, reserve).
 * Everything below the first screen mounts when it gets near the viewport (LazySection, ADR 0018).
 */
export function HomePage() {
  const { t } = useTranslation();
  usePageMeta(undefined, t('meta.homeDescription'));

  return (
    <>
      <HomeHero />
      <HomeRibbon />
      <HomeEarth />
      <LazySection minHeight="36rem" fallback={<HomeBlockSkeleton />}>
        <HomeOrigin />
      </LazySection>
      <LazySection minHeight="30rem" fallback={<HomeBlockSkeleton tone="dark" />}>
        <HomeFamily />
      </LazySection>
      <LazySection minHeight="34rem" fallback={<HomeBlockSkeleton />}>
        <HomeMoments />
      </LazySection>
      <LazySection minHeight="48rem" fallback={<HomeBlockSkeleton />}>
        <HomeKitchen />
      </LazySection>
      <LazySection minHeight="10rem" fallback={<HomeBlockSkeleton />}>
        <HomeEvents />
      </LazySection>
      <LazySection minHeight="36rem" fallback={<HomeBlockSkeleton />}>
        <HomeShop />
      </LazySection>
      <LazySection minHeight="36rem" fallback={<HomeBlockSkeleton />}>
        <HomeVisit />
      </LazySection>
    </>
  );
}
