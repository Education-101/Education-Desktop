import { http } from './http';

export type SchoolAccessLevel = 'VIEW' | 'MANAGE';
export type SchoolAccessEntry = { schoolId: number; access: SchoolAccessLevel };

export type UserCreateData = {
  name: string;
  email: string;
  password: string;
  role: 'SUPER_ADMIN' | 'ADMIN';
  schools: SchoolAccessEntry[];
};

export type UserUpdateData = Partial<Omit<UserCreateData, 'schools'>> & {
  isActive?: boolean;
};

/** Super admin only. */
export const usersApi = {
  getUsers: () => http.get('/users'),
  createUser: (data: UserCreateData) => http.post('/users', data),
  updateUser: (id: number, data: UserUpdateData) => http.put(`/users/${id}`, data),
  setUserSchools: (id: number, schools: SchoolAccessEntry[]) =>
    http.put(`/users/${id}/schools`, { schools }),
  deleteUser: (id: number) => http.delete(`/users/${id}`),
};
