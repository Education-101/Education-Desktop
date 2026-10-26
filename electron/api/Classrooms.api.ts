import { http } from './http';

export type LabType = 'PHYSIC' | 'SCIENCE' | 'INFORMATIQUE' | 'SPORT' | 'TECHNIQUE';

export type ClassroomData = {
  name: string;
  building?: string | null;
  floor?: number | null;
  capacity: number;
  hasProjector?: boolean;
  labs?: LabType[];
};

export const classroomsApi = {
  getClassrooms: (schoolId: number) => http.get(`/schools/${schoolId}/classrooms`),
  createClassroom: (schoolId: number, data: ClassroomData) =>
    http.post(`/schools/${schoolId}/classrooms`, data),
  updateClassroom: (id: number, data: Partial<ClassroomData>) =>
    http.put(`/classrooms/${id}`, data),
  deleteClassroom: (id: number) => http.delete(`/classrooms/${id}`),
};
