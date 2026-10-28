import type { Db } from '../db';

export interface AutoAssignResult {
  created: number;
  missing: { className: string; subjectName: string; hours: number; reason: string }[];
}

/**
 * Gives every class subject without a teacher the qualified active teacher
 * with the fewest hours so far, never going over their weekly limit.
 * Existing assignments are kept as they are. Hours are counted per week of the
 * A/B cycle: an alternating subject only fills the week it is taught in.
 */
export const autoAssignTeachers = async (db: Db, schoolId: number): Promise<AutoAssignResult> => {
  const [classes, teachers, assignments] = await Promise.all([
    db.class.findMany({
      where: { schoolId },
      select: {
        id: true,
        name: true,
        levelId: true,
        level: {
          select: {
            levelSubjects: { select: { subjectId: true, hoursPerWeek: true, week: true, subject: { select: { name: true } } } },
          },
        },
      },
    }),
    db.teacher.findMany({
      where: { schoolId, NOT: { status: 'Inactive' } },
      select: { id: true, name: true, maxHoursPerWeek: true, subjects: { select: { subjectId: true } } },
    }),
    db.teacherClass.findMany({
      where: { class: { schoolId }, teacher: { NOT: { status: 'Inactive' } } },
      select: { teacherId: true, classId: true, subjectId: true, maxHoursPerWeek: true },
    }),
  ]);

  // hours each teacher already teaches, in week A and in week B
  const curriculum = new Map(
    classes.flatMap((c) => c.level.levelSubjects.map((ls) => [`${c.id}:${ls.subjectId}`, ls] as const)),
  );
  const load = new Map<number, { A: number; B: number }>();
  const loadOf = (teacherId: number) => load.get(teacherId) ?? { A: 0, B: 0 };
  const added = (teacherId: number, hours: number, week: 'EVERY' | 'A' | 'B') => {
    const l = loadOf(teacherId);
    return { A: l.A + (week === 'B' ? 0 : hours), B: l.B + (week === 'A' ? 0 : hours) };
  };
  const busiest = (l: { A: number; B: number }) => Math.max(l.A, l.B);
  const covered = new Set<string>();
  for (const a of assignments) {
    const ls = curriculum.get(`${a.classId}:${a.subjectId}`);
    const h = a.maxHoursPerWeek ?? ls?.hoursPerWeek ?? 0;
    load.set(a.teacherId, added(a.teacherId, h, ls?.week ?? 'EVERY'));
    covered.add(`${a.classId}:${a.subjectId}`);
  }

  // biggest blocks first, so they still find a teacher with enough room
  const todo = classes
    .flatMap((c) =>
      c.level.levelSubjects
        .filter((ls) => !covered.has(`${c.id}:${ls.subjectId}`) && ls.hoursPerWeek > 0)
        .map((ls) => ({ classId: c.id, className: c.name, subjectId: ls.subjectId, subjectName: ls.subject.name, hours: ls.hoursPerWeek, week: ls.week })),
    )
    .sort((a, b) => b.hours - a.hours || a.className.localeCompare(b.className, undefined, { numeric: true }));

  const created: { teacherId: number; classId: number; subjectId: number }[] = [];
  const missing: AutoAssignResult['missing'] = [];
  for (const item of todo) {
    const qualified = teachers.filter((t) => t.subjects.some((s) => s.subjectId === item.subjectId));
    const teacher = qualified
      .filter((t) => busiest(added(t.id, item.hours, item.week)) <= t.maxHoursPerWeek)
      .sort((a, b) => busiest(loadOf(a.id)) - busiest(loadOf(b.id)) || a.name.localeCompare(b.name))[0];
    if (!teacher) {
      missing.push({
        className: item.className,
        subjectName: item.subjectName,
        hours: item.hours,
        reason:
          qualified.length === 0
            ? `No active teacher teaches ${item.subjectName}`
            : `All ${qualified.length} ${item.subjectName} teacher${qualified.length === 1 ? ' is' : 's are'} full for ${item.hours} more h/week`,
      });
      continue;
    }
    load.set(teacher.id, added(teacher.id, item.hours, item.week));
    created.push({ teacherId: teacher.id, classId: item.classId, subjectId: item.subjectId });
  }
  if (created.length) await db.teacherClass.createMany({ data: created, skipDuplicates: true });
  return { created: created.length, missing };
};
