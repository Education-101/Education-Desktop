import { http } from './http';

export type LabType = 'PHYSIC' | 'SCIENCE' | 'INFORMATIQUE' | 'SPORT' | 'TECHNIQUE';

export type EquipmentItem = { name: string; quantity: number };

export type ClassroomData = {
  name: string;
  /** short tag shown in timetables, e.g. S12, INF2 */
  code?: string | null;
  building?: string | null;
  floor?: number | null;
  capacity: number;
  /** room kind used by the counts (empty = ordinary room) */
  labs?: LabType[];
  /** replaces the room's whole equipment list */
  equipment?: EquipmentItem[];
};

export const classroomsApi = {
  getClassrooms: (schoolId: number) => http.get(`/schools/${schoolId}/classrooms`),
  createClassroom: (schoolId: number, data: ClassroomData) =>
    http.post(`/schools/${schoolId}/classrooms`, data),
  updateClassroom: (id: number, data: Partial<ClassroomData>) =>
    http.put(`/classrooms/${id}`, data),
  deleteClassroom: (id: number) => http.delete(`/classrooms/${id}`),
  /** standard equipment plus every name already used in this school */
  getEquipmentNames: (schoolId: number) => http.get(`/schools/${schoolId}/equipment`),
};
