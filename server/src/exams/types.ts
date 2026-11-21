/** What the exam planner needs — plain data, no database. */
export interface ExamInput {
  /** exam days in order, YYYY-MM-DD (already limited to the session's weekdays) */
  dates: string[];
  /** daily sittings, e.g. 08:00–10:00 */
  sittings: { startTime: string; endTime: string }[];
  levels: {
    id: number;
    label: string;
    classes: { id: number; name: string; studentCount: number }[];
    /** minutes = exam length; isMain = a main (basic) subject of the level */
    subjects: { subjectId: number; name: string; isMain: boolean; minutes: number }[];
  }[];
  /** Empty = the school records no rooms; papers get no room. */
  rooms: { id: number; name: string; capacity: number; isLab?: boolean }[];
  /** Teachers who can supervise; empty availability = always available. */
  teachers: { id: number; name: string; availability: { dayOfWeek: number; startTime: string; endTime: string }[] }[];
  supervisorsPerRoom: number;
}

/** One subject's exam for a whole level: every class at the same time, each in its room. */
export interface PlannedExam {
  levelId: number;
  subjectId: number;
  date: string;
  startTime: string;
  endTime: string;
  papers: { classId: number; roomId: number | null; supervisorIds: number[] }[];
}

export interface UnplacedExam {
  levelId: number;
  levelLabel: string;
  subjectId: number;
  subjectName: string;
  reason: string;
}

export interface ExamPlan {
  exams: PlannedExam[];
  unplaced: UnplacedExam[];
  stats: { examsRequested: number; examsPlaced: number; papers: number; supervisions: number };
}
