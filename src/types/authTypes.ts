export type Role = 'SUPER_ADMIN' | 'ADMIN';
export type SchoolAccessLevel = 'VIEW' | 'MANAGE';

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  schools: { schoolId: number; access: SchoolAccessLevel }[];
}

/** A user as the super admin sees them in the Users page. */
export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  schools: { access: SchoolAccessLevel; school: { id: number; name: string } }[];
}
