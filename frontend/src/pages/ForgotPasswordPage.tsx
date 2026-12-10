import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthShell } from '../components/AuthShell';
import { Button } from '../components/Button';
import { ErrorBanner } from '../components/ErrorBanner';
import { Input } from '../components/Input';
import { apiErrorMessage } from '../lib/api';
import { authApi } from '../lib/endpoints';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const requestCode = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const result = await authApi.forgotPassword(email.trim());
      setStep('code');
      setNotice(
        result.sent
          ? t('auth.resetCodeSent')
          : (result.message ?? t('auth.resetDeliveryUnavailable')),
      );
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  const reset = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.resetPassword({ email: email.trim(), code: code.trim(), password });
      setStep('done');
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
      {error ? <ErrorBanner message={error} /> : null}
      {notice ? <p className="mb-4 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">{notice}</p> : null}

      {step === 'email' ? (
        <form className="space-y-4" onSubmit={requestCode}>
          <Input
            label={t('auth.email')}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Button type="submit" className="w-full" size="lg" loading={loading}>
            {t('auth.sendResetCode')}
          </Button>
        </form>
      ) : null}

      {step === 'code' ? (
        <form className="space-y-4" onSubmit={reset}>
          <Input
            label={t('auth.code')}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <Input
            label={t('auth.newPassword')}
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button type="submit" className="w-full" size="lg" loading={loading}>
            {t('auth.resetPassword')}
          </Button>
          <button
            type="button"
            className="w-full text-center text-xs font-semibold text-brand-700"
            onClick={() => setStep('email')}
          >
            {t('auth.useAnotherEmail')}
          </button>
        </form>
      ) : null}

      {step === 'done' ? (
        <div className="space-y-4">
          <p className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">{t('auth.resetDone')}</p>
          <Link to="/login" className="block text-center text-sm font-bold text-brand-700">
            {t('auth.backToLogin')}
          </Link>
        </div>
      ) : null}
    </AuthShell>
  );
}
