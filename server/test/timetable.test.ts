import { describe, expect, it } from 'vitest';
import { generateTimetable } from '../src/timetable/generate';
import type { TimetableInput, TimetableResult } from '../src/timetable/types';

// ── builders ─────────────────────────────────────────────────────────────────
const week = (days = 5, periods = 6): TimetableInput['slots'] =>
  Array.from({ length: days }, (_, d) =>
    Array.from({ length: periods }, (_, p) => ({
      id: d * 100 + p + 1,
      dayOfWeek: d,
      startTime: `${String(8 + p).padStart(2, '0')}:00`,
      endTime: `${String(9 + p).padStart(2, '0')}:00`,
      slotNumber: p + 1,
    })),
  ).flat();

const base = (overrides: Partial<TimetableInput> = {}): TimetableInput => ({
  slots: week(),
  classes: [],
  rooms: [],
  teachers: [],
  lessons: [],
  ...overrides,
});

const teacher = (id: number, name: string, maxHoursPerWeek = 25, availability: TimetableInput['teachers'][number]['availability'] = []) => ({
  id,
  name,
  maxHoursPerWeek,
  availability,
});

const lesson = (classId: number, subjectId: number, teacherId: number | null, periods: number) => ({
  classId,
  subjectId,
  subjectName: `Subject ${subjectId}`,
  teacherId,
  periods,
});

/** Checks every hard rule; returns the problems found. */
const validate = (input: TimetableInput, result: TimetableResult) => {
  const problems: string[] = [];
  const seen = new Set<string>();
  const slot = new Map(input.slots.map((s) => [s.id, s]));
  const load = new Map<string, number>(); // "teacher:week"
  for (const p of result.placements) {
    // an every-week lesson is there in week A and week B
    const weeks = p.week === 'EVERY' ? ['A', 'B'] : [p.week];
    for (const w of weeks) {
      for (const key of [`class ${p.classId}@${p.slotId}${w}`, `teacher ${p.teacherId}@${p.slotId}${w}`, ...(p.roomId ? [`room ${p.roomId}@${p.slotId}${w}`] : [])]) {
        if (seen.has(key)) problems.push(`double booked: ${key}`);
        seen.add(key);
      }
      load.set(`${p.teacherId}:${w}`, (load.get(`${p.teacherId}:${w}`) ?? 0) + 1);
    }
    const t = input.teachers.find((x) => x.id === p.teacherId)!;
    const s = slot.get(p.slotId)!;
    if (t.availability.length && !t.availability.some((w) => w.dayOfWeek === s.dayOfWeek && w.startTime <= s.startTime && w.endTime >= s.endTime)) {
      problems.push(`teacher ${t.id} outside availability`);
    }
    if (p.roomId !== null) {
      const room = input.rooms.find((r) => r.id === p.roomId)!;
      const cls = input.classes.find((c) => c.id === p.classId)!;
      if (room.capacity < cls.studentCount) problems.push(`room ${room.id} too small for class ${cls.id}`);
    }
  }
  for (const t of input.teachers) {
    for (const w of ['A', 'B']) {
      if ((load.get(`${t.id}:${w}`) ?? 0) > t.maxHoursPerWeek) problems.push(`teacher ${t.id} over limit in week ${w}`);
    }
  }
  // placed + missing = requested, per lesson
  for (const l of input.lessons) {
    const placed = result.placements.filter((p) => p.classId === l.classId && p.subjectId === l.subjectId && p.teacherId === l.teacherId).length;
    const missing = result.unplaced.find((u) => u.classId === l.classId && u.subjectId === l.subjectId && u.teacherId === l.teacherId)?.missing ?? 0;
    if (placed + missing !== l.periods) problems.push(`lesson ${l.classId}/${l.subjectId}: ${placed}+${missing}≠${l.periods}`);
  }
  return problems;
};

const dayOf = (input: TimetableInput, slotId: number) => input.slots.find((s) => s.id === slotId)!.dayOfWeek;

// ── tests ────────────────────────────────────────────────────────────────────
describe('alternating weeks (A / B)', () => {
  it('puts a week-A subject and a week-B subject in the same period', () => {
    const input = base({
      classes: [{ id: 1, name: '1A', studentCount: 30 }],
      teachers: [teacher(1, 'Islamic'), teacher(2, 'Art'), teacher(3, 'Maths')],
      lessons: [
        { ...lesson(1, 1, 1, 1), week: 'A' as const },
        { ...lesson(1, 2, 2, 1), week: 'B' as const },
        lesson(1, 3, 3, 5),
      ],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.unplaced).toEqual([]);
    const islamic = result.placements.find((p) => p.subjectId === 1)!;
    const art = result.placements.find((p) => p.subjectId === 2)!;
    expect(islamic.week).toBe('A');
    expect(art.week).toBe('B');
    expect(art.slotId).toBe(islamic.slotId);
    expect(result.placements.filter((p) => p.subjectId === 3).every((p) => p.week === 'EVERY')).toBe(true);
  });

  it('counts a teacher’s limit in each week, not across the two', () => {
    // 2 h/week: week-A lessons in two classes and week-B lessons in two more
    const input = base({
      slots: week(1, 2),
      classes: [1, 2, 3, 4].map((id) => ({ id, name: `C${id}`, studentCount: 20 })),
      teachers: [teacher(1, 'Islamic', 2)],
      lessons: [
        { ...lesson(1, 1, 1, 1), week: 'A' as const },
        { ...lesson(2, 1, 1, 1), week: 'A' as const },
        { ...lesson(3, 1, 1, 1), week: 'B' as const },
        { ...lesson(4, 1, 1, 1), week: 'B' as const },
      ],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.stats.lessonsPlaced).toBe(4);
  });

  it('never lets an every-week lesson share a period with an A or B lesson', () => {
    const input = base({
      slots: week(1, 3),
      classes: [{ id: 1, name: '1A', studentCount: 30 }],
      teachers: [teacher(1, 'T1'), teacher(2, 'T2'), teacher(3, 'T3')],
      lessons: [{ ...lesson(1, 1, 1, 2), week: 'A' as const }, { ...lesson(1, 2, 2, 1), week: 'B' as const }, lesson(1, 3, 3, 1)],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.unplaced).toEqual([]);
  });
});

describe('a normal week', () => {
  const input = base({
    classes: [
      { id: 1, name: '7A', studentCount: 23 },
      { id: 2, name: '7B', studentCount: 22 },
    ],
    rooms: [
      { id: 10, name: 'R10', capacity: 30 },
      { id: 11, name: 'R11', capacity: 30 },
    ],
    teachers: [teacher(1, 'Amal'), teacher(2, 'Karim'), teacher(3, 'Sara')],
    lessons: [
      lesson(1, 1, 1, 5), lesson(1, 2, 2, 4), lesson(1, 3, 3, 3),
      lesson(2, 1, 1, 5), lesson(2, 2, 2, 4), lesson(2, 3, 3, 3),
    ],
  });
  const result = generateTimetable(input);

  it('places every lesson without breaking a rule', () => {
    expect(validate(input, result)).toEqual([]);
    expect(result.unplaced).toEqual([]);
    expect(result.stats).toMatchObject({ lessonsRequested: 24, lessonsPlaced: 24 });
  });

  it('spreads each subject over different days', () => {
    for (const cls of [1, 2]) {
      for (const subject of [1, 2, 3]) {
        const days = result.placements.filter((p) => p.classId === cls && p.subjectId === subject).map((p) => dayOf(input, p.slotId));
        expect(new Set(days).size, `class ${cls} subject ${subject}`).toBe(days.length);
      }
    }
  });

  it('keeps each class in its own room', () => {
    for (const cls of [1, 2]) {
      expect(new Set(result.placements.filter((p) => p.classId === cls).map((p) => p.roomId)).size).toBe(1);
    }
  });

  it('fills the morning first (no late periods while early ones are free)', () => {
    const latest = Math.max(...result.placements.map((p) => input.slots.find((s) => s.id === p.slotId)!.slotNumber));
    expect(latest).toBeLessThanOrEqual(3); // 12 lessons per class over 5 days ≈ 2.4 per day
  });

  it('gives the same timetable every time', () => {
    expect(generateTimetable(input)).toEqual(result);
  });
});

describe('teacher limits', () => {
  it('only uses available periods', () => {
    const mornings = [0, 1].map((d) => ({ dayOfWeek: d, startTime: '08:00', endTime: '11:00' }));
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }],
      teachers: [teacher(1, 'Amal', 25, mornings)],
      lessons: [lesson(1, 1, 1, 6)],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.stats.lessonsPlaced).toBe(6); // exactly the 6 available periods
  });

  it('stops at the weekly limit and says so', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }, { id: 2, name: '7B', studentCount: 20 }],
      teachers: [teacher(1, 'Amal', 4)],
      lessons: [lesson(1, 1, 1, 3), lesson(2, 1, 1, 3)],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.stats.lessonsPlaced).toBe(4);
    expect(result.unplaced.reduce((n, u) => n + u.missing, 0)).toBe(2);
    expect(result.unplaced[0].reason).toBe('Amal has reached the 4 h/week limit');
  });

  it('reports a teacher with no available periods', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }],
      teachers: [teacher(1, 'Night', 25, [{ dayOfWeek: 6, startTime: '20:00', endTime: '22:00' }])],
      lessons: [lesson(1, 1, 1, 2)],
    });
    expect(generateTimetable(input).unplaced[0]).toMatchObject({ missing: 2, reason: 'Night has no available periods' });
  });

  it('never puts a shared teacher in two classes at once', () => {
    const input = base({
      classes: [1, 2, 3, 4].map((id) => ({ id, name: `C${id}`, studentCount: 20 })),
      teachers: [teacher(1, 'Busy', 30)],
      lessons: [1, 2, 3, 4].map((c) => lesson(c, 1, 1, 7)), // 28 of 30 periods
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.unplaced).toEqual([]);
  });
});

describe('rooms', () => {
  it('reports a class no room can hold', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 35 }],
      rooms: [{ id: 10, name: 'R10', capacity: 30 }],
      teachers: [teacher(1, 'Amal')],
      lessons: [lesson(1, 1, 1, 2)],
    });
    expect(generateTimetable(input).unplaced[0].reason).toBe('No room holds 35 students');
  });

  it('keeps ordinary classes out of labs while a normal room is free', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }],
      rooms: [
        { id: 10, name: 'Computer Lab', capacity: 24, isLab: true },
        { id: 11, name: 'Room 101', capacity: 30 },
      ],
      teachers: [teacher(1, 'Amal')],
      lessons: [lesson(1, 1, 1, 4)],
    });
    const result = generateTimetable(input);
    expect(result.placements.every((p) => p.roomId === 11)).toBe(true);
  });

  it('puts subjects needing equipment only in rooms that have it (any spelling), other lessons in the home room', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }, { id: 2, name: '7B', studentCount: 20 }],
      rooms: [
        { id: 10, name: 'Salle 1', capacity: 30 },
        { id: 11, name: 'Salle 2', capacity: 30 },
        { id: 20, name: 'Labo Informatique 1', capacity: 30, isLab: true, equipment: ['PCs', 'Projector / smart board'] },
      ],
      teachers: [teacher(1, 'Amal'), teacher(2, 'Omar')],
      lessons: [
        { ...lesson(1, 1, 1, 4), requiredEquipment: 'pcs' },
        { ...lesson(2, 1, 1, 4), requiredEquipment: 'pcs' },
        lesson(1, 2, 2, 5),
        lesson(2, 2, 2, 5),
      ],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.unplaced).toEqual([]);
    const computer = result.placements.filter((p) => p.subjectId === 1);
    expect(computer.every((p) => p.roomId === 20)).toBe(true);
    for (const cls of [1, 2]) {
      const rooms = new Set(result.placements.filter((p) => p.classId === cls && p.subjectId === 2).map((p) => p.roomId));
      expect(rooms.size).toBe(1);
      expect(rooms.has(20)).toBe(false);
    }
  });

  it('explains when there are not enough lab periods', () => {
    const input = base({
      slots: week(1, 4), // one day, 4 periods
      classes: [{ id: 1, name: '7A', studentCount: 20 }, { id: 2, name: '7B', studentCount: 20 }],
      rooms: [
        { id: 10, name: 'Salle 1', capacity: 30 },
        { id: 20, name: 'Labo Technologie 1', capacity: 30, isLab: true, equipment: ['Technology workshop'] },
      ],
      teachers: [teacher(1, 'Amal'), teacher(2, 'Omar')],
      lessons: [{ ...lesson(1, 1, 1, 3), requiredEquipment: 'Technology workshop' }, { ...lesson(2, 1, 2, 3), requiredEquipment: 'Technology workshop' }],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.stats.lessonsPlaced).toBe(4); // the lab has 4 periods
    expect(result.unplaced[0].reason).toMatch(/^No room with Technology workshop for 20 students is free/);
  });

  it('ignores equipment no room has', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }],
      rooms: [{ id: 10, name: 'Salle 1', capacity: 30 }],
      teachers: [teacher(1, 'Amal')],
      lessons: [{ ...lesson(1, 1, 1, 2), requiredEquipment: 'Sports ground / gym' }],
    });
    const result = generateTimetable(input);
    expect(result.unplaced).toEqual([]);
    expect(result.placements.every((p) => p.roomId === 10)).toBe(true);
  });

  it('places lessons without rooms when the school records none', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 35 }],
      teachers: [teacher(1, 'Amal')],
      lessons: [lesson(1, 1, 1, 2)],
    });
    const result = generateTimetable(input);
    expect(result.unplaced).toEqual([]);
    expect(result.placements.every((p) => p.roomId === null)).toBe(true);
  });

  it('shares one room between two classes without clashes', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }, { id: 2, name: '7B', studentCount: 20 }],
      rooms: [{ id: 10, name: 'R10', capacity: 30 }],
      teachers: [teacher(1, 'Amal'), teacher(2, 'Omar')],
      lessons: [lesson(1, 1, 1, 12), lesson(2, 2, 2, 12)],
    });
    const result = generateTimetable(input);
    expect(validate(input, result)).toEqual([]);
    expect(result.unplaced).toEqual([]);
  });
});

describe('missing teachers', () => {
  it('reports curriculum subjects nobody is assigned to', () => {
    const input = base({
      classes: [{ id: 1, name: '7A', studentCount: 20 }],
      lessons: [lesson(1, 4, null, 3)],
    });
    expect(generateTimetable(input).unplaced).toEqual([
      expect.objectContaining({ missing: 3, teacherId: null, reason: 'No teacher is assigned to 7A for Subject 4' }),
    ]);
  });
});

describe('random schools', () => {
  // 6 classes × 26 periods on a 30-period week, 8 teachers ≤ ~22 periods each
  const randomSchool = (seed: number): TimetableInput => {
    let s = seed;
    const rnd = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    const teachers = Array.from({ length: 8 }, (_, i) => teacher(i + 1, `T${i + 1}`, 24));
    const load = new Map<number, number>();
    const lessons: TimetableInput['lessons'] = [];
    for (let c = 1; c <= 6; c++) {
      for (const [subject, periods] of [[1, 6], [2, 5], [3, 5], [4, 4], [5, 3], [6, 3]] as const) {
        const options = teachers.filter((t) => (load.get(t.id) ?? 0) + periods <= 21);
        const t = options[Math.floor(rnd() * options.length)];
        load.set(t.id, (load.get(t.id) ?? 0) + periods);
        lessons.push(lesson(c, subject, t.id, periods));
      }
    }
    return base({
      classes: Array.from({ length: 6 }, (_, i) => ({ id: i + 1, name: `C${i + 1}`, studentCount: 18 + Math.floor(rnd() * 12) })),
      rooms: Array.from({ length: 6 }, (_, i) => ({ id: 50 + i, name: `R${i}`, capacity: 24 + i * 2 })),
      teachers,
      lessons,
    });
  };

  it('never breaks a hard rule and places (nearly) everything', () => {
    let requested = 0;
    let placed = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const input = randomSchool(seed);
      const result = generateTimetable(input);
      expect(validate(input, result), `seed ${seed}`).toEqual([]);
      requested += result.stats.lessonsRequested;
      placed += result.stats.lessonsPlaced;
    }
    expect(placed / requested).toBeGreaterThan(0.98);
  });
});
