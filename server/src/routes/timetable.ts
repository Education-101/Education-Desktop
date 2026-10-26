import type { FastifyPluginAsync } from 'fastify';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { badRequest } from '../lib/errors';
import { resolvers } from '../lib/resolvers';
import { SchoolParams } from '../lib/validation';
import { generateTimetable } from '../timetable/generate';
import { loadTimetableInput } from '../timetable/load';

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
      const input = await loadTimetableInput(db, schoolId);
      if (input.slots.length === 0) {
        throw badRequest('Set up the weekly schedule (time slots) first');
      }
      if (input.lessons.length === 0) {
        throw badRequest('There is nothing to schedule yet: add classes and give their levels subjects');
      }

      const result = generateTimetable(input);
      const day = new Map(input.slots.map((s) => [s.id, s.dayOfWeek]));
      const generatedAt = new Date();
      await db.$transaction(async (tx) => {
        await tx.timetable.deleteMany({ where: { schoolId } });
        await tx.timetable.createMany({
          data: result.placements.map((p) => ({
            schoolId,
            classId: p.classId,
            subjectId: p.subjectId,
            teacherId: p.teacherId,
            classroomId: p.roomId,
            timeSlotId: p.slotId,
            dayOfWeek: day.get(p.slotId) as number,
            generatedAt,
          })),
        });
      });

      return {
        success: true,
        data: {
          entries: await entries(schoolId),
          generatedAt,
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
