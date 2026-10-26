import { ipcRenderer } from 'electron';
import { PaginationParams } from './Teacher.api';

export type SubjectCreateData = {
  schoolId: number;
  name: string;
  code: string;
};

export type SubjectUpdateData = Omit<SubjectCreateData, 'schoolId'> & { id: number };

export const subjectApi = {
  getAllSubjects: (data: PaginationParams) =>
    ipcRenderer.invoke('subject:getAll', data),
  createSubject: (data: SubjectCreateData) =>
    ipcRenderer.invoke('subject:create', data),
  updateSubject: (data: SubjectUpdateData) =>
    ipcRenderer.invoke('subject:update', data),
  deleteSubject: (id: number) => ipcRenderer.invoke('subject:delete', id),
};
