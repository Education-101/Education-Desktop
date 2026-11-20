// The teacher app's routes, on the demo data, with the clock set to a school day.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEMO_PASSWORD, seedDemo } from '../src/demo/seedDemo';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let teacher: string;
let parent: string;
let owner: string;
let teacherId: number;
let lessonId: number; // a 7A lesson of the demo teacher
let otherLesson: number; // someone else's lesson
let day: string; // the date the clock is set to
let students: { id: number; name: string }[];

const signIn = async (email: string, space: string) =>
  (await server.call('POST', '/auth/login', { email, password: DEMO_PASSWORD, space })).body.data.token as string;
const call = (method: string, url: string, payload?: unknown, token = teacher) => server.call(method, url, payload, token);

/** The date of `weekday` (0 = Monday) in the week of 2026-11-23 (week B). */
const dateOf = (weekday: number) => `2026-11-${String(23 + weekday).padStart(2, '0')}`;

beforeAll(async () => {
  server = await startTestServer();
  await seedDemo(server.db);
  teacher = await signIn('teacher@demo.school', 'teacher');
  parent = await signIn('parent@demo.school', 'parent');
  owner = await signIn('owner@demo.school', 'admin');
  teacherId = (await server.db.user.findUniqueOrThrow({ where: { email: 'teacher@demo.school' } })).teacherId!;
  const cls = await server.db.class.findFirstOrThrow({ where: { name: '7A', school: { name: 'Al Noor School' } } });
  const lesson = await server.db.timetable.findFirstOrThrow({ where: { teacherId, classId: cls.id, week: 'EVERY' }, orderBy: { dayOfWeek: 'asc' } });
  lessonId = lesson.id;
  day = dateOf(lesson.dayOfWeek);
  otherLesson = (await server.db.timetable.findFirstOrThrow({ where: { teacherId: { not: teacherId }, schoolId: lesson.schoolId } })).id;
  students = await server.db.student.findMany({ where: { classId: cls.id }, select: { id: true, name: true }, orderBy: { name: 'asc' } });
  // only Date is faked: timers and the database keep working
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${day}T10:00:00`));
}, 120_000);
afterAll(async () => {
  vi.useRealTimers();
  await server?.close();
});

describe('the teacher’s day', () => {
  it('lists today’s lessons in order, with class, room and class size', async () => {
    const res = await call('GET', '/teacher/day');
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d).toMatchObject({ date: day, isToday: true });
    expect(d.lessons.length).toBeGreaterThan(0);
    const times = d.lessons.map((l: { startTime: string }) => l.startTime);
    expect(times).toEqual([...times].sort());
    const mine = d.lessons.find((l: { id: number }) => l.id === lessonId);
    expect(mine).toMatchObject({ class: { name: '7A' }, students: 8, taken: false });
    expect(mine.subject.name).toBeTruthy();
  });

  it('is only for teacher accounts', async () => {
    expect((await call('GET', '/teacher/day', undefined, parent)).status).toBe(403);
    expect((await call('GET', '/teacher/day', undefined, owner)).status).toBe(403);
  });
});

describe('attendance', () => {
  it('shows the lesson’s students, none marked yet', async () => {
    const lesson = (await call('GET', `/teacher/lessons/${lessonId}`)).body.data;
    expect(lesson).toMatchObject({ canMark: true, taken: false, class: { name: '7A' } });
    expect(lesson.students.map((s: { name: string }) => s.name)).toEqual(students.map((s) => s.name));
    expect(lesson.students.every((s: { status: string | null }) => s.status === null)).toBe(true);
  });

  it('saves the marks and tells the parents about an absence', async () => {
    const adam = students.find((s) => s.name === 'Adam Haddad')!.id;
    const before = await server.db.notification.count({ where: { user: { email: 'parent@demo.school' } } });
    const marks = students.map((s) => ({ studentId: s.id, status: s.id === adam ? 'ABSENT' : 'PRESENT' }));
    const res = await call('PUT', `/teacher/lessons/${lessonId}/attendance`, { date: day, marks });
    expect(res.body.data).toEqual({ present: 7, absent: 1, late: 0 });

    const notes = await server.db.notification.findMany({ where: { user: { email: { in: ['parent@demo.school', 'student@demo.school'] } } }, orderBy: { id: 'desc' }, take: 2 });
    expect(notes.map((n) => n.title)).toEqual(['Absent: Adam Haddad', 'Absent: Adam Haddad']);
    expect(await server.db.notification.count({ where: { user: { email: 'parent@demo.school' } } })).toBe(before + 1);

    // saving the same again tells no one twice
    await call('PUT', `/teacher/lessons/${lessonId}/attendance`, { date: day, marks });
    expect(await server.db.notification.count({ where: { user: { email: 'parent@demo.school' } } })).toBe(before + 1);

    const lesson = (await call('GET', `/teacher/lessons/${lessonId}`)).body.data;
    expect(lesson.taken).toBe(true);
    expect(lesson.students.find((s: { id: number }) => s.id === adam).status).toBe('ABSENT');
    const dayView = (await call('GET', '/teacher/day')).body.data.lessons.find((l: { id: number }) => l.id === lessonId);
    expect(dayView).toMatchObject({ taken: true, absent: 1 });
    // the parent sees it in the app
    const history = (await call('GET', `/me/students/${adam}/attendance`, undefined, parent)).body.data;
    expect(history.attendance[0]).toMatchObject({ date: day, status: 'ABSENT' });
  });

  it('only on the day itself, and only for own lessons and own students', async () => {
    const marks = [{ studentId: students[0].id, status: 'PRESENT' }];
    const yesterday = `2026-11-${String(Number(day.slice(8)) - 7).padStart(2, '0')}`;
    expect((await call('PUT', `/teacher/lessons/${lessonId}/attendance`, { date: yesterday, marks })).body.error).toMatch(/day of the lesson/);
    expect((await call('PUT', `/teacher/lessons/${otherLesson}/attendance`, { date: day, marks })).status).toBe(403);
    const stranger = (await server.db.student.findFirstOrThrow({ where: { classId: null } })).id;
    expect((await call('PUT', `/teacher/lessons/${lessonId}/attendance`, { date: day, marks: [{ studentId: stranger, status: 'ABSENT' }] })).status).toBe(400);
    // a lesson of another weekday
    const elsewhere = await server.db.timetable.findFirst({ where: { teacherId, dayOfWeek: { not: (Number(day.slice(8)) - 23) } } });
    if (elsewhere) expect((await call('GET', `/teacher/lessons/${elsewhere.id}?date=${day}`)).status).toBe(400);
  });
});

describe('sending a student out', () => {
  it('records the reason and tells the parents', async () => {
    const lina = students.find((s) => s.name === 'Lina Haddad')!.id;
    const res = await call('POST', `/teacher/lessons/${lessonId}/exclusions`, { date: day, studentId: lina, reason: 'Kept talking during the test', note: 'For the school only' });
    expect(res.status).toBe(201);
    const note = await server.db.notification.findFirstOrThrow({ where: { user: { email: 'parent@demo.school' } }, orderBy: { id: 'desc' } });
    expect(note).toMatchObject({ kind: 'EXCLUSION', title: 'Sent out of class: Lina Haddad' });
    expect(note.body).toContain('Kept talking during the test');
    expect(note.body).not.toContain('For the school only');
    // the parent's app shows the reason, not the teacher's note for the school
    const seen = (await call('GET', `/me/students/${lina}/attendance`, undefined, parent)).body.data.exclusions[0];
    expect(seen.reason).toBe('Kept talking during the test');
    expect(seen.note).toBeUndefined();
    const lesson = (await call('GET', `/teacher/lessons/${lessonId}`)).body.data;
    expect(lesson.students.find((s: { id: number }) => s.id === lina).exclusion.reason).toBe('Kept talking during the test');
    // the admins see it as new
    const school = (await server.db.school.findFirstOrThrow({ where: { name: 'Al Noor School' } })).id;
    expect((await call('GET', `/schools/${school}/inbox`, undefined, owner)).body.data.newExclusions).toBe(2);
  });

  it('needs a reason', async () => {
    const res = await call('POST', `/teacher/lessons/${lessonId}/exclusions`, { date: day, studentId: students[0].id, reason: ' ' });
    expect(res.status).toBe(400);
  });
});

describe('equipment reports', () => {
  it('lists the rooms with their equipment', async () => {
    const rooms = (await call('GET', '/teacher/rooms')).body.data;
    expect(rooms.length).toBeGreaterThan(0);
    expect(rooms.some((r: { equipment: unknown[] }) => r.equipment.length > 0)).toBe(true);
  });

  it('sends a report with a photo and follows its status', async () => {
    const room = (await call('GET', '/teacher/rooms')).body.data[0];
    const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const res = await call('POST', '/teacher/reports', { classroomId: room.id, equipment: 'Other', description: 'The door handle is broken', photo });
    expect(res.status).toBe(201);
    const mine = (await call('GET', '/teacher/reports')).body.data;
    expect(mine[0]).toMatchObject({ description: 'The door handle is broken', status: 'OPEN', hasPhoto: true });

    // the admin answers; the teacher gets a notice
    await call('PUT', `/equipment-reports/${res.body.data.id}`, { status: 'IN_PROGRESS', reply: 'Tomorrow morning' }, owner);
    expect((await call('GET', '/teacher/reports')).body.data[0]).toMatchObject({ status: 'IN_PROGRESS', reply: 'Tomorrow morning' });
    const notes = (await call('GET', '/me/notifications')).body.data;
    expect(notes.items[0]).toMatchObject({ kind: 'REPORT', title: 'Your report is being handled', body: 'Tomorrow morning' });
  });

  it('refuses rooms of other schools and files that are not images', async () => {
    const foreign = await server.db.classroom.findFirstOrThrow({ where: { school: { name: 'Riverside Academy' } } });
    expect((await call('POST', '/teacher/reports', { classroomId: foreign.id, equipment: 'Other', description: 'Broken' })).status).toBe(404);
    const room = (await call('GET', '/teacher/rooms')).body.data[0];
    expect((await call('POST', '/teacher/reports', { classroomId: room.id, equipment: 'Other', description: 'Broken', photo: 'data:text/html;base64,PGI+' })).status).toBe(400);
  });
});
