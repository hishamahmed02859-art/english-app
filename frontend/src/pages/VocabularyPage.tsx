import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpenCheck, Plus, Volume2 } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { Input } from '../components/Input';
import { Skeleton } from '../components/Skeleton';
import { apiErrorMessage } from '../lib/api';
import { vocabularyApi } from '../lib/endpoints';
import { speak } from '../lib/speech';
import type { VocabularyWord } from '../lib/types';

const QUALITY_OPTIONS: Array<{ quality: number; labelKey: string }> = [
  { quality: 1, labelKey: 'vocab.again' },
  { quality: 3, labelKey: 'vocab.hard' },
  { quality: 4, labelKey: 'vocab.good' },
  { quality: 5, labelKey: 'vocab.easy' },
];

export function VocabularyPage() {
  const { t } = useTranslation();
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [due, setDue] = useState<VocabularyWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [word, setWord] = useState('');
  const [translation, setTranslation] = useState('');
  const [example, setExample] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [all, reviewList] = await Promise.all([vocabularyApi.all(), vocabularyApi.reviewList()]);
      setWords(all);
      setDue(reviewList);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addWord = async () => {
    if (word.trim().length === 0 || translation.trim().length === 0) return;
    try {
      await vocabularyApi.add({
        word: word.trim(),
        translationAr: translation.trim(),
        exampleSentence: example.trim() || undefined,
      });
      setWord('');
      setTranslation('');
      setExample('');
      await load();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const review = async (quality: number) => {
    const current = due[reviewIndex];
    if (!current) return;
    try {
      await vocabularyApi.review(current.id, quality);
      setReviewedCount((count) => count + 1);
      if (reviewIndex + 1 >= due.length) {
        setReviewing(false);
        setReviewIndex(0);
        await load();
      } else {
        setReviewIndex((value) => value + 1);
      }
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const currentCard = due[reviewIndex];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('vocab.title')}</h1>
          <p className="text-sm text-slate-500">{t('vocab.subtitle')}</p>
        </div>
        <span className="rounded-lg bg-slate-100 px-3 py-1 text-sm font-bold text-slate-600">
          {words.length} {t('vocab.totalWords')}
        </span>
      </div>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      <Card>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Plus size={18} /> {t('vocab.addWord')}
        </h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Input label={t('vocab.word')} value={word} onChange={(event) => setWord(event.target.value)} dir="ltr" />
          <Input label={t('vocab.translation')} value={translation} onChange={(event) => setTranslation(event.target.value)} />
          <Input label={t('vocab.example')} value={example} onChange={(event) => setExample(event.target.value)} dir="ltr" />
        </div>
        <Button className="mt-3" variant="secondary" onClick={addWord}>
          {t('common.save')}
        </Button>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BookOpenCheck size={18} /> {t('vocab.due')} ({due.length})
          </h2>
          {!reviewing && due.length > 0 ? <Button onClick={() => { setReviewing(true); setReviewIndex(0); setReviewedCount(0); }}>{t('vocab.reviewNow')}</Button> : null}
        </div>

        {reviewing && currentCard ? (
          <div className="mt-4 rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-3xl font-black text-slate-900" dir="ltr">
              {currentCard.word}
            </p>
            <button
              type="button"
              onClick={() => speak(currentCard.word)}
              className="mx-auto mt-1 flex items-center gap-1 text-xs font-bold text-brand-700"
            >
              <Volume2 size={13} /> {t('common.speak')}
            </button>
            <p className="mt-3 text-lg font-semibold text-slate-700">{currentCard.translationAr}</p>
            {currentCard.exampleSentence ? (
              <p className="mt-1 text-sm text-slate-500" dir="ltr">
                {currentCard.exampleSentence}
              </p>
            ) : null}
            <p className="mt-4 text-xs font-semibold text-slate-400">{t('vocab.quality')}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {QUALITY_OPTIONS.map((option) => (
                <Button key={option.quality} variant="secondary" onClick={() => review(option.quality)}>
                  {t(option.labelKey)}
                </Button>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-400">
              {t('vocab.cardOf', { current: reviewIndex + 1, total: due.length })}
            </p>
          </div>
        ) : null}

        {!reviewing && due.length === 0 ? <p className="mt-3 text-sm text-slate-500">{t('vocab.none')}</p> : null}
        {!reviewing && reviewedCount > 0 ? (
          <p className="mt-3 text-sm font-bold text-green-600">{t('vocab.reviewed')}: {reviewedCount}</p>
        ) : null}
      </Card>

      {loading ? (
        <Card>
          <Skeleton lines={4} />
        </Card>
      ) : words.length === 0 ? (
        <EmptyState title={t('vocab.empty')} />
      ) : (
        <div className="space-y-2">
          {words.map((entry) => (
            <Card key={entry.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-bold text-slate-800" dir="ltr">
                  {entry.word}
                </p>
                <p className="text-sm text-slate-600">{entry.translationAr}</p>
                {entry.exampleSentence ? (
                  <p className="text-xs text-slate-400" dir="ltr">
                    {entry.exampleSentence}
                  </p>
                ) : null}
              </div>
              <div className="text-end text-xs text-slate-500">
                <p className="font-semibold">{t('vocab.nextReview')}</p>
                <p dir="ltr">{entry.nextReviewDate}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
