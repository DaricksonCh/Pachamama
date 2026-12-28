import type { PublicEvent } from '@pachamama/shared';
import { useEffect, useState } from 'react';

export const posterSrcSet = ({ url }: PublicEvent['image']) =>
  `${url.w400} 400w, ${url.w800} 800w, ${url.w1600} 1600w`;

/** True once the poster has been downloaded (or has failed, so it never blocks the event). */
export function usePosterReady(event: PublicEvent | undefined, sizes: string) {
  const [readyId, setReadyId] = useState<number | null>(null);
  useEffect(() => {
    if (!event) return;
    let cancelled = false;
    const done = () => {
      if (!cancelled) setReadyId(event.id);
    };
    const image = new Image();
    image.onload = done;
    image.onerror = done;
    image.sizes = sizes;
    image.srcset = posterSrcSet(event.image);
    image.src = event.image.url.w800;
    return () => {
      cancelled = true;
    };
  }, [event, sizes]);
  return readyId !== null;
}
