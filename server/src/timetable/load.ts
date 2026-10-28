import type { Db } from '../db';
import type { TimetableInput } from './types';

/**
 * Reads one school into the generator's input.
 * Lessons per week come from the curriculum (1 period = 1 hour); when several
 * teachers share a class's subject, an assignment's own hour limit is used and
 * the rest of the hours are split evenly. Inactive teachers are ignored.
 */
export const loadTimetableInput = async (db: Db, schoolId: number): Promise<TimetableInput> => {
  const [slots, classes, rooms, teachers, assignments] = await Promise.all([
    db.timeSlot.findMany({
      where: { schoolId },
      select: { id: true, dayOfWeek: true, startTime: true, endTime: true, slotNumber: true },
    }),
    db.class.findMany({
      where: { schoolId },
      select: {
        id: true,
        name: true,
        studentCount: true,
        level: {
          select: {
            levelSubjects: {
              select: { subjectId: true, hoursPerWeek: true, week: true, subject: { select: { name: true, requiredEquipment: true } } },
            },
          },
        },
      },
    }),
    db.classroom.findMany({
      where: { schoolId },
      select: { id: true, name: true, capacity: true, labs: true, equipment: { select: { name: true } } },
    }),
    db.teacher.findMany({
      where: { schoolId, NOT: { status: 'Inactive' } },
      select: {
        id: true,
        name: true,
        maxHoursPerWeek: true,
        availability: { select: { dayOfWeek: true, startTime: true, endTime: true } },
      },
    }),
    db.teacherClass.findMany({
      where: { class: { schoolId }, teacher: { NOT: { status: 'Inactive' } } },
      select: { teacherId: true, classId: true, subjectId: true, maxHoursPerWeek: true },
      orderBy: { teacherId: 'asc' },
    }),
  ]);

  const lessons: TimetableInput['lessons'] = [];
  for (const cls of classes) {
    for (const ls of cls.level.levelSubjects) {
      const subjectName = ls.subject.name;
      const week = ls.week;
      const assigned = assignments.filter(
        (a) => a.classId === cls.id && a.subjectId === ls.subjectId,
      );
      if (assigned.length === 0) {
        lessons.push({ classId: cls.id, subjectId: ls.subjectId, subjectName, requiredEquipment: ls.subject.requiredEquipment, teacherId: null, periods: ls.hoursPerWeek, week });
        continue;
      }
      const fixed = assigned.filter((a) => a.maxHoursPerWeek !== null);
      const shared = assigned.filter((a) => a.maxHoursPerWeek === null);
      const rest = Math.max(0, ls.hoursPerWeek - fixed.reduce((n, a) => n + (a.maxHoursPerWeek ?? 0), 0));
      for (const a of fixed) {
        lessons.push({ classId: cls.id, subjectId: ls.subjectId, subjectName, requiredEquipment: ls.subject.requiredEquipment, teacherId: a.teacherId, periods: a.maxHoursPerWeek as number, week });
      }
      shared.forEach((a, i) => {
        const periods = Math.floor(rest / shared.length) + (i < rest % shared.length ? 1 : 0);
        lessons.push({ classId: cls.id, subjectId: ls.subjectId, subjectName, requiredEquipment: ls.subject.requiredEquipment, teacherId: a.teacherId, periods, week });
      });
    }
  }

  return {
    slots,
    classes: classes.map(({ id, name, studentCount }) => ({ id, name, studentCount })),
    rooms: rooms.map(({ labs, equipment, ...room }) => ({
      ...room,
      isLab: labs.length > 0,
      equipment: equipment.map((e) => e.name),
    })),
    teachers,
    lessons,
  };
};
