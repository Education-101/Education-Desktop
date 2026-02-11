export interface TeacherAvailability {
  id: number;
  teacherId: number;
  dayOfWeek: number; // 0=Monday, 5=Saturday
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  createdAt: string;
}
export interface CreateTeacherAvailability {
  teacherId: number;
  slots: {
    dayOfWeek: number; // 0 = Monday, 6 = Sunday
    startTime: string; // format: "HH:MM"
    endTime: string; // format: "HH:MM"
  }[];
}