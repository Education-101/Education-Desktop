import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import type { Prisma } from '../../generated/prisma/client';
import { access } from '../lib/auth';
import { notFound } from '../lib/errors';
import { notify } from '../lib/notify';
import { resolvers } from '../lib/resolvers';
import { idParams, optionalText, paginate } from '../lib/validation';
import { mondayOf, semesterOf, today, weekOf } from '../lib/weeks';

/**
 * What the admins see of class life: absences, students sent out of class,
 * and broken equipment reported by teachers. (Teachers record them from the
 * teacher app.)
 */

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-12-14');
const Filters = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(50),
  classId: z.coerce.number().int().positive().optional(),
  teacherId: z.coerce.number().int().positive().optional(),
  studentId: z.coerce.number().int().positive().optional(),
  from: Day.optional(),
  to: Day.optional(),
});

const lesson = {
  student: { select: { id: true, name: true } },
  class: { select: { id: true, name: true } },
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, name: true } },
} as const;

const where = (schoolId: number, f: z.infer<typeof Filters>) => ({
  schoolId,
  ...(f.classId ? { classId: f.classId } : {}),
  ...(f.teacherId ? { teacherId: f.teacherId } : {}),
  ...(f.studentId ? { studentId: f.studentId } : {}),
  ...(f.from || f.to ? { date: { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lte: f.to } : {}) } } : {}),
});

const newest = [{ date: 'desc' as const }, { startTime: 'desc' as const }];

const reportInclude = {
  classroom: { select: { id: true, name: true, code: true } },
  teacher: { select: { id: true, name: true } },
} as const;
/** Lists leave the photo out (it can be large) and say whether there is one. */
const withoutPhoto = <T extends { photo: string | null }>({ photo, ...r }: T) => ({ ...r, hasPhoto: photo !== null });

const STATUS_TITLE = {
  OPEN: 'Your report was reopened',
  IN_PROGRESS: 'Your report is being handled',
  FIXED: 'Your report is fixed',
} as const;

/** /schools/:schoolId/... */
export const classLifeCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('schoolId');
    const school = access({ school: r.school() });

    /** Absences and late arrivals (status=ABSENT|LATE), or both. */
    app.get('/attendance', school, async (request) => {
      const { schoolId } = Params.parse(request.params);
      const f = Filters.extend({ status: z.enum(['ABSENT', 'LATE', 'PRESENT']).optional() }).parse(request.query);
      const filter: Prisma.AttendanceWhereInput = {
        ...where(schoolId, f),
        status: f.status ?? { not: 'PRESENT' },
      };
      const [items, total] = await Promise.all([
        db.attendance.findMany({ where: filter, include: lesson, orderBy: newest, skip: (f.page - 1) * f.pageSize, take: f.pageSize }),
        db.attendance.count({ where: filter }),
      ]);
      return { success: true, data: items, pagination: paginate(f.page, f.pageSize, total) };
    });

    /**
     * One week of a class, day by day: each lesson of its timetable (the A or
     * B week as it falls), with every student's mark and who was sent out.
     * Lessons that were marked but are no longer in the timetable (it was
     * generated again since) still show, from what was saved.
     */
    app.get('/attendance/class-week', school, async (request) => {
      const { schoolId } = Params.parse(request.params);
      const q = z.object({ classId: z.coerce.number().int().positive(), date: Day.optional() }).parse(request.query);
      const [schoolRow, cls] = await Promise.all([
        db.school.findUnique({ where: { id: schoolId }, select: { yearStart: true, semester2Start: true, yearEnd: true, timetablePublishedAt: true } }),
        db.class.findFirst({ where: { id: q.classId, schoolId }, select: { id: true, name: true } }),
      ]);
      if (!schoolRow || !cls) throw notFound('Class');

      const monday = mondayOf(q.date ?? today());
      const dates = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${monday}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() + i);
        return d.toISOString().slice(0, 10);
      });
      const week = weekOf(monday, schoolRow.yearStart);
      const person = { select: { id: true, name: true } } as const;

      const [lessons, marks, exclusions] = await Promise.all([
        db.timetable.findMany({
          where: { schoolId, classId: cls.id, week: { in: ['EVERY', week] } },
          select: {
            id: true,
            dayOfWeek: true,
            timeSlot: { select: { startTime: true, endTime: true } },
            subject: person,
            teacher: person,
            classroom: { select: { id: true, name: true, code: true } },
          },
        }),
        db.attendance.findMany({
          where: { schoolId, classId: cls.id, date: { gte: dates[0], lte: dates[6] } },
          select: { id: true, studentId: true, date: true, startTime: true, endTime: true, status: true, note: true, subject: person, teacher: person },
        }),
        db.exclusion.findMany({
          where: { schoolId, classId: cls.id, date: { gte: dates[0], lte: dates[6] } },
          select: { id: true, studentId: true, date: true, startTime: true, endTime: true, reason: true, subject: person, teacher: person },
        }),
      ]);
      const ids = new Set([...marks, ...exclusions].map((m) => m.studentId));
      const students = await db.student.findMany({
        where: { schoolId, OR: [{ classId: cls.id }, { id: { in: [...ids] } }] },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      });

      const days = dates.map((date, weekday) => {
        type Slot = {
          timetableId: number | null;
          startTime: string;
          endTime: string;
          subject: { id: number; name: string } | null;
          teacher: { id: number; name: string } | null;
          classroom: { id: number; name: string; code: string | null } | null;
        };
        const slots = new Map<string, Slot>();
        for (const l of lessons.filter((l) => l.dayOfWeek === weekday)) {
          slots.set(l.timeSlot.startTime, {
            timetableId: l.id,
            startTime: l.timeSlot.startTime,
            endTime: l.timeSlot.endTime,
            subject: l.subject,
            teacher: l.teacher,
            classroom: l.classroom,
          });
        }
        const dayMarks = marks.filter((m) => m.date === date);
        const dayExclusions = exclusions.filter((e) => e.date === date);
        // marked, but not (or no longer) in the timetable at that time
        for (const m of [...dayMarks, ...dayExclusions]) {
          if (!slots.has(m.startTime)) {
            slots.set(m.startTime, { timetableId: null, startTime: m.startTime, endTime: m.endTime, subject: m.subject, teacher: m.teacher, classroom: null });
          }
        }
        const dayLessons = [...slots.values()]
          .sort((a, b) => a.startTime.localeCompare(b.startTime))
          .map((slot) => {
            const lessonMarks = dayMarks.filter((m) => m.startTime === slot.startTime);
            const lessonExclusions = dayExclusions.filter((e) => e.startTime === slot.startTime);
            const count = (s: string) => lessonMarks.filter((m) => m.status === s).length;
            return {
              ...slot,
              taken: lessonMarks.length > 0,
              present: count('PRESENT'),
              absent: count('ABSENT'),
              late: count('LATE'),
              sentOut: lessonExclusions.length,
              students: students.map((s) => {
                const m = lessonMarks.find((x) => x.studentId === s.id);
                const e = lessonExclusions.find((x) => x.studentId === s.id);
                return {
                  id: s.id,
                  name: s.name,
                  mark: m ? { id: m.id, status: m.status, note: m.note } : null,
                  sentOut: e ? { id: e.id, reason: e.reason } : null,
                };
              }),
            };
          });
        return {
          date,
          weekday,
          inYear: (!schoolRow.yearStart || date >= schoolRow.yearStart) && (!schoolRow.yearEnd || date <= schoolRow.yearEnd),
          lessons: dayLessons,
        };
      });

      return {
        success: true,
        data: {
          class: cls,
          monday,
          week,
          semester: semesterOf(monday < (schoolRow.yearStart ?? monday) ? schoolRow.yearStart! : monday, schoolRow),
          today: today(),
          published: schoolRow.timetablePublishedAt != null,
          yearStart: schoolRow.yearStart,
          yearEnd: schoolRow.yearEnd,
          // Sunday only when something happened on it
          days: days.filter((d) => d.weekday < 6 || d.lessons.length > 0),
        },
      };
    });

    /**
     * A class's register for the school year: for every student and every
     * school week, how many lessons they were present, absent or late, and how
     * often sent out. The year runs from the school's first to last day (or,
     * without them, from the first mark to today).
     */
    app.get('/attendance/register', school, async (request) => {
      const { schoolId } = Params.parse(request.params);
      const { classId } = z.object({ classId: z.coerce.number().int().positive() }).parse(request.query);
      const [schoolRow, cls] = await Promise.all([
        db.school.findUnique({ where: { id: schoolId }, select: { yearStart: true, semester2Start: true, yearEnd: true } }),
        db.class.findFirst({ where: { id: classId, schoolId }, select: { id: true, name: true } }),
      ]);
      if (!schoolRow || !cls) throw notFound('Class');

      const [marks, exclusions] = await Promise.all([
        db.attendance.findMany({ where: { schoolId, classId }, select: { studentId: true, date: true, status: true } }),
        db.exclusion.findMany({ where: { schoolId, classId }, select: { studentId: true, date: true } }),
      ]);
      // the class's students now, plus anyone marked in it before moving class
      const ids = new Set([...marks, ...exclusions].map((m) => m.studentId));
      const students = await db.student.findMany({
        where: { schoolId, OR: [{ classId }, { id: { in: [...ids] } }] },
        select: { id: true, name: true, classId: true },
        orderBy: { name: 'asc' },
      });

      const dates = [...marks, ...exclusions].map((m) => m.date).sort();
      const from = schoolRow.yearStart ?? dates[0] ?? today();
      const to = schoolRow.yearEnd ?? (dates.length && dates[dates.length - 1] > today() ? dates[dates.length - 1] : today());
      const weeks: { monday: string; week: 'A' | 'B'; semester: number | null }[] = [];
      for (let d = mondayOf(from); d <= to; ) {
        weeks.push({ monday: d, week: weekOf(d, schoolRow.yearStart), semester: semesterOf(d < from ? from : d, schoolRow) });
        const next = new Date(`${d}T00:00:00Z`);
        next.setUTCDate(next.getUTCDate() + 7);
        d = next.toISOString().slice(0, 10);
      }

      type Count = { present: number; absent: number; late: number; sentOut: number };
      const empty = (): Count => ({ present: 0, absent: 0, late: 0, sentOut: 0 });
      const cells = new Map<string, Count>();
      const cell = (studentId: number, date: string) => {
        const key = `${studentId}|${mondayOf(date)}`;
        if (!cells.has(key)) cells.set(key, empty());
        return cells.get(key)!;
      };
      for (const m of marks) {
        const c = cell(m.studentId, m.date);
        if (m.status === 'PRESENT') c.present++;
        else if (m.status === 'ABSENT') c.absent++;
        else c.late++;
      }
      for (const e of exclusions) cell(e.studentId, e.date).sentOut++;

      const rows = students.map((s) => {
        const byWeek = weeks.map((w) => cells.get(`${s.id}|${w.monday}`) ?? null);
        const total = byWeek.reduce<Count>(
          (t, c) => (c ? { present: t.present + c.present, absent: t.absent + c.absent, late: t.late + c.late, sentOut: t.sentOut + c.sentOut } : t),
          empty(),
        );
        return { student: { id: s.id, name: s.name, inClass: s.classId === classId }, weeks: byWeek, total };
      });

      return { success: true, data: { class: cls, from, to, today: today(), weeks, rows } };
    });

    app.get('/exclusions', school, async (request) => {
      const { schoolId } = Params.parse(request.params);
      const f = Filters.parse(request.query);
      const filter = where(schoolId, f);
      const [items, total] = await Promise.all([
        db.exclusion.findMany({ where: filter, include: lesson, orderBy: newest, skip: (f.page - 1) * f.pageSize, take: f.pageSize }),
        db.exclusion.count({ where: filter }),
      ]);
      return { success: true, data: items, pagination: paginate(f.page, f.pageSize, total) };
    });

    /** The admin has seen every exclusion so far (clears the badge). */
    app.post('/exclusions/seen', school, async (request) => {
      const { schoolId } = Params.parse(request.params);
      await db.exclusion.updateMany({ where: { schoolId, seenAt: null }, data: { seenAt: new Date() } });
      return { success: true };
    });

    app.get('/equipment-reports', school, async (request) => {
      const { schoolId } = Params.parse(request.params);
      const { classroomId, status } = z
        .object({
          classroomId: z.coerce.number().int().positive().optional(),
          status: z.enum(['OPEN', 'IN_PROGRESS', 'FIXED']).optional(),
        })
        .parse(request.query);
      const reports = await db.equipmentReport.findMany({
        where: { schoolId, ...(classroomId ? { classroomId } : {}), ...(status ? { status } : {}) },
        include: reportInclude,
        // open first, then newest
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      });
      return { success: true, data: reports.map(withoutPhoto) };
    });

    /** Counts for the menu badges. */
    app.get('/inbox', school, async (request) => {
      const { schoolId } = Params.parse(request.params);
      const [newExclusions, openReports] = await Promise.all([
        db.exclusion.count({ where: { schoolId, seenAt: null } }),
        db.equipmentReport.count({ where: { schoolId, status: 'OPEN' } }),
      ]);
      return { success: true, data: { newExclusions, openReports } };
    });
  };

/** /attendance/:id, /equipment-reports/:id */
export const classLifeItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    /** An admin corrects an attendance mark (e.g. an excused absence). */
    app.put('/attendance/:id', access({ school: r.attendance() }), async (request) => {
      const { id } = Params.parse(request.params);
      const data = z
        .object({ status: z.enum(['PRESENT', 'ABSENT', 'LATE']), note: optionalText.pipe(z.string().max(500).nullable()) })
        .parse(request.body);
      const mark = await db.attendance.update({ where: { id }, data, include: lesson });
      return { success: true, data: mark };
    });

    app.get('/equipment-reports/:id', access({ school: r.equipmentReport() }), async (request) => {
      const { id } = Params.parse(request.params);
      const report = await db.equipmentReport.findUnique({ where: { id }, include: reportInclude });
      if (!report) throw notFound('Report');
      return { success: true, data: report };
    });

    /** The admin moves a report along and answers; the teacher is told. */
    app.put('/equipment-reports/:id', access({ school: r.equipmentReport() }), async (request) => {
      const { id } = Params.parse(request.params);
      const { status, reply } = z
        .object({
          status: z.enum(['OPEN', 'IN_PROGRESS', 'FIXED']),
          reply: optionalText.pipe(z.string().max(1000, 'Reply: at most 1000 characters').nullable()),
        })
        .parse(request.body);
      const before = await db.equipmentReport.findUniqueOrThrow({ where: { id } });
      const report = await db.equipmentReport.update({
        where: { id },
        data: { status, reply },
        include: { ...reportInclude, teacher: { select: { id: true, name: true, account: { select: { id: true } } } } },
      });
      if (status !== before.status || reply !== before.reply) {
        await notify(db, [report.teacher?.account?.id], {
          kind: 'REPORT',
          title: STATUS_TITLE[status],
          body: reply ?? `${report.equipment}, ${report.classroom.name}`,
          data: { reportId: id, status },
        });
      }
      const { teacher, ...rest } = report;
      return { success: true, data: withoutPhoto({ ...rest, teacher: teacher && { id: teacher.id, name: teacher.name } }) };
    });
  };
