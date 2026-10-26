import { http } from './http';

export type SchoolData = {
  name: string;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive?: boolean;
  totalNormalClassesNumber?: number;
  totalSportClassesNumber?: number;
  totalScienceClassesNumber?: number;
  totalPhysicClassesNumber?: number;
  totalInformatiqueClassesNumber?: number;
  totalTechniqueClassesNumber?: number;
};

export const schoolApi = {
  getSchool: () => http.get('/schools'),
  createSchool: (data: SchoolData) => http.post('/schools', data),
  updateSchool: (id: number, data: Partial<SchoolData>) =>
    http.put(`/schools/${id}`, data),
  deleteSchool: (id: number) => http.delete(`/schools/${id}`),
};
