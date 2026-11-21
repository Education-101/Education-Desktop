import React, { useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  RefreshCw,
  Edit,
  Trash2,
  School as SchoolIcon,
  Plus,
} from 'lucide-react';
import SubHeader from '../../components/sub-component/SubHeader';
import StatsCards from '../../components/sub-component/StatsCards';
import LoadingScreen from '../../components/LoadingScreen';
import ErrorAleart from '../../components/ErrorAleart';
import { useSchoolForm } from '../../hooks/useSchool';
import SchoolYearCard from '../../components/SchoolYearCard';
import { useAppSelector } from '../../redux/hooks';
import { School } from '../../types/schoolTypes';
import { t } from '../../i18n';

const SchoolPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    schools: rawSchools,
    loading,
    apiError,
    refreshList,
    handleDelete,
    pickNavigationToSchool,
    startNewSchool,
  } = useSchoolForm();
  // Only the super admin adds or deletes schools; editing needs MANAGE access
  const isSuperAdmin = useAppSelector((s) => s.auth.user?.role === 'SUPER_ADMIN');

  // Defensive guard — Redux may return null before first fetch resolves
  const schools: School[] = rawSchools ?? [];
  console.log(rawSchools);
  useEffect(() => {
    refreshList();
  }, [refreshList]);

  const isListView = location.pathname === '/school';
  if (!isListView) return <Outlet />;

  if (loading && schools.length === 0) {
    return (
      <LoadingScreen
        Icon={SchoolIcon}
        title={t("Loading schools...")}
        message={t("Please wait while we fetch the data")}
      />
    );
  }

  const totalAllClasses = schools?.reduce(
    (sum, s) =>
      sum +
      s.totalNormalClassesNumber +
      s.totalSportClassesNumber +
      s.totalScienceClassesNumber +
      s.totalPhysicClassesNumber +
      s.totalInformatiqueClassesNumber +
      s.totalTechniqueClassesNumber,
    0,
  );

  const handleEdit = (s: School) => {
    pickNavigationToSchool(s);
    navigate(`/school/edit/${s.id}`);
  };

  const getRowTotal = (s: School) =>
    s.totalNormalClassesNumber +
    s.totalSportClassesNumber +
    s.totalScienceClassesNumber +
    s.totalPhysicClassesNumber +
    s.totalInformatiqueClassesNumber +
    s.totalTechniqueClassesNumber;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Sub-Header */}
      <SubHeader
        title={t("School Management")}
        message={t("View and manage your schools")}
        onClick={
          isSuperAdmin
            ? () => {
                startNewSchool();
                navigate('/school/add');
              }
            : undefined
        }
        buttonName={t("Add New School")}
        Icon={SchoolIcon}
      />

      {/* the current school's year: weeks A / B and semesters */}
      <SchoolYearCard />

      {/* Error Alert */}
      {apiError && (
        <ErrorAleart
          Icon={AlertCircle}
          RefreshIcon={RefreshCw}
          onClick={refreshList}
          title={t("Error Loading Schools")}
          message={apiError}
        />
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <StatsCards
          title={t("Total Schools")}
          number={schools.length}
          Icon={SchoolIcon}
        />
        <StatsCards
          title={t("Total Classes")}
          number={totalAllClasses}
          Icon={SchoolIcon}
        />
      </div>

      {schools.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* ── Desktop Table ── */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {[
                    t('School'),
                    t('Ordinary'),
                    t('Sport'),
                    t('Science'),
                    t('Physics'),
                    t('Computer'),
                    t('Technology'),
                    t('Total'),
                    '',
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-6 py-4 text-start text-xs font-semibold text-slate-600 uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schools.map((s, index) => (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50 transition-colors group"
                    style={{
                      animation: `fadeIn 0.3s ease-in-out ${index * 0.05}s backwards`,
                    }}
                  >
                    {/* Identity */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white shadow-md flex-shrink-0">
                          <SchoolIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {s.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(s.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Class counts */}
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {s.totalNormalClassesNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {s.totalSportClassesNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {s.totalScienceClassesNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {s.totalPhysicClassesNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {s.totalInformatiqueClassesNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">
                      {s.totalTechniqueClassesNumber}
                    </td>

                    {/* Row total */}
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-violet-100 text-violet-700">
                        {getRowTotal(s)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {s.access === 'MANAGE' && (
                          <button
                            onClick={() => handleEdit(s)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            aria-label={t("Edit school {name}", { name: s.name })}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleDelete(s.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            aria-label={t("Delete school {name}", { name: s.name })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── Mobile Cards ── */}
          <div className="lg:hidden divide-y divide-slate-100">
            {schools.map((s, index) => (
              <div
                key={s.id}
                className="p-4 hover:bg-slate-50 transition-colors"
                style={{
                  animation: `fadeIn 0.3s ease-in-out ${index * 0.05}s backwards`,
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white shadow-md">
                      <SchoolIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {s.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {new Date(s.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-violet-100 text-violet-700">
                    {getRowTotal(s)} classes
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3 text-xs text-slate-600">
                  <span>
                    Normal: <strong>{s.totalNormalClassesNumber}</strong>
                  </span>
                  <span>
                    Sport: <strong>{s.totalSportClassesNumber}</strong>
                  </span>
                  <span>
                    Science: <strong>{s.totalScienceClassesNumber}</strong>
                  </span>
                  <span>
                    Physic: <strong>{s.totalPhysicClassesNumber}</strong>
                  </span>
                  <span>
                    Info: <strong>{s.totalInformatiqueClassesNumber}</strong>
                  </span>
                  <span>
                    Tech: <strong>{s.totalTechniqueClassesNumber}</strong>
                  </span>
                </div>

                <div className="flex gap-2 pt-3 border-t border-slate-100">
                  {s.access === 'MANAGE' && (
                    <button
                      onClick={() => handleEdit(s)}
                      className="flex-1 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <Edit className="w-4 h-4" /> {t("Edit")}
                    </button>
                  )}
                  {isSuperAdmin && (
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="flex-1 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" /> {t("Delete")}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12">
          <div className="text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
              <SchoolIcon className="w-8 h-8 text-slate-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {t("No schools yet")}
              </h3>
              <p className="text-sm text-slate-600">
                {isSuperAdmin
                  ? t('Get started by adding your first school to the system')
                  : t('No school has been assigned to you yet. Ask the super admin for access.')}
              </p>
            </div>
            {isSuperAdmin && (
              <button
                onClick={() => {
                  startNewSchool();
                  navigate('/school/add');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-lg font-semibold hover:bg-violet-700 active:bg-violet-800 transition-colors shadow-md hover:shadow-lg"
              >
                <Plus className="w-5 h-5" />
                {t("Add Your First School")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SchoolPage;
