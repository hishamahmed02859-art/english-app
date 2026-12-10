import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/Button';
import { ErrorBanner } from '../components/ErrorBanner';
import { Input } from '../components/Input';
import { useAuth } from '../contexts/AuthContext';
import { apiErrorMessage } from '../lib/api';
import { usePageMeta } from '../lib/usePageMeta';

export function RegisterPage() {
  const { t } = useTranslation();
  const { user, register, upgrade } = useAuth();
  usePageMeta(t('seo.registerTitle'), t('seo.registerDescription'), '/register');
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // A guest has a session too, but the register page is exactly where he needs to be.
    if (user && !user.isGuest) navigate(user.placementDone ? '/dashboard' : '/placement', { replace: true });
  }, [user, navigate]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: { name?: string; email?: string; password?: string } = {};
    if (name.trim().length < 2) nextErrors.name = t('auth.nameShort');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) nextErrors.email = t('auth.invalidEmail');
    if (password.length < 8) nextErrors.password = t('auth.passwordShort');
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setError('');
    setLoading(true);
    try {
      // A visitor who tried it as a guest keeps everything: this turns the guest
      // account into a real one instead of starting a second, empty account.
      if (user?.isGuest) await upgrade(name.trim(), email.trim(), password);
      else await register(name.trim(), email.trim(), password);
      navigate('/placement', { replace: true });
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      <form className="space-y-4" onSubmit={onSubmit}>
        {error ? <ErrorBanner message={error} /> : null}
        <Input
          label={t('auth.name')}
          name="name"
          required
          value={name}
          error={fieldErrors.name}
          onChange={(event) => setName(event.target.value)}
        />
        <Input
          label={t('auth.email')}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          error={fieldErrors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          label={t('auth.password')}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          error={fieldErrors.password}
          placeholder={t('auth.passwordHint')}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          {t('auth.register')}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-brand-700">
          {t('auth.signIn')}
        </Link>
      </p>
    </AuthShell>
  );
}
