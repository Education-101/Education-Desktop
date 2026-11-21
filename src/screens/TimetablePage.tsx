import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Calendar, CheckCircle2, EyeOff, Printer, Send, Smartphone, Sparkles, Trash2 } from "lucide-react";
import Button from "../components/Button";
import { useAppSelector } from "../redux/hooks";
import { useCanManage } from "../hooks/useCanManage";
import { dayName, TimeSlotRecord } from "../types/managementTypes";
import { locale, t, tn } from '../i18n';

interface Entry {
  id: number;
  dayOfWeek: number;
  timeSlotId: number;
  /** A / B: taught every other week, sharing the period with the other week's lesson */
  week?: "EVERY" | "A" | "B";
  class: { id: number; name: string };
  subject: { id: number; name: string };
  teacher: { id: number; name: string };
  classroom: { id: number; name: string; code: string | null } | null;
}

interface Unplaced {
  className: string;
  subjectName: string;
  teacherName: string | null;
  missing: number;
  reason: string;
}

interface GenerateSteps {
  classesCreated: string[];
  teachersAssigned: number;
  teachersMissing: { className: string; subjectName: string; hours: number; reason: string }[];
  /** classes taken off teachers who were over their weekly limit */
  teachersMoved: { className: string; subjectName: string; hours: number; from: string; to: string }[];
}

type View = "class" | "teacher" | "room";

// stable colour per subject
const PALETTE = [
  "bg-blue-50 border-blue-200 text-blue-900",
  "bg-emerald-50 border-emerald-200 text-emerald-900",
  "bg-amber-50 border-amber-200 text-amber-900",
  "bg-violet-50 border-violet-200 text-violet-900",
  "bg-rose-50 border-rose-200 text-rose-900",
  "bg-cyan-50 border-cyan-200 text-cyan-900",
  "bg-lime-50 border-lime-200 text-lime-900",
  "bg-orange-50 border-orange-200 text-orange-900",
];

const TimetablePage: React.FC = () => {
  const navigate = useNavigate();
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [slots, setSlots] = useState<TimeSlotRecord[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [info, setInfo] = useState<{ generatedAt: string | null; publishedAt: string | null; requested: number; placed: number }>({
    generatedAt: null,
    publishedAt: null,
    requested: 0,
    placed: 0,
  });
  const [report, setReport] = useState<Unplaced[] | null>(null); // from the last Generate
  // what Generate does first: build classes from level totals, assign missing teachers
  const [genOptions, setGenOptions] = useState({ buildClasses: true, assignTeachers: true });
  const [steps, setSteps] = useState<GenerateSteps | null>(null);
  const [view, setView] = useState<View>("class");
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const [ts, tt] = await Promise.all([window.api.getTimeSlots(schoolId), window.api.getTimetable(schoolId)]);
    if (ts.success) setSlots(ts.data);
    if (tt.success) {
      setEntries(tt.data.entries);
      // why lessons were left out, kept from the last Generate
      setReport(tt.data.unplaced ?? null);
      setInfo({ generatedAt: tt.data.generatedAt, publishedAt: tt.data.publishedAt, requested: tt.data.lessonsRequested, placed: tt.data.lessonsPlaced });
    } else {
      setError(tt.error);
    }
  }, [schoolId]);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async () => {
    if (!schoolId) return;
    if (entries.length && !window.confirm(t("Replace the current timetable with a new one?"))) return;
    setBusy(true);
    const result = await window.api.generateTimetable(schoolId, genOptions);
    setBusy(false);
    if (!result.success) return setError(result.error);
    setError(null);
    setReport(result.data.unplaced);
    setSteps(result.data.steps);
    await load();
  };

  /** Show the timetable in the teacher, student and parent apps, or take it back. */
  const publish = async (published: boolean) => {
    if (!schoolId) return;
    if (!published && !window.confirm(t("Take the timetable back from the apps? Teachers, students and parents will no longer see it."))) return;
    const result = await window.api.publishTimetable(schoolId, published);
    if (!result.success) return setError(result.error);
    setError(null);
    await load();
  };

  const clear = async () => {
    if (!schoolId || !window.confirm(t("Delete the whole timetable?"))) return;
    const result = await window.api.clearTimetable(schoolId);
    if (!result.success) return setError(result.error);
    setReport(null);
    await load();
  };

  // what can be picked in the current view
  const options = useMemo(() => {
    const pick = (e: Entry) =>
      view === "class" ? e.class : view === "teacher" ? e.teacher : e.classroom;
    const unique = new Map<number, string>();
    for (const e of entries) {
      const o = pick(e);
      if (o) unique.set(o.id, o.name);
    }
    return [...unique].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [entries, view]);

  useEffect(() => {
    if (!options.some((o) => o.id === selected)) setSelected(options[0]?.id ?? null);
  }, [options, selected]);

  const days = [...new Set(slots.map((s) => s.dayOfWeek))].sort();
  const periods = [...new Map(slots.map((s) => [`${s.startTime}-${s.endTime}`, s])).values()].sort((a, b) =>
    a.startTime.localeCompare(b.startTime),
  );
  const subjectIds = [...new Set(entries.map((e) => e.subject.id))].sort((a, b) => a - b);
  const colour = (subjectId: number) => PALETTE[subjectIds.indexOf(subjectId) % PALETTE.length];

  /** Lessons in this period: one, or a week-A and a week-B lesson. */
  const cell = (day: number, period: TimeSlotRecord) => {
    const slot = slots.find((s) => s.dayOfWeek === day && s.startTime === period.startTime && s.endTime === period.endTime);
    if (!slot) return [];
    return entries
      .filter(
        (e) =>
          e.timeSlotId === slot.id &&
          (view === "class" ? e.class.id : view === "teacher" ? e.teacher.id : e.classroom?.id) === selected,
      )
      .sort((a, b) => (a.week ?? "EVERY").localeCompare(b.week ?? "EVERY"));
  };
  const alternating = entries.some((e) => e.week === "A" || e.week === "B");

  const missing = info.requested - info.placed;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t("Timetable")}</h2>
          <p className="text-gray-600 mt-1">
            {info.generatedAt
              ? t("Generated {when} · {placed} of {requested} lessons placed", { when: new Date(info.generatedAt).toLocaleString(locale()), placed: info.placed, requested: info.requested })
              : t("No timetable yet.")}
          </p>
        </div>
        <div className="flex gap-3">
          {entries.length > 0 && (
            <Button variant="outline" icon={Printer} onClick={() => window.print()}>
              {t("Print")}
            </Button>
          )}
          {canManage && entries.length > 0 && (
            <Button variant="outline" icon={Trash2} onClick={clear}>
              {t("Clear")}
            </Button>
          )}
          {canManage && slots.length > 0 && (
            <Button icon={Sparkles} onClick={generate} loading={busy} disabled={busy}>
              {entries.length ? t("Regenerate") : t("Generate timetable")}
            </Button>
          )}
        </div>
      </div>

      {entries.length > 0 && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border print:hidden ${
            info.publishedAt ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"
          }`}
        >
          <div className="flex items-center gap-3">
            <Smartphone className={`w-5 h-5 ${info.publishedAt ? "text-emerald-600" : "text-amber-600"}`} />
            <div>
              <p className={`font-semibold ${info.publishedAt ? "text-emerald-900" : "text-amber-900"}`}>
                {info.publishedAt
                  ? t("Published to the apps {when}", { when: new Date(info.publishedAt).toLocaleString(locale()) })
                  : t("Not published: the teacher, student and parent apps don't show this timetable")}
              </p>
              <p className={`text-sm ${info.publishedAt ? "text-emerald-800" : "text-amber-800"}`}>
                {info.publishedAt
                  ? t("Teachers take attendance from it; students and parents see their week.")
                  : t("Check it, then publish it. Generating a new timetable takes it back from the apps until you publish again.")}
              </p>
            </div>
          </div>
          {canManage &&
            (info.publishedAt ? (
              <Button variant="outline" icon={EyeOff} onClick={() => publish(false)}>
                {t("Unpublish")}
              </Button>
            ) : (
              <Button icon={Send} onClick={() => publish(true)}>
                {t("Publish to the apps")}
              </Button>
            ))}
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm print:hidden">
          {error}
        </div>
      )}

      {canManage && slots.length > 0 && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-700 print:hidden">
          <span className="font-semibold text-gray-900">{t("Before generating:")}</span>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="buildClasses"
              checked={genOptions.buildClasses}
              onChange={(e) => setGenOptions({ ...genOptions, buildClasses: e.target.checked })}
            />
            {t("Create classes from each level's total students")}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="assignTeachers"
              checked={genOptions.assignTeachers}
              onChange={(e) => setGenOptions({ ...genOptions, assignTeachers: e.target.checked })}
            />
            {t("Assign teachers where a class has none, and move classes off teachers over their weekly hours")}
          </label>
        </div>
      )}

      {steps && (steps.classesCreated.length > 0 || steps.teachersAssigned > 0 || steps.teachersMissing.length > 0) && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-sm space-y-1 print:hidden">
          {steps.classesCreated.length > 0 && (
            <p>
              <span className="font-semibold">{t("Classes created:")}</span> {steps.classesCreated.join(", ")}
            </p>
          )}
          {steps.teachersAssigned > 0 && (
            <p>
              <span className="font-semibold">{t("Teacher assignments made:")}</span> {steps.teachersAssigned}
            </p>
          )}
          {steps.teachersMoved.length > 0 && (
            <>
              <p className="font-semibold">{t("Moved to a teacher with free hours (the first was over their weekly limit):")}</p>
              <ul className="list-disc ms-5 text-gray-800">
                {steps.teachersMoved.map((m) => (
                  <li key={`${m.className}-${m.subjectName}`}>
                    {m.className} · {m.subjectName} ({t("{n} h", { n: m.hours })}): {m.from} → {m.to}
                  </li>
                ))}
              </ul>
            </>
          )}
          {steps.teachersMissing.length > 0 && (
            <>
              <p className="font-semibold text-amber-900">{t("No teacher could be assigned to:")}</p>
              <ul className="list-disc ms-5 text-gray-800">
                {steps.teachersMissing.map((m) => (
                  <li key={`${m.className}-${m.subjectName}`}>
                    {m.className} · {m.subjectName} ({t("{n} h", { n: m.hours })}): {m.reason}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {slots.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
          <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-700 mb-4">{t("Set up the weekly schedule first — the timetable fills its periods.")}</p>
          <Button onClick={() => navigate("/schedule")}>{t("Go to Weekly schedule")}</Button>
        </div>
      )}

      {report && (
        <div className={`rounded-xl border p-5 print:hidden ${report.length ? "bg-amber-50 border-amber-200" : "bg-green-50 border-green-200"}`}>
          {report.length === 0 ? (
            <p className="flex items-center gap-2 font-medium text-green-800">
              <CheckCircle2 className="w-5 h-5" /> {t("Every lesson was placed.")}
            </p>
          ) : (
            <>
              <p className="flex items-center gap-2 font-semibold text-amber-900 mb-3">
                <AlertTriangle className="w-5 h-5" />
                {t("{n} lessons could not be placed", { n: report.reduce((n, u) => n + u.missing, 0) })}
              </p>
              <ul className="space-y-1.5 text-sm">
                {report.map((u) => (
                  <li key={`${u.className}-${u.subjectName}-${u.teacherName}`} className="text-gray-800">
                    <span className="font-medium">
                      {u.className} · {u.subjectName}
                      {u.teacherName ? ` (${u.teacherName})` : ""}
                    </span>{" "}
                    — {tn(u.missing, "{n} lesson", "{n} lessons")}: {u.reason}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {!report && missing > 0 && entries.length > 0 && (
        <p className="text-sm text-amber-700 print:hidden">
          {tn(missing, "{n} required lesson is not in the timetable: the school's setup changed since it was generated. Generate again.", "{n} required lessons are not in the timetable: the school's setup changed since it was generated. Generate again.")}
        </p>
      )}

      {entries.length > 0 && (
        <>
          <div className="flex items-center gap-3 print:hidden">
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg" role="tablist">
              {(["class", "teacher", "room"] as View[]).map((v) => (
                <button
                  key={v}
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium ${view === v ? "bg-white shadow text-gray-900" : "text-gray-600"}`}
                >
                  {t({ class: "By class", teacher: "By teacher", room: "By room" }[v])}
                </button>
              ))}
            </div>
            <select
              aria-label={t("Show timetable for")}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              value={selected ?? ""}
              onChange={(e) => setSelected(Number(e.target.value))}
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
            <h3 className="hidden print:block text-xl font-bold p-4">
              {options.find((o) => o.id === selected)?.name}
            </h3>
            <table className="w-full text-sm table-fixed">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="w-28 px-3 py-3 text-start font-semibold">{t("Period")}</th>
                  {days.map((d) => (
                    <th key={d} className="px-3 py-3 text-start font-semibold">{dayName(d)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {periods.map((p) => (
                  <tr key={`${p.startTime}-${p.endTime}`}>
                    <td className="px-3 py-2 font-medium text-gray-700 whitespace-nowrap">
                      {p.startTime}–{p.endTime}
                    </td>
                    {days.map((d) => {
                      const lessons = cell(d, p);
                      return (
                        <td key={d} className="px-2 py-1.5 align-top space-y-1">
                          {lessons.map((e) => (
                            <div key={e.id} className={`border rounded-lg px-2 py-1.5 ${colour(e.subject.id)}`}>
                              <p className="font-semibold leading-tight">
                                {e.subject.name}
                                {(e.week === "A" || e.week === "B") && (
                                  <span
                                    title={t("Week {week} only", { week: e.week })}
                                    className="ms-1.5 inline-block px-1.5 rounded bg-white/70 border border-current text-[10px] font-bold align-middle"
                                  >
                                    {e.week}
                                  </span>
                                )}
                              </p>
                              <p className="text-xs opacity-80">
                                {view === "class" && e.teacher.name}
                                {view === "teacher" && e.class.name}
                                {view === "room" && `${e.class.name} · ${e.teacher.name}`}
                                {view !== "room" && e.classroom && ` · ${(e.classroom.code ?? e.classroom.name)}`}
                              </p>
                            </div>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {alternating && (
              <p className="px-4 py-3 text-xs text-gray-600 border-t border-gray-100">
                <strong>A</strong> = {t("week A only (weeks 1, 3, 5…)")}, <strong>B</strong> = {t("week B only (weeks 2, 4, 6…)")}.{" "}
                {t("Lessons without a letter are every week.")}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default TimetablePage;
