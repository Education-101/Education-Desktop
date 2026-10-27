import { http } from './http';
import { PaginationParams } from './Teacher.api';

export type RoomType = 'PHYSIC' | 'SCIENCE' | 'INFORMATIQUE' | 'SPORT' | 'TECHNIQUE';

export type SubjectCreateData = {
  schoolId: number;
  name: string;
  code: string;
  roomType?: RoomType | null;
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
