import { TeacherAvailability } from './teacherAvailabilityTypes';
import { TeacherSubject } from './teacherSubjectType';

// Teacher Types
export interface Teacher {
  id: number;
  name: string;
  email: string;
  phone: string;
  status: string;
  maxHoursPerWeek: number;
  createdAt: string;
  updatedAt: string;
  subjects?: TeacherSubject[];
  availability?: TeacherAvailability[];
}
//
export interface GetTeachersResult {
  success: boolean;
  data: Teacher[];
  error?: string;
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
  };
}
export interface TeacherFormData {
  name: string;
  email: string;
  phone: string;
  status: string;
  maxHoursPerWeek: number;
}
