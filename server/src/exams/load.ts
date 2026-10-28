import type { Db } from '../db';
import { examDates } from './generate';
import type { ExamInput } from './types';

/** Reads one exam session and its school into the planner's input. */
export const loadExamInput = async (db: Db, sessionId: number): Promise<ExamInput> => {
  const session = await db.examSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: { sittings: { orderBy: { startTime: 'asc' } } },
  });
  const { schoolId } = session;
  const [levels, rooms, teachers] = await Promise.all([
    db.level.findMany({
      where: { schoolId },
      orderBy: [{ levelNumber: 'asc' }, { branch: 'asc' }],
      select: {
        id: true,
        levelNumber: true,
        branch: true,
        mainExamMinutes: true,
        secondaryExamMinutes: true,
        classes: { select: { id: true, name: true, studentCount: true }, orderBy: { name: 'asc' } },
        levelSubjects: {
          select: { subjectId: true, isMain: true, examMinutes: true, subject: { select: { name: true } } },
          orderBy: { subject: { name: 'asc' } },
        },
      },
    }),
    db.classroom.findMany({ where: { schoolId }, select: { id: true, name: true, capacity: true, labs: true } }),
    db.teacher.findMany({
      where: { schoolId, NOT: { status: 'Inactive' } },
      select: { id: true, name: true, availability: { select: { dayOfWeek: true, startTime: true, endTime: true } } },
    }),
  ]);

  return {
    dates: examDates(session.startDate, session.endDate, session.days),
    sittings: session.sittings.map(({ startTime, endTime }) => ({ startTime, endTime })),
    levels: levels.map((l) => ({
      id: l.id,
      label: `Level ${l.levelNumber}${l.branch ? ` – ${l.branch}` : ''}`,
      classes: l.classes,
      subjects: l.levelSubjects.map((ls) => ({
        subjectId: ls.subjectId,
        name: ls.subject.name,
        isMain: ls.isMain,
        minutes: ls.examMinutes ?? (ls.isMain ? l.mainExamMinutes : l.secondaryExamMinutes),
      })),
    })),
    rooms: rooms.map(({ labs, ...room }) => ({ ...room, isLab: labs.length > 0 })),
    teachers,
    supervisorsPerRoom: session.supervisorsPerRoom,
  };
};
