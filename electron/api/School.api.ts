import { ipcRenderer } from 'electron';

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
  getSchool: () => ipcRenderer.invoke('school:get'),
  createSchool: (data: SchoolData) => ipcRenderer.invoke('school:create', data),
  updateSchool: (id: number, data: Partial<SchoolData>) =>
    ipcRenderer.invoke('school:update', id, data),
  deleteSchool: (id: number) => ipcRenderer.invoke('school:delete', id),
};
