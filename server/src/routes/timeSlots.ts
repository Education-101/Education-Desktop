import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import type { Prisma } from '../../generated/prisma/client';
import { access } from '../lib/auth';
import { badRequest, conflict } from '../lib/errors';
import { resolvers } from '../lib/resolvers';
import { idParams, SchoolParams } from '../lib/validation';

// Zero-padded HH:MM so string comparison orders times correctly
const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM, e.g. 08:30');
const Day = z.number().int().min(0).max(6); // 0 = Monday

const Period = z
  .object({ startTime: Time, endTime: Time })
  .refine((p) => p.startTime < p.endTime, 'A period must end after it starts');

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

type Span = { startTime: string; endTime: string };
const overlaps = (a: Span, b: Span) => a.startTime < b.endTime && b.startTime < a.endTime;

/** Keep slotNumber = position of the slot within its day (1, 2, 3 …). */
const renumberDay = async (tx: Prisma.TransactionClient, schoolId: number, dayOfWeek: number) => {
  const slots = await tx.timeSlot.findMany({
    where: { schoolId, dayOfWeek },
    orderBy: { startTime: 'asc' },
  });
  for (const [i, slot] of slots.entries()) {
    if (slot.slotNumber !== i + 1) {
      await tx.timeSlot.update({ where: { id: slot.id }, data: { slotNumber: i + 1 } });
    }
  }
};

/** /schools/:schoolId/time-slots */
export const timeSlotCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const list = (schoolId: number) =>
      db.timeSlot.findMany({
        where: { schoolId },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      });

    app.get('/time-slots', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      return { success: true, data: await list(schoolId) };
    });

    /** Add one slot to a day. */
    app.post('/time-slots', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { dayOfWeek, ...period } = Period.and(z.object({ dayOfWeek: Day })).parse(
        request.body,
      );
      const sameDay = await db.timeSlot.findMany({ where: { schoolId, dayOfWeek } });
      const clash = sameDay.find((s) => overlaps(s, period));
      if (clash) {
        throw conflict(`Overlaps the ${clash.startTime}–${clash.endTime} slot on the same day`);
      }
      const slot = await db.$transaction(async (tx) => {
        const created = await tx.timeSlot.create({
          data: {
            schoolId,
            dayOfWeek,
            ...period,
            durationMinutes: minutes(period.endTime) - minutes(period.startTime),
            slotNumber: 0, // set by renumberDay
          },
        });
        await renumberDay(tx, schoolId, dayOfWeek);
        return tx.timeSlot.findUniqueOrThrow({ where: { id: created.id } });
      });
      return reply.status(201).send({ success: true, data: slot });
    });

    /**
     * Replace the whole week: the same periods on each chosen day.
     * Removes existing slots (and any timetable entries using them).
     */
    app.put('/time-slots/week', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { days, periods } = z
        .object({
          days: z.array(Day).min(1, 'Choose at least one day'),
          periods: z.array(Period).min(1, 'Add at least one period').max(20),
        })
        .parse(request.body);

      const sorted = [...periods].sort((a, b) => a.startTime.localeCompare(b.startTime));
      for (let i = 1; i < sorted.length; i++) {
        if (overlaps(sorted[i - 1], sorted[i])) {
          throw badRequest(
            `Periods ${sorted[i - 1].startTime}–${sorted[i - 1].endTime} and ${sorted[i].startTime}–${sorted[i].endTime} overlap`,
          );
        }
      }

      await db.$transaction(async (tx) => {
        await tx.timeSlot.deleteMany({ where: { schoolId } });
        await tx.timeSlot.createMany({
          data: [...new Set(days)].flatMap((dayOfWeek) =>
            sorted.map((p, i) => ({
              schoolId,
              dayOfWeek,
              ...p,
              durationMinutes: minutes(p.endTime) - minutes(p.startTime),
              slotNumber: i + 1,
            })),
          ),
        });
      });
      return { success: true, data: await list(schoolId) };
    });
  };

/** /time-slots/:id */
export const timeSlotItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);

    app.delete('/time-slots/:id', access({ school: r.timeSlot() }), async (request) => {
      const { id } = idParams('id').parse(request.params);
      await db.$transaction(async (tx) => {
        const slot = await tx.timeSlot.delete({ where: { id } });
        await renumberDay(tx, slot.schoolId, slot.dayOfWeek);
      });
      return { success: true };
    });
  };
