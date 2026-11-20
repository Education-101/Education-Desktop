import type { Db } from '../db';

export interface AutoAssignResult {
  created: number;
  missing: { className: string; subjectName: string; hours: number; reason: string }[];
  /** classes taken off a teacher who was over their weekly limit */
  moved: { className: string; subjectName: string; hours: number; from: string; to: string }[];
}

/**
 * Two steps, never going over anyone's weekly limit:
 *  1. Teachers over their limit (e.g. after a subject's hours were raised)
 *     hand classes to qualified teachers with room, until they fit; when
 *     nobody has room for a whole class, its hours are shared with teachers
 *     who have a few free (e.g. 1 h each).
 *  2. Every class subject without a teacher gets the qualified active teacher
 *     with the fewest hours so far.
 * Other assignments are kept as they are. Hours are counted per week of the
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
      select: { id: true, teacherId: true, classId: true, subjectId: true, maxHoursPerWeek: true },
    }),
  ]);
  const className = new Map(classes.map((c) => [c.id, c.name]));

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

  const removed = (teacherId: number, hours: number, week: 'EVERY' | 'A' | 'B') => {
    const l = loadOf(teacherId);
    return { A: l.A - (week === 'B' ? 0 : hours), B: l.B - (week === 'A' ? 0 : hours) };
  };
  const qualifiedFor = (subjectId: number) => teachers.filter((t) => t.subjects.some((s) => s.subjectId === subjectId));

  // ── 1. overloaded teachers hand classes to colleagues with room ─────────
  const moved: AutoAssignResult['moved'] = [];
  for (const over of teachers) {
    if (busiest(loadOf(over.id)) <= over.maxHoursPerWeek) continue;
    // the smallest classes first: just enough moves to fit, and they find room easily
    const mine = assignments
      .filter((a) => a.teacherId === over.id)
      .map((a) => {
        const ls = curriculum.get(`${a.classId}:${a.subjectId}`);
        return { a, hours: a.maxHoursPerWeek ?? ls?.hoursPerWeek ?? 0, week: ls?.week ?? ('EVERY' as const), subject: ls?.subject.name ?? '' };
      })
      .filter((x) => x.hours > 0)
      .sort((x, y) => x.hours - y.hours);
    for (const item of mine) {
      if (busiest(loadOf(over.id)) <= over.maxHoursPerWeek) break;
      const to = qualifiedFor(item.a.subjectId)
        .filter((t) => t.id !== over.id && busiest(added(t.id, item.hours, item.week)) <= t.maxHoursPerWeek)
        // the same teacher must not already teach this subject to this class
        .filter((t) => !assignments.some((b) => b.teacherId === t.id && b.classId === item.a.classId && b.subjectId === item.a.subjectId))
        .sort((x, y) => busiest(loadOf(x.id)) - busiest(loadOf(y.id)) || x.name.localeCompare(y.name))[0];
      if (!to) continue;
      await db.teacherClass.update({ where: { id: item.a.id }, data: { teacherId: to.id } });
      load.set(over.id, removed(over.id, item.hours, item.week));
      load.set(to.id, added(to.id, item.hours, item.week));
      item.a.teacherId = to.id;
      moved.push({ className: className.get(item.a.classId) ?? '', subjectName: item.subject, hours: item.hours, from: over.name, to: to.name });
    }

    // Still over, and nobody has room for a whole class: share a class's hours
    // with colleagues who each have a few free (each then teaches a fixed
    // number of that subject's hours to the class).
    for (const item of mine) {
      const excess = busiest(loadOf(over.id)) - over.maxHoursPerWeek;
      if (excess <= 0) break;
      if (item.a.teacherId !== over.id || item.week !== 'EVERY') continue;
      const helpers = qualifiedFor(item.a.subjectId)
        .filter((t) => t.id !== over.id)
        .filter((t) => !assignments.some((b) => b.teacherId === t.id && b.classId === item.a.classId && b.subjectId === item.a.subjectId))
        .map((t) => ({ t, free: t.maxHoursPerWeek - busiest(loadOf(t.id)) }))
        .filter((h) => h.free > 0)
        // fewest pieces: the teachers with the most free hours first
        .sort((x, y) => y.free - x.free || x.t.name.localeCompare(y.t.name));
      const give = Math.min(excess, item.hours, helpers.reduce((n, h) => n + h.free, 0));
      if (give <= 0) continue;

      const keep = item.hours - give;
      if (keep > 0) await db.teacherClass.update({ where: { id: item.a.id }, data: { maxHoursPerWeek: keep } });
      else await db.teacherClass.delete({ where: { id: item.a.id } });
      item.a.maxHoursPerWeek = keep;
      if (keep === 0) item.a.teacherId = -1; // no longer theirs
      load.set(over.id, removed(over.id, give, 'EVERY'));

      let left = give;
      for (const h of helpers) {
        if (left === 0) break;
        const part = Math.min(h.free, left);
        left -= part;
        const row = await db.teacherClass.create({
          data: { teacherId: h.t.id, classId: item.a.classId, subjectId: item.a.subjectId, maxHoursPerWeek: part },
          select: { id: true, teacherId: true, classId: true, subjectId: true, maxHoursPerWeek: true },
        });
        assignments.push(row);
        load.set(h.t.id, added(h.t.id, part, 'EVERY'));
        moved.push({ className: className.get(item.a.classId) ?? '', subjectName: item.subject, hours: part, from: over.name, to: h.t.name });
      }
    }
  }

  // ── 2. class subjects without a teacher ─────────────────────────────────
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
  return { created: created.length, missing, moved };
};
