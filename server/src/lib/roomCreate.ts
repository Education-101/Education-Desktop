import type { Prisma } from '../../generated/prisma/client';
import type { Db } from '../db';
import { KIND_DEFAULTS } from './equipment';
import type { RoomSyncPlan } from './roomSync';

/** Creates the planned rooms with their tag and default equipment. */
export const createPlannedRooms = async (
  db: Db | Prisma.TransactionClient,
  schoolId: number,
  rooms: RoomSyncPlan['create'],
  capacity: number,
) => {
  for (const room of rooms) {
    await db.classroom.create({
      data: {
        schoolId,
        name: room.name,
        code: room.code,
        capacity,
        labs: room.kind === 'NORMAL' ? [] : [room.kind],
        equipment: { create: KIND_DEFAULTS[room.kind].equipment },
      },
    });
  }
};
