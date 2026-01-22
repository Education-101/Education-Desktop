import { ComponentType, LazyExoticComponent, lazy } from "react";

// lazy loader helper
const lazyLoad = (
  importFunc: () => Promise<{ default: React.ComponentType<any> }>
) => lazy(importFunc);

// Layout
export const Layout = lazyLoad(() => import("../components/Layout"));

// Pages
export const Dashboard = lazyLoad(() => import("../screens/Dashboard"));
export const TimetablePage = lazyLoad(() => import("../screens/TimetablePage"));
export const SettingsPage = lazyLoad(() => import("../screens/SettingsPage"));

// Forms
export const AddTeacherForm = lazyLoad(() => import("../form/AddTeacherForm"));
export const AddSubjectForm = lazyLoad(() => import("../form/AddSubjectForm"));
export const AddLevelForm = lazyLoad(() => import("../form/AddLevelForm"));
export const AddClassForm = lazyLoad(() => import("../form/AddClassForm"));


//test
export const Test = lazyLoad(() => import("../screens/Test"));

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
      { path: "teachers", element: AddTeacherForm },
      { path: "subjects", element: AddSubjectForm },
      { path: "levels", element: AddLevelForm },
      { path: "classes", element: AddClassForm },
      { path: "timetable", element: TimetablePage },
      { path: "settings", element: SettingsPage },
      { path: "Test", element: Test },
    ],
  },
];