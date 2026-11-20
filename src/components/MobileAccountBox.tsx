import React, { useState } from 'react';
import { Copy, KeyRound, Smartphone, Trash2, UserPlus } from 'lucide-react';
import { AccountResult, MobileAccount } from '../types/studentTypes';
import { shortDate, t } from '../i18n';

type Reply = { success: boolean; data?: AccountResult; error?: string };

/**
 * A mobile app account: create it, give it a new one-time password, or remove
 * it. The password is shown once, to hand to the person.
 */
const MobileAccountBox: React.FC<{
  account: MobileAccount | null;
  /** which app: "student space", "parent space", "teacher app" */
  where: string;
  /** what the sign-in name is when left empty */
  loginHint?: string;
  /** the person's email: written in as the sign-in name when creating the account */
  email?: string | null;
  canManage: boolean;
  /** create, or a new password */
  onCreate: (login?: string) => Promise<Reply>;
  onRemove: () => Promise<{ success: boolean; error?: string }>;
  onChanged: () => void;
}> = ({ account, where, loginHint, email, canManage, onCreate, onRemove, onChanged }) => {
  const [shown, setShown] = useState<AccountResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [login, setLogin] = useState('');
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(false);

  const create = async (name?: string) => {
    const result = await onCreate(name || undefined);
    if (!result.success || !result.data) return setError(result.error ?? t('Something went wrong'));
    setError(null);
    setAsking(false);
    setLogin('');
    setShown(result.data);
    onChanged();
  };

  const remove = async () => {
    if (!window.confirm(t('Remove this account? The person can no longer sign in to the {where}.', { where }))) return;
    const result = await onRemove();
    if (!result.success) return setError(result.error ?? t('Something went wrong'));
    setShown(null);
    onChanged();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* the text stays on screen to copy by hand */
    }
  };

  return (
    <div className="text-xs space-y-1.5">
      {account ? (
        <p className="flex items-center gap-1.5 text-gray-700">
          <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
          <span>
            {t('Sign-in name')}: <b dir="ltr">{account.login}</b>
          </span>
          <span className="text-gray-400">
            · {account.lastLoginAt ? t('last sign-in {date}', { date: shortDate(new Date(account.lastLoginAt)) }) : t('never signed in')}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-gray-400">
          <Smartphone className="w-3.5 h-3.5" /> {t('No account for the {where}', { where })}
        </p>
      )}

      {canManage && !asking && (
        <div className="flex flex-wrap gap-1.5">
          {account ? (
            <>
              <button onClick={() => create()} className="px-2 py-1 rounded-md bg-amber-50 text-amber-800 hover:bg-amber-100 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" /> {t('New password')}
              </button>
              <button onClick={remove} className="px-2 py-1 rounded-md bg-red-50 text-red-700 hover:bg-red-100 flex items-center gap-1">
                <Trash2 className="w-3.5 h-3.5" /> {t('Remove account')}
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setLogin(email ?? '');
                setAsking(true);
              }}
              className="px-2 py-1 rounded-md bg-emerald-50 text-emerald-800 hover:bg-emerald-100 flex items-center gap-1">
              <UserPlus className="w-3.5 h-3.5" /> {t('Create account')}
            </button>
          )}
        </div>
      )}

      {asking && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create(login.trim());
          }}
          className="flex flex-wrap items-center gap-1.5"
        >
          <input
            aria-label={t('Sign-in name')}
            dir="ltr"
            className="border border-gray-300 rounded-md px-2 py-1 text-xs w-44"
            placeholder={loginHint ?? t('Email or phone number (default)')}
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />
          <button type="submit" className="px-2 py-1 rounded-md bg-emerald-600 text-white hover:bg-emerald-700">
            {t('Create')}
          </button>
          <button type="button" onClick={() => setAsking(false)} className="px-2 py-1 rounded-md text-gray-600 hover:bg-gray-100">
            {t('Cancel')}
          </button>
        </form>
      )}

      {shown && (
        <div role="status" className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
          {shown.linked ? (
            <p className="text-emerald-900">
              {t('This parent already has an account: this child was added to it.')} {t('Sign-in name')}: <b dir="ltr">{shown.account.login}</b>
            </p>
          ) : (
            <>
              <p className="text-emerald-900">
                {t('Sign-in name')}: <b dir="ltr">{shown.account.login}</b> · {t('Password')}: <b dir="ltr" className="font-mono">{shown.password}</b>
                <button
                  aria-label={t('Copy')}
                  onClick={() => copy(`${shown.account.login} / ${shown.password}`)}
                  className="ms-2 inline-flex items-center gap-1 text-emerald-700 hover:underline"
                >
                  <Copy className="w-3 h-3" /> {copied ? t('Copied') : t('Copy')}
                </button>
              </p>
              {shown.email?.sent ? (
                <p className="text-emerald-800 font-medium">
                  {shown.email.via === 'smtp'
                    ? t('Sent by email to {to}.', { to: shown.email.to })
                    : t('Saved in the outbox for {to}: no mail server is set up yet, so give the details by hand too.', { to: shown.email.to })}{' '}
                  {t('The password is shown only once. They choose their own at the first sign-in.')}
                </p>
              ) : shown.email ? (
                <p className="text-red-700">
                  {t('The email to {to} could not be sent ({error}). Give these details by hand.', { to: shown.email.to, error: shown.email.error })}
                </p>
              ) : (
                <p className="text-emerald-800">{t('Give these to the person now: the password is shown only once. They choose their own at the first sign-in.')}</p>
              )}
            </>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </div>
  );
};

export default MobileAccountBox;
