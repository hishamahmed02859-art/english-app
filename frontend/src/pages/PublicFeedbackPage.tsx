import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle2, Send } from 'lucide-react';
import { Button } from '../components/Button';
import { apiErrorMessage } from '../lib/api';
import { feedbackApi } from '../lib/endpoints';
import { usePageMeta } from '../lib/usePageMeta';

/**
 * The route a stranger has when he cannot register: no account, no email required,
 * one message that reaches the same inbox as everything else.
 */
export function PublicFeedbackPage() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  usePageMeta(t('seo.contactTitle'), t('seo.contactDescription'), '/contact');

  const submit = async () => {
    if (message.trim().length < 3) {
      setError(t('contact.tooShort'));
      return;
    }
    setSending(true);
    setError('');
    try {
      await feedbackApi.sendPublic({ kind: 'other', message: message.trim(), name: name.trim(), email: email.trim() });
      setSent(true);
      setMessage('');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-2xl px-4 py-6">
        <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-slate-500 hover:text-brand-700">
          <ArrowRight size={14} /> {t('legal.back')}
        </Link>
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <h1 className="text-xl font-black text-slate-900">{t('contact.title')}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t('contact.intro')}</p>

          {sent ? (
            <div className="mt-5 rounded-xl bg-green-50 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-green-700">
                <CheckCircle2 size={16} /> {t('contact.sent')}
              </p>
              <p className="mt-1 text-xs text-green-800">{t('contact.sentBody')}</p>
              <Button className="mt-3" variant="secondary" onClick={() => setSent(false)}>
                {t('contact.another')}
              </Button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600" htmlFor="contact-name">
                  {t('contact.nameLabel')}
                </label>
                <input
                  id="contact-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="field w-full"
                  autoComplete="name"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600" htmlFor="contact-email">
                  {t('contact.emailLabel')}
                </label>
                <input
                  id="contact-email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field w-full"
                  dir="ltr"
                  autoComplete="email"
                  placeholder="name@example.com"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600" htmlFor="contact-message">
                  {t('contact.messageLabel')}
                </label>
                <textarea
                  id="contact-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="field min-h-[120px] w-full"
                  maxLength={2000}
                />
              </div>
              {error ? <p className="text-xs font-bold text-red-600">{error}</p> : null}
              <Button loading={sending} onClick={() => void submit()}>
                <Send size={16} /> {t('contact.send')}
              </Button>
              <p className="text-xs leading-relaxed text-slate-400">{t('contact.privacyNote')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
