import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { AttendanceMark, AttendanceStatus, STATUS_LABEL, STATUS_STYLE } from '../types/studentTypes';
import { shortDate, t } from '../i18n';

/** A lesson's date and time, e.g. "Mon 16 Nov · 08:00–09:00". */
export const LessonTime: React.FC<{ of: { date: string; startTime: string; endTime: string } }> = ({ of: r }) => (
  <span className="whitespace-nowrap">
    {shortDate(r.date)} · <span dir="ltr">{r.startTime}–{r.endTime}</span>
  </span>
);

/** An absence mark an admin can correct (e.g. a doctor's note). */
export const AttendanceRow: React.FC<{ mark: AttendanceMark; canManage: boolean; showStudent?: boolean; onSaved: () => void }> = ({
  mark,
  canManage,
  showStudent,
  onSaved,
}) => {
  const navigate = useNavigate();
  const [editing, setEditing] = useState<{ status: AttendanceStatus; note: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!editing) return;
    const result = await window.api.updateAttendance(mark.id, { status: editing.status, note: editing.note || null });
    if (!result.success) return setError(result.error);
    setEditing(null);
    setError(null);
    onSaved();
  };

  return (
    <tr className="align-top">
      <td className="px-4 py-2.5">
        <LessonTime of={mark} />
      </td>
      {showStudent && (
        <td className="px-4 py-2.5">
          <button onClick={() => navigate(`/students/${mark.studentId}`)} className="font-medium text-gray-900 hover:text-indigo-700 hover:underline text-start">
            {mark.student?.name}
          </button>
        </td>
      )}
      {showStudent && <td className="px-4 py-2.5">{mark.class?.name ?? '—'}</td>}
      <td className="px-4 py-2.5">{mark.subject?.name ?? '—'}</td>
      <td className="px-4 py-2.5">{mark.teacher?.name ?? '—'}</td>
      <td className="px-4 py-2.5">
        {editing ? (
          <div className="space-y-1.5">
            <select
              aria-label={t('Status')}
              className="border border-gray-300 rounded-md px-2 py-1 text-sm"
              value={editing.status}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as AttendanceStatus })}
            >
              {(['ABSENT', 'LATE', 'PRESENT'] as const).map((s) => (
                <option key={s} value={s}>
                  {t(STATUS_LABEL[s])}
                </option>
              ))}
            </select>
            <input
              aria-label={t('Note')}
              className="border border-gray-300 rounded-md px-2 py-1 text-sm w-full"
              placeholder={t('Note (e.g. doctor’s note)')}
              value={editing.note}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
            />
            <div className="flex gap-1">
              <button onClick={save} className="p-1 text-emerald-700 hover:bg-emerald-50 rounded-md" aria-label={t('Save')}>
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => setEditing(null)} className="p-1 text-gray-500 hover:bg-gray-100 rounded-md" aria-label={t('Cancel')}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {error && <p className="text-xs text-red-700">{error}</p>}
          </div>
        ) : (
          <div>
            <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${STATUS_STYLE[mark.status]}`}>{t(STATUS_LABEL[mark.status])}</span>
            {mark.note && <p className="text-xs text-gray-600 mt-1">{mark.note}</p>}
          </div>
        )}
      </td>
      <td className="px-4 py-2.5 text-end">
        {canManage && !editing && (
          <button
            onClick={() => setEditing({ status: mark.status, note: mark.note ?? '' })}
            className="px-2 py-1 text-xs text-indigo-700 hover:bg-indigo-50 rounded-md"
          >
            {t('Correct')}
          </button>
        )}
      </td>
    </tr>
  );
};
