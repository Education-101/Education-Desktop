// Subject Types

export interface Subject {
  id?: number;
  name: string;
  code?: string;
  hoursPerWeek?: number;
  teachers?: number;
  classes?: number;
  hours?: number;
}

export interface SubjectFormData {
  name: string;
  code: string;
  hoursPerWeek: number;
}
