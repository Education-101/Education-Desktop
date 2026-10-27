import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { equipmentKey, STANDARD_EQUIPMENT } from '../lib/equipment';
import { resolvers } from '../lib/resolvers';
import { kindOf, nextFreeCode } from '../lib/roomSync';
import { idParams, optionalText, SchoolParams } from '../lib/validation';

const Equipment = z
  .array(
    z.object({
      name: z.string().trim().min(1, 'Equipment needs a name').max(60),
      quantity: z.number().int().min(1).max(1000).default(1),
    }),
  )
  .max(50)
  // one entry per item, whatever the spelling ("pcs" = "PCs")
  .transform((items) => [...new Map(items.map((i) => [equipmentKey(i.name), i])).values()]);

const ClassroomBody = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50),
  code: optionalText.pipe(z.string().max(12, 'Tag: at most 12 characters').nullable()),
  building: optionalText,
  floor: z.number().int().min(-5).max(200).nullish(),
  capacity: z.number().int().min(1, 'Capacity must be at least 1').max(2000),
  labs: z
    .array(z.enum(['PHYSIC', 'SCIENCE', 'INFORMATIQUE', 'SPORT', 'TECHNIQUE']))
    .transform((labs) => [...new Set(labs)])
    .optional(),
  equipment: Equipment.optional(),
});

const include = { equipment: { orderBy: { name: 'asc' as const } } };

/** /schools/:schoolId/classrooms */
export const classroomCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);

    app.get('/classrooms', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const classrooms = await db.classroom.findMany({
        where: { schoolId },
        include,
        orderBy: { name: 'asc' },
      });
      // natural order: Salle 2 before Salle 10
      classrooms.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      return { success: true, data: classrooms };
    });

    app.post('/classrooms', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { equipment = [], ...data } = ClassroomBody.parse(request.body);
      if (!data.code) {
        // no tag typed: give the next free one for its kind (S5, INF4…)
        const rooms = await db.classroom.findMany({ where: { schoolId }, select: { code: true } });
        const taken = new Set(rooms.map((r) => (r.code ?? '').toLowerCase()).filter(Boolean));
        data.code = nextFreeCode(kindOf({ labs: data.labs ?? [] }), taken);
      }
      const classroom = await db.classroom.create({
        data: { ...data, schoolId, equipment: { create: equipment } },
        include,
      });
      return reply.status(201).send({ success: true, data: classroom });
    });

    /** Every equipment name known in this school, plus the standard ones (for suggestions). */
    app.get('/equipment', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const [inRooms, inSubjects] = await Promise.all([
        db.roomEquipment.findMany({
          where: { classroom: { schoolId } },
          select: { name: true },
          distinct: ['name'],
        }),
        db.subject.findMany({
          where: { schoolId, requiredEquipment: { not: null } },
          select: { requiredEquipment: true },
        }),
      ]);
      const names = new Map<string, string>();
      for (const n of [
        ...STANDARD_EQUIPMENT,
        ...inRooms.map((e) => e.name),
        ...inSubjects.map((s) => s.requiredEquipment as string),
      ]) {
        if (!names.has(equipmentKey(n))) names.set(equipmentKey(n), n);
      }
      return { success: true, data: [...names.values()] };
    });
  };

/** /classrooms/:id */
export const classroomItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');

    app.put('/classrooms/:id', access({ school: r.classroom() }), async (request) => {
      const { id } = Params.parse(request.params);
      const { equipment, ...data } = ClassroomBody.partial().parse(request.body);
      const classroom = await db.$transaction(async (tx) => {
        if (equipment) {
          // the list sent is the room's whole equipment
          await tx.roomEquipment.deleteMany({ where: { classroomId: id } });
          await tx.roomEquipment.createMany({
            data: equipment.map((e) => ({ ...e, classroomId: id })),
          });
        }
        return tx.classroom.update({ where: { id }, data, include });
      });
      return { success: true, data: classroom };
    });

    app.delete('/classrooms/:id', access({ school: r.classroom() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.classroom.delete({ where: { id } });
      return { success: true };
    });
  };
