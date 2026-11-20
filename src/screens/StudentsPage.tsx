import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Contact, Pencil, Plus, Search, Smartphone, Trash2 } from 'lucide-react';
import Button from '../components/Button';
import Pagination from '../components/Pagination';
import StudentForm from '../components/StudentForm';
import StudentAccountsPanel from '../components/StudentAccountsPanel';
import { emptyStudent, studentBody, studentDraft, StudentDraft } from '../utils/studentDraft';
import { EmailAddress, PhoneNumber } from '../components/ClassStudentsPanel';
import { useAppSelector } from '../redux/hooks';
import { useCanManage } from '../hooks/useCanManage';
import { Student } from '../types/studentTypes';
import { t, tn } from '../i18n';

const PAGE_SIZE = 50;
const input = 'border border-gray-300 rounded-lg px-3 py-2 text-sm';

/** Everyone in the school: find a student, add one (in a class or not yet), open their page. */
const StudentsPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // the search, once typing pauses
  const [classFilter, setClassFilter] = useState<'' | 'none' | number>('');
  const [editing, setEditing] = useState<{ id: number | null; draft: StudentDraft } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // the student whose app accounts are open under their row
  const [accountsOf, setAccountsOf] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => setPage(1), [query, classFilter]);

  useEffect(() => {
    if (!schoolId) return;
    window.api.getClasses(schoolId).then((r) => r.success && setClasses(r.data));
  }, [schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const result = await window.api.getSchoolStudents(schoolId, {
      page,
      pageSize: PAGE_SIZE,
      search: query,
      ...(classFilter !== '' ? { classId: classFilter } : {}),
    });
    if (!result.success) return setError(result.error);
    setError(null);
    setStudents(result.data);
    setTotal(result.pagination.totalItems);
  }, [schoolId, page, query, classFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (draft: StudentDraft) => {
    if (!schoolId || !editing) return;
    const body = studentBody(draft, true);
    const result = editing.id === null ? await window.api.createSchoolStudent(schoolId, body) : await window.api.updateStudent(editing.id, body);
    if (!result.success) return setError(result.error);
    setEditing(null);
    await load();
  };

  const remove = async (s: Student) => {
    if (!window.confirm(t('Delete {name}? Their contacts are deleted too.', { name: s.name }))) return;
    const result = await window.api.deleteStudent(s.id);
    if (!result.success) return setError(result.error);
    await load();
  };

  const guardian = (s: Student, relation: 'FATHER' | 'MOTHER') => s.guardians.find((g) => g.relation === relation);
  const accounts = (s: Student) => (s.account ? 1 : 0) + s.guardians.filter((g) => g.account).length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t('Students')}</h2>
          <p className="text-gray-600 mt-1">{t('Every student of the school, with their parents and their app accounts.')}</p>
        </div>
        {canManage && !editing && (
          <Button icon={Plus} onClick={() => setEditing({ id: null, draft: emptyStudent(typeof classFilter === 'number' ? classFilter : null) })}>
            {t('Add student')}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-64">
          <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            aria-label={t('Search')}
            className={`${input} w-full ps-9`}
            placeholder={t('Name, parent, phone or email…')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label={t('Class')}
          className={input}
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value === '' || e.target.value === 'none' ? (e.target.value as '' | 'none') : Number(e.target.value))}
        >
          <option value="">{t('All classes')}</option>
          <option value="none">{t('Not in a class yet')}</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <p className="text-sm text-gray-600">{tn(total, '{n} student', '{n} students')}</p>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {editing && (
        <StudentForm
          key={editing.id ?? 'new'}
          initial={editing.draft}
          classes={classes}
          title={editing.id === null ? t('New student') : t('Edit {name}', { name: editing.draft.name })}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      {students.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">
          <Contact className="w-10 h-10 mx-auto text-gray-300 mb-2" />
          {query || classFilter !== '' ? t('No student matches.') : t('No students listed yet.')}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 font-semibold text-start">{t('Student')}</th>
                <th className="px-4 py-3 font-semibold text-start">{t('Class')}</th>
                <th className="px-4 py-3 font-semibold text-start">{t('Father')}</th>
                <th className="px-4 py-3 font-semibold text-start">{t('Mother')}</th>
                <th className="px-4 py-3 font-semibold text-center">{t('Absences')}</th>
                <th className="px-4 py-3 font-semibold text-center">{t('Sent out')}</th>
                <th className="px-4 py-3 font-semibold text-center">{t('App')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.map((s) => (
                <React.Fragment key={s.id}>
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-2.5">
                    <button onClick={() => navigate(`/students/${s.id}`)} className="font-medium text-gray-900 hover:text-indigo-700 hover:underline text-start">
                      {s.name}
                    </button>
                    <div>
                      <PhoneNumber value={s.phone} />
                    </div>
                    <EmailAddress value={s.email} />
                  </td>
                  <td className="px-4 py-2.5">
                    {s.class ? (
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium">{s.class.name}</span>
                    ) : (
                      <span className="text-amber-700 text-xs whitespace-nowrap">{t('Not in a class yet')}</span>
                    )}
                  </td>
                  {(['FATHER', 'MOTHER'] as const).map((r) => {
                    const g = guardian(s, r);
                    return (
                      <td key={r} className="px-4 py-2.5">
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
                  <td className="px-4 py-2.5 text-center">
                    <span className={s.absences ? 'font-semibold text-red-700' : 'text-gray-400'}>{s.absences}</span>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={s.exclusions ? 'font-semibold text-orange-700' : 'text-gray-400'}>{s.exclusions}</span>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <button
                      onClick={() => setAccountsOf(accountsOf === s.id ? null : s.id)}
                      aria-expanded={accountsOf === s.id}
                      aria-label={t('App accounts of {name}', { name: s.name })}
                      title={tn(accounts(s), '{n} app account', '{n} app accounts')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
                        accountsOf === s.id
                          ? 'bg-emerald-100 text-emerald-800'
                          : accounts(s)
                            ? 'text-emerald-700 hover:bg-emerald-50'
                            : 'text-emerald-600 hover:bg-emerald-50'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" /> {accounts(s)}
                    </button>
                  </td>
                  <td className="px-4 py-2.5">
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
                {accountsOf === s.id && (
                  <tr className="bg-emerald-50/40">
                    <td colSpan={8} className="px-4 py-3">
                      <StudentAccountsPanel student={s} canManage={canManage} onChanged={load} />
                    </td>
                  </tr>
                )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > PAGE_SIZE && <Pagination currentPage={page} totalPages={Math.ceil(total / PAGE_SIZE)} onPageChange={setPage} />}
    </div>
  );
};

export default StudentsPage;
