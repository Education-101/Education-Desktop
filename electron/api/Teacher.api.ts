import { ipcRenderer } from 'electron';

export type TeacherCreateData = {
  name: string;
  email: string;
  phone: string;
  status: string;
  maxHoursPerWeek: number;
};

export type TeacherUpdateData = TeacherCreateData & { id: number };

export type PaginationParams = {
  page: number;
  pageSize: number;
  search: string;
};

export const teacherApi = {
  getAllTeachers: (data: PaginationParams) =>
    ipcRenderer.invoke('teacher:getAll', data),
  createTeacher: (data: TeacherCreateData) =>
    ipcRenderer.invoke('teacher:create', data),
  updateTeacher: (data: TeacherUpdateData) =>
    ipcRenderer.invoke('teacher:update', data),
  deleteTeacher: (id: number) => ipcRenderer.invoke('teacher:delete', id),
};
