import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '../lib/api';

/**
 * The API runs on a free instance that sleeps when nobody uses it. Instead of warning
 * people that the first open may take a minute, the page wakes it itself and says
 * what is happening only when it actually takes a moment.
 */
export function ServerWake() {
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'waking' | 'failed'>('idle');

  useEffect(() => {
    let cancelled = false;
    const slow = window.setTimeout(() => {
      if (!cancelled) setState((current) => (current === 'idle' ? 'waking' : current));
    }, 1500);

    fetch(`${API_BASE_URL}/health`, { cache: 'no-store' })
      .then(() => {
        if (!cancelled) {
          window.clearTimeout(slow);
          setState('idle');
        }
      })
      .catch(() => {
        if (!cancelled) {
          window.clearTimeout(slow);
          setState('failed');
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(slow);
    };
  }, []);

  if (state === 'idle') return null;

  return (
    <div
      className={`px-4 py-1.5 text-center text-xs font-bold text-white ${state === 'failed' ? 'bg-amber-600' : 'bg-slate-700'}`}
    >
      {state === 'failed' ? t('wake.failed') : t('wake.warming')}
    </div>
  );
}
