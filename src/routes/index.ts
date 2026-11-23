import { ComponentType, LazyExoticComponent, lazy } from 'react';

// lazy loader helper
const lazyLoad = (
  importFunc: () => Promise<{ default: React.ComponentType }>,
) => lazy(importFunc);

// Layout
export const Layout = lazyLoad(() => import('../components/Layout'));

// Pages
export const Dashboard = lazyLoad(() => import('../screens/Dashboard'));
export const TimetablePage = lazyLoad(() => import('../screens/TimetablePage'));
export const ExamsPage = lazyLoad(() => import('../screens/ExamsPage'));
export const SettingsPage = lazyLoad(() => import('../screens/SettingsPage'));
export const TeachersPage = lazyLoad(() => import('../screens/TeachersPage'));
export const SubjectPage = lazyLoad(() => import('../screens/SubjectPage'));
export const LevelPage = lazyLoad(() => import('../screens/LevelPage'));
export const SchoolPage = lazyLoad(() => import('../screens/SchoolPage'));
export const AssignSubjectsPage = lazyLoad(
  () => import('../screens/AssingSubjectPage'),
);

// Forms
export const AddTeacherForm = lazyLoad(() => import('../form/AddTeacherForm'));
export const AddSubjectForm = lazyLoad(() => import('../form/AddSubjectForm'));
export const AddLevelForm = lazyLoad(() => import('../form/AddLevelForm'));
export const EditTeacherForm = lazyLoad(
  () => import('../form/EditTeacherForm'),
);
export const AddSchoolForm = lazyLoad(() => import('../form/AddSchoolForm'));
export const UsersPage = lazyLoad(() => import('../screens/UsersPage'));
export const IssuesPage = lazyLoad(() => import('../screens/IssuesPage'));
export const ClassesPage = lazyLoad(() => import('../screens/ClassesPage'));
export const ClassroomsPage = lazyLoad(() => import('../screens/ClassroomsPage'));
export const SchedulePage = lazyLoad(() => import('../screens/SchedulePage'));
export const StudentsPage = lazyLoad(() => import('../screens/StudentsPage'));
export const StudentPage = lazyLoad(() => import('../screens/StudentPage'));
export const FeedbackPage = lazyLoad(() => import('../screens/FeedbackPage'));
export const AttendanceRegisterPage = lazyLoad(() => import('../screens/AttendanceRegisterPage'));
export const EquipmentReportsPage = lazyLoad(() => import('../screens/EquipmentReportsPage'));
export const NotFound = lazyLoad(() => import('../screens/NotFound'));

// Route interface
export interface AppRoute {
  path?: string; // optional for index route
  element: LazyExoticComponent<ComponentType>;
  index?: boolean;
  children?: AppRoute[];
}

// Route definitions
export const routes: AppRoute[] = [
  {
    element: Layout, // main layout
    children: [
      { index: true, element: Dashboard },
      {
        path: 'teachers',
        element: TeachersPage,
        children: [
          { path: 'add', element: AddTeacherForm }, // /teachers/add
          { path: 'edit/:id', element: AddTeacherForm }, // /teachers/edit/:id
        ],
      },
      {
        path: 'subjects',
        element: SubjectPage,
        children: [
          { path: 'add', element: AddSubjectForm }, // /subjects/add
          { path: 'edit/:id', element: AddSubjectForm }, // /subjects/edit/:id
        ],
      },
      {
        path: 'school',
        element: SchoolPage,
        children: [
          { path: 'add', element: AddSchoolForm }, // /school/add
          { path: 'edit/:id', element: AddSchoolForm }, // /school/edit/:id
        ],
      },
      {
        path: 'levels',
        element: LevelPage,
        children: [
          { path: 'add', element: AddLevelForm }, // /levels/add
          { path: 'edit/:id', element: AddLevelForm }, // /levels/edit/:id
          { path: 'assign-subjects/:id', element: AssignSubjectsPage }, // /levels/edit/:id
        ],
      },
      { path: 'classes', element: ClassesPage },
      { path: 'students', element: StudentsPage },
      { path: 'students/:id', element: StudentPage },
      { path: 'attendance', element: AttendanceRegisterPage },
      { path: 'feedback', element: FeedbackPage },
      { path: 'equipment-reports', element: EquipmentReportsPage },
      { path: 'classrooms', element: ClassroomsPage },
      { path: 'schedule', element: SchedulePage },
      { path: 'timetable', element: TimetablePage },
      { path: 'exams', element: ExamsPage },
      { path: 'settings', element: SettingsPage },
      { path: 'users', element: UsersPage },
      { path: 'issues', element: IssuesPage },
      { path: '*', element: NotFound },
    ],
  },
];
