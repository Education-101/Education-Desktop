import { http } from './http';

export type AvailabilityData = {
  teacherId: number;
  dayOfWeek: number; // 0 = Monday
  startTime: string;
  endTime: string;
};

export const availabilityApi = {
  addAvailability: ({ teacherId, ...data }: AvailabilityData) =>
    http.post(`/teachers/${teacherId}/availability`, data),
  getAvailability: (teacherId: number) =>
    http.get(`/teachers/${teacherId}/availability`),
  deleteAvailability: (id: number) => http.delete(`/availability/${id}`),
};
