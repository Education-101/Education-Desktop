// Level Types
export interface Level {
  id: number;
  levelNumber: number;
  branch?: string;
  minStudents?: number;
  maxStudents?: number;
  totalStudents?: number;
}

export interface LevelFormData {
  levelNumber: number;
  branch: string;
}
