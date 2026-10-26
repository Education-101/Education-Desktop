import { http } from './http';

export const analysisApi = {
  /** Problems in the school and suggested fixes */
  getSchoolAnalysis: (schoolId: number) => http.get(`/schools/${schoolId}/analysis`),
};
