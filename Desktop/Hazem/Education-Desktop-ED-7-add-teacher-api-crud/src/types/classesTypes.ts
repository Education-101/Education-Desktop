// Class Types
export interface Class {
  id: number;
  name: string;
  levelId: number;
  studentCount: number;
  createdAt: string;
  updatedAt: string;
}
export interface ClassFormData {
  name: string;
  levelId: string;
  studentCount: string;
}