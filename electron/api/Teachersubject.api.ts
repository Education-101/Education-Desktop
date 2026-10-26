import { ipcRenderer } from 'electron';

export type TeacherSubjectAssignData = {
  teacherId: number;
  subjectId: number;
};

export const teacherSubjectApi = {
  assignSubjectToTeacher: (data: TeacherSubjectAssignData) =>
    ipcRenderer.invoke('teacherSubject:assign', data),
  unassignSubjectFromTeacher: (teacherId: number, subjectId: number) =>
    ipcRenderer.invoke('teacherSubject:unassign', teacherId, subjectId),
  getTeacherSubjects: (teacherId: number) =>
    ipcRenderer.invoke('teacherSubject:getByTeacher', teacherId),
};
