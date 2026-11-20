import { createHash, randomBytes } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Db } from '../db';
import type { Role, SchoolAccess } from '../../generated/prisma/client';
import { HttpError, notFound } from './errors';

// ── Access rules ─────────────────────────────────────────────────────────────
// Every route declares one in `config.access`; a route without one makes the
// server refuse to start (fail closed).

/** Finds the school a request touches; null = the record doesn't exist. */
export type SchoolResolver = (request: FastifyRequest) => Promise<number | null>;

export type Access =
  | { public: true } // no login needed
  | { user: true } // any signed-in user; the route filters by user itself
  | { superAdmin: true }
  | { roles: Role[] } // mobile app accounts; the route checks whose data it is
  | { school: SchoolResolver }; // VIEW for reads, MANAGE for changes

/** Route options carrying an access rule: `app.get(url, access({...}), handler)` */
export const access = (rule: Access) => ({ config: { access: rule } });

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  /** schoolId → access level (empty for super admins: they see everything) */
  schools: Map<number, SchoolAccess>;
  /** mobile accounts: their school and who they are */
  schoolId: number | null;
  teacherId: number | null;
  studentId: number | null;
  mustChangePassword: boolean;
};

declare module 'fastify' {
  interface FastifyContextConfig {
    access?: Access;
  }
  interface FastifyRequest {
    user: AuthUser | null;
  }
}

const unauthorized = () => new HttpError(401, 'Please sign in');
const forbidden = (message: string) => new HttpError(403, message);

export const isSuperAdmin = (user: AuthUser | null) => user?.role === 'SUPER_ADMIN';

/** Throws unless the user may read (or, with `write`, change) the school. */
export const assertSchoolAccess = (user: AuthUser, schoolId: number, write: boolean) => {
  if (isSuperAdmin(user)) return;
  const access = user.schools.get(schoolId);
  if (!access) throw forbidden('You do not have access to this school');
  if (write && access !== 'MANAGE') throw forbidden('You have read-only access to this school');
};

// ── Sessions ─────────────────────────────────────────────────────────────────

const SESSION_TTL_HOURS = Number(process.env.SESSION_TTL_HOURS ?? 24 * 7);

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Creates a session and returns the raw token (only its hash is stored). */
export const createSession = async (db: Db, userId: number) => {
  const token = randomBytes(32).toString('base64url');
  await db.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_HOURS * 3600_000),
    },
  });
  return token;
};

export const bearerToken = (request: FastifyRequest) => {
  const header = request.headers.authorization ?? '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
};

export const deleteSession = (db: Db, token: string) =>
  db.session.deleteMany({ where: { tokenHash: hashToken(token) } });

/** Signs a user out everywhere except (optionally) the given session. */
export const deleteUserSessions = (db: Db, userId: number, keepToken?: string) =>
  db.session.deleteMany({
    where: {
      userId,
      ...(keepToken ? { NOT: { tokenHash: hashToken(keepToken) } } : {}),
    },
  });

const loadUser = async (db: Db, token: string): Promise<AuthUser | null> => {
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { schools: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.isActive) return null;
  const { user } = session;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    schools: new Map(user.schools.map((s) => [s.schoolId, s.access])),
    schoolId: user.schoolId,
    teacherId: user.teacherId,
    studentId: user.studentId,
    mustChangePassword: user.mustChangePassword,
  };
};

// ── Hooks ────────────────────────────────────────────────────────────────────

const READ_METHODS = new Set(['GET', 'HEAD']);

export const installAuth = (app: FastifyInstance, db: Db) => {
  app.decorateRequest('user', null);

  app.addHook('onRoute', (route) => {
    if (!route.config?.access) {
      throw new Error(`Route ${route.method} ${route.url} has no access rule`);
    }
  });

  // Who is calling? (runs before body parsing)
  app.addHook('onRequest', async (request) => {
    const access = request.routeOptions.config?.access;
    if (!access || 'public' in access) return; // unknown route → 404 handler
    const token = bearerToken(request);
    request.user = token ? await loadUser(db, token) : null;
    if (!request.user) throw unauthorized();
  });

  // May they do this? (runs after body parsing, so resolvers can read the body)
  app.addHook('preHandler', async (request) => {
    const access = request.routeOptions.config?.access;
    if (!access || 'public' in access || 'user' in access) return;
    const user = request.user as AuthUser;
    if ('superAdmin' in access) {
      if (!isSuperAdmin(user)) throw forbidden('Only the super admin can do this');
      return;
    }
    if ('roles' in access) {
      if (!access.roles.includes(user.role)) throw forbidden('This account cannot do this');
      return;
    }
    const schoolId = await access.school(request);
    if (schoolId === null) throw notFound('Record');
    assertSchoolAccess(user, schoolId, !READ_METHODS.has(request.method));
  });
};
