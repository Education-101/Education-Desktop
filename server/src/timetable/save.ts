import type { Db } from '../db';
import type { Prisma } from '../../generated/prisma/client';
import { badRequest } from '../lib/errors';
import { generateTimetable } from './generate';
import { loadTimetableInput } from './load';

/** Generates a school's timetable and replaces the saved one. */
export const generateAndSaveTimetable = async (db: Db, schoolId: number) => {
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
    // a new timetable reaches the apps only once an admin publishes it
    await tx.school.update({
      where: { id: schoolId },
      data: { timetablePublishedAt: null, timetableUnplaced: result.unplaced as unknown as Prisma.InputJsonValue },
    });
    await tx.timetable.createMany({
      data: result.placements.map((p) => ({
        schoolId,
        classId: p.classId,
        subjectId: p.subjectId,
        teacherId: p.teacherId,
        classroomId: p.roomId,
        timeSlotId: p.slotId,
        week: p.week,
        dayOfWeek: day.get(p.slotId) as number,
        generatedAt,
      })),
    });
  });
  return { ...result, generatedAt };
};
