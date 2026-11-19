import React, { useEffect } from 'react';
import { Bell, School as SchoolIcon } from 'lucide-react';
import { useSchoolForm } from '../hooks/useSchool';
import { useCanManage } from '../hooks/useCanManage';
import { LanguageSelect, locale, t } from '../i18n';
const Header: React.FC = () => {
  const today = new Date();
  const dayName = today.toLocaleDateString(locale(), { weekday: 'long' });
  const fullDate = today.toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric' });
  const { schools, currentSchoolId, selectCurrentSchool, refreshList } =
    useSchoolForm();
  const canManage = useCanManage();

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  return (
    <header className="print:hidden bg-white border-b border-gray-200 px-8 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        {/* Search Section */}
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
            <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium">
              {t('View only')}
            </span>
          )}
          <div className="hidden md:flex items-center gap-3 ms-4">
            <div className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
              {t('System Active')}
            </div>
            <div className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
              {t('Semester 1')}
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          <LanguageSelect />
          {/* Notification Bell */}
          <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <Bell className="w-6 h-6" />
            <span className="absolute top-1 end-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* Date Display */}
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
