import { ClassroomAvailability } from "./classroomAvailabilityTypes";

export enum LabType {
  PHYSIC = 'PHYSIC',
  SCIENCE = 'SCIENCE',
  INFORMATIQUE = 'INFORMATIQUE',
  SPORT = 'SPORT',
  TECHNIQUE = 'TECHNIQUE',
}

export interface Classroom {
  id: number;
  name: string;
  building?: string;
  floor?: number;
  capacity: number;
  labs: LabType[];
  createdAt: string;
  updatedAt: string;
  availability?: ClassroomAvailability[];
}
