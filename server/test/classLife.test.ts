// Students of the whole school, mobile accounts, and what admins see of class
// life: absences, students sent out, broken equipment.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;
let otherSchool: number;
let classA: number;
let classB: number;
let teacher: number;
let room: number;
let subject: number;

const call = (method: string, url: string, payload?: unknown, token = owner) => server.call(method, url, payload, token);
const ok = async (method: string, url: string, payload?: unknown, token = owner) => {
  const res = await call(method, url, payload, token);
  expect(res.status, JSON.stringify(res.body)).toBeLessThan(300);
  return res.body.data;
};
const login = (email: string, password: string, space?: string) => server.call('POST', '/auth/login', { email, password, space });

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await ok('POST', '/schools', { name: 'Life School' })).id;
  otherSchool = (await ok('POST', '/schools', { name: 'Elsewhere' })).id;
  const level = (await ok('POST', `/schools/${school}/levels`, { levelNumber: 1 })).id;
  classA = (await ok('POST', `/schools/${school}/classes`, { name: '1A', levelId: level, studentCount: 30 })).id;
  classB = (await ok('POST', `/schools/${school}/classes`, { name: '1B', levelId: level, studentCount: 30 })).id;
  teacher = (await ok('POST', `/schools/${school}/teachers`, { name: 'Sonia Gharbi', email: 'Sonia@School.tn' })).id;
  subject = (await ok('POST', `/schools/${school}/subjects`, { name: 'Maths' })).id;
  room = (await ok('POST', `/schools/${school}/classrooms`, { name: 'Lab 1', capacity: 30 })).id;
});
afterAll(async () => {
  await server?.close();
});

describe('students of the whole school', () => {
  let amine: number;

  it('adds a student without a class, then places them', async () => {
    const s = await ok('POST', `/schools/${school}/students`, {
      name: 'Amine Ben Salah',
      phone: '+216 22 123 456',
      guardians: [{ relation: 'FATHER', name: 'Karim Ben Salah', phone: '98 765 432' }],
    });
    amine = s.id;
    expect(s).toMatchObject({ classId: null, class: null, account: null, absences: 0 });
    const none = await ok('GET', `/schools/${school}/students?classId=none`);
    expect(none.map((x: { name: string }) => x.name)).toEqual(['Amine Ben Salah']);

    const placed = await ok('PUT', `/students/${amine}`, { name: 'Amine Ben Salah', phone: '+216 22 123 456', classId: classA, guardians: s.guardians });
    expect(placed.class).toEqual({ id: classA, name: '1A' });
    expect(await ok('GET', `/schools/${school}/students?classId=none`)).toEqual([]);
  });

  it('refuses a class of another school', async () => {
    const level = (await ok('POST', `/schools/${otherSchool}/levels`, { levelNumber: 1 })).id;
    const foreign = (await ok('POST', `/schools/${otherSchool}/classes`, { name: 'X1', levelId: level, studentCount: 20 })).id;
    const res = await call('POST', `/schools/${school}/students`, { name: 'Y', classId: foreign });
    expect(res.status).toBe(409);
  });

  it('finds students by their name or a parent’s name or phone', async () => {
    await ok('POST', `/classes/${classB}/students`, { name: 'Sara Trabelsi', guardians: [{ relation: 'MOTHER', name: 'Leila Trabelsi', phone: '55 111 222' }] });
    const byParent = await ok('GET', `/schools/${school}/students?search=leila`);
    expect(byParent.map((x: { name: string }) => x.name)).toEqual(['Sara Trabelsi']);
    const byPhone = await ok('GET', `/schools/${school}/students?search=98 765`);
    expect(byPhone.map((x: { name: string }) => x.name)).toEqual(['Amine Ben Salah']);
    const inB = await ok('GET', `/schools/${school}/students?classId=${classB}`);
    expect(inB).toHaveLength(1);
  });
});

describe('mobile accounts', () => {
  let amine: { id: number; guardians: { id: number; relation: string }[] };
  let sara: { id: number; guardians: { id: number }[] };

  beforeAll(async () => {
    const list = await ok('GET', `/schools/${school}/students`);
    amine = list.find((s: { name: string }) => s.name === 'Amine Ben Salah');
    sara = list.find((s: { name: string }) => s.name === 'Sara Trabelsi');
  });

  it('gives a student an account with a one-time password', async () => {
    const { account, password } = await ok('POST', `/students/${amine.id}/account`, {});
    expect(account).toMatchObject({ login: '+21622123456', mustChangePassword: true });
    expect(password).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}$/);

    // only in the student space
    expect((await login('+21622123456', password)).body.error).toMatch(/student account/);
    expect((await login('+21622123456', password, 'parent')).status).toBe(403);
    const signedIn = await login('+21622123456', password, 'student');
    expect(signedIn.body.data.user).toMatchObject({ role: 'STUDENT', studentId: amine.id, schoolId: school, mustChangePassword: true });

    // a mobile account can't use the admin routes
    const token = signedIn.body.data.token;
    expect((await call('GET', `/schools/${school}/students`, undefined, token)).status).toBe(403);
    expect((await call('GET', '/schools', undefined, token)).body.data).toEqual([]);

    // after choosing a new password the app stops asking
    await ok('PUT', '/auth/password', { currentPassword: password, newPassword: 'my-new-password' }, token);
    expect((await login('+21622123456', 'my-new-password', 'student')).body.data.user.mustChangePassword).toBe(false);
  });

  it('a new password signs the student out everywhere', async () => {
    const first = await login('+21622123456', 'my-new-password', 'student');
    const { password } = await ok('POST', `/students/${amine.id}/account`, {});
    expect((await call('GET', '/auth/me', undefined, first.body.data.token)).status).toBe(401);
    expect((await login('+21622123456', password, 'student')).status).toBe(200);
  });

  it('one parent account for all their children', async () => {
    // Leila is also Amine's mother
    const updated = await ok('PUT', `/students/${amine.id}`, {
      name: 'Amine Ben Salah',
      phone: '+216 22 123 456',
      classId: classA,
      guardians: [
        { relation: 'FATHER', name: 'Karim Ben Salah', phone: '98 765 432' },
        { relation: 'MOTHER', name: 'Leila Trabelsi', phone: '55 111 222' },
      ],
    });
    const mother = updated.guardians.find((g: { relation: string }) => g.relation === 'MOTHER');
    const first = await ok('POST', `/guardians/${sara.guardians[0].id}/account`, {});
    expect(first.account.login).toBe('55111222');
    const second = await ok('POST', `/guardians/${mother.id}/account`, {});
    expect(second).toMatchObject({ linked: true, password: null, account: { id: first.account.id } });

    const parent = (await login('55111222', first.password, 'parent')).body.data.user;
    expect(parent.role).toBe('PARENT');
    const children = await server.db.studentGuardian.findMany({ where: { userId: parent.id }, select: { studentId: true } });
    expect(children.map((c) => c.studentId).sort()).toEqual([amine.id, sara.id].sort());
  });

  it('keeps the parent linked when their details change', async () => {
    const before = await ok('GET', `/students/${amine.id}`);
    const guardians = before.guardians.map((g: { relation: string; name: string; phone: string }) => ({ relation: g.relation, name: g.name, phone: g.phone }));
    guardians[1].name = 'Leila Trabelsi Ben Salah';
    const after = await ok('PUT', `/students/${amine.id}`, { name: 'Amine Ben Salah', classId: classA, guardians });
    expect(after.guardians[1]).toMatchObject({ name: 'Leila Trabelsi Ben Salah', account: { login: '55111222' } });
  });

  it('removes a parent account once no child is linked', async () => {
    const amineMother = (await ok('GET', `/students/${amine.id}`)).guardians[1];
    await ok('DELETE', `/guardians/${amineMother.id}/account`);
    expect(await server.db.user.count({ where: { email: '55111222' } })).toBe(1); // still Sara's mother
    await ok('DELETE', `/guardians/${sara.guardians[0].id}/account`);
    expect(await server.db.user.count({ where: { email: '55111222' } })).toBe(0);
  });

  it('gives a teacher an account under their email; names stay unique', async () => {
    const { account } = await ok('POST', `/teachers/${teacher}/account`, {});
    expect(account.login).toBe('sonia@school.tn');
    expect((await ok('GET', `/teachers/${teacher}/account`)).login).toBe('sonia@school.tn');
    const clash = await call('POST', `/students/${sara.id}/account`, { login: 'sonia@school.tn' });
    expect(clash.status).toBe(409);
    expect((await call('POST', `/students/${sara.id}/account`, { login: 'no spaces' })).status).toBe(400);
  });

  it('keeps mobile accounts out of the admin users list', async () => {
    const users = await ok('GET', '/users');
    expect(users.map((u: { role: string }) => u.role)).toEqual(['SUPER_ADMIN']);
  });

  it('an admin account cannot sign in to a mobile space', async () => {
    expect((await login('owner@example.com', 'owner-password', 'teacher')).body.error).toMatch(/admin account/);
  });
});

describe('class life for the admins', () => {
  let amine: number;
  let teacherUser: number;

  beforeAll(async () => {
    amine = (await ok('GET', `/schools/${school}/students?search=amine`))[0].id;
    teacherUser = (await server.db.user.findUniqueOrThrow({ where: { teacherId: teacher } })).id;
    const lessonOf = (date: string, startTime: string) => ({ schoolId: school, studentId: amine, classId: classA, subjectId: subject, teacherId: teacher, date, startTime, endTime: '09:00' });
    await server.db.attendance.createMany({
      data: [
        { ...lessonOf('2026-11-16', '08:00'), status: 'ABSENT' },
        { ...lessonOf('2026-11-17', '08:00'), status: 'LATE' },
        { ...lessonOf('2026-11-18', '08:00'), status: 'PRESENT' },
      ],
    });
    await server.db.exclusion.create({ data: { ...lessonOf('2026-11-18', '08:00'), reason: 'Kept talking after two warnings' } });
    await server.db.equipmentReport.create({ data: { schoolId: school, classroomId: room, teacherId: teacher, equipment: 'Projector / smart board', description: 'No picture' } });
  });

  it('shows the student’s history', async () => {
    const s = await ok('GET', `/students/${amine}`);
    expect(s.totals).toEqual({ present: 1, absent: 1, late: 1, exclusions: 1 });
    expect(s.attendance.map((a: { date: string; status: string }) => `${a.date} ${a.status}`)).toEqual(['2026-11-17 LATE', '2026-11-16 ABSENT']);
    expect(s.exclusions[0]).toMatchObject({ reason: 'Kept talking after two warnings', teacher: { name: 'Sonia Gharbi' }, subject: { name: 'Maths' } });
    expect(s.absences).toBe(1);
  });

  it('shows a class week day by day: each lesson and every student’s mark', async () => {
    // Monday 08:00 Maths is in the timetable; Tuesday's and Wednesday's marks are not (generated again since)
    const slot = await server.db.timeSlot.create({ data: { schoolId: school, dayOfWeek: 0, startTime: '08:00', endTime: '09:00', durationMinutes: 60, slotNumber: 1 } });
    const later = await server.db.timeSlot.create({ data: { schoolId: school, dayOfWeek: 0, startTime: '10:00', endTime: '11:00', durationMinutes: 60, slotNumber: 2 } });
    await server.db.timetable.createMany({
      data: [
        { schoolId: school, classId: classA, subjectId: subject, teacherId: teacher, classroomId: room, dayOfWeek: 0, timeSlotId: slot.id },
        { schoolId: school, classId: classA, subjectId: subject, teacherId: teacher, dayOfWeek: 0, timeSlotId: later.id, week: 'B' },
      ],
    });
    const wk = await ok('GET', `/schools/${school}/attendance/class-week?classId=${classA}&date=2026-11-18`);
    expect(wk.monday).toBe('2026-11-16');
    expect(wk.days.map((d: { date: string }) => d.date)).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21']);
    const [mon, tue, wed, thu] = wk.days;
    // week A or B decides whether the 10:00 B lesson is there
    expect(mon.lessons.map((l: { startTime: string }) => l.startTime)).toEqual(wk.week === 'B' ? ['08:00', '10:00'] : ['08:00']);
    expect(mon.lessons[0]).toMatchObject({ subject: { name: 'Maths' }, teacher: { name: 'Sonia Gharbi' }, classroom: { name: 'Lab 1' }, taken: true, absent: 1 });
    const amineMon = mon.lessons[0].students.find((s: { id: number }) => s.id === amine);
    expect(amineMon.mark.status).toBe('ABSENT');
    expect(tue.lessons[0]).toMatchObject({ timetableId: null, startTime: '08:00', late: 1, subject: { name: 'Maths' } });
    expect(wed.lessons[0]).toMatchObject({ present: 1, sentOut: 1 });
    expect(wed.lessons[0].students.find((s: { id: number }) => s.id === amine).sentOut.reason).toBe('Kept talking after two warnings');
    expect(thu.lessons).toEqual([]);
    // a lesson not taken: everyone listed, no marks
    if (wk.week === 'B') expect(mon.lessons[1]).toMatchObject({ taken: false, absent: 0 });
  });

  it('keeps a register by class and school week', async () => {
    const reg = await ok('GET', `/schools/${school}/attendance/register?classId=${classA}`);
    expect(reg.class.name).toBe('1A');
    expect(reg.from).toBe('2026-11-16'); // no school dates set: from the first mark
    expect(reg.weeks[0]).toMatchObject({ monday: '2026-11-16' });
    const row = reg.rows.find((r: { student: { id: number } }) => r.student.id === amine);
    expect(row.weeks[0]).toEqual({ present: 1, absent: 1, late: 1, sentOut: 1 });
    expect(row.total).toEqual({ present: 1, absent: 1, late: 1, sentOut: 1 });
    expect(row.student.inClass).toBe(true);

    // with the school year set, the weeks run from its first to its last day, A then B
    await ok('PUT', `/schools/${school}`, { yearStart: '2026-09-15', yearEnd: '2027-06-30' });
    const year = await ok('GET', `/schools/${school}/attendance/register?classId=${classA}`);
    expect(year.weeks[0]).toMatchObject({ monday: '2026-09-14', week: 'A', semester: 1 });
    expect(year.weeks[1].week).toBe('B');
    expect(year.weeks[year.weeks.length - 1].monday).toBe('2027-06-28');
    const amineYear = year.rows.find((r: { student: { id: number } }) => r.student.id === amine);
    expect(amineYear.weeks[year.weeks.findIndex((w: { monday: string }) => w.monday === '2026-11-16')]).toEqual({ present: 1, absent: 1, late: 1, sentOut: 1 });
    expect(amineYear.weeks[0]).toBeNull();

    expect((await call('GET', `/schools/${otherSchool}/attendance/register?classId=${classA}`)).status).toBe(404);
  });

  it('lists absences with filters, and lets an admin correct one', async () => {
    const all = await ok('GET', `/schools/${school}/attendance`);
    expect(all).toHaveLength(2);
    const absent = await ok('GET', `/schools/${school}/attendance?status=ABSENT&from=2026-11-16&to=2026-11-16`);
    expect(absent).toHaveLength(1);
    expect(await ok('GET', `/schools/${school}/attendance?classId=${classB}`)).toEqual([]);
    const fixed = await ok('PUT', `/attendance/${absent[0].id}`, { status: 'PRESENT', note: 'Doctor’s note' });
    expect(fixed).toMatchObject({ status: 'PRESENT', note: 'Doctor’s note' });
  });

  it('counts new exclusions and open reports for the menu', async () => {
    expect(await ok('GET', `/schools/${school}/inbox`)).toEqual({ newExclusions: 1, openReports: 1 });
    await ok('POST', `/schools/${school}/exclusions/seen`);
    expect((await ok('GET', `/schools/${school}/inbox`)).newExclusions).toBe(0);
    expect((await ok('GET', `/schools/${school}/exclusions`))[0].seenAt).not.toBeNull();
  });

  it('moves a report along and tells the teacher', async () => {
    const [report] = await ok('GET', `/schools/${school}/equipment-reports`);
    expect(report).toMatchObject({ status: 'OPEN', hasPhoto: false, classroom: { name: 'Lab 1' }, teacher: { name: 'Sonia Gharbi' } });
    const done = await ok('PUT', `/equipment-reports/${report.id}`, { status: 'FIXED', reply: 'New lamp fitted' });
    expect(done.status).toBe('FIXED');
    const notes = await server.db.notification.findMany({ where: { userId: teacherUser } });
    expect(notes.map((n) => `${n.title}: ${n.body}`)).toEqual(['Your report is fixed: New lamp fitted']);
    expect((await ok('GET', `/schools/${school}/inbox`)).openReports).toBe(0);
  });

  it('keeps other schools’ admins out', async () => {
    await ok('POST', '/users', { name: 'Other', email: 'other@x.tn', password: 'other-password', schools: [{ schoolId: otherSchool }] });
    const other = (await login('other@x.tn', 'other-password')).body.data.token;
    expect((await call('GET', `/students/${amine}`, undefined, other)).status).toBe(403);
    expect((await call('GET', `/schools/${school}/attendance`, undefined, other)).status).toBe(403);
    expect((await call('POST', `/students/${amine}/account`, {}, other)).status).toBe(403);
  });
});
