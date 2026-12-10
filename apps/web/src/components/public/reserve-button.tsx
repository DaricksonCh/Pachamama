import {
  RESERVATIONS_MODE,
  RESTAURANT_INFO,
  publicPath,
  type ReservationsMode,
} from '@pachamama/shared';
import { ClipboardPen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PillChip } from './pill-button';
import { pillClass, type PillSize, type PillTone } from './pill-styles';
import { useLang } from './use-lang';

type Tone = 'onDark' | 'onLight';

const pillTone: Record<Tone, PillTone> = { onDark: 'maiz', onLight: 'selva' };

interface ReserveButtonProps {
  tone?: Tone;
  /** `sm` for the header. */
  size?: PillSize;
  className?: string;
  /** Overrides the global mode (tests and the phase 7 switch). */
  mode?: ReservationsMode;
}

/**
 * The single "Reserve a table" call to action. With
 * `RESERVATIONS_MODE = 'form'` (phase 7) every instance links to the reservations page; the
 * 'phone' mode opens a phone call instead.
 */
export function ReserveButton({
  tone = 'onLight',
  size = 'md',
  className,
  mode = RESERVATIONS_MODE,
}: ReserveButtonProps) {
  const { t } = useTranslation();
  const lang = useLang();
  const classes = pillClass({ tone: pillTone[tone], size, className });
  const chip = <PillChip icon={ClipboardPen} tone={pillTone[tone]} size={size} />;

  if (mode === 'form') {
    return (
      <Link to={publicPath('reservations', lang)} className={classes}>
        {chip}
        {t('reserve.cta')}
      </Link>
    );
  }

  return (
    <a
      href={`tel:${RESTAURANT_INFO.phone.e164}`}
      // The accessible name starts with the visible text (WCAG 2.5.3) and adds the phone number.
      aria-label={`${t('reserve.cta')} ${t('reserve.byPhone', { phone: RESTAURANT_INFO.phone.display })}`}
      className={classes}
    >
      {chip}
      {t('reserve.cta')}
    </a>
  );
}
