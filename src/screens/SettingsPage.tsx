import React, { useState } from "react";
import { KeyRound, Settings } from "lucide-react";
import FormInput from "../components/FormInput";
import Button from "../components/Button";
import { useAppSelector } from "../redux/hooks";
import { LanguageSelect, t } from '../i18n';

const SettingsPage: React.FC = () => {
  const user = useAppSelector((s) => s.auth.user);
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const change = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.next !== form.confirm) {
      return setMessage({ ok: false, text: t('New passwords do not match') });
    }
    setSaving(true);
    const result = await window.api.changePassword({
      currentPassword: form.current,
      newPassword: form.next,
    });
    setSaving(false);
    if (result.success) {
      setForm({ current: "", next: "", confirm: "" });
      setMessage({ ok: true, text: t('Password changed. Your other devices were signed out.') });
    } else {
      setMessage({ ok: false, text: result.error });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
          <Settings className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t('Settings')}</h2>
          <p className="text-gray-600">
            {t('Signed in as {name} ({email})', { name: user?.name ?? '', email: user?.email ?? '' })}
          </p>
        </div>
      </div>

      <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-3">
        <h3 className="text-lg font-bold text-gray-900">{t('Language')}</h3>
        <p className="text-sm text-gray-600">{t('The language of every screen, and of the messages from the server.')}</p>
        <LanguageSelect />
      </section>

      <form
        onSubmit={submit}
        className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5"
      >
        <h3 className="text-lg font-bold text-gray-900">{t('Change password')}</h3>
        {message && (
          <div
            role="status"
            className={`p-3 rounded-lg text-sm border ${
              message.ok
                ? "bg-green-50 border-green-200 text-green-700"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}
        <FormInput label={t('Current password')} name="current" type="password" value={form.current} onChange={change} required />
        <FormInput label={t('New password')} name="next" type="password" value={form.next} onChange={change} placeholder={t('At least 8 characters')} required />
        <FormInput label={t('Confirm new password')} name="confirm" type="password" value={form.confirm} onChange={change} required />
        <Button
          type="submit"
          icon={KeyRound}
          loading={saving}
          disabled={saving || !form.current || !form.next}
        >
          {t('Change password')}
        </Button>
      </form>
    </div>
  );
};

export default SettingsPage;
