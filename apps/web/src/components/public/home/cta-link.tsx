import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PillChip } from '../pill-button';
import { pillClass } from '../pill-styles';

interface CtaLinkProps {
  to: string;
  children: ReactNode;
  /** `solid` is the maíz button; `outline` takes the colour of the surrounding text. */
  variant?: 'solid' | 'outline';
  className?: string;
}

/** The home's link button: the public pill with an arrow that nudges forward on hover. */
export function CtaLink({ to, children, variant = 'outline', className }: CtaLinkProps) {
  const tone = variant === 'solid' ? 'maiz' : 'outline';
  return (
    <Link to={to} className={pillClass({ tone, className })}>
      <PillChip icon={ArrowRight} hoverIcon={ArrowRight} tone={tone} />
      {children}
    </Link>
  );
}

/** Small uppercase label above a heading. */
export const eyebrowClass = 'text-xs font-semibold tracking-[.2em] uppercase text-aji-deep';
