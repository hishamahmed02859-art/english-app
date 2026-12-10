import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/Button';
import { AnswerReview } from '../components/AnswerReview';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProgressBar } from '../components/ProgressBar';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { placementApi } from '../lib/endpoints';
import type { PlacementQuestion, PlacementResult } from '../lib/types';

type Phase = 'intro' | 'test' | 'result';

export function PlacementPage() {
  const { t } = useTranslation();
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>('intro');
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const [source, setSource] = useState<'ai' | 'fallback'>('fallback');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadQuestions = useCallback(async (retake = false) => {
    setLoading(true);
    setError('');
    try {
      const data = await placementApi.questions(retake);
      setQuestions(data.questions);
      setSource(data.source);
      setAnswers({});
      setIndex(0);
      setPhase('test');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  const submit = async () => {
    if (Object.keys(answers).length < questions.length) {
      setError(t('placement.unanswered'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload = questions.map((question) => ({
        questionId: question.id,
        answer: answers[question.id],
      }));
      const data = await placementApi.submit(payload);
      setResult(data);
      setPhase('result');
      await refresh();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  const skillLabel = (skill: string) => {
    if (skill === 'grammar') return t('placement.skillGrammar');
    if (skill === 'vocabulary') return t('placement.skillVocabulary');
    return t('placement.skillReading');
  };

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Card>
          <h1 className="text-2xl font-bold">{t('placement.title')}</h1>
          <p className="mt-2 text-slate-600">{t('placement.intro')}</p>
          {error ? <div className="mt-4"><ErrorBanner message={error} onRetry={() => loadQuestions()} /></div> : null}
          <Button className="mt-5" size="lg" loading={loading} onClick={() => loadQuestions()}>
            {t('placement.start')}
          </Button>
        </Card>
      </div>
    );
  }

  if (phase === 'result' && result) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Card>
          <h1 className="text-2xl font-black text-slate-900">{t('placement.yourLevel', { level: result.level })}</h1>
          <p className="mt-1 text-5xl font-black text-brand-700" dir="ltr">{result.level}</p>
          <p className="mt-2 text-sm text-slate-500">
            {t('common.score')}: {result.correctCount}/{result.total} ·{' '}
            {result.source === 'ai' ? t('placement.sourceAi') : t('placement.sourceFallback')}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-green-50 p-3">
              <p className="mb-1 flex items-center gap-1 text-sm font-bold text-green-700">
                <CheckCircle2 size={16} /> {t('placement.strengths')}
              </p>
              <p className="text-sm text-green-800">
                {result.strengths.length > 0 ? result.strengths.map(skillLabel).join(' · ') : t('placement.none')}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="mb-1 text-sm font-bold text-amber-700">{t('placement.weaknesses')}</p>
              <p className="text-sm text-amber-800">
                {result.weaknesses.length > 0 ? result.weaknesses.map(skillLabel).join(' · ') : t('placement.none')}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button size="lg" onClick={() => navigate('/dashboard')}>
              {t('placement.continue')}
            </Button>
            <Button size="lg" variant="ghost" loading={loading} onClick={() => loadQuestions(true)}>
              {t('placement.retake')}
            </Button>
          </div>
        </Card>

        {result.review ? <Card>
          <AnswerReview items={result.review.filter((item) => !item.correct)} />
        </Card> : null}
      </div>
    );
  }

  const question = questions[index];
  if (!question) {
    return (
      <Card>
        <Skeleton lines={4} />
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
        <span>{t('placement.questionOf', { current: index + 1, total: questions.length })}</span>
        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs">{question.level}</span>
      </div>
      <ProgressBar value={index + 1} max={questions.length} />

      <Card>
        <p className="text-lg font-bold leading-relaxed" dir="ltr" style={{ textAlign: 'start' }}>
          {question.question}
        </p>
        <div className="mt-4 space-y-2">
          {question.options.map((option, optionIndex) => {
            const selected = answers[question.id] === optionIndex;
            return (
              <button
                key={option}
                type="button"
                dir="ltr"
                onClick={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                className={`w-full rounded-xl border px-4 py-3 text-start text-sm font-semibold transition ${
                  selected
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-brand-200'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {error ? <div className="mt-4"><ErrorBanner message={error} /></div> : null}

        <div className="mt-5 flex items-center justify-between">
          <Button variant="ghost" disabled={index === 0} onClick={() => setIndex((value) => Math.max(0, value - 1))}>
            <ArrowRight size={16} /> {t('common.previous')}
          </Button>
          {index + 1 < questions.length ? (
            <Button onClick={() => setIndex((value) => Math.min(questions.length - 1, value + 1))}>
              {t('common.next')} <ArrowLeft size={16} />
            </Button>
          ) : (
            <Button loading={loading} onClick={submit}>
              {t('placement.submit')}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
