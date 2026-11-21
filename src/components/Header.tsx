import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, CalendarDays, DoorOpen, School as SchoolIcon, Wrench } from 'lucide-react';
import { useSchoolForm } from '../hooks/useSchool';
import { useCanManage } from '../hooks/useCanManage';
import { useInbox } from '../hooks/useInbox';
import { todayYmd, weekOf, yearState } from '../utils/schoolYear';
import { locale, t } from '../i18n';

/** The bell: what needs attention in this school, each line opening its page. */
const BellMenu: React.FC = () => {
  const navigate = useNavigate();
  const inbox = useInbox();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const total = inbox.issues + inbox.newExclusions + inbox.openReports;

  // close when clicking elsewhere
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const rows = [
    { n: inbox.issues, icon: AlertTriangle, tone: inbox.errors ? 'text-red-600 bg-red-50' : 'text-amber-600 bg-amber-50', label: t('Problems to fix'), path: '/issues' },
    { n: inbox.newExclusions, icon: DoorOpen, tone: 'text-orange-600 bg-orange-50', label: t('Students sent out of class'), path: '/feedback' },
    { n: inbox.openReports, icon: Wrench, tone: 'text-indigo-600 bg-indigo-50', label: t('Equipment reports to handle'), path: '/equipment-reports' },
  ].filter((r) => r.n > 0);

  return (
    <div className="relative" ref={box}>
      <button
        aria-label={total ? t('{n} things need attention', { n: total }) : t('Nothing new')}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <Bell className="w-6 h-6" />
        {total > 0 && (
          <span className="absolute -top-0.5 -end-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center">
            {total > 99 ? '99+' : total}
          </span>
        )}
      </button>
      {open && (
        <div role="menu" className="absolute end-0 mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden">
          <p className="px-4 py-3 text-sm font-semibold text-gray-900 border-b border-gray-100">{t('Notifications')}</p>
          {rows.length === 0 ? (
            <p className="px-4 py-6 text-sm text-gray-500 text-center">{t('Nothing new. Everything is up to date.')}</p>
          ) : (
            rows.map((r) => (
              <button
                key={r.path}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  navigate(r.path);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-start"
              >
                <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${r.tone}`}>
                  <r.icon className="w-5 h-5" />
                </span>
                <span className="flex-1 text-sm text-gray-800">{r.label}</span>
                <span className="text-sm font-bold text-gray-900">{r.n}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

const Header: React.FC = () => {
  const navigate = useNavigate();
  const today = new Date();
  const dayName = today.toLocaleDateString(locale(), { weekday: 'long' });
  const fullDate = today.toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric' });
  const { schools, currentSchoolId, selectCurrentSchool, refreshList } = useSchoolForm();
  const canManage = useCanManage();

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  // where today falls in the current school's year
  const school = schools.find((s) => s.id === currentSchoolId);
  const date = todayYmd();
  const state = school ? yearState(date, school) : 'unset';
  const week = school && (state === 1 || state === 2) ? weekOf(date, school.yearStart) : null;

  return (
    <header className="print:hidden bg-white border-b border-gray-200 px-8 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          {/* Active school — every page is scoped to this */}
          <label className="flex items-center gap-2">
            <SchoolIcon className="w-5 h-5 text-violet-600" />
            <select
              aria-label={t('Active school')}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-900 bg-white"
              value={currentSchoolId ?? ''}
              onChange={(e) => selectCurrentSchool(Number(e.target.value))}
              disabled={schools.length === 0}
            >
              {schools.length === 0 && <option value="">{t('No schools yet')}</option>}
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {currentSchoolId && !canManage && (
            <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium">{t('View only')}</span>
          )}
          {school && (
            <div className="hidden md:flex items-center gap-2 ms-4">
              {state === 'unset' ? (
                <button
                  onClick={() => navigate('/school')}
                  className="px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-medium flex items-center gap-1.5 hover:bg-amber-100"
                >
                  <CalendarDays className="w-3.5 h-3.5" /> {t('Set the school year')}
                </button>
              ) : (
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {state === 'before'
                    ? t('The school year starts {date}', { date: new Date(`${school.yearStart}T00:00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'long' }) })
                    : state === 'after'
                      ? t('The school year is over')
                      : t('Semester {n}', { n: state })}
                </span>
              )}
              {week && (
                <span
                  title={t("The school's first week is week A; the weeks alternate A, B, A…")}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${week === 'A' ? 'bg-emerald-100 text-emerald-800' : 'bg-violet-100 text-violet-800'}`}
                >
                  {t('Week {w}', { w: week })}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <BellMenu />
          <div className="text-end">
            <p className="text-sm font-medium text-gray-900">{dayName}</p>
            <p className="text-xs text-gray-500">{fullDate}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
