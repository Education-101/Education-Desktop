import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleSlash, DoorOpen } from 'lucide-react';
import Pagination from '../components/Pagination';
import { AttendanceRow, LessonTime } from '../components/AttendanceRow';
import { refreshInbox } from '../utils/inbox';
import { useAppSelector } from '../redux/hooks';
import { useCanManage } from '../hooks/useCanManage';
import { AttendanceMark, Exclusion } from '../types/studentTypes';
import { t, tn } from '../i18n';

const PAGE_SIZE = 50;
const input = 'border border-gray-300 rounded-lg px-3 py-2 text-sm';
type Tab = 'exclusions' | 'absences';

/**
 * What teachers report about students: who was sent out of class and why,
 * and who was absent or late.
 */
const FeedbackPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('exclusions');
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [teachers, setTeachers] = useState<{ id: number; name: string }[]>([]);
  const [filters, setFilters] = useState({ classId: '', teacherId: '', from: '', to: '', status: '' });
  const [page, setPage] = useState(1);
  const [exclusions, setExclusions] = useState<Exclusion[]>([]);
  const [marks, setMarks] = useState<AttendanceMark[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!schoolId) return;
    window.api.getClasses(schoolId).then((r) => r.success && setClasses(r.data));
    window.api.getAllTeachers({ schoolId, page: 1, pageSize: 1000, search: '' }).then((r) => r.success && setTeachers(r.data));
  }, [schoolId]);
  useEffect(() => setPage(1), [filters, tab]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const query = {
      page,
      pageSize: PAGE_SIZE,
      ...(filters.classId ? { classId: Number(filters.classId) } : {}),
      ...(filters.teacherId ? { teacherId: Number(filters.teacherId) } : {}),
      ...(filters.from ? { from: filters.from } : {}),
      ...(filters.to ? { to: filters.to } : {}),
    };
    const result =
      tab === 'exclusions'
        ? await window.api.getExclusions(schoolId, query)
        : await window.api.getAttendance(schoolId, { ...query, ...(filters.status ? { status: filters.status as 'ABSENT' | 'LATE' } : {}) });
    if (!result.success) return setError(result.error);
    setError(null);
    setTotal(result.pagination.totalItems);
    if (tab === 'exclusions') {
      setExclusions(result.data);
      // seen now: the badge clears, the rows stay marked "new" until the next visit
      if (result.data.some((x: Exclusion) => !x.seenAt)) {
        await window.api.markExclusionsSeen(schoolId);
        refreshInbox();
      }
    } else setMarks(result.data);
  }, [schoolId, tab, filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key: keyof typeof filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters({ ...filters, [key]: e.target.value });

  const tabButton = (id: Tab, label: string, Icon: React.ElementType) => (
    <button
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
        tab === id ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
      }`}
    >
      <Icon className="w-4 h-4" /> {label}
    </button>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">{t('Student feedback')}</h2>
        <p className="text-gray-600 mt-1">{t('What teachers record in the teacher app: students sent out of class, absences and late arrivals.')}</p>
      </div>

      <div role="tablist" className="flex gap-2">
        {tabButton('exclusions', t('Sent out of class'), DoorOpen)}
        {tabButton('absences', t('Absences and late arrivals'), CircleSlash)}
      </div>

      <div className="flex flex-wrap items-end gap-3 bg-white rounded-xl border border-gray-200 p-4">
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Class')}</span>
          <select className={input} value={filters.classId} onChange={set('classId')}>
            <option value="">{t('All classes')}</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Teacher')}</span>
          <select className={input} value={filters.teacherId} onChange={set('teacherId')}>
            <option value="">{t('All teachers')}</option>
            {teachers.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        {tab === 'absences' && (
          <label className="text-sm">
            <span className="block font-semibold text-gray-700 mb-1">{t('Status')}</span>
            <select className={input} value={filters.status} onChange={set('status')}>
              <option value="">{t('Absent or late')}</option>
              <option value="ABSENT">{t('Absent')}</option>
              <option value="LATE">{t('Late')}</option>
            </select>
          </label>
        )}
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('From')}</span>
          <input type="date" className={input} value={filters.from} onChange={set('from')} />
        </label>
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('To')}</span>
          <input type="date" className={input} value={filters.to} onChange={set('to')} />
        </label>
        <p className="text-sm text-gray-600 ms-auto">
          {tab === 'exclusions' ? tn(total, '{n} time sent out', '{n} times sent out') : tn(total, '{n} absence or late arrival', '{n} absences and late arrivals')}
        </p>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {tab === 'exclusions' ? (
        exclusions.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">{t('No student was sent out of class.')}</div>
        ) : (
          <ul className="space-y-3">
            {exclusions.map((x) => (
              <li key={x.id} className={`bg-white rounded-xl border p-4 ${x.seenAt ? 'border-gray-200' : 'border-orange-300 ring-1 ring-orange-200'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-2">
                      <button onClick={() => navigate(`/students/${x.studentId}`)} className="font-semibold text-gray-900 hover:text-indigo-700 hover:underline">
                        {x.student?.name}
                      </button>
                      {x.class && <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium">{x.class.name}</span>}
                      {!x.seenAt && <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-800 text-xs font-semibold">{t('New')}</span>}
                    </p>
                    <p className="text-sm text-gray-600 mt-0.5">
                      <LessonTime of={x} /> · {x.subject?.name ?? '—'} · {x.teacher?.name ?? '—'}
                    </p>
                  </div>
                  <DoorOpen className="w-5 h-5 text-orange-500 shrink-0" />
                </div>
                <p className="mt-2 text-gray-900">
                  <span className="text-xs font-semibold text-gray-500 uppercase me-2">{t('Reason')}</span>
                  {x.reason}
                </p>
                {x.note && <p className="text-sm text-gray-600 mt-1">{x.note}</p>}
              </li>
            ))}
          </ul>
        )
      ) : marks.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">{t('No absences.')}</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-2 font-semibold text-start">{t('Lesson')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Student')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Class')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Subject')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Teacher')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Status')}</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {marks.map((m) => (
                <AttendanceRow key={m.id} mark={m} canManage={canManage} showStudent onSaved={load} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > PAGE_SIZE && <Pagination currentPage={page} totalPages={Math.ceil(total / PAGE_SIZE)} onPageChange={setPage} />}
    </div>
  );
};

export default FeedbackPage;
