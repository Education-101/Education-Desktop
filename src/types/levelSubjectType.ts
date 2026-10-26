import type { Subject } from './subjectTypes';

export interface LevelSubject {
  id: number;
  levelId: number;
  subjectId: number;
  hoursPerWeek: number;
  createdAt: string;
  updatedAt: string;
  subject: Subject; // included by the level queries
}