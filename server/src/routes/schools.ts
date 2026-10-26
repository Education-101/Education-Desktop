import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access, isSuperAdmin, type AuthUser } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { conflict, notFound } from '../lib/errors';
import { idParams, optionalText } from '../lib/validation';

const count = z.number().int().min(0);

const SchoolBody = z.object({
  name: z.string().trim().min(1, 'School name is required'),
  code: optionalText,
  address: optionalText,
  phone: optionalText,
  email: optionalText.pipe(z.email().nullable()),
  isActive: z.boolean().optional(),
  totalNormalClassesNumber: count.optional(),
  totalSportClassesNumber: count.optional(),
  totalScienceClassesNumber: count.optional(),
  totalPhysicClassesNumber: count.optional(),
  totalInformatiqueClassesNumber: count.optional(),
  totalTechniqueClassesNumber: count.optional(),
});

const Params = idParams('id');

export const schoolRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    /** Super admins see every school; admins only theirs. `access` = what the caller may do. */
    app.get('/schools', access({ user: true }), async (request) => {
      const user = request.user as AuthUser;
      const schools = await db.school.findMany({
        where: isSuperAdmin(user) ? {} : { id: { in: [...user.schools.keys()] } },
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { teachers: true, classes: true, levels: true } },
        },
      });
      const data = schools.map((s) => ({
        ...s,
        access: isSuperAdmin(user) ? 'MANAGE' : user.schools.get(s.id),
      }));
      return { success: true, data };
    });

    app.post('/schools', access({ superAdmin: true }), async (request, reply) => {
      const data = SchoolBody.parse(request.body);
      const school = await db.school.create({ data });
      return reply.status(201).send({ success: true, data: school });
    });

    app.put('/schools/:id', access({ school: r.school('id') }), async (request) => {
      const { id } = Params.parse(request.params);
      const data = SchoolBody.partial().parse(request.body);
      const school = await db.school.update({ where: { id }, data });
      return { success: true, data: school };
    });

    // Foreign keys are RESTRICT, so the database refuses this while the school
    // still has data; check first to give a clear message.
    app.delete('/schools/:id', access({ superAdmin: true }), async (request) => {
      const { id } = Params.parse(request.params);
      const school = await db.school.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              teachers: true,
              subjects: true,
              levels: true,
              classes: true,
              classrooms: true,
              timeSlots: true,
              timetables: true,
            },
          },
        },
      });
      if (!school) throw notFound('School');
      if (Object.values(school._count).some((n) => n > 0)) {
        throw conflict(
          'This school still has teachers, subjects, levels or classes. Remove them first.',
        );
      }
      await db.school.delete({ where: { id } });
      return { success: true };
    });
  };
