import { http } from './http';

export type GuardianRelation = 'FATHER' | 'MOTHER' | 'OTHER';

export type StudentData = {
  /** full name */
  name: string;
  phone?: string | null;
  /** move the student to another class of the school */
  classId?: number;
  /** replaces the whole list: father, mother, other responsible people */
  guardians: { relation: GuardianRelation; name: string; phone?: string | null }[];
};

export const studentsApi = {
  getClassStudents: (classId: number) => http.get(`/classes/${classId}/students`),
  createStudent: (classId: number, data: StudentData) => http.post(`/classes/${classId}/students`, data),
  updateStudent: (id: number, data: StudentData) => http.put(`/students/${id}`, data),
  deleteStudent: (id: number) => http.delete(`/students/${id}`),
};
