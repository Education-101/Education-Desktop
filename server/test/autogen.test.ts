// "Enter the basics, generate the rest": rooms from counts, classes from
// level totals, teachers assigned automatically, labs respected.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;

const call = (method: string, url: string, payload?: unknown, token = owner) =>
  server.call(method, url, payload, token);
const create = async (url: string, payload: unknown) => {
  const res = await call('POST', url, payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data;
};

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await create('/schools', { name: 'Auto School' })).id;
});
afterAll(async () => {
  await server?.close();
});

describe('rooms from counts', () => {
  it('previews, applies, and reports the real counts', async () => {
    const counts = { NORMAL: 6, INFORMATIQUE: 2, SPORT: 1 };
    const preview = await call('POST', `/schools/${school}/rooms/sync`, { counts });
    expect(preview.body.data.create.map((c: { name: string }) => c.name)).toEqual([
      'Salle 1', 'Salle 2', 'Salle 3', 'Salle 4', 'Salle 5', 'Salle 6',
      'Labo Informatique 1', 'Labo Informatique 2', 'Salle de sport 1',
    ]);
    expect((await call('GET', `/schools/${school}/classrooms`)).body.data).toEqual([]);

    await call('POST', `/schools/${school}/rooms/sync`, { counts, apply: true });
    const listed = (await call('GET', '/schools')).body.data.find((s: { id: number }) => s.id === school);
    expect(listed.roomCounts).toMatchObject({ NORMAL: 6, INFORMATIQUE: 2, SPORT: 1, TECHNIQUE: 0 });
    expect(listed.totalInformatiqueClassesNumber).toBe(2);
  });

  it('removes the newest rooms of a kind when a count goes down', async () => {
    const res = await call('POST', `/schools/${school}/rooms/sync`, { counts: { NORMAL: 5 }, apply: true });
    expect(res.body.data.remove.map((r: { name: string }) => r.name)).toEqual(['Salle 6']);
    await call('POST', `/schools/${school}/rooms/sync`, { counts: { NORMAL: 6 }, apply: true });
  });
});

describe('one click: classes, teachers, timetable', () => {
  it('generates everything from levels, subjects, teachers and rooms', async () => {
    await call('PUT', `/schools/${school}/time-slots/week`, {
      days: [0, 1, 2, 3, 4],
      periods: [['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'], ['14:00', '15:00'], ['15:00', '16:00']].map(([startTime, endTime]) => ({ startTime, endTime })),
    });
    const subjects: Record<string, number> = {};
    for (const [name, requiredEquipment] of [['Maths', null], ['Arabe', null], ['Informatique', 'PCs'], ['Sport', 'Sports ground / gym']] as const) {
      subjects[name] = (await create(`/schools/${school}/subjects`, { name, requiredEquipment })).id;
    }
    // 2 levels, classes NOT created by hand
    for (const [levelNumber, totalStudents] of [[1, 100], [2, 70]]) {
      const level = await create(`/schools/${school}/levels`, { levelNumber, totalStudents, maxStudents: 36, minStudents: 20 });
      await call('PUT', `/levels/${level.id}/subjects`, { subjects: [subjects.Maths, subjects.Arabe], hoursPerWeek: 5 });
      await call('PUT', `/levels/${level.id}/subjects`, { subjects: [subjects.Maths, subjects.Arabe, subjects.Informatique], hoursPerWeek: 2 });
      await call('PUT', `/levels/${level.id}/subjects`, { subjects: [subjects.Maths, subjects.Arabe, subjects.Informatique, subjects.Sport], hoursPerWeek: 2 });
    }
    // teachers with their subjects, NOT assigned to classes
    for (const [name, subject] of [['T1', 'Maths'], ['T2', 'Maths'], ['T3', 'Arabe'], ['T4', 'Arabe'], ['T5', 'Informatique'], ['T6', 'Sport']]) {
      const t = await create(`/schools/${school}/teachers`, { name, maxHoursPerWeek: 20 });
      await call('POST', `/teachers/${t.id}/subjects`, { subjectId: subjects[subject] });
    }

    const res = await call('POST', `/schools/${school}/timetable/generate`, { buildClasses: true, assignTeachers: true });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const { steps, stats, unplaced, entries } = res.body.data;
    expect(steps.classesCreated).toEqual(['1A', '1B', '1C', '2A', '2B']); // 100/36 → 3, 70/36 → 2
    expect(steps.teachersAssigned).toBe(5 * 4);
    expect(steps.teachersMissing).toEqual([]);
    expect(unplaced).toEqual([]);
    expect(stats.lessonsPlaced).toBe(5 * (5 + 5 + 2 + 2));

    // lab subjects only in their labs
    const roomOf = (subject: string) =>
      new Set(entries.filter((e: { subject: { name: string } }) => e.subject.name === subject).map((e: { classroom: { name: string } }) => e.classroom.name.replace(/ \d+$/, '')));
    expect([...roomOf('Informatique')]).toEqual(['Labo Informatique']);
    expect([...roomOf('Sport')]).toEqual(['Salle de sport']);
    expect(roomOf('Maths').has('Labo Informatique')).toBe(false);

    // nobody over 20 h
    const teachers = (await call('GET', `/schools/${school}/teacher-classes?limit=1000`)).body.data.assignments;
    const load = new Map<string, number>();
    for (const a of teachers) load.set(a.teacher.name, (load.get(a.teacher.name) ?? 0) + (a.subject.name === 'Maths' || a.subject.name === 'Arabe' ? 5 : 2));
    expect(Math.max(...load.values())).toBeLessThanOrEqual(20);
  });

  it('reports class subjects nobody can take', async () => {
    const extra = (await create(`/schools/${school}/subjects`, { name: 'Philosophie' })).id;
    const level = (await call('GET', `/schools/${school}/levels`)).body.data[0];
    await call('PUT', `/levels/${level.id}/subjects`, {
      subjects: [...level.levelSubjects.map((ls: { subjectId: number }) => ls.subjectId), extra],
      hoursPerWeek: 2,
    });
    const res = await call('POST', `/schools/${school}/timetable/generate`, { assignTeachers: true });
    expect(res.body.data.steps.teachersMissing[0]).toMatchObject({ subjectName: 'Philosophie', reason: 'No active teacher teaches Philosophie' });
  });
});
