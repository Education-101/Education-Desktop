import type { Db } from '../db';
import type { SchoolSnapshot } from './types';

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Reads one school from the database in the shape the analysis expects. */
export const loadSnapshot = async (db: Db, schoolId: number): Promise<SchoolSnapshot> => {
  const [teachers, subjects, levels, classes, assignments, classrooms, slots] = await Promise.all([
    db.teacher.findMany({
      where: { schoolId },
      include: { subjects: { select: { subjectId: true } }, availability: true },
      orderBy: { name: 'asc' },
    }),
    db.subject.findMany({ where: { schoolId }, select: { id: true, name: true, requiredEquipment: true } }),
    db.level.findMany({
      where: { schoolId },
      include: { levelSubjects: { select: { subjectId: true, hoursPerWeek: true, week: true } } },
      orderBy: [{ levelNumber: 'asc' }, { branch: 'asc' }],
    }),
    db.class.findMany({
      where: { schoolId },
      select: { id: true, name: true, levelId: true, studentCount: true },
      orderBy: { name: 'asc' },
    }),
    db.teacherClass.findMany({
      where: { class: { schoolId } },
      select: { teacherId: true, classId: true, subjectId: true, maxHoursPerWeek: true },
    }),
    db.classroom.findMany({
      where: { schoolId },
      select: { id: true, name: true, capacity: true, equipment: { select: { name: true, quantity: true } } },
    }),
    db.timeSlot.findMany({ where: { schoolId }, select: { durationMinutes: true } }),
  ]);

  return {
    teachers: teachers.map((t) => ({
      id: t.id,
      name: t.name,
      active: t.status !== 'Inactive',
      maxHoursPerWeek: t.maxHoursPerWeek,
      subjectIds: t.subjects.map((s) => s.subjectId),
      availableHours: t.availability.length
        ? t.availability.reduce((sum, a) => sum + minutes(a.endTime) - minutes(a.startTime), 0) / 60
        : null,
    })),
    subjects,
    levels: levels.map((l) => ({
      id: l.id,
      label: `Level ${l.levelNumber}${l.branch ? ` – ${l.branch}` : ''}`,
      minStudents: l.minStudents,
      maxStudents: l.maxStudents,
      totalStudents: l.totalStudents,
      curriculum: l.levelSubjects,
    })),
    classes,
    assignments,
    classrooms,
    weeklySlotHours: slots.length
      ? slots.reduce((sum, s) => sum + s.durationMinutes, 0) / 60
      : null,
  };
};
