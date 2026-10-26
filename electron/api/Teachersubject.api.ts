import { http } from './http';

export type TeacherSubjectAssignData = {
  teacherId: number;
  subjectId: number;
};

export const teacherSubjectApi = {
  assignSubjectToTeacher: ({ teacherId, subjectId }: TeacherSubjectAssignData) =>
    http.post(`/teachers/${teacherId}/subjects`, { subjectId }),
  unassignSubjectFromTeacher: (teacherId: number, subjectId: number) =>
    http.delete(`/teachers/${teacherId}/subjects/${subjectId}`),
  getTeacherSubjects: (teacherId: number) =>
    http.get(`/teachers/${teacherId}/subjects`),
};
