import { http } from './http';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';
export type ReportStatus = 'OPEN' | 'IN_PROGRESS' | 'FIXED';

export type ClassLifeQuery = {
  page?: number;
  pageSize?: number;
  classId?: number;
  teacherId?: number;
  studentId?: number;
  /** YYYY-MM-DD */
  from?: string;
  to?: string;
};

type Query = Record<string, string | number>;

/** What admins see of class life: absences, students sent out, broken equipment. */
export const classLifeApi = {
  /** absences and late arrivals (or one status) */
  getAttendance: (schoolId: number, query: ClassLifeQuery & { status?: AttendanceStatus } = {}) =>
    http.get(`/schools/${schoolId}/attendance`, query as Query),
  /** an admin's correction, e.g. an excused absence */
  updateAttendance: (id: number, data: { status: AttendanceStatus; note?: string | null }) => http.put(`/attendance/${id}`, data),
  /** a class's register: every student, every school week of the year */
  getAttendanceRegister: (schoolId: number, classId: number) => http.get(`/schools/${schoolId}/attendance/register`, { classId }),
  getExclusions: (schoolId: number, query: ClassLifeQuery = {}) => http.get(`/schools/${schoolId}/exclusions`, query as Query),
  markExclusionsSeen: (schoolId: number) => http.post(`/schools/${schoolId}/exclusions/seen`),
  getEquipmentReports: (schoolId: number, query: { classroomId?: number; status?: ReportStatus } = {}) =>
    http.get(`/schools/${schoolId}/equipment-reports`, query as Query),
  /** with the photo */
  getEquipmentReport: (id: number) => http.get(`/equipment-reports/${id}`),
  updateEquipmentReport: (id: number, data: { status: ReportStatus; reply?: string | null }) => http.put(`/equipment-reports/${id}`, data),
  /** counts for the menu badges */
  getInbox: (schoolId: number) => http.get(`/schools/${schoolId}/inbox`),
};
