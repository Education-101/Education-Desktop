import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, ShieldCheck, Trash2, UserCog, X } from 'lucide-react';
import FormInput from '../../components/FormInput';
import Button from '../../components/Button';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchSchool } from '../../api/school';
import { ManagedUser, Role, SchoolAccessLevel } from '../../types/authTypes';
import { errorMessage } from '../../utils/errors';
import { locale, t } from '../../i18n';

type AccessChoice = SchoolAccessLevel | 'NONE';

interface FormState {
  id: number | null; // null = new user
  name: string;
  email: string;
  password: string;
  role: Role;
  isActive: boolean;
  access: Record<number, AccessChoice>; // schoolId → access
}

const emptyForm: FormState = {
  id: null,
  name: '',
  email: '',
  password: '',
  role: 'ADMIN',
  isActive: true,
  access: {},
};

const toForm = (u: ManagedUser): FormState => ({
  id: u.id,
  name: u.name,
  email: u.email,
  password: '',
  role: u.role,
  isActive: u.isActive,
  access: Object.fromEntries(u.schools.map((s) => [s.school.id, s.access])),
});

const roleLabel: Record<Role, string> = { SUPER_ADMIN: 'Super admin', ADMIN: 'Admin' }; // shown with t()

const UsersPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const me = useAppSelector((s) => s.auth.user);
  const schools = useAppSelector((s) => s.school.schools);

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const result = await window.api.getUsers();
    if (result.success) setUsers(result.data);
    else setError(result.error);
  }, []);

  useEffect(() => {
    load();
    // the access editor lists every school; make sure that list is current
    dispatch(fetchSchool());
  }, [load, dispatch]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f));

  const save = async () => {
    if (!form) return;
    setSaving(true);
    setError(null);
    const schoolAccess = Object.entries(form.access)
      .filter(([, a]) => a !== 'NONE')
      .map(([schoolId, access]) => ({
        schoolId: Number(schoolId),
        access: access as SchoolAccessLevel,
      }));
    try {
      if (form.id === null) {
        const result = await window.api.createUser({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          schools: schoolAccess,
        });
        if (!result.success) throw new Error(result.error);
      } else {
        const updated = await window.api.updateUser(form.id, {
          name: form.name,
          email: form.email,
          role: form.role,
          isActive: form.isActive,
          ...(form.password ? { password: form.password } : {}),
        });
        if (!updated.success) throw new Error(updated.error);
        const access = await window.api.setUserSchools(form.id, schoolAccess);
        if (!access.success) throw new Error(access.error);
      }
      setForm(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (user: ManagedUser) => {
    if (!window.confirm(t('Delete {name}? They will no longer be able to sign in.', { name: user.name }))) return;
    const result = await window.api.deleteUser(user.id);
    if (result.success) await load();
    else setError(result.error);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t('Users')}</h2>
          <p className="text-gray-600 mt-1">{t('Who can sign in, and which schools they can see.')}</p>
        </div>
        <Button icon={Plus} onClick={() => setForm(emptyForm)}>
          {t('Add user')}
        </Button>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {form && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <UserCog className="w-5 h-5 text-indigo-600" />
            {form.id === null ? t('New user') : t('Edit {name}', { name: form.name })}
          </h3>
          <div className="grid grid-cols-2 gap-5">
            <FormInput label={t('Name')} name="name" value={form.name} onChange={(e) => setField('name', e.target.value)} required />
            <FormInput label={t('Email')} name="email" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} required />
            <FormInput
              label={form.id === null ? t('Password') : t('New password')}
              name="password"
              type="password"
              value={form.password}
              placeholder={form.id === null ? t('At least 8 characters') : t('Leave empty to keep the current one')}
              onChange={(e) => setField('password', e.target.value)}
              required={form.id === null}
              optional={form.id !== null}
            />
            <label className="block">
              <span className="block text-sm font-semibold text-gray-700 mb-2">{t('Role')}</span>
              <select
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg"
                value={form.role}
                onChange={(e) => setField('role', e.target.value as Role)}
                disabled={form.id === me?.id}
              >
                <option value="ADMIN">{t('Admin — only the schools below')}</option>
                <option value="SUPER_ADMIN">{t('Super admin — everything')}</option>
              </select>
            </label>
          </div>

          {form.id !== null && form.id !== me?.id && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setField('isActive', e.target.checked)}
              />
              {t('Account active (unchecking signs them out everywhere)')}
            </label>
          )}

          {form.role === 'ADMIN' ? (
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-2">{t('School access')}</p>
              {schools.length === 0 && <p className="text-sm text-gray-500">{t('No schools yet.')}</p>}
              <div className="grid grid-cols-2 gap-3">
                {schools.map((school) => (
                  <div key={school.id} className="flex items-center justify-between border border-gray-200 rounded-lg px-4 py-2">
                    <span className="font-medium text-gray-900">{school.name}</span>
                    <select
                      aria-label={t('Access to {school}', { school: school.name })}
                      className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                      value={form.access[school.id] ?? 'NONE'}
                      onChange={(e) =>
                        setField('access', { ...form.access, [school.id]: e.target.value as AccessChoice })
                      }
                    >
                      <option value="NONE">{t('No access')}</option>
                      <option value="VIEW">{t('View only')}</option>
                      <option value="MANAGE">{t('Manage')}</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              {t('Super admins can see and manage every school and every user.')}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button icon={Save} onClick={save} loading={saving} disabled={saving || !form.name || !form.email || (form.id === null && !form.password)}>
              {t('Save')}
            </Button>
            <Button variant="outline" icon={X} onClick={() => setForm(null)} disabled={saving}>
              {t('Cancel')}
            </Button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-start text-gray-600">
            <tr>
              <th className="px-6 py-3 font-semibold">{t('Name')}</th>
              <th className="px-6 py-3 font-semibold">{t('Role')}</th>
              <th className="px-6 py-3 font-semibold">{t('Schools')}</th>
              <th className="px-6 py-3 font-semibold">{t('Last sign-in')}</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id} className={u.isActive ? '' : 'opacity-50'}>
                <td className="px-6 py-4">
                  <p className="font-medium text-gray-900">
                    {u.name} {u.id === me?.id && <span className="text-xs text-gray-500">(you)</span>}
                  </p>
                  <p className="text-gray-500">{u.email}</p>
                  {!u.isActive && <p className="text-xs text-red-600">{t('Deactivated')}</p>}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.role === 'SUPER_ADMIN' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-700'}`}>
                    {t(roleLabel[u.role])}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {u.role === 'SUPER_ADMIN' ? (
                    <span className="text-gray-500">{t('All schools')}</span>
                  ) : u.schools.length === 0 ? (
                    <span className="text-gray-400">{t('None')}</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {u.schools.map((s) => (
                        <span key={s.school.id} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">
                          {s.school.name} · {s.access === 'MANAGE' ? t('manage') : t('view')}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 text-gray-500">
                  {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString(locale()) : t('Never')}
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2 justify-end">
                    <button aria-label={t('Edit {name}', { name: u.name })} className="p-2 text-gray-500 hover:text-blue-600" onClick={() => setForm(toForm(u))}>
                      <Pencil className="w-4 h-4" />
                    </button>
                    {u.id !== me?.id && (
                      <button aria-label={t('Delete {name}', { name: u.name })} className="p-2 text-gray-500 hover:text-red-600" onClick={() => remove(u)}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsersPage;
