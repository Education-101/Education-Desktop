import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import type { SchoolResolver } from './auth';
import { Id } from './validation';

type Owned = { schoolId: number } | null;

const param = (request: FastifyRequest, name: string) =>
  Id.parse((request.params as Record<string, unknown>)[name]);

/** `access.school` resolvers: which school does this request touch? */
export const resolvers = (db: Db) => {
  const select = { schoolId: true } as const;
  const teacher = (id: number): Promise<Owned> =>
    db.teacher.findUnique({ where: { id }, select });
  const subject = (id: number): Promise<Owned> =>
    db.subject.findUnique({ where: { id }, select });
  const level = (id: number): Promise<Owned> => db.level.findUnique({ where: { id }, select });
  const class_ = (id: number): Promise<Owned> => db.class.findUnique({ where: { id }, select });

  const fromParam =
    (name: string, find: (id: number) => Promise<Owned>): SchoolResolver =>
    async (request) =>
      (await find(param(request, name)))?.schoolId ?? null;

  return {
    /** /schools/:schoolId/... and /schools/:id */
    school: (name = 'schoolId'): SchoolResolver => async (request) => param(request, name),
    teacher: (name = 'id') => fromParam(name, teacher),
    subject: (name = 'id') => fromParam(name, subject),
    level: (name = 'id') => fromParam(name, level),
    class: (name = 'id') => fromParam(name, class_),

    classroom: (name = 'id') =>
      fromParam(name, (id) => db.classroom.findUnique({ where: { id }, select })),
    timeSlot: (name = 'id') =>
      fromParam(name, (id) => db.timeSlot.findUnique({ where: { id }, select })),
    student: (name = 'id') =>
      fromParam(name, (id) => db.student.findUnique({ where: { id }, select })),
    examSession: (name = 'id') =>
      fromParam(name, (id) => db.examSession.findUnique({ where: { id }, select })),
    attendance: (name = 'id') =>
      fromParam(name, (id) => db.attendance.findUnique({ where: { id }, select })),
    exclusion: (name = 'id') =>
      fromParam(name, (id) => db.exclusion.findUnique({ where: { id }, select })),
    equipmentReport: (name = 'id') =>
      fromParam(name, (id) => db.equipmentReport.findUnique({ where: { id }, select })),
    guardian: (name = 'id'): SchoolResolver => async (request) => {
      const guardian = await db.studentGuardian.findUnique({
        where: { id: param(request, name) },
        select: { student: { select } },
      });
      return guardian?.student.schoolId ?? null;
    },

    availability: (): SchoolResolver => async (request) => {
      const slot = await db.teacherAvailability.findUnique({
        where: { id: param(request, 'id') },
        select: { teacher: { select } },
      });
      return slot?.teacher.schoolId ?? null;
    },

    /** POST /teacher-classes — the body's teacher decides (the route checks the rest) */
    teacherInBody: (): SchoolResolver => async (request) => {
      const { teacherId } = z.object({ teacherId: Id }).parse(request.body);
      return (await teacher(teacherId))?.schoolId ?? null;
    },

    /** /teacher-classes/:teacherId/:classId/:subjectId — all three must share a school */
    assignmentKey: (): SchoolResolver => async (request) => {
      const owners = await Promise.all([
        teacher(param(request, 'teacherId')),
        class_(param(request, 'classId')),
        subject(param(request, 'subjectId')),
      ]);
      const ids = new Set(owners.map((o) => o?.schoolId ?? null));
      const [only] = ids;
      return ids.size === 1 ? (only ?? null) : null;
    },
  };
};

export type Resolvers = ReturnType<typeof resolvers>;
