import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Plus,
  AlertCircle,
  RefreshCw,
  Edit,
  Trash2,
  School,
  Users,
  TrendingUp,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  BookOpen,
} from 'lucide-react';
import SubHeader from '../../components/sub-component/SubHeader';
import { useCanManage } from '../../hooks/useCanManage';
import { useAppSelector } from '../../redux/hooks';
import StatsCards from '../../components/sub-component/StatsCards';
import Pagination from '../../components/Pagination';
import LoadingScreen from '../../components/LoadingScreen';
import ErrorAleart from '../../components/ErrorAleart';
import FilterInput from '../../components/sub-component/FilterInput';
import { useLevelForm } from '../../hooks/useLevel';
import { Level } from '../../types/levelTypes';
import { getBranchStyle } from '../../utils/utils';
import { t, tn } from '../../i18n';

const LevelPage: React.FC = () => {
  const canManage = useCanManage(); // false in view-only schools
  const summary = useAppSelector((state) => state.levels.summary);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedLevels, setExpandedLevels] = useState<Set<number>>(new Set());

  const {
    loading,
    levels,
    pagination,
    refreshList,
    apiError,
    handleDelete,
    pickNavigationLevl,
  } = useLevelForm({ search: searchQuery });

  useEffect(() => {
    refreshList(1);
  }, [searchQuery, refreshList]);

  const isListView = location.pathname === '/levels';
  if (!isListView) return <Outlet />;

  const filteredLevels = levels.filter(
    (level: Level) =>
      level.levelNumber.toString().includes(searchQuery) ||
      level.branch?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      level.levelSubjects?.some((ls) =>
        ls.subject.name.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
  );

  const handleEdit = (level: Level) => {
    pickNavigationLevl(level);
    navigate(`/levels/edit/${level.id}`);
  };

  const handleAssignSubjects = (level: Level) => {
    pickNavigationLevl(level);
    navigate(`/levels/assign-subjects/${level.id}`);
  };

  const toggleLevel = (levelId: number) => {
    setExpandedLevels((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(levelId)) {
        newSet.delete(levelId);
      } else {
        newSet.add(levelId);
      }
      return newSet;
    });
  };

  const formatBranch = (branch?: string | null) => {
    if (!branch) return t('General');
    return branch.charAt(0).toUpperCase() + branch.slice(1);
  };

  // places = classes × max students per class
  const getPlaces = (level: Level) => (level._count?.classes ?? 0) * (level.maxStudents ?? 0);
  const getCapacityPercentage = (level: Level) => {
    const places = getPlaces(level);
    if (!level.totalStudents || !places) return 0;
    return Math.round((level.totalStudents / places) * 100);
  };

  const getCapacityColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600 bg-red-50';
    if (percentage >= 70) return 'text-yellow-600 bg-yellow-50';
    return 'text-green-600 bg-green-50';
  };

  // computed by the server over all levels, not just this page
  const {
    totalStudents,
    subjectsAssigned: totalSubjects,
    classFillPercent: averageCapacity,
  } = summary;

  if (loading && levels.length === 0) {
    return (
      <LoadingScreen
        Icon={School}
        title={t("Loading levels...")}
        message={t("Please wait while we fetch the data")}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Sub-Header */}
      <SubHeader
        title={t("Levels Management")}
        message={t("Manage your educational levels")}
        onClick={canManage ? () => navigate('/levels/add') : undefined}
        buttonName={t("Add New Level")}
        Icon={School}
      />

      {/* Error Alert */}
      {apiError && (
        <ErrorAleart
          Icon={AlertCircle}
          RefreshIcon={RefreshCw}
          onClick={refreshList}
          title={t("Error Loading Levels")}
          message={apiError}
        />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCards
          title={t("Total Levels")}
          number={pagination.totalItems}
          Icon={School}
        />
        <StatsCards
          title={t("Total Students")}
          number={totalStudents}
          Icon={Users}
        />
        <StatsCards
          title={t("Total Subjects Assigned")}
          number={totalSubjects}
          Icon={BookOpen}
        />
        <StatsCards
          title={t("Class fill %")}
          number={averageCapacity}
          Icon={TrendingUp}
        />
      </div>

      {/* Search and Filter Bar */}
      <FilterInput
        loading={loading}
        onChange={setSearchQuery}
        placeholder={t("Search by level number, branch, or subject...")}
        refresh={refreshList}
        searchQuery={searchQuery}
      />

      {/* Levels List */}
      {filteredLevels.length > 0 ? (
        <div className="space-y-4">
          {/* ── Desktop View ─────────────────────────────────────── */}
          <div className="hidden lg:block space-y-3">
            {filteredLevels.map((level: Level, index: number) => {
              const branchStyle = getBranchStyle(level.branch);
              const capacityPercentage = getCapacityPercentage(level);
              const capacityColor = getCapacityColor(capacityPercentage);
              const isExpanded = expandedLevels.has(level.id);
              const subjectCount = level.levelSubjects?.length || 0;

              return (
                <div
                  key={level.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden transition-all hover:shadow-md"
                  style={{
                    animation: `fadeIn 0.3s ease-in-out ${index * 0.05}s backwards`,
                  }}
                >
                  {/* Main Row */}
                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-4">
                      {/* Level Badge */}
                      <div
                        className={`w-14 h-14 rounded-xl bg-gradient-to-br ${branchStyle.gradient} flex items-center justify-center text-white font-bold text-2xl shadow-lg flex-shrink-0`}
                      >
                        {level.levelNumber}
                      </div>

                      {/* Level Info */}
                      <div className="flex-1 min-w-[160px]">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="text-base font-bold text-slate-900">
                            {t("Level {n}", { n: level.levelNumber })}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${branchStyle.bg} ${branchStyle.text} border ${branchStyle.border}`}
                          >
                            <GraduationCap className="w-3 h-3" />
                            {formatBranch(level.branch)}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 border border-indigo-200">
                            <BookOpen className="w-3 h-3" />
                            {tn(subjectCount, "{n} subject", "{n} subjects")}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">ID: {level.id}</p>
                      </div>

                      {/* Capacity Info */}
                      <div className="flex flex-wrap items-center gap-4 flex-shrink-0">
                        <div className="text-sm">
                          <div className="text-slate-500 text-xs mb-0.5">
                            {t("Capacity")}
                          </div>
                          <div className="font-semibold text-slate-900">
                            {level.minStudents || 0} – {level.maxStudents || 0}
                          </div>
                        </div>

                        <div className="w-36">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-slate-500">{t("Enrollment")}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-xs font-semibold ${capacityColor}`}
                            >
                              {capacityPercentage}%
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  capacityPercentage >= 90
                                    ? 'bg-red-500'
                                    : capacityPercentage >= 70
                                      ? 'bg-yellow-500'
                                      : 'bg-green-500'
                                }`}
                                style={{
                                  width: `${Math.min(capacityPercentage, 100)}%`,
                                }}
                              />
                            </div>
                            <span className="text-xs text-slate-500 whitespace-nowrap">
                              {level.totalStudents || 0} / {getPlaces(level)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 ms-auto flex-shrink-0">
                        {canManage && (
                          <button
                            onClick={() => handleEdit(level)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title={t("Edit Level")}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {canManage && (
                          <button
                            onClick={() => handleAssignSubjects(level)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title={t("Assign Subjects")}
                          >
                            <BookOpen className="w-4 h-4" />
                          </button>
                        )}
                        {canManage && (
                          <button
                            onClick={() => handleDelete(level.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title={t("Delete Level")}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => toggleLevel(level.id)}
                          className={`p-2 rounded-lg transition-colors ${
                            isExpanded
                              ? 'bg-slate-100 text-slate-700'
                              : 'text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Subjects Expandable */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50">
                      {level.levelSubjects && level.levelSubjects.length > 0 ? (
                        <div className="p-5">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-slate-600" />
                              <h4 className="font-semibold text-slate-900">
                                {t("Subjects")} ({level.levelSubjects.length})
                              </h4>
                            </div>
                            {canManage && (
                              <button
                                onClick={() => handleAssignSubjects(level)}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                              >
                                <Plus className="w-4 h-4" />
                                {t("Manage Subjects")}
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {level.levelSubjects.map((levelSubject) => (
                              <div
                                key={levelSubject.id}
                                className="bg-white rounded-lg p-4 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group"
                              >
                                <div className="flex items-center gap-2">
                                  <div
                                    className={`w-8 h-8 rounded-lg bg-gradient-to-br ${branchStyle.gradient} flex items-center justify-center text-white font-bold text-xs shadow-sm flex-shrink-0`}
                                  >
                                    {levelSubject.subject.code
                                      .slice(0, 2)
                                      .toUpperCase()}
                                  </div>
                                  <div>
                                    <h5 className="font-semibold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                                      {levelSubject.subject.name}
                                      {levelSubject.isMain && <span title={t("Main subject")} className="text-amber-500"> ★</span>}
                                    </h5>
                                    <p className="text-xs text-slate-500">
                                      {t("{n} h", { n: levelSubject.hoursPerWeek })}
                                      {levelSubject.week === 'A' || levelSubject.week === 'B'
                                        ? ` · ${t("week {week} only", { week: levelSubject.week })}`
                                        : ` ${t("every week")}`}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="p-8 text-center">
                          <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-sm text-slate-500 mb-3">
                            {t("No subjects assigned to this level yet")}
                          </p>
                          {canManage && (
                            <button
                              onClick={() => handleAssignSubjects(level)}
                              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                              {t("Assign Subjects")}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Mobile View ───────────────────────────────────────── */}
          <div className="lg:hidden space-y-4">
            {filteredLevels.map((level: Level, index: number) => {
              const branchStyle = getBranchStyle(level.branch);
              const capacityPercentage = getCapacityPercentage(level);
              const capacityColor = getCapacityColor(capacityPercentage);
              const isExpanded = expandedLevels.has(level.id);
              const subjectCount = level.levelSubjects?.length || 0;

              return (
                <div
                  key={level.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"
                  style={{
                    animation: `fadeIn 0.3s ease-in-out ${index * 0.05}s backwards`,
                  }}
                >
                  <div className="p-4">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-14 h-14 rounded-xl bg-gradient-to-br ${branchStyle.gradient} flex items-center justify-center text-white font-bold text-xl shadow-md flex-shrink-0`}
                        >
                          {level.levelNumber}
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {t("Level {n}", { n: level.levelNumber })}
                          </h3>
                          <p className="text-xs text-slate-500">
                            ID: {level.id}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => toggleLevel(level.id)}
                        className={`p-2 rounded-lg transition-colors flex-shrink-0 ${
                          isExpanded
                            ? 'bg-slate-100 text-slate-700'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </button>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${branchStyle.bg} ${branchStyle.text}`}
                      >
                        <GraduationCap className="w-3 h-3" />
                        {formatBranch(level.branch)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
                        <BookOpen className="w-3 h-3" />
                        {tn(subjectCount, "{n} subject", "{n} subjects")}
                      </span>
                    </div>

                    {/* Capacity Info */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-600">
                            {t("Capacity Range")}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-slate-900">
                          {level.minStudents || 0} – {level.maxStudents || 0}
                        </span>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">
                            {t("Enrollment")}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {t("{students} / {places} places", { students: level.totalStudents || 0, places: getPlaces(level) })}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${capacityColor}`}
                            >
                              {capacityPercentage}%
                            </span>
                          </div>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              capacityPercentage >= 90
                                ? 'bg-red-500'
                                : capacityPercentage >= 70
                                  ? 'bg-yellow-500'
                                  : 'bg-green-500'
                            }`}
                            style={{
                              width: `${Math.min(capacityPercentage, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
                      {canManage && (
                        <button
                          onClick={() => handleEdit(level)}
                          className="py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex flex-col items-center gap-1"
                        >
                          <Edit className="w-4 h-4" />
                          <span className="text-xs">{t("Edit")}</span>
                        </button>
                      )}
                      {canManage && (
                        <button
                          onClick={() => handleAssignSubjects(level)}
                          className="py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition-colors flex flex-col items-center gap-1"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span className="text-xs">{t("Assign")}</span>
                        </button>
                      )}
                      {canManage && (
                        <button
                          onClick={() => handleDelete(level.id)}
                          className="py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex flex-col items-center gap-1"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="text-xs">{t("Delete")}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Subjects Expandable */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50 p-4">
                      {level.levelSubjects && level.levelSubjects.length > 0 ? (
                        <>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-slate-600" />
                              <h4 className="font-semibold text-slate-900 text-sm">
                                {t("Subjects")} ({level.levelSubjects.length})
                              </h4>
                            </div>
                            {canManage && (
                              <button
                                onClick={() => handleAssignSubjects(level)}
                                className="text-sm font-medium text-blue-600 hover:text-blue-700"
                              >
                                {t("Manage")}
                              </button>
                            )}
                          </div>
                          <div className="space-y-2">
                            {level.levelSubjects.map((levelSubject) => (
                              <div
                                key={levelSubject.id}
                                className="bg-white rounded-lg p-3 border border-slate-200"
                              >
                                <div className="flex items-center gap-3">
                                  <div
                                    className={`w-10 h-10 rounded-lg bg-gradient-to-br ${branchStyle.gradient} flex items-center justify-center text-white font-bold text-xs shadow-sm flex-shrink-0`}
                                  >
                                    {levelSubject.subject.code
                                      .slice(0, 2)
                                      .toUpperCase()}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <h5 className="font-semibold text-slate-900 text-sm truncate">
                                      {levelSubject.subject.name}
                                      {levelSubject.isMain && <span title={t("Main subject")} className="text-amber-500"> ★</span>}
                                    </h5>
                                    <p className="text-xs text-slate-500">
                                      {t("{n} h", { n: levelSubject.hoursPerWeek })}
                                      {levelSubject.week === 'A' || levelSubject.week === 'B'
                                        ? ` · ${t("week {week} only", { week: levelSubject.week })}`
                                        : ` ${t("every week")}`}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="py-6 text-center">
                          <BookOpen className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs text-slate-500 mb-3">
                            {t("No subjects assigned yet")}
                          </p>
                          {canManage && (
                            <button
                              onClick={() => handleAssignSubjects(level)}
                              className="text-sm font-medium text-blue-600 hover:text-blue-700"
                            >
                              {t("Assign Subjects")}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12">
          <div className="text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
              <School className="w-8 h-8 text-slate-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {searchQuery ? t('No levels found') : t('No levels yet')}
              </h3>
              <p className="text-sm text-slate-600">
                {searchQuery
                  ? t('Try adjusting your search terms or filters')
                  : t('Get started by adding your first level to the system')}
              </p>
            </div>
            {!searchQuery && canManage && (
              <button
                onClick={() => navigate('/levels/add')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-md hover:shadow-lg"
              >
                <Plus className="w-5 h-5" />
                {t("Add Your First Level")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pagination */}
      {filteredLevels.length > 0 && pagination && (
        <div className="flex justify-center">
          <Pagination
            {...pagination}
            onPageChange={pagination.setCurrentPage}
          />
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default LevelPage;
