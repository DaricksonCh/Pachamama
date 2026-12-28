import type { PublicOpeningHours } from '@pachamama/shared';
import { cn } from '@/lib/utils';
import { useStatusText } from './use-status-text';

/** "Abierto ahora · hasta las 22:00", con un punto de color que no aporta información propia. */
export function OpeningStatusText({ data, now }: { data: PublicOpeningHours; now: Date }) {
  const { text, open } = useStatusText(data, now);
  return (
    <p className="flex items-center gap-2 font-medium">
      <span
        aria-hidden="true"
        className={cn('size-2.5 shrink-0 rounded-full', open ? 'bg-[#3f9a4f]' : 'bg-aji')}
      />
      {text}
    </p>
  );
}
