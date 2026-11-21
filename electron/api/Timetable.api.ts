import { http } from './http';

export type GenerateOptions = {
  /** first create each level's classes from its total students */
  buildClasses?: boolean;
  /** first give class subjects without a teacher a qualified one */
  assignTeachers?: boolean;
};

export const timetableApi = {
  getTimetable: (schoolId: number) => http.get(`/schools/${schoolId}/timetable`),
  /** Builds a new timetable and replaces the saved one. */
  generateTimetable: (schoolId: number, options: GenerateOptions = {}) =>
    http.post(`/schools/${schoolId}/timetable/generate`, options),
  clearTimetable: (schoolId: number) => http.delete(`/schools/${schoolId}/timetable`),
  /** Shows the saved timetable in the teacher, student and parent apps, or takes it back. */
  publishTimetable: (schoolId: number, published: boolean) =>
    http.post(`/schools/${schoolId}/timetable/publish`, { published }),
};
