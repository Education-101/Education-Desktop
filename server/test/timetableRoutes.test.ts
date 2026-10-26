import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;
let room: number;
const ids: Record<string, number> = {};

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
  school = (await create('/schools', { name: 'Timetable School' })).id;
});

afterAll(async () => {
  await server?.close();
});

describe('timetable', () => {
  it('asks for the weekly schedule first', async () => {
    const res = await call('POST', `/schools/${school}/timetable/generate`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/weekly schedule/);
  });

  it('generates and saves every lesson', async () => {
    await call('PUT', `/schools/${school}/time-slots/week`, {
      days: [0, 1, 2, 3, 4],
      periods: [
        { startTime: '08:00', endTime: '09:00' },
        { startTime: '09:00', endTime: '10:00' },
        { startTime: '10:00', endTime: '11:00' },
        { startTime: '11:00', endTime: '12:00' },
      ],
    });
    ids.english = (await create(`/schools/${school}/subjects`, { name: 'English' })).id;
    ids.math = (await create(`/schools/${school}/subjects`, { name: 'Math' })).id;
    ids.level = (await create(`/schools/${school}/levels`, { levelNumber: 7 })).id;
    await call('PUT', `/levels/${ids.level}/subjects`, { subjects: [ids.english, ids.math], hoursPerWeek: 3 });
    ids.a = (await create(`/schools/${school}/classes`, { name: '7A', levelId: ids.level, studentCount: 22 })).id;
    ids.b = (await create(`/schools/${school}/classes`, { name: '7B', levelId: ids.level, studentCount: 24 })).id;
    room = (await create(`/schools/${school}/classrooms`, { name: 'R1', capacity: 30 })).id;
    await create(`/schools/${school}/classrooms`, { name: 'R2', capacity: 30 });

    for (const [name, subject] of [['Amal', ids.english], ['Karim', ids.math]] as const) {
      const t = await create(`/schools/${school}/teachers`, { name, maxHoursPerWeek: 20 });
      await call('POST', `/teachers/${t.id}/subjects`, { subjectId: subject });
      for (const classId of [ids.a, ids.b]) {
        await create('/teacher-classes', { teacherId: t.id, classId, subjectId: subject });
      }
    }

    const res = await call('POST', `/schools/${school}/timetable/generate`);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.data.stats).toMatchObject({ lessonsRequested: 12, lessonsPlaced: 12 });
    expect(res.body.data.unplaced).toEqual([]);
    expect(res.body.data.entries).toHaveLength(12);
    expect(res.body.data.entries[0]).toMatchObject({
      class: { name: expect.any(String) },
      subject: { name: expect.any(String) },
      teacher: { name: expect.any(String) },
      classroom: { name: expect.any(String) },
    });

    const saved = await call('GET', `/schools/${school}/timetable`);
    expect(saved.body.data).toMatchObject({ lessonsRequested: 12, lessonsPlaced: 12 });
  });

  it('reports subjects with no teacher', async () => {
    const physics = (await create(`/schools/${school}/subjects`, { name: 'Physics' })).id;
    await call('PUT', `/levels/${ids.level}/subjects`, {
      subjects: [ids.english, ids.math, physics],
      hoursPerWeek: 2, // only applies to newly added Physics
    });
    const res = await call('POST', `/schools/${school}/timetable/generate`);
    expect(res.body.data.unplaced).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ className: '7A', subjectName: 'Physics', missing: 2, reason: 'No teacher is assigned to 7A for Physics' }),
      ]),
    );
    expect(res.body.data.stats).toMatchObject({ lessonsRequested: 16, lessonsPlaced: 12 });
  });

  it('keeps lessons when a room is deleted, drops them when a slot is', async () => {
    const before = (await call('GET', `/schools/${school}/timetable`)).body.data.entries;
    const inRoom = before.filter((e: { classroom: { id: number } | null }) => e.classroom?.id === room).length;
    expect(inRoom).toBeGreaterThan(0);

    await call('DELETE', `/classrooms/${room}`);
    const afterRoom = (await call('GET', `/schools/${school}/timetable`)).body.data.entries;
    expect(afterRoom).toHaveLength(before.length);
    expect(afterRoom.filter((e: { classroom: unknown }) => e.classroom === null)).toHaveLength(inRoom);

    const slot = afterRoom[0].timeSlotId;
    const inSlot = afterRoom.filter((e: { timeSlotId: number }) => e.timeSlotId === slot).length;
    await call('DELETE', `/time-slots/${slot}`);
    const afterSlot = await call('GET', `/schools/${school}/timetable`);
    expect(afterSlot.body.data.lessonsPlaced).toBe(before.length - inSlot);
  });

  it('lets view-only admins read but not generate or clear', async () => {
    await call('POST', '/users', {
      name: 'Viewer',
      email: 'viewer@example.com',
      password: 'viewer-password',
      schools: [{ schoolId: school, access: 'VIEW' }],
    });
    const viewer = (await call('POST', '/auth/login', { email: 'viewer@example.com', password: 'viewer-password' })).body.data.token;
    expect((await call('GET', `/schools/${school}/timetable`, undefined, viewer)).status).toBe(200);
    expect((await call('POST', `/schools/${school}/timetable/generate`, undefined, viewer)).status).toBe(403);
    expect((await call('DELETE', `/schools/${school}/timetable`, undefined, viewer)).status).toBe(403);
  });

  it('clears the timetable', async () => {
    expect((await call('DELETE', `/schools/${school}/timetable`)).status).toBe(200);
    expect((await call('GET', `/schools/${school}/timetable`)).body.data.entries).toEqual([]);
  });
});
