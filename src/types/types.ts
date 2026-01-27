import { Class } from './classesTypes';
import { Subject } from './subjectTypes';
import { Teacher } from './teacherType';

// Form Error Types
export type FormErrors<T> = {
  [K in keyof T]?: string;
};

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
  color: 'blue' | 'green' | 'purple' | 'orange';
}

export interface Activity {
  type: string;
  name: string;
  action: string;
  time: string;
  icon: any; // LucideIcon type
}
