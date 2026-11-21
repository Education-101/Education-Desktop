// Exam sessions through the API: set up a semester, mark main subjects, plan.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;
let level: number;
let session: number;
const subjects: Record<string, number> = {};

const call = (method: string, url: string, payload?: unknown) => server.call(method, url, payload, owner);
const create = async (url: string, payload: unknown) => {
  const res = await call('POST', url, payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data;
};

const semester1 = {
  name: 'Semester 1 exams',
  startDate: '2026-12-14',
  endDate: '2026-12-19',
  days: [0, 1, 2, 3, 4, 5],
  sittings: [
    { startTime: '08:00', endTime: '10:00' },
    { startTime: '10:30', endTime: '12:00' },
  ],
  supervisorsPerRoom: 2,
};

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await create('/schools', { name: 'Exam School' })).id;
  for (const name of ['Mathématiques', 'Physique', 'Arabe']) subjects[name] = (await create(`/schools/${school}/subjects`, { name })).id;
  level = (await create(`/schools/${school}/levels`, { levelNumber: 4, branch: 'Mathématiques', totalStudents: 60, maxStudents: 32 })).id;
  for (const name of ['S1', 'S2', 'S3']) await create(`/schools/${school}/classrooms`, { name, capacity: 32 });
  for (let i = 1; i <= 6; i++) await create(`/schools/${school}/teachers`, { name: `Teacher ${i}`, maxHoursPerWeek: 20 });
  await call('POST', `/levels/${level}/classes/build`, {});
});
afterAll(async () => {
  await server?.close();
});

describe('main subjects and exam lengths', () => {
  it('saves which subjects are main and the level’s exam lengths', async () => {
    const res = await call('PUT', `/levels/${level}/subjects`, {
      items: [
        { subjectId: subjects.Mathématiques, hoursPerWeek: 7, isMain: true },
        { subjectId: subjects.Physique, hoursPerWeek: 4, isMain: true, examMinutes: 90 },
        { subjectId: subjects.Arabe, hoursPerWeek: 2 },
      ],
      mainExamMinutes: 120,
      secondaryExamMinutes: 45,
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const listed = (await call('GET', `/levels/${level}/subjects`)).body.data;
    expect(listed.map((s: { subject: { name: string }; isMain: boolean; examMinutes: number | null }) => `${s.subject.name} ${s.isMain} ${s.examMinutes}`)).toEqual([
      'Arabe false null',
      'Mathématiques true null',
      'Physique true 90',
    ]);
  });
});

describe('exam sessions', () => {
  it('rejects a session that ends before it starts or has no sitting', async () => {
    const bad = await call('POST', `/schools/${school}/exam-sessions`, { ...semester1, endDate: '2026-12-01' });
    expect(bad.status).toBe(400);
    const none = await call('POST', `/schools/${school}/exam-sessions`, { ...semester1, sittings: [] });
    expect(none.status).toBe(400);
  });

  it('creates a session, refuses the same name twice, and edits it', async () => {
    session = (await create(`/schools/${school}/exam-sessions`, semester1)).id;
    expect((await call('POST', `/schools/${school}/exam-sessions`, semester1)).status).toBe(409);
    const edited = await call('PUT', `/exam-sessions/${session}`, { ...semester1, days: [0, 1, 2, 3, 4] });
    expect(edited.body.data).toMatchObject({ days: [0, 1, 2, 3, 4], sittings: semester1.sittings });
  });

  it('plans the exams: each class in its room, 2 supervisors, main subjects first, own lengths', async () => {
    const res = await call('POST', `/exam-sessions/${session}/generate`);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const { papers, unplaced, stats } = res.body.data;
    expect(unplaced).toEqual([]);
    expect(stats).toMatchObject({ examsRequested: 3, examsPlaced: 3, papers: 6, supervisions: 12 });
    type Paper = { class: { name: string }; subject: { name: string }; isMain: boolean; date: string; startTime: string; endTime: string; classroom: { name: string }; supervisors: { name: string }[] };
    // both classes sit together, in different rooms
    const maths = papers.filter((p: Paper) => p.subject.name === 'Mathématiques');
    expect(new Set(maths.map((p: Paper) => `${p.date} ${p.startTime}`)).size).toBe(1);
    expect(new Set(maths.map((p: Paper) => p.classroom.name)).size).toBe(2);
    expect(maths[0]).toMatchObject({ isMain: true, startTime: '08:00', endTime: '10:00' });
    const physics = papers.find((p: Paper) => p.subject.name === 'Physique');
    expect(physics.endTime).toBe(`${physics.startTime.slice(0, 2) === '08' ? '09:30' : '12:00'}`);
    // the two main exams are not back to back: Arabe sits between them
    const arabic = papers.find((p: Paper) => p.subject.name === 'Arabe');
    expect([maths[0].date, arabic.date, physics.date]).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
    expect(papers.every((p: Paper) => p.supervisors.length === 2)).toBe(true);

    // saved: the timetable reads back the same
    const saved = (await call('GET', `/exam-sessions/${session}/timetable`)).body.data;
    expect(saved.papers).toHaveLength(6);
    expect(saved.session.generatedAt).not.toBeNull();
  });

  it('moves an exam to another day, and swaps when the level already has one there', async () => {
    type Paper = { class: { name: string }; subject: { id: number; name: string }; date: string; startTime: string; endTime: string; classroom: { name: string }; supervisors: unknown[] };
    const at = (papers: Paper[], subject: string) => papers.filter((p) => p.subject.name === subject).map((p) => `${p.date} ${p.startTime}-${p.endTime}`);

    // Maths lasts 2 h: it doesn't fit the 10:30–12:00 sitting
    const tooLong = await call('POST', `/exam-sessions/${session}/move`, { levelId: level, subjectId: subjects.Mathématiques, date: '2026-12-17', startTime: '10:30' });
    expect(tooLong.status).toBe(409);
    expect(tooLong.body.error).toMatch(/doesn't fit in 10:30–12:00/);

    // Maths: Mon 14 → Thu 17 at 08:00 (free): both classes move, with rooms and supervisors
    const ok = await call('POST', `/exam-sessions/${session}/move`, { levelId: level, subjectId: subjects.Mathématiques, date: '2026-12-17', startTime: '08:00' });
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect(at(ok.body.data.papers, 'Mathématiques')).toEqual(['2026-12-17 08:00-10:00', '2026-12-17 08:00-10:00']);
    expect(ok.body.data.swappedWith).toBeNull();
    expect(ok.body.data.papers.every((p: Paper) => p.supervisors.length === 2)).toBe(true);

    // Arabe (Tue 15, 45 min) onto Maths' place (Thu 17 08:00): they swap
    const swapped = await call('POST', `/exam-sessions/${session}/move`, { levelId: level, subjectId: subjects.Arabe, date: '2026-12-17', startTime: '08:00' });
    expect(swapped.status, JSON.stringify(swapped.body)).toBe(200);
    expect(swapped.body.data.swappedWith).toBe('Mathématiques');
    expect(at(swapped.body.data.papers, 'Arabe')[0]).toBe('2026-12-17 08:00-08:45');
    expect(at(swapped.body.data.papers, 'Mathématiques')[0]).toBe('2026-12-15 08:00-10:00');

    // not a day of the session
    const sunday = await call('POST', `/exam-sessions/${session}/move`, { levelId: level, subjectId: subjects.Arabe, date: '2026-12-20', startTime: '08:00' });
    expect(sunday.status).toBe(409);
  });

  it('deletes the session with its exams', async () => {
    expect((await call('DELETE', `/exam-sessions/${session}`)).status).toBe(200);
    expect(await server.db.examPaper.count()).toBe(0);
  });
});
