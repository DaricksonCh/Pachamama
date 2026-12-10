import { useEffect, useState } from 'react';

/**
 * Id of the section being read: the last one whose top has passed a line just below the sticky
 * header. Follows the scroll only. Placeholders of lazy sections carry the same ids, so it works
 * before they mount.
 */
export function useScrollSpy(ids: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join('|');

  useEffect(() => {
    const list = key ? key.split('|') : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--site-header-h'),
      );
      const line = (Number.isFinite(header) ? header : 0) + window.innerHeight * 0.3;
      let current = list[0];
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      const atEnd =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atEnd && list.length > 0) current = list[list.length - 1];
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key]);

  return active;
}

/** Glides to a section like a wheel scroll (instant with reduced motion) and keeps the hash. */
export function goToSection(event: React.MouseEvent<HTMLAnchorElement>, id: string) {
  const section = document.getElementById(id);
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (!section || modified) return;
  event.preventDefault();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  window.history.pushState(window.history.state, '', `#${id}`);
  // A lazy section mounts its title only when the scroll brings it near: retry for a moment.
  let frames = 0;
  const focusTitle = () => {
    const title = document.getElementById(`${id}-title`);
    if (title) title.focus({ preventScroll: true });
    else if (++frames < 90) requestAnimationFrame(focusTitle);
  };
  requestAnimationFrame(focusTitle);
}
