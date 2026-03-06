import { ipcRenderer, contextBridge } from "electron";

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args;
    return ipcRenderer.on(channel, (event, ...args) =>
      listener(event, ...args),
    );
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args;
    return ipcRenderer.off(channel, ...omit);
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args;
    return ipcRenderer.send(channel, ...omit);
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args;
    return ipcRenderer.invoke(channel, ...omit);
  },

  // You can expose other APTs you need here.
  // ...
});

const api = {
  //School
  createSchool: (data: {
    totalNormalClassesNumber: number;
    totalSportClassesNumber: number;
    totalScienceClassesNumber: number;
    totalPhysicClassesNumber: number;
    totalInformatiqueClassesNumber: number;
    totalTechniqueClassesNumber: number;
  }) => ipcRenderer.invoke('school:create', data),
  updateSchool: (
    id: number,
    data: {
      totalNormalClassesNumber: number;
      totalSportClassesNumber: number;
      totalScienceClassesNumber: number;
      totalPhysicClassesNumber: number;
      totalInformatiqueClassesNumber: number;
      totalTechniqueClassesNumber: number;
    },
  ) => ipcRenderer.invoke('school:update', id, data),
  deleteSchool: (id: number) => ipcRenderer.invoke('school:delete', id),
  getSchool: () => ipcRenderer.invoke('school:get'),
  // Teacher
  getAllTeachers: (data: { page: number; pageSize: number; search: string }) =>
    ipcRenderer.invoke('teacher:getAll', data),
  // Create Teacher
  createTeacher: (data: {
    name: string;
    email: string;
    phone: string;
    status: string;
    maxHoursPerWeek: number;
  }) => ipcRenderer.invoke('teacher:create', data),

  // Update existing teacher
  updateTeacher: (data: {
    id: number;
    name: string;
    email: string;
    phone: string;
    status: string;
    maxHoursPerWeek: number;
  }) => ipcRenderer.invoke('teacher:update', data),

  // Delete teacher by ID
  deleteTeacher: (id: number) => ipcRenderer.invoke('teacher:delete', id),
  // level
  getAllLevels: (data: { page: number; pageSize: number; search: string }) =>
    ipcRenderer.invoke('level:getAll', data),
  // Create level
  createLevel: (data: {
    levelNumber: number;
    branch: string;
    minStudents: number;
    maxStudents: number;
    totalStudents: number;
  }) => ipcRenderer.invoke('level:create', data),

  // Update existing level
  updateLevel: (data: {
    id: number;
    levelNumber: number;
    branch: string;
    minStudents: number;
    maxStudents: number;
    totalStudents: number;
  }) => ipcRenderer.invoke('level:update', data),

  // Delete level by ID
  deleteLevel: (id: number) => ipcRenderer.invoke('level:delete', id),

  // Subjects
  getAllSubjects: (data: { page: number; pageSize: number; search: string }) =>
    ipcRenderer.invoke('subject:getAll', data),
  // Creat Subjects
  createSubject: (data: { name: string; code: string }) =>
    ipcRenderer.invoke('subject:create', data),

  // Update existing Subject
  updateSubject: (data: { id: number; name: string; code: string }) =>
    ipcRenderer.invoke('subject:update', data),

  // Delete subject by ID
  deleteSubject: (id: number) => ipcRenderer.invoke('subject:delete', id),

  // Teacher Subjects
  assignSubjectToTeacher: (data: any) =>
    ipcRenderer.invoke('teacherSubject:assign', data),
  unassignSubjectFromTeacher: (teacherId: number, subjectId: number) =>
    ipcRenderer.invoke('teacherSubject:unassign', teacherId, subjectId),
  getTeacherSubjects: (teacherId: number) =>
    ipcRenderer.invoke('teacherSubject:getByTeacher', teacherId),

  // Level Subjects (Curriculum)
  assignSubjectToLevel: (data: {
    levelId: number;
    subjects: number[];
    hoursPerWeek?: number;
  }) => ipcRenderer.invoke('levelSubject:assign', data),

  unassignSubjectFromLevel: (data: { levelId: number; subjectId: number }) =>
    ipcRenderer.invoke('levelSubject:unassign', data),

  getLevelSubjects: (levelId: number) =>
    ipcRenderer.invoke('levelSubject:getByLevel', levelId),

  getLevelSubjectsByNumber: (data: { levelNumber: number; branch?: string }) =>
    ipcRenderer.invoke('levelSubject:getByLevelNumber', data),

  // Class Subjects (will get from level)
  getClassSubjects: (classId: number) =>
    ipcRenderer.invoke('classSubject:getByClass', classId),

  // Availability
  addAvailability: (data: any) => ipcRenderer.invoke('availability:add', data),
  getAvailability: (teacherId: number) =>
    ipcRenderer.invoke('availability:getByTeacher', teacherId),
  deleteAvailability: (id: number) =>
    ipcRenderer.invoke('availability:delete', id),

  // TeacherClass
  assignClassToTeacher: (data: {
    teacherId: number;
    classId: number;
    subjectId: number;
    maxHoursPerWeek?: number;
  }) => ipcRenderer.invoke('teacherClass:assign', data),

  unassignClassFromTeacher: (data: {
    teacherId: number;
    classId: number;
    subjectId: number;
  }) => ipcRenderer.invoke('teacherClass:unassign', data),

  getTeacherClasses: (teacherId: number) =>
    ipcRenderer.invoke('teacherClass:getByTeacher', teacherId),

  getClassTeachers: (classId: number) =>
    ipcRenderer.invoke('teacherClass:getByClass', classId),

  getTeachersForSubjectInClass: (data: {
    subjectId: number;
    classId: number;
  }) => ipcRenderer.invoke('teacherClass:getBySubjectAndClass', data),

  getTeacherClassAssignment: (data: {
    teacherId: number;
    classId: number;
    subjectId: number;
  }) => ipcRenderer.invoke('teacherClass:getOne', data),

  countTeacherClasses: (teacherId: number) =>
    ipcRenderer.invoke('teacherClass:countByTeacher', teacherId),

  countClassTeachers: (classId: number) =>
    ipcRenderer.invoke('teacherClass:countByClass', classId),

  getAllTeacherClassAssignments: (data?: { page: number; limit: number }) =>
    ipcRenderer.invoke('teacherClass:getAll', data),

  updateTeacherClassMaxHours: (data: {
    teacherId: number;
    classId: number;
    subjectId: number;
    maxHoursPerWeek: number;
  }) => ipcRenderer.invoke('teacherClass:updateMaxHours', data),

  canAssignTeacherToClass: (data: {
    teacherId: number;
    classId: number;
    subjectId: number;
  }) => ipcRenderer.invoke('teacherClass:canAssign', data),
};
contextBridge.exposeInMainWorld("api", api);

declare global {
  interface Window {
    api: typeof api;
  }
}
