import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Headphones, RotateCcw } from 'lucide-react';
import { Button } from './Button';
import { speak } from '../lib/speech';

interface DemoItem {
  sentence: string;
  options: string[];
  correct: number;
  why: string;
}


/**
 * English runs inside an Arabic sentence need their own direction and weight. Quotes
 * around them were the thing that flipped; the bold marker is set here instead, so the
 * Latin part keeps its order in both languages.
 */
function Why({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <span key={index} dir="ltr" className="font-bold text-slate-800">
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

/**
 * One real exercise from the first level, on the landing page, before any account:
 * hear the sentence, pick what it means, and read why. It is written from the A0
 * greetings lesson and runs entirely in the browser, so it works while the free
 * server is still waking and costs nothing to show.
 */
export function TryItNow({ onContinue }: { onContinue: () => void }) {
  const { t } = useTranslation();
  const items = (t('demo.items', { returnObjects: true }) as unknown) as DemoItem[];
  const list = Array.isArray(items) && items.length > 0 ? items : [];
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);

  if (list.length === 0) return null;
  const item = list[index % list.length];
  const answered = chosen !== null;
  const right = answered && chosen === item.correct;

  const next = () => {
    setIndex((current) => (current + 1) % list.length);
    setChosen(null);
  };

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900">{t('demo.title')}</h2>
          <p className="mt-1 text-xs text-slate-500">{t('demo.note')}</p>
        </div>
        <span className="rounded-lg bg-brand-50 px-2 py-1 text-[11px] font-bold text-brand-700">A0</span>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p dir="ltr" className="text-lg font-black text-slate-900">
            {item.sentence}
          </p>
          <Button variant="secondary" onClick={() => speak(item.sentence)}>
            <Headphones size={16} /> {t('demo.listen')}
          </Button>
        </div>

        <div className="mt-3 grid gap-2">
          {item.options.map((option, position) => {
            const isCorrect = position === item.correct;
            const isChosen = position === chosen;
            const tone = !answered
              ? 'border-slate-200 bg-white hover:border-brand-300'
              : isCorrect
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                : isChosen
                  ? 'border-red-300 bg-red-50 text-red-900'
                  : 'border-slate-200 bg-white text-slate-400';
            return (
              <button
                key={option}
                type="button"
                disabled={answered}
                onClick={() => setChosen(position)}
                className={`rounded-xl border px-3 py-2 text-start text-sm font-semibold transition ${tone}`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {answered ? (
          <div className="mt-3 rounded-xl bg-white p-3">
            <p className={`text-sm font-bold ${right ? 'text-emerald-700' : 'text-red-700'}`}>
              {right ? t('demo.right') : t('demo.wrong')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              <Why text={item.why} />
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={next}>
                <RotateCcw size={14} /> {t('demo.next')}
              </Button>
              <Button size="sm" onClick={onContinue}>
                {t('demo.continue')}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
