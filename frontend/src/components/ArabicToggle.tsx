import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useArabicVisibility } from '../contexts/ArabicVisibilityContext';
import { cn } from '../lib/utils';

type Props = {
  className?: string;
  compact?: boolean;
};

export function ArabicToggle({ className, compact = false }: Props) {
  const { t } = useTranslation();
  const { visible, toggle } = useArabicVisibility();
  const label = visible ? t('arabic.hide') : t('arabic.show');

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={visible}
      aria-label={label}
      title={label}
      className={cn(
        'flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition',
        visible
          ? 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
        className,
      )}
    >
      {visible ? <Eye size={14} /> : <EyeOff size={14} />}
      {compact ? null : <span className="hidden sm:inline">{t('arabic.label')}</span>}
    </button>
  );
}
