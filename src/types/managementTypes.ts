import { t } from '../i18n';
export interface SchoolClass {
  id: number;
  name: string;
  levelId: number;
  studentCount: number;
  level: { id: number; levelNumber: number; branch: string | null; maxStudents: number | null };
  _count: { teachers: number; students?: number };
}

export type LabType = 'PHYSIC' | 'SCIENCE' | 'INFORMATIQUE' | 'SPORT' | 'TECHNIQUE';

/** Room kinds used by the counts ("30 rooms, 3 computer labs…"). NORMAL = ordinary room. */
export type RoomKind = 'NORMAL' | LabType;

export const ROOM_KIND_LABELS: Record<RoomKind, string> = {
  NORMAL: 'Ordinary rooms',
  SCIENCE: 'Science labs (SVT)',
  PHYSIC: 'Physics labs',
  INFORMATIQUE: 'Computer labs',
  TECHNIQUE: 'Technology workshops',
  SPORT: 'Sports halls / grounds',
};

export const kindOf = (room: { labs: LabType[] }): RoomKind => room.labs[0] ?? 'NORMAL';

export interface EquipmentItem {
  name: string;
  quantity: number;
}

/** Items offered as checkboxes; anything else is typed by hand. */
export const STANDARD_EQUIPMENT = [
  'PCs',
  'Projector / smart board',
  'Lab benches (physique)',
  'Lab benches (SVT)',
  'Sports ground / gym',
  'Technology workshop',
];

export interface ClassroomRecord {
  id: number;
  name: string;
  /** short tag, e.g. S12 */
  code: string | null;
  building: string | null;
  floor: number | null;
  capacity: number;
  labs: LabType[];
  equipment: EquipmentItem[];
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

/** A weekday's name in the current language (0 = Monday). */
export const dayName = (day: number) => t(DAYS[day]);

export const levelLabel = (l: { levelNumber: number; branch: string | null }) =>
  `${t('Level {n}', { n: l.levelNumber })}${l.branch ? ` – ${l.branch}` : ''}`;

/** What "Build classes" will do for a level (from GET /levels/:id/classes/plan). */
export interface ClassPlan {
  needed: number;
  classes: { id: number | null; name: string; studentCount: number }[];
  create: string[];
  surplus: string[];
  warnings: string[];
}
