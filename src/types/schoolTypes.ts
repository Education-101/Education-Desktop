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
export interface SchoolFormData {
  totalNormalClassesNumber: number;
  totalSportClassesNumber: number;
  totalScienceClassesNumber: number;
  totalPhysicClassesNumber: number;
  totalInformatiqueClassesNumber: number;
  totalTechniqueClassesNumber: number;
}