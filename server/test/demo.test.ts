// Keeps the demo data honest: Al Noor stays healthy, Riverside keeps its planted problems.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEMO_PASSWORD, DEMO_USERS, seedDemo } from '../src/demo/seedDemo';
import { DEMO_APP_USERS, seedClassLife } from '../src/demo/classLife';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let ids: Awaited<ReturnType<typeof seedDemo>>;
let owner: string;

beforeAll(async () => {
  server = await startTestServer();
  ids = await seedDemo(server.db);
  const login = await server.call('POST', '/auth/login', { email: 'owner@demo.school', password: DEMO_PASSWORD });
  owner = login.body.data.token;
}, 120_000);

afterAll(async () => {
  await server?.close();
});

const get = async (path: string, token = owner) => (await server.call('GET', path, undefined, token)).body.data;

describe('demo data', () => {
  it('signs in every demo user and shows them the right schools', async () => {
    const seen: Record<string, string[]> = {};
    for (const u of DEMO_USERS) {
      const res = await server.call('POST', '/auth/login', { email: u.email, password: DEMO_PASSWORD });
      expect(res.status, u.email).toBe(200);
      seen[u.email] = (await get('/schools', res.body.data.token)).map((s: { name: string; access: string }) => `${s.name}:${s.access}`);
    }
    expect(seen).toEqual({
      'owner@demo.school': ['Al Noor School:MANAGE', 'Lycée Lkbir:MANAGE', 'Riverside Academy:MANAGE'],
      'amal@demo.school': ['Al Noor School:MANAGE', 'Riverside Academy:VIEW'],
      'sami@demo.school': ['Riverside Academy:VIEW'],
    });
  });

  it('Al Noor is healthy with a complete timetable', async () => {
    const analysis = await get(`/schools/${ids.alNoorId}/analysis`);
    expect(analysis.issues).toEqual([]);
    const timetable = await get(`/schools/${ids.alNoorId}/timetable`);
    expect(timetable.lessonsPlaced).toBe(timetable.lessonsRequested);
    expect(timetable.lessonsRequested).toBeGreaterThan(200);
  });

  it('Lycée Lkbir: one Generate creates 35 classes, assigns teachers, schedules everything', async () => {
    const id = ids.lyceeId;
    // entered like a real school: no classes, no assignments yet
    expect(await get(`/schools/${id}/classes`)).toHaveLength(0);
    const teachers = await server.db.teacher.findMany({ where: { schoolId: id } });
    expect(teachers.every((t) => t.maxHoursPerWeek === 20)).toBe(true);

    const started = Date.now();
    const generated = await server.call(
      'POST',
      `/schools/${id}/timetable/generate`,
      { buildClasses: true, assignTeachers: true },
      owner,
    );
    const seconds = (Date.now() - started) / 1000;
    const { stats, unplaced, steps, entries } = generated.body.data;
    console.log(`Lycée Lkbir: ${steps.classesCreated.length} classes, ${steps.teachersAssigned} assignments, ${teachers.length} teachers, ${stats.lessonsPlaced}/${stats.lessonsRequested} lessons in ${seconds}s`);
    for (const m of steps.teachersMissing) console.log(`  no teacher: ${m.className} ${m.subjectName}: ${m.reason}`);
    for (const u of unplaced) console.log(`  ${u.className} ${u.subjectName} ×${u.missing}: ${u.reason}`);

    expect(steps.classesCreated).toHaveLength(35);
    expect(steps.teachersMissing).toEqual([]);
    expect(unplaced).toEqual([]);

    // lab subjects only in their rooms
    const roomsFor = (subject: string) =>
      new Set(entries.filter((e: { subject: { name: string } }) => e.subject.name === subject).map((e: { classroom: { name: string } }) => e.classroom.name.replace(/ \d+$/, '')));
    expect([...roomsFor('Informatique')]).toEqual(['Labo Informatique']);
    expect([...roomsFor('Technologie')]).toEqual(['Labo Technologie']);
    expect([...roomsFor('Éducation physique')]).toEqual(['Salle de sport']);

    // and the school is healthy afterwards
    const analysis = await get(`/schools/${id}/analysis`);
    const problems = analysis.issues.filter((i: { severity: string }) => i.severity !== 'info');
    expect(problems.map((i: { title: string }) => i.title)).toEqual([]);
  }, 120_000);

  it('Lycée Lkbir: plans the semester 1 exams (main subjects first, 2 supervisors a room)', async () => {
    const id = ids.lyceeId;
    const sessions = await get(`/schools/${id}/exam-sessions`);
    expect(sessions.map((s: { name: string }) => s.name)).toEqual(['Semester 1 exams', 'Semester 2 exams']);
    const started = Date.now();
    const res = await server.call('POST', `/exam-sessions/${sessions[0].id}/generate`, {}, owner);
    expect(res.status, JSON.stringify(res.body).slice(0, 300)).toBe(200);
    const { stats, unplaced, papers } = res.body.data;
    console.log(`Lycée Lkbir exams: ${stats.examsPlaced}/${stats.examsRequested} exams, ${stats.papers} papers, ${stats.supervisions} supervisions in ${(Date.now() - started) / 1000}s`);
    for (const u of unplaced) console.log(`  ${u.levelLabel} ${u.subjectName}: ${u.reason}`);
    expect(unplaced).toEqual([]);
    expect(papers.every((p: { supervisors: unknown[]; classroom: unknown }) => p.supervisors.length === 2 && p.classroom)).toBe(true);

    // spread over the day's sittings, not everyone at 08:00
    const perSitting = new Map<string, number>();
    for (const p of papers as { startTime: string }[]) perSitting.set(p.startTime, (perSitting.get(p.startTime) ?? 0) + 1);
    console.log('  class exams per sitting:', Object.fromEntries([...perSitting].sort()));
    expect([...perSitting.keys()].sort()).toEqual(['08:00', '10:30', '14:00']);
    expect(Math.max(...perSitting.values())).toBeLessThan(papers.length * 0.5);

    // bac Math: Maths and Physique are main, never on two exam days in a row for any class
    type Paper = { class: { name: string }; subject: { name: string }; isMain: boolean; date: string; startTime: string };
    const fourM1 = papers.filter((p: Paper) => p.class.name === '4M1');
    expect(fourM1.filter((p: Paper) => p.isMain).map((p: Paper) => p.subject.name).sort()).toEqual(['Mathématiques', 'Sciences physiques']);
    const examDays = [...new Set(papers.map((p: Paper) => p.date))].sort();
    const classes = [...new Set(papers.map((p: Paper) => p.class.name))];
    for (const name of classes) {
      const days = [...new Set(papers.filter((p: Paper) => p.class.name === name && p.isMain).map((p: Paper) => examDays.indexOf(p.date)))].sort((a, b) => (a as number) - (b as number)) as number[];
      for (let i = 1; i < days.length; i++) expect(days[i] - days[i - 1], `${name} main exams in a row`).toBeGreaterThan(1);
    }
    // and every class starts the session with one of its main exams
    for (const name of classes) {
      const first = papers.filter((p: Paper) => p.class.name === name).sort((a: Paper, b: Paper) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))[0];
      expect(first.isMain, `${name} starts with ${first.subject.name}`).toBe(true);
    }
  }, 120_000);

  it('Al Noor 7A has students, two weeks of attendance and app accounts', async () => {
    const students = await get(`/schools/${ids.alNoorId}/students?pageSize=500`);
    const cls7A = students.find((s: { name: string }) => s.name === 'Adam Haddad').classId;
    expect(students.filter((s: { classId: number | null }) => s.classId === cls7A)).toHaveLength(8);
    // every other class has a short list for the teacher app (9 classes, 6 each)
    expect(students).toHaveLength(8 + 1 + 8 * 6);
    expect(students.filter((s: { classId: number | null }) => s.classId === null).map((s: { name: string }) => s.name)).toEqual(['Jad Moussa']);
    const omar = await get(`/students/${students.find((s: { name: string }) => s.name === 'Omar Khalil').id}`);
    expect(omar.totals.absent).toBe(5);
    expect(omar.attendance[0].subject.name).toBeTruthy();
    expect(await get(`/schools/${ids.alNoorId}/inbox`)).toEqual({ newExclusions: 1, openReports: 1 });

    const spaces = ['teacher', 'student', 'parent'];
    for (const [i, u] of DEMO_APP_USERS.entries()) {
      const res = await server.call('POST', '/auth/login', { email: u.email, password: DEMO_PASSWORD, space: spaces[i] });
      expect(res.status, u.email).toBe(200);
      expect(res.body.data.user.mustChangePassword).toBe(false);
    }
    // the parent account covers both children
    const parent = await server.db.user.findUniqueOrThrow({ where: { email: 'parent@demo.school' }, include: { guardianOf: true } });
    expect(parent.guardianOf).toHaveLength(2);
    // seeding again changes nothing
    expect(await seedClassLife(server.db, DEMO_PASSWORD)).toBe(false);
  });

  it('Riverside shows the planted problems', async () => {
    const analysis = await get(`/schools/${ids.riversideId}/analysis`);
    const titles = analysis.issues.map((i: { title: string }) => i.title);
    expect(titles).toEqual(
      expect.arrayContaining([
        'Level 7 needs 1 more class',
        'Class 7A is over the limit by 3',
        'English is 4 h/week short',
        'No teacher for Arabic',
        'Huda Najjar is assigned more hours than they are available',
        '4 classes share 3 classrooms',
      ]),
    );
  });
});
