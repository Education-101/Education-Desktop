import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { conflict, notFound } from '../lib/errors';
import { resolvers } from '../lib/resolvers';
import { idParams, optionalText } from '../lib/validation';

const Phone = optionalText.pipe(
  z
    .string()
    .max(30, 'Phone: at most 30 characters')
    .regex(/^[0-9+()\s.-]+$/, 'Phone: use digits, spaces and +')
    .nullable(),
);

const StudentBody = z.object({
  name: z.string().trim().min(1, 'Full name is required').max(100),
  phone: Phone,
  /** move the student to another class of the same school */
  classId: z.number().int().positive().optional(),
  /** replaces the student's whole list: father, mother, others */
  guardians: z
    .array(
      z.object({
        relation: z.enum(['FATHER', 'MOTHER', 'OTHER']),
        name: z.string().trim().min(1, 'Guardian: full name is required').max(100),
        phone: Phone,
      }),
    )
    .max(6)
    .default([]),
});

const include = { guardians: { orderBy: { id: 'asc' as const } } };

/** Students of a class: /classes/:classId/students */
export const classStudentRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('classId');

    app.get('/classes/:classId/students', access({ school: r.class('classId') }), async (request) => {
      const { classId } = Params.parse(request.params);
      const students = await db.student.findMany({ where: { classId }, include, orderBy: { name: 'asc' } });
      return { success: true, data: students };
    });

    app.post('/classes/:classId/students', access({ school: r.class('classId') }), async (request, reply) => {
      const { classId } = Params.parse(request.params);
      const { name, phone, guardians } = StudentBody.parse(request.body);
      const cls = await db.class.findUnique({ where: { id: classId }, select: { schoolId: true } });
      if (!cls) throw notFound('Class');
      const student = await db.student.create({
        data: { name, phone, classId, schoolId: cls.schoolId, guardians: { create: guardians } },
        include,
      });
      return reply.status(201).send({ success: true, data: student });
    });
  };

/** /students/:id */
export const studentItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    app.put('/students/:id', access({ school: r.student() }), async (request) => {
      const { id } = Params.parse(request.params);
      const { guardians, ...data } = StudentBody.parse(request.body);
      const current = await db.student.findUniqueOrThrow({ where: { id }, select: { schoolId: true } });
      if (data.classId !== undefined) {
        const target = await db.class.findUnique({ where: { id: data.classId }, select: { schoolId: true } });
        if (!target || target.schoolId !== current.schoolId) throw conflict('That class belongs to a different school');
      }
      const student = await db.$transaction(async (tx) => {
        await tx.studentGuardian.deleteMany({ where: { studentId: id } });
        return tx.student.update({ where: { id }, data: { ...data, guardians: { create: guardians } }, include });
      });
      return { success: true, data: student };
    });

    app.delete('/students/:id', access({ school: r.student() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.student.delete({ where: { id } });
      return { success: true };
    });
  };
