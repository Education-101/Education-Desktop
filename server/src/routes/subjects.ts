import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import type { Prisma } from '../../generated/prisma/client';
import {
  idParams,
  ListQuery,
  optionalText,
  paginate,
  SchoolParams,
} from '../lib/validation';

const SubjectBody = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  code: optionalText,
  /** lessons need a room of this type (computer lab, sports hall…); null = any classroom */
  roomType: z.enum(['PHYSIC', 'SCIENCE', 'INFORMATIQUE', 'SPORT', 'TECHNIQUE']).nullish(),
});

/** /schools/:schoolId/subjects */
export const subjectCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    app.get('/subjects', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { page, pageSize, search } = ListQuery.parse(request.query);

      const where: Prisma.SubjectWhereInput = { schoolId };
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [subjects, totalCount] = await Promise.all([
        db.subject.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: { name: 'asc' },
        }),
        db.subject.count({ where }),
      ]);

      return {
        success: true,
        data: subjects,
        pagination: paginate(page, pageSize, totalCount),
      };
    });

    app.post('/subjects', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const data = SubjectBody.parse(request.body);
      const subject = await db.subject.create({ data: { ...data, schoolId } });
      return reply.status(201).send({ success: true, data: subject });
    });
  };

/** /subjects/:id */
export const subjectItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    app.put('/subjects/:id', access({ school: r.subject() }), async (request) => {
      const { id } = Params.parse(request.params);
      const data = SubjectBody.partial().parse(request.body);
      const subject = await db.subject.update({ where: { id }, data });
      return { success: true, data: subject };
    });

    app.delete('/subjects/:id', access({ school: r.subject() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.subject.delete({ where: { id } });
      return { success: true };
    });
  };
