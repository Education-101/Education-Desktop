import { CurriculumItem, ExamLengths, LevelSubject } from './levelSubjectType';
// Level Types
export interface Level {
  id: number;
  levelNumber: number;
  branch?: string | null; // section, e.g. "Sciences expérimentales"; null = none
  minStudents?: number;
  maxStudents?: number;
  totalStudents?: number;
  mainExamMinutes?: number;
  secondaryExamMinutes?: number;
  createdAt: string;
  updatedAt: string;
  levelSubjects?: LevelSubject[];
  _count?: { classes: number };
}

export interface LevelFormData {
  levelNumber: number;
  branch: string; // '' = no section
  minStudents: number | null;
  maxStudents: number | null;
  totalStudents: number | null;
}
export interface LevelSummary {
  totalStudents: number;
  subjectsAssigned: number;
  /** students / (classes × max per class), all levels */
  classFillPercent: number;
}
export interface GetLevelResult {
  success: boolean;
  data: Level[];
  error?: string;
  /** Totals over all matching levels, not just this page */
  summary?: LevelSummary;
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
  };
}
export interface AssignSubjectsPayload {
  levelId: number;
  /** each subject with its own hours and week */
  items: CurriculumItem[];
  mainExamMinutes?: ExamLengths['mainExamMinutes'];
  secondaryExamMinutes?: ExamLengths['secondaryExamMinutes'];
}