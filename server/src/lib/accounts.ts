import { randomInt } from 'node:crypto';
import { z } from 'zod';
import type { Db } from '../db';
import type { Role } from '../../generated/prisma/client';
import { deleteUserSessions } from './auth';
import { conflict } from './errors';
import { hashPassword } from './password';

/**
 * Mobile app accounts (teacher, student, parent), made by a school's admins.
 * The admin gets a one-time password to hand out; the app asks for a new one
 * at the first sign-in.
 */

/** A sign-in name: an email, a phone number or a username. */
export const Login = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Sign-in name: at least 3 characters')
  .max(100)
  .regex(/^[a-z0-9@._+-]+$/, 'Sign-in name: use letters, digits and . _ - + @');

// no 0/o, 1/l/i: easy to read out over the phone
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const pick = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

/** e.g. "k7mq-x3pz" */
export const temporaryPassword = () => `${pick(4)}-${pick(4)}`;

/** A sign-in name from a phone number ("+216 22 123 456" → "+21622123456"), else from the name. */
export const suggestLogin = (phone: string | null | undefined, name: string, id: number) => {
  const digits = (phone ?? '').replace(/[^0-9+]/g, '');
  if (digits.replace('+', '').length >= 6) return digits;
  const slug = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');
  return `${slug || 'user'}.${id}`;
};

export type AccountView = {
  id: number;
  login: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
};
export const accountSelect = { id: true, email: true, isActive: true, mustChangePassword: true, lastLoginAt: true } as const;
export const accountView = (u: { id: number; email: string; isActive: boolean; mustChangePassword: boolean; lastLoginAt: Date | null } | null): AccountView | null =>
  u && { id: u.id, login: u.email, isActive: u.isActive, mustChangePassword: u.mustChangePassword, lastLoginAt: u.lastLoginAt };

type Owner = { teacherId: number } | { studentId: number } | { guardianId: number };

/**
 * Creates the account, or gives the existing one a new password.
 * A parent's sign-in name that already belongs to a parent of the same school
 * links this child to that account instead (one account for all children).
 */
export const createOrResetAccount = async (
  db: Db,
  { schoolId, name, role, owner, login }: { schoolId: number; name: string; role: Role; owner: Owner; login: string },
): Promise<{ account: AccountView; password: string | null; linked: boolean }> => {
  const existing =
    'teacherId' in owner
      ? await db.user.findUnique({ where: { teacherId: owner.teacherId } })
      : 'studentId' in owner
        ? await db.user.findUnique({ where: { studentId: owner.studentId } })
        : ((await db.studentGuardian.findUnique({ where: { id: owner.guardianId }, include: { user: true } }))?.user ?? null);

  const password = temporaryPassword();
  const passwordHash = await hashPassword(password);

  if (existing) {
    // a new password (and, if asked, a new sign-in name)
    if (login !== existing.email && (await db.user.findUnique({ where: { email: login } }))) {
      throw conflict('This sign-in name is already used');
    }
    const user = await db.user.update({
      where: { id: existing.id },
      data: { email: login, passwordHash, mustChangePassword: true, isActive: true },
      select: accountSelect,
    });
    await deleteUserSessions(db, user.id);
    return { account: accountView(user)!, password, linked: false };
  }

  const taken = await db.user.findUnique({ where: { email: login } });
  if (taken) {
    if ('guardianId' in owner && taken.role === 'PARENT' && taken.schoolId === schoolId) {
      await db.studentGuardian.update({ where: { id: owner.guardianId }, data: { userId: taken.id } });
      return { account: accountView(taken)!, password: null, linked: true };
    }
    throw conflict('This sign-in name is already used');
  }

  const user = await db.user.create({
    data: {
      email: login,
      name,
      role,
      passwordHash,
      mustChangePassword: true,
      schoolId,
      ...('teacherId' in owner ? { teacherId: owner.teacherId } : {}),
      ...('studentId' in owner ? { studentId: owner.studentId } : {}),
      ...('guardianId' in owner ? { guardianOf: { connect: { id: owner.guardianId } } } : {}),
    },
    select: accountSelect,
  });
  return { account: accountView(user)!, password, linked: false };
};
