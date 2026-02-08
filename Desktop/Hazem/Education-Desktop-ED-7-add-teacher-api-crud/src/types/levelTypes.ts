import { LevelSubject } from './levelSubjectType';
export enum branchType {
  ECONOMIC = 'ECONOMIC',
  SCIENCE = 'SCIENCE',
  INFORMATIQUE = 'INFORMATIQUE',
  SPORT = 'SPORT',
  TECHNIQUE = 'TECHNIQUE',
  LETTER = 'LETTER',
  MATH = 'MATH',
  DEFAULT = 'Thanawi',
}
// Level Types
export interface Level {
  id: number;
  levelNumber: number;
  branch?: branchType; // informatique, science, economic, sport, physic, technique
  minStudents?: number;
  maxStudents?: number;
  totalStudents?: number;
  createdAt: string;
  updatedAt: string;
  levelSubjects?: LevelSubject[];
}

export interface LevelFormData {
  levelNumber: number;
  branch: branchType;
  minStudents: number;
  maxStudents: number;
  totalStudents: number;
}
export interface GetLevelResult {
  success: boolean;
  data: Level[];
  error?: string;
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
  };
}
export interface AssignSubjectsPayload {
  levelId: number;
      subjects: number[];
      hoursPerWeek?: number;
}