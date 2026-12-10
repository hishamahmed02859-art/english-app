import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, Square } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { speak, startListening } from '../lib/speech';
import { withMicNotice } from '../lib/micNotice';

export type WordVerdict = 'correct' | 'missed';

export interface WordResult {
  word: string;
  verdict: WordVerdict;
}

function normalize(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9']/g, '');
}

/**
 * Word by word verdicts for a shadowing attempt. The browser recogniser is the only
 * judge here: it hears the learner and we compare what it heard with the sentence.
 * A recording it cannot hear at all returns null, which is reported as "not
 * understood" rather than scored, so a silent or noisy attempt never reads as a
 * wrong answer.
 */
export function compareWords(target: string, heard: string): WordResult[] | null {
  const targetWords = target.split(/\s+/).filter(Boolean);
  const heardWords = heard
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);
  if (targetWords.length === 0 || heardWords.length === 0) return null;

  return targetWords.map((word, index) => ({
    word,
    verdict: heardWords[index] === normalize(word) ? 'correct' : 'missed',
  }));
}

interface ShadowingCardProps {
  /** The sentence the learner repeats, taken from the lesson itself. */
  sentence: string;
}

export function ShadowingCard({ sentence }: ShadowingCardProps) {
  const { t } = useTranslation();
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [results, setResults] = useState<WordResult[] | null>(null);
  const [notUnderstood, setNotUnderstood] = useState(false);
  const [stop, setStop] = useState<(() => void) | null>(null);
  const [micError, setMicError] = useState('');

  const start = () =>
    withMicNotice(() => {
      setHeard('');
      setResults(null);
      setNotUnderstood(false);
      setMicError('');
      setListening(true);
      let captured = '';
      let errorCode = '';
      const recognition = startListening(
        (text) => {
          captured = text;
        },
        () => {
          setListening(false);
          setStop(null);
          setHeard(captured);
          if (errorCode) {
            setNotUnderstood(false);
            setResults(null);
            return;
          }
          const compared = compareWords(sentence, captured);
          if (!compared) {
            setNotUnderstood(true);
            setResults(null);
          } else {
            setNotUnderstood(false);
            setResults(compared);
          }
        },
        (code) => {
          errorCode = code;
          setMicError(code === 'not-allowed' || code === 'service-not-allowed' ? 'denied' : code);
        },
      );
      if (recognition) {
        setStop(() => () => recognition.stop());
      } else {
        setListening(false);
      }
    }, 'skip');
  const missed = results ? results.filter((entry) => entry.verdict === 'missed') : [];
  const correctCount = results ? results.length - missed.length : 0;

  return (
    <Card className="space-y-3">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <Mic size={16} /> {t('shadow.title')}
        </h2>
        <p className="text-xs text-slate-500">{t('shadow.hint')}</p>
      </div>

      <p className="rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-800" dir="ltr">
        {sentence}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => speak(sentence)}>
          {t('common.speak')}
        </Button>
        {listening ? (
          <Button
            onClick={() => {
              stop?.();
            }}
          >
            <Square size={14} /> {t('common.stop')}
          </Button>
        ) : (
          <Button onClick={start}>
            <Mic size={14} /> {t('shadow.record')}
          </Button>
        )}
      </div>

      {listening ? <p className="text-xs font-semibold text-brand-700">{t('common.listening')}</p> : null}

      {micError ? (
        <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
          {micError === 'denied' ? t('shadow.micDenied') : t('shadow.micError', { code: micError })}
        </p>
      ) : null}

      {notUnderstood ? (
        <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">{t('shadow.notUnderstood')}</p>
      ) : null}

      {results ? (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1" dir="ltr">
            {results.map((entry, index) => (
              <span
                key={`${entry.word}-${index}`}
                className={`rounded-md px-2 py-1 text-sm font-semibold ${
                  entry.verdict === 'correct' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                }`}
              >
                {entry.word}
              </span>
            ))}
          </div>
          <p className="text-xs font-semibold text-slate-600">
            {t('shadow.summary', { correct: correctCount, total: results.length })}
          </p>
          {missed.length > 0 ? (
            <p className="text-xs text-slate-600" dir="auto">
              {t('shadow.missed', { words: missed.map((entry) => entry.word).join(', ') })}
            </p>
          ) : null}
          {heard ? (
            <p className="text-xs text-slate-400" dir="ltr">
              {t('shadow.heard')}: {heard}
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
