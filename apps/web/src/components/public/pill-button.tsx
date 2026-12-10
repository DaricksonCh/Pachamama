import { ArrowRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { chipTones, type PillSize, type PillTone } from './pill-styles';

interface PillChipProps {
  icon: LucideIcon;
  /** Icon shown on hover; defaults to an arrow. Pass the same icon to keep it and nudge it. */
  hoverIcon?: LucideIcon;
  tone?: PillTone;
  size?: PillSize;
}

/** The round icon on the left of a pill (decorative: the label carries the meaning). */
export function PillChip({
  icon: Icon,
  hoverIcon: HoverIcon = ArrowRight,
  tone = 'selva',
  size = 'md',
}: PillChipProps) {
  const iconSize = size === 'md' ? 'size-5' : 'size-4';
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full',
        size === 'md' ? 'size-10' : 'size-8',
        chipTones[tone],
      )}
    >
      {HoverIcon === Icon ? (
        <Icon
          className={cn(
            iconSize,
            'motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5',
          )}
          strokeWidth={1.75}
        />
      ) : (
        <>
          <Icon className={cn(iconSize, 'group-hover:hidden')} strokeWidth={1.75} />
          <HoverIcon className={cn(iconSize, 'hidden group-hover:block')} strokeWidth={2} />
        </>
      )}
    </span>
  );
}
