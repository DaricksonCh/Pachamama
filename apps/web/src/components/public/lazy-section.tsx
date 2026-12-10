import { useEffect, useRef, useState, type ReactNode } from 'react';

type LazySectionProps = {
  children: ReactNode;
  /** Painted until the block gets close to the viewport (a skeleton). Defaults to an empty box. */
  fallback?: ReactNode;
  /** Height reserved for the placeholder so the page does not jump (CLS), e.g. "32rem". */
  minHeight?: string;
  /** How early to mount, measured around the viewport. */
  rootMargin?: string;
  /** Kept on the placeholder and on the mounted block, so `#hash` links can jump to it. */
  id?: string;
  className?: string;
};

/**
 * Mounts its children the first time the block gets near the viewport and never unmounts them
 * (ADR 0018). Until then it holds the space with `fallback` / `minHeight`, so nothing below the
 * first screen is rendered or downloaded up front. Without IntersectionObserver (old browsers,
 * tests) the children mount at once, so the content never depends on the observer.
 */
export function LazySection({
  children,
  fallback,
  minHeight,
  rootMargin = '400px 0px',
  id,
  className,
}: LazySectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(
    () =>
      typeof IntersectionObserver === 'undefined' ||
      // A link such as /de#reservieren must land on real content: mount if the hash points here.
      (!!id && window.location.hash === `#${id}`),
  );

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, rootMargin, id]);

  if (visible) {
    return (
      <div id={id} className={className}>
        {children}
      </div>
    );
  }

  return (
    <div ref={ref} id={id} className={className} style={minHeight ? { minHeight } : undefined}>
      {fallback}
    </div>
  );
}
