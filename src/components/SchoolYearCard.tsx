import React, { useEffect, useState } from 'react';
import { CalendarDays, Check } from 'lucide-react';
import Button from './Button';
import { useCanManage } from '../hooks/useCanManage';
import { useSchoolForm } from '../hooks/useSchool';
import { todayYmd, weekOf, yearState } from '../utils/schoolYear';
import { locale, t } from '../i18n';

const input = 'border border-gray-300 rounded-lg px-3 py-2 text-sm';

/**
 * The current school's year: its first day (that week is week A, then the
 * weeks alternate), the first day of semester 2, and the last day. The header,
 * the timetable's A / B weeks and the mobile apps follow these dates.
 */
const SchoolYearCard: React.FC = () => {
  const { schools, currentSchoolId, refreshList } = useSchoolForm();
  const canManage = useCanManage();
  const school = schools.find((s) => s.id === currentSchoolId);
  const [dates, setDates] = useState({ yearStart: '', semester2Start: '', yearEnd: '' });
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setDates({ yearStart: school?.yearStart ?? '', semester2Start: school?.semester2Start ?? '', yearEnd: school?.yearEnd ?? '' });
    setMessage(null);
  }, [school?.id, school?.yearStart, school?.semester2Start, school?.yearEnd]);

  if (!school) return null;

  const save = async () => {
    const result = await window.api.updateSchool(school.id, dates);
    if (!result.success) return setMessage({ ok: false, text: result.error });
    setMessage({ ok: true, text: t('Saved. Weeks A and B now count from the first school week.') });
    await refreshList();
  };

  const today = todayYmd();
  const state = yearState(today, { yearStart: dates.yearStart || null, semester2Start: dates.semester2Start || null, yearEnd: dates.yearEnd || null });
  const week = state === 1 || state === 2 ? weekOf(today, dates.yearStart) : null;
  const field = (key: keyof typeof dates, label: string) => (
    <label className="text-sm">
      <span className="block font-semibold text-gray-700 mb-1">{label}</span>
      <input
        type="date"
        name={key}
        className={input}
        value={dates[key]}
        disabled={!canManage}
        onChange={(e) => setDates({ ...dates, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-blue-600" /> {t('School year of {name}', { name: school.name })}
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            {t('The first school week is week A, then the weeks alternate A, B, A… The header, the timetable and the mobile apps follow these dates.')}
          </p>
        </div>
        {(state === 1 || state === 2) && (
          <div className="text-end text-sm shrink-0">
            <p className="font-semibold text-gray-900">{t('Semester {n}', { n: state })}</p>
            {week && (
              <p className={`font-bold ${week === 'A' ? 'text-emerald-700' : 'text-violet-700'}`}>
                {t('This week: week {w}', { w: week })}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        {field('yearStart', t('First day of school'))}
        {field('semester2Start', t('Semester 2 starts'))}
        {field('yearEnd', t('Last day of school'))}
        {canManage && (
          <Button icon={Check} onClick={save}>
            {t('Save')}
          </Button>
        )}
      </div>
      {dates.yearStart && (
        <p className="text-xs text-gray-500">
          {t('Week A: the week of {date}', {
            date: new Date(`${dates.yearStart}T00:00:00`).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
          })}
        </p>
      )}
      {message && (
        <p role={message.ok ? 'status' : 'alert'} className={`text-sm ${message.ok ? 'text-emerald-700' : 'text-red-700'}`}>
          {message.text}
        </p>
      )}
    </section>
  );
};

export default SchoolYearCard;
