import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import Button from './Button';
import StudentForm from './StudentForm';
import { emptyStudent, studentBody, studentDraft, StudentDraft } from '../utils/studentDraft';
import { useCanManage } from '../hooks/useCanManage';
import { SchoolClass } from '../types/managementTypes';
import { RELATION_LABEL, RELATIONS, Student } from '../types/studentTypes';
import { t, tn } from '../i18n';

/** A phone number, kept left-to-right in Arabic. */
export const PhoneNumber: React.FC<{ value: string | null }> = ({ value }) =>
  value ? (
    <span dir="ltr" className="inline-flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap">
      <Phone className="w-3 h-3" />
      {value}
    </span>
  ) : null;

/** An email address, kept left-to-right in Arabic. */
export const EmailAddress: React.FC<{ value: string | null }> = ({ value }) =>
  value ? (
    <span dir="ltr" className="flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap">
      <Mail className="w-3 h-3" />
      {value}
    </span>
  ) : null;

/** The students of one class, with their father, mother and other responsible person. */
const ClassStudentsPanel: React.FC<{ cls: SchoolClass; onChanged: () => void }> = ({ cls, onChanged }) => {
  const canManage = useCanManage();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  // the student being edited (null id = a new one)
  const [editing, setEditing] = useState<{ id: number | null; draft: StudentDraft } | null>(null);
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

  const save = async (draft: StudentDraft) => {
    if (!editing) return;
    const body = studentBody(draft, false);
    const result = editing.id === null ? await window.api.createStudent(cls.id, body) : await window.api.updateStudent(editing.id, body);
    if (!result.success) return setError(result.error);
    setError(null);
    setEditing(null);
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

  if (loading) return <p className="text-sm text-gray-500 p-4">{t('Loading…')}</p>;

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {t('{listed} of {total} students listed', { listed: students.length, total: cls.studentCount })}
        </p>
        {canManage && !editing && (
          <Button size="sm" icon={Plus} onClick={() => setEditing({ id: null, draft: emptyStudent(cls.id) })}>
            {t('Add student')}
          </Button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {editing && (
        <StudentForm
          key={editing.id ?? 'new'}
          initial={editing.draft}
          title={editing.id === null ? t('New student') : t('Edit {name}', { name: editing.draft.name })}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      {students.length === 0 ? (
        !editing && <p className="text-sm text-gray-500">{t('No students listed yet.')}</p>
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
                    <button onClick={() => navigate(`/students/${s.id}`)} className="font-medium text-gray-900 hover:text-indigo-700 hover:underline text-start">
                      {s.name}
                    </button>
                    <div>
                      <PhoneNumber value={s.phone} />
                    </div>
                    <EmailAddress value={s.email} />
                  </td>
                  {RELATIONS.map((r) => {
                    const g = s.guardians.find((x) => x.relation === r);
                    return (
                      <td key={r} className="px-3 py-2">
                        {g ? (
                          <>
                            <p className="text-gray-800">{g.name}</p>
                            <PhoneNumber value={g.phone} />
                            <EmailAddress value={g.email} />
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
                        <button aria-label={t('Edit {name}', { name: s.name })} onClick={() => setEditing({ id: s.id, draft: studentDraft(s) })} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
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
      {students.length > 0 && <p className="text-xs text-gray-500">{tn(students.length, '{n} student', '{n} students')}</p>}
    </div>
  );
};

export default ClassStudentsPanel;
