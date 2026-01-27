// Class Types
export interface Class {
  id: number;
  name: string;
  levelId: number;
  studentCount?: number;
}

export interface ClassFormData {
  name: string;
  levelId: string;
  studentCount: string;
}