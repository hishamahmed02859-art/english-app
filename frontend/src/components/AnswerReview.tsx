import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, XCircle } from 'lucide-react';
import { SpeakButton } from './SpeakButton';
import { apiErrorMessage } from '../lib/api';
import { practiceApi } from '../lib/endpoints';
import { speak } from '../lib/speech';
import type { PlacementReviewItem } from '../lib/types';

interface AnswerReviewProps {
  items: PlacementReviewItem[];
}

/**
 * Shows the questions the learner got wrong with the right answer, and asks the
 * tutor to explain why the answer they gave does not work.
 */
export function AnswerReview({ items }: AnswerReviewProps) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const [open, setOpen] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (items.length === 0) return null;

  const explain = async (item: PlacementReviewItem) => {
    if (notes[item.questionId] || loading) return;
    setOpen(item.questionId);
    setLoading(item.questionId);
    setError('');
    try {
      const result = await practiceApi.explain({
        kind: 'placement',
        sentence: item.question,
        options: item.options,
        correctAnswer: item.correctAnswer,
        givenAnswer: item.givenAnswer || '-',
      });
      const text = isRtl ? result.explanationAr : result.explanationEn;
      setNotes((current) => ({ ...current, [item.questionId]: text }));
      speak(result.explanationEn || result.explanationAr, isRtl ? 'ar-EG' : 'en-US');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="mt-5 space-y-2">
      <p className="text-sm font-bold text-slate-700">{t('placement.reviewTitle')}</p>
      {error ? <p className="text-xs font-semibold text-red-600">{error}</p> : null}
      {items.map((item) => (
        <div key={item.questionId} className="rounded-xl border border-slate-200 p-3">
          <p className="text-sm font-semibold text-slate-800" dir="ltr">
            {item.question}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 font-bold text-green-700">
              <CheckCircle2 size={13} /> {item.correctAnswer}
            </span>
            {item.givenAnswer ? (
              <span className="inline-flex items-center gap-1 font-bold text-red-600">
                <XCircle size={13} /> {item.givenAnswer}
              </span>
            ) : (
              <span className="font-bold text-slate-400">{t('placement.noAnswer')}</span>
            )}
            <button
              type="button"
              onClick={() => void explain(item)}
              className="font-bold text-brand-700"
            >
              {t('practice.why')}
            </button>
            <SpeakButton text={notes[item.questionId] ?? item.correctAnswer} size={13} />
          </div>
          {open === item.questionId ? (
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">
              {loading === item.questionId ? t('tutor.thinking') : notes[item.questionId]}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
