// Teacher Types
export interface TeacherSubject {
  id: number;
  teacherId: number;
  subjectId: number;
  createdAt: string;
}

export interface TeacherAvailability {
  id: number;
  teacherId: number;
  dayOfWeek: number; // 0=Monday, 5=Saturday
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  createdAt: string;
}

export interface Teacher {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  status?: string;
  maxHoursPerWeek: number;
  createdAt: string;
  updatedAt: string;
  subjects?: TeacherSubject[];
  availability?: TeacherAvailability[];
}

// Subject Types
export interface Subject {
  id: number;
  name: string;
  code?: string;
  createdAt: string;
  updatedAt: string;
}

// Level Types
export interface LevelSubject {
  id: number;
  levelId: number;
  subjectId: number;
  hoursPerWeek: number;
  createdAt: string;
  updatedAt: string;
}

export interface Level {
  id: number;
  levelNumber: number;
  branch?: string; // informatique, science, economic, sport, physic, technique
  minStudents?: number;
  maxStudents?: number;
  totalStudents?: number;
  createdAt: string;
  updatedAt: string;
  levelSubjects?: LevelSubject[];
}

// Class Types
export interface Class {
  id: number;
  name: string;
  levelId: number;
  studentCount: number;
  createdAt: string;
  updatedAt: string;
}

// Classroom Types
export enum LabType {
  PHYSIC = "PHYSIC",
  SCIENCE = "SCIENCE",
  INFORMATIQUE = "INFORMATIQUE",
  SPORT = "SPORT",
  TECHNIQUE = "TECHNIQUE",
}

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

export interface Classroom {
  id: number;
  name: string;
  building?: string;
  floor?: number;
  capacity: number;
  hasProjector: boolean;
  labs: LabType[];
  createdAt: string;
  updatedAt: string;
  availability?: ClassroomAvailability[];
}

// TimeSlot Types
export interface TimeSlot {
  id: number;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  dayOfWeek: number; // 0=Monday, 5=Saturday
  durationMinutes: number;
  slotNumber: number;
  createdAt: string;
}

// TeacherClass Assignment Types
export interface TeacherClass {
  id: number;
  teacherId: number;
  classId: number;
  subjectId: number;
  maxHoursPerWeek?: number;
  createdAt: string;
  updatedAt: string;
}

// Timetable Types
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

// School Types
export interface School {
  id: number;
  totalNormalClassesNumber: number;
  totalSportClassesNumber: number;
  totalScienceClassesNumber: number;
  totalPhysicClassesNumber: number;
  totalInformatiqueClassesNumber: number;
  totalTechniqueClassesNumber: number;
  createdAt: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
