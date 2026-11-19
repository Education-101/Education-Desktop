import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, Check, Plus, Trash2, X } from "lucide-react";
import Button from "../components/Button";
import { useAppSelector } from "../redux/hooks";
import { useCanManage } from "../hooks/useCanManage";
import { DAYS, dayName, TimeSlotRecord } from "../types/managementTypes";
import { t } from '../i18n';

type Period = { startTime: string; endTime: string };

// A common default: six 1-hour periods with a break at 11:00
const DEFAULT_PERIODS: Period[] = [
  { startTime: "08:00", endTime: "09:00" },
  { startTime: "09:00", endTime: "10:00" },
  { startTime: "10:00", endTime: "11:00" },
  { startTime: "11:15", endTime: "12:15" },
  { startTime: "12:15", endTime: "13:15" },
  { startTime: "13:15", endTime: "14:15" },
];
const timeInput = "border border-gray-300 rounded-lg px-2 py-1.5 text-sm";
const key = (p: Period) => `${p.startTime}-${p.endTime}`;

const SchedulePage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [slots, setSlots] = useState<TimeSlotRecord[]>([]);
  const [editor, setEditor] = useState<{ days: number[]; periods: Period[] } | null>(null);
  const [single, setSingle] = useState({ dayOfWeek: 0, startTime: "", endTime: "" });
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const result = await window.api.getTimeSlots(schoolId);
    if (result.success) setSlots(result.data);
    else setError(result.error);
  }, [schoolId]);

  useEffect(() => {
    load();
  }, [load]);

  const days = useMemo(() => [...new Set(slots.map((s) => s.dayOfWeek))].sort(), [slots]);
  const periods = useMemo(() => {
    const unique = new Map<string, Period>();
    for (const s of slots) unique.set(key(s), { startTime: s.startTime, endTime: s.endTime });
    return [...unique.values()].sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [slots]);
  const weeklyHours = slots.reduce((sum, s) => sum + s.durationMinutes, 0) / 60;

  const result = async (action: Promise<{ success: boolean; error?: string }>) => {
    const res = await action;
    if (!res.success) {
      setError(res.error ?? t("Something went wrong"));
      return false;
    }
    setError(null);
    await load();
    return true;
  };

  const openEditor = () =>
    setEditor({
      days: days.length ? days : [0, 1, 2, 3, 4],
      periods: periods.length ? periods : DEFAULT_PERIODS,
    });

  const saveWeek = async () => {
    if (!editor || !schoolId) return;
    if (slots.length && !window.confirm(t("Replace the whole week? Any timetable built on the current slots is cleared."))) {
      return;
    }
    if (await result(window.api.setWeek(schoolId, editor.days, editor.periods))) setEditor(null);
  };

  const setPeriod = (i: number, field: keyof Period, value: string) =>
    editor &&
    setEditor({
      ...editor,
      periods: editor.periods.map((p, j) => (j === i ? { ...p, [field]: value } : p)),
    });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t("Weekly schedule")}</h2>
          <p className="text-gray-600 mt-1">
            {slots.length
              ? t("{n} teaching slots · up to {hours} h/week per class", { n: slots.length, hours: weeklyHours })
              : t("The periods classes can be taught in, day by day.")}
          </p>
        </div>
        {canManage && (
          <Button icon={CalendarClock} onClick={openEditor}>
            {slots.length ? t("Change the week") : t("Set up the week")}
          </Button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {editor && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">{t("School days")}</p>
            <div className="flex flex-wrap gap-3">
              {DAYS.map((day, d) => (
                <label key={day} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editor.days.includes(d)}
                    onChange={() =>
                      setEditor({
                        ...editor,
                        days: editor.days.includes(d) ? editor.days.filter((x) => x !== d) : [...editor.days, d],
                      })
                    }
                  />
                  {dayName(d)}
                </label>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">{t("Periods each day")}</p>
            <div className="space-y-2">
              {editor.periods.map((p, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-20 text-gray-500">{t("Period {n}", { n: i + 1 })}</span>
                  <input aria-label={t("Period {n} start", { n: i + 1 })} type="time" className={timeInput} value={p.startTime} onChange={(e) => setPeriod(i, "startTime", e.target.value)} />
                  <span>{t("to")}</span>
                  <input aria-label={t("Period {n} end", { n: i + 1 })} type="time" className={timeInput} value={p.endTime} onChange={(e) => setPeriod(i, "endTime", e.target.value)} />
                  <button aria-label={t("Remove period {n}", { n: i + 1 })} onClick={() => setEditor({ ...editor, periods: editor.periods.filter((_, j) => j !== i) })} className="p-1.5 text-gray-400 hover:text-red-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  const last = editor.periods[editor.periods.length - 1];
                  setEditor({ ...editor, periods: [...editor.periods, { startTime: last?.endTime ?? "08:00", endTime: "" }] });
                }}
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> {t("Add period")}
              </button>
            </div>
          </div>
          <div className="flex gap-3">
            <Button icon={Check} onClick={saveWeek} disabled={!editor.days.length || !editor.periods.length}>
              {t("Save week")}
            </Button>
            <Button variant="outline" icon={X} onClick={() => setEditor(null)}>
              {t("Cancel")}
            </Button>
          </div>
        </div>
      )}

      {slots.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">
          <CalendarClock className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          {t("No time slots yet.")}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 text-start font-semibold">{t("Period")}</th>
                {days.map((d) => (
                  <th key={d} className="px-4 py-3 text-start font-semibold">{dayName(d)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {periods.map((p) => (
                <tr key={key(p)}>
                  <td className="px-4 py-2 font-medium text-gray-900 whitespace-nowrap">
                    {p.startTime}–{p.endTime}
                  </td>
                  {days.map((d) => {
                    const slot = slots.find((s) => s.dayOfWeek === d && key(s) === key(p));
                    return (
                      <td key={d} className="px-4 py-2">
                        {slot ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded">
                            #{slot.slotNumber}
                            {canManage && (
                              <button aria-label={t("Remove {day} {time}", { day: dayName(d), time: p.startTime })} onClick={() => result(window.api.deleteTimeSlot(slot.id))} className="hover:text-red-600">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canManage && slots.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (schoolId) result(window.api.addTimeSlot(schoolId, single)).then((ok) => ok && setSingle({ ...single, startTime: "", endTime: "" }));
          }}
          className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3 text-sm"
        >
          <span className="font-semibold text-gray-700">{t("Add one slot:")}</span>
          <select aria-label={t("Day")} className={timeInput} value={single.dayOfWeek} onChange={(e) => setSingle({ ...single, dayOfWeek: Number(e.target.value) })}>
            {DAYS.map((day, d) => (
              <option key={day} value={d}>{dayName(d)}</option>
            ))}
          </select>
          <input aria-label={t("Start")} type="time" className={timeInput} value={single.startTime} onChange={(e) => setSingle({ ...single, startTime: e.target.value })} required />
          <span>{t("to")}</span>
          <input aria-label={t("End")} type="time" className={timeInput} value={single.endTime} onChange={(e) => setSingle({ ...single, endTime: e.target.value })} required />
          <Button type="submit" size="sm" icon={Plus}>{t("Add")}</Button>
        </form>
      )}
    </div>
  );
};

export default SchedulePage;
