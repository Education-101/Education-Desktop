import { http } from './http';

export type TeacherClassKey = {
  teacherId: number;
  classId: number;
  subjectId: number;
};

export type TeacherClassAssignData = TeacherClassKey & {
  maxHoursPerWeek?: number;
};

const keyPath = ({ teacherId, classId, subjectId }: TeacherClassKey) =>
  `/teacher-classes/${teacherId}/${classId}/${subjectId}`;

export const teacherClassApi = {
  assignClassToTeacher: (data: TeacherClassAssignData) =>
    http.post('/teacher-classes', data),
  unassignClassFromTeacher: (key: TeacherClassKey) => http.delete(keyPath(key)),
  getTeacherClasses: (teacherId: number) => http.get(`/teachers/${teacherId}/classes`),
  getClassTeachers: (classId: number) => http.get(`/classes/${classId}/teachers`),
  getTeachersForSubjectInClass: ({
    subjectId,
    classId,
  }: {
    subjectId: number;
    classId: number;
  }) => http.get(`/classes/${classId}/subjects/${subjectId}/teachers`),
  getTeacherClassAssignment: (key: TeacherClassKey) => http.get(keyPath(key)),
  countTeacherClasses: (teacherId: number) =>
    http.get(`/teachers/${teacherId}/classes/count`),
  countClassTeachers: (classId: number) => http.get(`/classes/${classId}/teachers/count`),
  getAllTeacherClassAssignments: ({
    schoolId,
    ...query
  }: {
    schoolId: number;
    page?: number;
    limit?: number;
  }) => http.get(`/schools/${schoolId}/teacher-classes`, query),
  updateTeacherClassMaxHours: ({
    maxHoursPerWeek,
    ...key
  }: TeacherClassKey & { maxHoursPerWeek: number }) =>
    http.patch(keyPath(key), { maxHoursPerWeek }),
  canAssignTeacherToClass: (key: TeacherClassKey) => http.get(`${keyPath(key)}/can-assign`),
};
