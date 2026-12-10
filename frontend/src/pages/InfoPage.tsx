import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';

type Kind = 'about' | 'privacy' | 'terms';

/**
 * The identity line lives here and only here. It stays empty until the owner decides
 * whether the app carries the name of his content brand; nothing else in the app
 * should name it.
 */
const BRAND_NAME = '';

/**
 * The short, true pages a stranger looks for before trusting a site: what this is,
 * what happens to his data, and what he is agreeing to. No boilerplate.
 */
export function InfoPage({ kind }: { kind: Kind }) {
  const { t } = useTranslation();
  usePageMeta(t(`seo.${kind}Title`), t(`seo.${kind}Description`), `/${kind}`);
  const items = (t(`legal.${kind}.items`, { returnObjects: true }) as unknown) as string[];
  const list = Array.isArray(items) ? items : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-2xl px-4 py-6">
        <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-slate-500 hover:text-brand-700">
          <ArrowRight size={14} /> {t('legal.back')}
        </Link>
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <h1 className="text-xl font-black text-slate-900">{t(`legal.${kind}.title`)}</h1>
          {kind === 'about' && BRAND_NAME ? (
            <p className="mt-1 text-sm font-bold text-brand-700">{t('legal.byBrand', { brand: BRAND_NAME })}</p>
          ) : null}
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(`legal.${kind}.intro`)}</p>
          <p className="mt-1 text-[11px] font-semibold text-slate-400">{t('legal.updated')}</p>
          <ul className="mt-4 space-y-2">
            {list.map((item, index) => (
              <li key={index} className="flex gap-2 text-sm leading-relaxed text-slate-600">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">{t('legal.contact')}</p>
        </div>
      </div>
    </div>
  );
}
