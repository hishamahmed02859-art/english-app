import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ReactPlayer from 'react-player';
import { ArrowRight, CheckCircle2, ExternalLink, Gamepad2, Mic, MicOff, PlusCircle } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ShadowingCard } from '../components/ShadowingCard';
import { ErrorBanner } from '../components/ErrorBanner';
import { Input, Textarea } from '../components/Input';
import { Modal } from '../components/Modal';
import { Skeleton } from '../components/Skeleton';
import { ArabicToggle } from '../components/ArabicToggle';
import { MixedDirectionText } from '../components/MixedDirectionText';
import { useAuth } from '../contexts/AuthContext';
import { useArabicVisibility } from '../contexts/ArabicVisibilityContext';
import { apiErrorMessage } from '../lib/api';
import { lessonsApi, tasksApi, vocabularyApi } from '../lib/endpoints';
import { SpeakButton, SpeakableLines } from '../components/SpeakButton';
import { VoiceChat } from '../components/VoiceChat';
import { speak, startListening } from '../lib/speech';
import { withMicNotice } from '../lib/micNotice';
import type { LessonDetail } from '../lib/types';

export function LessonPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const lessonId = Number(id);
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { visible: arabicVisible } = useArabicVisibility();

  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [answer, setAnswer] = useState('');
  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [micError, setMicError] = useState('');

  const [word, setWord] = useState('');
  const [translation, setTranslation] = useState('');
  const [example, setExample] = useState('');
  const [wordMessage, setWordMessage] = useState('');

  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await lessonsApi.detail(lessonId);
      setDetail(data);
      setCompleted(data.lesson.status === 'completed');
      setActiveTaskId(data.tasks?.[0]?.id ?? data.task?.id ?? null);
      setAnswer(data.task?.progress?.userAnswer ?? '');
      if (data.task?.progress?.aiFeedback) setFeedback(data.task.progress.aiFeedback);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    if (Number.isFinite(lessonId)) void load();
  }, [lessonId, load]);

  const toggleMic = () => {
    if (micOn) {
      setMicOn(false);
      return;
    }
    withMicNotice(() => {
      setMicError('');
      const recognition = startListening(
        (transcript) => {
          setMicOn(false);
          setAnswer((current) => (current.trim() ? current + ' ' + transcript : transcript));
        },
        () => setMicOn(false),
      );
      if (recognition) setMicOn(true);
    });
  };

  const submitTask = async () => {
    const available = detail?.tasks?.length ? detail.tasks : detail?.task ? [detail.task] : [];
    const chosen = available.find((entry) => entry.id === activeTaskId) ?? available[0] ?? null;
    if (!chosen || answer.trim().length === 0) return;
    setGrading(true);
    setError('');
    try {
      const result = await tasksApi.submit(chosen.id, answer.trim());
      setFeedback(result.feedback);
      setFeedbackOpen(true);
      setUser(result.user);
      speak(result.feedback, 'en-US');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setGrading(false);
    }
  };

  const addWord = async () => {
    if (word.trim().length === 0 || translation.trim().length === 0) return;
    setWordMessage('');
    try {
      await vocabularyApi.add({
        word: word.trim(),
        translationAr: translation.trim(),
        exampleSentence: example.trim() || undefined,
      });
      setWord('');
      setTranslation('');
      setExample('');
      setWordMessage(t('lesson.added'));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const markComplete = async () => {
    setCompleting(true);
    setError('');
    try {
      const result = await lessonsApi.complete(lessonId);
      setUser(result.user);
      setCompleted(true);
      if (result.nextLessonId) {
        navigate(`/lessons/${result.nextLessonId}`);
      }
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <Skeleton lines={6} />
      </Card>
    );
  }

  if (!detail) {
    return <ErrorBanner message={error || t('common.error')} onRetry={load} />;
  }

  const { lesson, video } = detail;
  const lessonTasks = detail.tasks?.length ? detail.tasks : detail.task ? [detail.task] : [];
  const task = lessonTasks.find((entry) => entry.id === activeTaskId) ?? lessonTasks[0] ?? null;
  const selectTask = (taskId: number) => {
    const chosen = lessonTasks.find((entry) => entry.id === taskId);
    setActiveTaskId(taskId);
    setAnswer(chosen?.progress?.userAnswer ?? '');
    setFeedback(chosen?.progress?.aiFeedback ?? null);
    setFeedbackOpen(false);
  };
  // Shadowing at the end of every lesson repeats the lesson's own first English
  // sentence, so the learner never practises text that is not in the lesson.
  const shadowSentence = (lesson.contentEn.split(/(?<=[.!?])\s+/)[0] ?? '').trim();
  const isRtl = i18n.language === 'ar';
  const hasExtra = Boolean(lesson.contentExtraEn?.trim() || lesson.contentExtraAr?.trim());
  const title = lesson.titleEn;
  const titleAr = lesson.titleAr;

  return (
    <div className="space-y-4">
      <Link to={`/levels/${lesson.levelCode}`} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500">
        <ArrowRight size={16} className={isRtl ? '' : 'rotate-180'} /> {t('lesson.backToLevel')}
      </Link>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
            {lesson.levelCode} · {t('common.question')} {lesson.order}
          </p>
          <h1 className="text-2xl font-bold text-slate-900" dir="ltr">{title}</h1>
          {arabicVisible && titleAr ? (
            <p className="text-base font-semibold text-slate-600" dir="rtl">
              {titleAr}
            </p>
          ) : null}
        </div>
        {completed ? (
          <span className="flex items-center gap-1 rounded-lg bg-green-50 px-2 py-1 text-xs font-bold text-green-700">
            <CheckCircle2 size={14} /> {t('lesson.completed')}
          </span>
        ) : null}
      </div>

      <Card className="p-0">
        <div className="aspect-video w-full overflow-hidden rounded-t-2xl bg-black">
          <ReactPlayer
            url={`https://www.youtube.com/watch?v=${video.videoId}`}
            width="100%"
            height="100%"
            controls
            config={{
              youtube: {
                playerVars: {
                  start: video.startSec,
                  ...(video.endSec > 0 ? { end: video.endSec } : {}),
                },
              },
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <p className="text-xs text-slate-500">
            {video.endSec > video.startSec
              ? t('lesson.videoRange', { start: video.startLabel, end: video.endLabel })
              : null}{' '}
            {t('lesson.videoNote')}
          </p>
          <div className="flex items-center gap-3">
            {shadowSentence ? (
              <button
                type="button"
                onClick={() => document.getElementById('shadowing')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                className="inline-flex items-center gap-1 text-sm font-bold text-brand-700"
              >
                <Mic size={15} /> {t('shadow.title')}
              </button>
            ) : null}
            <a
              href={video.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm font-bold text-brand-700"
            >
              <ExternalLink size={15} /> {t('lesson.openYoutube')}
            </a>
          </div>
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">{t('lesson.content')}</h2>
          <div className="flex items-center gap-1">
            <ArabicToggle />
            <SpeakButton text={lesson.contentEn} blockKey="lesson-main" />
          </div>
        </div>
        <SpeakableLines
          text={lesson.contentEn}
          className="text-[15px] leading-8 text-slate-700"
          dir="ltr"
          blockId="lesson-main"
        />
        {arabicVisible && lesson.contentAr ? (
          <MixedDirectionText
            text={lesson.contentAr}
            className="mt-4 whitespace-pre-line border-t border-slate-200 pt-3 text-[15px] leading-8 text-slate-600"
          />
        ) : null}
        {hasExtra ? (
          <details className="mt-4 rounded-xl bg-slate-50 px-3 py-2">
            <summary className="cursor-pointer text-sm font-bold text-brand-700">
              {t('lesson.more')}
            </summary>
            <div className="mt-2 space-y-3">
              {lesson.contentExtraEn ? (
                <SpeakableLines
                  text={lesson.contentExtraEn}
                  className="text-sm leading-7 text-slate-700"
                  dir="ltr"
                  blockId="lesson-extra"
                />
              ) : null}
              {arabicVisible && lesson.contentExtraAr ? (
                <div
                  className="whitespace-pre-line text-sm leading-7 text-slate-600"
                  dir="rtl"
                >
                  {lesson.contentExtraAr}
                </div>
              ) : null}
            </div>
          </details>
        ) : null}
      </Card>

      {lessonTasks.length > 1 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{t('lesson.otherTasks')}</span>
          {lessonTasks.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => selectTask(entry.id)}
              className={
                entry.id === task?.id
                  ? 'rounded-lg bg-brand-600 px-3 py-1 text-xs font-bold text-white'
                  : 'rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700'
              }
            >
              {t(`lesson.taskTypes.${entry.type}`)}
              {entry.progress?.status === 'completed' ? ' ✓' : ''}
            </button>
          ))}
        </div>
      ) : null}

      {task ? (
        <Card>
          <h2 className="text-lg font-bold">{t('lesson.task')}</h2>
          <div className="mt-1 flex items-start gap-1.5">
            <p className="flex-1 text-sm font-semibold text-slate-700" dir="ltr">
              {task.promptEn}
            </p>
            <SpeakButton text={task.promptEn} blockKey="lesson-task" />
          </div>
          {arabicVisible && task.promptAr ? (
            <MixedDirectionText text={task.promptAr} className="mt-1 text-sm text-slate-600" />
          ) : null}
          <div className="mt-3">
            <Textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder={t('lesson.writeAnswer')}
              dir="auto"
            />
          </div>
          {micError ? <p className="mt-2 text-xs font-semibold text-red-600">{micError}</p> : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button loading={grading} onClick={submitTask}>
              {t('lesson.submitAnswer')}
            </Button>
            <Button type="button" variant={micOn ? 'danger' : 'secondary'} onClick={toggleMic}>
              {micOn ? <MicOff size={16} /> : <Mic size={16} />}
              {micOn ? t('common.listening') : t('voice.answerByVoice')}
            </Button>
          </div>
          {feedback && !feedbackOpen ? (
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="mt-3 block text-sm font-bold text-brand-700"
            >
              {t('lesson.feedback')}
            </button>
          ) : null}
        </Card>
      ) : null}

      {shadowSentence ? (
        <div id="shadowing">
          <ShadowingCard sentence={shadowSentence} />
        </div>
      ) : null}

      <Card>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <PlusCircle size={18} /> {t('lesson.addWord')}
        </h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Input label={t('lesson.word')} value={word} onChange={(event) => setWord(event.target.value)} dir="ltr" />
          <Input
            label={t('lesson.translation')}
            value={translation}
            onChange={(event) => setTranslation(event.target.value)}
          />
          <Input
            label={t('lesson.example')}
            value={example}
            onChange={(event) => setExample(event.target.value)}
            dir="ltr"
          />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Button variant="secondary" onClick={addWord}>
            {t('lesson.add')}
          </Button>
          {wordMessage ? <span className="text-sm font-bold text-green-600">{wordMessage}</span> : null}
        </div>
      </Card>

      <VoiceChat
        title={t('voice.lessonTitle')}
        openingContext={'أنا في درس "' + lesson.titleEn + '" في المستوى ' + lesson.levelCode + '. عايز نتكلم إنجليزي عن الدرس ده خطوة خطوة، وكل مرة اسألني سؤال واحد بس.'}
      />

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Gamepad2 size={18} /> {t('lesson.practice')}
          </h2>
          <p className="text-sm text-slate-500">{t('lesson.practiceHint')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['sentence', 'gapfill', 'audio', 'visual'] as const).map((kind) => (
            <Link key={kind} to={`/practice?lessonId=${lesson.id}&kind=${kind}`}>
              <Button size="sm" variant="secondary">
                {t(`practice.kind${kind.charAt(0).toUpperCase()}${kind.slice(1)}`)}
              </Button>
            </Link>
          ))}
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <Button size="lg" variant={completed ? 'secondary' : 'primary'} loading={completing} onClick={markComplete}>
          {completed ? t('lesson.completed') : t('lesson.markComplete')}
        </Button>
      </div>

      <Modal open={feedbackOpen} title={t('lesson.feedback')} onClose={() => setFeedbackOpen(false)}>
        {arabicVisible ? (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{t('voice.feedback')}</span>
              <SpeakButton text={feedback ?? ''} />
            </div>
            <p className="whitespace-pre-line text-[15px] leading-8 text-slate-700" dir="rtl">
              {feedback}
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
            <p className="text-sm font-semibold text-slate-600">{t('arabic.hidden')}</p>
            <ArabicToggle />
          </div>
        )}
      </Modal>
    </div>
  );
}
