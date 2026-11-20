import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import type { Prisma } from '../../generated/prisma/client';
import { access } from '../lib/auth';
import { accountSelect, accountView, createOrResetAccount, Login, suggestLogin } from '../lib/accounts';
import { conflict, notFound } from '../lib/errors';
import { resolvers } from '../lib/resolvers';
import { idParams, optionalText, paginate } from '../lib/validation';

const Phone = optionalText.pipe(
  z
    .string()
    .max(30, 'Phone: at most 30 characters')
    .regex(/^[0-9+()\s.-]+$/, 'Phone: use digits, spaces and +')
    .nullable(),
);

const Relation = z.enum(['FATHER', 'MOTHER', 'OTHER']);
const StudentBody = z.object({
  name: z.string().trim().min(1, 'Full name is required').max(100),
  phone: Phone,
  /** the student's class (same school); null = not in a class yet */
  classId: z.number().int().positive().nullable().optional(),
  /** replaces the student's whole list: father, mother, others */
  guardians: z
    .array(
      z.object({
        relation: Relation,
        name: z.string().trim().min(1, 'Guardian: full name is required').max(100),
        phone: Phone,
      }),
    )
    .max(6)
    .default([]),
});
type Guardians = z.infer<typeof StudentBody>['guardians'];

const include = {
  guardians: { orderBy: { id: 'asc' as const }, include: { user: { select: accountSelect } } },
  class: { select: { id: true, name: true } },
  account: { select: accountSelect },
  _count: { select: { attendance: { where: { status: 'ABSENT' as const } }, exclusions: true } },
} satisfies Prisma.StudentInclude;

type Row = Prisma.StudentGetPayload<{ include: typeof include }>;

/** A student as the app sees it: accounts without anything secret, absence counts. */
const view = ({ guardians, account, _count, ...s }: Row) => ({
  ...s,
  account: accountView(account),
  guardians: guardians.map(({ user, ...g }) => ({ ...g, account: accountView(user) })),
  absences: _count.attendance,
  exclusions: _count.exclusions,
});

/** The class must belong to the student's school. */
const checkClass = async (db: Db, classId: number | null | undefined, schoolId: number) => {
  if (classId === null || classId === undefined) return;
  const target = await db.class.findUnique({ where: { id: classId }, select: { schoolId: true } });
  if (!target) throw notFound('Class');
  if (target.schoolId !== schoolId) throw conflict('That class belongs to a different school');
};

/** Parent accounts left with no child are removed. */
const dropOrphanParents = (tx: Prisma.TransactionClient | Db) =>
  tx.user.deleteMany({ where: { role: 'PARENT', guardianOf: { none: {} } } });

/**
 * Updates the guardians in place (matched by relation, in order), so a
 * parent's account stays linked when their name or phone changes.
 */
const saveGuardians = async (tx: Prisma.TransactionClient, studentId: number, guardians: Guardians) => {
  const current = await tx.studentGuardian.findMany({ where: { studentId }, orderBy: { id: 'asc' } });
  const left = [...current];
  for (const g of guardians) {
    const at = left.findIndex((c) => c.relation === g.relation);
    if (at >= 0) {
      const [match] = left.splice(at, 1);
      await tx.studentGuardian.update({ where: { id: match.id }, data: g });
    } else {
      await tx.studentGuardian.create({ data: { ...g, studentId } });
    }
  }
  if (left.length) {
    await tx.studentGuardian.deleteMany({ where: { id: { in: left.map((g) => g.id) } } });
    await dropOrphanParents(tx);
  }
};

const ListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(1000).default(50),
  search: z.string().trim().default(''),
  /** a class id, or "none" for students not in a class */
  classId: z.union([z.literal('none'), z.coerce.number().int().positive()]).optional(),
});

/** All the school's students: /schools/:schoolId/students */
export const schoolStudentRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('schoolId');

    app.get('/students', access({ school: r.school() }), async (request) => {
      const { schoolId } = Params.parse(request.params);
      const { page, pageSize, search, classId } = ListQuery.parse(request.query);
      const contains = { contains: search, mode: 'insensitive' as const };
      const where: Prisma.StudentWhereInput = {
        schoolId,
        ...(classId === 'none' ? { classId: null } : classId ? { classId } : {}),
        ...(search
          ? {
              OR: [
                { name: contains },
                { phone: contains },
                { guardians: { some: { OR: [{ name: contains }, { phone: contains }] } } },
              ],
            }
          : {}),
      };
      const [students, total] = await Promise.all([
        db.student.findMany({ where, include, orderBy: { name: 'asc' }, skip: (page - 1) * pageSize, take: pageSize }),
        db.student.count({ where }),
      ]);
      return { success: true, data: students.map(view), pagination: paginate(page, pageSize, total) };
    });

    app.post('/students', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = Params.parse(request.params);
      const { guardians, classId, ...data } = StudentBody.parse(request.body);
      await checkClass(db, classId, schoolId);
      const student = await db.student.create({
        data: { ...data, schoolId, classId: classId ?? null, guardians: { create: guardians } },
        include,
      });
      return reply.status(201).send({ success: true, data: view(student) });
    });
  };

/** Students of a class: /classes/:classId/students */
export const classStudentRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('classId');

    app.get('/classes/:classId/students', access({ school: r.class('classId') }), async (request) => {
      const { classId } = Params.parse(request.params);
      const students = await db.student.findMany({ where: { classId }, include, orderBy: { name: 'asc' } });
      return { success: true, data: students.map(view) };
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
      return reply.status(201).send({ success: true, data: view(student) });
    });
  };

const AccountBody = z.object({ login: Login.optional() });

/** /students/:id, its accounts, and the guardians' accounts */
export const studentItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    /** The student's page: contacts, accounts, absences and exclusions. */
    app.get('/students/:id', access({ school: r.student() }), async (request) => {
      const { id } = Params.parse(request.params);
      const lesson = {
        subject: { select: { id: true, name: true } },
        teacher: { select: { id: true, name: true } },
        class: { select: { id: true, name: true } },
      };
      const [student, attendance, exclusions, totals] = await Promise.all([
        db.student.findUnique({ where: { id }, include }),
        db.attendance.findMany({
          where: { studentId: id, status: { not: 'PRESENT' } },
          include: lesson,
          orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
        }),
        db.exclusion.findMany({ where: { studentId: id }, include: lesson, orderBy: [{ date: 'desc' }, { startTime: 'desc' }] }),
        db.attendance.groupBy({ by: ['status'], where: { studentId: id }, _count: true }),
      ]);
      if (!student) throw notFound('Student');
      const count = (status: string) => totals.find((t) => t.status === status)?._count ?? 0;
      return {
        success: true,
        data: {
          ...view(student),
          totals: { present: count('PRESENT'), absent: count('ABSENT'), late: count('LATE'), exclusions: exclusions.length },
          attendance,
          exclusions,
        },
      };
    });

    app.put('/students/:id', access({ school: r.student() }), async (request) => {
      const { id } = Params.parse(request.params);
      const { guardians, ...data } = StudentBody.parse(request.body);
      const current = await db.student.findUniqueOrThrow({ where: { id }, select: { schoolId: true } });
      await checkClass(db, data.classId, current.schoolId);
      const student = await db.$transaction(async (tx) => {
        await saveGuardians(tx, id, guardians);
        return tx.student.update({ where: { id }, data, include });
      });
      return { success: true, data: view(student) };
    });

    app.delete('/students/:id', access({ school: r.student() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.$transaction(async (tx) => {
        await tx.student.delete({ where: { id } });
        await dropOrphanParents(tx);
      });
      return { success: true };
    });

    // ── mobile accounts ──────────────────────────────────────────────────────
    // POST creates the account or gives it a new one-time password.

    app.post('/students/:id/account', access({ school: r.student() }), async (request) => {
      const { id } = Params.parse(request.params);
      const student = await db.student.findUniqueOrThrow({ where: { id } });
      const { login } = AccountBody.parse(request.body ?? {});
      const result = await createOrResetAccount(db, {
        schoolId: student.schoolId,
        name: student.name,
        role: 'STUDENT',
        owner: { studentId: id },
        login: login ?? suggestLogin(student.phone, student.name, id),
      });
      return { success: true, data: result };
    });

    app.delete('/students/:id/account', access({ school: r.student() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.user.deleteMany({ where: { studentId: id } });
      return { success: true };
    });

    app.post('/guardians/:id/account', access({ school: r.guardian() }), async (request) => {
      const { id } = Params.parse(request.params);
      const guardian = await db.studentGuardian.findUniqueOrThrow({ where: { id }, include: { student: true } });
      const { login } = AccountBody.parse(request.body ?? {});
      const result = await createOrResetAccount(db, {
        schoolId: guardian.student.schoolId,
        name: guardian.name,
        role: 'PARENT',
        owner: { guardianId: id },
        login: login ?? suggestLogin(guardian.phone, guardian.name, id),
      });
      return { success: true, data: result };
    });

    /** Unlinks this child; the parent's account goes once no child is left. */
    app.delete('/guardians/:id/account', access({ school: r.guardian() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.$transaction(async (tx) => {
        await tx.studentGuardian.update({ where: { id }, data: { userId: null } });
        await dropOrphanParents(tx);
      });
      return { success: true };
    });

    app.post('/teachers/:id/account', access({ school: r.teacher() }), async (request) => {
      const { id } = Params.parse(request.params);
      const teacher = await db.teacher.findUniqueOrThrow({ where: { id } });
      const { login } = AccountBody.parse(request.body ?? {});
      const result = await createOrResetAccount(db, {
        schoolId: teacher.schoolId,
        name: teacher.name,
        role: 'TEACHER',
        owner: { teacherId: id },
        login: login ?? (teacher.email?.toLowerCase() || suggestLogin(teacher.phone, teacher.name, id)),
      });
      return { success: true, data: result };
    });

    app.get('/teachers/:id/account', access({ school: r.teacher() }), async (request) => {
      const { id } = Params.parse(request.params);
      const user = await db.user.findUnique({ where: { teacherId: id }, select: accountSelect });
      return { success: true, data: accountView(user) };
    });

    app.delete('/teachers/:id/account', access({ school: r.teacher() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.user.deleteMany({ where: { teacherId: id } });
      return { success: true };
    });
  };
