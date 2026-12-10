import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle2, Lock, PlayCircle, Video } from 'lucide-react';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { Skeleton } from '../components/Skeleton';
import { apiErrorMessage } from '../lib/api';
import { levelsApi, videoApi } from '../lib/endpoints';
import type { LessonSummary, LevelSummary, VideoChapters } from '../lib/types';

export function LevelLessonsPage() {
  const { t, i18n } = useTranslation();
  const { code = '' } = useParams();
  const [level, setLevel] = useState<LevelSummary | null>(null);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [video, setVideo] = useState<VideoChapters | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await levelsApi.lessons(code);
      setLevel(data.level);
      setLessons(data.lessons);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    videoApi
      .chapters()
      .then((data) => {
        if (!cancelled) setVideo(data);
      })
      .catch(() => {
        if (!cancelled) setVideo(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const isRtl = i18n.language === 'ar';

  return (
    <div className="space-y-5">
      <Link to="/levels" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500">
        <ArrowRight size={16} className={isRtl ? '' : 'rotate-180'} /> {t('levels.title')}
      </Link>

      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-brand-600">{level?.code ?? code}</p>
        <h1 className="text-2xl font-bold text-slate-900">
          {level ? (isRtl ? level.titleAr : level.titleEn) : ''}
        </h1>
        <p className="text-sm text-slate-500">{level ? (isRtl ? level.descriptionAr : level.descriptionEn) : ''}</p>
      </div>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      {video ? (
        (() => {
          const chapter = video.chapters.find((entry) => entry.code === level?.code);
          if (!chapter) {
            return (
              <Card className="space-y-1 border-dashed">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
                  <Video size={16} /> {t('video.levelTitle')}
                </h2>
                <p className="text-xs text-slate-500">{t('video.noChapter')}</p>
              </Card>
            );
          }
          return (
            <Card className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
                  <Video size={16} /> {t('video.levelTitle')}
                </h2>
                <span className="text-xs font-semibold text-slate-400" dir="ltr">
                  {t('video.range', { start: chapter.startLabel, end: chapter.endLabel })}
                </span>
              </div>
              <div className="overflow-hidden rounded-xl bg-slate-900">
                <iframe
                  title={`${chapter.code} video`}
                  className="aspect-video w-full"
                  src={`https://www.youtube.com/embed/${video.videoId}?start=${chapter.startSeconds}&end=${chapter.endSeconds}&rel=0`}
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <p className="text-xs text-slate-500">{t('video.sourceNote')}</p>
            </Card>
          );
        })()
      ) : null}

      {loading ? (
        <Card>
          <Skeleton lines={6} />
        </Card>
      ) : (
        <div className="space-y-3">
          {lessons.map((lesson) => (
            <Card key={lesson.id} className="flex items-center justify-between gap-3 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-sm font-bold text-slate-600">
                  {lesson.order}
                </span>
                <div>
                  <p className="font-semibold text-slate-800">{isRtl ? lesson.titleAr : lesson.titleEn}</p>
                  <p className="text-xs text-slate-500">{isRtl ? lesson.titleEn : lesson.titleAr}</p>
                </div>
              </div>
              {lesson.locked ? (
                <span className="flex items-center gap-1 text-xs font-bold text-slate-400">
                  <Lock size={14} /> {t('common.locked')}
                </span>
              ) : (
                <Link
                  to={`/lessons/${lesson.id}`}
                  className="flex items-center gap-1 text-sm font-bold text-brand-700"
                >
                  {lesson.status === 'completed' ? (
                    <CheckCircle2 size={16} className="text-green-600" />
                  ) : (
                    <PlayCircle size={16} />
                  )}
                  {t('common.start')}
                </Link>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
