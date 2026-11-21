export interface SubjectOverview {
  id: number;
  name: string;
  teachers: number;
  classes: number;
  /** Total weekly hours this subject needs across all classes */
  hoursPerWeek: number;
}

export interface DashboardStats {
  teachers: number;
  activeTeachers: number;
  subjects: number;
  classes: number;
  levels: number;
  branches: number;
  subjectOverview: SubjectOverview[];
}
