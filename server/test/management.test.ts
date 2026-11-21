import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let schoolA: number;
let schoolB: number;
let levelA: number;
let levelB: number;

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
  schoolA = (await create('/schools', { name: 'A' })).id;
  schoolB = (await create('/schools', { name: 'B' })).id;
  levelA = (await create(`/schools/${schoolA}/levels`, { levelNumber: 7, maxStudents: 25 })).id;
  levelB = (await create(`/schools/${schoolB}/levels`, { levelNumber: 7 })).id;
});

afterAll(async () => {
  await server?.close();
});

describe('classes', () => {
  it('creates, lists, updates and deletes', async () => {
    const created = await create(`/schools/${schoolA}/classes`, {
      name: '7A',
      levelId: levelA,
      studentCount: 23,
    });
    expect(created).toMatchObject({ name: '7A', level: { levelNumber: 7 }, _count: { teachers: 0 } });

    await create(`/schools/${schoolA}/classes`, { name: '7B', levelId: levelA, studentCount: 20 });
    const list = await call('GET', `/schools/${schoolA}/classes?levelId=${levelA}`);
    expect(list.body.data.map((c: { name: string }) => c.name)).toEqual(['7A', '7B']);

    const updated = await call('PUT', `/classes/${created.id}`, { studentCount: 24 });
    expect(updated.body.data.studentCount).toBe(24);

    expect((await call('DELETE', `/classes/${created.id}`)).status).toBe(200);
    expect((await call('GET', `/schools/${schoolA}/classes`)).body.data).toHaveLength(1);
  });

  it('rejects a level from another school, duplicates and bad counts', async () => {
    expect((await call('POST', `/schools/${schoolA}/classes`, { name: 'X', levelId: levelB, studentCount: 1 })).status).toBe(409);
    expect((await call('POST', `/schools/${schoolA}/classes`, { name: '7B', levelId: levelA, studentCount: 1 })).status).toBe(409);
    expect((await call('POST', `/schools/${schoolA}/classes`, { name: 'Y', levelId: levelA, studentCount: -1 })).status).toBe(400);

    const cls = (await call('GET', `/schools/${schoolA}/classes`)).body.data[0];
    expect((await call('PUT', `/classes/${cls.id}`, { levelId: levelB })).status).toBe(409);
  });
});

describe('classrooms', () => {
  it('creates with labs (deduplicated), updates and deletes', async () => {
    const room = await create(`/schools/${schoolA}/classrooms`, {
      name: 'Lab 1',
      building: 'North',
      floor: 1,
      capacity: 30,
      labs: ['SCIENCE', 'SCIENCE', 'PHYSIC'],
    });
    expect(room.labs).toEqual(['SCIENCE', 'PHYSIC']);
    expect(room.hasProjector).toBe(true);

    const updated = await call('PUT', `/classrooms/${room.id}`, { capacity: 32, building: '' });
    expect(updated.body.data).toMatchObject({ capacity: 32, building: null });

    expect((await call('POST', `/schools/${schoolA}/classrooms`, { name: 'Lab 1', capacity: 10 })).status).toBe(409);
    expect((await call('POST', `/schools/${schoolA}/classrooms`, { name: 'Zero', capacity: 0 })).status).toBe(400);
    // same name is fine in another school
    await create(`/schools/${schoolB}/classrooms`, { name: 'Lab 1', capacity: 30 });

    expect((await call('DELETE', `/classrooms/${room.id}`)).status).toBe(200);
  });
});

describe('time slots', () => {
  const periods = [
    { startTime: '10:00', endTime: '11:00' },
    { startTime: '08:00', endTime: '09:00' },
    { startTime: '09:00', endTime: '10:00' },
  ];

  it('builds the week from periods × days, numbered in time order', async () => {
    const res = await call('PUT', `/schools/${schoolA}/time-slots/week`, {
      days: [0, 1, 2, 3, 4],
      periods,
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(15);
    const monday = res.body.data.filter((s: { dayOfWeek: number }) => s.dayOfWeek === 0);
    expect(monday.map((s: { startTime: string; slotNumber: number; durationMinutes: number }) => [s.startTime, s.slotNumber, s.durationMinutes])).toEqual([
      ['08:00', 1, 60],
      ['09:00', 2, 60],
      ['10:00', 3, 60],
    ]);
  });

  it('feeds the analysis (schedule check now runs)', async () => {
    await create(`/schools/${schoolA}/classes`, { name: '7C', levelId: levelA, studentCount: 20 });
    const analysis = await call('GET', `/schools/${schoolA}/analysis`);
    const ids = analysis.body.data.issues.map((i: { id: string }) => i.id);
    expect(ids).not.toContain('schedule-no-slots');
  });

  it('rejects overlapping periods and badly written times', async () => {
    const overlap = await call('PUT', `/schools/${schoolA}/time-slots/week`, {
      days: [0],
      periods: [{ startTime: '08:00', endTime: '09:00' }, { startTime: '08:30', endTime: '09:30' }],
    });
    expect(overlap.status).toBe(400);
    expect(overlap.body.error).toMatch(/overlap/);

    const badTime = await call('PUT', `/schools/${schoolA}/time-slots/week`, {
      days: [0],
      periods: [{ startTime: '8:00', endTime: '09:00' }],
    });
    expect(badTime.status).toBe(400);
    // the week from before is untouched
    expect((await call('GET', `/schools/${schoolA}/time-slots`)).body.data).toHaveLength(15);
  });

  it('adds and removes single slots, keeping the order', async () => {
    const clash = await call('POST', `/schools/${schoolA}/time-slots`, {
      dayOfWeek: 0,
      startTime: '08:30',
      endTime: '09:15',
    });
    expect(clash.status).toBe(409);

    const early = await create(`/schools/${schoolA}/time-slots`, {
      dayOfWeek: 0,
      startTime: '07:00',
      endTime: '07:45',
    });
    expect(early).toMatchObject({ slotNumber: 1, durationMinutes: 45 });
    const monday = async () =>
      (await call('GET', `/schools/${schoolA}/time-slots`)).body.data
        .filter((s: { dayOfWeek: number }) => s.dayOfWeek === 0)
        .map((s: { startTime: string; slotNumber: number }) => `${s.slotNumber}@${s.startTime}`);
    expect(await monday()).toEqual(['1@07:00', '2@08:00', '3@09:00', '4@10:00']);

    await call('DELETE', `/time-slots/${early.id}`);
    expect(await monday()).toEqual(['1@08:00', '2@09:00', '3@10:00']);
  });
});

describe('permissions', () => {
  it('view-only admins read; unassigned admins are refused', async () => {
    await call('POST', '/users', {
      name: 'Viewer',
      email: 'viewer@example.com',
      password: 'viewer-password',
      schools: [{ schoolId: schoolA, access: 'VIEW' }],
    });
    const login = await call('POST', '/auth/login', {
      email: 'viewer@example.com',
      password: 'viewer-password',
    });
    const viewer = login.body.data.token;

    for (const path of ['classes', 'classrooms', 'time-slots']) {
      expect((await call('GET', `/schools/${schoolA}/${path}`, undefined, viewer)).status).toBe(200);
      expect((await call('GET', `/schools/${schoolB}/${path}`, undefined, viewer)).status).toBe(403);
    }
    expect((await call('POST', `/schools/${schoolA}/classes`, { name: 'Z', levelId: levelA, studentCount: 1 }, viewer)).status).toBe(403);
    expect((await call('PUT', `/schools/${schoolA}/time-slots/week`, { days: [0], periods: [{ startTime: '08:00', endTime: '09:00' }] }, viewer)).status).toBe(403);

    const roomB = (await call('GET', `/schools/${schoolB}/classrooms`)).body.data[0];
    expect((await call('PUT', `/classrooms/${roomB.id}`, { capacity: 1 }, viewer)).status).toBe(403);
    const slotA = (await call('GET', `/schools/${schoolA}/time-slots`)).body.data[0];
    expect((await call('DELETE', `/time-slots/${slotA.id}`, undefined, viewer)).status).toBe(403);
  });
});
