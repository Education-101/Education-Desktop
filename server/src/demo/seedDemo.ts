import type { Db } from '../db';
import { hashPassword } from '../lib/password';
import { KIND_DEFAULTS } from '../lib/equipment';
import { generateAndSaveTimetable } from '../timetable/save';
import { LYCEE_NAME, seedLyceeLkbir } from './lyceeLkbir';
import { seedClassLife, seedClassLists, seedDemoNotifications } from './classLife';

/*
 * Dummy data for trying the app.
 *
 *  Al Noor School     – complete and healthy: the timetable places every lesson.
 *  Riverside Academy  – planted problems for the Issues page (see comments).
 *  Lycée Lkbir        – a Tunisian lycée, 35 classes (see lyceeLkbir.ts).
 *
 * Logins (all use DEMO_PASSWORD):
 *  owner@demo.school  super admin
 *  amal@demo.school   admin: manages Al Noor, can only view Riverside
 *  sami@demo.school   admin: can only view Riverside
 */

export const DEMO_PASSWORD = 'demo-password';
export const DEMO_USERS = [
  { email: 'owner@demo.school', name: 'Hazem (Owner)', role: 'Super admin' },
  { email: 'amal@demo.school', name: 'Amal Haddad', role: 'Admin — manages Al Noor, views Riverside' },
  { email: 'sami@demo.school', name: 'Sami Khoury', role: 'Admin — views Riverside only' },
];

const PERIODS_6 = [
  ['08:00', '09:00'],
  ['09:00', '10:00'],
  ['10:00', '11:00'],
  ['11:15', '12:15'],
  ['12:15', '13:15'],
  ['13:15', '14:15'],
] as const;

const TEACHER_NAMES = [
  'Sarah Johnson', 'Omar Farouk', 'Leila Mansour', 'Karim Saleh', 'Nadia Aziz', 'Youssef Haddad',
  'Rania Khalil', 'Tariq Nasser', 'Mona Fathi', 'Ali Rahman', 'Huda Samir', 'Fadi Barakat',
  'Lina Odeh', 'Bilal Darwish', 'Salma Yousef', 'Ziad Hamdan', 'Dina Rizk', 'Hassan Jaber',
  'Maya Sabbagh', 'Walid Ghanem', 'Noor Kassem', 'Rami Issa', 'Yara Tamimi', 'Samir Awad',
];

type Curriculum = Record<string, number>; // subject → hours/week

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Seeds everything. Expects an empty database. */
export const seedDemo = async (db: Db) => {
  let nameIndex = 0;
  const nextName = () => TEACHER_NAMES[nameIndex++ % TEACHER_NAMES.length];

  const school = (name: string, extra: object = {}) => db.school.create({ data: { name, ...extra } });

  const week = async (schoolId: number, days: number[], periods: readonly (readonly [string, string])[]) => {
    await db.timeSlot.createMany({
      data: days.flatMap((dayOfWeek) =>
        periods.map(([startTime, endTime], i) => ({
          schoolId,
          dayOfWeek,
          startTime,
          endTime,
          durationMinutes: minutes(endTime) - minutes(startTime),
          slotNumber: i + 1,
        })),
      ),
    });
  };

  const subjects = async (schoolId: number, names: string[]) => {
    const map = new Map<string, number>();
    for (const name of names) {
      const s = await db.subject.create({ data: { schoolId, name, code: name.slice(0, 3).toUpperCase() } });
      map.set(name, s.id);
    }
    return map;
  };

  const level = async (
    schoolId: number,
    subjectIds: Map<string, number>,
    data: { levelNumber: number; branch?: string; totalStudents: number; maxStudents: number; minStudents: number },
    curriculum: Curriculum,
    classSizes: Record<string, number>,
  ) => {
    const lv = await db.level.create({ data: { schoolId, ...data } });
    await db.levelSubject.createMany({
      data: Object.entries(curriculum).map(([name, hoursPerWeek]) => ({
        levelId: lv.id,
        subjectId: subjectIds.get(name) as number,
        hoursPerWeek,
      })),
    });
    const classes = [];
    for (const [name, studentCount] of Object.entries(classSizes)) {
      classes.push(await db.class.create({ data: { schoolId, levelId: lv.id, name, studentCount } }));
    }
    return { level: lv, classes, curriculum };
  };

  /**
   * Hires enough teachers for a group of subjects and spreads the classes
   * between them (each teacher can teach every subject in the group).
   */
  const staff = async (
    schoolId: number,
    subjectIds: Map<string, number>,
    levels: { classes: { id: number }[]; curriculum: Curriculum }[],
    group: string[],
    maxHours = 20,
  ) => {
    const work = levels.flatMap((l) =>
      l.classes.flatMap((c) =>
        group.filter((s) => l.curriculum[s]).map((s) => ({ classId: c.id, subject: s, hours: l.curriculum[s] })),
      ),
    );
    const demand = work.reduce((n, w) => n + w.hours, 0);
    const teachers = [];
    for (let i = 0; i < Math.max(1, Math.ceil(demand / (maxHours - 2))); i++) {
      const t = await db.teacher.create({
        data: { schoolId, name: nextName(), maxHoursPerWeek: maxHours, status: 'Active', email: null },
      });
      await db.teacherSubject.createMany({
        data: group.map((s) => ({ teacherId: t.id, subjectId: subjectIds.get(s) as number })),
      });
      teachers.push({ id: t.id, load: 0 });
    }
    for (const w of work.sort((a, b) => b.hours - a.hours)) {
      const t = teachers.sort((a, b) => a.load - b.load)[0];
      t.load += w.hours;
      await db.teacherClass.create({
        data: { teacherId: t.id, classId: w.classId, subjectId: subjectIds.get(w.subject) as number },
      });
    }
  };

  type Kind = 'SCIENCE' | 'INFORMATIQUE' | 'SPORT' | 'PHYSIC' | 'TECHNIQUE';
  const rooms = async (schoolId: number, list: [string, number, Kind[]?][]) => {
    for (const [name, capacity, labs = []] of list) {
      // equipment of each kind the room is (a classroom gets a projector)
      const equipment = (labs.length ? labs : (['NORMAL'] as const)).flatMap((k) => KIND_DEFAULTS[k].equipment);
      await db.classroom.create({
        data: {
          schoolId,
          name,
          capacity,
          labs,
          building: name.startsWith('Room') ? 'Main building' : 'Annex',
          equipment: { create: [...new Map(equipment.map((e) => [e.name, e])).values()] },
        },
      });
    }
  };

  // ── Al Noor School: complete and healthy ──────────────────────────────────
  const alNoor = await school('Al Noor School', {
    code: 'ALNOOR',
    address: '12 Garden Street, Amman',
    phone: '+962 6 555 0101',
    email: 'office@alnoor.example',
  });
  const an = await subjects(alNoor.id, [
    'Arabic', 'English', 'French', 'Math', 'Science', 'Physics',
    'History', 'Geography', 'Computer Science', 'Sport', 'Art',
  ]);
  const general: Curriculum = {
    Arabic: 5, English: 4, French: 2, Math: 5, Science: 3,
    History: 2, Geography: 2, 'Computer Science': 1, Sport: 2,
  };
  const anLevels = [
    await level(alNoor.id, an, { levelNumber: 7, totalStudents: 70, maxStudents: 25, minStudents: 15 }, general, { '7A': 24, '7B': 23, '7C': 23 }),
    await level(alNoor.id, an, { levelNumber: 8, totalStudents: 48, maxStudents: 25, minStudents: 15 }, general, { '8A': 24, '8B': 24 }),
    await level(alNoor.id, an, { levelNumber: 9, totalStudents: 47, maxStudents: 25, minStudents: 15 }, general, { '9A': 24, '9B': 23 }),
    await level(
      alNoor.id, an,
      { levelNumber: 10, branch: 'Science', totalStudents: 22, maxStudents: 25, minStudents: 12 },
      { Arabic: 4, English: 4, Math: 6, Physics: 4, Science: 3, French: 2, 'Computer Science': 1, Sport: 2 },
      { '10S': 22 },
    ),
    await level(
      alNoor.id, an,
      { levelNumber: 10, branch: 'Arts', totalStudents: 20, maxStudents: 25, minStudents: 12 },
      { Arabic: 6, English: 5, French: 4, History: 4, Geography: 3, Math: 2, Art: 2 },
      { '10A': 20 },
    ),
  ];
  for (const group of [['Arabic'], ['English'], ['French'], ['Math'], ['Science', 'Physics'], ['History', 'Geography'], ['Computer Science', 'Art'], ['Sport']]) {
    await staff(alNoor.id, an, anLevels, group);
  }
  await rooms(alNoor.id, [
    ...Array.from({ length: 9 }, (_, i): [string, number] => [`Room ${101 + i}`, 30]),
    ['Science Lab', 28, ['SCIENCE', 'PHYSIC']],
    ['Computer Lab', 26, ['INFORMATIQUE']],
    ['Sports Hall', 60, ['SPORT']],
  ]);
  await week(alNoor.id, [0, 1, 2, 3, 4], PERIODS_6);
  await generateAndSaveTimetable(db, alNoor.id);
  // published: the demo's teacher, student and parent accounts are Al Noor's
  await db.school.update({ where: { id: alNoor.id }, data: { timetablePublishedAt: new Date() } });

  // ── Riverside Academy: planted problems ───────────────────────────────────
  const riverside = await school('Riverside Academy', {
    code: 'RIVER',
    address: '4 River Road, Irbid',
    phone: '+962 2 555 0202',
  });
  const rv = await subjects(riverside.id, ['English', 'Math', 'Science', 'Arabic', 'Art']);
  const rvCurriculum: Curriculum = { English: 5, Math: 5, Science: 4, Arabic: 4, Art: 2 };
  // 95 students, at most 23 per class → needs 5 classes, has 4; 7A is over the limit
  const rvLevel = await level(
    riverside.id, rv,
    { levelNumber: 7, totalStudents: 95, maxStudents: 23, minStudents: 15 },
    rvCurriculum,
    { '7A': 26, '7B': 23, '7C': 23, '7D': 23 },
  );
  const teacher = async (name: string, subject: string, maxHoursPerWeek: number, extra: object = {}) => {
    const t = await db.teacher.create({
      data: { schoolId: riverside.id, name, maxHoursPerWeek, status: 'Active', ...extra },
    });
    await db.teacherSubject.create({ data: { teacherId: t.id, subjectId: rv.get(subject) as number } });
    return t;
  };
  const assign = (teacherId: number, classIndex: number, subject: string) =>
    db.teacherClass.create({
      data: { teacherId, classId: rvLevel.classes[classIndex].id, subjectId: rv.get(subject) as number },
    });

  // English needs 4 × 5 = 20 h/week; two teachers at 8 h give only 16
  const eng1 = await teacher('Grace Miller', 'English', 8);
  const eng2 = await teacher('Peter Adams', 'English', 8);
  for (const i of [0, 1]) await assign(eng1.id, i, 'English');
  for (const i of [2, 3]) await assign(eng2.id, i, 'English');
  // Math is fine: 20 h needed, 22 h available
  const math = await teacher('Fatima Zahra', 'Math', 22);
  for (const i of [0, 1, 2, 3]) await assign(math.id, i, 'Math');
  // Science is fine
  const sci = await teacher('Khaled Amin', 'Science', 18);
  for (const i of [0, 1, 2, 3]) await assign(sci.id, i, 'Science');
  // Art: 8 h needed, but the teacher is only available Monday and Tuesday mornings (6 h)
  const art = await teacher('Huda Najjar', 'Art', 10);
  for (const day of [0, 1]) {
    await db.teacherAvailability.create({
      data: { teacherId: art.id, dayOfWeek: day, startTime: '08:00', endTime: '11:00' },
    });
  }
  for (const i of [0, 1, 2, 3]) await assign(art.id, i, 'Art');
  // Arabic: nobody teaches it
  // A teacher who left but is still listed
  await teacher('Ahmad Said', 'Math', 20, { status: 'Inactive' });
  // 4 classes, 3 rooms
  await rooms(riverside.id, [['Room 1', 30], ['Room 2', 30], ['Room 3', 25]]);
  await week(riverside.id, [0, 1, 2, 3, 4], PERIODS_6.slice(0, 5));

  // ── Users ─────────────────────────────────────────────────────────────────
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  await db.user.create({
    data: { email: 'owner@demo.school', name: 'Hazem (Owner)', role: 'SUPER_ADMIN', passwordHash },
  });
  await db.user.create({
    data: {
      email: 'amal@demo.school',
      name: 'Amal Haddad',
      passwordHash,
      schools: {
        create: [
          { schoolId: alNoor.id, access: 'MANAGE' },
          { schoolId: riverside.id, access: 'VIEW' },
        ],
      },
    },
  });
  await db.user.create({
    data: {
      email: 'sami@demo.school',
      name: 'Sami Khoury',
      passwordHash,
      schools: { create: [{ schoolId: riverside.id, access: 'VIEW' }] },
    },
  });

  const lyceeId = await seedLyceeLkbir(db);
  await seedClassLife(db, DEMO_PASSWORD);
  await seedDemoNotifications(db);
  await seedClassLists(db);
  await seedSchoolYears(db);

  return { alNoorId: alNoor.id, riversideId: riverside.id, lyceeId };
};

/**
 * Brings an existing demo database up to date with schools added to the demo
 * later, without touching anything the user changed.
 */
export const addMissingDemoSchools = async (db: Db) => {
  const added: string[] = [];
  if (!(await db.school.findFirst({ where: { name: LYCEE_NAME } }))) {
    await seedLyceeLkbir(db);
    added.push(LYCEE_NAME);
  }
  if (await seedClassLife(db, DEMO_PASSWORD)) added.push('Al Noor 7A students, attendance and app accounts');
  if (await seedDemoNotifications(db)) added.push('notifications for the student and parent apps');
  if (await seedClassLists(db)) added.push('class lists for the other Al Noor classes');
  if (await seedSchoolYears(db)) added.push('school year dates (first week = week A)');
  return added;
};

/** The demo schools' year 2026-2027: the first school week is week A. Only schools without dates get them. */
const DEMO_YEARS: Record<string, { yearStart: string; semester2Start: string; yearEnd: string }> = {
  'Al Noor School': { yearStart: '2026-09-07', semester2Start: '2027-01-25', yearEnd: '2027-06-25' },
  'Riverside Academy': { yearStart: '2026-09-07', semester2Start: '2027-01-25', yearEnd: '2027-06-25' },
  [LYCEE_NAME]: { yearStart: '2026-09-15', semester2Start: '2027-01-04', yearEnd: '2027-06-30' },
};
export const seedSchoolYears = async (db: Db) => {
  let set = 0;
  for (const [name, year] of Object.entries(DEMO_YEARS)) {
    set += (await db.school.updateMany({ where: { name, yearStart: null }, data: year })).count;
  }
  return set > 0;
};
