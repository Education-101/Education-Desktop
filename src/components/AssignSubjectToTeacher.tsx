import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookOpen,
  Plus,
  X,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader,
} from 'lucide-react';
import { useTeacherSubject } from '../hooks/useTeacherSubject';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchSubjects } from '../api/subject';
import { t, tn } from '../i18n';

interface AssignSubjectToTeacherProps {
  teacherId: number;
  teacherName: string;
  onSuccess?: () => void;
  onClose: () => void;
}

interface SubjectCard {
  id: number;
  name: string;
  code?: string;
  assigned: boolean;
  isLoading?: boolean;
}

const AssignSubjectToTeacher: React.FC<AssignSubjectToTeacherProps> = ({
  teacherId,
  teacherName,
  onSuccess,
  onClose,
}) => {
  const dispatch = useAppDispatch();
  const { subjects: reduxSubjects, loading: subjectsLoading } = useAppSelector(
    (state) => state.subjects,
  );

  const {
    error: assignError,
    assignSubject,
    unassignSubject,
  } = useTeacherSubject(teacherId);

  const [subjectCards, setSubjectCards] = useState<SubjectCard[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'assigned' | 'available'>(
    'all',
  );

  const isMountedRef = useRef(true);
  const successTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    dispatch(fetchSubjects({ page: 1, pageSize: 100, search: '' }));

    return () => {
      isMountedRef.current = false;
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, [dispatch]);

  useEffect(() => {
    if (reduxSubjects && reduxSubjects.length > 0) {
      const cards: SubjectCard[] = reduxSubjects.map((subject) => ({
        id: subject.id,
        name: subject.name,
        code: subject.code,
        assigned: false,
        isLoading: false,
      }));

      if (isMountedRef.current) {
        setSubjectCards(cards);
      }
    }
  }, [reduxSubjects]);

  useEffect(() => {
    if (!teacherId) return;

    const fetchAssignedSubjects = async () => {
      try {
        const result = await window.api.getTeacherSubjects(teacherId);
        if (result.success && result.data) {
          const assignedIds = new Set(
            result.data.map((ts: { subjectId: number }) => ts.subjectId),
          );

          setSubjectCards((prev) =>
            prev.map((subject) => ({
              ...subject,
              assigned: assignedIds.has(subject.id),
            })),
          );
        }
      } catch (error) {
        console.error('Failed to fetch assigned subjects:', error);
      }
    };

    fetchAssignedSubjects();
  }, [teacherId]);

  const getSubjectName = useCallback(
    (subjectId: number): string =>
      subjectCards.find((s) => s.id === subjectId)?.name || t('Subject'),
    [subjectCards],
  );

  /**
   * SIMPLE: Just optimistically update, don't worry about clearing
   * Let the card.assigned state drive the button
   */
  const handleAssignSubject = useCallback(
    async (subjectId: number) => {
      console.log(`🟡 START Assign ${subjectId}`);

      // Optimistically update assigned state
      setSubjectCards((prev) =>
        prev.map((subject) =>
          subject.id === subjectId
            ? { ...subject, assigned: true, isLoading: true }
            : subject,
        ),
      );

      setSuccessMessage(t('{subject} assigned!', { subject: getSubjectName(subjectId) }));
      setShowSuccess(true);

      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
      successTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          setShowSuccess(false);
        }
      }, 3000);

      try {
        console.log(`📡 Calling assignSubject for ${subjectId}`);
        const result = await assignSubject({
          teacherId,
          subjectId,
        });

        console.log(`📬 Response for ${subjectId}:`, result);

        if (!result.success) {
          console.log(`❌ API failed for ${subjectId}`);
          // Revert on failure
          setSubjectCards((prev) =>
            prev.map((subject) =>
              subject.id === subjectId
                ? { ...subject, assigned: false, isLoading: false }
                : subject,
            ),
          );
        } else {
          console.log(`✅ API succeeded for ${subjectId}`);
          // Clear loading on success
          setSubjectCards((prev) =>
            prev.map((subject) =>
              subject.id === subjectId
                ? { ...subject, isLoading: false }
                : subject,
            ),
          );
        }
      } catch (error) {
        console.error(`💥 Error for ${subjectId}:`, error);
        // Revert on error
        setSubjectCards((prev) =>
          prev.map((subject) =>
            subject.id === subjectId
              ? { ...subject, assigned: false, isLoading: false }
              : subject,
          ),
        );
      }

      console.log(`🟢 END Assign ${subjectId}`);
    },
    [teacherId, assignSubject, getSubjectName],
  );

  /**
   * SIMPLE: Just optimistically update, don't worry about clearing
   */
  const handleUnassignSubject = useCallback(
    async (subjectId: number) => {
      if (!window.confirm(t('Are you sure you want to unassign this subject?'))) {
        return;
      }

      console.log(`🟡 START Unassign ${subjectId}`);

      // Optimistically update assigned state
      setSubjectCards((prev) =>
        prev.map((subject) =>
          subject.id === subjectId
            ? { ...subject, assigned: false, isLoading: true }
            : subject,
        ),
      );

      setSuccessMessage(t('{subject} unassigned', { subject: getSubjectName(subjectId) }));
      setShowSuccess(true);

      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
      successTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          setShowSuccess(false);
        }
      }, 3000);

      try {
        console.log(`📡 Calling unassignSubject for ${subjectId}`);
        const result = await unassignSubject(teacherId, subjectId);

        console.log(`📬 Response for ${subjectId}:`, result);

        if (!result.success) {
          console.log(`❌ API failed for ${subjectId}`);
          // Revert on failure
          setSubjectCards((prev) =>
            prev.map((subject) =>
              subject.id === subjectId
                ? { ...subject, assigned: true, isLoading: false }
                : subject,
            ),
          );
        } else {
          console.log(`✅ API succeeded for ${subjectId}`);
          // Clear loading on success
          setSubjectCards((prev) =>
            prev.map((subject) =>
              subject.id === subjectId
                ? { ...subject, isLoading: false }
                : subject,
            ),
          );
        }
      } catch (error) {
        console.error(`💥 Error for ${subjectId}:`, error);
        // Revert on error
        setSubjectCards((prev) =>
          prev.map((subject) =>
            subject.id === subjectId
              ? { ...subject, assigned: true, isLoading: false }
              : subject,
          ),
        );
      }

      console.log(`🟢 END Unassign ${subjectId}`);
    },
    [teacherId, unassignSubject, getSubjectName],
  );

  const getFilteredSubjects = useCallback(() => {
    return subjectCards.filter((subject) => {
      if (filterTab === 'assigned') return subject.assigned;
      if (filterTab === 'available') return !subject.assigned;
      return true;
    });
  }, [subjectCards, filterTab]);

  const filteredSubjects = getFilteredSubjects();
  const assignedCount = subjectCards.filter((s) => s.assigned).length;
  const availableCount = subjectCards.length - assignedCount;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {t('Assign Subjects')}
                </h2>
                <p className="text-blue-100 text-sm mt-1">
                  {teacherName} • {tn(assignedCount, '{n} subject assigned', '{n} subjects assigned')}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>

        <div className="p-8">
          {showSuccess && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 animate-slide-in">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-green-800 font-medium">{successMessage}</p>
            </div>
          )}

          {assignError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <p className="text-red-800 font-medium">{assignError}</p>
            </div>
          )}

          {!subjectsLoading && subjectCards.length > 0 && (
            <div className="flex gap-2 mb-6 border-b border-gray-200">
              {['all', 'assigned', 'available'].map((tab) => (
                <button
                  key={tab}
                  onClick={() =>
                    setFilterTab(tab as 'all' | 'assigned' | 'available')
                  }
                  className={`pb-3 px-4 font-medium text-sm transition-colors border-b-2 ${
                    filterTab === tab
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {t({ all: 'All', assigned: 'Assigned', available: 'Available' }[tab] ?? tab)}
                  {tab === 'assigned' && (
                    <span className="ms-2 bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded-full">
                      {assignedCount}
                    </span>
                  )}
                  {tab === 'available' && (
                    <span className="ms-2 bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full">
                      {availableCount}
                    </span>
                  )}
                  {tab === 'all' && (
                    <span className="ms-2 bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full">
                      {subjectCards.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {subjectsLoading ? (
            <div className="text-center py-12">
              <Loader className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-4" />
              <p className="text-gray-600">{t('Loading subjects...')}</p>
            </div>
          ) : subjectCards.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">{t('No subjects available')}</p>
            </div>
          ) : filteredSubjects.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-8 h-8 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {filterTab === 'assigned'
                  ? t('No subjects assigned yet')
                  : t('All subjects are assigned')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSubjects.map((subject) => (
                <div
                  key={subject.id}
                  className={`rounded-lg border-2 transition-all ${
                    subject.assigned
                      ? 'border-green-300 bg-green-50 hover:border-green-400'
                      : 'border-gray-200 bg-white hover:border-indigo-300'
                  }`}
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">
                          {subject.name}
                        </h3>
                        {subject.code && (
                          <p className="text-xs text-gray-500 mt-1">
                            Code: {subject.code}
                          </p>
                        )}
                      </div>
                      {subject.assigned && (
                        <div className="flex-shrink-0 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                          <svg
                            className="w-4 h-4 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-gray-200 px-4 py-3">
                    {subject.assigned ? (
                      <button
                        onClick={() => handleUnassignSubject(subject.id)}
                        disabled={subject.isLoading}
                        className="w-full px-3 py-2 text-red-600 hover:bg-red-50 rounded font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {subject.isLoading ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin" />
                            {t('Removing...')}
                          </>
                        ) : (
                          <>
                            <Trash2 className="w-4 h-4" />
                            {t('Unassign')}
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleAssignSubject(subject.id)}
                        disabled={subject.isLoading}
                        className="w-full bg-indigo-600 text-white px-3 py-2 rounded font-medium text-sm hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {subject.isLoading ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin" />
                            {t('Assigning...')}
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4" />
                            {t('Assign')}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {subjectCards.length > 0 && (
            <div className="mt-8 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-indigo-600 font-medium">
                    {t('Assigned')}
                  </p>
                  <p className="text-2xl font-bold text-indigo-900 mt-1">
                    {assignedCount}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-indigo-600 font-medium">
                    {t('Available')}
                  </p>
                  <p className="text-2xl font-bold text-indigo-900 mt-1">
                    {availableCount}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-indigo-600 font-medium">{t('Total')}</p>
                  <p className="text-2xl font-bold text-indigo-900 mt-1">
                    {subjectCards.length}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-gray-50 px-8 py-4 rounded-b-2xl border-t border-gray-200 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg transition-colors"
          >
            {t('Close')}
          </button>
          <button
            onClick={() => {
              onSuccess?.();
              onClose();
            }}
            className="px-6 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            {t('Done')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssignSubjectToTeacher;
