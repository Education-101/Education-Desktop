export interface TimeSlot {
  id: number;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  dayOfWeek: number; // 0=Monday, 5=Saturday
  durationMinutes: number;
  slotNumber: number;
  createdAt: string;
}
