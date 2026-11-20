import type { FastifyPluginAsync } from 'fastify';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { SchoolParams } from '../lib/validation';
import { loadTimetableInput } from '../timetable/load';
import { generateAndSaveTimetable } from '../timetable/save';
import { buildLevelClasses } from '../lib/classBuild';
import { autoAssignTeachers } from '../lib/autoAssign';
import { z } from 'zod';
import { badRequest } from '../lib/errors';
import { Prisma } from '../../generated/prisma/client';

const entrySelect = {
  id: true,
  dayOfWeek: true,
  timeSlotId: true,
  week: true,
  generatedAt: true,
  class: { select: { id: true, name: true } },
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, name: true } },
  classroom: { select: { id: true, name: true, code: true } },
} as const;

/** /schools/:schoolId/timetable */
export const timetableRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const entries = (schoolId: number) =>
      db.timetable.findMany({ where: { schoolId }, select: entrySelect });

    /** The saved timetable, and how many required lessons it is missing. */
    app.get('/timetable', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const [saved, input, school] = await Promise.all([
        entries(schoolId),
        loadTimetableInput(db, schoolId),
        db.school.findUniqueOrThrow({ where: { id: schoolId }, select: { timetablePublishedAt: true, timetableUnplaced: true } }),
      ]);
      const requested = input.lessons.reduce((n, l) => n + l.periods, 0);
      return {
        success: true,
        data: {
          entries: saved,
          generatedAt: saved[0]?.generatedAt ?? null,
          /** when it was made visible in the teacher and family apps; null = not published */
          publishedAt: school.timetablePublishedAt,
          /** what the last Generate could not place, and why (null before any Generate) */
          unplaced: saved.length ? school.timetableUnplaced : null,
          lessonsRequested: requested,
          lessonsPlaced: saved.length,
        },
      };
    });

    /**
     * Build a new timetable, replacing the saved one. Optionally first:
     *  buildClasses   – create each level's classes from its total students
     *  assignTeachers – give class subjects without a teacher a qualified one
     */
    app.post('/timetable/generate', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { buildClasses, assignTeachers } = z
        .object({ buildClasses: z.boolean().default(false), assignTeachers: z.boolean().default(false) })
        .parse(request.body ?? {});

      const classesCreated: string[] = [];
      if (buildClasses) {
        const levels = await db.level.findMany({
          where: { schoolId, totalStudents: { gt: 0 }, maxStudents: { gt: 0 } },
          select: { id: true },
        });
        for (const level of levels) classesCreated.push(...(await buildLevelClasses(db, level.id)).create);
      }
      const assigned = assignTeachers ? await autoAssignTeachers(db, schoolId) : null;

      const result = await generateAndSaveTimetable(db, schoolId);
      return {
        success: true,
        data: {
          entries: await entries(schoolId),
          generatedAt: result.generatedAt,
          unplaced: result.unplaced,
          stats: result.stats,
          steps: {
            classesCreated,
            teachersAssigned: assigned?.created ?? 0,
            teachersMissing: assigned?.missing ?? [],
            teachersMoved: assigned?.moved ?? [],
          },
        },
      };
    });

    app.delete('/timetable', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      await db.$transaction([
        db.timetable.deleteMany({ where: { schoolId } }),
        db.school.update({ where: { id: schoolId }, data: { timetablePublishedAt: null, timetableUnplaced: Prisma.DbNull } }),
      ]);
      return { success: true };
    });

    /**
     * Shows the saved timetable in the teacher, student and parent apps
     * (published: true), or takes it back (false).
     */
    app.post('/timetable/publish', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { published } = z.object({ published: z.boolean() }).parse(request.body);
      if (published && (await db.timetable.count({ where: { schoolId } })) === 0) {
        throw badRequest('Generate the timetable before publishing it');
      }
      const school = await db.school.update({
        where: { id: schoolId },
        data: { timetablePublishedAt: published ? new Date() : null },
        select: { timetablePublishedAt: true },
      });
      return { success: true, data: { publishedAt: school.timetablePublishedAt } };
    });
  };
