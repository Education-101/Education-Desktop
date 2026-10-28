import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { badRequest, conflict, notFound } from '../lib/errors';
import { resolvers } from '../lib/resolvers';
import { idParams, SchoolParams } from '../lib/validation';
import { examDates, planExams } from '../exams/generate';
import { moveExam } from '../exams/move';
import { loadExamInput } from '../exams/load';

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM, e.g. 08:30');
const DateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-12-14');

const SessionBody = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(60),
    startDate: DateText,
    endDate: DateText,
    /** weekdays with exams, 0 = Monday */
    days: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one exam day').transform((d) => [...new Set(d)].sort()),
    sittings: z
      .array(z.object({ startTime: Time, endTime: Time }).refine((s) => s.endTime > s.startTime, 'A sitting must end after it starts'))
      .min(1, 'Add at least one sitting')
      .max(8),
    supervisorsPerRoom: z.number().int().min(0).max(5).default(1),
  })
  .refine((s) => s.endDate >= s.startDate, { message: 'The end date is before the start date', path: ['endDate'] })
  .refine((s) => (Date.parse(s.endDate) - Date.parse(s.startDate)) / 86400000 <= 90, {
    message: 'An exam session can last at most 90 days',
    path: ['endDate'],
  });

const sessionInclude = {
  sittings: { orderBy: { startTime: 'asc' as const }, select: { startTime: true, endTime: true } },
  _count: { select: { papers: true } },
};

const paperSelect = {
  id: true,
  date: true,
  startTime: true,
  endTime: true,
  level: { select: { id: true, levelNumber: true, branch: true } },
  class: { select: { id: true, name: true, studentCount: true } },
  subject: { select: { id: true, name: true } },
  classroom: { select: { id: true, name: true, code: true } },
  supervisors: { select: { teacher: { select: { id: true, name: true } } } },
} as const;

/** The saved exam timetable, with whether each subject is main for its level. */
const timetableOf = async (db: Db, sessionId: number) => {
  const papers = await db.examPaper.findMany({
    where: { sessionId },
    select: paperSelect,
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  });
  const main = await db.levelSubject.findMany({
    where: { isMain: true, levelId: { in: [...new Set(papers.map((p) => p.level.id))] } },
    select: { levelId: true, subjectId: true },
  });
  const isMain = new Set(main.map((m) => `${m.levelId}:${m.subjectId}`));
  return papers.map(({ supervisors, ...p }) => ({
    ...p,
    isMain: isMain.has(`${p.level.id}:${p.subject.id}`),
    supervisors: supervisors.map((s) => s.teacher),
  }));
};

/** /schools/:schoolId/exam-sessions */
export const examSessionCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);

    app.get('/exam-sessions', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const sessions = await db.examSession.findMany({
        where: { schoolId },
        include: sessionInclude,
        orderBy: { startDate: 'asc' },
      });
      return { success: true, data: sessions };
    });

    app.post('/exam-sessions', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { sittings, ...data } = SessionBody.parse(request.body);
      if (await db.examSession.findFirst({ where: { schoolId, name: data.name } })) {
        throw conflict(`There is already an exam session called ${data.name}`);
      }
      const session = await db.examSession.create({
        data: { ...data, schoolId, sittings: { create: sittings } },
        include: sessionInclude,
      });
      return reply.status(201).send({ success: true, data: session });
    });
  };

/** /exam-sessions/:id */
export const examSessionItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    app.put('/exam-sessions/:id', access({ school: r.examSession() }), async (request) => {
      const { id } = Params.parse(request.params);
      const { sittings, ...data } = SessionBody.parse(request.body);
      const current = await db.examSession.findUniqueOrThrow({ where: { id } });
      const clash = await db.examSession.findFirst({ where: { schoolId: current.schoolId, name: data.name, NOT: { id } } });
      if (clash) throw conflict(`There is already an exam session called ${data.name}`);
      const session = await db.$transaction(async (tx) => {
        await tx.examSitting.deleteMany({ where: { sessionId: id } });
        return tx.examSession.update({
          where: { id },
          data: { ...data, sittings: { create: sittings } },
          include: sessionInclude,
        });
      });
      return { success: true, data: session };
    });

    app.delete('/exam-sessions/:id', access({ school: r.examSession() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.examSession.delete({ where: { id } });
      return { success: true };
    });

    app.get('/exam-sessions/:id/timetable', access({ school: r.examSession() }), async (request) => {
      const { id } = Params.parse(request.params);
      const session = await db.examSession.findUnique({ where: { id }, include: sessionInclude });
      if (!session) throw notFound('Exam session');
      return { success: true, data: { session, papers: await timetableOf(db, id) } };
    });

    /**
     * Move a level's exam to another day / sitting (drag and drop). If the level
     * already has an exam there, the two swap. Rooms and supervisors follow.
     */
    app.post('/exam-sessions/:id/move', access({ school: r.examSession() }), async (request) => {
      const { id } = Params.parse(request.params);
      const move = z
        .object({ levelId: z.number().int().positive(), subjectId: z.number().int().positive(), date: DateText, startTime: Time })
        .parse(request.body);
      const session = await db.examSession.findUnique({ where: { id }, include: { sittings: true } });
      if (!session) throw notFound('Exam session');
      const [papers, rooms, teachers, levels, subjects] = await Promise.all([
        db.examPaper.findMany({
          where: { sessionId: id },
          include: { supervisors: { select: { teacherId: true } }, class: { select: { name: true, studentCount: true } } },
        }),
        db.classroom.findMany({ where: { schoolId: session.schoolId }, select: { id: true, capacity: true, labs: true } }),
        db.teacher.findMany({
          where: { schoolId: session.schoolId, NOT: { status: 'Inactive' } },
          select: { id: true, availability: { select: { dayOfWeek: true, startTime: true, endTime: true } } },
        }),
        db.level.findMany({ where: { schoolId: session.schoolId }, select: { id: true, levelNumber: true, branch: true } }),
        db.subject.findMany({ where: { schoolId: session.schoolId }, select: { id: true, name: true } }),
      ]);
      const levelName = new Map(levels.map((l) => [l.id, `Level ${l.levelNumber}${l.branch ? ` – ${l.branch}` : ''}`]));
      const subjectName = new Map(subjects.map((s) => [s.id, s.name]));
      const className = new Map(papers.map((p) => [p.classId, p.class.name]));

      const result = moveExam(
        {
          dates: examDates(session.startDate, session.endDate, session.days),
          sittings: session.sittings,
          papers: papers.map((p) => ({
            id: p.id,
            levelId: p.levelId,
            classId: p.classId,
            subjectId: p.subjectId,
            date: p.date,
            startTime: p.startTime,
            endTime: p.endTime,
            classroomId: p.classroomId,
            supervisorIds: p.supervisors.map((s) => s.teacherId),
          })),
          classSize: new Map(papers.map((p) => [p.classId, p.class.studentCount])),
          rooms: rooms.map(({ labs, ...room }) => ({ ...room, isLab: labs.length > 0 })),
          teachers,
          supervisorsPerRoom: session.supervisorsPerRoom,
          names: {
            level: (levelId) => levelName.get(levelId) ?? 'This level',
            subject: (subjectId) => subjectName.get(subjectId) ?? 'exam',
            class: (classId) => className.get(classId) ?? 'a class',
          },
        },
        move,
      );
      if (!result.ok) throw conflict(result.error);

      await db.$transaction(async (tx) => {
        for (const p of result.papers) {
          await tx.examPaper.update({
            where: { id: p.id },
            data: { date: p.date, startTime: p.startTime, endTime: p.endTime, classroomId: p.classroomId },
          });
          await tx.examSupervisor.deleteMany({ where: { paperId: p.id } });
        }
        await tx.examSupervisor.createMany({
          data: result.papers.flatMap((p) => p.supervisorIds.map((teacherId) => ({ paperId: p.id, teacherId }))),
        });
      });
      return {
        success: true,
        data: {
          papers: await timetableOf(db, id),
          swappedWith: result.swappedWith === null ? null : (subjectName.get(result.swappedWith) ?? null),
        },
      };
    });

    /** Plan the session's exams and replace the saved exam timetable. */
    app.post('/exam-sessions/:id/generate', access({ school: r.examSession() }), async (request) => {
      const { id } = Params.parse(request.params);
      const input = await loadExamInput(db, id);
      if (input.dates.length === 0) throw badRequest('No exam days: check the dates and the weekdays');
      if (!input.levels.some((l) => l.classes.length && l.subjects.length)) {
        throw badRequest('There is nothing to examine yet: add classes and give their levels subjects');
      }
      const plan = planExams(input);
      const generatedAt = new Date();
      await db.$transaction(async (tx) => {
        await tx.examPaper.deleteMany({ where: { sessionId: id } });
        const papers = plan.exams.flatMap((exam) =>
          exam.papers.map((paper) => ({ exam, paper })),
        );
        const created = await tx.examPaper.createManyAndReturn({
          data: papers.map(({ exam, paper }) => ({
            sessionId: id,
            levelId: exam.levelId,
            classId: paper.classId,
            subjectId: exam.subjectId,
            date: exam.date,
            startTime: exam.startTime,
            endTime: exam.endTime,
            classroomId: paper.roomId,
          })),
          select: { id: true, classId: true, subjectId: true },
        });
        // one paper per class × subject in a session
        const paperId = new Map(created.map((p) => [`${p.classId}:${p.subjectId}`, p.id]));
        await tx.examSupervisor.createMany({
          data: papers.flatMap(({ exam, paper }) =>
            paper.supervisorIds.map((teacherId) => ({
              paperId: paperId.get(`${paper.classId}:${exam.subjectId}`)!,
              teacherId,
            })),
          ),
        });
        await tx.examSession.update({ where: { id }, data: { generatedAt } });
      });
      const session = await db.examSession.findUnique({ where: { id }, include: sessionInclude });
      return {
        success: true,
        data: { session, papers: await timetableOf(db, id), unplaced: plan.unplaced, stats: plan.stats },
      };
    });
  };
