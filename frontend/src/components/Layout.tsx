import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Flame,
  Gamepad2,
  GraduationCap,
  Home,
  Languages,
  LogOut,
  MessagesSquare,
  Sparkles,
  Settings,
  Star,
  UserRound,
  MessageSquarePlus,
  ClipboardCheck,
} from 'lucide-react';
import { ArabicToggle } from './ArabicToggle';
import { SpeechRate } from './SpeechRate';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import { MicNoticeGate } from './MicNoticeGate';

const navItems = [
  { to: '/dashboard', key: 'nav.dashboard', icon: Home },
  { to: '/levels', key: 'nav.levels', icon: BookOpen },
  { to: '/tutor', key: 'nav.tutor', icon: Sparkles },
  { to: '/roleplay', key: 'nav.roleplay', icon: MessagesSquare },
  { to: '/practice', key: 'nav.practice', icon: Gamepad2 },
  { to: '/vocabulary', key: 'nav.vocabulary', icon: GraduationCap },
  { to: '/assessment', key: 'exam.nav', icon: ClipboardCheck },
  { to: '/profile', key: 'nav.profile', icon: UserRound },
  { to: '/feedback', key: 'nav.feedback', icon: MessageSquarePlus },
];

export function Layout() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const items = user?.isAdmin
    ? [...navItems, { to: '/admin', key: 'nav.admin', icon: Settings }]
    : navItems;

  const toggleLanguage = () => {
    void i18n.changeLanguage(i18n.language === 'ar' ? 'en' : 'ar');
  };

  return (
    <div className="min-h-screen bg-surface pb-20 md:pb-0">
      {user?.isGuest ? (
        <div className="bg-brand-700 px-4 py-1.5 text-center text-xs font-bold text-white">
          {t('guest.banner')}{' '}
          <Link to="/register" className="underline decoration-white/60 underline-offset-2">
            {t('guest.bannerCta')}
          </Link>
        </div>
      ) : null}
      {online ? null : (
        <div className="bg-amber-500 px-4 py-1.5 text-center text-xs font-bold text-white">
          {t('common.offline')}
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white">
              <GraduationCap size={20} />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-slate-800">{t('app.name')}</p>
              <p className="text-[11px] text-slate-500">{t('app.tagline')}</p>
            </div>
          </div>

          <nav className="hidden flex-wrap items-center justify-end gap-1 md:flex">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-semibold transition',
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100',
                  )
                }
              >
                <item.icon size={16} />
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 sm:flex">
              <Star size={14} /> {user?.xp ?? 0}
            </span>
            <span className="hidden items-center gap-1 rounded-lg bg-orange-50 px-2 py-1 text-xs font-bold text-orange-700 sm:flex">
              <Flame size={14} /> {user?.streakDays ?? 0}
            </span>
            <SpeechRate />
            <ArabicToggle compact />
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              <Languages size={14} />
              {i18n.language === 'ar' ? 'EN' : 'عربي'}
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label={t('nav.logout')}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white md:hidden">
        <div className="flex items-center justify-around px-1 py-1.5">
          {items.slice(0, 5).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-0.5 whitespace-nowrap rounded-lg py-1 text-[10px] font-semibold',
                  isActive ? 'text-brand-700' : 'text-slate-500',
                )
              }
            >
              <item.icon size={18} />
              {t(item.key)}
            </NavLink>
          ))}
        </div>
      </nav>

      <MicNoticeGate />
    </div>
  );
}
