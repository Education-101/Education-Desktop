import type { FastifyPluginAsync } from 'fastify';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { SchoolParams } from '../lib/validation';

/** /schools/:schoolId/dashboard */
export const dashboardRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    app.get('/dashboard', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const [teachers, activeTeachers, classes, levels, subjects] =
        await Promise.all([
          db.teacher.count({ where: { schoolId } }),
          db.teacher.count({ where: { schoolId, status: 'Active' } }),
          db.class.count({ where: { schoolId } }),
          db.level.findMany({ where: { schoolId }, select: { branch: true } }),
          db.subject.findMany({
            where: { schoolId },
            orderBy: { name: 'asc' },
            select: {
              id: true,
              name: true,
              _count: { select: { teachers: true } },
              levelSubjects: {
                select: {
                  hoursPerWeek: true,
                  level: { select: { _count: { select: { classes: true } } } },
                },
              },
            },
          }),
        ]);

      // A subject is taught to every class of every level that includes it
      const subjectOverview = subjects.map((s) => ({
        id: s.id,
        name: s.name,
        teachers: s._count.teachers,
        classes: s.levelSubjects.reduce((sum, ls) => sum + ls.level._count.classes, 0),
        hoursPerWeek: s.levelSubjects.reduce(
          (sum, ls) => sum + ls.hoursPerWeek * ls.level._count.classes,
          0,
        ),
      }));

      return {
        success: true,
        data: {
          teachers,
          activeTeachers,
          subjects: subjects.length,
          classes,
          levels: levels.length,
          branches: new Set(levels.map((l) => l.branch).filter(Boolean)).size,
          subjectOverview,
        },
      };
    });
  };
