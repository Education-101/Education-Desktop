import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, ClipboardList, Pencil, Plus, Printer, Sparkles, Star, Trash2, X } from "lucide-react";
import Button from "../components/Button";
import { useAppSelector } from "../redux/hooks";
import { useCanManage } from "../hooks/useCanManage";
import { DAYS, dayName, levelLabel } from "../types/managementTypes";
import { locale, shortDate, t, tn } from '../i18n';

interface Sitting {
  startTime: string;
  endTime: string;
}

interface Session {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  days: number[];
  supervisorsPerRoom: number;
  generatedAt: string | null;
  sittings: Sitting[];
  _count: { papers: number };
}

interface Paper {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  isMain: boolean;
  level: { id: number; levelNumber: number; branch: string | null };
  class: { id: number; name: string; studentCount: number };
  subject: { id: number; name: string };
  classroom: { id: number; name: string; code: string | null } | null;
  supervisors: { id: number; name: string }[];
}

interface Report {
  stats: { examsRequested: number; examsPlaced: number; papers: number; supervisions: number };
  unplaced: { levelLabel: string; subjectName: string; reason: string }[];
}

type Draft = Omit<Session, "id" | "generatedAt" | "_count"> & { id: number | null };
type View = "level" | "class" | "teacher";

const input = "border border-gray-300 rounded-lg px-3 py-2 text-sm w-full";
const newDraft = (): Draft => ({
  id: null,
  name: "",
  startDate: "",
  endDate: "",
  days: [0, 1, 2, 3, 4, 5],
  supervisorsPerRoom: 1,
  sittings: [
    { startTime: "08:00", endTime: "10:00" },
    { startTime: "10:30", endTime: "12:30" },
    { startTime: "14:00", endTime: "16:00" },
  ],
});
const niceDate = (date: string) => shortDate(date);
const room = (p: Paper) => (p.classroom ? p.classroom.code ?? p.classroom.name : "—");

/** Every exam day of a session (its weekdays between the first and last day). */
const sessionDates = (session: Session) => {
  const dates: string[] = [];
  const end = new Date(`${session.endDate}T00:00:00Z`);
  for (let d = new Date(`${session.startDate}T00:00:00Z`); d <= end && dates.length < 120; d.setUTCDate(d.getUTCDate() + 1)) {
    if (session.days.includes((d.getUTCDay() + 6) % 7)) dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
};

const MainStar = () => <Star aria-label={t("Main subject")} className="w-3.5 h-3.5 text-indigo-600 fill-indigo-600 flex-shrink-0" />;

// stable colour per subject, as in the weekly timetable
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

/** Monday of a date's week (YYYY-MM-DD). */
const mondayOf = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const weekdayOf = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
const dayMonth = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short" });

interface GridProps {
  /** "level": each cell lists the level's classes; "class": one class's exam */
  mode: "level" | "class";
  papers: Paper[];
  dates: string[];
  sittings: Sitting[];
  colour: (subjectId: number) => string;
  /** level view: write the supervisors under each class (otherwise on hover) */
  showSupervisors?: boolean;
  /** set when exams can be dragged to another day / sitting */
  onMove?: (paper: Paper, date: string, sitting: Sitting) => void;
}

/** One table per week, like the timetable: days across, sittings down. Cards can be dragged. */
const ExamGrid: React.FC<GridProps> = ({ mode, papers, dates, sittings, colour, showSupervisors, onMove }) => {
  const [over, setOver] = useState<string | null>(null);
  const examAt = (date: string, sitting: Sitting) =>
    papers
      .filter((p) => p.date === date && p.startTime >= sitting.startTime && p.startTime < sitting.endTime)
      .sort((a, b) => a.class.name.localeCompare(b.class.name, undefined, { numeric: true }));
  const weeks = [...dates.reduce((map, date) => map.set(mondayOf(date), [...(map.get(mondayOf(date)) ?? []), date]), new Map<string, string[]>())];
  const supervisors = (p: Paper) => p.supervisors.map((s) => s.name).join(", ");

  return (
    <div className="divide-y divide-gray-200">
      {weeks.map(([monday, days]) => (
        <section key={monday} className="break-inside-avoid">
          {weeks.length > 1 && (
            <h4 className="px-4 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
              {t("Week of {date}", { date: niceDate(monday) })}
            </h4>
          )}
          <table className="w-full text-sm table-fixed">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="w-28 px-3 py-2.5 text-start font-semibold">{t("Time")}</th>
                {days.map((date) => (
                  <th key={date} className="px-3 py-2.5 text-start font-semibold">
                    {dayName(weekdayOf(date))}
                    <span className="block text-xs font-normal text-gray-500">{dayMonth(date)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sittings.map((s) => (
                <tr key={s.startTime}>
                  <td className="px-3 py-2 font-medium text-gray-700 whitespace-nowrap align-top">
                    {s.startTime}–{s.endTime}
                  </td>
                  {days.map((date) => {
                    const exam = examAt(date, s);
                    const first = exam[0];
                    const key = `${date} ${s.startTime}`;
                    return (
                      <td
                        key={date}
                        data-cell={key}
                        className={`px-1.5 py-1.5 align-top h-16 ${over === key ? "bg-blue-50 outline outline-2 outline-blue-400 -outline-offset-2" : ""}`}
                        onDragOver={onMove ? (e) => (e.preventDefault(), setOver(key)) : undefined}
                        onDragLeave={onMove ? () => setOver((k) => (k === key ? null : k)) : undefined}
                        onDrop={
                          onMove
                            ? (e) => {
                                e.preventDefault();
                                setOver(null);
                                const id = Number(e.dataTransfer.getData("text/plain"));
                                const paper = papers.find((p) => p.id === id);
                                if (paper) onMove(paper, date, s);
                              }
                            : undefined
                        }
                      >
                        {first && (
                          <div
                            draggable={!!onMove}
                            data-paper={first.id}
                            onDragStart={(e) => e.dataTransfer.setData("text/plain", String(first.id))}
                            title={onMove ? t("Drag to another day or sitting") : undefined}
                            className={`border rounded-lg px-2 py-1.5 ${colour(first.subject.id)} ${first.isMain ? "ring-1 ring-indigo-400" : ""} ${onMove ? "cursor-grab active:cursor-grabbing" : ""}`}
                          >
                            <p className="font-semibold leading-tight flex items-center gap-1">
                              {first.isMain && <MainStar />}
                              <span className="truncate">{first.subject.name}</span>
                            </p>
                            <p className="text-xs opacity-75">
                              {first.startTime}–{first.endTime}
                            </p>
                            {mode === "level" ? (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {exam.map((p) => (
                                  <span key={p.id} title={supervisors(p)} className="text-xs bg-white/70 border border-current/10 rounded px-1.5 py-0.5">
                                    <strong>{p.class.name}</strong> · {room(p)}
                                    {showSupervisors && p.supervisors.length > 0 && (
                                      <span className="block opacity-75">{supervisors(p)}</span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <>
                                <p className="text-xs mt-1">
                                  {t("Room")} <strong>{room(first)}</strong>
                                </p>
                                {first.supervisors.length > 0 && <p className="text-xs opacity-75">{supervisors(first)}</p>}
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
};

const ExamsPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("level");
  const [selected, setSelected] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [printAll, setPrintAll] = useState(false);
  const [showSupervisors, setShowSupervisors] = useState(false);

  const session = sessions.find((s) => s.id === sessionId) ?? null;

  const loadSessions = useCallback(async () => {
    if (!schoolId) return;
    const result = await window.api.getExamSessions(schoolId);
    if (!result.success) return setError(result.error);
    setSessions(result.data);
    setSessionId((current) =>
      result.data.some((s: Session) => s.id === current) ? current : (result.data[0]?.id ?? null),
    );
  }, [schoolId]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    setReport(null);
    if (!sessionId) return setPapers([]);
    window.api.getExamTimetable(sessionId).then((result) => {
      if (result.success) setPapers(result.data.papers);
      else setError(result.error);
    });
  }, [sessionId]);

  useEffect(() => {
    if (!printAll) return;
    const done = () => setPrintAll(false);
    window.addEventListener("afterprint", done, { once: true });
    window.print();
    return () => window.removeEventListener("afterprint", done);
  }, [printAll]);

  /** Drag and drop: the whole level's exam moves (or swaps with the one there). */
  const move = async (paper: Paper, date: string, sitting: Sitting) => {
    if (!session || (paper.date === date && paper.startTime === sitting.startTime)) return;
    setError(null);
    setNotice(null);
    const result = await window.api.moveExam(session.id, {
      levelId: paper.level.id,
      subjectId: paper.subject.id,
      date,
      startTime: sitting.startTime,
    });
    if (!result.success) return setError(t("Can't move {subject}: {error}", { subject: paper.subject.name, error: result.error }));
    setPapers(result.data.papers);
    setNotice(
      t("{level}: {subject} moved to {date} {time}", { level: levelLabel(paper.level), subject: paper.subject.name, date: niceDate(date), time: sitting.startTime }) +
        (result.data.swappedWith ? t(", swapped with {subject}.", { subject: result.data.swappedWith }) : ".") +
        " " + t("Rooms and supervisors were checked."),
    );
  };

  const save = async () => {
    if (!draft || !schoolId) return;
    const { id, ...data } = draft;
    const result = id === null ? await window.api.createExamSession(schoolId, data) : await window.api.updateExamSession(id, data);
    if (!result.success) return setError(result.error);
    setError(null);
    setDraft(null);
    await loadSessions();
    setSessionId(result.data.id);
  };

  const remove = async () => {
    if (!session || !window.confirm(t("Delete {name} and its exam timetable?", { name: session.name }))) return;
    const result = await window.api.deleteExamSession(session.id);
    if (!result.success) return setError(result.error);
    await loadSessions();
  };

  const generate = async () => {
    if (!session) return;
    if (papers.length && !window.confirm(t("Replace the current {name} timetable with a new one?", { name: session.name }))) return;
    setBusy(true);
    setError(null);
    const result = await window.api.generateExams(session.id);
    setBusy(false);
    if (!result.success) return setError(result.error);
    setPapers(result.data.papers);
    setReport({ stats: result.data.stats, unplaced: result.data.unplaced });
    await loadSessions();
  };

  // what can be picked in the current view
  const options = useMemo(() => {
    const unique = new Map<string, string>();
    for (const p of papers) {
      if (view === "level") unique.set(String(p.level.id), levelLabel(p.level));
      if (view === "class") unique.set(String(p.class.id), p.class.name);
      if (view === "teacher") for (const t of p.supervisors) unique.set(String(t.id), t.name);
    }
    return [...unique]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }, [papers, view]);

  useEffect(() => {
    if (!options.some((o) => o.id === selected)) setSelected(options[0]?.id ?? "");
  }, [options, selected]);

  const shown = papers.filter((p) =>
    view === "level"
      ? String(p.level.id) === selected
      : view === "class"
        ? String(p.class.id) === selected
        : p.supervisors.some((t) => String(t.id) === selected),
  );
  const allDates = session ? sessionDates(session) : [];
  const subjectIds = [...new Set(papers.map((p) => p.subject.id))].sort((a, b) => a - b);
  const colour = (subjectId: number) => PALETTE[subjectIds.indexOf(subjectId) % PALETTE.length];
  const sittings = session?.sittings ?? [];
  const classes = [...new Map(papers.map((p) => [p.class.id, p.class])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );

  const setSitting = (i: number, change: Partial<Sitting>) =>
    draft && setDraft({ ...draft, sittings: draft.sittings.map((s, j) => (j === i ? { ...s, ...change } : s)) });

  return (
    <>
    <div className={`max-w-7xl mx-auto space-y-6 ${printAll ? "print:hidden" : ""}`}>
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t("Exams")}</h2>
          <p className="text-gray-600 mt-1">
            {t("One exam session per semester. Every class of a level sits a subject together, each class in its own room, with its supervisors. Main subjects come first.")}
          </p>
        </div>
        {canManage && (
          <Button icon={Plus} onClick={() => setDraft(newDraft())}>
            {t("New exam session")}
          </Button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm print:hidden">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm print:hidden">
          {notice}
        </div>
      )}

      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 print:hidden"
        >
          <h3 className="font-semibold text-gray-900">{draft.id === null ? t("New exam session") : t("Edit {name}", { name: draft.name })}</h3>
          <div className="grid grid-cols-4 gap-4">
            <label className="text-sm col-span-2">
              <span className="block font-semibold text-gray-700 mb-1">{t("Name")} *</span>
              <input name="sessionName" placeholder={t("Semester 1 exams")} className={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t("First day")} *</span>
              <input name="startDate" type="date" className={input} value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} required />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t("Last day")} *</span>
              <input name="endDate" type="date" className={input} value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} required />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="font-semibold text-gray-700">{t("Exam days:")}</span>
            {DAYS.map((day, i) => (
              <label key={day} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={draft.days.includes(i)}
                  onChange={() =>
                    setDraft({ ...draft, days: draft.days.includes(i) ? draft.days.filter((d) => d !== i) : [...draft.days, i].sort() })
                  }
                />
                {dayName(i)}
              </label>
            ))}
          </div>
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-gray-700">{t("Sittings each day")}</span>
            {draft.sittings.map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <input aria-label={t("Sitting {n} start", { n: i + 1 })} type="time" className="border border-gray-300 rounded-lg px-2 py-1" value={s.startTime} onChange={(e) => setSitting(i, { startTime: e.target.value })} />
                <span>–</span>
                <input aria-label={t("Sitting {n} end", { n: i + 1 })} type="time" className="border border-gray-300 rounded-lg px-2 py-1" value={s.endTime} onChange={(e) => setSitting(i, { endTime: e.target.value })} />
                <button
                  type="button"
                  aria-label={t("Remove sitting {n}", { n: i + 1 })}
                  onClick={() => setDraft({ ...draft, sittings: draft.sittings.filter((_, j) => j !== i) })}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            <Button
              variant="outline"
              icon={Plus}
              onClick={() => setDraft({ ...draft, sittings: [...draft.sittings, { startTime: "16:00", endTime: "17:00" }] })}
            >
              {t("Add sitting")}
            </Button>
          </div>
          <label className="text-sm block max-w-xs">
            <span className="block font-semibold text-gray-700 mb-1">{t("Supervisors per room")}</span>
            <input
              name="supervisorsPerRoom"
              type="number"
              min={0}
              max={5}
              className={input}
              value={draft.supervisorsPerRoom}
              onChange={(e) => setDraft({ ...draft, supervisorsPerRoom: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })}
            />
          </label>
          <p className="text-xs text-gray-500">
            {t("Exam lengths come from each level's subjects (Levels → Assign Subjects): main subjects and other subjects, or a length set on one subject.")}
          </p>
          <div className="flex gap-3">
            <Button type="submit" icon={Check} disabled={!draft.name.trim() || !draft.startDate || !draft.endDate}>
              {t("Save")}
            </Button>
            <Button variant="outline" icon={X} onClick={() => setDraft(null)}>
              {t("Cancel")}
            </Button>
          </div>
        </form>
      )}

      {sessions.length === 0 && !draft ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">
          <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          {t("No exam sessions yet. Add one per semester, e.g. \"Semester 1 exams\".")}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 print:hidden">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => setSessionId(s.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border ${s.id === sessionId ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700 border-gray-200 hover:border-blue-300"}`}
              >
                {s.name}
                <span className="block text-xs opacity-80">
                  {niceDate(s.startDate)} → {niceDate(s.endDate)}
                </span>
              </button>
            ))}
          </div>

          {session && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-wrap items-center justify-between gap-4 print:hidden">
              <div className="text-sm text-gray-700">
                <p className="font-semibold text-gray-900">{session.name}</p>
                <p>
                  {niceDate(session.startDate)} → {niceDate(session.endDate)} · {session.days.map((d) => dayName(d)).join(", ")} ·{" "}
                  {session.sittings.map((s) => `${s.startTime}–${s.endTime}`).join(", ")} · {tn(session.supervisorsPerRoom, "{n} supervisor per room", "{n} supervisors per room")}
                </p>
                <p className="text-gray-500">
                  {session.generatedAt ? t("Planned {when} · {n} class exams", { when: new Date(session.generatedAt).toLocaleString(locale()), n: papers.length }) : t("Not planned yet")}
                </p>
              </div>
              <div className="flex gap-2">
                {papers.length > 0 && (
                  <>
                    <Button variant="outline" icon={Printer} onClick={() => window.print()}>
                      {t("Print")}
                    </Button>
                    <Button variant="outline" icon={Printer} onClick={() => setPrintAll(true)}>
                      {t("Print all classes")}
                    </Button>
                  </>
                )}
                {canManage && (
                  <>
                    <Button variant="outline" icon={Pencil} onClick={() => setDraft({ ...session })}>
                      {t("Edit")}
                    </Button>
                    <Button variant="outline" icon={Trash2} onClick={remove}>
                      {t("Delete")}
                    </Button>
                    <Button icon={Sparkles} onClick={generate} disabled={busy}>
                      {busy ? t("Planning…") : papers.length ? t("Plan again") : t("Plan exams")}
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {report && (
            <div
              className={`rounded-xl border p-4 text-sm print:hidden ${report.unplaced.length ? "bg-amber-50 border-amber-200 text-amber-900" : "bg-emerald-50 border-emerald-200 text-emerald-900"}`}
            >
              <p className="flex items-center gap-2 font-semibold">
                {report.unplaced.length ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                {t("{placed} of {requested} exams planned · {papers} class exams · {supervisions} supervisions", {
                  placed: report.stats.examsPlaced,
                  requested: report.stats.examsRequested,
                  papers: report.stats.papers,
                  supervisions: report.stats.supervisions,
                })}
              </p>
              {report.unplaced.length > 0 && (
                <ul className="mt-2 space-y-1 list-disc ps-5">
                  {report.unplaced.map((u) => (
                    <li key={`${u.levelLabel}-${u.subjectName}`}>
                      <strong>
                        {u.levelLabel} – {u.subjectName}:
                      </strong>{" "}
                      {u.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {papers.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-3 print:hidden">
                <div className="inline-flex bg-gray-100 rounded-lg p-1">
                  {(
                    [
                      ["level", t("By level")],
                      ["class", t("By class")],
                      ["teacher", t("Supervisors")],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      onClick={() => setView(v)}
                      className={`px-4 py-1.5 rounded-md text-sm font-medium ${view === v ? "bg-white shadow text-gray-900" : "text-gray-600"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <select
                  aria-label={t("Show exams for")}
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                >
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
                {view === "teacher" && <span className="text-sm text-gray-600">{tn(shown.length, "{n} supervision", "{n} supervisions")}</span>}
                {view === "level" && (
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={showSupervisors} onChange={(e) => setShowSupervisors(e.target.checked)} />
                    {t("Show supervisors")}
                  </label>
                )}
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <h3 className="hidden print:block text-xl font-bold p-4">
                  {session?.name} — {options.find((o) => o.id === selected)?.name}
                </h3>
                {view !== "teacher" ? (
                  <ExamGrid
                    mode={view}
                    papers={shown}
                    dates={allDates}
                    sittings={sittings}
                    colour={colour}
                    showSupervisors={showSupervisors}
                    onMove={canManage ? move : undefined}
                  />                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-start text-gray-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">{t("Day")}</th>
                        <th className="px-4 py-3 font-semibold">{t("Time")}</th>
                        {view === "teacher" && <th className="px-4 py-3 font-semibold">{t("Class")}</th>}
                        <th className="px-4 py-3 font-semibold">{t("Subject")}</th>
                        <th className="px-4 py-3 font-semibold">{t("Room")}</th>
                        <th className="px-4 py-3 font-semibold">{view === "teacher" ? t("With") : t("Supervisors")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {[...shown]
                        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
                        .map((p) => (
                          <tr key={p.id}>
                            <td className="px-4 py-2 whitespace-nowrap">{niceDate(p.date)}</td>
                            <td className="px-4 py-2 whitespace-nowrap">
                              {p.startTime}–{p.endTime}
                            </td>
                            {view === "teacher" && <td className="px-4 py-2 font-medium">{p.class.name}</td>}
                            <td className="px-4 py-2">
                              <span className="inline-flex items-center gap-1">
                                {p.isMain && <MainStar />}
                                {p.subject.name}
                              </span>
                            </td>
                            <td className="px-4 py-2">{room(p)}</td>
                            <td className="px-4 py-2 text-gray-600">
                              {p.supervisors
                                .filter((t) => view !== "teacher" || String(t.id) !== selected)
                                .map((t) => t.name)
                                .join(", ") || "—"}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
                <p className="px-4 py-3 text-xs text-gray-600 border-t border-gray-100 flex items-center gap-1 print:hidden">
                  <MainStar /> = {t("main subject of the level")}
                  {canManage && view !== "teacher" && ` · ${t("drag an exam to another day or sitting to move it (the whole level moves; it swaps with the exam already there)")}`}
                </p>
              </div>
            </>
          )}
        </>
      )}
    </div>

    {printAll && session && (
      <div className="hidden print:block">
        {classes.map((cls) => (
          <section key={cls.id} className="break-after-page p-4">
            <h2 className="text-xl font-bold mb-1">
              {cls.name} — {session.name}
            </h2>
            <p className="text-sm text-gray-600 mb-3">
              {niceDate(session.startDate)} → {niceDate(session.endDate)}
            </p>
            {(() => {
              const mine = papers.filter((p) => p.class.id === cls.id);
              const days = allDates.filter((d) => mine.some((p) => p.date === d));
              return <ExamGrid mode="class" papers={mine} dates={days} sittings={sittings} colour={colour} />;
            })()}
          </section>
        ))}
      </div>
    )}
    </>
  );
};

export default ExamsPage;
