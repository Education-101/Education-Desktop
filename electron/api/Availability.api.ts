import { ipcRenderer } from 'electron';

export type AvailabilityData = {
  teacherId: number;
  dayOfWeek: number; // 0 = Monday
  startTime: string;
  endTime: string;
};

export const availabilityApi = {
  addAvailability: (data: AvailabilityData) =>
    ipcRenderer.invoke('availability:add', data),
  getAvailability: (teacherId: number) =>
    ipcRenderer.invoke('availability:getByTeacher', teacherId),
  deleteAvailability: (id: number) =>
    ipcRenderer.invoke('availability:delete', id),
};
