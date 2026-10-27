import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { badRequest, conflict, notFound } from '../lib/errors';
import { planClasses } from '../lib/classPlan';
import { resolvers } from '../lib/resolvers';
import { Id, idParams, SchoolParams } from '../lib/validation';

const ClassBody = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50),
  levelId: z.number().int().positive(),
  studentCount: z.number().int().min(0).max(1000),
});

const classInclude = {
  level: { select: { id: true, levelNumber: true, branch: true, maxStudents: true } },
  _count: { select: { teachers: true } },
} as const;

/** /schools/:schoolId/classes */
export const classCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);

    app.get('/classes', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { levelId } = z.object({ levelId: Id.optional() }).parse(request.query);
      const classes = await db.class.findMany({
        where: { schoolId, ...(levelId ? { levelId } : {}) },
        include: classInclude,
        orderBy: [{ level: { levelNumber: 'asc' } }, { name: 'asc' }],
      });
      return { success: true, data: classes };
    });

    app.post('/classes', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const data = ClassBody.parse(request.body);
      const level = await db.level.findUnique({ where: { id: data.levelId } });
      if (!level) throw notFound('Level');
      if (level.schoolId !== schoolId) throw conflict('Level belongs to a different school');
      const created = await db.class.create({
        data: { ...data, schoolId },
        include: classInclude,
      });
      return reply.status(201).send({ success: true, data: created });
    });
  };

/** /classes/:id */
export const classItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    app.put('/classes/:id', access({ school: r.class() }), async (request) => {
      const { id } = Params.parse(request.params);
      const data = ClassBody.partial().parse(request.body);
      if (data.levelId) {
        const [current, level] = await Promise.all([
          db.class.findUniqueOrThrow({ where: { id } }),
          db.level.findUnique({ where: { id: data.levelId } }),
        ]);
        if (!level) throw notFound('Level');
        if (level.schoolId !== current.schoolId) {
          throw conflict('Level belongs to a different school');
        }
      }
      const updated = await db.class.update({ where: { id }, data, include: classInclude });
      return { success: true, data: updated };
    });

    app.delete('/classes/:id', access({ school: r.class() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.class.delete({ where: { id } });
      return { success: true };
    });

    // ── Classes from the level's student numbers ─────────────────────────────
    const LevelParams = idParams('levelId');

    const plan = async (levelId: number) => {
      const level = await db.level.findUnique({
        where: { id: levelId },
        include: { classes: { select: { id: true, name: true }, orderBy: { name: 'asc' } } },
      });
      if (!level) throw notFound('Level');
      // natural order: 3Sc2 before 3Sc10
      const existing = [...level.classes].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true }),
      );
      const result = planClasses({ ...level, existing });
      if ('error' in result) throw badRequest(result.error);
      return { level, plan: result };
    };

    /** Preview: what Build would create and how students would be split. */
    app.get(
      '/levels/:levelId/classes/plan',
      access({ school: r.level('levelId') }),
      async (request) => {
        const { levelId } = LevelParams.parse(request.params);
        return { success: true, data: (await plan(levelId)).plan };
      },
    );

    /** Create the missing classes and split the students evenly. */
    app.post(
      '/levels/:levelId/classes/build',
      access({ school: r.level('levelId') }),
      async (request) => {
        const { levelId } = LevelParams.parse(request.params);
        const { level, plan: result } = await plan(levelId);
        await db.$transaction(async (tx) => {
          for (const c of result.classes) {
            if (c.id !== null) {
              await tx.class.update({ where: { id: c.id }, data: { studentCount: c.studentCount } });
            } else {
              await tx.class.create({
                data: { name: c.name, studentCount: c.studentCount, levelId, schoolId: level.schoolId },
              });
            }
          }
        });
        const classes = await db.class.findMany({
          where: { levelId },
          include: classInclude,
          orderBy: { name: 'asc' },
        });
        return { success: true, data: { ...result, classes } };
      },
    );
  };
