import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-600 text-white">
            <GraduationCap size={28} />
          </span>
          <h1 className="text-2xl font-bold text-slate-900">{t('app.name')}</h1>
          <p className="text-sm text-slate-500">{t('app.tagline')}</p>
        </div>
        <div className="card p-6">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <p className="mb-5 mt-1 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
        <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">{t('app.pilotNotice')}</p>
        <p className="mt-2 text-center text-xs font-semibold text-slate-500">
          <Link to="/contact" className="text-brand-700 underline decoration-brand-200 underline-offset-2">
            {t('contact.stuck')}
          </Link>
        </p>
      </div>
    </div>
  );
}
