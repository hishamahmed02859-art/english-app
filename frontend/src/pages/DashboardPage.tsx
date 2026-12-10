import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Circle, Flame, Star, Target } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProgressBar } from '../components/ProgressBar';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { dailyTasksApi, levelsApi } from '../lib/endpoints';
import type { DailyTask, LevelSummary } from '../lib/types';

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { user, setUser } = useAuth();
  const [levels, setLevels] = useState<LevelSummary[]>([]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [nextLessonId, setNextLessonId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [levelList, taskList] = await Promise.all([levelsApi.all(), dailyTasksApi.today()]);
      setLevels(levelList);
      setTasks(taskList);

      const current = levelList.find((level) => level.code === user?.currentLevel);
      if (current) {
        const { lessons } = await levelsApi.lessons(current.code);
        const next = lessons.find((lesson) => !lesson.locked && lesson.status !== 'completed');
        setNextLessonId(next?.id ?? null);
      }
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [user?.currentLevel]);

  useEffect(() => {
    void load();
  }, [load]);

  const completeTask = async (taskId: number) => {
    try {
      const updated = await dailyTasksApi.complete(taskId);
      setTasks((current) => current.map((task) => (task.id === taskId ? updated : task)));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const chartData = levels.map((level) => ({
    name: level.code,
    completed: level.completedLessons,
    total: level.totalLessons,
  }));

  const isRtl = i18n.language === 'ar';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('dashboard.welcome', { name: user?.name ?? '' })}</h1>
          <p className="text-sm text-slate-500">{t('dashboard.subtitle')}</p>
        </div>
        {nextLessonId ? (
          <Link to={`/lessons/${nextLessonId}`}>
            <Button size="lg">{t('dashboard.continueLearning')}</Button>
          </Link>
        ) : null}
      </div>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      {loading ? (
        <Card>
          <Skeleton lines={5} />
        </Card>
      ) : (
        <>
          {user && !user.placementDone ? (
            <Card className="border-brand-200 bg-brand-50">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-brand-900">{t('dashboard.takePlacement')}</p>
                  <p className="text-sm text-brand-800">{t('dashboard.placementHint')}</p>
                </div>
                <Link to="/placement">
                  <Button>{t('common.start')}</Button>
                </Link>
              </div>
            </Card>
          ) : null}

          {user ? (
            <Card className="border-brand-200 bg-brand-50">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-brand-900">{t('exam.cardTitle', { level: user.currentLevel })}</p>
                  <p className="text-sm text-brand-800">{t('exam.cardHint')}</p>
                </div>
                <Link to={`/exam/level/${user.currentLevel}`}>
                  <Button>{t('exam.cardCta')}</Button>
                </Link>
              </div>
            </Card>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Target size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-500">{t('dashboard.currentLevel')}</p>
                <p className="text-xl font-black text-slate-900">{user?.currentLevel ?? '-'}</p>
              </div>
            </Card>
            <Card className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-600">
                <Star size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-500">{t('dashboard.xpLabel')}</p>
                <p className="text-xl font-black text-slate-900">{user?.xp ?? 0}</p>
              </div>
            </Card>
            <Card className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-600">
                <Flame size={20} />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-500">{t('dashboard.streakLabel')}</p>
                <p className="text-xl font-black text-slate-900">
                  {user?.streakDays ?? 0} <span className="text-sm font-semibold text-slate-500">{t('common.days')}</span>
                </p>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 text-lg font-bold">{t('dashboard.todayTasks')}</h2>
              {tasks.length === 0 ? (
                <EmptyState title={t('dashboard.noTasks')} />
              ) : (
                <ul className="space-y-2">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3"
                    >
                      <div className="flex items-start gap-2">
                        {task.status === 'completed' ? (
                          <CheckCircle2 size={18} className="mt-0.5 text-green-600" />
                        ) : (
                          <Circle size={18} className="mt-0.5 text-slate-300" />
                        )}
                        <div>
                          <p className={`text-sm font-semibold ${task.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                            {isRtl ? task.descriptionAr : task.descriptionEn}
                          </p>
                          <p className="text-xs text-slate-500">{isRtl ? task.descriptionEn : task.descriptionAr}</p>
                        </div>
                      </div>
                      {task.status === 'pending' ? (
                        <Button size="sm" variant="secondary" onClick={() => completeTask(task.id)}>
                          {t('common.complete')}
                        </Button>
                      ) : (
                        <span className="rounded-lg bg-green-50 px-2 py-1 text-xs font-bold text-green-700">
                          {t('dashboard.tasksDone')}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h2 className="mb-3 text-lg font-bold">{t('dashboard.progressTitle')}</h2>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="completed" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2">
                {levels.map((level) => (
                  <div key={level.code}>
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-500">
                      <span>{level.code}</span>
                      <span>
                        {level.completedLessons}/{level.totalLessons}
                      </span>
                    </div>
                    <ProgressBar value={level.completedLessons} max={level.totalLessons} />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
