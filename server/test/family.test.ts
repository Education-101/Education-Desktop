// The student / parent app's routes, on the demo data.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEMO_PASSWORD, seedDemo } from '../src/demo/seedDemo';
import { isoWeek, mondayOf, semesterOf, weekOf } from '../src/lib/weeks';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let parent: string;
let student: string;
let teacher: string;
let owner: string;
let adam: number;
let lina: number;
let omar: number;

const signIn = async (email: string, space: string) =>
  (await server.call('POST', '/auth/login', { email, password: DEMO_PASSWORD, space })).body.data.token as string;
const get = async (url: string, token: string) => server.call('GET', url, undefined, token);

beforeAll(async () => {
  server = await startTestServer();
  await seedDemo(server.db);
  parent = await signIn('parent@demo.school', 'parent');
  student = await signIn('student@demo.school', 'student');
  teacher = await signIn('teacher@demo.school', 'teacher');
  owner = await signIn('owner@demo.school', 'admin');
  const all = await server.db.student.findMany({ select: { id: true, name: true } });
  const id = (name: string) => all.find((s) => s.name === name)!.id;
  [adam, lina, omar] = [id('Adam Haddad'), id('Lina Haddad'), id('Omar Khalil')];
}, 120_000);
afterAll(async () => {
  await server?.close();
});

describe('weeks A and B', () => {
  it('counts ISO weeks: odd = A, even = B', () => {
    expect(isoWeek('2026-01-01')).toBe(1); // a Thursday
    expect(isoWeek('2026-12-31')).toBe(53);
    expect(isoWeek('2027-01-01')).toBe(53); // still 2026's last week
    expect(isoWeek('2026-11-16')).toBe(47);
    expect(weekOf('2026-11-20')).toBe('A');
    expect(weekOf('2026-11-23')).toBe('B');
  });

  it('with the school year set, its first school week is week A', () => {
    const start = '2026-09-15'; // a Tuesday: that whole week is A
    expect(weekOf('2026-09-14', start)).toBe('A');
    expect(weekOf('2026-09-18', start)).toBe('A');
    expect(weekOf('2026-09-21', start)).toBe('B');
    expect(weekOf('2026-09-28', start)).toBe('A');
    expect(weekOf('2026-11-16', start)).toBe('B'); // 9 weeks later
    expect(weekOf('2027-01-04', start)).toBe('A'); // 16 weeks later
    expect(semesterOf('2026-11-20', { yearStart: start, semester2Start: '2027-01-04', yearEnd: '2027-06-30' })).toBe(1);
    expect(semesterOf('2027-02-01', { yearStart: start, semester2Start: '2027-01-04', yearEnd: '2027-06-30' })).toBe(2);
    expect(semesterOf('2027-07-15', { yearStart: start, semester2Start: '2027-01-04', yearEnd: '2027-06-30' })).toBeNull();
    expect(mondayOf('2026-11-20')).toBe('2026-11-16');
  });
});

describe('who sees what', () => {
  it('a parent sees each child; a student only themself', async () => {
    const kids = (await get('/me/children', parent)).body.data;
    expect(kids.map((k: { name: string; class: { name: string } }) => `${k.name} ${k.class.name}`)).toEqual(['Adam Haddad 7A', 'Lina Haddad 7A']);
    expect(kids[0].school.name).toBe('Al Noor School');
    const me = (await get('/me/children', student)).body.data;
    expect(me.map((k: { name: string }) => k.name)).toEqual(['Adam Haddad']);
  });

  it('refuses other students, and other kinds of accounts', async () => {
    expect((await get(`/me/students/${omar}/attendance`, parent)).status).toBe(403);
    expect((await get(`/me/students/${lina}/attendance`, student)).status).toBe(403);
    expect((await get('/me/children', teacher)).status).toBe(403);
    expect((await get('/me/children', owner)).status).toBe(403);
    // and a family account still can't reach the admin routes
    const school = (await server.db.school.findFirstOrThrow({ where: { name: 'Al Noor School' } })).id;
    expect((await get(`/schools/${school}/students`, parent)).status).toBe(403);
  });
});

describe('timetable', () => {
  it('gives the class’s lessons for the week, with times, teacher and room', async () => {
    const res = await get(`/me/students/${adam}/timetable?date=2026-11-18`, parent);
    expect(res.status).toBe(200);
    const tt = res.body.data;
    // Al Noor's year starts on Monday 7 September: 16 November is 10 weeks later, week A
    expect(tt).toMatchObject({ monday: '2026-11-16', week: weekOf('2026-11-18', '2026-09-07') });
    expect(tt.week).toBe('A');
    expect(tt.days).toEqual([0, 1, 2, 3, 4]);
    expect(tt.lessons.length).toBeGreaterThan(20);
    expect(tt.lessons[0]).toMatchObject({ dayOfWeek: 0, startTime: '08:00' });
    expect(tt.lessons[0].subject.name).toBeTruthy();
    expect(tt.lessons[0].teacher.name).toBeTruthy();
    // only this week's A/B lessons
    expect(tt.lessons.every((l: { week: string }) => l.week === 'EVERY' || l.week === tt.week)).toBe(true);
  });
});

describe('attendance history', () => {
  it('lists absences and exclusions newest first', async () => {
    const rami = (await server.db.student.findFirstOrThrow({ where: { name: 'Rami Fares' } })).id;
    expect((await get(`/me/students/${rami}/attendance`, parent)).status).toBe(403);
    const a = (await get(`/me/students/${adam}/attendance`, student)).body.data;
    expect(a.totals).toMatchObject({ absent: 1, late: 1, exclusions: 0 });
    expect(a.totals.present).toBeGreaterThan(40);
    expect(a.attendance.map((m: { status: string }) => m.status).sort()).toEqual(['ABSENT', 'LATE']);
    expect(a.attendance[0].date >= a.attendance[1].date).toBe(true);
  });
});

describe('notifications', () => {
  it('has the demo notices, in the app’s language', async () => {
    const res = await get('/me/notifications', parent);
    const { items, unread } = res.body.data;
    expect(items.length).toBe(2); // Adam: 1 absent + 1 late; Lina: none
    expect(items[0].createdAt >= items[1].createdAt).toBe(true);
    expect(items.map((n: { title: string }) => n.title)).toContain('Absent: Adam Haddad');
    expect(unread).toBeLessThanOrEqual(items.length);

    const fr = await server.app.inject({ method: 'GET', url: '/me/notifications', headers: { authorization: `Bearer ${parent}`, 'accept-language': 'fr' } });
    expect(fr.json().data.items.map((n: { title: string }) => n.title)).toContain('Absent : Adam Haddad');
  });

  it('marks them read', async () => {
    await server.call('POST', '/me/notifications/read', {}, parent);
    expect((await get('/me/notifications', parent)).body.data.unread).toBe(0);
  });

  it('keeps one push token per phone, with its language', async () => {
    const token = 'ExponentPushToken[abcdefghijklmnop]';
    await server.app.inject({
      method: 'POST',
      url: '/me/push-token',
      payload: { token },
      headers: { authorization: `Bearer ${student}`, 'accept-language': 'ar' },
    });
    // the same phone, now signed in as the parent
    await server.call('POST', '/me/push-token', { token }, parent);
    const rows = await server.db.pushToken.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ token, lang: 'en' });
    await server.call('DELETE', '/me/push-token', { token }, parent);
    expect(await server.db.pushToken.count()).toBe(0);
  });
});
