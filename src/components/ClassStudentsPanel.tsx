import React, { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Phone, Plus, Trash2, X } from 'lucide-react';
import Button from './Button';
import { useCanManage } from '../hooks/useCanManage';
import { SchoolClass } from '../types/managementTypes';
import { t, tn } from '../i18n';

type Relation = 'FATHER' | 'MOTHER' | 'OTHER';
const RELATIONS: Relation[] = ['FATHER', 'MOTHER', 'OTHER'];
const RELATION_LABEL: Record<Relation, string> = { FATHER: 'Father', MOTHER: 'Mother', OTHER: 'Other responsible' }; // shown with t()

interface Student {
  id: number;
  name: string;
  phone: string | null;
  guardians: { id: number; relation: Relation; name: string; phone: string | null }[];
}

type Person = { name: string; phone: string };
type Draft = { id: number | null; name: string; phone: string; guardians: Record<Relation, Person> };

const emptyPerson: Person = { name: '', phone: '' };
const emptyDraft = (): Draft => ({
  id: null,
  name: '',
  phone: '',
  guardians: { FATHER: { ...emptyPerson }, MOTHER: { ...emptyPerson }, OTHER: { ...emptyPerson } },
});
const toDraft = (s: Student): Draft => {
  const draft = emptyDraft();
  for (const g of s.guardians) draft.guardians[g.relation] = { name: g.name, phone: g.phone ?? '' };
  return { ...draft, id: s.id, name: s.name, phone: s.phone ?? '' };
};
const input = 'border border-gray-300 rounded-lg px-3 py-2 text-sm w-full';

/** A phone number, kept left-to-right in Arabic. */
const PhoneNumber: React.FC<{ value: string | null }> = ({ value }) =>
  value ? (
    <span dir="ltr" className="inline-flex items-center gap-1 text-xs text-gray-600">
      <Phone className="w-3 h-3" />
      {value}
    </span>
  ) : null;

/** The students of one class, with their father, mother and other responsible person. */
const ClassStudentsPanel: React.FC<{ cls: SchoolClass; onChanged: () => void }> = ({ cls, onChanged }) => {
  const canManage = useCanManage();
  const [students, setStudents] = useState<Student[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const result = await window.api.getClassStudents(cls.id);
    setLoading(false);
    if (result.success) setStudents(result.data);
    else setError(result.error);
  }, [cls.id]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!draft) return;
    const body = {
      name: draft.name,
      phone: draft.phone || null,
      // a responsible person counts once a name or a phone is filled in
      guardians: RELATIONS.filter((r) => draft.guardians[r].name.trim() || draft.guardians[r].phone.trim()).map((relation) => ({
        relation,
        name: draft.guardians[relation].name,
        phone: draft.guardians[relation].phone || null,
      })),
    };
    const result = draft.id === null ? await window.api.createStudent(cls.id, body) : await window.api.updateStudent(draft.id, body);
    if (!result.success) return setError(result.error);
    setError(null);
    setDraft(null);
    await load();
    onChanged();
  };

  const remove = async (s: Student) => {
    if (!window.confirm(t('Delete {name}? Their contacts are deleted too.', { name: s.name }))) return;
    const result = await window.api.deleteStudent(s.id);
    if (!result.success) return setError(result.error);
    await load();
    onChanged();
  };

  const setGuardian = (relation: Relation, change: Partial<Person>) =>
    draft && setDraft({ ...draft, guardians: { ...draft.guardians, [relation]: { ...draft.guardians[relation], ...change } } });

  if (loading) return <p className="text-sm text-gray-500 p-4">{t('Loading…')}</p>;

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {t('{listed} of {total} students listed', { listed: students.length, total: cls.studentCount })}
        </p>
        {canManage && !draft && (
          <Button size="sm" icon={Plus} onClick={() => setDraft(emptyDraft())}>
            {t('Add student')}
          </Button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="bg-white border border-gray-200 rounded-lg p-4 space-y-3"
        >
          <h4 className="font-semibold text-gray-900">{draft.id === null ? t('New student') : t('Edit {name}', { name: draft.name })}</h4>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t('Full name')} *</span>
              <input name="studentName" className={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t('Phone')}</span>
              <input name="studentPhone" type="tel" dir="ltr" className={input} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
            </label>
          </div>
          {RELATIONS.map((relation) => (
            <fieldset key={relation} className="grid grid-cols-2 gap-3">
              <legend className="text-sm font-semibold text-gray-700 mb-1 col-span-2">{t(RELATION_LABEL[relation])}</legend>
              <input
                name={`${relation.toLowerCase()}Name`}
                aria-label={t('{who}: full name', { who: t(RELATION_LABEL[relation]) })}
                placeholder={t('Full name')}
                className={input}
                value={draft.guardians[relation].name}
                onChange={(e) => setGuardian(relation, { name: e.target.value })}
              />
              <input
                name={`${relation.toLowerCase()}Phone`}
                aria-label={t('{who}: phone', { who: t(RELATION_LABEL[relation]) })}
                placeholder={t('Phone')}
                type="tel"
                dir="ltr"
                className={input}
                value={draft.guardians[relation].phone}
                onChange={(e) => setGuardian(relation, { phone: e.target.value })}
              />
            </fieldset>
          ))}
          <div className="flex gap-2">
            <Button type="submit" size="sm" icon={Check} disabled={!draft.name.trim()}>
              {t('Save')}
            </Button>
            <Button size="sm" variant="outline" icon={X} onClick={() => setDraft(null)}>
              {t('Cancel')}
            </Button>
          </div>
        </form>
      )}

      {students.length === 0 ? (
        !draft && <p className="text-sm text-gray-500">{t('No students listed yet.')}</p>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 text-start">
              <tr>
                <th className="px-3 py-2 font-semibold text-start">{t('Student')}</th>
                {RELATIONS.map((r) => (
                  <th key={r} className="px-3 py-2 font-semibold text-start">
                    {t(RELATION_LABEL[r])}
                  </th>
                ))}
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2">
                    <p className="font-medium text-gray-900">{s.name}</p>
                    <PhoneNumber value={s.phone} />
                  </td>
                  {RELATIONS.map((r) => {
                    const g = s.guardians.find((x) => x.relation === r);
                    return (
                      <td key={r} className="px-3 py-2">
                        {g ? (
                          <>
                            <p className="text-gray-800">{g.name}</p>
                            <PhoneNumber value={g.phone} />
                          </>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2">
                    {canManage && (
                      <div className="flex justify-end gap-1">
                        <button aria-label={t('Edit {name}', { name: s.name })} onClick={() => setDraft(toDraft(s))} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button aria-label={t('Delete {name}', { name: s.name })} onClick={() => remove(s)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {students.length > 0 && (
        <p className="text-xs text-gray-500">{tn(students.length, '{n} student', '{n} students')}</p>
      )}
    </div>
  );
};

export default ClassStudentsPanel;
