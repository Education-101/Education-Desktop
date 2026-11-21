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
  /** the school year, YYYY-MM-DD ('' clears) */
  yearStart?: string | null;
  semester2Start?: string | null;
  yearEnd?: string | null;
};

export const schoolApi = {
  getSchool: () => http.get('/schools'),
  createSchool: (data: SchoolData) => http.post('/schools', data),
  updateSchool: (id: number, data: Partial<SchoolData>) =>
    http.put(`/schools/${id}`, data),
  deleteSchool: (id: number) => http.delete(`/schools/${id}`),
};

export type RoomKind = 'NORMAL' | 'SCIENCE' | 'PHYSIC' | 'INFORMATIQUE' | 'TECHNIQUE' | 'SPORT';

export const roomsApi = {
  /** Make the school's rooms match counts per kind; apply=false only previews. */
  syncRooms: (schoolId: number, counts: Partial<Record<RoomKind, number>>, apply: boolean, capacity?: number) =>
    http.post(`/schools/${schoolId}/rooms/sync`, { counts, apply, capacity }),
};
