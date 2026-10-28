/** Everything the analysis needs to know about one school — plain data, no database. */
export interface SchoolSnapshot {
  teachers: {
    id: number;
    name: string;
    active: boolean;
    maxHoursPerWeek: number;
    subjectIds: number[];
    /** Hours per week covered by availability slots; null = none recorded (no limit) */
    availableHours: number | null;
  }[];
  /** requiredEquipment: lessons need a room with this equipment (e.g. "PCs") */
  subjects: { id: number; name: string; requiredEquipment?: string | null }[];
  levels: {
    id: number;
    label: string; // "Level 7 – Science"
    minStudents: number | null;
    maxStudents: number | null;
    totalStudents: number | null;
    /** week: EVERY, or A / B for subjects taught every other week */
    curriculum: { subjectId: number; hoursPerWeek: number; week?: 'EVERY' | 'A' | 'B' }[];
  }[];
  classes: { id: number; name: string; levelId: number; studentCount: number }[];
  assignments: {
    teacherId: number;
    classId: number;
    subjectId: number;
    maxHoursPerWeek: number | null;
  }[];
  classrooms: {
    id: number;
    name: string;
    capacity: number;
    equipment?: { name: string; quantity: number }[];
  }[];
  /** Total teaching hours in the weekly timetable; null = no time slots defined */
  weeklySlotHours: number | null;
}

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
