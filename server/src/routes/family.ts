import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access, type AuthUser } from '../lib/auth';
import { HttpError } from '../lib/errors';
import { langOf } from '../lib/i18n';
import { idParams } from '../lib/validation';
import { mondayOf, today, weekOf } from '../lib/weeks';

/**
 * The student / parent app: a student sees themself, a parent each of their
 * children. Every route checks the student is one of the caller's.
 */

const family = access({ roles: ['STUDENT', 'PARENT'] });
const anyApp = access({ roles: ['STUDENT', 'PARENT', 'TEACHER'] });
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-12-14');

/** The students this account may see. */
export const studentsOf = async (db: Db, user: AuthUser): Promise<number[]> => {
  if (user.role === 'STUDENT') return user.studentId ? [user.studentId] : [];
  if (user.role === 'PARENT') {
    const links = await db.studentGuardian.findMany({ where: { userId: user.id }, select: { studentId: true } });
    return [...new Set(links.map((l) => l.studentId))];
  }
  return [];
};

const lesson = {
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, name: true } },
} as const;

export const familyRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const Params = idParams('id');

    /** Throws unless the student is the caller or one of their children. */
    const ownStudent = async (request: { user: AuthUser | null; params: unknown }) => {
      const { id } = Params.parse(request.params);
      if (!(await studentsOf(db, request.user as AuthUser)).includes(id)) {
        throw new HttpError(403, 'This student is not one of yours');
      }
      return id;
    };

    /** Who the app shows: the student, or each child of the parent. */
    app.get('/me/children', family, async (request) => {
      const ids = await studentsOf(db, request.user as AuthUser);
      const students = await db.student.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          name: true,
          class: { select: { id: true, name: true } },
          school: { select: { id: true, name: true } },
        },
        orderBy: { name: 'asc' },
      });
      return { success: true, data: students };
    });

    /**
     * The class's lessons for the week of `date` (default today): only the
     * lessons of that week (A or B), with times, teacher and room.
     */
    app.get('/me/students/:id/timetable', family, async (request) => {
      const id = await ownStudent(request);
      const { date } = z.object({ date: Day.optional() }).parse(request.query);
      const day = date ?? today();
      const student = await db.student.findUniqueOrThrow({
        where: { id },
        select: { classId: true, schoolId: true, school: { select: { timetablePublishedAt: true, yearStart: true } } },
      });
      // the school's first week is week A
      const week = weekOf(day, student.school.yearStart);
      // nothing until the school publishes its timetable from the desktop app
      const published = student.school.timetablePublishedAt !== null;
      const [slots, entries] = await Promise.all([
        db.timeSlot.findMany({
          where: { schoolId: student.schoolId },
          select: { dayOfWeek: true, startTime: true, endTime: true },
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        }),
        student.classId && published
          ? db.timetable.findMany({
              where: { classId: student.classId, week: { in: ['EVERY', week] } },
              select: {
                id: true,
                dayOfWeek: true,
                week: true,
                timeSlot: { select: { startTime: true, endTime: true } },
                ...lesson,
                classroom: { select: { id: true, name: true, code: true } },
              },
            })
          : Promise.resolve([]),
      ]);
      const lessons = entries
        .map(({ timeSlot, ...e }) => ({ ...e, startTime: timeSlot.startTime, endTime: timeSlot.endTime }))
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
      return {
        success: true,
        data: {
          monday: mondayOf(day),
          week,
          published,
          days: [...new Set(slots.map((s) => s.dayOfWeek))],
          lessons,
        },
      };
    });

    /** Absences, late arrivals and times sent out of class, newest first. */
    app.get('/me/students/:id/attendance', family, async (request) => {
      const id = await ownStudent(request);
      const newest = [{ date: 'desc' as const }, { startTime: 'desc' as const }];
      const [marks, exclusions, totals] = await Promise.all([
        db.attendance.findMany({
          where: { studentId: id, status: { not: 'PRESENT' } },
          select: { id: true, date: true, startTime: true, endTime: true, status: true, note: true, ...lesson },
          orderBy: newest,
        }),
        db.exclusion.findMany({
          where: { studentId: id },
          // the teacher's note is for the school only; the reason is what the family sees
          select: { id: true, date: true, startTime: true, endTime: true, reason: true, ...lesson },
          orderBy: newest,
        }),
        db.attendance.groupBy({ by: ['status'], where: { studentId: id }, _count: true }),
      ]);
      const count = (status: string) => totals.find((t) => t.status === status)?._count ?? 0;
      return {
        success: true,
        data: {
          totals: { present: count('PRESENT'), absent: count('ABSENT'), late: count('LATE'), exclusions: exclusions.length },
          attendance: marks,
          exclusions,
        },
      };
    });

    // ── notifications (every mobile app) ─────────────────────────────────────

    app.get('/me/notifications', anyApp, async (request) => {
      const userId = (request.user as AuthUser).id;
      const [items, unread] = await Promise.all([
        db.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }),
        db.notification.count({ where: { userId, readAt: null } }),
      ]);
      return { success: true, data: { items, unread } };
    });

    /** Marks the given notifications (default: all) as read. */
    app.post('/me/notifications/read', anyApp, async (request) => {
      const { ids } = z.object({ ids: z.array(z.number().int().positive()).max(500).optional() }).parse(request.body ?? {});
      await db.notification.updateMany({
        where: { userId: (request.user as AuthUser).id, readAt: null, ...(ids ? { id: { in: ids } } : {}) },
        data: { readAt: new Date() },
      });
      return { success: true };
    });

    /** This phone's Expo push token, and the app's language for the texts. */
    app.post('/me/push-token', anyApp, async (request) => {
      const { token } = z.object({ token: z.string().trim().min(10).max(300) }).parse(request.body);
      const lang = langOf(request.headers['accept-language']);
      const userId = (request.user as AuthUser).id;
      // a phone belongs to whoever signed in last
      await db.pushToken.upsert({ where: { token }, create: { token, userId, lang }, update: { userId, lang } });
      return { success: true };
    });

    /** Signing out: this phone gets no more notifications. */
    app.delete('/me/push-token', anyApp, async (request) => {
      const { token } = z.object({ token: z.string().trim().min(1).max(300) }).parse(request.body ?? {});
      await db.pushToken.deleteMany({ where: { token, userId: (request.user as AuthUser).id } });
      return { success: true };
    });
  };
