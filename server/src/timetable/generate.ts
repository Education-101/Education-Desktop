import type { Placement, TimetableInput, TimetableResult, Unplaced, WeekType } from './types';

/*
 * Timetable generator.
 *
 * Hard rules (never broken): a class, a teacher and a room are each in at most
 * one place per period; teachers only teach inside their availability and up
 * to their weekly limit; a room must seat the whole class.
 *
 * Alternating subjects: the timetable is a two-week cycle (A, B). An every-week
 * lesson takes its period in both weeks; an A or B lesson only in its week, so
 * a class's A lesson and B lesson can share one period (Islamic in week A, Art
 * in week B). Teachers' limits hold in each week.
 *
 * Preferences (scored, lower is better): an A lesson paired with a B lesson,
 * a subject spread over different days, early periods first so days have no
 * gaps, each class kept in one home room.
 *
 * Method: place the hardest lessons first, each in its best-scoring period;
 * when a lesson fits nowhere, try moving the lessons blocking a period.
 * Several orderings run from a fixed seed and the best result is kept, so the
 * same input always gives the same timetable.
 */

const SAME_DAY_PENALTY = 100; // same subject twice on one day
const LATE_PENALTY = 4; // per period later in the day
const ROOM_CHANGE_PENALTY = 2; // not the class's home room
const UNPAIRED_PENALTY = 150; // an A lesson with nothing in week B at that period (or B without A)

type Week = 'A' | 'B';
const weeksOf = (week: WeekType | undefined): Week[] => (week === 'A' || week === 'B' ? [week] : ['A', 'B']);
const otherWeek = (week: WeekType | undefined): Week | null => (week === 'A' ? 'B' : week === 'B' ? 'A' : null);


/** Small deterministic PRNG (mulberry32). */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Slot = TimetableInput['slots'][number];
type Lesson = TimetableInput['lessons'][number] & { teacherId: number };

export const generateTimetable = (
  input: TimetableInput,
  { attempts = 12, seed = 1 }: { attempts?: number; seed?: number } = {},
): TimetableResult => {
  const slots = [...input.slots].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
  );
  const classById = new Map(input.classes.map((c) => [c.id, c]));
  const teacherById = new Map(input.teachers.map((t) => [t.id, t]));
  // ordinary classrooms first, smallest that fits; labs and halls last
  const roomsBySize = [...input.rooms].sort(
    (a, b) => Number(!!a.isLab) - Number(!!b.isLab) || a.capacity - b.capacity,
  );
  // rooms by equipment, for subjects that need some ("PCs", "Sports ground / gym"…)
  const key = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');
  const roomsOfType = new Map<string, typeof roomsBySize>();
  for (const room of roomsBySize) {
    for (const item of room.equipment ?? []) {
      roomsOfType.set(key(item), [...(roomsOfType.get(key(item)) ?? []), room]);
    }
  }
  /** The equipment this lesson's room must have; null when it can go anywhere
   *  (no requirement, or no room in the school has that equipment). */
  const requiredType = (l: { requiredEquipment?: string | null }) =>
    l.requiredEquipment && roomsOfType.has(key(l.requiredEquipment)) ? key(l.requiredEquipment) : null;

  const available = (teacherId: number, slot: Slot) => {
    const windows = teacherById.get(teacherId)?.availability ?? [];
    return (
      windows.length === 0 ||
      windows.some(
        (w) =>
          w.dayOfWeek === slot.dayOfWeek && w.startTime <= slot.startTime && w.endTime >= slot.endTime,
      )
    );
  };

  const lessons = input.lessons.filter(
    (l): l is Lesson => l.teacherId !== null && l.periods > 0 && classById.has(l.classId),
  );
  // one unit = one lesson-period to place
  const units = lessons.flatMap((lesson, li) => Array.from({ length: lesson.periods }, () => li));

  // how tight each teacher is: available periods minus periods they must teach
  const demand = new Map<number, number>();
  for (const l of lessons) demand.set(l.teacherId, (demand.get(l.teacherId) ?? 0) + l.periods);
  const slack = new Map(
    [...demand].map(([t, d]) => [t, slots.filter((s) => available(t, s)).length - d]),
  );

  const attempt = (rng: () => number) => {
    // "id:slotId:week" → unit; an every-week unit is in both weeks
    const classAt = new Map<string, number>();
    const teacherAt = new Map<string, number>();
    const roomAt = new Map<string, number>();
    const unitSlot = new Map<number, Slot>();
    const unitRoom = new Map<number, number | null>();
    const teacherLoad = new Map<string, number>(); // "teacherId:week" → periods
    const loadOf = (teacherId: number, w: Week) => teacherLoad.get(`${teacherId}:${w}`) ?? 0;
    const full = (l: Lesson) =>
      weeksOf(l.week).some((w) => loadOf(l.teacherId, w) >= teacherById.get(l.teacherId)!.maxHoursPerWeek);
    const roomFree = (roomId: number, l: Lesson, s: Slot) =>
      weeksOf(l.week).every((w) => !roomAt.has(`${roomId}:${s.id}:${w}`));
    const subjectDay = new Map<string, number>(); // "class:subject:day" → count
    const homeRoom = new Map<number, number>();

    const sdKey = (l: Lesson, s: Slot) => `${l.classId}:${l.subjectId}:${s.dayOfWeek}`;

    const pickRoom = (l: Lesson, s: Slot): { ok: boolean; roomId: number | null } => {
      if (roomsBySize.length === 0) return { ok: true, roomId: null };
      const size = classById.get(l.classId)!.studentCount;
      const type = requiredType(l);
      if (type) {
        // lab subjects: only a free room of their type
        const lab = roomsOfType
          .get(type)!
          .find((r) => r.capacity >= size && roomFree(r.id, l, s));
        return lab ? { ok: true, roomId: lab.id } : { ok: false, roomId: null };
      }
      const free = roomsBySize.filter((r) => r.capacity >= size && roomFree(r.id, l, s));
      const home = homeRoom.get(l.classId);
      // own home room, else one no other class calls home, else any that fits
      const claimed = new Set(homeRoom.values());
      const room =
        free.find((r) => r.id === home) ??
        (home === undefined ? free.find((r) => !claimed.has(r.id)) : undefined) ??
        free[0];
      return room ? { ok: true, roomId: room.id } : { ok: false, roomId: null };
    };

    /** An A (or B) lesson with nothing in the other week at this period. */
    const unpaired = (l: Lesson, s: Slot) => {
      const other = otherWeek(l.week);
      return other !== null && !classAt.has(`${l.classId}:${s.id}:${other}`);
    };

    const score = (l: Lesson, s: Slot, roomId: number | null) =>
      (unpaired(l, s) ? UNPAIRED_PENALTY : 0) +
      SAME_DAY_PENALTY * (subjectDay.get(sdKey(l, s)) ?? 0) +
      LATE_PENALTY * (s.slotNumber - 1) +
      (roomId !== null &&
      !requiredType(l) &&
      homeRoom.has(l.classId) &&
      homeRoom.get(l.classId) !== roomId
        ? ROOM_CHANGE_PENALTY
        : 0);

    const fits = (l: Lesson, s: Slot) =>
      weeksOf(l.week).every(
        (w) => !classAt.has(`${l.classId}:${s.id}:${w}`) && !teacherAt.has(`${l.teacherId}:${s.id}:${w}`),
      ) &&
      available(l.teacherId, s) &&
      !full(l);

    const commit = (u: number, s: Slot, roomId: number | null) => {
      const l = lessons[units[u]];
      for (const w of weeksOf(l.week)) {
        classAt.set(`${l.classId}:${s.id}:${w}`, u);
        teacherAt.set(`${l.teacherId}:${s.id}:${w}`, u);
        teacherLoad.set(`${l.teacherId}:${w}`, loadOf(l.teacherId, w) + 1);
        if (roomId !== null) roomAt.set(`${roomId}:${s.id}:${w}`, u);
      }
      if (roomId !== null) {
        // a class's home room is an ordinary room, never a lab it visits
        if (!requiredType(l) && !homeRoom.has(l.classId)) homeRoom.set(l.classId, roomId);
      }
      unitSlot.set(u, s);
      unitRoom.set(u, roomId);
      subjectDay.set(sdKey(l, s), (subjectDay.get(sdKey(l, s)) ?? 0) + 1);
    };

    const uncommit = (u: number) => {
      const l = lessons[units[u]];
      const s = unitSlot.get(u)!;
      const roomId = unitRoom.get(u);
      for (const w of weeksOf(l.week)) {
        classAt.delete(`${l.classId}:${s.id}:${w}`);
        teacherAt.delete(`${l.teacherId}:${s.id}:${w}`);
        teacherLoad.set(`${l.teacherId}:${w}`, loadOf(l.teacherId, w) - 1);
        if (roomId !== null && roomId !== undefined) roomAt.delete(`${roomId}:${s.id}:${w}`);
      }
      unitSlot.delete(u);
      unitRoom.delete(u);
      subjectDay.set(sdKey(l, s), (subjectDay.get(sdKey(l, s)) ?? 1) - 1);
    };

    /** Best free period for this unit (optionally avoiding one); commits it. */
    const place = (u: number, avoid?: Slot) => {
      const l = lessons[units[u]];
      let best: { s: Slot; roomId: number | null; score: number } | null = null;
      for (const s of slots) {
        if (s === avoid || !fits(l, s)) continue;
        const room = pickRoom(l, s);
        if (!room.ok) continue;
        const sc = score(l, s, room.roomId) + rng() * 0.5;
        if (!best || sc < best.score) best = { s, roomId: room.roomId, score: sc };
      }
      if (!best) return false;
      commit(u, best.s, best.roomId);
      return true;
    };

    /** Free a period by moving the lessons blocking it somewhere else. */
    const repair = (u: number) => {
      const l = lessons[units[u]];
      if (full(l)) return false;
      for (const s of slots) {
        if (!available(l.teacherId, s)) continue;
        const blockers = [
          ...new Set(
            weeksOf(l.week)
              .flatMap((w) => [classAt.get(`${l.classId}:${s.id}:${w}`), teacherAt.get(`${l.teacherId}:${s.id}:${w}`)])
              .filter((b): b is number => b !== undefined),
          ),
        ];
        if (blockers.length === 0) continue; // blocked by rooms only
        const original = blockers.map((b) => ({ b, s: unitSlot.get(b)!, room: unitRoom.get(b)! }));
        blockers.forEach(uncommit);

        const room = fits(l, s) ? pickRoom(l, s) : { ok: false, roomId: null };
        if (room.ok) {
          commit(u, s, room.roomId);
          const moved: number[] = [];
          if (blockers.every((b) => place(b, s) && moved.push(b))) return true;
          moved.forEach(uncommit);
          uncommit(u);
        }
        original.forEach(({ b, s: os, room: or }) => commit(b, os, or));
      }
      return false;
    };

    // hardest first: tight teachers, then big lessons; random among equals
    // lab lessons first (few rooms can take them), then tight teachers, then big lessons
    const order = units
      .map((li, u) => ({
        u,
        lab: requiredType(lessons[li]) ? 1 : 0,
        slack: slack.get(lessons[li].teacherId) ?? 0,
        size: lessons[li].periods,
        r: rng(),
      }))
      .sort((a, b) => b.lab - a.lab || a.slack - b.slack || b.size - a.size || a.r - b.r)
      .map((x) => x.u);

    const failed = order.filter((u) => !place(u) && !repair(u));

    const placements: Placement[] = [...unitSlot].map(([u, s]) => {
      const l = lessons[units[u]];
      return {
        classId: l.classId,
        subjectId: l.subjectId,
        teacherId: l.teacherId,
        slotId: s.id,
        roomId: unitRoom.get(u) ?? null,
        week: l.week === 'A' || l.week === 'B' ? l.week : 'EVERY',
      };
    });
    let penalty = 0;
    for (const count of subjectDay.values()) penalty += SAME_DAY_PENALTY * Math.max(0, count - 1);
    for (const [u, s] of unitSlot) {
      const room = unitRoom.get(u);
      penalty += LATE_PENALTY * (s.slotNumber - 1);
      const lesson = lessons[units[u]];
      if (unpaired(lesson, s)) penalty += UNPAIRED_PENALTY;
      if (room !== null && !requiredType(lesson) && room !== homeRoom.get(lesson.classId)) {
        penalty += ROOM_CHANGE_PENALTY;
      }
    }

    /** Why the remaining lessons of this class/subject could not be placed. */
    const reason = (l: Lesson) => {
      const teacher = teacherById.get(l.teacherId)!;
      const cls = classById.get(l.classId)!;
      if (!slots.some((s) => available(l.teacherId, s))) return `${teacher.name} has no available periods`;
      if (full(l)) {
        return `${teacher.name} has reached the ${teacher.maxHoursPerWeek} h/week limit`;
      }
      const bothFree = slots.filter((s) => fits(l, s));
      if (bothFree.length === 0) {
        return `No period left where ${cls.name} and ${teacher.name} are both free`;
      }
      const type = requiredType(l);
      const candidates = type ? roomsOfType.get(type)! : roomsBySize;
      const what = type ? `room with ${l.requiredEquipment}` : 'room';
      if (candidates.length && !candidates.some((r) => r.capacity >= cls.studentCount)) {
        return `No ${what} holds ${cls.studentCount} students`;
      }
      return `No ${what} for ${cls.studentCount} students is free when ${cls.name} and ${teacher.name} are`;
    };

    return { placements, failed, penalty, reason };
  };

  const rng = random(seed);
  let best: ReturnType<typeof attempt> | null = null;
  for (let i = 0; i < Math.max(1, attempts); i++) {
    const result = attempt(random(Math.floor(rng() * 2 ** 31)));
    if (
      !best ||
      result.failed.length < best.failed.length ||
      (result.failed.length === best.failed.length && result.penalty < best.penalty)
    ) {
      best = result;
    }
    if (best.failed.length === 0 && i >= 2) break; // good enough; a few tries for spread
  }
  const final = best!;

  // ── report what's missing, per class × subject × teacher ────────────────
  const unplaced: Unplaced[] = [];
  const missingByLesson = new Map<number, number>();
  for (const u of final.failed) missingByLesson.set(units[u], (missingByLesson.get(units[u]) ?? 0) + 1);
  for (const [li, missing] of missingByLesson) {
    const l = lessons[li];
    unplaced.push({
      classId: l.classId,
      className: classById.get(l.classId)!.name,
      subjectId: l.subjectId,
      subjectName: l.subjectName,
      teacherId: l.teacherId,
      teacherName: teacherById.get(l.teacherId)!.name,
      missing,
      reason: final.reason(l),
    });
  }
  for (const l of input.lessons) {
    if (l.teacherId === null && l.periods > 0 && classById.has(l.classId)) {
      unplaced.push({
        classId: l.classId,
        className: classById.get(l.classId)!.name,
        subjectId: l.subjectId,
        subjectName: l.subjectName,
        teacherId: null,
        teacherName: null,
        missing: l.periods,
        reason: `No teacher is assigned to ${classById.get(l.classId)!.name} for ${l.subjectName}`,
      });
    }
  }

  const requested = input.lessons
    .filter((l) => classById.has(l.classId))
    .reduce((sum, l) => sum + Math.max(0, l.periods), 0);
  return {
    placements: final.placements,
    unplaced: unplaced.sort((a, b) => a.className.localeCompare(b.className) || a.subjectName.localeCompare(b.subjectName)),
    stats: { lessonsRequested: requested, lessonsPlaced: final.placements.length, penalty: final.penalty },
  };
};
