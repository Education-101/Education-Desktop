import { http } from './http';

export type LevelSubjectAssignData = {
  levelId: number;
  /** new subjects get hoursPerWeek; ignored when items are sent */
  subjects?: number[];
  hoursPerWeek?: number;
  /** each subject's own hours, and week: EVERY, or A / B to alternate in one period */
  items?: {
    subjectId: number;
    hoursPerWeek: number;
    week: 'EVERY' | 'A' | 'B';
    /** a main (basic) subject of the level */
    isMain?: boolean;
    /** this subject's exam length; null = the level's main / secondary length */
    examMinutes?: number | null;
  }[];
  /** the level's exam lengths, in minutes */
  mainExamMinutes?: number;
  secondaryExamMinutes?: number;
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
