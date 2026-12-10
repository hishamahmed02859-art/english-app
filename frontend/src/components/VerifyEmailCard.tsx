import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MailCheck } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import { apiErrorMessage } from '../lib/api';
import { authApi } from '../lib/endpoints';
import { useAuth } from '../contexts/AuthContext';

/**
 * Asks for a code, then confirms it. When the server has no sender configured the
 * card says so plainly instead of leaving the learner waiting for a code that will
 * never arrive.
 */
export function VerifyEmailCard() {
  const { t } = useTranslation();
  const { user, refresh } = useAuth();
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user || user.emailVerified) return null;

  const request = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await authApi.requestVerify();
      setNotice(result.sent ? t('profile.verifyCodeSent') : (result.message ?? t('profile.verifyUnavailable')));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await authApi.confirmVerify(code.trim());
      setNotice(t('profile.verifyDone'));
      await refresh();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
        <MailCheck size={16} /> {t('profile.verifyTitle')}
      </h2>
      <p className="text-xs text-slate-500">{t('profile.verifyHint', { email: user.email })}</p>
      {notice ? <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">{notice}</p> : null}
      {error ? <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p> : null}
      <div className="flex flex-wrap items-end gap-2">
        <Button variant="secondary" onClick={request} loading={busy}>
          {t('profile.verifySend')}
        </Button>
        <div className="w-40">
          <Input
            label={t('auth.code')}
            name="verify-code"
            inputMode="numeric"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </div>
        <Button onClick={confirm} loading={busy} disabled={code.trim().length !== 6}>
          {t('profile.verifyConfirm')}
        </Button>
      </div>
    </Card>
  );
}
