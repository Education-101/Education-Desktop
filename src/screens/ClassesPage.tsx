import React, { useCallback, useEffect, useState } from "react";
import { Check, Contact, GraduationCap, Pencil, Plus, Trash2, Users, Wand2, X } from "lucide-react";
import Button from "../components/Button";
import ClassTeachersPanel from "../components/ClassTeachersPanel";
import ClassStudentsPanel from "../components/ClassStudentsPanel";
import Pagination from "../components/Pagination";
import { useAppSelector } from "../redux/hooks";
import { useCanManage } from "../hooks/useCanManage";
import { Level } from "../types/levelTypes";
import { ClassPlan, levelLabel, SchoolClass } from "../types/managementTypes";
import { t, tn } from '../i18n';

type Draft = { name: string; levelId: number; studentCount: number };
const input = "border border-gray-300 rounded-lg px-3 py-2 text-sm";
const LEVELS_PER_PAGE = 6;

const ClassesPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null); // new class
  const [editing, setEditing] = useState<{ id: number } & Draft | null>(null);
  // the panel open under a class: its teachers or its students
  const [openPanel, setOpenPanel] = useState<{ classId: number; panel: "teachers" | "students" } | null>(null);
  const toggle = (classId: number, panel: "teachers" | "students") =>
    setOpenPanel(openPanel?.classId === classId && openPanel.panel === panel ? null : { classId, panel });
  const [buildPlan, setBuildPlan] = useState<{ levelId: number; plan: ClassPlan } | null>(null);

  /** Show what "Build classes" would do before changing anything. */
  const previewBuild = async (levelId: number) => {
    const result = await window.api.planLevelClasses(levelId);
    if (!result.success) return setError(result.error);
    setError(null);
    setBuildPlan({ levelId, plan: result.data });
  };

  const applyBuild = async (levelId: number) => {
    const result = await window.api.buildLevelClasses(levelId);
    if (!result.success) return setError(result.error);
    setBuildPlan(null);
    await load();
  };
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const [lv, cl] = await Promise.all([
      window.api.getAllLevels({ schoolId, page: 1, pageSize: 1000, search: "" }),
      window.api.getClasses(schoolId),
    ]);
    if (lv.success) setLevels(lv.data);
    if (cl.success) setClasses(cl.data);
    else setError(cl.error);
  }, [schoolId]);

  useEffect(() => {
    load();
  }, [load]);

  // 6 sections (levels) per page, so a section's classes stay together
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(levels.length / LEVELS_PER_PAGE));
  const visibleLevels = levels.slice((page - 1) * LEVELS_PER_PAGE, page * LEVELS_PER_PAGE);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const save = async (action: Promise<{ success: boolean; error?: string }>) => {
    const result = await action;
    if (!result.success) return setError(result.error ?? t("Something went wrong"));
    setError(null);
    setDraft(null);
    setEditing(null);
    await load();
  };

  const remove = (c: SchoolClass) => {
    if (window.confirm(t("Delete class {name}? Its teacher assignments are removed too.", { name: c.name }))) {
      save(window.api.deleteClass(c.id));
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t("Student groups (classes)")}</h2>
          <p className="text-gray-600 mt-1">{t("Each class belongs to a level and studies that level's subjects.")}</p>
        </div>
        {canManage && levels.length > 0 && (
          <Button icon={Plus} onClick={() => setDraft({ name: "", levelId: levels[0].id, studentCount: 0 })}>
            {t("Add class")}
          </Button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {levels.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">
          {t("Add a level first — every class belongs to one.")}
        </div>
      )}

      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (schoolId) save(window.api.createClass(schoolId, draft));
          }}
          className="bg-white rounded-xl border border-gray-200 p-5 flex items-end gap-4"
        >
          <label className="text-sm">
            <span className="block font-semibold text-gray-700 mb-1">{t("Level")}</span>
            <select className={input} value={draft.levelId} onChange={(e) => setDraft({ ...draft, levelId: Number(e.target.value) })}>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {levelLabel({ levelNumber: l.levelNumber, branch: l.branch ?? null })}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="block font-semibold text-gray-700 mb-1">{t("Class name")}</span>
            <input name="className" className={input} placeholder="7A" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
          </label>
          <label className="text-sm">
            <span className="block font-semibold text-gray-700 mb-1">{t("Students")}</span>
            <input name="studentCount" type="number" min={0} className={`${input} w-28`} value={draft.studentCount} onChange={(e) => setDraft({ ...draft, studentCount: Number(e.target.value) })} />
          </label>
          <Button type="submit" icon={Check} disabled={!draft.name.trim()}>{t("Save")}</Button>
          <Button variant="outline" icon={X} onClick={() => setDraft(null)}>{t("Cancel")}</Button>
        </form>
      )}

      {visibleLevels.map((level) => {
        const levelClasses = classes.filter((c) => c.levelId === level.id);
        const placed = levelClasses.reduce((sum, c) => sum + c.studentCount, 0);
        return (
          <section key={level.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <header className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-indigo-600" />
                {levelLabel({ levelNumber: level.levelNumber, branch: level.branch ?? null })}
              </h3>
              <div className="flex items-center gap-3">
                <p className="text-sm text-gray-600">
                  {tn(levelClasses.length, "{n} class", "{n} classes")} ·{" "}
                  {t("{n} students", { n: level.totalStudents ? `${placed} / ${level.totalStudents}` : placed })}
                  {level.maxStudents ? ` · ${t("max {n} per class", { n: level.maxStudents })}` : ""}
                </p>
                {canManage && level.totalStudents && level.maxStudents ? (
                  <button
                    onClick={() => previewBuild(level.id)}
                    className="px-3 py-1.5 text-sm text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg flex items-center gap-1.5"
                  >
                    <Wand2 className="w-4 h-4" /> {t("Build classes")}
                  </button>
                ) : null}
              </div>
            </header>
            {buildPlan?.levelId === level.id && (
              <div role="dialog" aria-label={t("Build classes")} className="px-5 py-4 bg-indigo-50 border-b border-indigo-100 text-sm space-y-2">
                <p className="font-medium text-gray-900">
                  {t("{students} students, at most {max} per class", { students: level.totalStudents ?? 0, max: level.maxStudents ?? 0 })} →{" "}
                  {tn(buildPlan.plan.needed, "{n} class", "{n} classes")}.
                </p>
                <p className="text-gray-700">
                  {buildPlan.plan.create.length
                    ? t("Will create {names}.", { names: buildPlan.plan.create.join(", ") }) + " "
                    : t("No new classes needed.") + " "}
                  {t("Sizes:")} {buildPlan.plan.classes.map((c) => `${c.name} ${c.studentCount}`).join(" · ")}
                </p>
                {buildPlan.plan.warnings.map((w) => (
                  <p key={w} className="text-amber-800">⚠ {w}</p>
                ))}
                <div className="flex gap-2 pt-1">
                  <Button size="sm" icon={Check} onClick={() => applyBuild(level.id)}>{t("Apply")}</Button>
                  <Button size="sm" variant="outline" icon={X} onClick={() => setBuildPlan(null)}>{t("Cancel")}</Button>
                </div>
              </div>
            )}
            {levelClasses.length === 0 ? (
              <p className="px-5 py-4 text-sm text-gray-500">{t("No classes yet.")}</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {levelClasses.map((c) => (
                  <li key={c.id}>
                    {editing?.id === c.id ? (
                      <div className="px-5 py-3 flex items-center gap-3">
                        <input aria-label={t("Class name")} className={input} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                        <select aria-label={t("Level")} className={input} value={editing.levelId} onChange={(e) => setEditing({ ...editing, levelId: Number(e.target.value) })}>
                          {levels.map((l) => (
                            <option key={l.id} value={l.id}>
                              {levelLabel({ levelNumber: l.levelNumber, branch: l.branch ?? null })}
                            </option>
                          ))}
                        </select>
                        <input aria-label={t("Students")} type="number" min={0} className={`${input} w-24`} value={editing.studentCount} onChange={(e) => setEditing({ ...editing, studentCount: Number(e.target.value) })} />
                        <button aria-label={t("Save class")} onClick={() => save(window.api.updateClass(c.id, { name: editing.name, levelId: editing.levelId, studentCount: editing.studentCount }))} className="p-2 text-green-600 hover:bg-green-50 rounded-lg">
                          <Check className="w-4 h-4" />
                        </button>
                        <button aria-label={t("Cancel editing")} onClick={() => setEditing(null)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="px-5 py-3 flex items-center gap-4">
                        <span className="w-24 font-medium text-gray-900">{c.name}</span>
                        <span className={`text-sm ${level.maxStudents && c.studentCount > level.maxStudents ? "text-red-600 font-semibold" : "text-gray-600"}`}>
                          {t("{n} students", { n: c.studentCount })}
                        </span>
                        <span className="text-sm text-gray-500 flex-1">
                          {tn(c._count.teachers, "{n} teacher assignment", "{n} teacher assignments")}
                        </span>
                        <button
                          onClick={() => toggle(c.id, "students")}
                          className="px-3 py-1.5 text-sm text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1.5"
                        >
                          <Contact className="w-4 h-4" /> {t("Students")} ({c._count.students ?? 0})
                        </button>
                        <button
                          onClick={() => toggle(c.id, "teachers")}
                          className="px-3 py-1.5 text-sm text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg flex items-center gap-1.5"
                        >
                          <Users className="w-4 h-4" /> {t("Teachers")}
                        </button>
                        {canManage && (
                          <>
                            <button aria-label={t("Edit {name}", { name: c.name })} onClick={() => setEditing({ id: c.id, name: c.name, levelId: c.levelId, studentCount: c.studentCount })} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button aria-label={t("Delete {name}", { name: c.name })} onClick={() => remove(c)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                    {openPanel?.classId === c.id && (
                      <div className="bg-gray-50 border-t border-gray-100">
                        {openPanel.panel === "teachers" ? (
                          <ClassTeachersPanel cls={c} onChanged={load} />
                        ) : (
                          <ClassStudentsPanel cls={c} onChanged={load} />
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <div className="flex justify-center">
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
};

export default ClassesPage;
