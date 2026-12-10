import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Mic, MicOff, PlayCircle, SkipForward, XCircle } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProgressBar } from '../components/ProgressBar';
import { Skeleton } from '../components/Skeleton';
import { apiErrorMessage } from '../lib/api';
import { examsApi } from '../lib/endpoints';
import { speak, startListening, stopSpeaking } from '../lib/speech';
import type { ExamClientItem, ExamResponse } from '../lib/types';

type Kind = 'placement' | 'level' | 'final';
type Phase = 'intro' | 'test' | 'result';

interface Answer {
  answer: number | string | null;
  skipped: boolean;
}

/** One exam engine for the placement test, a level exam and the final exam. */
export function ExamPage({ kind }: { kind: Kind }) {
  const { t, i18n } = useTranslation();
  const { code } = useParams();
  const isRtl = i18n.language === 'ar';

  const [phase, setPhase] = useState<Phase>('intro');
  const [items, setItems] = useState<ExamClientItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<ExamResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const current = items[index];

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data =
        kind === 'placement'
          ? await examsApi.placementItems()
          : kind === 'final'
            ? await examsApi.finalItems()
            : await examsApi.levelItems(code ?? '');
      setItems(data.items);
      setAnswers({});
      setIndex(0);
      setDraft('');
      setResult(null);
      setPhase('test');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [kind, code]);

  useEffect(() => {
    setPhase('intro');
  }, [kind, code]);

  useEffect(() => () => stopSpeaking(), []);

  const answered = useMemo(() => items.filter((item) => answers[item.id]).length, [items, answers]);

  const save = (value: Answer) => {
    if (!current) return;
    setAnswers((all) => ({ ...all, [current.id]: value }));
  };

  const goNext = () => {
    stopSpeaking();
    if (index + 1 < items.length) {
      setIndex(index + 1);
      setDraft('');
      return;
    }
    void submit();
  };

  const submit = async () => {
    setLoading(true);
    setError('');
    try {
      const payload = items.map((item) => ({
        itemId: item.id,
        answer: answers[item.id]?.answer ?? null,
        skipped: answers[item.id]?.skipped ?? true,
      }));
      const data = await examsApi.submit({
        kind,
        level: kind === 'level' ? (code as 'A1') : undefined,
        retake: attempt > 0,
        answers: payload,
      });
      setResult(data);
      setPhase('result');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    stopSpeaking();
    const recognition = startListening(
      (text) => setDraft(text),
      () => setListening(false),
    );
    if (recognition) {
      recognitionRef.current = recognition;
      setListening(true);
    }
  };

  const title =
    kind === 'placement'
      ? t('exam.placementTitle')
      : kind === 'final'
        ? t('exam.finalTitle')
        : t('exam.levelTitle', { level: code ?? '' });

  if (phase === 'intro') {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <Card className="space-y-3">
          <p className="text-sm text-slate-600">{t('exam.intro')}</p>
          <ul className="list-disc space-y-1 ps-5 text-sm text-slate-600">
            <li>{t('exam.introKinds')}</li>
            <li>{t('exam.introSkip')}</li>
            <li>{t('exam.introWhy')}</li>
          </ul>
          {error ? <ErrorBanner message={error} onRetry={load} /> : null}
          <Button onClick={load} disabled={loading}>
            {loading ? t('common.loading') : t('exam.start')}
          </Button>
        </Card>
      </div>
    );
  }

  if (phase === 'result' && result) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <Card className="space-y-2">
          <p className="text-sm text-slate-500">{t('exam.scoreLabel')}</p>
          <p className="text-4xl font-bold text-brand-700">
            {result.correctCount} / {result.total}
            <span className="ms-2 text-base font-semibold text-slate-500">({result.scorePercent}%)</span>
          </p>
          {result.source === 'fallback' ? <p className="text-xs text-amber-700">{t('exam.fallbackNote')}</p> : null}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              onClick={() => {
                setAttempt((value) => value + 1);
                void load();
              }}
            >
              {t('exam.retake')}
            </Button>
            <Link to="/dashboard">
              <Button variant="secondary">{t('exam.backToDashboard')}</Button>
            </Link>
          </div>
        </Card>

        <div className="space-y-2">
          {result.items.map((item, position) => (
            <Card key={item.itemId} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-400">
                  {position + 1} · {item.kind === 'mcq' ? t('exam.kindMcq') : item.kind === 'spoken' ? t('exam.kindSpoken') : t('exam.kindListen')}
                </span>
                {item.correct ? (
                  <CheckCircle2 size={18} className="text-green-600" />
                ) : (
                  <XCircle size={18} className="text-red-500" />
                )}
              </div>
              {item.givenAnswer ? (
                <p className="text-sm text-slate-700" dir="auto">
                  {t('exam.yourAnswer')}: {item.givenAnswer}
                </p>
              ) : (
                <p className="text-sm text-slate-400">{t('exam.skippedAnswer')}</p>
              )}
              {item.modelAnswer ? (
                <p className="text-sm text-slate-700" dir="auto">
                  {t('exam.modelAnswer')}: {item.modelAnswer}
                </p>
              ) : null}
              <p className="text-sm text-slate-600" dir="auto">
                {item.why}
              </p>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (loading && !current) {
    return (
      <Card>
        <Skeleton lines={6} />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <span className="text-sm font-semibold text-slate-500">
          {t('exam.progress', { current: index + 1, total: items.length, answered })}
        </span>
      </div>
      <ProgressBar value={index + 1} max={items.length || 1} />

      {error ? <ErrorBanner message={error} onRetry={submit} /> : null}

      {current ? (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
              {current.level}
            </span>
            <span className="text-xs font-semibold text-slate-400">
              {current.kind === 'mcq'
                ? t('exam.kindMcq')
                : current.kind === 'spoken'
                  ? t('exam.kindSpoken')
                  : t('exam.kindListen')}
            </span>
          </div>

          {current.kind === 'mcq' ? (
            <div className="space-y-3">
              <p className="text-base font-semibold text-slate-800" dir="auto">
                {current.prompt}
              </p>
              <div className="grid gap-2">
                {current.options.map((option, optionIndex) => {
                  const chosen = answers[current.id]?.answer === optionIndex;
                  return (
                    <button
                      key={option}
                      type="button"
                      dir="auto"
                      onClick={() => save({ answer: optionIndex, skipped: false })}
                      className={`rounded-xl border px-3 py-2 text-start text-sm transition ${
                        chosen
                          ? 'border-brand-500 bg-brand-50 font-semibold text-brand-800'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {current.kind === 'spoken' ? (
            <div className="space-y-3">
              <p className="text-base font-semibold text-slate-800" dir="auto">
                {current.prompt}
              </p>
              <p className="text-xs text-slate-500">{current.hintAr}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant={listening ? 'secondary' : 'primary'} onClick={toggleMic}>
                  {listening ? <MicOff size={16} /> : <Mic size={16} />}
                  {listening ? t('exam.stopRecording') : t('exam.record')}
                </Button>
                <Button variant="ghost" onClick={() => speak(current.prompt)}>
                  <PlayCircle size={16} /> {t('exam.hearQuestion')}
                </Button>
              </div>
              <textarea
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  save({ answer: event.target.value, skipped: false });
                }}
                rows={3}
                dir="auto"
                placeholder={t('exam.spokenPlaceholder')}
                className="w-full break-words rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-brand-500"
              />
            </div>
          ) : null}

          {current.kind === 'listen_write' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">{current.hintAr}</p>
              <Button variant="secondary" onClick={() => speak(current.audioText)}>
                <PlayCircle size={16} /> {t('exam.playSentence')}
              </Button>
              <textarea
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  save({ answer: event.target.value, skipped: false });
                }}
                rows={3}
                dir="auto"
                placeholder={t('exam.listenPlaceholder')}
                className="w-full break-words rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-brand-500"
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <Button
              variant="ghost"
              onClick={() => {
                save({ answer: null, skipped: true });
                goNext();
              }}
            >
              <SkipForward size={16} /> {t('exam.skip')}
            </Button>
            <Button onClick={goNext} disabled={loading}>
              {index + 1 === items.length ? t('exam.finish') : t('exam.next')}
            </Button>
          </div>
          {isRtl ? null : null}
        </Card>
      ) : null}
    </div>
  );
}
