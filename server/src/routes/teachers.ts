import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import type { Prisma } from '../../generated/prisma/client';
import { notFound } from '../lib/errors';
import { assertSameSchool } from '../lib/scope';
import {
  idParams,
  ListQuery,
  optionalText,
  paginate,
  SchoolParams,
} from '../lib/validation';

const TeacherBody = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: optionalText,
  phone: optionalText,
  status: z.string().trim().min(1).default('Active'),
  maxHoursPerWeek: z.number().int().positive().optional(),
});

const Time = z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Use HH:MM');

const AvailabilityBody = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6), // 0 = Monday
    startTime: Time,
    endTime: Time,
  })
  .refine((a) => a.startTime < a.endTime, 'Start time must be before end time');

/** /schools/:schoolId/teachers */
export const teacherCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    app.get('/teachers', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { page, pageSize, search } = ListQuery.parse(request.query);

      const where: Prisma.TeacherWhereInput = { schoolId };
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          {
            subjects: {
              some: {
                subject: { name: { contains: search, mode: 'insensitive' } },
              },
            },
          },
        ];
      }

      const [teachers, totalCount, inactive] = await Promise.all([
        db.teacher.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: {
            subjects: { include: { subject: true } },
            availability: true,
          },
          orderBy: { name: 'asc' },
        }),
        db.teacher.count({ where }),
        // the statistics cover every matching teacher, not just this page
        db.teacher.count({ where: { AND: [where, { status: 'Inactive' }] } }),
      ]);

      return {
        success: true,
        data: teachers,
        pagination: paginate(page, pageSize, totalCount),
        summary: { active: totalCount - inactive, inactive },
      };
    });

    app.post('/teachers', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const data = TeacherBody.parse(request.body);
      const teacher = await db.teacher.create({ data: { ...data, schoolId } });
      return reply.status(201).send({ success: true, data: teacher });
    });
  };

/** /teachers/:id and its subjects/availability */
export const teacherItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const TeacherParams = idParams('id');
    const TeacherIdParams = idParams('teacherId');

    app.put('/teachers/:id', access({ school: r.teacher() }), async (request) => {
      const { id } = TeacherParams.parse(request.params);
      const data = TeacherBody.partial().parse(request.body);
      const teacher = await db.teacher.update({ where: { id }, data });
      return { success: true, data: teacher };
    });

    app.delete('/teachers/:id', access({ school: r.teacher() }), async (request) => {
      const { id } = TeacherParams.parse(request.params);
      await db.teacher.delete({ where: { id } });
      return { success: true };
    });

    // ── Subjects a teacher can teach ─────────────────────────────────────────
    app.get('/teachers/:teacherId/subjects', access({ school: r.teacher('teacherId') }), async (request) => {
      const { teacherId } = TeacherIdParams.parse(request.params);
      const teacher = await db.teacher.findUnique({ where: { id: teacherId } });
      if (!teacher) throw notFound(`Teacher with ID ${teacherId}`);

      const teacherSubjects = await db.teacherSubject.findMany({
        where: { teacherId },
        include: { subject: { select: { id: true, name: true, code: true } } },
        orderBy: { subject: { name: 'asc' } },
      });
      const data = teacherSubjects.map((ts) => ({
        id: ts.id,
        teacherId: ts.teacherId,
        subjectId: ts.subjectId,
        subject: ts.subject,
      }));
      return { success: true, data, count: data.length };
    });

    app.post('/teachers/:teacherId/subjects', access({ school: r.teacher('teacherId') }), async (request) => {
      const { teacherId } = TeacherIdParams.parse(request.params);
      const { subjectId } = z.object({ subjectId: z.number().int().positive() }).parse(request.body);

      const [teacher, subject] = await Promise.all([
        db.teacher.findUnique({ where: { id: teacherId } }),
        db.subject.findUnique({ where: { id: subjectId } }),
      ]);
      assertSameSchool({ Teacher: teacher, Subject: subject });

      const teacherSubject = await db.teacherSubject.upsert({
        where: { teacherId_subjectId: { teacherId, subjectId } },
        create: { teacherId, subjectId },
        update: {},
        include: { subject: true, teacher: true },
      });
      return { success: true, data: teacherSubject };
    });

    app.delete('/teachers/:teacherId/subjects/:subjectId', access({ school: r.teacher('teacherId') }), async (request) => {
      const { teacherId, subjectId } = idParams('teacherId', 'subjectId').parse(
        request.params,
      );
      await db.teacherSubject.delete({
        where: { teacherId_subjectId: { teacherId, subjectId } },
      });
      return { success: true };
    });

    // ── Weekly availability ──────────────────────────────────────────────────
    app.get('/teachers/:teacherId/availability', access({ school: r.teacher('teacherId') }), async (request) => {
      const { teacherId } = TeacherIdParams.parse(request.params);
      const availability = await db.teacherAvailability.findMany({
        where: { teacherId },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      });
      return { success: true, data: availability };
    });

    app.post('/teachers/:teacherId/availability', access({ school: r.teacher('teacherId') }), async (request, reply) => {
      const { teacherId } = TeacherIdParams.parse(request.params);
      const data = AvailabilityBody.parse(request.body);
      const teacher = await db.teacher.findUnique({ where: { id: teacherId } });
      if (!teacher) throw notFound('Teacher');
      const availability = await db.teacherAvailability.create({
        data: { ...data, teacherId },
      });
      return reply.status(201).send({ success: true, data: availability });
    });

    app.delete('/availability/:id', access({ school: r.availability() }), async (request) => {
      const { id } = idParams('id').parse(request.params);
      await db.teacherAvailability.delete({ where: { id } });
      return { success: true };
    });
  };
