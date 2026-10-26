import { ipcRenderer } from 'electron';
import { PaginationParams } from './Teacher.api';

export type LevelCreateData = {
  schoolId: number;
  levelNumber: number;
  branch: string;
  minStudents: number;
  maxStudents: number;
  totalStudents: number;
};

export type LevelUpdateData = Omit<LevelCreateData, 'schoolId'> & { id: number };

export const levelApi = {
  getAllLevels: (data: PaginationParams) =>
    ipcRenderer.invoke('level:getAll', data),
  createLevel: (data: LevelCreateData) =>
    ipcRenderer.invoke('level:create', data),
  updateLevel: (data: LevelUpdateData) =>
    ipcRenderer.invoke('level:update', data),
  deleteLevel: (id: number) => ipcRenderer.invoke('level:delete', id),
};
