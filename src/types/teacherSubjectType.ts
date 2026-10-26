import type { Subject } from './subjectTypes';

export interface TeacherSubject {
  id: number;
  teacherId: number;
  subjectId: number;
  createdAt: string;
  subject: Subject; // included by the teacher queries
}
