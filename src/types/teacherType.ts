import { Subject } from "./subjectTypes";

// Teacher Types
export interface Teacher {
  id: number;
  name: string;
  email: string;
  phone: string;
  status: string;
  subjects?: Subject[];
  availability?: any[];
}
//
export interface GetTeachersResult {
  success: boolean;
  data: any[];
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
}
