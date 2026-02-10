import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  X,
  Clock,
  Trash2,
  Edit2,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  GraduationCap,
} from 'lucide-react';

import { useTeacherClass } from '../../hooks/useTeacherClass';

interface AssignTeacherToClassProps {
  classId: number;
  className: string;
  levelName: string;
  onSuccess?: () => void;
  onClose: () => void;
}

interface TeacherCard {
  id: number;
  name: string;
  email?: string;
  assigned: boolean;
  selectedSubject?: {
    id: number;
    name: string;
  };
  selectedHours?: number;
}

interface SubjectOption {
  id: number;
  name: string;
  code?: string;
  hoursPerWeek: number;
}

const AssignTeacherToClass: React.FC<AssignTeacherToClassProps> = ({
  classId,
  className,
  levelName,
  onSuccess,
  onClose,
}) => {
  const { teachers, loading: teachersLoading } = useTeachers();
  const { classSubjects } = useClassSubject(classId);

  const {
    assignments,
    loading,
    error,
    assignClassToTeacher,
    unassignClassFromTeacher,
    updateMaxHours,
  } = useTeacherClass();

  const [teacherCards, setTeacherCards] = useState<TeacherCard[]>([]);
  const [editingTeacherId, setEditingTeacherId] = useState<number | null>(null);
  const [editingSubject, setEditingSubject] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [editingHours, setEditingHours] = useState<number>(20);
  const [selectedSubjects, setSelectedSubjects] = useState<{
    [key: number]: { id: number; name: string };
  }>({});
  const [selectedHours, setSelectedHours] = useState<{ [key: number]: number }>(
    {},
  );
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'assigned' | 'available'>(
    'all',
  );
  const [expandedTeacherId, setExpandedTeacherId] = useState<number | null>(
    null,
  );

  // Initialize teacher cards
  useEffect(() => {
    if (teachers.length > 0 && classSubjects.length > 0) {
      // Get already assigned teachers for this class
      const assignedTeacherIds = new Set(
        assignments
          .filter((a) => a.classId === classId)
          .map((a) => a.teacherId),
      );

      const cards: TeacherCard[] = teachers.map((teacher) => {
        const isAssigned = assignedTeacherIds.has(teacher.id);
        const teacherAssignment = assignments.find(
          (a) => a.teacherId === teacher.id && a.classId === classId,
        );

        return {
          id: teacher.id,
          name: teacher.name,
          email: teacher.email,
          assigned: isAssigned,
          selectedSubject: teacherAssignment
            ? {
                id: teacherAssignment.subject.id,
                name: teacherAssignment.subject.name,
              }
            : undefined,
          selectedHours: teacherAssignment?.maxHoursPerWeek || 20,
        };
      });

      setTeacherCards(cards);

      // Initialize selected subjects and hours
      const subjectMap: { [key: number]: { id: number; name: string } } = {};
      const hoursMap: { [key: number]: number } = {};

      cards.forEach((card) => {
        if (card.selectedSubject) {
          subjectMap[card.id] = card.selectedSubject;
          hoursMap[card.id] = card.selectedHours || 20;
        }
      });

      setSelectedSubjects(subjectMap);
      setSelectedHours(hoursMap);
    }
  }, [teachers, classSubjects, assignments, classId]);

  const handleAssignTeacher = async (teacherId: number) => {
    const selectedSubject = selectedSubjects[teacherId];
    const selectedHour = selectedHours[teacherId] || 20;

    if (!selectedSubject) {
      alert('Please select a subject for this teacher');
      return;
    }

    const result = await assignClassToTeacher(
      teacherId,
      classId,
      selectedSubject.id,
      selectedHour,
    );

    if (result.success) {
      setTeacherCards((prev) =>
        prev.map((card) =>
          card.id === teacherId
            ? {
                ...card,
                assigned: true,
                selectedSubject,
                selectedHours: selectedHour,
              }
            : card,
        ),
      );

      setSuccessMessage(
        `${result.data.teacher.name} assigned to ${selectedSubject.name}`,
      );
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const handleUnassignTeacher = async (teacherId: number) => {
    const selectedSubject = selectedSubjects[teacherId];
    if (!selectedSubject) return;

    const result = await unassignClassFromTeacher(
      teacherId,
      classId,
      selectedSubject.id,
    );

    if (result.success) {
      setTeacherCards((prev) =>
        prev.map((card) =>
          card.id === teacherId
            ? { ...card, assigned: false, selectedSubject: undefined }
            : card,
        ),
      );

      setSuccessMessage('Teacher unassigned');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const handleUpdateHours = async (teacherId: number) => {
    const selectedSubject = selectedSubjects[teacherId];
    if (!selectedSubject) return;

    const result = await updateMaxHours(
      teacherId,
      classId,
      selectedSubject.id,
      editingHours,
    );

    if (result.success) {
      setSelectedHours((prev) => ({
        ...prev,
        [teacherId]: editingHours,
      }));

      setTeacherCards((prev) =>
        prev.map((card) =>
          card.id === teacherId
            ? { ...card, selectedHours: editingHours }
            : card,
        ),
      );

      setEditingTeacherId(null);
      setSuccessMessage('Max hours updated');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const getFilteredCards = () => {
    return teacherCards.filter((card) => {
      if (filterTab === 'assigned') return card.assigned;
      if (filterTab === 'available') return !card.assigned;
      return true;
    });
  };

  const getTeacherSubjects = (teacherId: number): SubjectOption[] => {
    // Filter class subjects to show only those taught by this teacher
    // You would need to check if teacher teaches the subject from teacherSubjects
    return classSubjects.map((cs) => ({
      id: cs.subjectId,
      name: cs.subject.name,
      code: cs.subject.code,
      hoursPerWeek: cs.hoursPerWeek,
    }));
  };

  const filteredCards = getFilteredCards();
  const assignedCount = teacherCards.filter((c) => c.assigned).length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-8 py-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Assign Teachers
                </h2>
                <p className="text-purple-100 text-sm mt-1">
                  {className} • {levelName} • {assignedCount} teacher
                  {assignedCount !== 1 ? 's' : ''} assigned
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

        {/* Content */}
        <div className="p-8">
          {/* Success Message */}
          {showSuccess && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 animate-slide-in">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-green-800 font-medium">{successMessage}</p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <p className="text-red-800 font-medium">{error}</p>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex gap-2 mb-6 border-b border-gray-200">
            {['all', 'assigned', 'available'].map((tab) => (
              <button
                key={tab}
                onClick={() =>
                  setFilterTab(tab as 'all' | 'assigned' | 'available')
                }
                className={`pb-3 px-4 font-medium text-sm transition-colors border-b-2 ${
                  filterTab === tab
                    ? 'border-purple-600 text-purple-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'assigned' && (
                  <span className="ml-2 bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded-full">
                    {assignedCount}
                  </span>
                )}
                {tab === 'available' && (
                  <span className="ml-2 bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full">
                    {teacherCards.length - assignedCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Class Subjects Info */}
          {classSubjects.length > 0 && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-900 text-sm mb-2">
                    Class Subjects
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {classSubjects.map((cs) => (
                      <span
                        key={cs.id}
                        className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm"
                      >
                        <BookOpen className="w-3 h-3" />
                        {cs.subject.name}
                        <span className="text-xs text-blue-600 ml-1">
                          ({cs.hoursPerWeek}h)
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Teachers List */}
          {teachersLoading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-gray-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading teachers...</p>
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="text-center py-12">
              <GraduationCap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">
                {filterTab === 'assigned'
                  ? 'No teachers assigned yet'
                  : 'No teachers available'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCards.map((card) => (
                <div
                  key={card.id}
                  className={`border-2 rounded-lg transition-all ${
                    card.assigned
                      ? 'border-green-300 bg-green-50'
                      : 'border-gray-200 bg-white hover:border-purple-300'
                  }`}
                >
                  {/* Card Header - Clickable to expand */}
                  <button
                    onClick={() =>
                      setExpandedTeacherId(
                        expandedTeacherId === card.id ? null : card.id,
                      )
                    }
                    className="w-full p-4 flex items-start justify-between hover:bg-black/5 transition-colors text-left"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold">
                          {card.name.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">
                            {card.name}
                          </h3>
                          {card.email && (
                            <p className="text-sm text-gray-500">
                              {card.email}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {card.assigned && (
                        <div className="flex items-center gap-2">
                          <div className="flex-shrink-0 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                            <svg
                              className="w-3 h-3 text-white"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={3}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </div>
                          <span className="text-sm font-medium text-gray-700">
                            {card.selectedSubject?.name}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>

                  {/* Expanded Details */}
                  {expandedTeacherId === card.id && (
                    <div className="border-t border-gray-200 p-4 space-y-4">
                      {/* Subject Selection */}
                      {classSubjects.length > 0 && (
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Select Subject
                          </label>
                          <select
                            value={selectedSubjects[card.id]?.id || ''}
                            onChange={(e) => {
                              const subjectId = parseInt(e.target.value);
                              const subject = classSubjects.find(
                                (cs) => cs.subjectId === subjectId,
                              );
                              if (subject) {
                                setSelectedSubjects((prev) => ({
                                  ...prev,
                                  [card.id]: {
                                    id: subject.subjectId,
                                    name: subject.subject.name,
                                  },
                                }));
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                          >
                            <option value="">-- Choose Subject --</option>
                            {classSubjects.map((cs) => (
                              <option key={cs.id} value={cs.subjectId}>
                                {cs.subject.name} ({cs.hoursPerWeek}h/week)
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Hours Selection/Display */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          Max Hours per Week
                        </label>
                        {card.assigned && editingTeacherId !== card.id ? (
                          <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                            <span className="font-medium text-gray-700">
                              {selectedHours[card.id] || 20}h/week
                            </span>
                            <button
                              onClick={() => {
                                setEditingTeacherId(card.id);
                                setEditingSubject(
                                  selectedSubjects[card.id] || null,
                                );
                                setEditingHours(selectedHours[card.id] || 20);
                              }}
                              className="text-purple-600 hover:text-purple-700 font-medium text-sm"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : card.assigned && editingTeacherId === card.id ? (
                          <div className="space-y-3">
                            <input
                              type="number"
                              min="1"
                              max="40"
                              value={editingHours}
                              onChange={(e) =>
                                setEditingHours(parseInt(e.target.value))
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleUpdateHours(card.id)}
                                disabled={loading}
                                className="flex-1 bg-purple-600 text-white px-3 py-2 rounded-lg font-medium text-sm hover:bg-purple-700 disabled:opacity-50 transition-colors"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingTeacherId(null)}
                                className="flex-1 bg-gray-200 text-gray-700 px-3 py-2 rounded-lg font-medium text-sm hover:bg-gray-300 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <select
                            value={selectedHours[card.id] || 20}
                            onChange={(e) =>
                              setSelectedHours((prev) => ({
                                ...prev,
                                [card.id]: parseInt(e.target.value),
                              }))
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                          >
                            {[1, 2, 3, 4, 5, 10, 15, 20, 25, 30].map((h) => (
                              <option key={h} value={h}>
                                {h}h/week
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 pt-2">
                        {card.assigned ? (
                          <>
                            {editingTeacherId === card.id ? null : (
                              <button
                                onClick={() => handleUnassignTeacher(card.id)}
                                disabled={loading}
                                className="flex-1 bg-red-100 text-red-700 px-3 py-2 rounded-lg font-medium text-sm hover:bg-red-200 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                              >
                                <Trash2 className="w-4 h-4" />
                                Unassign
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            onClick={() => handleAssignTeacher(card.id)}
                            disabled={loading || !selectedSubjects[card.id]}
                            className="w-full bg-purple-600 text-white px-3 py-2 rounded-lg font-medium text-sm hover:bg-purple-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                          >
                            {loading ? (
                              <>
                                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Assigning...
                              </>
                            ) : (
                              <>
                                <Plus className="w-4 h-4" />
                                Assign
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Summary Card */}
          <div className="mt-8 p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-purple-600 font-medium">
                  Teachers Assigned
                </p>
                <p className="text-2xl font-bold text-purple-900 mt-1">
                  {assignedCount}
                </p>
              </div>
              <div>
                <p className="text-sm text-purple-600 font-medium">
                  Available Teachers
                </p>
                <p className="text-2xl font-bold text-purple-900 mt-1">
                  {teacherCards.length - assignedCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-8 py-4 rounded-b-2xl border-t border-gray-200 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg transition-colors"
          >
            Close
          </button>
          <button
            onClick={() => {
              onSuccess?.();
              onClose();
            }}
            className="px-6 py-2 bg-purple-600 text-white font-medium hover:bg-purple-700 rounded-lg transition-colors flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssignTeacherToClass;
