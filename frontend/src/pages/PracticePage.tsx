import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Mic, MicOff, RotateCcw, Volume2, X } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProgressBar } from '../components/ProgressBar';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { levelsApi, practiceApi } from '../lib/endpoints';
import { speak, startListening } from '../lib/speech';
import { withMicNotice } from '../lib/micNotice';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceChat } from '../components/VoiceChat';
import type { LessonSummary, PracticeKind, PracticeSet } from '../lib/types';
import { cn, shuffle } from '../lib/utils';

const KINDS: PracticeKind[] = ['sentence', 'gapfill', 'audio', 'visual'];

function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function PracticePage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { user, setUser } = useAuth();

  const lessonId = Number(params.get('lessonId') ?? 0);
  const kindParam = params.get('kind') as PracticeKind | null;
  const [kind, setKind] = useState<PracticeKind>(
    kindParam && KINDS.includes(kindParam) ? kindParam : 'sentence',
  );

  const [practiceSet, setPracticeSet] = useState<PracticeSet | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [checked, setChecked] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [finished, setFinished] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [savedScore, setSavedScore] = useState<{ score: number; total: number; xp: number } | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [rightAnswer, setRightAnswer] = useState('');
  const [explaining, setExplaining] = useState(false);
  const [pickerLessons, setPickerLessons] = useState<LessonSummary[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState('');

  const isRtl = i18n.language === 'ar';

  const load = useCallback(
    async (nextKind: PracticeKind) => {
      if (!lessonId) return;
      setLoading(true);
      setError('');
      setPracticeSet(null);
      setIndex(0);
      setScore(0);
      setChecked(false);
      setFinished(false);
      setPicked([]);
      setSelected(null);
      setTyped('');
      setSavedScore(null);
      try {
        setPracticeSet(await practiceApi.get(nextKind, lessonId));
      } catch (caught) {
        setError(apiErrorMessage(caught));
      } finally {
        setLoading(false);
      }
    },
    [lessonId],
  );

  useEffect(() => {
    void load(kind);
  }, [kind, load]);

  const levelCode = user?.currentLevel ?? 'A0';

  /**
   * Opening Practice from the nav has no lesson in the URL. Instead of a dead end,
   * the learner gets the lessons of their own level to pick from.
   */
  const loadPicker = useCallback(async () => {
    setPickerLoading(true);
    setPickerError('');
    try {
      const data = await levelsApi.lessons(levelCode);
      setPickerLessons(data.lessons ?? []);
    } catch (caught) {
      setPickerError(apiErrorMessage(caught));
    } finally {
      setPickerLoading(false);
    }
  }, [levelCode]);

  useEffect(() => {
    if (!lessonId) void loadPicker();
  }, [lessonId, loadPicker]);

  const exercises = practiceSet?.exercises ?? [];
  const exercise = exercises[index];

  const visualOptions = useMemo(() => {
    if (kind !== 'visual' || !exercise) return [];
    const others = exercises.filter((item) => item.id !== exercise.id && item.word);
    return shuffle([exercise.word ?? '', ...others.slice(0, 3).map((item) => item.word ?? '')]);
  }, [kind, exercise, exercises]);

  const check = () => {
    if (!exercise) return;
    let correct = false;
    let given = '';
    let right = '';
    if (kind === 'sentence') {
      const answer = picked.map((wordIndex) => exercise.words?.[wordIndex] ?? '').join(' ');
      correct = normalise(answer) === normalise(exercise.sentence ?? '');
      given = answer;
      right = exercise.sentence ?? '';
    } else if (kind === 'gapfill') {
      correct = selected !== null && selected === exercise.correctIndex;
      given = selected !== null ? exercise.options?.[selected] ?? '' : '';
      right = exercise.options?.[exercise.correctIndex ?? 0] ?? '';
    } else if (kind === 'audio') {
      correct = normalise(typed) === normalise(exercise.sentence ?? '');
      given = typed;
      right = exercise.sentence ?? '';
    } else {
      correct = selected !== null && visualOptions[selected] === exercise.word;
      given = selected !== null ? visualOptions[selected] ?? '' : '';
      right = exercise.word ?? '';
    }
    setWasCorrect(correct);
    setChecked(true);
    setExplanation('');
    setRightAnswer(right);
    if (correct) setScore((current) => current + 1);
    else void explain(given, right);
  };

  const explain = async (given: string, right: string) => {
    if (!exercise) return;
    setExplaining(true);
    try {
      const result = await practiceApi.explain({
        kind,
        sentence: exercise.sentence,
        options: exercise.options,
        correctAnswer: right,
        givenAnswer: given || '-',
        word: exercise.word,
        arabic: exercise.arabic,
      });
      const text = isRtl ? result.explanationAr : result.explanationEn;
      setExplanation(text);
      speak(result.explanationEn || result.explanationAr, isRtl ? 'ar-EG' : 'en-US');
    } catch {
      setExplanation('');
    } finally {
      setExplaining(false);
    }
  };

  const toggleMic = () => {
    if (micOn) {
      setMicOn(false);
      return;
    }
    withMicNotice(() => {
      const recognition = startListening(
        (transcript) => {
          setMicOn(false);
          setTyped(transcript);
        },
        () => setMicOn(false),
      );
      if (recognition) setMicOn(true);
    });
  };

  const next = async () => {
    const isLast = index + 1 >= exercises.length;
    if (!isLast) {
      setIndex((current) => current + 1);
      setChecked(false);
      setPicked([]);
      setSelected(null);
      setTyped('');
      return;
    }
    setFinished(true);
    const finalScore = score;
    try {
      const result = await practiceApi.submit(kind, { lessonId, score: finalScore, total: exercises.length });
      setUser(result.user);
      setSavedScore({ score: finalScore, total: exercises.length, xp: result.xpAwarded });
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const switchKind = (nextKind: PracticeKind) => {
    setKind(nextKind);
    const nextParams = new URLSearchParams(params);
    nextParams.set('kind', nextKind);
    setParams(nextParams, { replace: true });
  };

  if (!lessonId) {
    const open = pickerLessons.filter((lesson) => !lesson.locked);
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('practice.title')}</h1>
          <p className="text-sm text-slate-500">{t('practice.subtitle')}</p>
        </div>
        <Card>
          <p className="text-sm font-semibold text-slate-600">{t('practice.pickLesson')}</p>
          {pickerError ? (
            <div className="mt-3">
              <ErrorBanner message={pickerError} onRetry={() => void loadPicker()} />
            </div>
          ) : null}
          {pickerLoading ? (
            <div className="mt-3">
              <Skeleton lines={4} />
            </div>
          ) : null}
          {!pickerLoading && open.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">{t('practice.noLesson')}</p>
          ) : null}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {open.map((lesson) => (
              <Link
                key={lesson.id}
                to={`/practice?lessonId=${lesson.id}&kind=${kind}`}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
              >
                <span className="text-xs font-bold text-slate-400">{lesson.order}</span>
                <span className="mt-1 block">{isRtl ? lesson.titleAr : lesson.titleEn}</span>
              </Link>
            ))}
          </div>
          <div className="mt-4">
            <Link to="/levels">
              <Button variant="ghost">{t('nav.levels')}</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('practice.title')}</h1>
        <p className="text-sm text-slate-500">{t('practice.subtitle')}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {KINDS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => switchKind(option)}
            className={cn(
              'rounded-xl border px-3 py-2 text-sm font-semibold transition',
              kind === option ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 bg-white text-slate-600',
            )}
          >
            {t(`practice.kind${option.charAt(0).toUpperCase()}${option.slice(1)}`)}
          </button>
        ))}
      </div>

      {error ? <ErrorBanner message={error} onRetry={() => load(kind)} /> : null}

      {loading ? (
        <Card>
          <Skeleton lines={5} />
        </Card>
      ) : null}

      {!loading && practiceSet && exercise && !finished ? (
        <Card className="space-y-4">
          <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
            <span>
              {t('practice.questionOf', { current: index + 1, total: exercises.length })}
            </span>
            <span>
              {t('common.score')}: {score}
            </span>
          </div>
          <ProgressBar value={index + 1} max={exercises.length} />

          {kind === 'sentence' ? (
            <div>
              <p className="mb-2 text-sm font-bold text-slate-600">{t('practice.buildSentence')}</p>
              <div className="mb-3 flex min-h-[52px] flex-wrap gap-2 rounded-xl border border-dashed border-slate-300 p-2" dir="ltr">
                {picked.map((wordIndex, position) => (
                  <button
                    key={`${wordIndex}-${position}`}
                    type="button"
                    onClick={() => setPicked((current) => current.filter((_, itemIndex) => itemIndex !== position))}
                    className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white"
                  >
                    {exercise.words?.[wordIndex]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2" dir="ltr">
                {(exercise.words ?? []).map((word, wordIndex) => (
                  <button
                    key={`${word}-${wordIndex}`}
                    type="button"
                    disabled={picked.includes(wordIndex) || checked}
                    onClick={() => setPicked((current) => [...current, wordIndex])}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-40"
                  >
                    {word}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {kind === 'gapfill' ? (
            <div>
              <p className="mb-2 text-sm font-bold text-slate-600">{t('practice.chooseWord')}</p>
              <p className="mb-3 text-lg font-semibold text-slate-800" dir="ltr">
                {exercise.sentence}
              </p>
              <div className="flex flex-wrap gap-2">
                {(exercise.options ?? []).map((option, optionIndex) => (
                  <button
                    key={`${option}-${optionIndex}`}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(optionIndex)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-sm font-semibold',
                      selected === optionIndex ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-300 bg-white text-slate-700',
                      checked && optionIndex === exercise.correctIndex && 'border-green-500 bg-green-50 text-green-800',
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {kind === 'audio' ? (
            <div>
              <p className="mb-2 text-sm font-bold text-slate-600">{t('practice.listen')}</p>
              <Button variant="secondary" onClick={() => speak(exercise.sentence ?? '')}>
                <Volume2 size={16} /> {t('practice.playAudio')}
              </Button>
              <input
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                className="field mt-3"
                dir="ltr"
                disabled={checked}
              />
              <Button type="button" variant={micOn ? 'danger' : 'secondary'} className="mt-2" onClick={toggleMic}>
                {micOn ? <MicOff size={16} /> : <Mic size={16} />}
                {micOn ? t('common.listening') : t('voice.answerByVoice')}
              </Button>
            </div>
          ) : null}

          {kind === 'visual' ? (
            <div>
              <p className="mb-2 text-sm font-bold text-slate-600">{t('practice.matchWord')}</p>
              <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <span className="text-4xl">{exercise.emoji}</span>
                <span className="text-lg font-bold text-slate-800">{exercise.arabic}</span>
              </div>
              <div className="flex flex-wrap gap-2" dir="ltr">
                {visualOptions.map((option, optionIndex) => (
                  <button
                    key={`${option}-${optionIndex}`}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(optionIndex)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-sm font-semibold',
                      selected === optionIndex ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-300 bg-white text-slate-700',
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {checked ? (
            <div
              className={cn(
                'flex items-center gap-2 rounded-xl p-3 text-sm font-semibold',
                wasCorrect ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-800',
              )}
            >
              {wasCorrect ? <Check size={16} /> : <X size={16} />}
              {wasCorrect
                ? t('practice.correct')
                : t('practice.wrong', { answer: rightAnswer })}
            </div>
          ) : null}

          {checked && !wasCorrect ? (
            <div className="rounded-xl bg-slate-50 p-3 text-sm leading-7 text-slate-700">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">{t('practice.why')}</span>
                <SpeakButton text={explanation} />
              </div>
              {explaining ? (
                <p className="text-xs font-semibold text-slate-400">{t('tutor.thinking')}</p>
              ) : (
                <p className="whitespace-pre-line">{explanation}</p>
              )}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            {!checked ? (
              <Button onClick={check} disabled={kind === 'sentence' ? picked.length === 0 : kind === 'audio' ? typed.trim().length === 0 : selected === null}>
                {t('practice.check')}
              </Button>
            ) : (
              <Button onClick={next}>{index + 1 >= exercises.length ? t('common.finish') : t('practice.next')}</Button>
            )}
          </div>
        </Card>
      ) : null}

      {finished ? (
        <Card className="space-y-3 text-center">
          <p className="text-lg font-bold text-slate-800">{t('practice.done')}</p>
          <p className="text-3xl font-black text-brand-700">
            {t('practice.score', { score: savedScore?.score ?? score, total: exercises.length })}
          </p>
          {savedScore && savedScore.xp > 0 ? (
            <p className="text-sm font-bold text-amber-600">{t('lesson.xpEarned', { xp: savedScore.xp })}</p>
          ) : null}
          <Button variant="secondary" onClick={() => load(kind)}>
            <RotateCcw size={16} /> {t('practice.again')}
          </Button>
        </Card>
      ) : null}

      {!loading && practiceSet && practiceSet.source === 'fallback' ? (
        <p className="text-center text-xs text-slate-400">
          {isRtl ? 'التمارين متولدة محليًا من محتوى الدرس' : 'Exercises generated locally from the lesson content'}
        </p>
      ) : null}

      {lessonId ? (
        <VoiceChat
          title={t('voice.practiceTitle')}
          openingContext={'أنا بعمل تمارين ' + kind + ' على درس رقم ' + lessonId + '. كلمني إنجليزي بسيط وساعدني أجاوب، واسألني سؤال واحد كل مرة.'}
        />
      ) : null}
    </div>
  );
}
