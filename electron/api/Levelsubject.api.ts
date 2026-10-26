import { http } from './http';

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
  /** Replaces the level's subject list with exactly `subjects`. */
  assignSubjectToLevel: ({ levelId, ...data }: LevelSubjectAssignData) =>
    http.put(`/levels/${levelId}/subjects`, data),
  unassignSubjectFromLevel: ({ levelId, subjectId }: LevelSubjectUnassignData) =>
    http.delete(`/levels/${levelId}/subjects/${subjectId}`),
  getLevelSubjects: (levelId: number) => http.get(`/levels/${levelId}/subjects`),
  getLevelSubjectsByNumber: ({
    schoolId,
    ...query
  }: {
    schoolId: number;
    levelNumber: number;
    branch?: string;
  }) => http.get(`/schools/${schoolId}/levels/by-number`, query),
  getClassSubjects: (classId: number) => http.get(`/classes/${classId}/subjects`),
};
