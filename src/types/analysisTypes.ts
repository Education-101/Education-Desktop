// Mirrors server/src/analysis/types.ts (the response of GET /schools/:id/analysis)

export type Severity = 'error' | 'warning' | 'info';
export type Category = 'setup' | 'staffing' | 'classes' | 'assignments' | 'rooms' | 'schedule';

export interface Issue {
  /** Stable across runs, e.g. "subject-short-12" */
  id: string;
  severity: Severity;
  category: Category;
  title: string;
  detail: string;
  /** Concrete things the user can do, most useful first */
  solutions: string[];
}

export interface SubjectCoverage {
  subjectId: number;
  name: string;
  hoursNeeded: number;
  hoursCovered: number;
  qualifiedTeachers: number;
}

export interface Analysis {
  issues: Issue[];
  summary: {
    errors: number;
    warnings: number;
    infos: number;
    hoursNeeded: number;
    hoursCovered: number;
    /** Weekly hours qualified-but-unused across active teachers */
    spareTeacherHours: number;
    subjects: SubjectCoverage[];
  };
}
