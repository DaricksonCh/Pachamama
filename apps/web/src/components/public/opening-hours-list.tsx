import { type OpeningHours, groupWeek } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { weekdayNames } from '@/features/opening-hours/weekday-names';
import { cn } from '@/lib/utils';
import { useLang } from './use-lang';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The week's opening hours grouped by identical hours (footer and contact page). */
export function OpeningHoursList({
  hours,
  today,
  className,
  testId,
}: {
  hours: OpeningHours;
  /** Weekday (0 = Sunday) whose group is highlighted. */
  today?: number;
  className?: string;
  testId?: string;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const short = weekdayNames(lang, 'short').map(cap);
  const long = weekdayNames(lang, 'long');

  return (
    <dl
      className={cn('grid grid-cols-[auto_1fr] gap-x-4 tabular-nums', className)}
      data-testid={testId}
    >
      {groupWeek(hours).map((group) => {
        const first = group.weekdays[0]!;
        const last = group.weekdays[group.weekdays.length - 1]!;
        const multi = group.weekdays.length > 1;
        const highlight =
          today !== undefined && group.weekdays.includes(today) && 'font-semibold text-maiz';
        return (
          <div key={first} className="contents">
            <dt className={cn(highlight)}>
              <span aria-hidden="true">
                {multi ? `${short[first]}–${short[last]}` : short[first]}
              </span>
              <span className="sr-only">
                {multi
                  ? t('footer.hoursRange', { from: long[first], to: long[last] })
                  : cap(long[first] ?? '')}
              </span>
            </dt>
            <dd className={cn(highlight)}>
              {group.ranges.length === 0
                ? t('contact.hoursBlock.rest')
                : group.ranges.map((r) => (
                    <span key={`${r.opens}-${r.closes}`} className="block whitespace-nowrap">
                      {r.opens}–{r.closes}
                    </span>
                  ))}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
