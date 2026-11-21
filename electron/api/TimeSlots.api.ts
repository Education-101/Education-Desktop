import { http } from './http';

export type Period = { startTime: string; endTime: string }; // "HH:MM"

export const timeSlotsApi = {
  getTimeSlots: (schoolId: number) => http.get(`/schools/${schoolId}/time-slots`),
  /** Replace the whole week: the same periods on each chosen day (0 = Monday). */
  setWeek: (schoolId: number, days: number[], periods: Period[]) =>
    http.put(`/schools/${schoolId}/time-slots/week`, { days, periods }),
  addTimeSlot: (schoolId: number, slot: Period & { dayOfWeek: number }) =>
    http.post(`/schools/${schoolId}/time-slots`, slot),
  deleteTimeSlot: (id: number) => http.delete(`/time-slots/${id}`),
};
