import { describe, expect, it } from 'vitest';
import { examDates, planExams } from '../src/exams/generate';
import type { ExamInput, ExamPlan } from '../src/exams/types';

// ── builders ─────────────────────────────────────────────────────────────────
const classes = (prefix: string, n: number, size = 30) =>
  Array.from({ length: n }, (_, i) => ({ id: prefix.charCodeAt(0) * 100 + i, name: `${prefix}${i + 1}`, studentCount: size }));
const rooms = (n: number, capacity = 36) => Array.from({ length: n }, (_, i) => ({ id: 500 + i, name: `S${i + 1}`, capacity }));
const teachers = (n: number) => Array.from({ length: n }, (_, i) => ({ id: 900 + i, name: `T${String(i + 1).padStart(2, '0')}`, availability: [] }));

const base = (overrides: Partial<ExamInput> = {}): ExamInput => ({
  dates: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'],
  sittings: [
    { startTime: '08:00', endTime: '10:00' },
    { startTime: '10:30', endTime: '12:30' },
  ],
  levels: [
    {
      id: 1,
      label: 'Bac Math',
      classes: classes('M', 2),
      subjects: [
        { subjectId: 1, name: 'Mathématiques', isMain: true, minutes: 120 },
        { subjectId: 2, name: 'Physique', isMain: true, minutes: 120 },
        { subjectId: 3, name: 'Arabe', isMain: false, minutes: 60 },
        { subjectId: 4, name: 'Art', isMain: false, minutes: 60 },
      ],
    },
    {
      id: 2,
      label: 'Bac Lettres',
      classes: classes('L', 3),
      subjects: [
        { subjectId: 3, name: 'Arabe', isMain: true, minutes: 120 },
        { subjectId: 5, name: 'Français', isMain: true, minutes: 120 },
        { subjectId: 1, name: 'Mathématiques', isMain: false, minutes: 60 },
      ],
    },
  ],
  rooms: rooms(6),
  teachers: teachers(12),
  supervisorsPerRoom: 2,
  ...overrides,
});

/** Every hard rule; returns the problems found. */
const validate = (input: ExamInput, plan: ExamPlan) => {
  const problems: string[] = [];
  const seen = new Set<string>();
  const sittingOf = (e: ExamPlan['exams'][number]) => `${e.date}@${e.startTime}`;
  for (const e of plan.exams) {
    const level = input.levels.find((l) => l.id === e.levelId)!;
    const sitting = input.sittings.find((s) => s.startTime === e.startTime);
    if (!sitting || e.endTime > sitting.endTime) problems.push(`exam ${e.levelId}/${e.subjectId} outside a sitting`);
    if (e.papers.length !== level.classes.length) problems.push(`level ${e.levelId} not all classes sit ${e.subjectId}`);
    const once = (key: string) => {
      if (seen.has(key)) problems.push(`double: ${key}`);
      seen.add(key);
    };
    once(`level ${e.levelId} ${sittingOf(e)}`);
    for (const p of e.papers) {
      if (p.roomId !== null) once(`room ${p.roomId} ${sittingOf(e)}`);
      const cls = level.classes.find((c) => c.id === p.classId)!;
      const room = input.rooms.find((r) => r.id === p.roomId);
      if (room && room.capacity < cls.studentCount) problems.push(`room ${room.id} too small`);
      if (p.supervisorIds.length !== input.supervisorsPerRoom) problems.push(`room ${p.roomId}: ${p.supervisorIds.length} supervisors`);
      for (const t of p.supervisorIds) once(`teacher ${t} ${sittingOf(e)}`);
    }
  }
  return problems;
};

describe('exam planner', () => {
  it('plans every exam: whole level at once, each class in its own room, with supervisors', () => {
    const input = base();
    const plan = planExams(input);
    expect(validate(input, plan)).toEqual([]);
    expect(plan.unplaced).toEqual([]);
    expect(plan.stats).toMatchObject({ examsRequested: 7, examsPlaced: 7, papers: 2 * 4 + 3 * 3, supervisions: 2 * (2 * 4 + 3 * 3) });
  });

  it('never puts main exams on two exam days in a row, and keeps one exam a day per level', () => {
    const input = base();
    const plan = planExams(input);
    for (const level of input.levels) {
      const isMain = (subjectId: number) => level.subjects.find((s) => s.subjectId === subjectId)!.isMain;
      const mine = plan.exams.filter((e) => e.levelId === level.id);
      const mainDays = mine.filter((e) => isMain(e.subjectId)).map((e) => input.dates.indexOf(e.date)).sort();
      for (let i = 1; i < mainDays.length; i++) expect(mainDays[i] - mainDays[i - 1]).toBeGreaterThan(1);
      expect(mainDays[0]).toBe(0); // and the session starts with a main one
      expect(new Set(mine.map((e) => e.date)).size).toBe(mine.length); // one a day
    }
  });

  it('ends an exam after its own length, not the sitting', () => {
    const plan = planExams(base());
    const arabicMath = plan.exams.find((e) => e.levelId === 1 && e.subjectId === 3)!;
    expect(arabicMath.endTime).toBe(`${String(Number(arabicMath.startTime.slice(0, 2)) + 1).padStart(2, '0')}${arabicMath.startTime.slice(2)}`);
  });

  it('shares supervision evenly', () => {
    const plan = planExams(base());
    const duties = new Map<number, number>();
    for (const e of plan.exams) for (const p of e.papers) for (const t of p.supervisorIds) duties.set(t, (duties.get(t) ?? 0) + 1);
    const counts = [...duties.values()];
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it('explains what is missing', () => {
    expect(planExams(base({ sittings: [{ startTime: '08:00', endTime: '09:00' }] })).unplaced[0].reason).toBe(
      'No sitting is long enough for a 2 h exam',
    );
    expect(planExams(base({ rooms: rooms(2) })).unplaced.find((u) => u.levelId === 2)?.reason).toBe(
      'Not enough free rooms for its 3 classes in any free sitting',
    );
    expect(planExams(base({ teachers: teachers(3) })).unplaced.find((u) => u.levelId === 2)?.reason).toBe(
      'Not enough free supervisors (6 needed) in any free sitting',
    );
    expect(planExams(base({ dates: ['2026-12-14'], sittings: [{ startTime: '08:00', endTime: '10:00' }] })).unplaced.find((u) => u.levelId === 1)?.reason).toBe(
      'No free sitting left for Bac Math: add exam days or sittings',
    );
  });

  it('only uses teachers when they are available', () => {
    const input = base({
      teachers: teachers(12).map((t, i) => (i < 6 ? { ...t, availability: [{ dayOfWeek: 0, startTime: '08:00', endTime: '12:30' }] } : t)),
    });
    const plan = planExams(input);
    expect(validate(input, plan)).toEqual([]);
    for (const e of plan.exams) {
      if (e.date === '2026-12-14') continue; // Monday
      for (const p of e.papers) expect(p.supervisorIds.every((t) => t >= 906)).toBe(true);
    }
  });
});

describe('exam dates', () => {
  it('lists the days between two dates on the chosen weekdays', () => {
    // Fri 11 Dec 2026 → Tue 15 Dec, Monday–Saturday
    expect(examDates('2026-12-11', '2026-12-15', [0, 1, 2, 3, 4, 5])).toEqual(['2026-12-11', '2026-12-12', '2026-12-14', '2026-12-15']);
  });
});
