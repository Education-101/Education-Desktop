import { http } from './http';

export type ClassData = { name: string; levelId: number; studentCount: number };

export const classesApi = {
  getClasses: (schoolId: number, levelId?: number) =>
    http.get(`/schools/${schoolId}/classes`, { levelId }),
  createClass: (schoolId: number, data: ClassData) =>
    http.post(`/schools/${schoolId}/classes`, data),
  updateClass: (id: number, data: Partial<ClassData>) => http.put(`/classes/${id}`, data),
  deleteClass: (id: number) => http.delete(`/classes/${id}`),
  /** Preview the classes a level needs for its total students. */
  planLevelClasses: (levelId: number) => http.get(`/levels/${levelId}/classes/plan`),
  /** Create the missing classes and split the students evenly (never deletes). */
  buildLevelClasses: (levelId: number) => http.post(`/levels/${levelId}/classes/build`),
};
