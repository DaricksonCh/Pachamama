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
import { cn } from '@/lib/utils';
import { ReserveButton } from '../reserve-button';
import { useLang } from '../use-lang';
import { arrival, isQuietPath } from './event-arrival';
import { EventDate } from './event-date';
import { EventPoster } from './event-poster';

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
 * load, never opens over the reservation form or the legal pages, and gives up as soon as the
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
  const landscape = event.image.width > event.image.height;

  return (
    <Dialog open={active && loaded} onOpenChange={setActive}>
      <DialogPortal>
        <DialogOverlay className="bg-tierra/80" />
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
          className={cn(
            'fixed top-1/2 left-1/2 z-50 max-h-dvh w-full -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-4 outline-none',
            landscape ? 'max-w-2xl' : 'max-w-md',
          )}
        >
          <DialogClose className="absolute top-4 right-4 z-10 inline-flex size-11 items-center justify-center rounded-full bg-tierra text-papel transition-colors hover:bg-selva focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maiz">
            <X aria-hidden="true" className="size-5" />
            <span className="sr-only">{t('common.close')}</span>
          </DialogClose>
          <div className="relative z-[1] origin-top px-5 text-maiz motion-safe:animate-poster-hang">
            <EventPoster
              event={event}
              maxHeight="52dvh"
              sizes={
                landscape ? '(min-width: 42rem) 38rem, 90vw' : '(min-width: 28rem) 24rem, 85vw'
              }
              eager
            />
          </div>
          <div className="-mt-6 flex flex-col items-center gap-3 bg-papel px-6 pt-10 pb-6 text-center text-tierra">
            <DialogTitle
              lang={title?.lang}
              className={
                title ? 'font-display text-2xl leading-tight font-medium text-selva' : 'sr-only'
              }
            >
              {title?.text ?? t('landing.events.untitled')}
            </DialogTitle>
            {description ? (
              <p
                lang={description.lang}
                className={cn('whitespace-pre-line', title && 'max-sm:order-last')}
              >
                {description.text}
              </p>
            ) : null}
            <DialogDescription className="text-base leading-snug font-semibold text-tierra">
              <EventDate event={event} />
            </DialogDescription>
            <ReserveButton tone="onLight" />
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
