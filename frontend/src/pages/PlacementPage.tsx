import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CheckCircle2, Headphones, Mic, MousePointerClick } from 'lucide-react';
import { Button } from '../components/Button';
import { AnswerReview } from '../components/AnswerReview';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProgressBar } from '../components/ProgressBar';
import { Skeleton } from '../components/Skeleton';
import { VoiceButtons, VoiceStatus } from '../components/VoiceControls';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { placementApi } from '../lib/endpoints';
import { speak, stopSpeaking } from '../lib/speech';
import { useLiveVoice } from '../lib/useLiveVoice';
import { useMicAvailability } from '../lib/useMicAvailability';
import type { PlacementKind, PlacementQuestion, PlacementResult } from '../lib/types';

type Phase = 'intro' | 'test' | 'result';
type AnswerMap = Record<string, number | string>;

const KIND_ICON: Record<PlacementKind, typeof Mic> = {
  choice: MousePointerClick,
  listening: Headphones,
  speaking: Mic,
};

export function PlacementPage() {
  const { t } = useTranslation();
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>('intro');
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const question = questions[index];
  const spoken = question?.kind === 'speaking';
  const mic = useMicAvailability();
  const voice = useLiveVoice((text) => {
    if (!question) return;
    setAnswers((current) => ({ ...current, [question.id]: text }));
    voice.stop();
  });

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await placementApi.questions();
      setQuestions(data.questions);
      setAnswers({});
      setIndex(0);
      setPhase('test');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  // Moving on ends the microphone and any voice, so nothing carries to the next item.
  useEffect(() => {
    voice.stop();
    stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const answered = useMemo(() => {
    if (!question) return false;
    const given = answers[question.id];
    if (question.kind === 'choice') return typeof given === 'number';
    return typeof given === 'string' && given.trim().length > 0;
  }, [answers, question]);

  const submit = async () => {
    if (questions.some((item) => {
      const given = answers[item.id];
      return item.kind === 'choice' ? typeof given !== 'number' : !(typeof given === 'string' && given.trim());
    })) {
      setError(t('placement.unanswered'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload = questions.map((item) => ({ questionId: item.id, answer: answers[item.id] }));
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
    if (skill === 'listening') return t('placement.skillListening');
    if (skill === 'speaking') return t('placement.skillSpeaking');
    return t('placement.skillReading');
  };

  const kindLabel = (kind: PlacementKind) =>
    kind === 'listening' ? t('placement.kindListening') : kind === 'speaking' ? t('placement.kindSpeaking') : t('placement.kindChoice');

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Card>
          <h1 className="text-2xl font-bold">{t('placement.title')}</h1>
          <p className="mt-2 text-slate-600">{t('placement.intro')}</p>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <MousePointerClick size={16} className="text-brand-700" /> {t('placement.introChoice')}
            </li>
            <li className="flex items-center gap-2">
              <Mic size={16} className="text-brand-700" /> {t('placement.introSpeaking')}
            </li>
            <li className="flex items-center gap-2">
              <Headphones size={16} className="text-brand-700" /> {t('placement.introListening')}
            </li>
          </ul>
          {error ? <div className="mt-4"><ErrorBanner message={error} onRetry={() => loadQuestions()} /></div> : null}
          <Button className="mt-5" size="lg" loading={loading} onClick={() => loadQuestions()}>
            {t('placement.start')}
          </Button>
        </Card>
      </div>
    );
  }

  if (phase === 'result' && result) {
    const perKind = result.perKind ?? {};
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Card>
          <h1 className="text-2xl font-black text-slate-900">{t('placement.yourLevel', { level: result.level })}</h1>
          <p className="mt-1 text-5xl font-black text-brand-700" dir="ltr">{result.level}</p>
          <p className="mt-2 text-sm text-slate-500">
            {t('placement.scoreOf', { score: result.correctCount, total: result.total })}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {(['choice', 'speaking', 'listening'] as PlacementKind[]).map((kind) => {
              const stats = perKind[kind];
              return (
                <div key={kind} className="rounded-xl bg-slate-50 p-2">
                  <p className="text-[11px] font-bold text-slate-500">{kindLabel(kind)}</p>
                  <p className="text-sm font-black text-slate-800" dir="ltr">
                    {stats ? `${stats.correct}/${stats.total}` : '-'}
                  </p>
                </div>
              );
            })}
          </div>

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
            <Button size="lg" variant="ghost" loading={loading} onClick={() => loadQuestions()}>
              {t('placement.retake')}
            </Button>
          </div>
        </Card>

        {result.review ? (
          <Card>
            <AnswerReview items={result.review.filter((item) => !item.correct)} />
          </Card>
        ) : null}
      </div>
    );
  }

  if (!question) {
    return (
      <Card>
        <Skeleton lines={4} />
      </Card>
    );
  }

  const KindIcon = KIND_ICON[question.kind];
  const given = answers[question.id];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
        <span>{t('placement.questionOf', { current: index + 1, total: questions.length })}</span>
        <span className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-xs">
          <KindIcon size={12} /> {kindLabel(question.kind)}
          <span className="text-slate-400">· {question.level}</span>
        </span>
      </div>
      <ProgressBar value={index + 1} max={questions.length} />

      <Card>
        <p className="text-lg font-bold leading-relaxed" dir="auto" style={{ textAlign: 'start' }}>
          {question.question}
        </p>

        {question.kind === 'choice' ? (
          <div className="mt-4 space-y-2">
            {question.options.map((option, optionIndex) => {
              const selected = given === optionIndex;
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
        ) : null}

        {question.kind === 'listening' ? (
          <div className="mt-4 space-y-3">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => speak(question.speakText ?? '', 'en-US')}
            >
              <Headphones size={16} /> {t('placement.playAudio')}
            </Button>
            <input
              value={typeof given === 'string' ? given : ''}
              onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
              placeholder={t('placement.typeWhatYouHeard')}
              className="field w-full"
              dir="ltr"
              autoComplete="off"
            />
          </div>
        ) : null}

        {question.kind === 'speaking' ? (
          <div className="mt-4 space-y-3">
            {mic === 'ready' || mic === 'checking' ? (
              <>
                <p className="text-sm text-slate-500">{t('placement.speakingHint')}</p>
                <div className="flex items-center gap-2">
                  <VoiceButtons voice={voice} />
                  <span className="text-xs font-semibold text-slate-500">
                    {voice.listening ? t('voice.listeningNow') : t('placement.speakingPressMic')}
                  </span>
                </div>
              </>
            ) : null}
            <VoiceStatus voice={voice} />
            <textarea
              value={typeof given === 'string' ? given : ''}
              onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
              placeholder={t('placement.speakingFallback')}
              className="field min-h-[88px] w-full"
              dir="ltr"
            />
          </div>
        ) : null}

        {error ? <div className="mt-4"><ErrorBanner message={error} /></div> : null}

        <div className="mt-5 flex items-center justify-between">
          <Button variant="ghost" disabled={index === 0} onClick={() => setIndex((value) => Math.max(0, value - 1))}>
            <ArrowRight size={16} /> {t('common.previous')}
          </Button>
          {index + 1 < questions.length ? (
            <Button disabled={!answered} onClick={() => setIndex((value) => Math.min(questions.length - 1, value + 1))}>
              {t('common.next')} <ArrowLeft size={16} />
            </Button>
          ) : (
            <Button loading={loading} disabled={!answered} onClick={submit}>
              {t('placement.submit')}
            </Button>
          )}
        </div>
        {!answered ? <p className="mt-2 text-end text-xs font-semibold text-slate-400">{t('placement.answerFirst')}</p> : null}
      </Card>
    </div>
  );
}
