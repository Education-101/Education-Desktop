// Per-level hours and alternating subjects: Islamic in week A, Art in week B,
// in the same period of the timetable.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;
let level: number;
const subjects: Record<string, number> = {};

const call = (method: string, url: string, payload?: unknown) => server.call(method, url, payload, owner);
const create = async (url: string, payload: unknown) => {
  const res = await call('POST', url, payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data;
};

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await create('/schools', { name: 'Weeks School' })).id;
  for (const name of ['Maths', 'Islamique', 'Art']) subjects[name] = (await create(`/schools/${school}/subjects`, { name })).id;
  level = (await create(`/schools/${school}/levels`, { levelNumber: 1, totalStudents: 30, maxStudents: 34 })).id;
});
afterAll(async () => {
  await server?.close();
});

describe('level subjects with their own hours and week', () => {
  it('saves each subject’s hours and week, and updates them later', async () => {
    const res = await call('PUT', `/levels/${level}/subjects`, {
      items: [
        { subjectId: subjects.Maths, hoursPerWeek: 4 },
        { subjectId: subjects.Islamique, hoursPerWeek: 1, week: 'A' },
        { subjectId: subjects.Art, hoursPerWeek: 2, week: 'B' },
      ],
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    await call('PUT', `/levels/${level}/subjects`, {
      items: [
        { subjectId: subjects.Maths, hoursPerWeek: 5 },
        { subjectId: subjects.Islamique, hoursPerWeek: 1, week: 'A' },
        { subjectId: subjects.Art, hoursPerWeek: 1, week: 'B' },
      ],
    });
    const listed = (await call('GET', `/levels/${level}/subjects`)).body.data;
    expect(listed.map((s: { subject: { name: string }; hoursPerWeek: number; week: string }) => `${s.subject.name} ${s.hoursPerWeek}h ${s.week}`)).toEqual([
      'Art 1h B',
      'Islamique 1h A',
      'Maths 5h EVERY',
    ]);
  });

  it('keeps the old { subjects, hoursPerWeek } form working', async () => {
    const res = await call('PUT', `/levels/${level}/subjects`, {
      subjects: [subjects.Maths, subjects.Islamique, subjects.Art],
      hoursPerWeek: 3,
    });
    expect(res.status).toBe(200);
    // existing subjects keep their hours and week
    expect(res.body.data.find((s: { subjectId: number }) => s.subjectId === subjects.Islamique)).toMatchObject({ hoursPerWeek: 1, week: 'A' });
  });

  it('generates a timetable with Islamic (A) and Art (B) in the same period', async () => {
    await call('PUT', `/schools/${school}/time-slots/week`, {
      days: [0, 1, 2],
      periods: [['08:00', '09:00'], ['09:00', '10:00']].map(([startTime, endTime]) => ({ startTime, endTime })),
    });
    for (const [name, subject] of [['T Maths', 'Maths'], ['T Islamique', 'Islamique'], ['T Art', 'Art']]) {
      const t = await create(`/schools/${school}/teachers`, { name, maxHoursPerWeek: 20 });
      await call('POST', `/teachers/${t.id}/subjects`, { subjectId: subjects[subject] });
    }
    const res = await call('POST', `/schools/${school}/timetable/generate`, { buildClasses: true, assignTeachers: true });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const { entries, unplaced } = res.body.data;
    expect(unplaced).toEqual([]);
    type Entry = { subject: { name: string }; week: string; dayOfWeek: number; timeSlotId: number };
    const islamic = entries.find((e: Entry) => e.subject.name === 'Islamique');
    const art = entries.find((e: Entry) => e.subject.name === 'Art');
    expect([islamic.week, art.week]).toEqual(['A', 'B']);
    expect(art.timeSlotId).toBe(islamic.timeSlotId);
    // 5 maths + 1 shared period = 6 periods: the whole week
    expect(new Set(entries.map((e: Entry) => e.timeSlotId)).size).toBe(6);
  });

  it('counts the A/B pair once when checking the level fits in the week', async () => {
    const issues = (await call('GET', `/schools/${school}/analysis`)).body.data.issues;
    expect(issues.map((i: { id: string }) => i.id).filter((id: string) => id.startsWith('level-week-too-long'))).toEqual([]);
  });
});
