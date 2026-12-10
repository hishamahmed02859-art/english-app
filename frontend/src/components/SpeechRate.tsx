import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Gauge } from 'lucide-react';
import { SPEECH_RATES, getSpeechRate, setSpeechRate } from '../lib/speech';

/** Cycles the spoken pace: slow, slower, slower still, normal. */
export function SpeechRate() {
  const { t } = useTranslation();
  const [rate, setRate] = useState(getSpeechRate);

  useEffect(() => {
    const onChange = (event: Event) => setRate((event as CustomEvent<number>).detail);
    window.addEventListener('speech-rate-changed', onChange);
    return () => window.removeEventListener('speech-rate-changed', onChange);
  }, []);

  const next = () => {
    const index = SPEECH_RATES.indexOf(rate as (typeof SPEECH_RATES)[number]);
    const following = SPEECH_RATES[(index + 1) % SPEECH_RATES.length];
    setSpeechRate(following);
    setRate(following);
  };

  return (
    <button
      type="button"
      onClick={next}
      title={t('common.speechRate')}
      aria-label={t('common.speechRate')}
      className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600"
    >
      <Gauge size={14} />
      {rate}×
    </button>
  );
}
