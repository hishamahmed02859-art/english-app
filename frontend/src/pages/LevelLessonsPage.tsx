import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle2, Lock, PlayCircle, Video } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LevelVideoPlayer } from '../components/LevelVideoPlayer';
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
  const [openSegment, setOpenSegment] = useState<number | null>(null);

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

      <Card className="border-brand-200 bg-brand-50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-brand-900">{t('exam.cardTitle', { level: level?.code ?? code })}</p>
            <p className="text-sm text-brand-800">{t('exam.cardHint')}</p>
          </div>
          <Link to={`/exam/level/${level?.code ?? code}`}>
            <Button>{t('exam.cardCta')}</Button>
          </Link>
        </div>
      </Card>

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
              <LevelVideoPlayer
                videoId={video.videoId}
                startSeconds={chapter.startSeconds}
                endSeconds={chapter.endSeconds}
                title={`${chapter.code} video`}
              />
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
          {lessons.map((lesson) => {
            const stateLabel =
              lesson.status === 'completed'
                ? t('common.done')
                : lesson.status === 'in_progress'
                  ? t('common.read')
                  : t('common.notStarted');
            const stateClass =
              lesson.status === 'completed'
                ? 'bg-green-50 text-green-700'
                : lesson.status === 'in_progress'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-slate-100 text-slate-500';
            const segmentOpen = openSegment === lesson.id;
            return (
              <Card key={lesson.id} className="space-y-3 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-sm font-bold text-slate-600">
                      {lesson.order}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-800">{isRtl ? lesson.titleAr : lesson.titleEn}</p>
                      <p className="text-xs text-slate-500">{isRtl ? lesson.titleEn : lesson.titleAr}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-bold ${stateClass}`}>{stateLabel}</span>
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
                  </div>
                </div>
                {video && lesson.videoEndSec > lesson.videoStartSec ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setOpenSegment(segmentOpen ? null : lesson.id)}
                      className="flex items-center gap-1 text-xs font-bold text-slate-600"
                    >
                      <Video size={14} />
                      {segmentOpen ? t('video.hideSegment') : t('video.watchSegment')}
                    </button>
                    {segmentOpen ? (
                      <div className="space-y-1">
                        <LevelVideoPlayer
                          videoId={video.videoId}
                          startSeconds={lesson.videoStartSec}
                          endSeconds={lesson.videoEndSec}
                          title={`${lesson.titleEn} segment`}
                        />
                        <p className="text-xs text-slate-500">{t('video.segmentNote')}</p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
