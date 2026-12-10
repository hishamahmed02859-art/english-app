import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic } from 'lucide-react';
import {
  MIC_NOTICE_EVENT,
  markMicNoticeSeen,
  type MicAlternative,
  type MicNoticeRequest,
} from '../lib/micNotice';

/**
 * The one place the microphone line is said, wherever the learner first taps it.
 * It is a line, not a permission wall: the primary button starts listening straight
 * away, and closing it leaves the microphone shut. Everything typed involves no audio.
 */
export function MicNoticeGate() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [alternative, setAlternative] = useState<MicAlternative>('typing');
  const startRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<MicNoticeRequest>).detail;
      startRef.current = detail.start;
      setAlternative(detail.alternative);
      setOpen(true);
    };
    window.addEventListener(MIC_NOTICE_EVENT, onRequest);
    return () => window.removeEventListener(MIC_NOTICE_EVENT, onRequest);
  }, []);

  if (!open) return null;

  const begin = () => {
    markMicNoticeSeen();
    setOpen(false);
    const start = startRef.current;
    startRef.current = null;
    start?.();
  };

  const close = () => {
    markMicNoticeSeen();
    setOpen(false);
    startRef.current = null;
  };

  return (
    <div className="fixed inset-x-0 bottom-16 z-50 px-3 pb-3 md:bottom-0">
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <Mic size={16} className="text-brand-700" /> {t('mic.title')}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{t('mic.notice')}</p>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {alternative === 'skip' ? t('mic.skip') : t('mic.typing')}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={begin}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
          >
            {t('mic.start')}
          </button>
          <button
            type="button"
            onClick={close}
            className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"
          >
            {t('mic.dismiss')}
          </button>
        </div>
      </div>
    </div>
  );
}
