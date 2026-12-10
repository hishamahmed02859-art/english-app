import { Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/utils';
import { englishPart, speak } from '../lib/speech';

interface SpeakButtonProps {
  text: string;
  className?: string;
  size?: number;
}

/** Small play button that reads an English block aloud at the chosen pace. */
export function SpeakButton({ text, className, size = 15 }: SpeakButtonProps) {
  const { t } = useTranslation();
  if (!text.trim()) return null;
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className={cn(
        'shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-brand-50 hover:text-brand-600',
        className,
      )}
      aria-label={t('common.speak')}
    >
      <Volume2 size={size} />
    </button>
  );
}

interface SpeakableLinesProps {
  text: string;
  className?: string;
  dir?: 'ltr' | 'rtl';
}

/**
 * Renders a lesson block line by line, with a play button on every line that
 * carries English, so the learner can hear a single example or word.
 */
export function SpeakableLines({ text, className, dir = 'ltr' }: SpeakableLinesProps) {
  const lines = text.split('\n');
  return (
    <div className={className} dir={dir}>
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={`gap-${index}`} className="h-2" />;
        const spoken = englishPart(trimmed);
        return (
          <div key={`line-${index}`} className="flex items-start gap-1.5">
            <span className="flex-1 whitespace-pre-wrap">{line}</span>
            {spoken ? <SpeakButton text={spoken} className="mt-1" /> : null}
          </div>
        );
      })}
    </div>
  );
}
