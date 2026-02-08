export interface Timetable {
  id: number;
  classId: number;
  subjectId: number;
  teacherId: number;
  classroomId: number;
  dayOfWeek: number; // 0=Monday, 5=Saturday
  timeSlotId: number;
  roomNumber?: string;
  generatedAt: string;
  updatedAt: string;
}
