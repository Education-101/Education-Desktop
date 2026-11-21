import { http } from './http';

export const dashboardApi = {
  getDashboardStats: (schoolId: number) => http.get(`/schools/${schoolId}/dashboard`),
};
