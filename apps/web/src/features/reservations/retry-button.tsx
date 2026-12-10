import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PillChip } from '@/components/public/pill-button';
import { pillClass } from '@/components/public/pill-styles';

/** "Try again" after a failed load in the booking wizard (outline pill). */
export function RetryButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      className={pillClass({ tone: 'outline', size: 'sm', className: 'text-selva' })}
    >
      <PillChip icon={RotateCcw} hoverIcon={RotateCcw} tone="outline" size="sm" />
      {t('reservations.retry')}
    </button>
  );
}
