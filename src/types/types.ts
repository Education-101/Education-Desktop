// Teacher Types
export interface Teacher {
  id: number;
  name: string;
  email: string;
  subjects: { subject: { id: number; name: string } }[];
  availability: any[];
}
//
export type GetTeachersResult =
  | { success: true; data: Teacher[] }
  | { success: false; error: string };

export interface TeacherFormData {
  name: string;
  email: string;
  phone: string;
}

// Subject Types
export interface Subject {
  id: number;
  name: string;
  code?: string;
  hoursPerWeek: number;
}

export interface SubjectFormData {
  name: string;
  code: string;
  hoursPerWeek: string;
}

// Level Types
export interface Level {
  id: number;
  levelNumber: number;
  branch?: string;
}

export interface LevelFormData {
  levelNumber: string;
  branch: string;
}

// Class Types
export interface Class {
  id: number;
  name: string;
  levelId: number;
  studentCount?: number;
}

export interface ClassFormData {
  name: string;
  levelId: string;
  studentCount: string;
}

// TeacherSubject (Many-to-Many relationship)
export interface TeacherSubject {
  teacherId: number;
  subjectId: number;
  teacher: Teacher;
  subject: Subject;
}

// TeacherAvailability
export interface TeacherAvailability {
  id: number;
  teacherId: number;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string;
  endTime: string;
  teacher: Teacher;
}

// ClassSubject (Many-to-Many relationship)
export interface ClassSubject {
  classId: number;
  subjectId: number;
  class: Class;
  subject: Subject;
}

// Timetable
export interface Timetable {
  id: number;
  classId: number;
  subjectId: number;
  teacherId: number;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string;
  endTime: string;
  room?: string;
  class: Class;
  subject: Subject;
  teacher: Teacher;
}

// UI Types
export interface MenuItem {
  id: string;
  icon: any; // LucideIcon type
  label: string;
}

export interface StatCardData {
  label: string;
  value: string;
  change: string;
  color: "blue" | "green" | "purple" | "orange";
}

export interface Activity {
  type: string;
  name: string;
  action: string;
  time: string;
  icon: any; // LucideIcon type
}

// Form Error Types
export type FormErrors<T> = {
  [K in keyof T]?: string;
};

// View Types
export type ViewType =
  | "dashboard"
  | "teachers"
  | "subjects"
  | "levels"
  | "classes"
  | "timetable"
  | "settings";

// Component Props
export interface ViewProps {
  setCurrentView: (view: ViewType) => void;
}

export interface SidebarProps {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
}
