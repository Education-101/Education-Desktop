import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookMarked,
  School,
  GraduationCap,
  Calendar,
  Settings,
  BookOpen,
  LucideIcon,
  SchoolIcon,
} from "lucide-react";

interface MenuItem {
  id: string;
  path: string;
  icon: LucideIcon;
  label: string;
}

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems: MenuItem[] = [
    { id: 'dashboard', path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'teachers', path: '/teachers', icon: Users, label: 'Teachers' },
    { id: 'subjects', path: '/subjects', icon: BookMarked, label: 'Subjects' },
    { id: 'levels', path: '/levels', icon: School, label: 'Levels' },
    {
      id: 'classeroom',
      path: '/classeroom',
      icon: GraduationCap,
      label: 'Classes Room',
    },
    { id: 'timetable', path: '/timetable', icon: Calendar, label: 'Timetable' },
    { id: 'settings', path: '/settings', icon: Settings, label: 'Settings' },
    { id: 'school', path: '/school', icon: SchoolIcon, label: 'School' },
    { id: 'Test', path: '/Test', icon: Settings, label: 'Test' },
  ];

  return (
    <aside className="w-64 bg-gradient-to-b from-gray-900 to-gray-800 text-white flex flex-col shadow-2xl h-screen">
      {/* Logo Section */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">EduManage</h1>
            <p className="text-xs text-gray-400">v1.0.0</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg border border-[#FFD700]'
                  : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-gray-700/50">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
            AD
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">Admin User</p>
            <p className="text-xs text-gray-400 truncate">
              admin@edumanage.com
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
