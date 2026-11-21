import { http } from './http';

export type TeacherCreateData = {
  schoolId: number;
  name: string;
  email: string;
  phone: string;
  status: string;
  maxHoursPerWeek: number;
};

export type TeacherUpdateData = Omit<TeacherCreateData, 'schoolId'> & { id: number };

export type PaginationParams = {
  schoolId: number;
  page: number;
  pageSize: number;
  search: string;
};

export const teacherApi = {
  getAllTeachers: ({ schoolId, ...query }: PaginationParams) =>
    http.get(`/schools/${schoolId}/teachers`, query),
  createTeacher: ({ schoolId, ...data }: TeacherCreateData) =>
    http.post(`/schools/${schoolId}/teachers`, data),
  updateTeacher: ({ id, ...data }: TeacherUpdateData) =>
    http.put(`/teachers/${id}`, data),
  deleteTeacher: (id: number) => http.delete(`/teachers/${id}`),
};
