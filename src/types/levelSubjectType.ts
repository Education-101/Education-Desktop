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
  /** a main (basic) subject of the level, e.g. Maths and Physics in bac Math */
  isMain: boolean;
  /** this subject's exam length in minutes; null = the level's main / secondary length */
  examMinutes: number | null;
}

/** A level's exam lengths in minutes. */
export interface ExamLengths {
  mainExamMinutes: number;
  secondaryExamMinutes: number;
}

export interface LevelSubject {
  id: number;
  levelId: number;
  subjectId: number;
  hoursPerWeek: number;
  week?: WeekType;
  isMain?: boolean;
  examMinutes?: number | null;
  createdAt: string;
  updatedAt: string;
  subject: Subject; // included by the level queries
}