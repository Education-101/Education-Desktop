import React, { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
  LucideIcon,
  RefreshCw,
} from "lucide-react";
import { useSchoolAnalysis } from "../hooks/useSchoolAnalysis";
import { useAppSelector } from "../redux/hooks";
import { Category, Issue, Severity } from "../types/analysisTypes";
import { t } from '../i18n';

const SEVERITY: Record<
  Severity,
  { label: string; plural: string; icon: LucideIcon; tone: string; border: string }
> = {
  error: {
    label: "Problem",
    plural: "Problems",
    icon: AlertOctagon,
    tone: "text-red-700 bg-red-50",
    border: "border-s-red-500",
  },
  warning: {
    label: "Warning",
    plural: "Warnings",
    icon: AlertTriangle,
    tone: "text-amber-700 bg-amber-50",
    border: "border-s-amber-500",
  },
  info: {
    label: "Note",
    plural: "Notes",
    icon: Info,
    tone: "text-blue-700 bg-blue-50",
    border: "border-s-blue-400",
  },
};

const CATEGORY: Record<Category, string> = {
  setup: "Setup",
  staffing: "Teachers & hours",
  classes: "Students & classes",
  assignments: "Assignments",
  rooms: "Rooms",
  schedule: "Weekly schedule",
};

const IssueCard: React.FC<{ issue: Issue }> = ({ issue }) => {
  const s = SEVERITY[issue.severity];
  const Icon = s.icon;
  return (
    <article
      className={`bg-white rounded-xl border border-gray-200 border-s-4 ${s.border} p-5 shadow-sm`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${s.tone.split(" ")[0]}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${s.tone}`}>
              {t(s.label)}
            </span>
            <span className="text-xs text-gray-500">{t(CATEGORY[issue.category])}</span>
          </div>
          <h3 className="font-semibold text-gray-900">{issue.title}</h3>
          <p className="text-sm text-gray-600 mt-1">{issue.detail}</p>
          {issue.solutions.length > 0 && (
            <div className="mt-3 rounded-lg bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> {t("How to fix")}
              </p>
              <ul className="space-y-1">
                {issue.solutions.map((solution) => (
                  <li key={solution} className="text-sm text-gray-800 flex gap-2">
                    <span className="text-gray-400">→</span>
                    {solution}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

const IssuesPage: React.FC = () => {
  const { analysis, loading, error, refresh } = useSchoolAnalysis();
  const school = useAppSelector((s) =>
    s.school.schools.find((x) => x.id === s.school.currentSchoolId),
  );
  const [filter, setFilter] = useState<Severity | "all">("all");

  const issues = (analysis?.issues ?? []).filter(
    (i) => filter === "all" || i.severity === filter,
  );
  const summary = analysis?.summary;
  const counts: Record<Severity, number> = {
    error: summary?.errors ?? 0,
    warning: summary?.warnings ?? 0,
    info: summary?.infos ?? 0,
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t("Issues & Solutions")}</h2>
          <p className="text-gray-600 mt-1">
            {school ? t("What stops {school} from running its week, and how to fix it.", { school: school.name }) : t("Select a school first.")}
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="px-4 py-2.5 bg-white border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          {t("Check again")}
        </button>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {summary && (
        <>
          <div className="grid grid-cols-4 gap-4">
            {(Object.keys(SEVERITY) as Severity[]).map((sev) => {
              const Icon = SEVERITY[sev].icon;
              return (
                <div key={sev} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${SEVERITY[sev].tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{counts[sev]}</p>
                    <p className="text-sm text-gray-600">{t(SEVERITY[sev].plural)}</p>
                  </div>
                </div>
              );
            })}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm text-gray-600">{t("Hours qualified teachers can give")}</p>
              <p className="text-2xl font-bold text-gray-900">
                {summary.hoursCovered}
                <span className="text-base font-medium text-gray-500"> / {t("{n} h", { n: summary.hoursNeeded })}</span>
              </p>
              <div className="h-2 bg-gray-100 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full ${summary.hoursCovered < summary.hoursNeeded ? "bg-red-500" : "bg-green-500"}`}
                  style={{
                    width: `${summary.hoursNeeded ? Math.round((summary.hoursCovered / summary.hoursNeeded) * 100) : 100}%`,
                  }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {summary.hoursCovered >= summary.hoursNeeded
                  ? t("Enough teachers in total. Problems below are about how classes are shared between them.")
                  : t("Not enough teaching hours for every subject: see the subjects below.")}
              </p>
            </div>
          </div>

          {summary.subjects.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-start text-gray-600">
                  <tr>
                    <th className="px-5 py-3 font-semibold">{t("Subject")}</th>
                    <th className="px-5 py-3 font-semibold">{t("Needed / week")}</th>
                    <th className="px-5 py-3 font-semibold">{t("Teachers can give")}</th>
                    <th className="px-5 py-3 font-semibold">{t("Gap")}</th>
                    <th className="px-5 py-3 font-semibold">{t("Qualified teachers")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {summary.subjects.map((s) => {
                    const gap = s.hoursNeeded - s.hoursCovered;
                    return (
                      <tr key={s.subjectId}>
                        <td className="px-5 py-3 font-medium text-gray-900">{s.name}</td>
                        <td className="px-5 py-3">{t("{n} h", { n: s.hoursNeeded })}</td>
                        <td className="px-5 py-3">{t("{n} h", { n: s.hoursCovered })}</td>
                        <td className={`px-5 py-3 font-semibold ${gap > 0 ? "text-red-600" : "text-green-600"}`}>
                          {gap > 0 ? `−${t("{n} h", { n: gap })}` : t("OK")}
                        </td>
                        <td className="px-5 py-3">{s.qualifiedTeachers}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex gap-2" role="tablist">
            {(["all", "error", "warning", "info"] as const).map((key) => (
              <button
                key={key}
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  filter === key ? "bg-gray-900 text-white" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {key === "all" ? `${t("All")} (${analysis.issues.length})` : `${t(SEVERITY[key].plural)} (${counts[key]})`}
              </button>
            ))}
          </div>

          {analysis.issues.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-900">{t("No problems found")}</h3>
              <p className="text-gray-600 text-sm">{t("Every subject is covered and every class fits.")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {issues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default IssuesPage;
