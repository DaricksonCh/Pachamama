import type { Language } from '@pachamama/shared';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type DayButton, DayPicker, type Week } from 'react-day-picker';
import { de } from 'react-day-picker/locale/de';
import { enGB } from 'react-day-picker/locale/en-GB';
import { es } from 'react-day-picker/locale/es';
import { formatDateLabel, fromIsoDate, toIsoDate } from '@/features/reservations/dates';
import { cn } from '@/lib/utils';
import type { DayData } from './calendar-data';
import { OccupancyBar } from './occupancy-bar';

const LOCALES = { de, es, en: enGB };

interface MonthGridProps {
  day: string;
  today: string;
  /** Vacío mientras se cargan las reservas. */
  days: Map<string, DayData>;
  capacity: number | undefined;
  isClosed: (day: string) => boolean;
  onSelect: (day: string) => void;
  onMonthChange: (firstDay: string) => void;
}

const GridContext = createContext<(MonthGridProps & { expanded: boolean }) | null>(null);
function useGrid() {
  const value = useContext(GridContext);
  if (!value) throw new Error('MonthGrid context missing');
  return value;
}

/**
 * En móvil solo se ve la semana del día elegido: el mes se convierte en una tira de días. Al
 * moverse con las flechas se ve entero, porque el foco no puede ir a una fila oculta.
 */
function WeekRow({ week, className, ...props }: React.ComponentProps<typeof Week>) {
  const { day, expanded } = useGrid();
  const selected = week.days.some((d) => toIsoDate(d.date) === day);
  return <tr {...props} className={cn(className, !selected && !expanded && 'max-sm:hidden')} />;
}

function DayCell({
  day: calendarDay,
  modifiers,
  className,
  children,
  'aria-label': label,
  ...props
}: React.ComponentProps<typeof DayButton>) {
  const { t } = useTranslation();
  const { days, capacity, isClosed } = useGrid();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  const iso = toIsoDate(calendarDay.date);
  const data = days.get(iso);
  const closed = isClosed(iso);
  const selected = Boolean(modifiers.selected);

  return (
    <button
      ref={ref}
      {...props}
      className={cn(
        'relative flex h-20 w-full min-w-0 cursor-pointer flex-col justify-between rounded-md border p-1.5 text-start text-xs transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 motion-reduce:transition-none',
        closed ? 'bg-muted text-muted-foreground' : 'bg-card',
        modifiers.outside && 'border-dashed text-muted-foreground',
        modifiers.today && 'border-2 border-primary',
        selected ? 'border-selva bg-selva text-papel' : 'hover:border-primary',
        className,
      )}
    >
      {/* Las cifras sueltas no se entienden leídas en voz alta: el nombre es la frase completa. */}
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="flex w-full items-center justify-between gap-1">
        <span className={cn('text-sm', (modifiers.today || selected) && 'font-bold')}>
          {children}
        </span>
        {data?.pending ? (
          <span className="rounded-full border border-amber-700/30 bg-amber-50 px-1.5 font-medium text-amber-900 tabular-nums">
            {data.pending}
          </span>
        ) : null}
      </span>
      {data?.count ? (
        <span aria-hidden="true" className="w-full truncate tabular-nums">
          {t('admin.reservations.calendar.cellCount', { count: data.count })}
        </span>
      ) : closed ? (
        <span aria-hidden="true" className="w-full truncate">
          {t('admin.reservations.calendar.closed')}
        </span>
      ) : null}
      {data?.peak && capacity ? (
        <OccupancyBar booked={data.peak} capacity={capacity} inverted={selected} />
      ) : null}
    </button>
  );
}

// Fuera del componente: si cambiaran en cada render, los días se volverían a montar y perderían el foco.
const COMPONENTS = { DayButton: DayCell, Week: WeekRow, MonthCaption: () => <></> };

/** Mes con las reservas de cada día. Las flechas del teclado mueven el foco entre días. */
export function MonthGrid(props: MonthGridProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Language;
  const { day, today, days, capacity, isClosed, onSelect, onMonthChange } = props;
  const [expanded, setExpanded] = useState(false);
  // El mes sale de `day`, que llega por la URL un instante después: sin esta copia, al cruzar de
  // mes con las flechas DayPicker busca el día en el mes viejo y pierde el foco.
  const [shown, setShown] = useState({ day, month: day.slice(0, 7) });
  if (shown.day !== day) setShown({ day, month: day.slice(0, 7) });

  const label = (date: Date) => {
    const iso = toIsoDate(date);
    const data = days.get(iso);
    const parts = [formatDateLabel(iso, lang)];
    if (iso === today) parts.unshift(t('admin.reservations.calendar.today'));
    if (isClosed(iso)) parts.push(t('admin.reservations.calendar.closed'));
    if (data?.count) {
      parts.push(
        t('admin.reservations.count', { count: data.count }),
        t('admin.reservations.calendar.people', { count: data.people }),
      );
    }
    if (data?.pending) {
      parts.push(t('admin.reservations.calendar.pending', { count: data.pending }));
    }
    if (data?.peak && capacity) {
      parts.push(t('admin.reservations.calendar.peak', { booked: data.peak, capacity }));
    }
    return parts.join(', ');
  };

  return (
    <GridContext value={{ ...props, expanded }}>
      <div
        onKeyDownCapture={(event) => {
          if (/^(Arrow|Page|Home|End)/.test(event.key)) setExpanded(true);
        }}
        onBlur={({ currentTarget, relatedTarget }) => {
          if (relatedTarget && !currentTarget.contains(relatedTarget)) setExpanded(false);
        }}
      >
        <DayPicker
          mode="single"
          required
          showOutsideDays
          hideNavigation
          locale={LOCALES[lang]}
          weekStartsOn={1}
          today={fromIsoDate(today)}
          month={fromIsoDate(`${shown.month}-01`)}
          onMonthChange={(month) => {
            const firstDay = toIsoDate(month);
            setShown({ day, month: firstDay.slice(0, 7) });
            onMonthChange(firstDay);
          }}
          selected={fromIsoDate(day)}
          onSelect={(date) => onSelect(toIsoDate(date))}
          labels={{ labelDayButton: label }}
          components={COMPONENTS}
          classNames={{
            month_grid: 'w-full table-fixed border-separate border-spacing-1',
            weekday: 'pb-1 text-xs font-medium text-muted-foreground',
            day: 'p-0',
          }}
        />
      </div>
    </GridContext>
  );
}
