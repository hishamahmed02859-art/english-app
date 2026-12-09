import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useAuth } from '../contexts/AuthContext';
import { authApi } from '../lib/endpoints';

export function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();

  const changeLanguage = async (language: 'ar' | 'en') => {
    await i18n.changeLanguage(language);
    try {
      const { user: updated } = await authApi.update({ uiLanguage: language });
      setUser(updated);
    } catch {
      // the UI language is already applied locally; the server copy can catch up later
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t('profile.title')}</h1>

      <Card className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-sm font-semibold text-slate-500">{t('profile.name')}</span>
          <span className="font-bold text-slate-800">{user.name}</span>
        </div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-sm font-semibold text-slate-500">{t('profile.email')}</span>
          <span className="font-semibold text-slate-800" dir="ltr">
            {user.email}
          </span>
        </div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-sm font-semibold text-slate-500">{t('profile.level')}</span>
          <span className="font-bold text-brand-700">{user.currentLevel}</span>
        </div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-sm font-semibold text-slate-500">{t('profile.xp')}</span>
          <span className="font-bold text-slate-800">{user.xp}</span>
        </div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-sm font-semibold text-slate-500">{t('profile.streak')}</span>
          <span className="font-bold text-slate-800">
            {user.streakDays} {t('common.days')}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-500">{t('profile.memberSince')}</span>
          <span className="font-semibold text-slate-800" dir="ltr">
            {new Date(user.createdAt).toLocaleDateString()}
          </span>
        </div>
      </Card>

      <Card>
        <p className="label">{t('profile.language')}</p>
        <div className="flex gap-2">
          <Button variant={i18n.language === 'ar' ? 'primary' : 'secondary'} onClick={() => changeLanguage('ar')}>
            عربي
          </Button>
          <Button variant={i18n.language === 'en' ? 'primary' : 'secondary'} onClick={() => changeLanguage('en')}>
            English
          </Button>
        </div>
      </Card>

      <Button
        variant="danger"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        {t('profile.logout')}
      </Button>
    </div>
  );
}
