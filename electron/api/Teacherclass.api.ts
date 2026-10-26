import { ipcRenderer } from 'electron';

export type TeacherClassKey = {
  teacherId: number;
  classId: number;
  subjectId: number;
};

export type TeacherClassAssignData = TeacherClassKey & {
  maxHoursPerWeek?: number;
};

export const teacherClassApi = {
  assignClassToTeacher: (data: TeacherClassAssignData) =>
    ipcRenderer.invoke('teacherClass:assign', data),
  unassignClassFromTeacher: (data: TeacherClassKey) =>
    ipcRenderer.invoke('teacherClass:unassign', data),
  getTeacherClasses: (teacherId: number) =>
    ipcRenderer.invoke('teacherClass:getByTeacher', teacherId),
  getClassTeachers: (classId: number) =>
    ipcRenderer.invoke('teacherClass:getByClass', classId),
  getTeachersForSubjectInClass: (data: {
    subjectId: number;
    classId: number;
  }) => ipcRenderer.invoke('teacherClass:getBySubjectAndClass', data),
  getTeacherClassAssignment: (data: TeacherClassKey) =>
    ipcRenderer.invoke('teacherClass:getOne', data),
  countTeacherClasses: (teacherId: number) =>
    ipcRenderer.invoke('teacherClass:countByTeacher', teacherId),
  countClassTeachers: (classId: number) =>
    ipcRenderer.invoke('teacherClass:countByClass', classId),
  getAllTeacherClassAssignments: (data: {
    schoolId: number;
    page?: number;
    limit?: number;
  }) =>
    ipcRenderer.invoke('teacherClass:getAll', data),
  updateTeacherClassMaxHours: (
    data: TeacherClassKey & { maxHoursPerWeek: number },
  ) => ipcRenderer.invoke('teacherClass:updateMaxHours', data),
  canAssignTeacherToClass: (data: TeacherClassKey) =>
    ipcRenderer.invoke('teacherClass:canAssign', data),
};
