import { cn } from '@/lib/utils';

/** Barra de ocupación, solo visual: quien la usa da siempre las cifras en texto. */
export function OccupancyBar({
  booked,
  capacity,
  inverted = false,
}: {
  booked: number;
  capacity: number;
  /** Sobre fondo oscuro (día elegido). */
  inverted?: boolean;
}) {
  const percent = Math.min(100, Math.round((booked / capacity) * 100));
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block h-1.5 w-full overflow-hidden rounded-full',
        inverted ? 'bg-papel/30' : 'bg-secondary',
      )}
    >
      <span
        className={cn(
          'block h-full rounded-full',
          inverted ? 'bg-maiz' : percent >= 100 ? 'bg-destructive' : 'bg-primary',
        )}
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}
