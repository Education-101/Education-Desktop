import type { Subject } from './subjectTypes';

/** EVERY = each week; A / B = every other week, sharing one period (Islamic A, Art B). */
export type WeekType = 'EVERY' | 'A' | 'B';

export const WEEK_LABELS: Record<WeekType, string> = {
  EVERY: 'Every week',
  A: 'Week A',
  B: 'Week B',
};

/** One subject of a level's curriculum, as saved. */
export interface CurriculumItem {
  subjectId: number;
  hoursPerWeek: number;
  week: WeekType;
}

export interface LevelSubject {
  id: number;
  levelId: number;
  subjectId: number;
  hoursPerWeek: number;
  week?: WeekType;
  createdAt: string;
  updatedAt: string;
  subject: Subject; // included by the level queries
}