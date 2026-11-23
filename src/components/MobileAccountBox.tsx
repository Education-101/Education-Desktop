import React, { useState } from 'react';
import { Copy, Eye, KeyRound, Loader2, Mail, Smartphone, Trash2, UserPlus } from 'lucide-react';
import { AccountResult, MobileAccount } from '../types/studentTypes';
import { shortDate, t } from '../i18n';

type Reply = { success: boolean; data?: AccountResult; error?: string };

/**
 * A mobile app account: create it, give it a new one-time password, or remove
 * it. The password goes to the person by email and is not shown here; only
 * when no email went out can the admin reveal it, to hand it over.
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
  const [reveal, setReveal] = useState(false);
  // what is being done right now: every button waits for it (no double clicks)
  const [busy, setBusy] = useState<'create' | 'password' | 'remove' | null>(null);

  const create = async (name: string | undefined, kind: 'create' | 'password') => {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      const result = await onCreate(name || undefined);
      if (!result.success || !result.data) return setError(result.error ?? t('Something went wrong'));
      setAsking(false);
      setLogin('');
      setReveal(false);
      setShown(result.data);
      onChanged();
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (busy || !window.confirm(t('Remove this account? The person can no longer sign in to the {where}.', { where }))) return;
    setBusy('remove');
    try {
      const result = await onRemove();
      if (!result.success) return setError(result.error ?? t('Something went wrong'));
      setShown(null);
      onChanged();
    } finally {
      setBusy(null);
    }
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

  const spinner = <Loader2 className="w-3.5 h-3.5 animate-spin" />;
  const button = 'px-2 py-1 rounded-md flex items-center gap-1 disabled:opacity-60 disabled:cursor-wait';
  const emailedTo = shown?.email?.sent && shown.email.via !== 'outbox' ? shown.email.to : null;

  return (
    <div className="text-xs space-y-1.5" aria-busy={busy !== null}>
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
              <button
                onClick={() => create(undefined, 'password')}
                disabled={busy !== null}
                className={`${button} bg-amber-50 text-amber-800 hover:bg-amber-100`}
              >
                {busy === 'password' ? spinner : <KeyRound className="w-3.5 h-3.5" />}
                {busy === 'password' ? t('Sending…') : t('New password')}
              </button>
              <button onClick={remove} disabled={busy !== null} className={`${button} bg-red-50 text-red-700 hover:bg-red-100`}>
                {busy === 'remove' ? spinner : <Trash2 className="w-3.5 h-3.5" />} {t('Remove account')}
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setLogin(email ?? '');
                setAsking(true);
              }}
              disabled={busy !== null}
              className={`${button} bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}
            >
              <UserPlus className="w-3.5 h-3.5" /> {t('Create account')}
            </button>
          )}
        </div>
      )}

      {asking && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create(login.trim(), 'create');
          }}
          className="flex flex-wrap items-center gap-1.5"
        >
          <input
            aria-label={t('Sign-in name')}
            dir="ltr"
            className="border border-gray-300 rounded-md px-2 py-1 text-xs w-52"
            placeholder={loginHint ?? t('Email or phone number (default)')}
            value={login}
            disabled={busy !== null}
            onChange={(e) => setLogin(e.target.value)}
          />
          <button type="submit" disabled={busy !== null} className={`${button} bg-emerald-600 text-white hover:bg-emerald-700`}>
            {busy === 'create' && spinner}
            {busy === 'create' ? t('Creating…') : t('Create')}
          </button>
          <button type="button" disabled={busy !== null} onClick={() => setAsking(false)} className={`${button} text-gray-600 hover:bg-gray-100`}>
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
          ) : emailedTo ? (
            <p className="text-emerald-900 flex items-start gap-1.5">
              <Mail className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                {t('The sign-in name and password were sent by email to {to}. They choose their own password at the first sign-in.', { to: emailedTo })}
              </span>
            </p>
          ) : (
            <>
              <p className="text-emerald-900">
                {t('Sign-in name')}: <b dir="ltr">{shown.account.login}</b> ·{' '}
                {reveal && shown.password ? (
                  <>
                    {t('Password')}: <b dir="ltr" className="font-mono">{shown.password}</b>
                    <button
                      aria-label={t('Copy')}
                      onClick={() => copy(`${shown.account.login} / ${shown.password}`)}
                      className="ms-2 inline-flex items-center gap-1 text-emerald-700 hover:underline"
                    >
                      <Copy className="w-3 h-3" /> {copied ? t('Copied') : t('Copy')}
                    </button>
                  </>
                ) : (
                  <button onClick={() => setReveal(true)} className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                    <Eye className="w-3 h-3" /> {t('Show password')}
                  </button>
                )}
              </p>
              <p className={shown.email && !shown.email.sent ? 'text-red-700' : 'text-emerald-800'}>
                {shown.email?.sent
                  ? t('Saved in the outbox for {to}: no mail server is set up yet, so give the details by hand too.', { to: shown.email.to })
                  : shown.email
                    ? t('The email to {to} could not be sent ({error}). Give these details by hand.', { to: shown.email.to, error: shown.email.error })
                    : t('No email on file: give the sign-in name and password to the person yourself. They choose their own at the first sign-in.')}
              </p>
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
