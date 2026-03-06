export interface TeacherAvailability {
  id: number;
  teacherId: number;
  dayOfWeek: number; // 0=Monday, 5=Saturday
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  createdAt: string;
}
