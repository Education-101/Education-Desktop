import { http } from './http';
import { PaginationParams } from './Teacher.api';

export type LevelCreateData = {
  schoolId: number;
  levelNumber: number;
  branch: string | null;
  minStudents: number | null;
  maxStudents: number | null;
  totalStudents: number | null;
};

export type LevelUpdateData = Omit<LevelCreateData, 'schoolId'> & { id: number };

export const levelApi = {
  getAllLevels: ({ schoolId, ...query }: PaginationParams) =>
    http.get(`/schools/${schoolId}/levels`, query),
  createLevel: ({ schoolId, ...data }: LevelCreateData) =>
    http.post(`/schools/${schoolId}/levels`, data),
  updateLevel: ({ id, ...data }: LevelUpdateData) => http.put(`/levels/${id}`, data),
  deleteLevel: (id: number) => http.delete(`/levels/${id}`),
};
