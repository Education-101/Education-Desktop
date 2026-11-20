import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { badRequest, conflict, notFound } from '../lib/errors';
import { assertSameSchool } from '../lib/scope';
import { idParams, SchoolParams } from '../lib/validation';

const assignmentInclude = {
  teacher: true,
  class: { include: { level: true } },
  subject: true,
} as const;

const KeyParams = idParams('teacherId', 'classId', 'subjectId');
const maxHours = z.number().int().positive().nullish();

/** /schools/:schoolId/teacher-classes */
export const teacherClassCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    app.get('/teacher-classes', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { page, limit } = z
        .object({
          page: z.coerce.number().int().min(1).default(1),
          limit: z.coerce.number().int().min(1).max(1000).default(10),
        })
        .parse(request.query);
      const where = { class: { schoolId } };

      const [assignments, total] = await Promise.all([
        db.teacherClass.findMany({
          where,
          include: assignmentInclude,
          orderBy: [
            { teacher: { name: 'asc' } },
            { class: { name: 'asc' } },
            { subject: { name: 'asc' } },
          ],
          skip: (page - 1) * limit,
          take: limit,
        }),
        db.teacherClass.count({ where }),
      ]);

      return {
        success: true,
        data: { assignments, total, page, pages: Math.ceil(total / limit) },
      };
    });
  };

/** Assignments: a teacher teaches a subject to a class */
export const teacherClassItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    app.post('/teacher-classes', access({ school: r.teacherInBody() }), async (request, reply) => {
      const { teacherId, classId, subjectId, maxHoursPerWeek } = z
        .object({
          teacherId: z.number().int().positive(),
          classId: z.number().int().positive(),
          subjectId: z.number().int().positive(),
          maxHoursPerWeek: maxHours,
        })
        .parse(request.body);

      const [teacher, class_, subject] = await Promise.all([
        db.teacher.findUnique({ where: { id: teacherId } }),
        db.class.findUnique({ where: { id: classId } }),
        db.subject.findUnique({ where: { id: subjectId } }),
      ]);
      assertSameSchool({ Teacher: teacher, Class: class_, Subject: subject });

      const teaches = await db.teacherSubject.findUnique({
        where: { teacherId_subjectId: { teacherId, subjectId } },
      });
      if (!teaches) throw badRequest('Teacher does not teach this subject');

      // one teacher per subject in a class
      const other = await db.teacherClass.findFirst({
        where: { classId, subjectId, NOT: { teacherId } },
        select: { teacher: { select: { name: true } } },
      });
      if (other) {
        throw conflict(`${other.teacher.name} already teaches ${subject!.name} to ${class_!.name}: remove that assignment first`);
      }

      const assignment = await db.teacherClass.upsert({
        where: { teacherId_classId_subjectId: { teacherId, classId, subjectId } },
        update: { maxHoursPerWeek: maxHoursPerWeek ?? null },
        create: { teacherId, classId, subjectId, maxHoursPerWeek: maxHoursPerWeek ?? null },
        include: assignmentInclude,
      });
      return reply.status(201).send({ success: true, data: assignment });
    });

    app.get('/teacher-classes/:teacherId/:classId/:subjectId', access({ school: r.assignmentKey() }), async (request) => {
      const key = KeyParams.parse(request.params);
      const assignment = await db.teacherClass.findUnique({
        where: { teacherId_classId_subjectId: key },
        include: assignmentInclude,
      });
      if (!assignment) throw notFound('Assignment');
      return { success: true, data: assignment };
    });

    app.patch('/teacher-classes/:teacherId/:classId/:subjectId', access({ school: r.assignmentKey() }), async (request) => {
      const key = KeyParams.parse(request.params);
      const { maxHoursPerWeek } = z
        .object({ maxHoursPerWeek: maxHours })
        .parse(request.body);
      const assignment = await db.teacherClass.update({
        where: { teacherId_classId_subjectId: key },
        data: { maxHoursPerWeek: maxHoursPerWeek ?? null },
        include: assignmentInclude,
      });
      return { success: true, data: assignment };
    });

    app.delete('/teacher-classes/:teacherId/:classId/:subjectId', access({ school: r.assignmentKey() }), async (request) => {
      const key = KeyParams.parse(request.params);
      const removed = await db.teacherClass.delete({
        where: { teacherId_classId_subjectId: key },
      });
      return { success: true, data: removed };
    });

    /** Can this teacher take this subject in this class? (never 4xx: answers yes/no) */
    app.get('/teacher-classes/:teacherId/:classId/:subjectId/can-assign', access({ school: r.assignmentKey() }),
      async (request) => {
        const { teacherId, classId, subjectId } = KeyParams.parse(request.params);
        const [teaches, existing, other] = await Promise.all([
          db.teacherSubject.findUnique({
            where: { teacherId_subjectId: { teacherId, subjectId } },
          }),
          db.teacherClass.findUnique({
            where: { teacherId_classId_subjectId: { teacherId, classId, subjectId } },
          }),
          db.teacherClass.findFirst({ where: { classId, subjectId, NOT: { teacherId } } }),
        ]);
        const reason = !teaches
          ? 'Teacher does not teach this subject'
          : existing
            ? 'Teacher is already assigned to this class for this subject'
            : other
              ? 'Another teacher already teaches this subject to this class'
              : 'Can assign';
        return { success: true, data: { canAssign: reason === 'Can assign', reason } };
      },
    );

    // ── Lookups from either side ─────────────────────────────────────────────
    app.get('/teachers/:teacherId/classes', access({ school: r.teacher('teacherId') }), async (request) => {
      const { teacherId } = idParams('teacherId').parse(request.params);
      const data = await db.teacherClass.findMany({
        where: { teacherId },
        include: assignmentInclude,
        orderBy: [{ class: { name: 'asc' } }, { subject: { name: 'asc' } }],
      });
      return { success: true, data };
    });

    app.get('/teachers/:teacherId/classes/count', access({ school: r.teacher('teacherId') }), async (request) => {
      const { teacherId } = idParams('teacherId').parse(request.params);
      const count = await db.teacherClass.count({ where: { teacherId } });
      return { success: true, data: { count } };
    });

    app.get('/classes/:classId/teachers', access({ school: r.class('classId') }), async (request) => {
      const { classId } = idParams('classId').parse(request.params);
      const data = await db.teacherClass.findMany({
        where: { classId },
        include: assignmentInclude,
        orderBy: [{ teacher: { name: 'asc' } }, { subject: { name: 'asc' } }],
      });
      return { success: true, data };
    });

    app.get('/classes/:classId/teachers/count', access({ school: r.class('classId') }), async (request) => {
      const { classId } = idParams('classId').parse(request.params);
      const count = await db.teacherClass.count({ where: { classId } });
      return { success: true, data: { count } };
    });

    app.get('/classes/:classId/subjects/:subjectId/teachers', access({ school: r.class('classId') }), async (request) => {
      const { classId, subjectId } = idParams('classId', 'subjectId').parse(
        request.params,
      );
      const data = await db.teacherClass.findMany({
        where: { classId, subjectId },
        include: assignmentInclude,
      });
      return { success: true, data };
    });
  };
