import type { FastifyPluginAsync } from 'fastify';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { SchoolParams } from '../lib/validation';
import { loadTimetableInput } from '../timetable/load';
import { generateAndSaveTimetable } from '../timetable/save';

const entrySelect = {
  id: true,
  dayOfWeek: true,
  timeSlotId: true,
  generatedAt: true,
  class: { select: { id: true, name: true } },
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, name: true } },
  classroom: { select: { id: true, name: true } },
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
      const [saved, input] = await Promise.all([entries(schoolId), loadTimetableInput(db, schoolId)]);
      const requested = input.lessons.reduce((n, l) => n + l.periods, 0);
      return {
        success: true,
        data: {
          entries: saved,
          generatedAt: saved[0]?.generatedAt ?? null,
          lessonsRequested: requested,
          lessonsPlaced: saved.length,
        },
      };
    });

    /** Build a new timetable, replacing the saved one. */
    app.post('/timetable/generate', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const result = await generateAndSaveTimetable(db, schoolId);
      return {
        success: true,
        data: {
          entries: await entries(schoolId),
          generatedAt: result.generatedAt,
          unplaced: result.unplaced,
          stats: result.stats,
        },
      };
    });

    app.delete('/timetable', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      await db.timetable.deleteMany({ where: { schoolId } });
      return { success: true };
    });
  };
