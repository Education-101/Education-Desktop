import { ComponentType, LazyExoticComponent, lazy } from 'react';

// lazy loader helper
const lazyLoad = (
  importFunc: () => Promise<{ default: React.ComponentType<any> }>,
) => lazy(importFunc);

// Layout
export const Layout = lazyLoad(() => import('../components/Layout'));

// Pages
export const Dashboard = lazyLoad(() => import('../screens/Dashboard'));
export const TimetablePage = lazyLoad(() => import('../screens/TimetablePage'));
export const SettingsPage = lazyLoad(() => import('../screens/SettingsPage'));
export const TeachersPage = lazyLoad(() => import('../screens/TeachersPage'));
export const SubjectPage = lazyLoad(() => import('../screens/SubjectPage'));
export const LevelPage = lazyLoad(() => import('../screens/LevelPage'));
export const SchoolPage = lazyLoad(() => import('../screens/SchoolPage'));
export const TeacherAvailabilityPage = lazyLoad(() => import('../screens/TeacherAvailabilityPage'));
export const AssignSubjectsPage = lazyLoad(
  () => import('../screens/AssingSubjectPage'),
);

// Forms
export const AddTeacherForm = lazyLoad(() => import('../form/AddTeacherForm'));
export const AddSubjectForm = lazyLoad(() => import('../form/AddSubjectForm'));
export const AddLevelForm = lazyLoad(() => import('../form/AddLevelForm'));
export const AddClassForm = lazyLoad(() => import('../form/AddClassForm'));
export const AddSchoolForm = lazyLoad(() => import('../form/AddSchoolForm'));


//test
export const Test = lazyLoad(() => import('../screens/Test'));

// Route interface
export interface AppRoute {
  path?: string; // optional for index route
  element: LazyExoticComponent<ComponentType<any>>;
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
          { path: 'availability/:id', element: TeacherAvailabilityPage },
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
        path: 'subjects',
        element: SubjectPage,
        children: [
          { path: 'add', element: AddSubjectForm }, // /subjects/add
          { path: 'edit/:id', element: AddSubjectForm }, // /subjects/edit/:id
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
      { path: 'classeroom', element: AddClassForm },
      { path: 'timetable', element: TimetablePage },
      { path: 'settings', element: SettingsPage },
      { path: 'Test', element: Test },
    ],
  },
];
