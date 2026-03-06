export interface TeacherClass {
  id: number;
  teacherId: number;
  classId: number;
  subjectId: number;
  maxHoursPerWeek?: number;
  createdAt: string;
  updatedAt: string;
}
