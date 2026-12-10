import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import { apiErrorMessage, deleteData, postData } from '../lib/api';
import { authApi } from '../lib/endpoints';
import { useAuth } from '../contexts/AuthContext';

/**
 * Name, email, password and account deletion. Deletion needs the password and the
 * word DELETE typed out, and the confirmation names everything that disappears,
 * because none of it comes back.
 */
export function AccountCard() {
  const { t } = useTranslation();
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [emailPassword, setEmailPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteWord, setDeleteWord] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  if (!user) return null;

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy('');
    }
  };

  return (
    <Card className="space-y-5">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
        <ShieldCheck size={16} /> {t('account.title')}
      </h2>

      {notice ? <p className="rounded-xl bg-green-50 p-3 text-xs font-semibold text-green-800">{notice}</p> : null}
      {error ? <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</p> : null}

      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-600">{t('account.nameSection')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-56 flex-1">
            <Input label={t('account.name')} name="account-name" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <Button
            loading={busy === 'name'}
            onClick={() =>
              run('name', async () => {
                await authApi.update({ name: name.trim() });
                await refresh();
                setNotice(t('account.nameSaved'));
              })
            }
            disabled={name.trim().length < 2 || name.trim() === user.name}
          >
            {t('common.save')}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-600">{t('account.emailSection')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-56 flex-1">
            <Input label={t('auth.email')} name="account-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="min-w-40">
            <Input
              label={t('account.currentPassword')}
              name="account-email-password"
              type="password"
              value={emailPassword}
              onChange={(event) => setEmailPassword(event.target.value)}
            />
          </div>
          <Button
            loading={busy === 'email'}
            onClick={() =>
              run('email', async () => {
                await postData('/auth/me/email', { email: email.trim(), password: emailPassword });
                await refresh();
                setEmailPassword('');
                setNotice(t('account.emailChanged'));
              })
            }
            disabled={email.trim().length < 5 || emailPassword.length === 0}
          >
            {t('account.changeEmail')}
          </Button>
        </div>
        <p className="text-xs text-slate-500">{t('account.emailHint')}</p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold text-slate-600">{t('account.passwordSection')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-40">
            <Input
              label={t('account.currentPassword')}
              name="account-current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </div>
          <div className="min-w-40">
            <Input
              label={t('auth.newPassword')}
              name="account-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </div>
          <Button
            loading={busy === 'password'}
            onClick={() =>
              run('password', async () => {
                await postData('/auth/me/password', { currentPassword, newPassword });
                setCurrentPassword('');
                setNewPassword('');
                setNotice(t('account.passwordChanged'));
              })
            }
            disabled={currentPassword.length === 0 || newPassword.length < 8}
          >
            {t('account.changePassword')}
          </Button>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-red-100 bg-red-50/50 p-3">
        <p className="text-xs font-bold text-red-800">{t('account.deleteSection')}</p>
        <p className="text-xs leading-relaxed text-red-900">{t('account.deleteBody')}</p>
        {confirmingDelete ? (
          <div className="space-y-2">
            <p className="text-xs leading-relaxed text-red-900">{t('account.deleteBody')}</p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-40">
                <Input
                  label={t('account.currentPassword')}
                  name="account-delete-password"
                  type="password"
                  value={deletePassword}
                  onChange={(event) => setDeletePassword(event.target.value)}
                />
              </div>
              <div className="min-w-40">
                <Input
                  label={t('account.deleteWord')}
                  name="account-delete-word"
                  value={deleteWord}
                  onChange={(event) => setDeleteWord(event.target.value)}
                />
              </div>
              <Button
                variant="danger"
                loading={busy === 'delete'}
                onClick={() =>
                  run('delete', async () => {
                    await deleteData('/auth/me', { password: deletePassword, confirm: 'DELETE' });
                    logout();
                    navigate('/login', { replace: true });
                  })
                }
                disabled={deletePassword.length === 0 || deleteWord !== 'DELETE'}
              >
                {t('account.deleteButton')}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => setConfirmingDelete(true)}>
            {t('account.deleteSection')}
          </Button>
        )}
      </div>
    </Card>
  );
}
