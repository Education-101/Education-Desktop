export type Relation = 'FATHER' | 'MOTHER' | 'OTHER';
export const RELATIONS: Relation[] = ['FATHER', 'MOTHER', 'OTHER'];
/** shown with t() */
export const RELATION_LABEL: Record<Relation, string> = { FATHER: 'Father', MOTHER: 'Mother', OTHER: 'Other responsible' };

/** A mobile app account (nothing secret). */
export interface MobileAccount {
  id: number;
  login: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
}

export interface Guardian {
  id: number;
  relation: Relation;
  name: string;
  phone: string | null;
  email: string | null;
  account: MobileAccount | null;
}

export interface Student {
  id: number;
  schoolId: number;
  classId: number | null;
  class: { id: number; name: string } | null;
  name: string;
  phone: string | null;
  email: string | null;
  guardians: Guardian[];
  account: MobileAccount | null;
  absences: number;
  exclusions: number;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';
export type ReportStatus = 'OPEN' | 'IN_PROGRESS' | 'FIXED';

/** shown with t() */
export const STATUS_LABEL: Record<AttendanceStatus, string> = { PRESENT: 'Present', ABSENT: 'Absent', LATE: 'Late' };
export const STATUS_STYLE: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-emerald-50 text-emerald-700',
  ABSENT: 'bg-red-50 text-red-700',
  LATE: 'bg-amber-50 text-amber-800',
};

type Named = { id: number; name: string } | null;

/** One lesson's attendance mark, or one exclusion: the lesson is copied in. */
interface LessonRecord {
  id: number;
  studentId: number;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  student?: Named;
  class: Named;
  subject: Named;
  teacher: Named;
}

export interface AttendanceMark extends LessonRecord {
  status: AttendanceStatus;
  note: string | null;
}

export interface Exclusion extends LessonRecord {
  reason: string;
  note: string | null;
  seenAt: string | null;
  createdAt: string;
}

/** The student's page: the exclusion count becomes the list. */
export type StudentDetail = Omit<Student, 'exclusions'> & {
  totals: { present: number; absent: number; late: number; exclusions: number };
  attendance: AttendanceMark[];
  exclusions: Exclusion[];
};

export interface EquipmentReport {
  id: number;
  classroom: { id: number; name: string; code: string | null };
  teacher: Named;
  equipment: string;
  description: string;
  status: ReportStatus;
  reply: string | null;
  hasPhoto?: boolean;
  photo?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What creating an account (or a new password) returns: the password is shown once. */
export interface AccountResult {
  account: MobileAccount;
  password: string | null;
  /** a parent's sign-in name that already existed: this child was added to it */
  linked: boolean;
  /** the email with the sign-in details: where it went, or why not (null = no email on file) */
  email: { sent: true; to: string; via: 'smtp' | 'api' | 'outbox'; file?: string } | { sent: false; to: string; error: string } | null;
}
