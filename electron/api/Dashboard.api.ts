import { ipcRenderer } from 'electron';

export const dashboardApi = {
  getDashboardStats: (schoolId: number) =>
    ipcRenderer.invoke('dashboard:stats', schoolId),
};
