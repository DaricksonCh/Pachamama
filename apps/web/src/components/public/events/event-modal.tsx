import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigationType } from 'react-router';
import { Dialog as DialogPrimitive } from 'radix-ui';
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePublicEvents } from '@/features/events/api';
import { eventDescription, eventTitle } from '@/features/events/event-text';
import { ReserveButton } from '../reserve-button';
import { useLang } from '../use-lang';
import { arrival, isQuietPath } from './event-arrival';
import { EventDate } from './event-date';
import { EventPoster } from './event-poster';
import { usePosterReady } from './poster-image';

/** Poster as large as the screen allows, leaving room for the cord and the button. */
const POSTER_HEIGHT = '(100dvh - 11rem)';
const POSTER_SIZES = '(min-width: 64rem) 60rem, 95vw';

/** True once the browser has finished loading the page (images of the first screen included). */
function usePageLoaded() {
  const [loaded, setLoaded] = useState(() => document.readyState === 'complete');
  useEffect(() => {
    if (loaded) return;
    const done = () => setLoaded(true);
    window.addEventListener('load', done);
    return () => window.removeEventListener('load', done);
  }, [loaded]);
  return loaded;
}

/**
 * The next event, shown once when the visitor arrives (ADR 0021). It waits for the page to
 * load and for the poster to be ready, so it fades in complete. It never opens over the reservation form or the legal pages, and gives up as soon as the
 * visitor moves on or the first answer brings no event.
 */
export function EventModal() {
  const { t } = useTranslation();
  const lang = useLang();
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const [entryPath, setEntryPath] = useState(pathname);
  const focusBefore = useRef<Element | null>(null);
  const [active, setActive] = useState(() => !arrival.handled && !isQuietPath(pathname));
  const loaded = usePageLoaded();
  const { data, isFetched } = usePublicEvents(active);
  const event = data?.[0];
  const ready = usePosterReady(active ? event : undefined, POSTER_SIZES);

  useEffect(() => {
    arrival.handled = true;
  }, []);

  if (active) {
    // A redirect on arrival (old or unknown address) is still the same arrival.
    const redirected = pathname !== entryPath && navigationType === 'REPLACE';
    if (redirected) setEntryPath(pathname);
    const movedOn = pathname !== entryPath && !redirected;
    if (movedOn || isQuietPath(pathname) || (isFetched && !event)) setActive(false);
  }

  if (!event) return null;
  const title = eventTitle(event, lang);
  const description = eventDescription(event, lang);

  return (
    <Dialog open={active && loaded && ready} onOpenChange={setActive}>
      <DialogPortal>
        <DialogOverlay className="bg-tierra/85 data-[state=closed]:animate-event-out data-[state=open]:animate-event-fade" />
        <DialogPrimitive.Content
          // Without a trigger Radix would drop the focus: give it back to where the visitor was.
          onOpenAutoFocus={() => {
            focusBefore.current = document.activeElement;
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            const previous = focusBefore.current;
            if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
          }}
          className="fixed top-1/2 left-1/2 z-50 max-h-dvh w-full max-w-5xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto px-4 py-3 outline-none data-[state=closed]:animate-event-out data-[state=open]:animate-event-fade data-[state=open]:motion-safe:animate-event-in"
        >
          <EventPoster
            event={event}
            maxHeight={POSTER_HEIGHT}
            sizes={POSTER_SIZES}
            eager
            className="text-maiz"
          >
            <DialogClose className="absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-full bg-tierra text-papel transition-colors hover:bg-selva focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maiz">
              <X aria-hidden="true" className="size-5" />
              <span className="sr-only">{t('common.close')}</span>
            </DialogClose>
          </EventPoster>
          {/* Only the poster is on show: its texts stay for those who cannot see it. */}
          <DialogTitle lang={title?.lang} className="sr-only">
            {title?.text ?? t('landing.events.untitled')}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="sr-only">
              <EventDate event={event} />
              {description ? <span lang={description.lang}>{description.text}</span> : null}
            </div>
          </DialogDescription>
          <div className="mt-5 flex justify-center">
            <ReserveButton tone="onDark" />
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
