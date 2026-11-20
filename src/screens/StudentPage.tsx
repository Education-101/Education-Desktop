import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CircleSlash, Clock, DoorOpen, Pencil, Trash2, UserCheck } from 'lucide-react';
import Button from '../components/Button';
import MobileAccountBox from '../components/MobileAccountBox';
import StudentForm from '../components/StudentForm';
import { studentBody, studentDraft, StudentDraft } from '../utils/studentDraft';
import { EmailAddress, PhoneNumber } from '../components/ClassStudentsPanel';
import { useAppSelector } from '../redux/hooks';
import { useCanManage } from '../hooks/useCanManage';
import { RELATION_LABEL, StudentDetail } from '../types/studentTypes';
import { AttendanceRow, LessonTime } from '../components/AttendanceRow';
import { t } from '../i18n';

const Stat: React.FC<{ icon: React.ElementType; label: string; value: number; tone: string }> = ({ icon: Icon, label, value, tone }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${tone}`}>
      <Icon className="w-5 h-5" />
    </div>
    <div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-600">{label}</p>
    </div>
  </div>
);

/** One student: contacts, app accounts, absences and times sent out of class. */
const StudentPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await window.api.getStudent(Number(id));
    if (!result.success) return setError(result.error);
    setError(null);
    setStudent(result.data);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (schoolId) window.api.getClasses(schoolId).then((r) => r.success && setClasses(r.data));
  }, [schoolId]);
  // another school picked in the header: this student isn't in it
  useEffect(() => {
    if (student && schoolId && student.schoolId !== schoolId) navigate('/students');
  }, [student, schoolId, navigate]);

  const save = async (draft: StudentDraft) => {
    const result = await window.api.updateStudent(Number(id), studentBody(draft, true));
    if (!result.success) return setError(result.error);
    setEditing(false);
    await load();
  };

  const remove = async () => {
    if (!student || !window.confirm(t('Delete {name}? Their contacts are deleted too.', { name: student.name }))) return;
    const result = await window.api.deleteStudent(student.id);
    if (!result.success) return setError(result.error);
    navigate('/students');
  };

  if (!student) {
    return (
      <div className="max-w-6xl mx-auto">
        {error ? (
          <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        ) : (
          <p className="text-gray-500">{t('Loading…')}</p>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <button onClick={() => navigate('/students')} className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1">
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> {t('Students')}
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{student.name}</h2>
          <p className="text-gray-600 mt-1 flex items-center gap-3">
            {student.class ? (
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium text-sm">{student.class.name}</span>
            ) : (
              <span className="text-amber-700 text-sm">{t('Not in a class yet')}</span>
            )}
            <PhoneNumber value={student.phone} />
          </p>
        </div>
        {canManage && !editing && (
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>
              {t('Edit')}
            </Button>
            <Button size="sm" variant="danger" icon={Trash2} onClick={remove}>
              {t('Delete')}
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {editing && (
        <StudentForm
          initial={studentDraft(student)}
          classes={classes}
          title={t('Edit {name}', { name: student.name })}
          onSave={save}
          onCancel={() => setEditing(false)}
        />
      )}

      <div className="grid grid-cols-4 gap-4">
        <Stat icon={CircleSlash} label={t('Absences')} value={student.totals.absent} tone="bg-red-50 text-red-600" />
        <Stat icon={Clock} label={t('Late arrivals')} value={student.totals.late} tone="bg-amber-50 text-amber-600" />
        <Stat icon={DoorOpen} label={t('Sent out of class')} value={student.totals.exclusions} tone="bg-orange-50 text-orange-600" />
        <Stat icon={UserCheck} label={t('Lessons present')} value={student.totals.present} tone="bg-emerald-50 text-emerald-600" />
      </div>

      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <header className="px-5 py-3 bg-gray-50 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">{t('Contacts and app accounts')}</h3>
          <p className="text-xs text-gray-600">{t('Parents get a notice in the app when their child is absent or sent out of class.')}</p>
        </header>
        <div className="grid grid-cols-2 gap-px bg-gray-100">
          <div className="bg-white p-4 space-y-1">
            <p className="text-xs font-semibold text-gray-500 uppercase">{t('Student')}</p>
            <p className="font-medium text-gray-900">{student.name}</p>
            <PhoneNumber value={student.phone} />
            <EmailAddress value={student.email} />
            <div className="pt-2">
              <MobileAccountBox
                account={student.account}
                email={student.email}
                where={t('student space')}
                canManage={canManage}
                onCreate={(login) => window.api.createStudentAccount(student.id, { login })}
                onRemove={() => window.api.deleteStudentAccount(student.id)}
                onChanged={load}
              />
            </div>
          </div>
          {student.guardians.map((g) => (
            <div key={g.id} className="bg-white p-4 space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase">{t(RELATION_LABEL[g.relation])}</p>
              <p className="font-medium text-gray-900">{g.name}</p>
              <PhoneNumber value={g.phone} />
              <EmailAddress value={g.email} />
              <div className="pt-2">
                <MobileAccountBox
                  account={g.account}
                  email={g.email}
                  where={t('parent space')}
                  canManage={canManage}
                  onCreate={(login) => window.api.createGuardianAccount(g.id, { login })}
                  onRemove={() => window.api.deleteGuardianAccount(g.id)}
                  onChanged={load}
                />
              </div>
            </div>
          ))}
          {student.guardians.length === 0 && (
            <div className="bg-white p-4 text-sm text-gray-500">{t('No parent or responsible person listed: edit the student to add them.')}</div>
          )}
        </div>
      </section>

      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <header className="px-5 py-3 bg-gray-50 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">{t('Sent out of class')}</h3>
        </header>
        {student.exclusions.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">{t('Never sent out of class.')}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {student.exclusions.map((x) => (
              <li key={x.id} className="px-5 py-3">
                <p className="text-sm text-gray-600">
                  <LessonTime of={x} /> · {x.subject?.name ?? '—'} · {x.teacher?.name ?? '—'}
                </p>
                <p className="text-gray-900 mt-0.5">{x.reason}</p>
                {x.note && <p className="text-sm text-gray-600">{x.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <header className="px-5 py-3 bg-gray-50 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">{t('Absences and late arrivals')}</h3>
        </header>
        {student.attendance.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">{t('No absences.')}</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-2 font-semibold text-start">{t('Lesson')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Subject')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Teacher')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Status')}</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {student.attendance.map((a) => (
                <AttendanceRow key={a.id} mark={a} canManage={canManage} onSaved={load} />
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};

export default StudentPage;
