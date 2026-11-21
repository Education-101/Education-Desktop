import { describe, expect, it } from 'vitest';
import { analyzeSchool } from '../src/analysis/analyze';
import type { SchoolSnapshot } from '../src/analysis/types';

// ── tiny builders ────────────────────────────────────────────────────────────
const ENGLISH = 1;
const MATH = 2;
const PHYSICS = 3;

const school = (overrides: Partial<SchoolSnapshot> = {}): SchoolSnapshot => ({
  teachers: [],
  subjects: [
    { id: ENGLISH, name: 'English' },
    { id: MATH, name: 'Math' },
    { id: PHYSICS, name: 'Physics' },
  ],
  levels: [],
  classes: [],
  assignments: [],
  classrooms: [{ id: 1, name: 'R1', capacity: 40 }, { id: 2, name: 'R2', capacity: 40 }, { id: 3, name: 'R3', capacity: 40 }],
  weeklySlotHours: 30,
  ...overrides,
});

let nextId = 100;
const teacher = (
  name: string,
  subjectIds: number[],
  maxHoursPerWeek = 20,
  extra = {},
): SchoolSnapshot['teachers'][number] => ({
  id: nextId++,
  name,
  active: true,
  maxHoursPerWeek,
  subjectIds,
  availableHours: null,
  ...extra,
});

const level = (id: number, curriculum: [number, number][], extra = {}) => ({
  id,
  label: `Level ${id}`,
  minStudents: null,
  maxStudents: null,
  totalStudents: null,
  curriculum: curriculum.map(([subjectId, hoursPerWeek]) => ({ subjectId, hoursPerWeek })),
  ...extra,
});

const classesFor = (levelId: number, n: number, studentCount = 20) =>
  Array.from({ length: n }, (_, i) => ({
    id: levelId * 10 + i,
    name: `${levelId}${'ABCDEFGH'[i]}`,
    levelId,
    studentCount,
  }));

const ids = (s: SchoolSnapshot) => analyzeSchool(s).issues.map((i) => i.id);
const issue = (s: SchoolSnapshot, id: string) => {
  const found = analyzeSchool(s).issues.find((i) => i.id === id);
  if (!found) throw new Error(`no issue ${id}; got ${ids(s).join(', ')}`);
  return found;
};

// ── staffing ─────────────────────────────────────────────────────────────────
describe('subject hours', () => {
  it('finds the 10 missing English hours (30 needed, 2 teachers × 10)', () => {
    const s = school({
      levels: [level(7, [[ENGLISH, 10]])],
      classes: classesFor(7, 3),
      teachers: [teacher('Amal', [ENGLISH], 10), teacher('Omar', [ENGLISH], 10)],
    });
    const short = issue(s, `subject-short-${ENGLISH}`);
    expect(short.severity).toBe('error');
    expect(short.title).toBe('English is 10 h/week short');
    expect(short.solutions[0]).toBe('Hire an English teacher for 10 h/week');
    expect(short.detail).toBe(
      'English needs 30 h/week across 3 classes; Amal and Omar can give 20 h/week.',
    );
    expect(analyzeSchool(s).summary.subjects).toEqual([
      { subjectId: ENGLISH, name: 'English', hoursNeeded: 30, hoursCovered: 20, qualifiedTeachers: 2 },
    ]);
  });

  it('does not count a shared teacher twice', () => {
    // Sara can teach both, but has only 10 h: one subject must go short
    const s = school({
      levels: [level(7, [[MATH, 10], [PHYSICS, 10]])],
      classes: classesFor(7, 1),
      teachers: [teacher('Sara', [MATH, PHYSICS], 10)],
    });
    const { summary } = analyzeSchool(s);
    expect(summary.hoursNeeded).toBe(20);
    expect(summary.hoursCovered).toBe(10);
    expect(summary.errors).toBe(1);
  });

  it('routes hours so shared teachers fill the right gaps', () => {
    // Sara (Math+Physics) must take Physics, since only Badr can do Math
    const s = school({
      levels: [level(7, [[MATH, 10], [PHYSICS, 10]])],
      classes: classesFor(7, 1),
      teachers: [teacher('Sara', [MATH, PHYSICS], 10), teacher('Badr', [MATH], 10)],
    });
    expect(analyzeSchool(s).summary.hoursCovered).toBe(20);
    expect(ids(s).filter((id) => id.startsWith('subject-'))).toEqual([]);
  });

  it('suggests teachers with free time who could take the subject on', () => {
    const s = school({
      levels: [level(7, [[ENGLISH, 10]])],
      classes: classesFor(7, 2),
      teachers: [teacher('Amal', [ENGLISH], 10), teacher('Karim', [MATH], 18)],
    });
    expect(issue(s, `subject-short-${ENGLISH}`).solutions).toContain(
      "Add English to Karim's subjects (18 h/week free)",
    );
  });

  it('reports a subject nobody teaches', () => {
    const s = school({
      levels: [level(7, [[PHYSICS, 4]])],
      classes: classesFor(7, 2),
      teachers: [teacher('Amal', [ENGLISH])],
    });
    const none = issue(s, `subject-no-teacher-${PHYSICS}`);
    expect(none.detail).toContain('needs 8 h/week across 2 classes');
  });

  it('leaves inactive teachers out of the hours', () => {
    const s = school({
      levels: [level(7, [[ENGLISH, 10]])],
      classes: classesFor(7, 1),
      teachers: [teacher('Gone', [ENGLISH], 20, { active: false })],
    });
    expect(ids(s)).toContain(`subject-no-teacher-${ENGLISH}`);
  });
});

// ── classes ──────────────────────────────────────────────────────────────────
describe('students and classes', () => {
  it('needs another class when students outnumber places', () => {
    const s = school({
      levels: [level(7, [], { totalStudents: 95, maxStudents: 23 })],
      classes: classesFor(7, 4, 23).map((c, i) => ({ ...c, studentCount: i === 0 ? 26 : 23 })),
    });
    const few = issue(s, 'level-too-few-classes-7');
    expect(few.title).toBe('Level 7 needs 1 more class');
    expect(few.detail).toBe('95 students with at most 23 per class need 5 classes; there are 4.');
    expect(few.solutions).toEqual([
      'Add 1 class to Level 7',
      'Or allow up to 24 students per class (now 23)',
    ]);
  });

  it('suggests merging when classes are too small', () => {
    const s = school({
      levels: [level(7, [], { totalStudents: 40, minStudents: 15, maxStudents: 30 })],
      classes: classesFor(7, 4, 10),
    });
    expect(issue(s, 'level-too-many-classes-7').solutions[0]).toBe('Merge into 2 classes');
  });

  it('notices students not placed in any class', () => {
    const s = school({
      levels: [level(7, [], { totalStudents: 50 })],
      classes: classesFor(7, 2, 20),
    });
    expect(issue(s, 'level-student-mismatch-7').title).toBe(
      'Level 7: 10 students not placed in a class',
    );
  });

  it('suggests moving students out of an overfull class', () => {
    const s = school({
      levels: [level(7, [], { maxStudents: 25 })],
      classes: [
        { id: 1, name: '7A', levelId: 7, studentCount: 29 },
        { id: 2, name: '7B', levelId: 7, studentCount: 20 },
      ],
    });
    expect(issue(s, 'class-over-max-1').solutions[0]).toBe('Move 4 students to 7B (20/25)');
  });
});

// ── assignments ──────────────────────────────────────────────────────────────
describe('assignments', () => {
  const base = () => {
    const amal = teacher('Amal', [ENGLISH], 10);
    const omar = teacher('Omar', [ENGLISH, MATH], 20);
    return {
      amal,
      omar,
      snapshot: school({
        levels: [level(7, [[ENGLISH, 6], [MATH, 4]])],
        classes: classesFor(7, 2),
        teachers: [amal, omar],
      }),
    };
  };

  it('says nothing per class until anything is assigned', () => {
    expect(ids(base().snapshot)).toContain('assignments-none');
  });

  it('lists missing subjects per class with the best free teacher', () => {
    const { amal, omar, snapshot } = base();
    snapshot.assignments = [{ teacherId: amal.id, classId: 70, subjectId: ENGLISH, maxHoursPerWeek: null }];
    const missing = issue(snapshot, 'class-missing-teachers-70');
    expect(missing.title).toBe('7A has no teacher for 1 subject');
    expect(missing.solutions).toEqual(['Math: assign Omar (20 h/week free)']);
    expect(issue(snapshot, 'class-missing-teachers-71').solutions).toContain(
      'English: assign Omar (20 h/week free)',
    );
    void omar;
  });

  it('flags a teacher assigned beyond their limit and availability', () => {
    const { amal, snapshot } = base();
    amal.availableHours = 8;
    snapshot.assignments = [
      { teacherId: amal.id, classId: 70, subjectId: ENGLISH, maxHoursPerWeek: null },
      { teacherId: amal.id, classId: 71, subjectId: ENGLISH, maxHoursPerWeek: null },
    ];
    expect(issue(snapshot, `teacher-overloaded-${amal.id}`).detail).toBe(
      "Amal's limit is 10 h/week: 2 h/week too many. The timetable leaves those lessons out.",
    );
    expect(issue(snapshot, `teacher-unavailable-${amal.id}`).detail).toBe(
      'Assigned 12 h/week, available 8 h/week.',
    );
  });

  it('warns about inactive teachers and off-curriculum assignments', () => {
    const { amal, snapshot } = base();
    amal.active = false;
    snapshot.assignments = [
      { teacherId: amal.id, classId: 70, subjectId: ENGLISH, maxHoursPerWeek: null },
      { teacherId: amal.id, classId: 71, subjectId: PHYSICS, maxHoursPerWeek: 2 },
    ];
    const found = ids(snapshot);
    expect(found).toContain(`inactive-assigned-${amal.id}-70-${ENGLISH}`);
    expect(found).toContain(`assignment-off-curriculum-${amal.id}-71-${PHYSICS}`);
  });
});

// ── rooms and schedule ───────────────────────────────────────────────────────
describe('rooms and the week', () => {
  it('catches classes too big for any room and too few rooms', () => {
    const s = school({
      levels: [level(7, [])],
      classes: classesFor(7, 3, 35),
      classrooms: [{ id: 1, name: 'R1', capacity: 30 }],
    });
    const found = ids(s);
    expect(found).toContain('class-no-room-70');
    expect(issue(s, 'rooms-too-few').title).toBe('3 classes share 1 classroom');
  });

  it('checks equipped rooms against the hours that need them, and PCs per student', () => {
    const s = school({
      subjects: [
        { id: ENGLISH, name: 'English' },
        { id: MATH, name: 'Informatique', requiredEquipment: 'PCs' },
        { id: PHYSICS, name: 'Sport', requiredEquipment: 'Sports ground / gym' },
      ],
      levels: [level(7, [[MATH, 4], [PHYSICS, 2]])],
      classes: classesFor(7, 10), // 40 h of Informatique, 20 h of Sport
      classrooms: [
        { id: 1, name: 'R1', capacity: 40 },
        { id: 2, name: 'Labo Informatique 1', capacity: 40, equipment: [{ name: 'PCs', quantity: 10 }] },
      ],
      weeklySlotHours: 30,
    });
    const short = issue(s, 'equipment-short-pcs');
    expect(short.title).toBe('Not enough rooms with PCs: 40 h/week needed');
    expect(short.solutions[0]).toBe('Add PCs to 1 more room');
    expect(issue(s, 'equipment-missing-sports-ground-gym')).toMatchObject({ severity: 'warning', title: 'No room has Sports ground / gym for Sport' });
    // 20 students per class, 10 PCs: 2 per PC is fine
    expect(ids(s)).not.toContain('equipment-crowded-pcs');
    const crowded = { ...s, classes: s.classes.map((c) => ({ ...c, studentCount: 25 })) };
    expect(issue(crowded, 'equipment-crowded-pcs').title).toBe('10 classes have more than 2 students per PC');
  });

  it('catches a curriculum longer than the timetable', () => {
    const s = school({
      levels: [level(7, [[ENGLISH, 20], [MATH, 15]])],
      classes: classesFor(7, 1),
      weeklySlotHours: 30,
    });
    expect(issue(s, 'level-week-too-long-7').solutions[0]).toBe('Cut 5 h/week from Level 7\'s subjects');
  });

  it('notes skipped checks when rooms and slots are missing', () => {
    const s = school({
      levels: [level(7, [])],
      classes: classesFor(7, 1),
      classrooms: [],
      weeklySlotHours: null,
    });
    expect(ids(s)).toEqual(expect.arrayContaining(['rooms-none', 'schedule-no-slots']));
  });
});

describe('overall', () => {
  it('finds nothing wrong with a well-staffed school', () => {
    const amal = teacher('Amal', [ENGLISH], 20);
    const omar = teacher('Omar', [MATH], 20);
    const s = school({
      levels: [level(7, [[ENGLISH, 6], [MATH, 4]], { totalStudents: 40, maxStudents: 25, minStudents: 15 })],
      classes: classesFor(7, 2, 20),
      teachers: [amal, omar],
      assignments: [70, 71].flatMap((classId) => [
        { teacherId: amal.id, classId, subjectId: ENGLISH, maxHoursPerWeek: null },
        { teacherId: omar.id, classId, subjectId: MATH, maxHoursPerWeek: null },
      ]),
    });
    expect(analyzeSchool(s).issues).toEqual([]);
  });

  it('lists errors before warnings before notes', () => {
    const s = school({
      levels: [level(7, [[ENGLISH, 10]], { totalStudents: 50 })],
      classes: classesFor(7, 1),
      classrooms: [],
    });
    const order = analyzeSchool(s).issues.map((i) => i.severity);
    expect(order).toEqual([...order].sort((a, b) => ['error', 'warning', 'info'].indexOf(a) - ['error', 'warning', 'info'].indexOf(b)));
    expect(order[0]).toBe('error');
  });

  it('handles an empty school', () => {
    const empty = school({ subjects: [], classrooms: [], weeklySlotHours: null });
    expect(ids(empty)).toEqual(['setup-no-levels', 'setup-no-teachers']);
  });
});
