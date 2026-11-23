import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Check, DoorOpen, Table2 } from 'lucide-react';
import ClassWeekView, { addDays } from '../components/ClassWeekView';
import { useAppSelector } from '../redux/hooks';
import { useCanManage } from '../hooks/useCanManage';
import { shortDate, t } from '../i18n';

type Count = { present: number; absent: number; late: number; sentOut: number };
type Week = { monday: string; week: 'A' | 'B'; semester: number | null };
type Register = {
  class: { id: number; name: string };
  from: string;
  to: string;
  today: string;
  weeks: Week[];
  rows: { student: { id: number; name: string; inClass: boolean }; weeks: (Count | null)[]; total: Count }[];
};
type Period = 'year' | '1' | '2';
type Mode = 'days' | 'year';

const input = 'border border-gray-300 rounded-lg px-3 py-2 text-sm';

/** Share of marked lessons the student attended (late counts as there). */
const rate = (c: Count) => {
  const marked = c.present + c.absent + c.late;
  return marked ? Math.round(((c.present + c.late) / marked) * 100) : null;
};

/** Absences, lates, times sent out and the attendance rate, side by side. */
const Totals: React.FC<{ count: Count }> = ({ count }) => {
  const pct = rate(count);
  return (
    <span className="flex items-center gap-1.5 text-xs shrink-0">
      <span title={t('Absences')} className={`min-w-[26px] text-center px-1.5 py-0.5 rounded font-bold ${count.absent ? 'bg-red-100 text-red-700' : 'text-gray-300'}`}>
        {count.absent}
      </span>
      <span title={t('Late')} className={`min-w-[26px] text-center px-1.5 py-0.5 rounded font-bold ${count.late ? 'bg-amber-100 text-amber-800' : 'text-gray-300'}`}>
        {count.late}
      </span>
      <span title={t('Sent out')} className={`min-w-[26px] text-center px-1.5 py-0.5 rounded font-bold ${count.sentOut ? 'bg-orange-500 text-white' : 'text-gray-300'}`}>
        {count.sentOut}
      </span>
      <span
        title={t('Attendance')}
        dir="ltr"
        className={`w-11 text-end font-semibold ${pct === null ? 'text-gray-400' : pct >= 95 ? 'text-emerald-700' : pct >= 85 ? 'text-amber-700' : 'text-red-700'}`}
      >
        {pct === null ? '—' : `${pct}%`}
      </span>
    </span>
  );
};

/** One student's week: nothing marked, all there, or the absences / lates / times sent out. */
const WeekCell: React.FC<{ count: Count | null; future: boolean }> = ({ count, future }) => {
  if (!count) return <span className={future ? 'text-gray-200' : 'text-gray-300'}>·</span>;
  if (!count.absent && !count.late && !count.sentOut) return <Check aria-label={t('All present')} className="w-4 h-4 text-emerald-600 mx-auto" />;
  return (
    <span className="inline-flex flex-col items-center gap-0.5 leading-none">
      {count.absent > 0 && <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-xs font-bold">{count.absent}</span>}
      {count.late > 0 && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-bold">{count.late}</span>}
      {count.sentOut > 0 && (
        <span className="px-1 py-0.5 rounded bg-orange-500 text-white text-xs font-bold inline-flex items-center gap-0.5">
          <DoorOpen className="w-3 h-3" />
          {count.sentOut}
        </span>
      )}
    </span>
  );
};

/**
 * A class's attendance register. Day by day: the class's lessons of a week
 * with who was present (see ClassWeekView). Whole year: one row per student,
 * one column per school week (A/B), with totals; a week opens day by day.
 */
const AttendanceRegisterPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [classId, setClassId] = useState<number | null>(null);
  const [period, setPeriod] = useState<Period>('year');
  const [register, setRegister] = useState<Register | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('days');
  /** the week shown day by day (null = this week) */
  const [monday, setMonday] = useState<string | null>(null);

  useEffect(() => {
    if (!schoolId) return;
    window.api.getClasses(schoolId).then((r) => {
      if (!r.success) return setError(r.error);
      setClasses(r.data);
      setClassId((current) => (current && r.data.some((c: { id: number }) => c.id === current) ? current : r.data[0]?.id ?? null));
    });
  }, [schoolId]);

  const load = useCallback(async () => {
    if (!schoolId || !classId || mode !== 'year') return setRegister(null);
    const r = await window.api.getAttendanceRegister(schoolId, classId);
    if (!r.success) return setError(r.error);
    setError(null);
    setRegister(r.data);
  }, [schoolId, classId, mode]);

  useEffect(() => {
    load();
  }, [load]);

  // the weeks of the chosen semester (or the whole year), and totals over them
  const view = useMemo(() => {
    if (!register) return null;
    const keep = register.weeks.map((w) => period === 'year' || String(w.semester) === period);
    const weeks = register.weeks.map((w, i) => ({ ...w, i, n: i + 1 })).filter((_, i) => keep[i]);
    const sum = (cells: (Count | null)[]) =>
      cells.reduce<Count>(
        (s, c) => (c ? { present: s.present + c.present, absent: s.absent + c.absent, late: s.late + c.late, sentOut: s.sentOut + c.sentOut } : s),
        { present: 0, absent: 0, late: 0, sentOut: 0 },
      );
    const rows = register.rows.map((r) => ({ ...r, cells: weeks.map((w) => r.weeks[w.i]), total: sum(weeks.map((w) => r.weeks[w.i])) }));
    const classByWeek = weeks.map((w) => sum(register.rows.map((r) => r.weeks[w.i])));
    return { weeks, rows, classByWeek, classTotal: sum(classByWeek) };
  }, [register, period]);

  const thisMonday = register ? addDays(register.today, -((new Date(`${register.today}T00:00:00Z`).getUTCDay() + 6) % 7)) : '';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">{t('Attendance register')}</h2>
        <p className="text-gray-600 mt-1">{t('Every lesson of a class, day by day, and who was present, from the first to the last day of the school year.')}</p>
      </div>

      <div role="tablist" className="flex gap-2">
        {(
          [
            ['days', t('Day by day'), CalendarDays],
            ['year', t('Whole year'), Table2],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
              mode === id ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3 bg-white rounded-xl border border-gray-200 p-4">
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Class')}</span>
          <select className={input} value={classId ?? ''} onChange={(e) => setClassId(Number(e.target.value) || null)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {mode === 'year' && (
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Period')}</span>
          <select className={input} value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
            <option value="year">{t('Whole school year')}</option>
            <option value="1">{t('Semester 1')}</option>
            <option value="2">{t('Semester 2')}</option>
          </select>
        </label>
        )}
        {mode === 'year' && register && (
          <p className="text-sm text-gray-600">
            {shortDate(register.from)} → {shortDate(register.to)}
          </p>
        )}
        <div className="ms-auto flex flex-wrap items-center gap-3 text-xs text-gray-600">
          {mode === 'days' ? (
            <>
              <span className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-semibold">{t('Name')}</span> {t('Absent')}
              </span>
              <span className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">{t('Name')}</span> {t('Late')}
              </span>
              <span className="flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded bg-orange-500 text-white font-semibold">{t('Name')}</span> {t('Sent out')}
              </span>
            </>
          ) : (
            <>
          <span className="flex items-center gap-1">
            <Check className="w-4 h-4 text-emerald-600" /> {t('All present')}
          </span>
          <span className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold">2</span> {t('Absent')}
          </span>
          <span className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">1</span> {t('Late')}
          </span>
          <span className="flex items-center gap-1">
            <span className="px-1 py-0.5 rounded bg-orange-500 text-white font-bold inline-flex items-center gap-0.5">
              <DoorOpen className="w-3 h-3" />1
            </span>{' '}
            {t('Sent out')}
          </span>
          <span className="flex items-center gap-1">
            <span className="text-gray-400 font-bold">·</span> {t('No attendance taken')}
          </span>
            </>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {classes.length === 0 && !error && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">{t('No classes yet.')}</div>
      )}

      {mode === 'days' && schoolId && classId && (
        <ClassWeekView schoolId={schoolId} classId={classId} monday={monday} onMonday={setMonday} canManage={canManage} />
      )}

      {mode === 'year' && view && view.rows.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">{t('No students in this class yet.')}</div>
      )}

      {mode === 'year' && view && view.rows.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="text-sm border-separate border-spacing-0">
            <thead>
              <tr className="text-gray-600">
                <th className="sticky start-0 z-20 bg-gray-50 px-4 py-2 text-start font-semibold border-b border-e border-gray-200 min-w-[260px]">
                  {t('Student')}
                  <span className="block text-[11px] font-normal text-gray-500">{t('Totals for the period')}</span>
                </th>
                {view.weeks.map((w) => {
                  const current = w.monday === thisMonday;
                  return (
                    <th
                      key={w.monday}
                      className={`px-1.5 py-1.5 font-medium border-b border-gray-200 text-center min-w-[52px] ${current ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-50'}`}
                      title={current ? t('This week') : undefined}
                    >
                      <div className="text-[11px] text-gray-500">{t('W{n}', { n: w.n })}</div>
                      <div className={`text-xs font-bold ${w.week === 'A' ? 'text-emerald-700' : 'text-violet-700'}`}>{w.week}</div>
                      <div className="text-[10px] text-gray-500 whitespace-nowrap">{shortDate(w.monday)}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {view.rows.map((r) => {
                return (
                  <tr key={r.student.id} className="group">
                    <td className="sticky start-0 z-10 bg-white group-hover:bg-gray-50 px-4 py-2 border-b border-e border-gray-100">
                      <div className="flex items-center justify-between gap-3">
                        <button onClick={() => navigate(`/students/${r.student.id}`)} className="font-medium text-gray-900 hover:text-indigo-700 hover:underline text-start whitespace-nowrap">
                          {r.student.name}
                          {!r.student.inClass && <span className="ms-2 text-xs font-normal text-gray-500">({t('moved class')})</span>}
                        </button>
                        <Totals count={r.total} />
                      </div>
                    </td>
                    {r.cells.map((c, i) => {
                      const w = view.weeks[i];
                      return (
                        <td
                          key={w.monday}
                          className={`p-0 border-b border-gray-100 text-center ${w.monday === thisMonday ? 'bg-indigo-50' : 'group-hover:bg-gray-50'}`}
                        >
                          <button
                            disabled={!c}
                            onClick={() => {
                              setMonday(w.monday);
                              setMode('days');
                            }}
                            aria-label={`${r.student.name}, ${t('week of {date}', { date: shortDate(w.monday) })}`}
                            className={`w-full min-h-[40px] px-1 py-1.5 ${c ? 'hover:bg-indigo-100 cursor-pointer' : 'cursor-default'}`}
                          >
                            <WeekCell count={c} future={w.monday > register!.today} />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="text-gray-700">
                <td className="sticky start-0 z-10 bg-gray-50 px-4 py-2 border-e border-gray-200">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{t('Whole class')}</span>
                    <Totals count={view.classTotal} />
                  </div>
                </td>
                {view.classByWeek.map((c, i) => (
                  <td key={view.weeks[i].monday} className="bg-gray-50 px-1 py-2 text-center text-xs font-semibold text-red-700">
                    {c.absent || ''}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      )}

    </div>
  );
};

export default AttendanceRegisterPage;
