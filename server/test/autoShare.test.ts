// A teacher 3 h over their limit, and three colleagues with 1 free hour each:
// nobody can take a whole 3-hour class, so its hours are shared.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;

const call = (method: string, url: string, payload?: unknown) => server.call(method, url, payload, owner);
const create = async (url: string, payload: unknown) => {
  const res = await call('POST', url, payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data;
};

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await create('/schools', { name: 'Share School' })).id;
});
afterAll(async () => {
  await server?.close();
});

describe('sharing a class’s hours', () => {
  it('splits the extra hours between teachers with 1 free hour each', async () => {
    await call('PUT', `/schools/${school}/time-slots/week`, {
      days: [0, 1, 2, 3, 4],
      periods: [['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00']].map(([startTime, endTime]) => ({ startTime, endTime })),
    });
    const arabe = (await create(`/schools/${school}/subjects`, { name: 'Arabe' })).id;
    const level = await create(`/schools/${school}/levels`, { levelNumber: 3 });
    await call('PUT', `/levels/${level.id}/subjects`, { subjects: [arabe], hoursPerWeek: 3 });
    const c1 = (await create(`/schools/${school}/classes`, { name: '3M1', levelId: level.id, studentCount: 30 })).id;
    const c2 = (await create(`/schools/${school}/classes`, { name: '3M2', levelId: level.id, studentCount: 30 })).id;

    // Leila: both classes (6 h) but a limit of 3 h; three colleagues can each give 1 h
    const teacher = async (name: string, maxHoursPerWeek: number) => {
      const t = await create(`/schools/${school}/teachers`, { name, maxHoursPerWeek });
      await call('POST', `/teachers/${t.id}/subjects`, { subjectId: arabe });
      return t.id;
    };
    const leila = await teacher('Leila', 3);
    for (const name of ['Ahmed', 'Hichem', 'Sonia']) await teacher(name, 1);
    for (const classId of [c1, c2]) {
      const res = await call('POST', '/teacher-classes', { teacherId: leila, classId, subjectId: arabe });
      expect(res.status, JSON.stringify(res.body)).toBeLessThan(300);
    }

    // without "Assign teachers": 3 hours are left out
    const plain = (await call('POST', `/schools/${school}/timetable/generate`, {})).body.data;
    expect(plain.unplaced.reduce((n: number, u: { missing: number }) => n + u.missing, 0)).toBe(3);

    // with it: one class's 3 hours are shared, 1 h each
    const fixed = (await call('POST', `/schools/${school}/timetable/generate`, { assignTeachers: true })).body.data;
    expect(fixed.steps.teachersMoved.map((m: { className: string; hours: number; from: string; to: string }) => `${m.className} ${m.hours}h ${m.from}->${m.to}`).sort()).toEqual([
      '3M1 1h Leila->Ahmed',
      '3M1 1h Leila->Hichem',
      '3M1 1h Leila->Sonia',
    ]);
    expect(fixed.unplaced).toEqual([]);
    // 3M1 still gets its 3 Arabe lessons, now from three teachers
    const of3M1 = fixed.entries.filter((e: { class: { name: string } }) => e.class.name === '3M1');
    expect(of3M1).toHaveLength(3);
    expect(new Set(of3M1.map((e: { teacher: { name: string } }) => e.teacher.name))).toEqual(new Set(['Ahmed', 'Hichem', 'Sonia']));
    const issues = (await call('GET', `/schools/${school}/analysis`)).body.data.issues;
    expect(issues.filter((i: { id: string }) => i.id.startsWith('teacher-overloaded'))).toEqual([]);
  });
});
