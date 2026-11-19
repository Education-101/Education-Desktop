import React, { useState } from 'react';
import { BookOpen, KeyRound, LogIn, ShieldCheck } from 'lucide-react';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { login, setupSuperAdmin } from '../../api/auth';
import { LanguageSelect, t } from '../../i18n';

const AuthCard: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-6">
    <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
          <BookOpen className="w-7 h-7 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="text-sm text-gray-500">{subtitle}</p>
        </div>
        <LanguageSelect className="ms-auto border border-gray-300 rounded-lg px-2 py-1 text-sm bg-white" />
      </div>
      {children}
    </div>
  </div>
);

const ErrorText: React.FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
      {message}
    </div>
  ) : null;

// Development only (npm run dev): start with the demo owner's sign-in filled in.
// A built app never contains or remembers a password.
const DEMO_SIGN_IN = import.meta.env.DEV ? { email: 'owner@demo.school', password: 'demo-password' } : null;
const LAST_EMAIL_KEY = 'lastSignInEmail';

const lastEmail = () => {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY);
  } catch {
    return null;
  }
};

export const LoginScreen: React.FC = () => {
  const dispatch = useAppDispatch();
  const { submitting, error } = useAppSelector((s) => s.auth);
  const [email, setEmail] = useState(() => lastEmail() ?? DEMO_SIGN_IN?.email ?? '');
  const [password, setPassword] = useState(DEMO_SIGN_IN?.password ?? '');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(LAST_EMAIL_KEY, email.trim());
    } catch {
      // storage unavailable: just don't remember it
    }
    dispatch(login({ email, password }));
  };

  return (
    <AuthCard title={t('Sign in')} subtitle="EduManage">
      <form onSubmit={submit} className="space-y-5">
        <ErrorText message={error} />
        <FormInput
          label={t('Email')}
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <FormInput
          label={t('Password')}
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button
          type="submit"
          fullWidth
          icon={LogIn}
          loading={submitting}
          disabled={submitting || !email || !password}
        >
          {t('Sign in')}
        </Button>
      </form>
    </AuthCard>
  );
};

export const SetupScreen: React.FC = () => {
  const dispatch = useAppDispatch();
  const { submitting, error } = useAppSelector((s) => s.auth);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [localError, setLocalError] = useState<string | null>(null);

  const change = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) return setLocalError(t('Password must be at least 8 characters'));
    if (form.password !== form.confirm) return setLocalError(t('Passwords do not match'));
    setLocalError(null);
    dispatch(setupSuperAdmin({ name: form.name, email: form.email, password: form.password }));
  };

  return (
    <AuthCard title={t('Welcome')} subtitle={t('Create the super admin account')}>
      <p className="text-sm text-gray-600 mb-5 flex gap-2">
        <ShieldCheck className="w-5 h-5 text-indigo-600 flex-shrink-0" />
        {t('This account controls every school and decides who else can sign in. You can only do this once.')}
      </p>
      <form onSubmit={submit} className="space-y-5">
        <ErrorText message={localError ?? error} />
        <FormInput label={t('Your name')} name="name" value={form.name} onChange={change} required />
        <FormInput label={t('Email')} name="email" type="email" value={form.email} onChange={change} required />
        <FormInput label={t('Password')} name="password" type="password" value={form.password} onChange={change} required />
        <FormInput label={t('Confirm password')} name="confirm" type="password" value={form.confirm} onChange={change} required />
        <Button
          type="submit"
          fullWidth
          icon={KeyRound}
          loading={submitting}
          disabled={submitting || !form.name || !form.email || !form.password}
        >
          {t('Create super admin')}
        </Button>
      </form>
    </AuthCard>
  );
};

export const UnreachableScreen: React.FC<{ message: string | null; onRetry: () => void }> = ({
  message,
  onRetry,
}) => (
  <AuthCard title={t("Can't connect")} subtitle={t('EduManage server')}>
    <div className="space-y-5">
      <ErrorText message={message} />
      <Button fullWidth onClick={onRetry}>
        {t('Try again')}
      </Button>
    </div>
  </AuthCard>
);
