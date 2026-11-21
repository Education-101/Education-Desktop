import { http } from './http';

export type ExamSessionData = {
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  /** weekdays with exams, 0 = Monday */
  days: number[];
  /** daily sittings, e.g. 08:00–10:00 */
  sittings: { startTime: string; endTime: string }[];
  supervisorsPerRoom: number;
};

export const examsApi = {
  getExamSessions: (schoolId: number) => http.get(`/schools/${schoolId}/exam-sessions`),
  createExamSession: (schoolId: number, data: ExamSessionData) =>
    http.post(`/schools/${schoolId}/exam-sessions`, data),
  updateExamSession: (id: number, data: ExamSessionData) => http.put(`/exam-sessions/${id}`, data),
  deleteExamSession: (id: number) => http.delete(`/exam-sessions/${id}`),
  getExamTimetable: (id: number) => http.get(`/exam-sessions/${id}/timetable`),
  /** Plans the session's exams (rooms and supervisors) and replaces the saved ones. */
  generateExams: (id: number) => http.post(`/exam-sessions/${id}/generate`, {}),
  /** Move a level's exam to another day and sitting; swaps with the level's exam already there. */
  moveExam: (id: number, move: { levelId: number; subjectId: number; date: string; startTime: string }) =>
    http.post(`/exam-sessions/${id}/move`, move),
};
