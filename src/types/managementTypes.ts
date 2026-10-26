export interface SchoolClass {
  id: number;
  name: string;
  levelId: number;
  studentCount: number;
  level: { id: number; levelNumber: number; branch: string | null; maxStudents: number | null };
  _count: { teachers: number };
}

export type LabType = 'PHYSIC' | 'SCIENCE' | 'INFORMATIQUE' | 'SPORT' | 'TECHNIQUE';

export const LAB_LABELS: Record<LabType, string> = {
  SCIENCE: 'Science lab',
  PHYSIC: 'Physics lab',
  INFORMATIQUE: 'Computer lab',
  TECHNIQUE: 'Technical workshop',
  SPORT: 'Sports hall',
};

export interface ClassroomRecord {
  id: number;
  name: string;
  building: string | null;
  floor: number | null;
  capacity: number;
  hasProjector: boolean;
  labs: LabType[];
}

export interface TimeSlotRecord {
  id: number;
  dayOfWeek: number; // 0 = Monday
  startTime: string;
  endTime: string;
  durationMinutes: number;
  slotNumber: number;
}

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const levelLabel = (l: { levelNumber: number; branch: string | null }) =>
  `Level ${l.levelNumber}${l.branch ? ` – ${l.branch}` : ''}`;
