import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { Bug, Lightbulb, MessageSquarePlus, Send, Trash2 } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { Skeleton } from '../components/Skeleton';
import { apiErrorMessage } from '../lib/api';
import { feedbackApi } from '../lib/endpoints';
import type { FeedbackItem, FeedbackKind } from '../lib/types';
import { cn } from '../lib/utils';

const kinds: Array<{ value: FeedbackKind; label: string; icon: typeof Bug }> = [
  { value: 'bug', label: 'feedback.kindBug', icon: Bug },
  { value: 'idea', label: 'feedback.kindIdea', icon: Lightbulb },
  { value: 'other', label: 'feedback.kindOther', icon: MessageSquarePlus },
];

export function FeedbackPage() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);

  const isArabic = i18n.language === 'ar';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await feedbackApi.mine());
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async () => {
    if (message.trim().length < 3) {
      setError(t('feedback.tooShort'));
      return;
    }
    setSending(true);
    setError('');
    try {
      const created = await feedbackApi.send({ kind, message: message.trim(), page: location.pathname });
      setItems((current) => [created, ...current]);
      setMessage('');
      setSent(true);
      window.setTimeout(() => setSent(false), 4000);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await feedbackApi.remove(id);
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    }
  };

  const statusLabel = (status: string) =>
    status === 'closed' ? t('feedback.statusClosed') : status === 'read' ? t('feedback.statusRead') : t('feedback.statusNew');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('feedback.title')}</h1>
        <p className="text-sm text-slate-500">{t('feedback.subtitle')}</p>
      </div>

      {error ? <ErrorBanner message={error} onRetry={load} /> : null}

      <Card className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {kinds.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setKind(option.value)}
              className={cn(
                'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition',
                kind === option.value
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
              )}
            >
              <option.icon size={15} />
              {t(option.label)}
            </button>
          ))}
        </div>

        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          maxLength={2000}
          dir="auto"
          placeholder={t('feedback.placeholder')}
          className="w-full break-words rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-brand-500"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-slate-400">
            {isArabic ? `من صفحة ${location.pathname}` : `From ${location.pathname}`}
          </span>
          <Button onClick={send} loading={sending}>
            <Send className="h-4 w-4" />
            {t('feedback.send')}
          </Button>
        </div>
        {sent ? <p className="text-sm font-semibold text-brand-700">{t('feedback.sent')}</p> : null}
      </Card>

      <div>
        <h2 className="mb-2 text-lg font-bold text-slate-900">{t('feedback.mineTitle')}</h2>
        {loading ? (
          <Card>
            <Skeleton lines={3} />
          </Card>
        ) : items.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-500">{t('feedback.empty')}</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <Card key={item.id} className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                    {t(`feedback.kind${item.kind === 'bug' ? 'Bug' : item.kind === 'idea' ? 'Idea' : 'Other'}`)}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString(isArabic ? 'ar-EG' : 'en-GB')} · {statusLabel(item.status)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm text-slate-700" dir="auto">{item.message}</p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-red-600"
                  >
                    <Trash2 size={13} />
                    {t('feedback.delete')}
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
