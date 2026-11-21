import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  GraduationCap,
  BookMarked,
  School,
  Plus,
  UserPlus,
  Calendar,
  Settings,
  LucideIcon,
  AlertTriangle,
} from "lucide-react";
import StatCard from "../components/StatCard";
import { useAppSelector } from "../redux/hooks";
import { DashboardStats } from "../types/dashboardTypes";
import { errorMessage } from "../utils/errors";
import { useSchoolAnalysis } from "../hooks/useSchoolAnalysis";
import { t, tn } from '../i18n';

interface StatData {
  label: string;
  value: string;
  change: string;
  color: "blue" | "green" | "purple" | "orange";
  icon: LucideIcon;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { currentSchoolId, schools } = useAppSelector((state) => state.school);
  const currentSchool = schools.find((s) => s.id === currentSchoolId);

  const { analysis } = useSchoolAnalysis();
  const attention = (analysis?.summary.errors ?? 0) + (analysis?.summary.warnings ?? 0);
  const [data, setData] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentSchoolId) {
      setData(null);
      return;
    }
    let cancelled = false;
    window.api
      .getDashboardStats(currentSchoolId)
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setData(result.data);
          setError(null);
        } else {
          setError(result.error);
        }
      })
      .catch((err: unknown) => !cancelled && setError(errorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [currentSchoolId]);

  const stats: StatData[] = [
    {
      label: t("Total Teachers"),
      value: String(data?.teachers ?? "–"),
      change: t("{n} active", { n: data?.activeTeachers ?? 0 }),
      color: "blue",
      icon: Users,
    },
    {
      label: t("Total Subjects"),
      value: String(data?.subjects ?? "–"),
      change: t("In this school"),
      color: "green",
      icon: BookMarked,
    },
    {
      label: t("Total Classes"),
      value: String(data?.classes ?? "–"),
      change: t("Across all levels"),
      color: "purple",
      icon: GraduationCap,
    },
    {
      label: t("Levels"),
      value: String(data?.levels ?? "–"),
      change: tn(data?.branches ?? 0, "{n} branch", "{n} branches"),
      color: "orange",
      icon: School,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t("Dashboard")}</h2>
          <p className="text-gray-600 mt-1">
            {currentSchool
              ? `Overview of ${currentSchool.name}`
              : "Create a school to get started."}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate("/subjects")}
            className="px-5 py-2.5 bg-white border-2 border-blue-600 text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {t("Add Subject")}
          </button>
          <button
            onClick={() => navigate("/teachers")}
            className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
          >
            <UserPlus className="w-5 h-5" />
            {t("Add Teacher")}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Problems found by the analysis */}
      {attention > 0 && analysis && (
        <button
          onClick={() => navigate("/issues")}
          className={`w-full text-start p-4 rounded-xl border flex items-center gap-3 transition-colors ${
            analysis.summary.errors > 0
              ? "bg-red-50 border-red-200 hover:bg-red-100"
              : "bg-amber-50 border-amber-200 hover:bg-amber-100"
          }`}
        >
          <AlertTriangle
            className={`w-6 h-6 flex-shrink-0 ${analysis.summary.errors > 0 ? "text-red-600" : "text-amber-600"}`}
          />
          <div className="flex-1">
            <p className="font-semibold text-gray-900">
              {t("{problems} need attention", {
                problems: [
                  analysis.summary.errors > 0 && tn(analysis.summary.errors, "{n} problem", "{n} problems"),
                  analysis.summary.warnings > 0 && tn(analysis.summary.warnings, "{n} warning", "{n} warnings"),
                ]
                  .filter(Boolean)
                  .join(t(" and ")),
              })}
            </p>
            <p className="text-sm text-gray-600">{analysis.issues[0]?.title}</p>
          </div>
          <span className="text-sm font-medium text-gray-700">{t("View issues")} →</span>
        </button>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} Icon={stat.icon} />
        ))}
      </div>

      {/* Subject Overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">{t("Subject Overview")}</h3>
          <button
            onClick={() => navigate("/subjects")}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            {t("View All")}
          </button>
        </div>
        <div className="p-6">
          {data && data.subjectOverview.length === 0 && (
            <p className="text-sm text-gray-500">{t("No subjects yet.")}</p>
          )}
          <div className="grid grid-cols-2 gap-4">
            {data?.subjectOverview.map((subject) => (
              <div
                key={subject.id}
                className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
              >
                <h4 className="font-semibold text-gray-900 mb-3">
                  {subject.name}
                </h4>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-gray-500">{t("Teachers")}</p>
                    <p className="font-semibold text-gray-900">
                      {subject.teachers}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">{t("Classes")}</p>
                    <p className="font-semibold text-gray-900">
                      {subject.classes}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">{t("Hours/Week needed")}</p>
                    <p className="font-semibold text-gray-900">
                      {subject.hoursPerWeek}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-4 gap-4">
        <button
          onClick={() => navigate("/classes")}
          className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl text-white hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg hover:shadow-xl"
        >
          <GraduationCap className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">{t("Manage Classes")}</h3>
          <p className="text-sm text-blue-100 mt-1">
            {t("{n} Classes", { n: data?.classes ?? 0 })}
          </p>
        </button>
        <button
          onClick={() => navigate("/levels")}
          className="p-6 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl text-white hover:from-purple-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
        >
          <School className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">{t("View Levels")}</h3>
          <p className="text-sm text-purple-100 mt-1">
            {t("{n} Levels Available", { n: data?.levels ?? 0 })}
          </p>
        </button>
        <button
          onClick={() => navigate("/timetable")}
          className="p-6 bg-gradient-to-br from-green-500 to-green-600 rounded-xl text-white hover:from-green-600 hover:to-green-700 transition-all shadow-lg hover:shadow-xl"
        >
          <Calendar className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">{t("Timetable")}</h3>
          <p className="text-sm text-green-100 mt-1">{t("Generate Schedule")}</p>
        </button>
        <button
          onClick={() => navigate("/settings")}
          className="p-6 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl text-white hover:from-orange-600 hover:to-orange-700 transition-all shadow-lg hover:shadow-xl"
        >
          <Settings className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">{t("Settings")}</h3>
          <p className="text-sm text-orange-100 mt-1">{t("Configure System")}</p>
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
