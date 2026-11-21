import Fastify, { type FastifyServerOptions } from 'fastify';
import type { Db } from './db';
import { access, installAuth } from './lib/auth';
import { errorHandler, notFound } from './lib/errors';
import { langOf, translatePayload } from './lib/i18n';
import { authRoutes } from './routes/auth';
import { userRoutes } from './routes/users';
import { SchoolParams } from './lib/validation';
import { schoolRoutes } from './routes/schools';
import { teacherCollectionRoutes, teacherItemRoutes } from './routes/teachers';
import { subjectCollectionRoutes, subjectItemRoutes } from './routes/subjects';
import { levelCollectionRoutes, levelItemRoutes } from './routes/levels';
import {
  teacherClassCollectionRoutes,
  teacherClassItemRoutes,
} from './routes/teacherClasses';
import { dashboardRoutes } from './routes/dashboard';
import { analysisRoutes } from './routes/analysis';
import { classCollectionRoutes, classItemRoutes } from './routes/classes';
import { classroomCollectionRoutes, classroomItemRoutes } from './routes/classrooms';
import { timeSlotCollectionRoutes, timeSlotItemRoutes } from './routes/timeSlots';
import { timetableRoutes } from './routes/timetable';
import { examSessionCollectionRoutes, examSessionItemRoutes } from './routes/exams';
import { classStudentRoutes, schoolStudentRoutes, studentItemRoutes } from './routes/students';
import { classLifeCollectionRoutes, classLifeItemRoutes } from './routes/classLife';
import { familyRoutes } from './routes/family';
import { teacherRoutes } from './routes/teacher';

/**
 * Route layout:
 *   /schools/:schoolId/<things>   list + create inside one school
 *   /<things>/:id                 read/update/delete one record
 */
export const buildApp = (db: Db, opts: FastifyServerOptions & { corsAnyOrigin?: boolean } = {}) => {
  const { corsAnyOrigin, ...fastifyOpts } = opts;
  const app = Fastify(fastifyOpts);
  // The desktop app and the phones don't need CORS; a browser preview of the
  // mobile apps (expo start --web) does. Only the demo turns it on.
  if (corsAnyOrigin) {
    app.addHook('onRequest', async (request, reply) => {
      reply.header('access-control-allow-origin', '*');
      reply.header('access-control-allow-headers', 'authorization, content-type, accept-language');
      reply.header('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      if (request.method === 'OPTIONS') return reply.status(204).send();
    });
  }
  app.setErrorHandler(errorHandler);
  // messages (errors, issues, reasons) in the language the desktop app asks for
  app.addHook('preSerialization', async (request, _reply, payload) =>
    translatePayload(langOf(request.headers['accept-language']), payload),
  );
  app.setNotFoundHandler((request, reply) =>
    reply
      .status(404)
      .send({ success: false, error: `No route ${request.method} ${request.url}` }),
  );

  // Before any route: every route must declare an access rule (see lib/auth.ts)
  installAuth(app, db);

  app.get('/health', access({ public: true }), async () => {
    await db.$queryRaw`SELECT 1`;
    return { success: true, data: { status: 'ok' } };
  });

  app.register(authRoutes(db));
  app.register(userRoutes(db));
  app.register(schoolRoutes(db));

  // Everything inside one school
  app.register(
    async (scoped) => {
      scoped.addHook('preHandler', async (request) => {
        const { schoolId } = SchoolParams.parse(request.params);
        const school = await db.school.findUnique({
          where: { id: schoolId },
          select: { id: true },
        });
        if (!school) throw notFound('School');
        // (who may access it was already checked by the route's access rule)
      });
      scoped.register(teacherCollectionRoutes(db));
      scoped.register(subjectCollectionRoutes(db));
      scoped.register(levelCollectionRoutes(db));
      scoped.register(teacherClassCollectionRoutes(db));
      scoped.register(dashboardRoutes(db));
      scoped.register(analysisRoutes(db));
      scoped.register(classCollectionRoutes(db));
      scoped.register(classroomCollectionRoutes(db));
      scoped.register(timeSlotCollectionRoutes(db));
      scoped.register(timetableRoutes(db));
      scoped.register(examSessionCollectionRoutes(db));
      scoped.register(schoolStudentRoutes(db));
      scoped.register(classLifeCollectionRoutes(db));
    },
    { prefix: '/schools/:schoolId' },
  );

  app.register(teacherItemRoutes(db));
  app.register(subjectItemRoutes(db));
  app.register(levelItemRoutes(db));
  app.register(teacherClassItemRoutes(db));
  app.register(classItemRoutes(db));
  app.register(classroomItemRoutes(db));
  app.register(timeSlotItemRoutes(db));
  app.register(examSessionItemRoutes(db));
  app.register(classStudentRoutes(db));
  app.register(studentItemRoutes(db));
  app.register(classLifeItemRoutes(db));
  app.register(familyRoutes(db));
  app.register(teacherRoutes(db));

  return app;
};
