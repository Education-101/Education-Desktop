import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { idParams, optionalText, SchoolParams } from '../lib/validation';

const ClassroomBody = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50),
  building: optionalText,
  floor: z.number().int().min(-5).max(200).nullish(),
  capacity: z.number().int().min(1, 'Capacity must be at least 1').max(2000),
  hasProjector: z.boolean().optional(),
  labs: z
    .array(z.enum(['PHYSIC', 'SCIENCE', 'INFORMATIQUE', 'SPORT', 'TECHNIQUE']))
    .transform((labs) => [...new Set(labs)])
    .optional(),
});

/** /schools/:schoolId/classrooms */
export const classroomCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);

    app.get('/classrooms', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const classrooms = await db.classroom.findMany({
        where: { schoolId },
        orderBy: { name: 'asc' },
      });
      return { success: true, data: classrooms };
    });

    app.post('/classrooms', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const data = ClassroomBody.parse(request.body);
      const classroom = await db.classroom.create({ data: { ...data, schoolId } });
      return reply.status(201).send({ success: true, data: classroom });
    });
  };

/** /classrooms/:id */
export const classroomItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    app.put('/classrooms/:id', access({ school: r.classroom() }), async (request) => {
      const { id } = Params.parse(request.params);
      const data = ClassroomBody.partial().parse(request.body);
      const classroom = await db.classroom.update({ where: { id }, data });
      return { success: true, data: classroom };
    });

    app.delete('/classrooms/:id', access({ school: r.classroom() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.classroom.delete({ where: { id } });
      return { success: true };
    });
  };
