import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Film, MessageSquarePlus, Plus, Trash2 } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { Input, Textarea } from '../components/Input';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { adminApi } from '../lib/endpoints';
import type { AdminFeedbackItem, AdminLessonResult, AdminVideo, CefrLevel } from '../lib/types';

const LEVELS: CefrLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];

export function AdminPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [aiConfigured, setAiConfigured] = useState(true);
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [feedback, setFeedback] = useState<AdminFeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoNotes, setVideoNotes] = useState('');
  const [videoLevel, setVideoLevel] = useState<string>('');
  const [savingVideo, setSavingVideo] = useState(false);

  const [level, setLevel] = useState<CefrLevel>('A0');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [videoId, setVideoId] = useState('');
  const [generate, setGenerate] = useState(true);
  const [contentAr, setContentAr] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [taskAr, setTaskAr] = useState('');
  const [taskEn, setTaskEn] = useState('');
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<AdminLessonResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const status = await adminApi.status();
      setAllowed(status.admin);
      setAiConfigured(status.aiConfigured);
      setVideos(await adminApi.videos());
      setFeedback((await adminApi.feedback()).items);
    } catch (caught) {
      setAllowed(false);
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addVideo = async (event: FormEvent) => {
    event.preventDefault();
    setSavingVideo(true);
    setError('');
    setNotice('');
    try {
      await adminApi.addVideo({
        url: videoUrl.trim(),
        title: videoTitle.trim() || undefined,
        notes: videoNotes.trim() || undefined,
        levelCode: videoLevel || undefined,
      });
      setVideoUrl('');
      setVideoTitle('');
      setVideoNotes('');
      setNotice(t('admin.videoAdded'));
      setVideos(await adminApi.videos());
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setSavingVideo(false);
    }
  };

  const removeVideo = async (id: number) => {
    setError('');
    try {
      await adminApi.removeVideo(id);
      setVideos(await adminApi.videos());
      setNotice(t('admin.videoDeleted'));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const setFeedbackStatus = async (id: number, status: 'read' | 'closed') => {
    setError('');
    try {
      const updated = await adminApi.setFeedbackStatus(id, status);
      setFeedback((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const createLesson = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setCreated(null);
    if (!titleAr.trim() && !titleEn.trim()) {
      setError(t('admin.needsTitle'));
      return;
    }
    if (!generate && (!contentAr.trim() || !contentEn.trim() || !taskAr.trim() || !taskEn.trim())) {
      setError(t('admin.needsContent'));
      return;
    }
    setCreating(true);
    try {
      const result = await adminApi.createLesson({
        levelCode: level,
        titleAr: titleAr.trim() || undefined,
        titleEn: titleEn.trim() || undefined,
        videoId: videoId || undefined,
        generate,
        contentAr: contentAr.trim() || undefined,
        contentEn: contentEn.trim() || undefined,
        taskPromptAr: taskAr.trim() || undefined,
        taskPromptEn: taskEn.trim() || undefined,
      });
      setCreated(result);
      setTitleAr('');
      setTitleEn('');
      setContentAr('');
      setContentEn('');
      setTaskAr('');
      setTaskEn('');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <Skeleton lines={6} />
      </Card>
    );
  }

  if (!allowed) {
    return (
      <Card className="space-y-2 text-center">
        <p className="text-lg font-bold text-slate-800">{t('admin.notAllowed')}</p>
        <p className="text-sm text-slate-500">{t('admin.notAllowedHint')}</p>
        {user ? null : <p className="text-xs text-slate-400">{error}</p>}
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900">{t('admin.title')}</h1>
        <p className="text-sm text-slate-500">{t('admin.subtitle')}</p>
      </div>

      {error ? <ErrorBanner message={error} /> : null}
      {notice ? (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">
          {notice}
        </div>
      ) : null}

      <Card className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
          <MessageSquarePlus size={18} /> {t('feedback.adminTitle')}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
            {feedback.filter((item) => item.status === 'new').length}
          </span>
        </h2>
        {feedback.length === 0 ? (
          <p className="text-sm text-slate-500">{t('feedback.adminEmpty')}</p>
        ) : (
          <ul className="space-y-2">
            {feedback.map((item) => (
              <li key={item.id} className="rounded-xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                    {t(`feedback.kind${item.kind === 'bug' ? 'Bug' : item.kind === 'idea' ? 'Idea' : 'Other'}`)}
                  </span>
                  <span className="text-xs font-semibold text-slate-400" dir="ltr">
                    {item.userEmail} · {new Date(item.createdAt).toLocaleString('en-GB')}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700" dir="auto">{item.message}</p>
                {item.page ? (
                  <p className="mt-1 text-xs text-slate-400" dir="ltr">
                    {t('feedback.from')} {item.page}
                  </p>
                ) : null}
                <div className="mt-2 flex gap-2">
                  {item.status === 'new' ? (
                    <Button size="sm" variant="secondary" onClick={() => setFeedbackStatus(item.id, 'read')}>
                      {t('feedback.markRead')}
                    </Button>
                  ) : null}
                  {item.status !== 'closed' ? (
                    <Button size="sm" variant="ghost" onClick={() => setFeedbackStatus(item.id, 'closed')}>
                      {t('feedback.markClosed')}
                    </Button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-400">{t('feedback.statusClosed')}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
          <Film size={18} /> {t('admin.videos')}
        </h2>
        <form className="space-y-3" onSubmit={addVideo}>
          <Input
            label={t('admin.videoUrl')}
            name="videoUrl"
            dir="ltr"
            placeholder="https://www.youtube.com/watch?v=..."
            value={videoUrl}
            onChange={(event) => setVideoUrl(event.target.value)}
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={t('admin.videoTitle')}
              name="videoTitle"
              value={videoTitle}
              onChange={(event) => setVideoTitle(event.target.value)}
            />
            <div>
              <label className="label" htmlFor="videoLevel">
                {t('admin.level')}
              </label>
              <select
                id="videoLevel"
                className="field"
                value={videoLevel}
                onChange={(event) => setVideoLevel(event.target.value)}
              >
                <option value="">{t('admin.noLevel')}</option>
                {LEVELS.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Textarea
            label={t('admin.videoNotes')}
            name="videoNotes"
            value={videoNotes}
            onChange={(event) => setVideoNotes(event.target.value)}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={savingVideo}>
              <Plus size={16} /> {t('admin.addVideo')}
            </Button>
          </div>
        </form>

        {videos.length === 0 ? (
          <p className="text-sm text-slate-500">{t('admin.noVideos')}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {videos.map((video) => (
              <li key={video.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {video.title ?? video.youtubeId}
                  </p>
                  <p className="truncate text-xs text-slate-500" dir="ltr">
                    {video.url}
                    {video.levelCode ? ` · ${video.levelCode}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void removeVideo(video.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={t('admin.delete')}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold text-slate-800">{t('admin.lesson')}</h2>
        <form className="space-y-3" onSubmit={createLesson}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="lessonLevel">
                {t('admin.level')}
              </label>
              <select
                id="lessonLevel"
                className="field"
                value={level}
                onChange={(event) => setLevel(event.target.value as CefrLevel)}
              >
                {LEVELS.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label={t('admin.lessonTitleAr')}
              name="titleAr"
              value={titleAr}
              onChange={(event) => setTitleAr(event.target.value)}
            />
            <Input
              label={t('admin.lessonTitleEn')}
              name="titleEn"
              dir="ltr"
              value={titleEn}
              onChange={(event) => setTitleEn(event.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="lessonVideo">
                {t('admin.pickVideo')}
              </label>
              <select
                id="lessonVideo"
                className="field"
                value={videoId}
                onChange={(event) => setVideoId(event.target.value)}
              >
                <option value="">{t('admin.defaultVideo')}</option>
                {videos.map((video) => (
                  <option key={video.id} value={video.youtubeId}>
                    {video.title ?? video.youtubeId}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={generate}
              onChange={(event) => setGenerate(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            {t('admin.generate')}
          </label>
          {!aiConfigured ? <p className="text-xs text-amber-600">{t('admin.aiOff')}</p> : null}

          {generate ? null : (
            <div className="space-y-3">
              <Textarea
                label={t('admin.contentAr')}
                name="contentAr"
                value={contentAr}
                onChange={(event) => setContentAr(event.target.value)}
              />
              <Textarea
                label={t('admin.contentEn')}
                name="contentEn"
                dir="ltr"
                value={contentEn}
                onChange={(event) => setContentEn(event.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label={t('admin.taskAr')}
                  name="taskAr"
                  value={taskAr}
                  onChange={(event) => setTaskAr(event.target.value)}
                />
                <Input
                  label={t('admin.taskEn')}
                  name="taskEn"
                  dir="ltr"
                  value={taskEn}
                  onChange={(event) => setTaskEn(event.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            {created ? (
              <Link to={`/lessons/${created.lessonId}`} className="text-sm font-bold text-brand-700">
                {t('admin.openLesson')} · {created.levelCode} #{created.order}
              </Link>
            ) : (
              <span />
            )}
            <Button type="submit" loading={creating}>
              <Plus size={16} /> {t('admin.createLesson')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
