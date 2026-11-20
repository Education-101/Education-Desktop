// A subject in a class has one teacher: never two, and Generate never shares
// a class's hours between teachers.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { translate } from '../src/lib/i18n';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;
let arabe: number;
let c1: number;
let c2: number;
let leila: number;
let ahmed: number;

const call = (method: string, url: string, payload?: unknown) => server.call(method, url, payload, owner);
const create = async (url: string, payload: unknown) => {
  const res = await call('POST', url, payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data;
};

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await create('/schools', { name: 'One Teacher School' })).id;
  await call('PUT', `/schools/${school}/time-slots/week`, {
    days: [0, 1, 2, 3, 4],
    periods: [['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00']].map(([startTime, endTime]) => ({ startTime, endTime })),
  });
  arabe = (await create(`/schools/${school}/subjects`, { name: 'Arabe' })).id;
  const level = await create(`/schools/${school}/levels`, { levelNumber: 3 });
  await call('PUT', `/levels/${level.id}/subjects`, { subjects: [arabe], hoursPerWeek: 3 });
  c1 = (await create(`/schools/${school}/classes`, { name: '3M1', levelId: level.id, studentCount: 30 })).id;
  c2 = (await create(`/schools/${school}/classes`, { name: '3M2', levelId: level.id, studentCount: 30 })).id;
  const teacher = async (name: string, maxHoursPerWeek: number) => {
    const t = await create(`/schools/${school}/teachers`, { name, maxHoursPerWeek });
    await call('POST', `/teachers/${t.id}/subjects`, { subjectId: arabe });
    return t.id;
  };
  // Leila: both classes (6 h) on a 3 h limit; three colleagues with 1 free hour each
  leila = await teacher('Leila', 3);
  ahmed = await teacher('Ahmed', 1);
  for (const name of ['Hichem', 'Sonia']) await teacher(name, 1);
  for (const classId of [c1, c2]) await call('POST', '/teacher-classes', { teacherId: leila, classId, subjectId: arabe });
});
afterAll(async () => {
  await server?.close();
});

describe('one teacher per subject in a class', () => {
  it('refuses a second teacher for the same subject and class', async () => {
    const res = await call('POST', '/teacher-classes', { teacherId: ahmed, classId: c1, subjectId: arabe });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Leila already teaches Arabe to 3M1: remove that assignment first');
    expect(translate('fr', res.body.error)).toBe("Leila enseigne déjà Arabe à 3M1 : retirez d'abord cette affectation");
    const can = (await call('GET', `/teacher-classes/${ahmed}/${c1}/${arabe}/can-assign`)).body.data;
    expect(can).toEqual({ canAssign: false, reason: 'Another teacher already teaches this subject to this class' });
  });

  it('never shares a class between teachers with 1 free hour each', async () => {
    const res = (await call('POST', `/schools/${school}/timetable/generate`, { assignTeachers: true })).body.data;
    expect(res.steps.teachersMoved).toEqual([]);
    // Leila keeps both classes; the 3 h over her limit are left out and the page says why
    const left = res.unplaced as { teacherName: string; missing: number }[];
    expect(left.every((u) => u.teacherName === 'Leila')).toBe(true);
    expect(left.reduce((n, u) => n + u.missing, 0)).toBe(3);
    const assignments = await server.db.teacherClass.findMany({ where: { classId: { in: [c1, c2] } } });
    expect(assignments.map((a) => a.teacherId)).toEqual([leila, leila]);
  });

  it('moves a whole class when a colleague has room for all of it', async () => {
    await call('PUT', `/teachers/${ahmed}`, { name: 'Ahmed', maxHoursPerWeek: 3 });
    const res = (await call('POST', `/schools/${school}/timetable/generate`, { assignTeachers: true })).body.data;
    expect(res.steps.teachersMoved).toEqual([expect.objectContaining({ hours: 3, from: 'Leila', to: 'Ahmed' })]);
    expect(res.unplaced).toEqual([]);
  });

  it('flags data where two teachers already share a subject in a class', async () => {
    const hichem = (await server.db.teacher.findFirstOrThrow({ where: { name: 'Hichem' } })).id;
    await server.db.teacherClass.create({ data: { teacherId: hichem, classId: c2, subjectId: arabe } });
    const issue = (await call('GET', `/schools/${school}/analysis`)).body.data.issues.find((i: { id: string }) => i.id.startsWith('shared-subject'));
    expect(issue).toMatchObject({ severity: 'warning', title: '3M2 has 2 teachers for Arabe' });
  });
});
