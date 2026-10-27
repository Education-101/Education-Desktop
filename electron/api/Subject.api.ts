import { http } from './http';
import { PaginationParams } from './Teacher.api';

export type SubjectCreateData = {
  schoolId: number;
  name: string;
  code: string;
  /** lessons go only to rooms with this equipment; null = any room */
  requiredEquipment?: string | null;
};

export type SubjectUpdateData = Omit<SubjectCreateData, 'schoolId'> & { id: number };

export const subjectApi = {
  getAllSubjects: ({ schoolId, ...query }: PaginationParams) =>
    http.get(`/schools/${schoolId}/subjects`, query),
  createSubject: ({ schoolId, ...data }: SubjectCreateData) =>
    http.post(`/schools/${schoolId}/subjects`, data),
  updateSubject: ({ id, ...data }: SubjectUpdateData) =>
    http.put(`/subjects/${id}`, data),
  deleteSubject: (id: number) => http.delete(`/subjects/${id}`),
};
