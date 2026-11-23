import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Clock, DoorOpen, MapPin, User, X } from 'lucide-react';
import { AttendanceStatus } from '../types/studentTypes';
import { dayMonth, shortDate, t, tn } from '../i18n';

type Person = { id: number; name: string };
type LessonStudent = {
  id: number;
  name: string;
  mark: { id: number; status: AttendanceStatus; note: string | null } | null;
  sentOut: { id: number; reason: string } | null;
};
type Lesson = {
  timetableId: number | null;
  startTime: string;
  endTime: string;
  subject: Person | null;
  teacher: Person | null;
  classroom: { id: number; name: string; code: string | null } | null;
  taken: boolean;
  present: number;
  absent: number;
  late: number;
  sentOut: number;
  students: LessonStudent[];
};
type Day = { date: string; weekday: number; inYear: boolean; lessons: Lesson[] };
type ClassWeek = {
  class: Person;
  monday: string;
  week: 'A' | 'B';
  semester: number | null;
  today: string;
  published: boolean;
  days: Day[];
};

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const STATUS: Record<AttendanceStatus, { label: string; chip: string }> = {
  PRESENT: { label: 'Present', chip: 'bg-emerald-100 text-emerald-800' },
  ABSENT: { label: 'Absent', chip: 'bg-red-100 text-red-700' },
  LATE: { label: 'Late', chip: 'bg-amber-100 text-amber-800' },
};

export const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** What a lesson's card says about attendance. */
const LessonState: React.FC<{ lesson: Lesson; future: boolean; inYear: boolean }> = ({ lesson, future, inYear }) => {
  if (!inYear) return <p className="text-xs text-gray-400">{t('Outside the school year')}</p>;
  if (!lesson.taken && !lesson.sentOut) return <p className="text-xs text-gray-500">{future ? t('Upcoming') : t('Attendance not taken')}</p>;
  if (!lesson.absent && !lesson.late && !lesson.sentOut)
    return (
      <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
        <Check className="w-3.5 h-3.5" /> {t('All present ({n})', { n: lesson.present })}
      </p>
    );
  const missing = lesson.students.filter((s) => (s.mark && s.mark.status !== 'PRESENT') || s.sentOut);
  return (
    <div className="flex flex-wrap gap-1">
      {missing.map((s) => (
        <span
          key={s.id}
          className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
            s.sentOut ? 'bg-orange-500 text-white' : s.mark?.status === 'ABSENT' ? STATUS.ABSENT.chip : STATUS.LATE.chip
          }`}
        >
          {s.name.split(' ')[0]}
        </span>
      ))}
    </div>
  );
};

/**
 * A class's week, day by day: every lesson of its timetable, and for each one
 * who was present, absent, late or sent out. Clicking a lesson lists the whole
 * class with their marks (an admin can correct one).
 */
const ClassWeekView: React.FC<{ schoolId: number; classId: number; monday: string | null; onMonday: (m: string) => void; canManage: boolean }> = ({
  schoolId,
  classId,
  monday,
  onMonday,
  canManage,
}) => {
  const navigate = useNavigate();
  const [data, setData] = useState<ClassWeek | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ date: string; startTime: string } | null>(null);

  const load = useCallback(async () => {
    const r = await window.api.getClassWeek(schoolId, classId, monday ?? undefined);
    if (!r.success) return setError(r.error);
    setError(null);
    setData(r.data);
  }, [schoolId, classId, monday]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setOpen(null), [classId, monday]);

  const correct = async (markId: number, status: AttendanceStatus) => {
    const r = await window.api.updateAttendance(markId, { status });
    if (!r.success) return setError(r.error);
    load();
  };

  if (error)
    return (
      <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
        {error}
      </div>
    );
  if (!data) return null;

  const openDay = open && data.days.find((d) => d.date === open.date);
  const openLesson = openDay?.lessons.find((l) => l.startTime === open!.startTime);
  const thisMonday = addDays(data.today, -((new Date(`${data.today}T00:00:00Z`).getUTCDay() + 6) % 7));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl border border-gray-200 p-3">
        <button onClick={() => onMonday(addDays(data.monday, -7))} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50" aria-label={t('Previous week')}>
          <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <div className="text-center min-w-[220px]">
          <p className="font-semibold text-gray-900">
            {t('Week of {date}', { date: shortDate(data.monday) })} → {shortDate(addDays(data.monday, 5))}
          </p>
          <p className="text-xs text-gray-600 flex items-center justify-center gap-2">
            <span className={`px-2 py-0.5 rounded-full font-bold ${data.week === 'A' ? 'bg-emerald-100 text-emerald-800' : 'bg-violet-100 text-violet-800'}`}>
              {t('Week {w}', { w: data.week })}
            </span>
            {data.semester && <span>{t('Semester {n}', { n: data.semester })}</span>}
          </p>
        </div>
        <button onClick={() => onMonday(addDays(data.monday, 7))} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50" aria-label={t('Next week')}>
          <ChevronRight className="w-5 h-5 rtl:rotate-180" />
        </button>
        <input
          type="date"
          aria-label={t('Go to a date')}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          value={data.monday}
          onChange={(e) => e.target.value && onMonday(e.target.value)}
        />
        {data.monday !== thisMonday && (
          <button onClick={() => onMonday(data.today)} className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">
            {t('This week')}
          </button>
        )}
        {!data.published && <p className="text-sm text-amber-700 ms-auto">{t('The timetable is not published: teachers cannot take attendance yet.')}</p>}
      </div>

      {/* the week scrolls sideways on its own when the window is narrow, not the whole page */}
      <div className="overflow-x-auto pb-1">
      <div className="grid gap-3 min-w-max lg:min-w-0" style={{ gridTemplateColumns: `repeat(${data.days.length}, minmax(150px, 1fr))` }}>
        {data.days.map((day) => {
          const isToday = day.date === data.today;
          return (
            <div key={day.date} className={`rounded-xl border ${isToday ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-gray-200'} bg-white overflow-hidden`}>
              <div className={`px-3 py-2 border-b ${isToday ? 'bg-indigo-50 border-indigo-200' : 'bg-gray-50 border-gray-200'}`}>
                <p className="font-semibold text-gray-900">{t(DAY_NAMES[day.weekday])}</p>
                <p className="text-xs text-gray-600">
                  {dayMonth(day.date)}
                  {isToday && <span className="ms-1 font-semibold text-indigo-700">· {t('Today')}</span>}
                </p>
              </div>
              <div className="p-2 space-y-2">
                {day.lessons.length === 0 && <p className="text-xs text-gray-400 p-2">{t('No lessons')}</p>}
                {day.lessons.map((l) => {
                  const selected = open?.date === day.date && open.startTime === l.startTime;
                  const problem = l.absent + l.late + l.sentOut > 0;
                  return (
                    <button
                      key={l.startTime}
                      onClick={() => setOpen(selected ? null : { date: day.date, startTime: l.startTime })}
                      className={`w-full text-start rounded-lg border p-2.5 space-y-1 transition-colors ${
                        selected ? 'border-indigo-500 bg-indigo-50' : problem ? 'border-red-200 hover:bg-red-50/50' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> <span dir="ltr">{l.startTime}–{l.endTime}</span>
                      </p>
                      <p className="font-semibold text-gray-900 text-sm leading-tight">{l.subject?.name ?? '—'}</p>
                      <p className="text-xs text-gray-600 flex items-center gap-1">
                        <User className="w-3 h-3" /> {l.teacher?.name ?? '—'}
                      </p>
                      {l.classroom && (
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {l.classroom.code ?? l.classroom.name}
                        </p>
                      )}
                      <LessonState lesson={l} future={day.date > data.today} inYear={day.inYear} />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      </div>

      {openLesson && openDay && (
        <div className="bg-white rounded-xl border border-indigo-200 p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {openLesson.subject?.name ?? '—'} · {t(DAY_NAMES[openDay.weekday])} {dayMonth(openDay.date)} · <span dir="ltr">{openLesson.startTime}–{openLesson.endTime}</span>
              </h3>
              <p className="text-sm text-gray-600">
                {openLesson.teacher?.name ?? '—'}
                {openLesson.taken &&
                  ` · ${t('{p} present', { p: openLesson.present })}, ${tn(openLesson.absent, '{n} absent', '{n} absent')}, ${tn(openLesson.late, '{n} late', '{n} late')}`}
              </p>
            </div>
            <button onClick={() => setOpen(null)} className="text-sm text-gray-600 hover:text-gray-900">
              {t('Close')}
            </button>
          </div>
          {!openLesson.taken && <p className="text-sm text-gray-600">{t('The teacher has not taken attendance for this lesson.')}</p>}
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-2 font-semibold text-start">{t('Student')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Status')}</th>
                <th className="px-4 py-2 font-semibold text-start">{t('Sent out of class')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {openLesson.students.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2">
                    <button onClick={() => navigate(`/students/${s.id}`)} className="font-medium text-gray-900 hover:text-indigo-700 hover:underline text-start">
                      {s.name}
                    </button>
                  </td>
                  <td className="px-4 py-2">
                    {!s.mark ? (
                      <span className="text-gray-400">—</span>
                    ) : canManage ? (
                      <select
                        aria-label={t('Status')}
                        value={s.mark.status}
                        onChange={(e) => correct(s.mark!.id, e.target.value as AttendanceStatus)}
                        className={`rounded-md px-2 py-1 text-xs font-semibold border-0 ${STATUS[s.mark.status].chip}`}
                      >
                        {(['PRESENT', 'ABSENT', 'LATE'] as const).map((st) => (
                          <option key={st} value={st}>
                            {t(STATUS[st].label)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className={`px-2 py-1 rounded-md text-xs font-semibold ${STATUS[s.mark.status].chip}`}>{t(STATUS[s.mark.status].label)}</span>
                    )}
                    {s.mark?.note && <span className="ms-2 text-xs text-gray-500">{s.mark.note}</span>}
                  </td>
                  <td className="px-4 py-2">
                    {s.sentOut ? (
                      <span className="inline-flex items-center gap-1 text-orange-700">
                        <DoorOpen className="w-4 h-4" /> {s.sentOut.reason}
                      </span>
                    ) : (
                      <X className="w-4 h-4 text-gray-200" aria-hidden />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ClassWeekView;
