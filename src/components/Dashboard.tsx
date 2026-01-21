import React from "react";
import {
  Users,
  GraduationCap,
  BookMarked,
  School,
  Plus,
  UserPlus,
  MoreVertical,
  Calendar,
  Settings,
  LucideIcon,
} from "lucide-react";
import StatCard from "./StatCard";

interface DashboardProps {
  setCurrentView: (view: string) => void;
}

interface Activity {
  type: string;
  name: string;
  action: string;
  time: string;
  icon: LucideIcon;
}

interface Subject {
  name: string;
  teachers: number;
  classes: number;
  hours: number;
}
interface StatData {
  label: string;
  value: string;
  change: string;
  color: "blue" | "green" | "purple" | "orange";
  icon: LucideIcon;
}
const Dashboard: React.FC<DashboardProps> = ({ setCurrentView }) => {
  const stats: StatData[] = [
    {
      label: "Total Teachers",
      value: "24",
      change: "+3 this month",
      color: "blue" as const,
      icon: Users,
    },
    {
      label: "Total Subjects",
      value: "12",
      change: "All active",
      color: "green" as const,
      icon: BookMarked,
    },
    {
      label: "Total Classes",
      value: "18",
      change: "+2 this week",
      color: "purple" as const,
      icon: GraduationCap,
    },
    {
      label: "Levels",
      value: "6",
      change: "3 branches",
      color: "orange" as const,
      icon: School,
    },
  ];

  const recentActivity: Activity[] = [
    {
      type: "teacher",
      name: "Sarah Johnson",
      action: "added to Mathematics",
      time: "2 hours ago",
      icon: Users,
    },
    {
      type: "class",
      name: "Class 10-A",
      action: "assigned Physics subject",
      time: "3 hours ago",
      icon: GraduationCap,
    },
    {
      type: "subject",
      name: "Chemistry",
      action: "updated to 4 hours/week",
      time: "5 hours ago",
      icon: BookMarked,
    },
    {
      type: "level",
      name: "Level 11 Science",
      action: "created new branch",
      time: "1 day ago",
      icon: School,
    },
  ];

  const subjectDistribution: Subject[] = [
    { name: "Mathematics", teachers: 5, classes: 12, hours: 48 },
    { name: "Physics", teachers: 4, classes: 10, hours: 40 },
    { name: "Chemistry", teachers: 3, classes: 8, hours: 32 },
    { name: "English", teachers: 6, classes: 15, hours: 60 },
  ];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-gray-600 mt-1">
            Welcome back! Here's your school overview.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setCurrentView("subjects")}
            className="px-5 py-2.5 bg-white border-2 border-blue-600 text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Subject
          </button>
          <button
            onClick={() => setCurrentView("teachers")}
            className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
          >
            <UserPlus className="w-5 h-5" />
            Add Teacher
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <StatCard key={idx} {...stat} Icon={stat.icon} />
        ))}
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">Recent Activity</h3>
          </div>
          <div className="p-6 space-y-4">
            {recentActivity.map((activity, idx) => {
              const Icon = activity.icon;
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.name}
                    </p>
                    <p className="text-sm text-gray-600">{activity.action}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {activity.time}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Subject Distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900">
              Subject Overview
            </h3>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              View All
            </button>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {subjectDistribution.map((subject, idx) => (
                <div
                  key={idx}
                  className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-gray-900">
                      {subject.name}
                    </h4>
                    <button className="text-gray-400 hover:text-gray-600">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500">Teachers</p>
                      <p className="font-semibold text-gray-900">
                        {subject.teachers}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Classes</p>
                      <p className="font-semibold text-gray-900">
                        {subject.classes}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Hours/Week</p>
                      <p className="font-semibold text-gray-900">
                        {subject.hours}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-4 gap-4">
        <button
          onClick={() => setCurrentView("classes")}
          className="p-6 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl text-white hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg hover:shadow-xl"
        >
          <GraduationCap className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">Manage Classes</h3>
          <p className="text-sm text-blue-100 mt-1">18 Active Classes</p>
        </button>
        <button
          onClick={() => setCurrentView("levels")}
          className="p-6 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl text-white hover:from-purple-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
        >
          <School className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">View Levels</h3>
          <p className="text-sm text-purple-100 mt-1">6 Levels Available</p>
        </button>
        <button
          onClick={() => setCurrentView("timetable")}
          className="p-6 bg-gradient-to-br from-green-500 to-green-600 rounded-xl text-white hover:from-green-600 hover:to-green-700 transition-all shadow-lg hover:shadow-xl"
        >
          <Calendar className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">Timetable</h3>
          <p className="text-sm text-green-100 mt-1">Generate Schedule</p>
        </button>
        <button
          onClick={() => setCurrentView("settings")}
          className="p-6 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl text-white hover:from-orange-600 hover:to-orange-700 transition-all shadow-lg hover:shadow-xl"
        >
          <Settings className="w-8 h-8 mb-3" />
          <h3 className="font-semibold text-lg">Settings</h3>
          <p className="text-sm text-orange-100 mt-1">Configure System</p>
        </button>
      </div>
    </div>
  );
};

export default Dashboard;
