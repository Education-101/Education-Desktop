import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access, isSuperAdmin, type AuthUser } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import { badRequest, conflict, notFound } from '../lib/errors';
import { idParams, optionalText } from '../lib/validation';
import { countRooms, planRoomSync, ROOM_KINDS, type RoomKind } from '../lib/roomSync';
import { createPlannedRooms } from '../lib/roomCreate';

const count = z.number().int().min(0);
/** an optional date; '' and null clear it */
const Day = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date like 2026-09-15'), z.literal(''), z.null()])
  .optional()
  .transform((v) => (v === '' ? null : v));

const SchoolBody = z.object({
  name: z.string().trim().min(1, 'School name is required'),
  code: optionalText,
  address: optionalText,
  phone: optionalText,
  email: optionalText.pipe(z.email().nullable()),
  isActive: z.boolean().optional(),
  totalNormalClassesNumber: count.optional(),
  totalSportClassesNumber: count.optional(),
  totalScienceClassesNumber: count.optional(),
  totalPhysicClassesNumber: count.optional(),
  totalInformatiqueClassesNumber: count.optional(),
  totalTechniqueClassesNumber: count.optional(),
  /** the school year: first day (week A), semester 2's first day, last day */
  yearStart: Day,
  semester2Start: Day,
  yearEnd: Day,
});

/** The year's dates must come in order. */
const checkYear = (d: { yearStart?: string | null; semester2Start?: string | null; yearEnd?: string | null }) => {
  if (d.yearStart && d.semester2Start && d.semester2Start <= d.yearStart) throw badRequest('Semester 2 must start after the school year starts');
  if (d.yearEnd && d.semester2Start && d.yearEnd <= d.semester2Start) throw badRequest('The school year must end after semester 2 starts');
  if (d.yearEnd && d.yearStart && d.yearEnd <= d.yearStart) throw badRequest('The school year must end after it starts');
};

const Params = idParams('id');

export const schoolRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    /** Super admins see every school; admins only theirs. `access` = what the caller may do. */
    app.get('/schools', access({ user: true }), async (request) => {
      const user = request.user as AuthUser;
      const schools = await db.school.findMany({
        where: isSuperAdmin(user) ? {} : { id: { in: [...user.schools.keys()] } },
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { teachers: true, classes: true, levels: true } },
          classrooms: { select: { labs: true } },
        },
      });
      const data = schools.map(({ classrooms, ...s }) => ({
        ...s,
        // what the school really has, by kind (the stored totals can be stale)
        roomCounts: countRooms(classrooms),
        access: isSuperAdmin(user) ? 'MANAGE' : user.schools.get(s.id),
      }));
      return { success: true, data };
    });

    /**
     * Make the school's rooms match the counts per kind.
     * apply=false (default) only previews what would be created or removed.
     */
    app.post('/schools/:id/rooms/sync', access({ school: r.school('id') }), async (request) => {
      const { id } = Params.parse(request.params);
      const count = z.number().int().min(0).max(500).optional();
      const { counts, capacity, apply } = z
        .object({
          counts: z.object(
            Object.fromEntries(ROOM_KINDS.map((k) => [k.kind, count])) as Record<RoomKind, typeof count>,
          ),
          capacity: z.number().int().min(1).max(500).optional(),
          apply: z.boolean().default(false),
        })
        .parse(request.body);

      const [rooms, biggestClass] = await Promise.all([
        db.classroom.findMany({ where: { schoolId: id }, select: { id: true, name: true, code: true, labs: true } }),
        db.level.aggregate({ where: { schoolId: id }, _max: { maxStudents: true } }),
      ]);
      const plan = planRoomSync(rooms, counts);
      const seats = capacity ?? biggestClass._max.maxStudents ?? 36;

      if (apply) {
        await db.$transaction(async (tx) => {
          // lessons in a removed room keep their slot and lose the room (regenerate to re-place)
          await tx.classroom.deleteMany({ where: { id: { in: plan.remove.map((r) => r.id) } } });
          await createPlannedRooms(tx, id, plan.create, seats);
          await tx.school.update({
            where: { id },
            data: Object.fromEntries(ROOM_KINDS.map((k) => [k.schoolField, plan.counts[k.kind]])),
          });
        });
      }
      return { success: true, data: { ...plan, capacity: seats, applied: apply } };
    });

    app.post('/schools', access({ superAdmin: true }), async (request, reply) => {
      const data = SchoolBody.parse(request.body);
      checkYear(data);
      const school = await db.school.create({ data });
      return reply.status(201).send({ success: true, data: school });
    });

    app.put('/schools/:id', access({ school: r.school('id') }), async (request) => {
      const { id } = Params.parse(request.params);
      const data = SchoolBody.partial().parse(request.body);
      const current = await db.school.findUnique({ where: { id }, select: { yearStart: true, semester2Start: true, yearEnd: true } });
      checkYear({ ...current, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) });
      const school = await db.school.update({ where: { id }, data });
      return { success: true, data: school };
    });

    // Foreign keys are RESTRICT, so the database refuses this while the school
    // still has data; check first to give a clear message.
    app.delete('/schools/:id', access({ superAdmin: true }), async (request) => {
      const { id } = Params.parse(request.params);
      const school = await db.school.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              teachers: true,
              subjects: true,
              levels: true,
              classes: true,
              classrooms: true,
              timeSlots: true,
              timetables: true,
            },
          },
        },
      });
      if (!school) throw notFound('School');
      if (Object.values(school._count).some((n) => n > 0)) {
        throw conflict(
          'This school still has teachers, subjects, levels or classes. Remove them first.',
        );
      }
      await db.school.delete({ where: { id } });
      return { success: true };
    });
  };
