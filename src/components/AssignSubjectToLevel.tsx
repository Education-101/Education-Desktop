import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  X,
  Plus,
  Check,
  ChevronLeft,
  Save,
  AlertCircle,
  Loader2,
  ChevronDown,
  Star,
} from 'lucide-react';
import { Level } from '../types/levelTypes';
import { Subject } from '../types/subjectTypes';
import { CurriculumItem, ExamLengths, WEEK_LABELS, WeekType } from '../types/levelSubjectType';
import { errorMessage } from '../utils/errors';
import { t, tn } from '../i18n';

type Plan = Omit<CurriculumItem, 'subjectId'>;
const DEFAULT_PLAN: Plan = { hoursPerWeek: 2, week: 'EVERY', isMain: false, examMinutes: null };
const minutesInput = (v: string) => (v === '' ? null : Math.max(15, Math.min(480, Number(v) || 15)));

interface AssignSubjectsToLevelProps {
  level: Level;
  availableSubjects: Subject[];
  onSave: (levelId: number, items: CurriculumItem[], exams: ExamLengths) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const AssignSubjectsToLevel: React.FC<AssignSubjectsToLevelProps> = ({
  level,
  availableSubjects,
  onSave,
  onCancel,
  isLoading = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  // subjectId → its hours and week in this level
  const [selectedSubjects, setSelectedSubjects] = useState<Map<number, Plan>>(new Map());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [exams, setExams] = useState<ExamLengths>({ mainExamMinutes: 120, secondaryExamMinutes: 60 });
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Lazy loading states
  const [displayCount, setDisplayCount] = useState(20);
  const LOAD_MORE_INCREMENT = 20;

  // Initialize selected subjects from level data
  useEffect(() => {
    if (level?.levelSubjects) {
      setSelectedSubjects(
        new Map(
          level.levelSubjects.map((ls) => [
            ls.subject.id,
            { hoursPerWeek: ls.hoursPerWeek, week: ls.week ?? 'EVERY', isMain: ls.isMain ?? false, examMinutes: ls.examMinutes ?? null },
          ]),
        ),
      );
    }
    if (level) {
      setExams({ mainExamMinutes: level.mainExamMinutes ?? 120, secondaryExamMinutes: level.secondaryExamMinutes ?? 60 });
    }
  }, [level]);

  // Filter subjects based on search
  const filteredSubjects = availableSubjects.filter(
    (subject) =>
      subject.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      subject.code.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Get visible subjects based on display count
  const visibleSubjects = filteredSubjects.slice(0, displayCount);
  const hasMore = displayCount < filteredSubjects.length;
  const remainingCount = filteredSubjects.length - displayCount;

  // Reset display count when search changes
  useEffect(() => {
    setDisplayCount(20);
  }, [searchQuery]);

  // Load more subjects
  const loadMore = () => {
    setDisplayCount((prev) => prev + LOAD_MORE_INCREMENT);
  };

  // Toggle subject selection
  const toggleSubject = (subjectId: number) => {
    setSelectedSubjects((prev) => {
      const next = new Map(prev);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.set(subjectId, DEFAULT_PLAN);
      return next;
    });
  };

  const setPlan = (subjectId: number, change: Partial<Plan>) =>
    setSelectedSubjects((prev) => new Map(prev).set(subjectId, { ...(prev.get(subjectId) ?? DEFAULT_PLAN), ...change }));

  // periods a class of this level uses per week: A and B subjects share theirs
  const plans = [...selectedSubjects.values()];
  const hoursIn = (week: WeekType) => plans.filter((p) => p.week === week).reduce((n, p) => n + p.hoursPerWeek, 0);
  const weekA = hoursIn('A');
  const weekB = hoursIn('B');
  const periodsPerWeek = hoursIn('EVERY') + Math.max(weekA, weekB);

  // Handle save
  const handleSave = async () => {
    if (!level?.id) return;

    setIsSaving(true);
    setSaveError(null);
    try {
      const items = [...selectedSubjects].map(([subjectId, plan]) => ({ subjectId, ...plan }));
      await onSave(level.id, items, exams);

      setShowSuccess(true);
      setTimeout(() => {
        onCancel();
      }, 1500);
    } catch (error) {
      setSaveError(errorMessage(error, 'Saving the subjects failed'));
    } finally {
      setIsSaving(false);
    }
  };

  // Get branch style
  const getBranchStyle = (branch?: string | null) => {
    const styles = {
      informatique: 'from-blue-500 to-blue-600',
      science: 'from-green-500 to-green-600',
      economic: 'from-yellow-500 to-yellow-600',
      sport: 'from-orange-500 to-orange-600',
      physic: 'from-purple-500 to-purple-600',
      technique: 'from-red-500 to-red-600',
      default: 'from-slate-500 to-slate-600',
    };
    return (
      styles[branch?.toLowerCase() as keyof typeof styles] || styles.default
    );
  };

  const formatBranch = (branch?: string | null) => {
    if (!branch) return t('General');
    return branch.charAt(0).toUpperCase() + branch.slice(1);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative inline-flex">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            <BookOpen className="w-8 h-8 text-blue-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              {t('Loading data...')}
            </h3>
            <p className="text-sm text-slate-600">
              {t('Please wait while we fetch the information')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <button
              onClick={onCancel}
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
              <span className="font-medium">{t('Back to Levels')}</span>
            </button>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <span className="text-sm text-slate-500">
                {selectedSubjects.size} subject
                {selectedSubjects.size !== 1 ? 's' : ''} selected
              </span>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 sm:px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md hover:shadow-lg"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('Saving...')}
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span className="hidden sm:inline">{t('Save Changes')}</span>
                    <span className="sm:hidden">{t('Save')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Level Info */}
          <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg border border-slate-200">
            <div
              className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-br ${getBranchStyle(
                level?.branch,
              )} flex items-center justify-center text-white font-bold text-xl sm:text-2xl shadow-lg flex-shrink-0`}
            >
              {level?.levelNumber}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-slate-900 truncate">
                {t('Assign Subjects to Level {n}', { n: level?.levelNumber ?? '' })}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {t('Branch: {branch} • Capacity: {min} - {max} students', { branch: formatBranch(level?.branch), min: level?.minStudents || 0, max: level?.maxStudents || 0 })}
              </p>
            </div>
          </div>
        </div>

        {saveError && (
          <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {saveError}
          </div>
        )}

        {/* Success Message */}
        {showSuccess && (
          <div className="bg-green-50 border-s-4 border-green-500 rounded-lg p-4 shadow-sm animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-green-900">
                  {t('Subjects Assigned Successfully!')}
                </h3>
                <p className="text-sm text-green-700 mt-1">
                  {t('Redirecting back to levels list...')}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Available Subjects */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              {/* Search Bar */}
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <div className="relative">
                  <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    placeholder={t('Search subjects by name or code...')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full ps-10 pe-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Subjects Grid */}
              <div className="p-4">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-slate-600" />
                    {t('Available Subjects')}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    {searchQuery ? (
                      <>
                        {t('Showing {shown} of {total} matching subjects', { shown: visibleSubjects.length, total: filteredSubjects.length })}
                      </>
                    ) : (
                      <>
                        {t('Showing {shown} of {total} subjects', { shown: visibleSubjects.length, total: availableSubjects.length })}
                      </>
                    )}
                  </p>
                </div>

                {visibleSubjects.length > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {visibleSubjects.map((subject, index) => {
                        const isSelected = selectedSubjects.has(subject.id);
                        return (
                          <button
                            key={subject.id}
                            onClick={() => toggleSubject(subject.id)}
                            className={`group relative p-4 rounded-lg border-2 transition-all text-start ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50 shadow-md'
                                : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm'
                            }`}
                            style={{
                              animation: `fadeIn 0.3s ease-in-out ${
                                index * 0.02
                              }s backwards`,
                            }}
                          >
                            {/* Selection Indicator */}
                            <div
                              className={`absolute top-3 end-3 w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                                isSelected
                                  ? 'bg-blue-600 scale-100'
                                  : 'bg-slate-200 scale-0 group-hover:scale-100'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="w-4 h-4 text-white" />
                              ) : (
                                <Plus className="w-4 h-4 text-slate-600" />
                              )}
                            </div>

                            {/* Subject Info */}
                            <div className="flex items-start gap-3 pe-8">
                              <div
                                className={`w-12 h-12 rounded-lg bg-gradient-to-br ${getBranchStyle(
                                  level?.branch,
                                )} flex items-center justify-center text-white font-bold text-sm shadow-sm flex-shrink-0`}
                              >
                                {subject.code.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h3
                                  className={`font-semibold text-sm mb-1 transition-colors ${
                                    isSelected
                                      ? 'text-blue-900'
                                      : 'text-slate-900'
                                  }`}
                                >
                                  {subject.name}
                                </h3>
                                <p className="text-xs text-slate-500">
                                  {t('Code')}: {subject.code}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Load More Button */}
                    {hasMore && (
                      <div className="flex justify-center pt-4">
                        <button
                          onClick={loadMore}
                          className="group flex items-center gap-2 px-6 py-3 bg-white border-2 border-slate-200 text-slate-700 rounded-lg font-semibold hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-all shadow-sm hover:shadow-md"
                        >
                          <ChevronDown className="w-5 h-5 group-hover:animate-bounce" />
                          Load More ({remainingCount} remaining)
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500 font-medium">
                      {searchQuery
                        ? t('No subjects match your search')
                        : t('No subjects available')}
                    </p>
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium"
                      >
                        {t('Clear search')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Selected Subjects Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 lg:sticky lg:top-6">
              <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Check className="w-5 h-5 text-blue-600" />
                  {t('Selected Subjects')}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {tn(selectedSubjects.size, '{n} subject assigned to this level', '{n} subjects assigned to this level')} ·{' '}
                  {t('{n} periods a week', { n: periodsPerWeek })}
                </p>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <label className="text-xs text-slate-600">
                    <span className="block font-semibold mb-1">{t('Main subject exam (min)')}</span>
                    <input
                      type="number"
                      name="mainExamMinutes"
                      min={15}
                      max={480}
                      step={15}
                      value={exams.mainExamMinutes}
                      onChange={(e) => setExams({ ...exams, mainExamMinutes: minutesInput(e.target.value) ?? 120 })}
                      className="w-full px-2 py-1 border border-slate-300 rounded-md text-sm bg-white"
                    />
                  </label>
                  <label className="text-xs text-slate-600">
                    <span className="block font-semibold mb-1">{t('Other subject exam (min)')}</span>
                    <input
                      type="number"
                      name="secondaryExamMinutes"
                      min={15}
                      max={480}
                      step={15}
                      value={exams.secondaryExamMinutes}
                      onChange={(e) => setExams({ ...exams, secondaryExamMinutes: minutesInput(e.target.value) ?? 60 })}
                      className="w-full px-2 py-1 border border-slate-300 rounded-md text-sm bg-white"
                    />
                  </label>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  <Star className="inline w-3 h-3 text-amber-500 fill-amber-500" />{' '}
                  {t('marks a main subject (e.g. Maths and Physics in bac Math): its exams come first and last longer.')}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  {t("Set each subject's hours. Week A and Week B subjects alternate in the same periods: e.g. Islamic (A) one week, Art (B) the next.")}
                </p>
                {(weekA > 0 || weekB > 0) && weekA !== weekB && (
                  <p role="status" className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2 mt-2">
                    {t('Week A has {a} h and week B {b} h:', { a: weekA, b: weekB })}{' '}
                    {tn(Math.abs(weekA - weekB), '{n} period stays free in week {week}.', '{n} periods stay free in week {week}.', { week: weekA < weekB ? 'A' : 'B' })}
                  </p>
                )}
              </div>

              <div className="p-4 max-h-[500px] overflow-y-auto">
                {selectedSubjects.size > 0 ? (
                  <div className="space-y-2">
                    {availableSubjects
                      .filter((subject) => selectedSubjects.has(subject.id))
                      .map((subject, index) => {
                        const plan = selectedSubjects.get(subject.id) ?? DEFAULT_PLAN;
                        return (
                        <div
                          key={subject.id}
                          className="group p-3 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                          style={{
                            animation: `fadeIn 0.2s ease-in-out ${
                              index * 0.05
                            }s backwards`,
                          }}
                        >
                          <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getBranchStyle(
                                level?.branch,
                              )} flex items-center justify-center text-white font-bold text-xs shadow-sm flex-shrink-0`}
                            >
                              {subject.code.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm text-slate-900 truncate">
                                {subject.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {subject.code}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => toggleSubject(subject.id)}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            aria-label={t('Remove {name}', { name: subject.name })}
                          >
                            <X className="w-4 h-4" />
                          </button>
                          </div>
                          <div className="flex items-center gap-2 mt-2 ps-[52px]">
                            <button
                              type="button"
                              aria-label={t('{name} is a main subject', { name: subject.name })}
                              aria-pressed={plan.isMain}
                              title={plan.isMain ? t('Main subject') : t('Mark as a main subject')}
                              onClick={() => setPlan(subject.id, { isMain: !plan.isMain })}
                              className={`p-1 rounded-md border ${plan.isMain ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-300'}`}
                            >
                              <Star className={`w-4 h-4 ${plan.isMain ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} />
                            </button>
                            <label className="flex items-center gap-1 text-xs text-slate-600">
                              <input
                                type="number"
                                min={1}
                                max={40}
                                aria-label={t('Hours of {name}', { name: subject.name })}
                                value={plan.hoursPerWeek}
                                onChange={(e) => setPlan(subject.id, { hoursPerWeek: Math.max(1, Math.min(40, Number(e.target.value) || 1)) })}
                                className="w-14 px-2 py-1 border border-slate-300 rounded-md text-sm bg-white"
                              />
                              {t('h')}
                            </label>
                            <select
                              aria-label={t('Week of {name}', { name: subject.name })}
                              value={plan.week}
                              onChange={(e) => setPlan(subject.id, { week: e.target.value as WeekType })}
                              className="flex-1 px-2 py-1 border border-slate-300 rounded-md text-sm bg-white"
                            >
                              {(Object.keys(WEEK_LABELS) as WeekType[]).map((w) => (
                                <option key={w} value={w}>{t(WEEK_LABELS[w])}</option>
                              ))}
                            </select>
                          </div>
                          <label className="flex items-center gap-1 mt-1.5 ps-[52px] text-xs text-slate-600">
                            {t('Exam')}
                            <input
                              type="number"
                              min={15}
                              max={480}
                              step={15}
                              aria-label={t('Exam minutes of {name}', { name: subject.name })}
                              placeholder={String(plan.isMain ? exams.mainExamMinutes : exams.secondaryExamMinutes)}
                              value={plan.examMinutes ?? ''}
                              onChange={(e) => setPlan(subject.id, { examMinutes: minutesInput(e.target.value) })}
                              className="w-16 px-2 py-0.5 border border-slate-300 rounded-md text-xs bg-white"
                            />
                            {t('min')} {plan.examMinutes === null && <span className="text-slate-400">{t('(level default)')}</span>}
                          </label>
                        </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-500 font-medium">
                      {t('No subjects selected yet')}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {t('Click on subjects from the left to add them')}
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Stats */}
              {selectedSubjects.size > 0 && (
                <div className="p-4 border-t border-slate-200 bg-slate-50">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-3 bg-white rounded-lg border border-slate-200">
                      <p className="text-2xl font-bold text-blue-600">
                        {selectedSubjects.size}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">{t('Selected')}</p>
                    </div>
                    <div className="text-center p-3 bg-white rounded-lg border border-slate-200">
                      <p className="text-2xl font-bold text-green-600">
                        {availableSubjects.length - selectedSubjects.size}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">{t('Available')}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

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

        @keyframes slide-in-from-top-2 {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-in {
          animation: slide-in-from-top-2 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default AssignSubjectsToLevel;