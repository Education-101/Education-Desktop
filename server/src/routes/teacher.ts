import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access, type AuthUser } from '../lib/auth';
import { badRequest, HttpError, notFound } from '../lib/errors';
import { attendanceNotice, exclusionNotice, notify, parentAccounts } from '../lib/notify';
import { idParams, optionalText } from '../lib/validation';
import { today, weekdayOf, weekOf } from '../lib/weeks';

/**
 * The teacher app: the teacher's lessons of a day, the students of a lesson,
 * attendance and sending a student out (on the day itself, own lessons only),
 * and reports of broken equipment.
 */

const teacherOnly = access({ roles: ['TEACHER'] });
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-12-14');
/** a photo of the broken equipment: a JPEG or PNG data URL, at most ~1.5 MB */
const Photo = z
  .string()
  .max(2_000_000, 'Photo: too large')
  .regex(/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/, 'Photo: send a JPEG or PNG image')
  .nullish();

const forbidden = (message: string) => new HttpError(403, message);

/** Whether the teacher's school has published its timetable to the apps, and its first day (week A). */
const schoolYear = async (db: Db, schoolId: number) => {
  const s = await db.school.findUnique({ where: { id: schoolId }, select: { timetablePublishedAt: true, yearStart: true } });
  return { published: s?.timetablePublishedAt != null, yearStart: s?.yearStart ?? null };
};

const teacherOf = (request: { user: AuthUser | null }) => {
  const user = request.user as AuthUser;
  if (!user.teacherId || !user.schoolId) throw forbidden('This account cannot do this');
  return { teacherId: user.teacherId, schoolId: user.schoolId };
};

const lessonSelect = {
  id: true,
  dayOfWeek: true,
  week: true,
  teacherId: true,
  schoolId: true,
  timeSlot: { select: { startTime: true, endTime: true } },
  class: { select: { id: true, name: true } },
  subject: { select: { id: true, name: true } },
  classroom: { select: { id: true, name: true, code: true } },
} as const;

export const teacherRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const Params = idParams('id');

    /**
     * One of the teacher's lessons on a date: the timetable entry must be
     * theirs, on that weekday, and in that week (A or B).
     */
    const ownLesson = async (request: { user: AuthUser | null; params: unknown }, date: string) => {
      const { teacherId, schoolId } = teacherOf(request);
      const { id } = Params.parse(request.params);
      const year = await schoolYear(db, schoolId);
      if (!year.published) throw new HttpError(409, 'The school has not published the timetable yet');
      const lesson = await db.timetable.findUnique({ where: { id }, select: lessonSelect });
      if (!lesson) throw notFound('Lesson');
      if (lesson.teacherId !== teacherId) throw forbidden('This is not one of your lessons');
      if (lesson.dayOfWeek !== weekdayOf(date) || (lesson.week !== 'EVERY' && lesson.week !== weekOf(date, year.yearStart))) {
        throw badRequest('This lesson does not take place on that day');
      }
      return lesson;
    };

    /** Marking is for the day itself: not before, and not later (the school corrects). */
    const onlyToday = (date: string) => {
      if (date !== today()) throw badRequest('Attendance is taken on the day of the lesson');
    };

    /** The teacher's lessons on a date (default today), in order, with what was recorded. */
    app.get('/teacher/day', teacherOnly, async (request) => {
      const { teacherId, schoolId } = teacherOf(request);
      const { date } = z.object({ date: Day.optional() }).parse(request.query);
      const day = date ?? today();
      // nothing until the school publishes its timetable from the desktop app
      const { published, yearStart } = await schoolYear(db, schoolId);
      const week = weekOf(day, yearStart); // the school's first week is week A
      const lessons = published
        ? await db.timetable.findMany({
            where: { teacherId, dayOfWeek: weekdayOf(day), week: { in: ['EVERY', week] } },
            select: lessonSelect,
          })
        : [];
      lessons.sort((a, b) => a.timeSlot.startTime.localeCompare(b.timeSlot.startTime));
      const classIds = [...new Set(lessons.map((l) => l.class.id))];
      const [marks, students] = await Promise.all([
        db.attendance.groupBy({ by: ['classId', 'startTime', 'status'], where: { teacherId, date: day }, _count: true }),
        db.student.groupBy({ by: ['classId'], where: { classId: { in: classIds } }, _count: true }),
      ]);
      return {
        success: true,
        data: {
          date: day,
          week,
          isToday: day === today(),
          published,
          lessons: lessons.map(({ timeSlot, teacherId: _t, schoolId: _s, ...l }) => {
            const mine = marks.filter((m) => m.classId === l.class.id && m.startTime === timeSlot.startTime);
            const count = (status: string) => mine.find((m) => m.status === status)?._count ?? 0;
            return {
              ...l,
              startTime: timeSlot.startTime,
              endTime: timeSlot.endTime,
              students: students.find((s) => s.classId === l.class.id)?._count ?? 0,
              taken: mine.length > 0,
              absent: count('ABSENT'),
              late: count('LATE'),
            };
          }),
        },
      };
    });

    /** A lesson on a date: its class's students with their mark and whether they were sent out. */
    app.get('/teacher/lessons/:id', teacherOnly, async (request) => {
      const { date } = z.object({ date: Day.optional() }).parse(request.query);
      const day = date ?? today();
      const lesson = await ownLesson(request, day);
      const { startTime, endTime } = lesson.timeSlot;
      const students = await db.student.findMany({
        where: { classId: lesson.class.id },
        select: {
          id: true,
          name: true,
          attendance: { where: { date: day, startTime }, select: { status: true, note: true } },
          exclusions: { where: { date: day, startTime }, select: { id: true, reason: true } },
        },
        orderBy: { name: 'asc' },
      });
      const { timeSlot: _ts, teacherId: _t, schoolId: _s, ...rest } = lesson;
      return {
        success: true,
        data: {
          ...rest,
          date: day,
          startTime,
          endTime,
          canMark: day === today(),
          taken: students.some((s) => s.attendance.length > 0),
          students: students.map(({ attendance, exclusions, ...s }) => ({
            ...s,
            status: attendance[0]?.status ?? null,
            note: attendance[0]?.note ?? null,
            exclusion: exclusions[0] ?? null,
          })),
        },
      };
    });

    /**
     * Saves the lesson's attendance. Parents (and the student) are told about
     * a new absence or late arrival; a mark changed back to present tells no one.
     */
    app.put('/teacher/lessons/:id/attendance', teacherOnly, async (request) => {
      const { date, marks } = z
        .object({
          date: Day,
          marks: z
            .array(z.object({ studentId: z.number().int().positive(), status: z.enum(['PRESENT', 'ABSENT', 'LATE']) }))
            .min(1)
            .max(200),
        })
        .parse(request.body);
      onlyToday(date);
      const lesson = await ownLesson(request, date);
      const { startTime, endTime } = lesson.timeSlot;
      const inClass = await db.student.findMany({ where: { classId: lesson.class.id }, select: { id: true, name: true } });
      const names = new Map(inClass.map((s) => [s.id, s.name]));
      if (marks.some((m) => !names.has(m.studentId))) throw badRequest('A student is not in this class');

      const before = await db.attendance.findMany({ where: { studentId: { in: marks.map((m) => m.studentId) }, date, startTime } });
      const was = new Map(before.map((b) => [b.studentId, b.status]));
      await db.$transaction(
        marks.map((m) =>
          db.attendance.upsert({
            where: { studentId_date_startTime: { studentId: m.studentId, date, startTime } },
            create: {
              schoolId: lesson.schoolId,
              studentId: m.studentId,
              classId: lesson.class.id,
              subjectId: lesson.subject.id,
              teacherId: lesson.teacherId,
              date,
              startTime,
              endTime,
              status: m.status,
            },
            update: { status: m.status, classId: lesson.class.id, subjectId: lesson.subject.id, teacherId: lesson.teacherId, endTime },
          }),
        ),
      );

      const lessonInfo = { subject: lesson.subject.name, date, startTime, endTime };
      for (const m of marks) {
        if (m.status === 'PRESENT' || was.get(m.studentId) === m.status) continue;
        const student = await db.user.findUnique({ where: { studentId: m.studentId }, select: { id: true } });
        await notify(db, [...(await parentAccounts(db, m.studentId)), student?.id], attendanceNotice(m.studentId, names.get(m.studentId)!, m.status, lessonInfo));
      }
      const count = (s: string) => marks.filter((m) => m.status === s).length;
      return { success: true, data: { present: count('PRESENT'), absent: count('ABSENT'), late: count('LATE') } };
    });

    /** Sends a student out of the lesson, with the reason; the parents are told. */
    app.post('/teacher/lessons/:id/exclusions', teacherOnly, async (request, reply) => {
      const { date, studentId, reason, note } = z
        .object({
          date: Day,
          studentId: z.number().int().positive(),
          reason: z.string().trim().min(3, 'Write the reason (at least 3 characters)').max(500),
          note: optionalText.pipe(z.string().max(1000).nullable()),
        })
        .parse(request.body);
      onlyToday(date);
      const lesson = await ownLesson(request, date);
      const student = await db.student.findUnique({ where: { id: studentId }, select: { classId: true, name: true, account: { select: { id: true } } } });
      if (!student || student.classId !== lesson.class.id) throw badRequest('A student is not in this class');
      const { startTime, endTime } = lesson.timeSlot;
      const exclusion = await db.exclusion.create({
        data: {
          schoolId: lesson.schoolId,
          studentId,
          classId: lesson.class.id,
          subjectId: lesson.subject.id,
          teacherId: lesson.teacherId,
          date,
          startTime,
          endTime,
          reason,
          note,
        },
      });
      await notify(
        db,
        [...(await parentAccounts(db, studentId)), student.account?.id],
        exclusionNotice(studentId, student.name, reason, { subject: lesson.subject.name, date, startTime, endTime }),
      );
      return reply.status(201).send({ success: true, data: exclusion });
    });

    // ── equipment ─────────────────────────────────────────────────────────────

    /** The school's rooms and what each has, to say what is broken. */
    app.get('/teacher/rooms', teacherOnly, async (request) => {
      const { schoolId } = teacherOf(request);
      const rooms = await db.classroom.findMany({
        where: { schoolId },
        select: { id: true, name: true, code: true, equipment: { select: { name: true, quantity: true }, orderBy: { name: 'asc' } } },
        orderBy: { name: 'asc' },
      });
      return { success: true, data: rooms };
    });

    app.get('/teacher/reports', teacherOnly, async (request) => {
      const { teacherId } = teacherOf(request);
      const reports = await db.equipmentReport.findMany({
        where: { teacherId },
        select: {
          id: true,
          equipment: true,
          description: true,
          status: true,
          reply: true,
          createdAt: true,
          updatedAt: true,
          photo: true,
          classroom: { select: { id: true, name: true, code: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return { success: true, data: reports.map(({ photo, ...r }) => ({ ...r, hasPhoto: photo !== null })) };
    });

    app.post('/teacher/reports', { ...teacherOnly, bodyLimit: 3_000_000 }, async (request, reply) => {
      const { schoolId, teacherId } = teacherOf(request);
      const { classroomId, equipment, description, photo } = z
        .object({
          classroomId: z.number().int().positive(),
          equipment: z.string().trim().min(1, 'Choose the equipment').max(100),
          description: z.string().trim().min(3, 'Describe the problem (at least 3 characters)').max(1000),
          photo: Photo,
        })
        .parse(request.body);
      const room = await db.classroom.findUnique({ where: { id: classroomId }, select: { schoolId: true } });
      if (!room || room.schoolId !== schoolId) throw notFound('Room');
      const report = await db.equipmentReport.create({
        data: { schoolId, classroomId, teacherId, equipment, description, photo: photo ?? null },
        select: { id: true, equipment: true, description: true, status: true, createdAt: true },
      });
      return reply.status(201).send({ success: true, data: report });
    });
  };
