import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, BookOpen, Briefcase, CheckCircle2, Mic, Sparkles, Table2 } from 'lucide-react';
import { Button } from '../components/Button';
import { TryItNow } from '../components/TryItNow';
import { useAuth } from '../contexts/AuthContext';
import { usePageMeta } from '../lib/usePageMeta';
import { Navigate } from 'react-router-dom';

/** The levels as they actually exist in the curriculum, with their real lesson counts. */
const LEVELS: Array<{ code: string; lessons: number; key: string }> = [
  { code: 'A0', lessons: 12, key: 'a0' },
  { code: 'A1', lessons: 6, key: 'a1' },
  { code: 'A2', lessons: 6, key: 'a2' },
  { code: 'B1', lessons: 6, key: 'b1' },
  { code: 'B2', lessons: 6, key: 'b2' },
  { code: 'C1', lessons: 6, key: 'c1' },
];

export function LandingPage() {
  const { t } = useTranslation();
  const { user, loading, startGuest } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  usePageMeta(t('seo.homeTitle'), t('seo.homeDescription'), '/');

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  // No email, no password: a real empty account, and the offer to keep it comes later.
  const tryGuest = async () => {
    setBusy(true);
    setError('');
    try {
      await startGuest();
      navigate('/dashboard');
    } catch {
      setError(t('landing.guestFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
        <div>
          <p className="text-lg font-black text-slate-900">{t('landing.brand')}</p>
          <p className="text-xs font-semibold text-slate-500">{t('landing.brandSub')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login" className="rounded-xl px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100">
            {t('landing.login')}
          </Link>
          <Link to="/register">
            <Button size="sm">{t('landing.register')}</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-10">
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-black leading-snug text-slate-900">{t('landing.heroTitle')}</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{t('landing.heroBody')}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button size="lg" loading={busy} onClick={() => void tryGuest()}>
              {t('landing.guestCta')} <ArrowLeft size={16} />
            </Button>
            <Link to="/register">
              <Button size="lg" variant="secondary">
                {t('landing.heroCta')}
              </Button>
            </Link>
          </div>
          {busy ? <p className="mt-2 text-xs font-semibold text-slate-500">{t('landing.guestWaking')}</p> : null}
          {error ? <p className="mt-2 text-xs font-bold text-red-600">{error}</p> : null}
          <p className="mt-3 text-xs font-semibold text-slate-400">{t('landing.heroNote')}</p>
        </section>

        <TryItNow onContinue={() => void tryGuest()} />

        <section>
          <h2 className="mb-3 text-lg font-black text-slate-900">{t('landing.whoTitle')}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: Briefcase, title: t('landing.who1Title'), body: t('landing.who1Body') },
              { icon: Table2, title: t('landing.who2Title'), body: t('landing.who2Body') },
              { icon: BookOpen, title: t('landing.who3Title'), body: t('landing.who3Body') },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl bg-white p-4 shadow-sm">
                <item.icon size={18} className="text-brand-700" />
                <p className="mt-2 text-sm font-bold text-slate-800">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-slate-900">{t('landing.levelsTitle')}</h2>
          <p className="mt-1 text-xs text-slate-500">{t('landing.levelsNote')}</p>
          <ul className="mt-4 space-y-2">
            {LEVELS.map((level) => (
              <li key={level.code} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                <span className="mt-0.5 w-9 shrink-0 rounded-lg bg-brand-600 py-1 text-center text-xs font-black text-white" dir="ltr">
                  {level.code}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800">
                    {t(`landing.level.${level.key}.title`)}
                    <span className="ms-2 text-xs font-semibold text-slate-400">
                      {t('landing.lessonCount', { count: level.lessons })}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{t(`landing.level.${level.key}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-1 text-xs font-semibold text-slate-500">
            <CheckCircle2 size={14} className="text-brand-700" /> {t('landing.skillsNote')}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-black text-slate-900">{t('landing.howTitle')}</h2>
          <ol className="space-y-2">
            {[
              { n: 1, title: t('landing.how1Title'), body: t('landing.how1Body') },
              { n: 2, title: t('landing.how2Title'), body: t('landing.how2Body') },
              { n: 3, title: t('landing.how3Title'), body: t('landing.how3Body') },
            ].map((step) => (
              <li key={step.n} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-black text-brand-700">
                  {step.n}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-800">{step.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-3xl bg-brand-700 p-6 text-white">
          <p className="text-lg font-black">{t('landing.endTitle')}</p>
          <p className="mt-2 text-sm leading-relaxed text-brand-50">{t('landing.endBody')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="lg" loading={busy} className="bg-white text-brand-700 hover:bg-brand-50" onClick={() => void tryGuest()}>
              {t('landing.guestCta')}
            </Button>
            <Link to="/register">
              <Button size="lg" variant="ghost" className="text-white hover:bg-brand-600">
                {t('landing.register')}
              </Button>
            </Link>
          </div>
        </section>

        <section className="grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
          <p className="flex items-start gap-2 rounded-xl bg-white p-3 shadow-sm">
            <Mic size={14} className="mt-0.5 shrink-0 text-brand-700" /> {t('landing.voiceNote')}
          </p>
          <p className="flex items-start gap-2 rounded-xl bg-white p-3 shadow-sm">
            <Sparkles size={14} className="mt-0.5 shrink-0 text-brand-700" /> {t('landing.freeNote')}
          </p>
        </section>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-slate-200 pt-5 text-xs font-semibold text-slate-500">
          <Link to="/about" className="hover:text-brand-700">{t('landing.about')}</Link>
          <Link to="/privacy" className="hover:text-brand-700">{t('landing.privacy')}</Link>
          <Link to="/terms" className="hover:text-brand-700">{t('landing.terms')}</Link>
          <Link to="/contact" className="hover:text-brand-700">{t('landing.support')}</Link>
        </footer>
      </main>
    </div>
  );
}
