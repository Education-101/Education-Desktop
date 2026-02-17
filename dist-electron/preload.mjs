"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args) {
    const [channel, listener] = args;
    return electron.ipcRenderer.on(
      channel,
      (event, ...args2) => listener(event, ...args2)
    );
  },
  off(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.off(channel, ...omit);
  },
  send(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.send(channel, ...omit);
  },
  invoke(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.invoke(channel, ...omit);
  }
  // You can expose other APTs you need here.
  // ...
});
const api = {
  //School
  createSchool: (data) => electron.ipcRenderer.invoke("school:create", data),
  updateSchool: (id, data) => electron.ipcRenderer.invoke("school:update", id, data),
  deleteSchool: (id) => electron.ipcRenderer.invoke("school:delete", id),
  getSchool: () => electron.ipcRenderer.invoke("school:get"),
  // Teacher
  getAllTeachers: (data) => electron.ipcRenderer.invoke("teacher:getAll", data),
  // Create Teacher
  createTeacher: (data) => electron.ipcRenderer.invoke("teacher:create", data),
  // Update existing teacher
  updateTeacher: (data) => electron.ipcRenderer.invoke("teacher:update", data),
  // Delete teacher by ID
  deleteTeacher: (id) => electron.ipcRenderer.invoke("teacher:delete", id),
  // level
  getAllLevels: (data) => electron.ipcRenderer.invoke("level:getAll", data),
  // Create level
  createLevel: (data) => electron.ipcRenderer.invoke("level:create", data),
  // Update existing level
  updateLevel: (data) => electron.ipcRenderer.invoke("level:update", data),
  // Delete level by ID
  deleteLevel: (id) => electron.ipcRenderer.invoke("level:delete", id),
  // Subjects
  getAllSubjects: (data) => electron.ipcRenderer.invoke("subject:getAll", data),
  // Creat Subjects
  createSubject: (data) => electron.ipcRenderer.invoke("subject:create", data),
  // Update existing Subject
  updateSubject: (data) => electron.ipcRenderer.invoke("subject:update", data),
  // Delete subject by ID
  deleteSubject: (id) => electron.ipcRenderer.invoke("subject:delete", id),
  // Teacher Subjects
  assignSubjectToTeacher: (data) => electron.ipcRenderer.invoke("teacherSubject:assign", data),
  unassignSubjectFromTeacher: (teacherId, subjectId) => electron.ipcRenderer.invoke("teacherSubject:unassign", teacherId, subjectId),
  getTeacherSubjects: (teacherId) => electron.ipcRenderer.invoke("teacherSubject:getByTeacher", teacherId),
  // Level Subjects (Curriculum)
  assignSubjectToLevel: (data) => electron.ipcRenderer.invoke("levelSubject:assign", data),
  unassignSubjectFromLevel: (data) => electron.ipcRenderer.invoke("levelSubject:unassign", data),
  getLevelSubjects: (levelId) => electron.ipcRenderer.invoke("levelSubject:getByLevel", levelId),
  getLevelSubjectsByNumber: (data) => electron.ipcRenderer.invoke("levelSubject:getByLevelNumber", data),
  // Class Subjects (will get from level)
  getClassSubjects: (classId) => electron.ipcRenderer.invoke("classSubject:getByClass", classId),
  // Availability
  addAvailability: (data) => electron.ipcRenderer.invoke("availability:add", data),
  getAvailability: (teacherId) => electron.ipcRenderer.invoke("availability:getByTeacher", teacherId),
  deleteAvailability: (id) => electron.ipcRenderer.invoke("availability:delete", id),
  // TeacherClass
  assignClassToTeacher: (data) => electron.ipcRenderer.invoke("teacherClass:assign", data),
  unassignClassFromTeacher: (data) => electron.ipcRenderer.invoke("teacherClass:unassign", data),
  getTeacherClasses: (teacherId) => electron.ipcRenderer.invoke("teacherClass:getByTeacher", teacherId),
  getClassTeachers: (classId) => electron.ipcRenderer.invoke("teacherClass:getByClass", classId),
  getTeachersForSubjectInClass: (data) => electron.ipcRenderer.invoke("teacherClass:getBySubjectAndClass", data),
  getTeacherClassAssignment: (data) => electron.ipcRenderer.invoke("teacherClass:getOne", data),
  countTeacherClasses: (teacherId) => electron.ipcRenderer.invoke("teacherClass:countByTeacher", teacherId),
  countClassTeachers: (classId) => electron.ipcRenderer.invoke("teacherClass:countByClass", classId),
  getAllTeacherClassAssignments: (data) => electron.ipcRenderer.invoke("teacherClass:getAll", data),
  updateTeacherClassMaxHours: (data) => electron.ipcRenderer.invoke("teacherClass:updateMaxHours", data),
  canAssignTeacherToClass: (data) => electron.ipcRenderer.invoke("teacherClass:canAssign", data)
};
electron.contextBridge.exposeInMainWorld("api", api);
