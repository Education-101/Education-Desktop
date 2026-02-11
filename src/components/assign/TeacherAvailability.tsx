import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Plus,
  Trash2,
  Save,
  AlertCircle,
  Check,
} from 'lucide-react';
import { useTeacherForm } from '../../hooks/useTeacher';
import { Teacher } from '../../types/teacherType';

interface TimeSlot {
  id?: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

interface TeacherAvailabilityProps {
  teacherId?: number;
  teacherName?: string;
  existingAvailability?: TimeSlot[];
  onCancel: () => void;
  teacher: Teacher;
}

const DAYS = [
  { value: 0, label: 'Monday', short: 'Mon' },
  { value: 1, label: 'Tuesday', short: 'Tue' },
  { value: 2, label: 'Wednesday', short: 'Wed' },
  { value: 3, label: 'Thursday', short: 'Thu' },
  { value: 4, label: 'Friday', short: 'Fri' },
  { value: 5, label: 'Saturday', short: 'Sat' },
  { value: 6, label: 'Sunday', short: 'Sun' },
];

// Generate time options from 7:00 AM to 10:00 PM
const generateTimeOptions = () => {
  const times: string[] = [];
  for (let hour = 7; hour <= 22; hour++) {
    times.push(`${hour.toString().padStart(2, '0')}:00`);
    if (hour < 22) {
      times.push(`${hour.toString().padStart(2, '0')}:30`);
    }
  }
  return times;
};

const TIME_OPTIONS = generateTimeOptions();

const TeacherAvailability: React.FC<TeacherAvailabilityProps> = ({
  teacherId,
  teacherName,
  existingAvailability = [],
  onCancel,
  teacher,
}) => {
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('12:00');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const { handleTeacherAvailability } = useTeacherForm({});

  useEffect(() => {
    if (existingAvailability.length > 0) {
      setTimeSlots(existingAvailability);
    }
  }, [existingAvailability]);

  // Add new time slot
  const handleAddSlot = () => {
    if (selectedDay === null) {
      setError('Please select a day');
      return;
    }

    if (startTime >= endTime) {
      setError('End time must be after start time');
      return;
    }

    // Check for overlapping slots on the same day
    const hasOverlap = timeSlots.some((slot) => {
      if (slot.dayOfWeek !== selectedDay) return false;

      const slotStart = slot.startTime;
      const slotEnd = slot.endTime;

      return (
        (startTime >= slotStart && startTime < slotEnd) ||
        (endTime > slotStart && endTime <= slotEnd) ||
        (startTime <= slotStart && endTime >= slotEnd)
      );
    });

    if (hasOverlap) {
      setError('This time slot overlaps with an existing one');
      return;
    }

    const newSlot: TimeSlot = {
      dayOfWeek: selectedDay,
      startTime,
      endTime,
    };

    setTimeSlots([...timeSlots, newSlot]);
    setError(null);
    // setSelectedDay(null);
    setStartTime('08:00');
    setEndTime('12:00');
  };

  // Remove time slot
  const handleRemoveSlot = (index: number) => {
    setTimeSlots(timeSlots.filter((_, i) => i !== index));
  };
  const handleWorkHourByWeek = (slots: TimeSlot[]) => {
    // Calculate total hours as a number
    const totalHours = slots.reduce((total, slot) => {
      const [startH, startM] = slot.startTime.split(':').map(Number);
      const [endH, endM] = slot.endTime.split(':').map(Number);

      // Handle cases where endTime < startTime (overnight)
      let hours = endH - startH + (endM - startM) / 60;
      if (hours < 0) hours += 24;

      return total + hours;
    }, 0);

    // Return total hours as a number
    return Number(totalHours.toFixed(1));
  };
  // Save availability
  const handleSave = async () => {
    if (timeSlots.length === 0) {
      setError('Please add at least one time slot');
      return;
    }
    if (!teacherId) {
      setError('Please choose the teacher');
      return;
    }

    setIsSaving(true);
    setError(null);

    const totalHours = handleWorkHourByWeek(timeSlots);

    // Block save if exceeds max hours
    if (totalHours > teacher.maxHoursPerWeek) {
      setError(
        `Teacher can't work more than ${teacher.maxHoursPerWeek} hours per week`,
      );
      setIsSaving(false);
      return;
    }

    try {
      await handleTeacherAvailability({ teacherId, slots: timeSlots });
      setShowSuccess(true);

      setTimeout(() => {
        onCancel();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to save availability');
    } finally {
      setIsSaving(false);
    }
  };

  console.log(timeSlots, '=======');
  const hasMultipleSlotsPerDay = (slotsByDay: Record<string, TimeSlot[]>) => {
    // Check if any day has 2 or more slots
    return Object.values(slotsByDay).some((slots) => slots.length >= 2) ? 1 : 0;
  };
  // Group slots by day for display
  const slotsByDay = timeSlots.reduce(
    (acc, slot, index) => {
      if (!acc[slot.dayOfWeek]) {
        acc[slot.dayOfWeek] = [];
      }
      acc[slot.dayOfWeek].push({ ...slot, index });
      return acc;
    },
    {} as Record<number, (TimeSlot & { index: number })[]>,
  );

  // Sort slots within each day
  Object.keys(slotsByDay).forEach((day) => {
    slotsByDay[Number(day)].sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    );
  });

  const getDayColor = (dayIndex: number) => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-green-500 to-green-600',
      'from-yellow-500 to-yellow-600',
      'from-orange-500 to-orange-600',
      'from-purple-500 to-purple-600',
      'from-pink-500 to-pink-600',
      'from-indigo-500 to-indigo-600',
    ];
    return colors[dayIndex];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-600" />
              Teacher Availability
            </h2>
            {teacherName && (
              <p className="text-sm text-slate-600 mt-1">
                Managing schedule for{' '}
                <span className="font-semibold">{teacherName}</span>
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || timeSlots.length === 0}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md hover:shadow-lg"
            >
              {isSaving ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Availability
                </>
              )}
            </button>
          </div>
        </div>

        {/* Success Message */}
        {showSuccess && (
          <div className="mb-4 bg-green-50 border-l-4 border-green-500 rounded-lg p-4 animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-green-900">
                  Availability Saved Successfully!
                </h3>
                <p className="text-sm text-green-700 mt-1">Redirecting...</p>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Add Time Slot Form */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-100">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add New Time Slot
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Day Selection */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Day
              </label>
              <select
                value={selectedDay ?? ''}
                onChange={(e) =>
                  setSelectedDay(e.target.value ? Number(e.target.value) : null)
                }
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                <option value="">Select day</option>
                {DAYS.map((day) => (
                  <option key={day.value} value={day.value}>
                    {day.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Start Time */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Start Time
              </label>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                {TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>

            {/* End Time */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                End Time
              </label>
              <select
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                {TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>

            {/* Add Button */}
            <div className="flex items-end">
              <button
                onClick={handleAddSlot}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Slot
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Schedule View */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-slate-600" />
          Weekly Schedule ({timeSlots.length} time slot
          {timeSlots.length !== 1 ? 's' : ''})
        </h3>

        {timeSlots.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {DAYS.map((day) => {
              const daySlots = slotsByDay[day.value] || [];
              const hasSlots = daySlots.length > 0;

              return (
                <div
                  key={day.value}
                  className={`rounded-lg border-2 transition-all ${
                    hasSlots
                      ? 'border-blue-200 bg-blue-50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div
                    className={`px-4 py-3 rounded-t-lg bg-gradient-to-r ${getDayColor(
                      day.value,
                    )}`}
                  >
                    <h4 className="font-semibold text-white flex items-center justify-between">
                      <span>{day.label}</span>
                      <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
                        {daySlots.length} slot{daySlots.length !== 1 ? 's' : ''}
                      </span>
                    </h4>
                  </div>
                  <div className="p-3 space-y-2">
                    {hasSlots ? (
                      daySlots.map((slot) => (
                        <div
                          key={slot.index}
                          className="group flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <Clock className="w-4 h-4 text-slate-400" />
                            <span className="text-sm font-medium text-slate-900">
                              {slot.startTime} - {slot.endTime}
                            </span>
                          </div>
                          <button
                            onClick={() => handleRemoveSlot(slot.index)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            aria-label="Remove time slot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-400 text-center py-4">
                        No availability
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No time slots added yet</p>
            <p className="text-sm text-slate-400 mt-1">
              Use the form above to add availability
            </p>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      {timeSlots.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Availability Summary
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-100">
              <p className="text-3xl font-bold text-blue-600">
                {timeSlots.length}
              </p>
              <p className="text-sm text-slate-600 mt-1">Total Slots</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-100">
              <p className="text-3xl font-bold text-green-600">
                {Object.keys(slotsByDay).length}
              </p>
              <p className="text-sm text-slate-600 mt-1">Active Days</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-100">
              <p className="text-3xl font-bold text-purple-600">
                {hasMultipleSlotsPerDay(slotsByDay)}
              </p>
              <p className="text-sm text-slate-600 mt-1">Max/Day</p>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-100">
              <p className="text-3xl font-bold text-orange-600">
                {handleWorkHourByWeek(timeSlots).toFixed(1)}
              </p>
              <p className="text-sm text-slate-600 mt-1">Total Hours</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherAvailability;
