import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import {
  access,
  bearerToken,
  createSession,
  deleteSession,
  deleteUserSessions,
  type AuthUser,
} from '../lib/auth';
import { conflict, HttpError } from '../lib/errors';
import { DUMMY_HASH, hashPassword, verifyPassword } from '../lib/password';
import type { Role } from '../../generated/prisma/client';

/** Why an account can't sign in to another app's space. */
const ACCOUNT_KIND: Record<Role, string> = {
  SUPER_ADMIN: 'This is an admin account: sign in with the desktop app',
  ADMIN: 'This is an admin account: sign in with the desktop app',
  TEACHER: 'This is a teacher account: sign in with the teacher app',
  STUDENT: 'This is a student account: choose the student space',
  PARENT: 'This is a parent account: choose the parent space',
};

export const Email = z.string().trim().toLowerCase().pipe(z.email('Invalid email'));
export const Password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(200, 'Password is too long');

/** Which app is signing in; each takes only its own kind of account. */
export const SPACES = {
  admin: ['SUPER_ADMIN', 'ADMIN'],
  teacher: ['TEACHER'],
  student: ['STUDENT'],
  parent: ['PARENT'],
} as const satisfies Record<string, readonly Role[]>;

const Credentials = z.object({
  // an email for admins; mobile accounts may also use a phone number or a username
  email: z.string().trim().toLowerCase().min(1, 'Enter your sign-in name').max(100),
  password: z.string().min(1).max(200),
  space: z.enum(['admin', 'teacher', 'student', 'parent']).default('admin'),
});

// ── Brake on password guessing: 5 failures per email per 15 minutes ──────────
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60_000;
const failures = new Map<string, { count: number; since: number }>();

const checkLocked = (email: string) => {
  const entry = failures.get(email);
  if (entry && Date.now() - entry.since > WINDOW_MS) failures.delete(email);
  else if (entry && entry.count >= MAX_FAILURES) {
    throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.');
  }
};
const recordFailure = (email: string) => {
  const entry = failures.get(email) ?? { count: 0, since: Date.now() };
  entry.count++;
  failures.set(email, entry);
};

/** What the app may know about the signed-in user. */
const describe = (user: AuthUser) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  schools: [...user.schools].map(([schoolId, access]) => ({ schoolId, access })),
  schoolId: user.schoolId,
  teacherId: user.teacherId,
  studentId: user.studentId,
  mustChangePassword: user.mustChangePassword,
});

const signIn = async (db: Db, userId: number) => {
  const user = await db.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date() },
    include: { schools: true },
  });
  // housekeeping: drop this user's expired sessions
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  const token = await createSession(db, userId);
  return {
    token,
    user: describe({
      ...user,
      schools: new Map(user.schools.map((s) => [s.schoolId, s.access])),
    }),
  };
};

export const authRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** Tells the app whether to show the first-run setup screen. */
    app.get('/auth/status', access({ public: true }), async () => ({
      success: true,
      data: { needsSetup: (await db.user.count()) === 0 },
    }));

    /** First run only: creates the super admin. */
    app.post('/auth/setup', access({ public: true }), async (request) => {
      const { name, email, password } = z
        .object({ name: z.string().trim().min(1, 'Name is required'), email: Email, password: Password })
        .parse(request.body);
      const passwordHash = await hashPassword(password);

      const user = await db.$transaction(async (tx) => {
        // serialize concurrent setups so only one can ever succeed
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(718201)`;
        if ((await tx.user.count()) > 0) throw conflict('Setup has already been completed');
        return tx.user.create({
          data: { name, email, passwordHash, role: 'SUPER_ADMIN' },
        });
      });
      return { success: true, data: await signIn(db, user.id) };
    });

    app.post('/auth/login', access({ public: true }), async (request) => {
      const { email, password, space } = Credentials.parse(request.body);
      checkLocked(email);

      const user = await db.user.findUnique({ where: { email } });
      const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !valid || !user.isActive) {
        recordFailure(email);
        throw new HttpError(401, space === 'admin' ? 'Wrong email or password' : 'Wrong sign-in name or password');
      }
      failures.delete(email);
      if (!(SPACES[space] as readonly Role[]).includes(user.role)) {
        throw new HttpError(403, ACCOUNT_KIND[user.role]);
      }
      return { success: true, data: await signIn(db, user.id) };
    });

    app.post('/auth/logout', access({ user: true }), async (request) => {
      await deleteSession(db, bearerToken(request) as string);
      return { success: true };
    });

    app.get('/auth/me', access({ user: true }), async (request) => ({
      success: true,
      data: describe(request.user as AuthUser),
    }));

    /** Change own password; signs out every other device. */
    app.put('/auth/password', access({ user: true }), async (request) => {
      const { currentPassword, newPassword } = z
        .object({ currentPassword: z.string().min(1), newPassword: Password })
        .parse(request.body);
      const me = request.user as AuthUser;
      const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
      if (!(await verifyPassword(currentPassword, user.passwordHash))) {
        throw new HttpError(400, 'Current password is wrong');
      }
      await db.user.update({
        where: { id: me.id },
        data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
      });
      await deleteUserSessions(db, me.id, bearerToken(request) as string);
      return { success: true };
    });
  };
