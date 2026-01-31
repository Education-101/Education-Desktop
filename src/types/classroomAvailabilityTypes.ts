export interface ClassroomAvailability {
  id: number;
  classroomId: number;
  dayOfWeek: number; // 0=Monday, 5=Saturday
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  isAvailable: boolean;
  reason?: string;
  createdAt: string;
}
