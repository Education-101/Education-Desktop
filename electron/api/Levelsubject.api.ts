import { ipcRenderer } from 'electron';

export type LevelSubjectAssignData = {
  levelId: number;
  subjects: number[];
  hoursPerWeek?: number;
};

export type LevelSubjectUnassignData = {
  levelId: number;
  subjectId: number;
};

export const levelSubjectApi = {
  assignSubjectToLevel: (data: LevelSubjectAssignData) =>
    ipcRenderer.invoke('levelSubject:assign', data),
  unassignSubjectFromLevel: (data: LevelSubjectUnassignData) =>
    ipcRenderer.invoke('levelSubject:unassign', data),
  getLevelSubjects: (levelId: number) =>
    ipcRenderer.invoke('levelSubject:getByLevel', levelId),
  getLevelSubjectsByNumber: (data: {
    schoolId: number;
    levelNumber: number;
    branch?: string;
  }) =>
    ipcRenderer.invoke('levelSubject:getByLevelNumber', data),
  getClassSubjects: (classId: number) =>
    ipcRenderer.invoke('classSubject:getByClass', classId),
};
