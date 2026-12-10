import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, CheckCircle2, Circle, Flame, Lock, Star, Target, BookOpen, MessagesSquare } from 'lucide-react';
import { Button } from '../components/Button';
import { AccountCard } from '../components/AccountCard';
import { Card } from '../components/Card';
import { VerifyEmailCard } from '../components/VerifyEmailCard';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProgressBar } from '../components/ProgressBar';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { authApi, profileApi } from '../lib/endpoints';
import type { PracticeKind, ProfileOverview } from '../lib/types';

const practiceLabels: Record<PracticeKind, string> = {
  sentence: 'profile.practiceKindSentence',
  gapfill: 'profile.practiceKindGapfill',
  audio: 'profile.practiceKindAudio',
  visual: 'profile.practiceKindVisual',
};

export function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<ProfileOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setOverview(await profileApi.overview());
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const changeLanguage = async (language: 'ar' | 'en') => {
    await i18n.changeLanguage(language);
    try {
      const { user: updated } = await authApi.update({ uiLanguage: language });
      setUser(updated);
    } catch {
      // the UI language is already applied locally; the server copy can catch up later
    }
  };

  if (!user) return null;

  const isArabic = i18n.language === 'ar';
  const title = (lesson: { titleAr: string; titleEn: string }) => (isArabic ? lesson.titleAr : lesson.titleEn);
  const levelTitle = overview?.level ? (isArabic ? overview.level.titleAr : overview.level.titleEn) : user.currentLevel;

  const bestPractice = overview && overview.practice.length > 0
    ? Math.max(...overview.practice.map((row) => row.bestPercent))
    : null;

  const activityData = (overview?.activity ?? []).map((day) => ({
    name: new Date(`${day.day}T00:00:00`).toLocaleDateString(isArabic ? 'ar-EG' : 'en-GB', {
      day: 'numeric',
      month: 'short',
    }),
    lessons: day.lessons,
    practice: day.practice,
    tasks: day.tasks,
  }));
  const hasActivity = (overview?.activity ?? []).some((day) => day.lessons + day.practice + day.tasks > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('profile.accountTitle')}</h1>
          <p className="text-sm text-slate-500">{t('profile.accountSubtitle')}</p>
        </div>
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          <ArrowLeft className="h-4 w-4" />
          {t('nav.dashboard')}
        </Button>
      </div>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      <VerifyEmailCard />
      <AccountCard />

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <p className="text-lg font-bold text-slate-900">{user.name}</p>
            <p className="text-sm text-slate-500" dir="ltr">
              {user.email}
            </p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-700">{user.currentLevel}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-500">{t('profile.memberSince')}</span>
            <span className="font-semibold text-slate-800">
              {new Date(user.createdAt).toLocaleDateString(isArabic ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-500">{t('profile.yourXp')}</span>
            <span className="font-semibold text-slate-800" dir="ltr">
              {user.xp} {t('common.xp')}
            </span>
          </div>
        </div>
        <div>
          <p className="label">{t('profile.language')}</p>
          <div className="flex gap-2">
            <Button variant={isArabic ? 'primary' : 'secondary'} size="sm" onClick={() => changeLanguage('ar')}>
              عربي
            </Button>
            <Button variant={!isArabic ? 'primary' : 'secondary'} size="sm" onClick={() => changeLanguage('en')}>
              English
            </Button>
          </div>
        </div>
      </Card>

      <div>
        <h2 className="mb-2 text-lg font-bold text-slate-900">{t('profile.dashboard')}</h2>
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((key) => (
              <Card key={key}>
                <Skeleton lines={2} />
              </Card>
            ))}
          </div>
        ) : overview ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="space-y-1">
              <div className="flex items-center gap-2 text-slate-500">
                <BookOpen className="h-4 w-4" />
                <span className="text-sm font-semibold">{t('profile.lessonsDone')}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {overview.totals.lessons_completed}
                <span className="text-base font-semibold text-slate-400"> / {overview.totals.lessons_total}</span>
              </p>
            </Card>
            <Card className="space-y-1">
              <div className="flex items-center gap-2 text-slate-500">
                <Target className="h-4 w-4" />
                <span className="text-sm font-semibold">{t('profile.practiceAccuracy')}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {bestPractice === null ? t('profile.notRecorded') : `${bestPractice}%`}
              </p>
            </Card>
            <Card className="space-y-1">
              <div className="flex items-center gap-2 text-slate-500">
                <Star className="h-4 w-4" />
                <span className="text-sm font-semibold">{t('profile.wordsLearned')}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{overview.vocabulary.words}</p>
              {overview.vocabulary.due > 0 ? (
                <p className="text-xs font-semibold text-brand-700">
                  {overview.vocabulary.due === 1
                    ? t('profile.wordsDueOne')
                    : t('profile.wordsDue', { count: overview.vocabulary.due })}
                </p>
              ) : null}
            </Card>
            <Card className="space-y-1">
              <div className="flex items-center gap-2 text-slate-500">
                <Flame className="h-4 w-4" />
                <span className="text-sm font-semibold">{t('profile.streakLabel')}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{overview.totals.streakDays}</p>
              <p className="text-xs font-semibold text-slate-500">
                {overview.totals.streakDays === 1
                  ? t('profile.streakDayOne')
                  : t('profile.streakDays', { count: overview.totals.streakDays })}
              </p>
            </Card>
          </div>
        ) : null}
      </div>

      {overview ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{t('profile.levelProgress', { level: levelTitle })}</h3>
              <span className="text-sm font-semibold text-slate-500">
                {t('profile.completedCount', {
                  done: overview.level?.completedLessons ?? 0,
                  total: overview.level?.totalLessons ?? 0,
                })}
              </span>
            </div>
            <ProgressBar
              value={overview.level?.completedLessons ?? 0}
              max={Math.max(overview.level?.totalLessons ?? 1, 1)}
            />
            {overview.nextLesson ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{t('profile.nextLesson')}</p>
                  <p className="font-bold text-slate-800">{title(overview.nextLesson)}</p>
                </div>
                <Link to={`/lessons/${overview.nextLesson.id}`}>
                  <Button size="sm">{t('profile.openLesson')}</Button>
                </Link>
              </div>
            ) : (
              <p className="text-sm font-semibold text-brand-700">{t('profile.allDone')}</p>
            )}
            <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
              {overview.lessons.map((lesson) => (
                <li key={lesson.id} className="flex items-center justify-between gap-2 rounded-lg px-1 py-1.5 text-sm">
                  <span className="flex items-center gap-2">
                    {lesson.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-brand-600" />
                    ) : lesson.locked ? (
                      <Lock className="h-4 w-4 text-slate-300" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-300" />
                    )}
                    {lesson.locked && !lesson.completed ? (
                      <span className="text-slate-400">{title(lesson)}</span>
                    ) : (
                      <Link className="text-slate-800 hover:text-brand-700" to={`/lessons/${lesson.id}`}>
                        {title(lesson)}
                      </Link>
                    )}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-slate-400">
                    {lesson.completed
                      ? t('profile.lessonDone')
                      : lesson.locked
                        ? t('profile.lessonLocked')
                        : t('profile.lessonOpen')}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="space-y-3">
            <Card className="space-y-2">
              <h3 className="font-bold text-slate-900">{t('profile.placementTitle')}</h3>
              {overview.placement ? (
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-slate-800">
                    {t('profile.placementLevel', { level: overview.placement.level })}
                  </p>
                  <p className="text-slate-500">
                    {t('profile.placementTaken', {
                      date: new Date(overview.placement.takenAt).toLocaleDateString(isArabic ? 'ar-EG' : 'en-GB'),
                    })}
                  </p>
                  <p className="text-slate-500">
                    {overview.placement.score
                      ? t('profile.placementScore', {
                          correct: overview.placement.score.correct,
                          total: overview.placement.score.total,
                        })
                      : t('profile.placementNoScore')}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">{t('profile.placementNotTaken')}</p>
              )}
            </Card>

            <Card className="space-y-2">
              <h3 className="font-bold text-slate-900">{t('profile.practiceTitle')}</h3>
              {overview.practice.length === 0 ? (
                <p className="text-sm text-slate-500">{t('profile.practiceEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {overview.practice.map((row) => (
                    <li key={row.kind} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-700">{t(practiceLabels[row.kind] ?? row.kind)}</span>
                        <span className="text-xs font-semibold text-slate-500">
                          {t('profile.practiceBest', { percent: row.bestPercent })}
                        </span>
                      </div>
                      <ProgressBar value={row.bestPercent} max={100} />
                      <p className="text-xs text-slate-400">
                        {row.attempts === 1
                          ? t('profile.practiceAttemptOne')
                          : t('profile.practiceAttempts', { count: row.attempts })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="grid gap-3 sm:grid-cols-2">
              <Card className="space-y-1">
                <div className="flex items-center gap-2 text-slate-500">
                  <MessagesSquare className="h-4 w-4" />
                  <span className="text-sm font-semibold">{t('profile.roleplayTitle')}</span>
                </div>
                <p className="text-xl font-bold text-slate-900">
                  {overview.roleplay.sessions === 1
                    ? t('profile.roleplayCountOne')
                    : t('profile.roleplayCount', { count: overview.roleplay.sessions })}
                </p>
              </Card>
              <Card className="space-y-1">
                <div className="flex items-center gap-2 text-slate-500">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm font-semibold">{t('profile.dailyTitle')}</span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {overview.dailyTasks.total === 0
                    ? t('profile.dailyNone')
                    : overview.dailyTasks.done === 1 && overview.dailyTasks.total === 1
                      ? t('profile.dailyCountOne', { total: overview.dailyTasks.total })
                      : t('profile.dailyCount', { done: overview.dailyTasks.done, total: overview.dailyTasks.total })}
                </p>
              </Card>
            </div>
          </div>
        </div>
      ) : null}

      {overview ? (
        <Card className="space-y-2">
          <h3 className="font-bold text-slate-900">{t('profile.activityTitle')}</h3>
          {hasActivity ? (
            <div className="h-52 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={24} />
                  <Tooltip />
                  <Bar dataKey="lessons" name={t('profile.activityLessons')} fill="#0d9488" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="practice" name={t('profile.activityPractice')} fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="tasks" name={t('profile.activityTasks')} fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500">{t('profile.activityEmpty')}</p>
          )}
        </Card>
      ) : null}

      <Card className="space-y-3">
        <h3 className="font-bold text-slate-900">{t('profile.securityTitle')}</h3>
        <p className="text-sm text-slate-500">
          {user.email} · {t('profile.memberSince')} {new Date(user.createdAt).toLocaleDateString(isArabic ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
        <Button
          variant="danger"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          {t('profile.logout')}
        </Button>
      </Card>
    </div>
  );
}
