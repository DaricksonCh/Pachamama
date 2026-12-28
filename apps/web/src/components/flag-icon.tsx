import type { Language } from '@pachamama/shared';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const FLAGS: Record<Language, ReactNode> = {
  de: (
    <>
      <rect width="30" height="20" fill="#FFCE00" />
      <rect width="30" height="13.34" fill="#DD0000" />
      <rect width="30" height="6.67" fill="#000000" />
    </>
  ),
  es: (
    <>
      <rect width="30" height="20" fill="#AA151B" />
      <rect y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  // Simplified Union Jack: at this size the offset red diagonals would not be visible.
  en: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#C8102E" strokeWidth="1.6" />
      <path d="M15 0V20M0 10H30" stroke="#FFFFFF" strokeWidth="6.6" />
      <path d="M15 0V20M0 10H30" stroke="#C8102E" strokeWidth="4" />
    </>
  ),
};

/**
 * Inline SVG flags (no third-party requests, DSGVO): Germany for German, Spain for Spanish, United
 * Kingdom for English.
 * Decorative: the language name is always given as text or label next to it.
 */
export function FlagIcon({ lang, className }: { lang: Language; className?: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      aria-hidden="true"
      focusable="false"
      data-flag={lang}
      className={cn(
        'h-3.5 w-[1.3125rem] shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0/0.15)]',
        className,
      )}
    >
      {FLAGS[lang]}
    </svg>
  );
}
