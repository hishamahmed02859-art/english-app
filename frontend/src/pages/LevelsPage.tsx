import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { ProgressBar } from '../components/ProgressBar';
import { Skeleton } from '../components/Skeleton';
import { apiErrorMessage } from '../lib/api';
import { levelsApi } from '../lib/endpoints';
import type { LevelSummary } from '../lib/types';

export function LevelsPage() {
  const { t, i18n } = useTranslation();
  const [levels, setLevels] = useState<LevelSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLevels(await levelsApi.all());
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const isRtl = i18n.language === 'ar';
  const Arrow = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('levels.title')}</h1>
        <p className="text-sm text-slate-500">{t('levels.subtitle')}</p>
      </div>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      {loading ? (
        <Card>
          <Skeleton lines={6} />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {levels.map((level) => (
            <Card key={level.code} className={level.locked ? 'opacity-70' : ''}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-brand-600">{level.code}</p>
                  <h2 className="text-lg font-bold text-slate-900">{isRtl ? level.titleAr : level.titleEn}</h2>
                </div>
                {level.locked ? (
                  <span className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-500">
                    <Lock size={13} /> {t('common.locked')}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 line-clamp-3 text-sm text-slate-600">{isRtl ? level.descriptionAr : level.descriptionEn}</p>
              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{t('levels.lessonsCount', { count: level.totalLessons })}</span>
                  <span>{t('levels.completedOf', { done: level.completedLessons, total: level.totalLessons })}</span>
                </div>
                <ProgressBar value={level.completedLessons} max={level.totalLessons} />
              </div>
              <div className="mt-4">
                {level.locked ? (
                  <p className="text-xs text-slate-500">{t('levels.levelLocked')}</p>
                ) : (
                  <Link
                    to={`/levels/${level.code}`}
                    className="inline-flex items-center gap-1 text-sm font-bold text-brand-700"
                  >
                    {t('levels.openLevel')} <Arrow size={16} />
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
