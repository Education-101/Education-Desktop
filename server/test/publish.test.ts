// The apps see a school's timetable only once an admin publishes it.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEMO_PASSWORD, seedDemo } from '../src/demo/seedDemo';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let teacher: string;
let parent: string;
let school: number;
let adam: number;
let lesson: number;
let day: string;

const signIn = async (email: string, space: string) =>
  (await server.call('POST', '/auth/login', { email, password: DEMO_PASSWORD, space })).body.data.token as string;
const call = (method: string, url: string, payload: unknown, token: string) => server.call(method, url, payload, token);

beforeAll(async () => {
  server = await startTestServer();
  const ids = await seedDemo(server.db);
  school = ids.alNoorId;
  owner = await signIn('owner@demo.school', 'admin');
  teacher = await signIn('teacher@demo.school', 'teacher');
  parent = await signIn('parent@demo.school', 'parent');
  adam = (await server.db.student.findFirstOrThrow({ where: { name: 'Adam Haddad' } })).id;
  const teacherId = (await server.db.user.findUniqueOrThrow({ where: { email: 'teacher@demo.school' } })).teacherId!;
  const entry = await server.db.timetable.findFirstOrThrow({ where: { teacherId, week: 'EVERY' }, orderBy: { dayOfWeek: 'asc' } });
  lesson = entry.id;
  day = `2026-11-${String(23 + entry.dayOfWeek).padStart(2, '0')}`;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${day}T10:00:00`));
}, 120_000);
afterAll(async () => {
  vi.useRealTimers();
  await server?.close();
});

const appLessons = async () => ({
  teacher: (await call('GET', '/teacher/day', undefined, teacher)).body.data,
  family: (await call('GET', `/me/students/${adam}/timetable?date=${day}`, undefined, parent)).body.data,
});

describe('publishing the timetable', () => {
  it('the demo school starts published', async () => {
    expect((await call('GET', `/schools/${school}/timetable`, undefined, owner)).body.data.publishedAt).not.toBeNull();
    const { teacher: t, family: f } = await appLessons();
    expect(t.published).toBe(true);
    expect(t.lessons.length).toBeGreaterThan(0);
    expect(f.published).toBe(true);
    expect(f.lessons.length).toBeGreaterThan(0);
  });

  it('unpublished: the apps show no lessons and attendance cannot be taken', async () => {
    const res = await call('POST', `/schools/${school}/timetable/publish`, { published: false }, owner);
    expect(res.body.data.publishedAt).toBeNull();
    const { teacher: t, family: f } = await appLessons();
    expect(t).toMatchObject({ published: false, lessons: [] });
    expect(f).toMatchObject({ published: false, lessons: [] });
    expect((await call('GET', `/teacher/lessons/${lesson}`, undefined, teacher)).status).toBe(409);
    const marks = [{ studentId: adam, status: 'PRESENT' }];
    expect((await call('PUT', `/teacher/lessons/${lesson}/attendance`, { date: day, marks }, teacher)).body.error).toMatch(/not published/);
  });

  it('published again: the lessons come back', async () => {
    await call('POST', `/schools/${school}/timetable/publish`, { published: true }, owner);
    expect((await appLessons()).teacher.lessons.length).toBeGreaterThan(0);
  });

  it('generating a new timetable unpublishes it until an admin publishes', async () => {
    await call('POST', `/schools/${school}/timetable/generate`, {}, owner);
    expect((await call('GET', `/schools/${school}/timetable`, undefined, owner)).body.data.publishedAt).toBeNull();
    expect((await appLessons()).teacher.lessons).toEqual([]);
  });

  it('cannot publish an empty timetable, and only managers can publish', async () => {
    const riverside = (await server.db.school.findFirstOrThrow({ where: { name: 'Riverside Academy' } })).id;
    expect((await call('POST', `/schools/${riverside}/timetable/publish`, { published: true }, owner)).body.error).toMatch(/Generate the timetable/);
    const viewer = await signIn('sami@demo.school', 'admin'); // views Riverside only
    expect((await call('POST', `/schools/${riverside}/timetable/publish`, { published: false }, viewer)).status).toBe(403);
    expect((await call('POST', `/schools/${school}/timetable/publish`, { published: true }, teacher)).status).toBe(403);
  });
});
