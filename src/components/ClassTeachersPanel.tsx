import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { useAppSelector } from '../redux/hooks';
import { useClassSubject } from '../hooks/useClassSubject';
import { useCanManage } from '../hooks/useCanManage';
import { SchoolClass } from '../types/managementTypes';
import { Teacher } from '../types/teacherType';
import { t } from '../i18n';

interface Assignment {
  teacherId: number;
  subjectId: number;
  teacher: { id: number; name: string };
}

/** Who teaches each of this class's subjects. */
const ClassTeachersPanel: React.FC<{ cls: SchoolClass; onChanged: () => void }> = ({
  cls,
  onChanged,
}) => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const { classSubjects, loading } = useClassSubject(cls.id);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [choice, setChoice] = useState<Record<number, number>>({}); // subjectId → teacherId
  const [error, setError] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    const result = await window.api.getClassTeachers(cls.id);
    if (result.success) setAssignments(result.data);
    else setError(result.error);
  }, [cls.id]);

  useEffect(() => {
    loadAssignments();
    if (!schoolId) return;
    window.api
      .getAllTeachers({ schoolId, page: 1, pageSize: 1000, search: '' })
      .then((result) => result.success && setTeachers(result.data));
  }, [loadAssignments, schoolId]);

  const run = async (action: Promise<{ success: boolean; error?: string }>) => {
    const result = await action;
    if (!result.success) return setError(result.error ?? 'Something went wrong');
    setError(null);
    await loadAssignments();
    onChanged();
  };

  if (loading) return <p className="text-sm text-gray-500 p-4">{t("Loading…")}</p>;
  if (classSubjects.length === 0) {
    return (
      <p className="text-sm text-gray-500 p-4">
        {t("This class's level has no subjects yet. Add them on the Levels page.")}
      </p>
    );
  }

  return (
    <div className="p-4 space-y-3">
      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}
      {classSubjects.map((cs) => {
        const assigned = assignments.filter((a) => a.subjectId === cs.subjectId);
        const qualified = teachers.filter(
          (t) =>
            t.subjects?.some((ts) => ts.subjectId === cs.subjectId) &&
            !assigned.some((a) => a.teacherId === t.id),
        );
        return (
          <div key={cs.subjectId} className="flex items-center gap-3 border border-gray-200 rounded-lg px-4 py-2">
            <div className="w-40">
              <p className="font-medium text-gray-900">{cs.subject.name}</p>
              <p className="text-xs text-gray-500">{t("{n} h/week", { n: cs.hoursPerWeek })}</p>
            </div>
            <div className="flex-1 flex flex-wrap gap-2">
              {assigned.length === 0 && <span className="text-sm text-amber-700">{t("No teacher")}</span>}
              {assigned.map((a) => (
                <span key={a.teacherId} className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-sm">
                  {a.teacher.name}
                  {canManage && (
                    <button
                      aria-label={t("Remove {teacher} from {subject}", { teacher: a.teacher.name, subject: cs.subject.name })}
                      onClick={() =>
                        run(
                          window.api.unassignClassFromTeacher({
                            teacherId: a.teacherId,
                            classId: cls.id,
                            subjectId: cs.subjectId,
                          }),
                        )
                      }
                      className="hover:text-red-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {canManage && (
              <div className="flex items-center gap-2">
                <select
                  aria-label={t("Teacher for {subject}", { subject: cs.subject.name })}
                  className="border border-gray-300 rounded-md px-2 py-1.5 text-sm"
                  value={choice[cs.subjectId] ?? ''}
                  onChange={(e) => setChoice({ ...choice, [cs.subjectId]: Number(e.target.value) })}
                >
                  <option value="">
                    {qualified.length ? t('Choose a teacher…') : t('No other qualified teacher')}
                  </option>
                  {qualified.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button
                  aria-label={t("Assign teacher for {subject}", { subject: cs.subject.name })}
                  disabled={!choice[cs.subjectId]}
                  onClick={() =>
                    run(
                      window.api.assignClassToTeacher({
                        teacherId: choice[cs.subjectId],
                        classId: cls.id,
                        subjectId: cs.subjectId,
                      }),
                    ).then(() => setChoice({ ...choice, [cs.subjectId]: 0 }))
                  }
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg disabled:opacity-40"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ClassTeachersPanel;
