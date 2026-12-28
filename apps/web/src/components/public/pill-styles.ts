import { cn } from '@/lib/utils';

/**
 * The public site's button (born as the menu PDF download): a pill with a round icon chip on the
 * left. On hover it lifts a little, its shadow grows and the chip's icon turns into an arrow.
 * With prefers-reduced-motion only the colours change.
 */
export type PillTone = 'maiz' | 'selva' | 'outline';
export type PillSize = 'md' | 'sm';

const base =
  'group inline-flex max-w-full items-center gap-3 rounded-full font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 disabled:pointer-events-none disabled:opacity-60 motion-safe:transition motion-safe:duration-200 motion-safe:hover:-translate-y-0.5';

const sizes: Record<PillSize, { withIcon: string; plain: string }> = {
  md: { withIcon: 'min-h-14 py-2 pr-6 pl-2', plain: 'min-h-12 px-6 py-2.5' },
  sm: { withIcon: 'min-h-11 py-1.5 pr-4 pl-1.5 text-sm', plain: 'min-h-11 px-5 py-2 text-sm' },
};

const tones: Record<PillTone, string> = {
  maiz: 'bg-maiz text-tierra shadow-[0_8px_24px_-12px_rgba(0,0,0,.6)] hover:bg-[#ecc25a] hover:shadow-[0_14px_28px_-12px_rgba(0,0,0,.7)] focus-visible:outline-maiz',
  selva:
    'bg-selva text-papel shadow-[0_8px_22px_-14px_rgba(31,42,29,.9)] hover:bg-selva-deep hover:shadow-[0_14px_28px_-14px_rgba(31,42,29,.9)] focus-visible:outline-selva',
  outline: 'border border-current hover:bg-current/10 focus-visible:outline-current',
};

export const chipTones: Record<PillTone, string> = {
  maiz: 'bg-selva text-maiz',
  selva: 'bg-maiz text-selva',
  outline: 'border border-current/40',
};

interface PillClassOptions {
  tone?: PillTone;
  size?: PillSize;
  /** False for a pill without the icon chip (more even padding). */
  withIcon?: boolean;
  className?: string;
}

/** Classes for a link or button styled as the public pill. */
export function pillClass({
  tone = 'selva',
  size = 'md',
  withIcon = true,
  className,
}: PillClassOptions = {}) {
  return cn(base, sizes[size][withIcon ? 'withIcon' : 'plain'], tones[tone], className);
}
