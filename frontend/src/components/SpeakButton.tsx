import { useEffect, useState } from 'react';
import { Pause, Play, Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/utils';
import { englishPart, resetSpeech, speechState, toggleSpeak } from '../lib/speech';

interface SpeakButtonProps {
  text: string;
  /** Distinguishes this block from every other one on the page. */
  blockKey?: string;
  className?: string;
  size?: number;
}

/**
 * Plays an English block aloud. While it plays, the same spot turns into a pause
 * control, and a stop control appears beside it; pausing keeps the place, so the
 * learner carries on from the sentence they stopped at.
 */
export function SpeakButton({ text, blockKey, className, size = 15 }: SpeakButtonProps) {
  const { t } = useTranslation();
  const key = blockKey ?? text.slice(0, 40);
  const [state, setState] = useState(speechState());

  useEffect(() => {
    const onChange = () => setState(speechState());
    window.addEventListener('speech-state-changed', onChange);
    return () => window.removeEventListener('speech-state-changed', onChange);
  }, []);

  if (!text.trim()) return null;

  const mine = state.key === key;
  const playing = mine && state.status === 'playing';
  const paused = mine && state.status === 'paused';

  return (
    <span className={cn('inline-flex shrink-0 items-center gap-0.5', className)}>
      <button
        type="button"
        onClick={() => toggleSpeak(key, text)}
        className={cn(
          'rounded-md p-1 transition hover:bg-brand-50 hover:text-brand-600',
          playing || paused ? 'text-brand-600' : 'text-slate-400',
        )}
        aria-label={playing ? t('common.pause') : paused ? t('common.resume') : t('common.speak')}
        title={playing ? t('common.pause') : paused ? t('common.resume') : t('common.speak')}
      >
        {playing ? <Pause size={size} /> : <Play size={size} />}
      </button>
      {mine ? (
        <button
          type="button"
          onClick={() => {
            resetSpeech();
            setState(speechState());
          }}
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          aria-label={t('common.stop')}
          title={t('common.stop')}
        >
          <Square size={Math.max(size - 3, 10)} />
        </button>
      ) : null}
    </span>
  );
}

interface SpeakableLinesProps {
  text: string;
  className?: string;
  dir?: 'ltr' | 'rtl';
  /** Prefix that keeps each line's audio separate from the other blocks on the page. */
  blockId?: string;
}

/**
 * Renders a lesson block line by line, with a play button on every line that
 * carries English, so the learner can hear a single example or word.
 */
export function SpeakableLines({ text, className, dir = 'ltr', blockId = '' }: SpeakableLinesProps) {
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
            {spoken ? (
              <SpeakButton text={spoken} blockKey={`${blockId}:${index}`} className="mt-1" />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
