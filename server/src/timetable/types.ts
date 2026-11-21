/** EVERY = each week; A / B = alternate weeks (an A and a B lesson share a period). */
export type WeekType = 'EVERY' | 'A' | 'B';

/** What the generator needs — plain data, no database. */
export interface TimetableInput {
  slots: { id: number; dayOfWeek: number; startTime: string; endTime: string; slotNumber: number }[];
  classes: { id: number; name: string; studentCount: number }[];
  /** Empty = the school doesn't record rooms; lessons are placed without one.
   *  Labs and halls (isLab) are only used when no ordinary room is free.
   *  equipment: item names ("PCs", "Projector / smart board"…) */
  rooms: { id: number; name: string; capacity: number; isLab?: boolean; equipment?: string[] }[];
  teachers: {
    id: number;
    name: string;
    maxHoursPerWeek: number;
    /** Empty = available whenever the school is open */
    availability: { dayOfWeek: number; startTime: string; endTime: string }[];
  }[];
  /** One row per class × subject × teacher; `periods` = lessons per week */
  lessons: {
    classId: number;
    subjectId: number;
    subjectName: string;
    teacherId: number | null; // null = nobody assigned yet
    /** Must use a room with this equipment (e.g. "PCs"); ignored if no room has it */
    requiredEquipment?: string | null;
    /** lessons per week; for an A / B subject, lessons in its week */
    periods: number;
    week?: WeekType;
  }[];
}

export interface Placement {
  classId: number;
  subjectId: number;
  teacherId: number;
  slotId: number;
  roomId: number | null;
  week: WeekType;
}

export interface Unplaced {
  classId: number;
  className: string;
  subjectId: number;
  subjectName: string;
  teacherId: number | null;
  teacherName: string | null;
  missing: number; // lessons per week that could not be placed
  reason: string;
}

export interface TimetableResult {
  placements: Placement[];
  unplaced: Unplaced[];
  stats: {
    lessonsRequested: number;
    lessonsPlaced: number;
    /** Lower = better spread (same subject twice a day, late periods…) */
    penalty: number;
  };
}
