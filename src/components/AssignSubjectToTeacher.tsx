import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  X,
  ChevronRight,
  Clock,
  Trash2,
  Edit2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useTeacherSubject } from "../hooks/useTeacherSubject";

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
  hoursPerWeek: number;
  assigned: boolean;
  selectedHours?: number;
}

const AssignSubjectToTeacher: React.FC<AssignSubjectToTeacherProps> = ({
  teacherId,
  teacherName,
  onSuccess,
  onClose,
}) => {
  // const { subjects, loading: subjectsLoading } = useSubjects();
  const subjects = [
    {
      id: 1,
      name: "history",
      code: "123",
      hoursPerWeek: 15,
    },
  ];
  const subjectsLoading = false;
  const {
    teacherSubjects,
    loading,
    error,
    assignSubject,
    unassignSubject,
    isSubjectAssigned,
    getMaxHoursForSubject,
    getTotalMaxHours,
  } = useTeacherSubject(teacherId);

  const [subjectCards, setSubjectCards] = useState<SubjectCard[]>([]);
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [editingHours, setEditingHours] = useState<number>(20);
  const [selectedHours, setSelectedHours] = useState<{ [key: number]: number }>(
    {},
  );
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "assigned" | "available">(
    "all",
  );

  // Initialize subject cards
  useEffect(() => {
    if (subjects.length > 0) {
      const cards: SubjectCard[] = subjects.map((subject) => ({
        id: subject.id,
        name: subject.name,
        code: subject.code,
        hoursPerWeek: subject.hoursPerWeek,
        assigned: isSubjectAssigned(subject.id),
        selectedHours: getMaxHoursForSubject(subject.id) || 20,
      }));
      setSubjectCards(cards);

      // Initialize selected hours
      const hoursMap: { [key: number]: number } = {};
      cards.forEach((card) => {
        hoursMap[card.id] = card.selectedHours || 20;
      });
      setSelectedHours(hoursMap);
    }
  }, [subjects, isSubjectAssigned, getMaxHoursForSubject]);

  const handleAssignSubject = async (subjectId: number) => {
    const maxHours = selectedHours[subjectId] || 20;

    const result = await assignSubject({
      teacherId,
      subjectId,
      maxHoursPerWeek: maxHours,
    });

    if (result.success) {
      setSubjectCards((prev) =>
        prev.map((card) =>
          card.id === subjectId ? { ...card, assigned: true } : card,
        ),
      );

      setSuccessMessage(`Subject assigned successfully (${maxHours}h/week)`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const handleUnassignSubject = async (subjectId: number) => {
    const result = await unassignSubject(teacherId, subjectId);

    if (result.success) {
      setSubjectCards((prev) =>
        prev.map((card) =>
          card.id === subjectId ? { ...card, assigned: false } : card,
        ),
      );

      setSuccessMessage("Subject unassigned");
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const handleUpdateHours = async (subjectId: number) => {
    const result = await assignSubject({
      teacherId,
      subjectId,
      maxHoursPerWeek: editingHours,
    });

    if (result.success) {
      setSelectedHours((prev) => ({
        ...prev,
        [subjectId]: editingHours,
      }));

      setSubjectCards((prev) =>
        prev.map((card) =>
          card.id === subjectId
            ? { ...card, selectedHours: editingHours }
            : card,
        ),
      );

      setEditingSubjectId(null);
      setSuccessMessage("Max hours updated");
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const getFilteredCards = () => {
    return subjectCards.filter((card) => {
      if (filterTab === "assigned") return card.assigned;
      if (filterTab === "available") return !card.assigned;
      return true;
    });
  };

  const filteredCards = getFilteredCards();
  const assignedCount = subjectCards.filter((c) => c.assigned).length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Assign Subjects
                </h2>
                <p className="text-blue-100 text-sm mt-1">
                  {teacherName} • {assignedCount} subject
                  {assignedCount !== 1 ? "s" : ""} assigned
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
            {["all", "assigned", "available"].map((tab) => (
              <button
                key={tab}
                onClick={() =>
                  setFilterTab(tab as "all" | "assigned" | "available")
                }
                className={`pb-3 px-4 font-medium text-sm transition-colors border-b-2 ${
                  filterTab === tab
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === "assigned" && (
                  <span className="ml-2 bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded-full">
                    {assignedCount}
                  </span>
                )}
                {tab === "available" && (
                  <span className="ml-2 bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full">
                    {subjectCards.length - assignedCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Subjects Grid */}
          {subjectsLoading || !subjectCards.length ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading subjects...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCards.map((card) => (
                <div
                  key={card.id}
                  className={`relative group rounded-lg border-2 transition-all ${
                    card.assigned
                      ? "border-green-300 bg-green-50 hover:border-green-400"
                      : "border-gray-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  {/* Card Content */}
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 text-sm">
                          {card.name}
                        </h3>
                        {card.code && (
                          <p className="text-xs text-gray-500 mt-1">
                            {card.code}
                          </p>
                        )}
                      </div>
                      {card.assigned && (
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
                      )}
                    </div>

                    {/* Hours Display/Edit */}
                    {card.assigned && editingSubjectId !== card.id ? (
                      <div className="flex items-center gap-2 mb-3">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">
                          {selectedHours[card.id] || card.selectedHours || 20}
                          h/week
                        </span>
                      </div>
                    ) : card.assigned && editingSubjectId === card.id ? (
                      <div className="flex items-center gap-2 mb-3">
                        <input
                          type="number"
                          min="1"
                          max="40"
                          value={editingHours}
                          onChange={(e) =>
                            setEditingHours(parseInt(e.target.value))
                          }
                          className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                        <span className="text-sm text-gray-600">h/week</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mb-3">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <select
                          value={selectedHours[card.id] || 20}
                          onChange={(e) =>
                            setSelectedHours((prev) => ({
                              ...prev,
                              [card.id]: parseInt(e.target.value),
                            }))
                          }
                          className="text-sm font-medium text-gray-700 border border-gray-300 rounded px-2 py-1"
                        >
                          {[1, 2, 3, 4, 5, 10, 15, 20, 25, 30].map((h) => (
                            <option key={h} value={h}>
                              {h}h/week
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Subject Hours Info */}
                    <p className="text-xs text-gray-500">
                      Course: {card.hoursPerWeek}h/week
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="border-t border-gray-200 px-4 py-3 flex gap-2">
                    {card.assigned ? (
                      <>
                        {editingSubjectId === card.id ? (
                          <>
                            <button
                              onClick={() => handleUpdateHours(card.id)}
                              disabled={loading}
                              className="flex-1 bg-indigo-600 text-white px-3 py-2 rounded font-medium text-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                            >
                              {loading ? (
                                <>
                                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  Saving...
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-4 h-4" />
                                  Save
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => setEditingSubjectId(null)}
                              className="px-3 py-2 text-gray-700 hover:bg-gray-100 rounded font-medium text-sm transition-colors"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setEditingSubjectId(card.id);
                                setEditingHours(selectedHours[card.id] || 20);
                              }}
                              className="flex-1 bg-indigo-100 text-indigo-700 px-3 py-2 rounded font-medium text-sm hover:bg-indigo-200 transition-colors flex items-center justify-center gap-2"
                            >
                              <Edit2 className="w-4 h-4" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleUnassignSubject(card.id)}
                              disabled={loading}
                              className="px-3 py-2 text-red-600 hover:bg-red-50 rounded font-medium text-sm transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() => handleAssignSubject(card.id)}
                        disabled={loading}
                        className="w-full bg-indigo-600 text-white px-3 py-2 rounded font-medium text-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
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
              ))}
            </div>
          )}

          {/* Summary Card */}
          <div className="mt-8 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-indigo-600 font-medium">
                  Subjects Assigned
                </p>
                <p className="text-2xl font-bold text-indigo-900 mt-1">
                  {assignedCount}
                </p>
              </div>
              <div>
                <p className="text-sm text-indigo-600 font-medium">
                  Total Max Hours
                </p>
                <p className="text-2xl font-bold text-indigo-900 mt-1">
                  {getTotalMaxHours()}h
                </p>
              </div>
              <div>
                <p className="text-sm text-indigo-600 font-medium">
                  Avg Hours/Subject
                </p>
                <p className="text-2xl font-bold text-indigo-900 mt-1">
                  {assignedCount > 0
                    ? (getTotalMaxHours() / assignedCount).toFixed(1)
                    : 0}
                  h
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
            className="px-6 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssignSubjectToTeacher;
