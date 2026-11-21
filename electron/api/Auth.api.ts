import { http } from './http';

export type Credentials = { email: string; password: string };

export const authApi = {
  /** { needsSetup } — true until the first super admin exists */
  getAuthStatus: () => http.get('/auth/status'),
  /** First run only: creates the super admin and signs in. */
  setupSuperAdmin: (data: Credentials & { name: string }) => http.post('/auth/setup', data),
  login: (data: Credentials) => http.post('/auth/login', data),
  logout: () => http.post('/auth/logout'),
  getMe: () => http.get('/auth/me'),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    http.put('/auth/password', data),
};
