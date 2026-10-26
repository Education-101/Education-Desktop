import { http } from './http';

export type ClassData = { name: string; levelId: number; studentCount: number };

export const classesApi = {
  getClasses: (schoolId: number, levelId?: number) =>
    http.get(`/schools/${schoolId}/classes`, { levelId }),
  createClass: (schoolId: number, data: ClassData) =>
    http.post(`/schools/${schoolId}/classes`, data),
  updateClass: (id: number, data: Partial<ClassData>) => http.put(`/classes/${id}`, data),
  deleteClass: (id: number) => http.delete(`/classes/${id}`),
};
