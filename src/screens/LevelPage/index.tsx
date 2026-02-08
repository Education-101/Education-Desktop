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
import StatsCards from '../../components/sub-component/StatsCards';
import Pagination from '../../components/Pagination';
import LoadingScreen from '../../components/LoadingScreen';
import ErrorAleart from '../../components/ErrorAleart';
import FilterInput from '../../components/sub-component/FilterInput';
import { useLevelForm } from '../../hooks/useLevel';
import { Level } from '../../types/levelTypes';
import { useSubjectForm } from '../../hooks/useSubject';

const LevelPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedLevels, setExpandedLevels] = useState<Set<number>>(new Set());
  const { refreshList: fetchSubject } = useSubjectForm({});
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
    refreshList(1); // Fetch the first page on mount
    fetchSubject(1);
  }, [refreshList, fetchSubject]);
  // Check if we're on the main levels list page or a sub-route
  const isListView = location.pathname === '/levels';

  // If we're on a sub-route (add/edit/assign-subjects), show the child component
  if (!isListView) {
    return <Outlet />;
  }

  // Filter levels based on search query
  const filteredLevels = levels.filter(
    (level: Level) =>
      level.levelNumber.toString().includes(searchQuery) ||
      level.branch?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      level.levelSubjects?.some((ls: any) =>
        ls.subject.name.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
  );

  const handleEdit = (level: Level) => {
    pickNavigationLevl(level);
    navigate(`/levels/edit/${level.id}`);
  };

  // NEW: Handle assign subjects
  const handleAssignSubjects = (level: Level) => {
    pickNavigationLevl(level);
    navigate(`/levels/assign-subjects/${level.id}`);
  };

  // Toggle level expansion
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

  // Get branch color and icon
  const getBranchStyle = (branch?: string) => {
    const styles = {
      informatique: {
        bg: 'bg-blue-100',
        text: 'text-blue-700',
        border: 'border-blue-200',
        gradient: 'from-blue-500 to-blue-600',
      },
      science: {
        bg: 'bg-green-100',
        text: 'text-green-700',
        border: 'border-green-200',
        gradient: 'from-green-500 to-green-600',
      },
      economic: {
        bg: 'bg-yellow-100',
        text: 'text-yellow-700',
        border: 'border-yellow-200',
        gradient: 'from-yellow-500 to-yellow-600',
      },
      sport: {
        bg: 'bg-orange-100',
        text: 'text-orange-700',
        border: 'border-orange-200',
        gradient: 'from-orange-500 to-orange-600',
      },
      physic: {
        bg: 'bg-purple-100',
        text: 'text-purple-700',
        border: 'border-purple-200',
        gradient: 'from-purple-500 to-purple-600',
      },
      technique: {
        bg: 'bg-red-100',
        text: 'text-red-700',
        border: 'border-red-200',
        gradient: 'from-red-500 to-red-600',
      },
      default: {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        border: 'border-slate-200',
        gradient: 'from-slate-500 to-slate-600',
      },
    };
    return (
      styles[branch?.toLowerCase() as keyof typeof styles] || styles.default
    );
  };

  // Format branch name
  const formatBranch = (branch?: string) => {
    if (!branch) return 'General';
    return branch.charAt(0).toUpperCase() + branch.slice(1);
  };

  // Calculate capacity percentage
  const getCapacityPercentage = (level: Level) => {
    if (!level.totalStudents || !level.maxStudents) return 0;
    return Math.round((level.totalStudents / level.maxStudents) * 100);
  };

  // Get capacity color
  const getCapacityColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600 bg-red-50';
    if (percentage >= 70) return 'text-yellow-600 bg-yellow-50';
    return 'text-green-600 bg-green-50';
  };

  // Calculate total students across all levels
  const totalStudents = levels.reduce(
    (sum, level) => sum + (level.totalStudents || 0),
    0,
  );

  // Calculate average capacity
  const averageCapacity = levels.length
    ? Math.round(
        levels.reduce((sum, level) => sum + getCapacityPercentage(level), 0) /
          levels.length,
      )
    : 0;

  // Calculate total subjects
  const totalSubjects = levels.reduce(
    (sum, level) => sum + (level.levelSubjects?.length || 0),
    0,
  );

  // Loading State
  if (loading && levels.length === 0) {
    return (
      <LoadingScreen
        Icon={School}
        title="Loading Levels..."
        message="Please wait while we fetch the data"
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Sub-Header */}
      <SubHeader
        title="Levels Management"
        message={`Manage your educational levels`}
        onClick={() => navigate('/levels/add')}
        buttonName="Add New Level"
        Icon={School}
      />

      {/* Error Alert */}
      {apiError && (
        <ErrorAleart
          Icon={AlertCircle}
          RefreshIcon={RefreshCw}
          onClick={refreshList}
          title="Error Loading levels"
          message={apiError}
        />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCards
          title="Total Levels"
          number={pagination.totalItems}
          Icon={School}
        />
        <StatsCards
          title="Total Students"
          number={totalStudents}
          Icon={Users}
        />
        <StatsCards
          title="Total Subjects"
          number={totalSubjects}
          Icon={BookOpen}
        />
        <StatsCards
          title="Avg Capacity %"
          number={averageCapacity}
          Icon={TrendingUp}
        />
      </div>

      {/* Search and Filter Bar */}
      <FilterInput
        loading={loading}
        onChange={setSearchQuery}
        placeholder="Search by level number, branch, or subject..."
        refresh={refreshList}
        searchQuery={searchQuery}
      />

      {/* Levels List */}
      {filteredLevels.length > 0 ? (
        <div className="space-y-4">
          {/* Desktop View */}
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
                    animation: `fadeIn 0.3s ease-in-out ${
                      index * 0.05
                    }s backwards`,
                  }}
                >
                  {/* Main Row */}
                  <div className="p-5">
                    <div className="flex items-center gap-4">
                      {/* Level Number Badge */}
                      <div
                        className={`w-16 h-16 rounded-xl bg-gradient-to-br ${branchStyle.gradient} flex items-center justify-center text-white font-bold text-2xl shadow-lg flex-shrink-0`}
                      >
                        {level.levelNumber}
                      </div>

                      {/* Level Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-bold text-slate-900">
                            Level {level.levelNumber}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${branchStyle.bg} ${branchStyle.text} border ${branchStyle.border}`}
                          >
                            <GraduationCap className="w-3.5 h-3.5" />
                            {formatBranch(level.branch)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 border border-indigo-200">
                            <BookOpen className="w-3.5 h-3.5" />
                            {subjectCount} Subject
                            {subjectCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">ID: {level.id}</p>
                      </div>

                      {/* Capacity Info */}
                      <div className="flex items-center gap-6">
                        {/* Min/Max */}
                        <div className="text-sm">
                          <div className="text-slate-600 mb-1">Capacity</div>
                          <div className="font-semibold text-slate-900">
                            {level.minStudents || 0} - {level.maxStudents || 0}
                          </div>
                        </div>

                        {/* Enrollment */}
                        <div className="w-48">
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-slate-600">Enrollment</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${capacityColor}`}
                            >
                              {capacityPercentage}%
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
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
                            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                              {level.totalStudents || 0}/
                              {level.maxStudents || 0}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(level)}
                          className="p-2.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          aria-label={`Edit Level ${level.levelNumber}`}
                          title="Edit Level"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* NEW: Assign Subjects Button */}
                        <button
                          onClick={() => handleAssignSubjects(level)}
                          className="p-2.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          aria-label={`Assign subjects to Level ${level.levelNumber}`}
                          title="Assign Subjects"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDelete(level.id)}
                          className="p-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          aria-label={`Delete Level ${level.levelNumber}`}
                          title="Delete Level"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleLevel(level.id)}
                          className={`p-2.5 rounded-lg transition-colors ${
                            isExpanded
                              ? 'bg-slate-100 text-slate-700'
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                          aria-label={`${isExpanded ? 'Collapse' : 'Expand'} subjects`}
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

                  {/* Subjects List (Expandable) */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50">
                      {level.levelSubjects && level.levelSubjects.length > 0 ? (
                        <div className="p-5">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-slate-600" />
                              <h4 className="font-semibold text-slate-900">
                                Subjects ({level.levelSubjects.length})
                              </h4>
                            </div>
                            {/* NEW: Manage Subjects Button */}
                            <button
                              onClick={() => handleAssignSubjects(level)}
                              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                              Manage Subjects
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {level.levelSubjects.map((levelSubject: any) => (
                              <div
                                key={levelSubject.id}
                                className="bg-white rounded-lg p-4 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <div
                                      className={`w-8 h-8 rounded-lg bg-gradient-to-br ${branchStyle.gradient} flex items-center justify-center text-white font-bold text-xs shadow-sm`}
                                    >
                                      {levelSubject.subject.code
                                        .slice(0, 2)
                                        .toUpperCase()}
                                    </div>
                                    <div>
                                      <h5 className="font-semibold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                                        {levelSubject.subject.name}
                                      </h5>
                                      <p className="text-xs text-slate-500">
                                        Code: {levelSubject.subject.code}
                                      </p>
                                    </div>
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
                            No subjects assigned to this level yet
                          </p>
                          {/* NEW: Assign First Subject Button */}
                          <button
                            onClick={() => handleAssignSubjects(level)}
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            Assign Subjects
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile View */}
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
                    animation: `fadeIn 0.3s ease-in-out ${
                      index * 0.05
                    }s backwards`,
                  }}
                >
                  <div className="p-4">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-14 h-14 rounded-xl bg-gradient-to-br ${branchStyle.gradient} flex items-center justify-center text-white font-bold text-xl shadow-md`}
                        >
                          {level.levelNumber}
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            Level {level.levelNumber}
                          </h3>
                          <p className="text-xs text-slate-500">
                            ID: {level.id}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => toggleLevel(level.id)}
                        className={`p-2 rounded-lg transition-colors ${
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
                        {subjectCount} Subject{subjectCount !== 1 ? 's' : ''}
                      </span>
                    </div>

                    {/* Capacity Info */}
                    <div className="space-y-3 mb-4">
                      {/* Min/Max */}
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-600">
                            Capacity Range
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-slate-900">
                          {level.minStudents || 0} - {level.maxStudents || 0}
                        </span>
                      </div>

                      {/* Enrollment */}
                      <div className="p-3 bg-slate-50 rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">
                            Enrollment
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {level.totalStudents || 0} /{' '}
                              {level.maxStudents || 0}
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
                      <button
                        onClick={() => handleEdit(level)}
                        className="px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex flex-col items-center justify-center gap-1"
                      >
                        <Edit className="w-4 h-4" />
                        <span className="text-xs">Edit</span>
                      </button>

                      {/* NEW: Assign Button for Mobile */}
                      <button
                        onClick={() => handleAssignSubjects(level)}
                        className="px-3 py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition-colors flex flex-col items-center justify-center gap-1"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span className="text-xs">Assign</span>
                      </button>

                      <button
                        onClick={() => handleDelete(level.id)}
                        className="px-3 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex flex-col items-center justify-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="text-xs">Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Subjects List (Expandable) */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50 p-4">
                      {level.levelSubjects && level.levelSubjects.length > 0 ? (
                        <>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-slate-600" />
                              <h4 className="font-semibold text-slate-900 text-sm">
                                Subjects ({level.levelSubjects.length})
                              </h4>
                            </div>
                            {/* NEW: Manage Button for Mobile */}
                            <button
                              onClick={() => handleAssignSubjects(level)}
                              className="text-sm font-medium text-blue-600 hover:text-blue-700"
                            >
                              Manage
                            </button>
                          </div>
                          <div className="space-y-2">
                            {level.levelSubjects.map((levelSubject: any) => (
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
                                    </h5>
                                    <p className="text-xs text-slate-500">
                                      Code: {levelSubject.subject.code}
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
                            No subjects assigned yet
                          </p>
                          {/* NEW: Assign Button for Mobile Empty State */}
                          <button
                            onClick={() => handleAssignSubjects(level)}
                            className="text-sm font-medium text-blue-600 hover:text-blue-700"
                          >
                            Assign Subjects
                          </button>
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
                {searchQuery ? 'No Levels found' : 'No Levels yet'}
              </h3>
              <p className="text-sm text-slate-600">
                {searchQuery
                  ? 'Try adjusting your search terms or filters'
                  : 'Get started by adding your first level to the system'}
              </p>
            </div>
            {!searchQuery && (
              <button
                onClick={() => navigate('/levels/add')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-md hover:shadow-lg"
              >
                <Plus className="w-5 h-5" />
                Add Your First Level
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

      {/* CSS for animations */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default LevelPage;
