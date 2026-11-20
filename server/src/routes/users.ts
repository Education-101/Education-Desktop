import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access, deleteUserSessions, type AuthUser } from '../lib/auth';
import { badRequest, conflict, notFound } from '../lib/errors';
import { hashPassword } from '../lib/password';
import { idParams } from '../lib/validation';
import { Email, Password } from './auth';

const Role = z.enum(['SUPER_ADMIN', 'ADMIN']);
const SchoolAccessList = z.array(
  z.object({
    schoolId: z.number().int().positive(),
    access: z.enum(['VIEW', 'MANAGE']).default('MANAGE'),
  }),
);

const UserBody = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: Email,
  password: Password,
  role: Role.default('ADMIN'),
  isActive: z.boolean().default(true),
  schools: SchoolAccessList.default([]),
});

const UserUpdate = UserBody.omit({ schools: true }).partial();

/** Never send passwordHash anywhere. */
const publicUser = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  schools: {
    select: { access: true, school: { select: { id: true, name: true } } },
    orderBy: { school: { name: 'asc' } },
  },
} as const;

const superAdminOnly = access({ superAdmin: true });
const Params = idParams('id');

export const userRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** Throws if the change would leave no active super admin. */
    const keepOneSuperAdmin = async (userId: number) => {
      const others = await db.user.count({
        where: { role: 'SUPER_ADMIN', isActive: true, id: { not: userId } },
      });
      if (others === 0) throw conflict('There must always be at least one active super admin');
    };

    const assertSchoolsExist = async (schools: { schoolId: number }[]) => {
      const ids = [...new Set(schools.map((s) => s.schoolId))];
      if ((await db.school.count({ where: { id: { in: ids } } })) !== ids.length) {
        throw badRequest('Unknown school in access list');
      }
    };

    app.get('/users', superAdminOnly, async () => ({
      success: true,
      // mobile app accounts are managed from their school's pages
      data: await db.user.findMany({
        where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
        select: publicUser,
        orderBy: { name: 'asc' },
      }),
    }));

    app.post('/users', superAdminOnly, async (request, reply) => {
      const { password, schools, ...data } = UserBody.parse(request.body);
      await assertSchoolsExist(schools);
      const user = await db.user.create({
        data: {
          ...data,
          passwordHash: await hashPassword(password),
          schools: { create: schools },
        },
        select: publicUser,
      });
      return reply.status(201).send({ success: true, data: user });
    });

    app.put('/users/:id', superAdminOnly, async (request) => {
      const { id } = Params.parse(request.params);
      const { password, ...data } = UserUpdate.parse(request.body);
      const existing = await db.user.findUnique({ where: { id } });
      if (!existing) throw notFound('User');

      const losesSuperAdmin =
        existing.role === 'SUPER_ADMIN' &&
        ((data.role && data.role !== 'SUPER_ADMIN') || data.isActive === false);
      if (losesSuperAdmin) await keepOneSuperAdmin(id);

      const user = await db.user.update({
        where: { id },
        data: {
          ...data,
          ...(password ? { passwordHash: await hashPassword(password) } : {}),
        },
        select: publicUser,
      });
      // A reset password or a deactivated account signs the user out everywhere
      if (password || data.isActive === false) await deleteUserSessions(db, id);
      return { success: true, data: user };
    });

    /** Replace which schools an admin can see, and how. */
    app.put('/users/:id/schools', superAdminOnly, async (request) => {
      const { id } = Params.parse(request.params);
      const { schools } = z.object({ schools: SchoolAccessList }).parse(request.body);
      if (!(await db.user.findUnique({ where: { id } }))) throw notFound('User');
      await assertSchoolsExist(schools);

      const user = await db.$transaction(async (tx) => {
        await tx.userSchool.deleteMany({ where: { userId: id } });
        await tx.userSchool.createMany({
          data: schools.map((s) => ({ ...s, userId: id })),
        });
        return tx.user.findUniqueOrThrow({ where: { id }, select: publicUser });
      });
      return { success: true, data: user };
    });

    app.delete('/users/:id', superAdminOnly, async (request) => {
      const { id } = Params.parse(request.params);
      if (id === (request.user as AuthUser).id) {
        throw badRequest('You cannot delete your own account');
      }
      const existing = await db.user.findUnique({ where: { id } });
      if (!existing) throw notFound('User');
      if (existing.role === 'SUPER_ADMIN') await keepOneSuperAdmin(id);
      await db.user.delete({ where: { id } });
      return { success: true };
    });
  };
