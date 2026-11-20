import { http } from './http';

export type GuardianRelation = 'FATHER' | 'MOTHER' | 'OTHER';

export type StudentData = {
  /** full name */
  name: string;
  phone?: string | null;
  /** where the app account details are emailed */
  email?: string | null;
  /** the student's class (same school); null = not in a class yet */
  classId?: number | null;
  /** replaces the whole list: father, mother, other responsible people */
  guardians: { relation: GuardianRelation; name: string; phone?: string | null; email?: string | null }[];
};

export type StudentQuery = {
  page?: number;
  pageSize?: number;
  search?: string;
  /** a class id, or "none" for students not in a class */
  classId?: number | 'none';
};

/** login: the sign-in name to use (default: the phone number, or the teacher's email) */
type AccountData = { login?: string };

export const studentsApi = {
  getSchoolStudents: (schoolId: number, query: StudentQuery = {}) =>
    http.get(`/schools/${schoolId}/students`, query as Record<string, string | number>),
  createSchoolStudent: (schoolId: number, data: StudentData) => http.post(`/schools/${schoolId}/students`, data),
  getClassStudents: (classId: number) => http.get(`/classes/${classId}/students`),
  createStudent: (classId: number, data: StudentData) => http.post(`/classes/${classId}/students`, data),
  /** contacts, accounts, absence and exclusion history */
  getStudent: (id: number) => http.get(`/students/${id}`),
  updateStudent: (id: number, data: StudentData) => http.put(`/students/${id}`, data),
  deleteStudent: (id: number) => http.delete(`/students/${id}`),

  // mobile app accounts: create, or give a new one-time password
  createStudentAccount: (id: number, data: AccountData = {}) => http.post(`/students/${id}/account`, data),
  deleteStudentAccount: (id: number) => http.delete(`/students/${id}/account`),
  createGuardianAccount: (id: number, data: AccountData = {}) => http.post(`/guardians/${id}/account`, data),
  deleteGuardianAccount: (id: number) => http.delete(`/guardians/${id}/account`),
  getTeacherAccount: (id: number) => http.get(`/teachers/${id}/account`),
  createTeacherAccount: (id: number, data: AccountData = {}) => http.post(`/teachers/${id}/account`, data),
  deleteTeacherAccount: (id: number) => http.delete(`/teachers/${id}/account`),
};
