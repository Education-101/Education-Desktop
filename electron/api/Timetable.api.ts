import { http } from './http';

export const timetableApi = {
  getTimetable: (schoolId: number) => http.get(`/schools/${schoolId}/timetable`),
  /** Builds a new timetable and replaces the saved one. */
  generateTimetable: (schoolId: number) => http.post(`/schools/${schoolId}/timetable/generate`),
  clearTimetable: (schoolId: number) => http.delete(`/schools/${schoolId}/timetable`),
};
