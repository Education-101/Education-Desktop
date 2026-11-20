import React, { useEffect, useState } from "react";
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
  LogOut,
  UserCog,
  AlertTriangle,
  DoorOpen,
  Clock,
  ClipboardList,
  Contact,
  MessageSquareWarning,
  Wrench,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { logout } from '../api/auth';
import { t } from '../i18n';

interface MenuItem {
  id: string;
  path: string;
  icon: LucideIcon;
  label: string;
  /** a count to show next to the label (new items) */
  badge?: number;
  /** red for problems; orange (default) for new items */
  badgeTone?: 'red' | 'orange';
}

/**
 * Counts for the menu, kept fresh: the school's problems (Issues), new
 * exclusions and open equipment reports.
 */
const useInbox = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const location = useLocation();
  const [inbox, setInbox] = useState({ newExclusions: 0, openReports: 0, issues: 0, errors: 0 });
  useEffect(() => {
    if (!schoolId) return;
    let alive = true;
    const load = () =>
      Promise.all([window.api.getInbox(schoolId), window.api.getSchoolAnalysis(schoolId)]).then(([r, a]) => {
        if (!alive) return;
        setInbox((prev) => ({
          ...prev,
          ...(r.success ? r.data : {}),
          ...(a.success ? { issues: a.data.summary.errors + a.data.summary.warnings, errors: a.data.summary.errors } : {}),
        }));
      });
    load();
    const timer = setInterval(load, 60_000);
    window.addEventListener('inbox:changed', load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('inbox:changed', load);
    };
  }, [schoolId, location.pathname]);
  return inbox;
};

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const inbox = useInbox();
  // first letter of the first two words, ignoring "(Owner)"-style decorations
  const initials =
    (user?.name ?? '')
      .split(/\s+/)
      .map((part) => part.match(/\p{L}/u)?.[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';

  const menuItems: MenuItem[] = [
    { id: 'dashboard', path: '/', icon: LayoutDashboard, label: t('Dashboard') },
    {
      id: 'issues',
      path: '/issues',
      icon: AlertTriangle,
      label: t('Issues'),
      badge: inbox.issues,
      badgeTone: inbox.errors ? 'red' : 'orange',
    },
    { id: 'teachers', path: '/teachers', icon: Users, label: t('Teachers') },
    { id: 'subjects', path: '/subjects', icon: BookMarked, label: t('Subjects') },
    { id: 'levels', path: '/levels', icon: School, label: t('Levels') },
    { id: 'classes', path: '/classes', icon: GraduationCap, label: t('Student groups') },
    { id: 'students', path: '/students', icon: Contact, label: t('Students') },
    { id: 'feedback', path: '/feedback', icon: MessageSquareWarning, label: t('Student feedback'), badge: inbox.newExclusions },
    { id: 'reports', path: '/equipment-reports', icon: Wrench, label: t('Equipment reports'), badge: inbox.openReports },
    { id: 'classrooms', path: '/classrooms', icon: DoorOpen, label: t('Classrooms') },
    { id: 'schedule', path: '/schedule', icon: Clock, label: t('Weekly schedule') },
    { id: 'timetable', path: '/timetable', icon: Calendar, label: t('Timetable') },
    { id: 'exams', path: '/exams', icon: ClipboardList, label: t('Exams') },
    { id: 'school', path: '/school', icon: SchoolIcon, label: t('School') },
    ...(isSuperAdmin
      ? [{ id: 'users', path: '/users', icon: UserCog, label: t('Users') }]
      : []),
    { id: 'settings', path: '/settings', icon: Settings, label: t('Settings') },
  ];

  return (
    <aside className="print:hidden w-64 bg-gradient-to-b from-gray-900 to-gray-800 text-white flex flex-col shadow-2xl h-screen">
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
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(`${item.path}/`));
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
              <span className="font-medium text-start leading-tight">{item.label}</span>
              {item.badge ? (
                <span
                  aria-label={item.id === 'issues' ? t('{n} problems', { n: item.badge }) : t('{n} new', { n: item.badge })}
                  className={`ms-auto shrink-0 min-w-5 px-1 py-px rounded-full text-white text-[11px] font-bold text-center ${
                    item.badgeTone === 'red' ? 'bg-red-500' : 'bg-orange-500'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-gray-700/50">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 truncate">
              {isSuperAdmin ? t('Super admin') : t('Admin')} · {user?.email}
            </p>
          </div>
          <button
            aria-label={t('Sign out')}
            title={t('Sign out')}
            onClick={() => dispatch(logout())}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-600/50"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
