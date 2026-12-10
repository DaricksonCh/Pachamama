import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

interface CtaLinkProps {
  to: string;
  children: ReactNode;
  /** `solid` is the maíz button; `outline` takes the colour of the surrounding text. */
  variant?: 'solid' | 'outline';
  className?: string;
}

/** The Figma home's button: square-ish, with an arrow, lifting a little on hover. */
export function CtaLink({ to, children, variant = 'outline', className }: CtaLinkProps) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex min-h-12 items-center justify-center gap-5 rounded-sm px-6 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aji-deep motion-safe:transition motion-safe:hover:-translate-y-0.5',
        variant === 'solid'
          ? 'bg-maiz text-selva hover:bg-maiz/90 focus-visible:outline-maiz'
          : 'border border-current hover:bg-current/10',
        className,
      )}
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.5} />
    </Link>
  );
}

/** Small uppercase label above a heading. */
export const eyebrowClass = 'text-xs font-semibold tracking-[.2em] uppercase text-aji-deep';
