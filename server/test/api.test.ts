import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

// Data behaviour, as the super admin. Permissions are covered in auth.test.ts.
let server: Awaited<ReturnType<typeof startTestServer>>;
let token: string;

const call = (method: string, url: string, payload?: unknown) =>
  server.call(method, url, payload, token);

const create = async (url: string, payload: unknown) => {
  const res = await call('POST', url, payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data as { id: number };
};

let schoolA: number;
let schoolB: number;

beforeAll(async () => {
  server = await startTestServer();
  token = await server.setupSuperAdmin();
  schoolA = (await create('/schools', { name: 'Alpha' })).id;
  schoolB = (await create('/schools', { name: 'Beta' })).id;
}, 60_000);

afterAll(async () => {
  await server?.close();
});

describe('basics', () => {
  it('reports health', async () => {
    expect(await call('GET', '/health')).toMatchObject({
      status: 200,
      body: { success: true },
    });
  });

  it('rejects a school without a name', async () => {
    const res = await call('POST', '/schools', { name: '  ' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, error: expect.stringContaining('name') });
  });

  it('rejects a non-numeric id', async () => {
    expect((await call('PUT', '/teachers/abc', { name: 'x' })).status).toBe(400);
  });

  it('returns 404 for a missing record', async () => {
    const res = await call('PUT', '/teachers/999999', { name: 'x' });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns 404 for routes inside a missing school', async () => {
    expect((await call('GET', '/schools/999999/teachers')).status).toBe(404);
  });
});

describe('school scoping', () => {
  it('lists only the school’s own teachers, with a filtered count', async () => {
    await create(`/schools/${schoolA}/teachers`, { name: 'Sarah', email: '' });
    await create(`/schools/${schoolA}/teachers`, { name: 'Omar' });
    await create(`/schools/${schoolB}/teachers`, { name: 'Lina' });

    const a = await call('GET', `/schools/${schoolA}/teachers?search=sar`);
    expect(a.body.data.map((t: { name: string }) => t.name)).toEqual(['Sarah']);
    expect(a.body.pagination.totalItems).toBe(1);

    const b = await call('GET', `/schools/${schoolB}/teachers`);
    expect(b.body.data.map((t: { name: string }) => t.name)).toEqual(['Lina']);
  });

  it('enforces subject name uniqueness per school only', async () => {
    await create(`/schools/${schoolA}/subjects`, { name: 'English', code: 'EN' });
    const dup = await call('POST', `/schools/${schoolA}/subjects`, { name: 'English' });
    expect(dup.status).toBe(409);
    await create(`/schools/${schoolB}/subjects`, { name: 'English', code: 'EN' });
  });

  it('refuses to link a teacher to another school’s subject', async () => {
    const teacher = await create(`/schools/${schoolA}/teachers`, { name: 'Cross' });
    const foreign = await create(`/schools/${schoolB}/subjects`, { name: 'Foreign' });
    const res = await call('POST', `/teachers/${teacher.id}/subjects`, {
      subjectId: foreign.id,
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/different school/);
  });
});

describe('curriculum and assignments', () => {
  it('syncs a level’s subjects and computes dashboard hours', async () => {
    const level = await create(`/schools/${schoolA}/levels`, {
      levelNumber: 7,
      branch: 'Science',
    });
    const math = await create(`/schools/${schoolA}/subjects`, { name: 'Math' });
    const physics = await create(`/schools/${schoolA}/subjects`, { name: 'Physics' });

    // Classes have no API yet — create two directly
    for (const name of ['7A', '7B']) {
      await server.db.class.create({
        data: { name, levelId: level.id, schoolId: schoolA, studentCount: 23 },
      });
    }

    let res = await call('PUT', `/levels/${level.id}/subjects`, {
      subjects: [math.id, physics.id],
      hoursPerWeek: 3,
    });
    expect(res.body.data).toHaveLength(2);

    // Sending only Physics removes Math
    res = await call('PUT', `/levels/${level.id}/subjects`, { subjects: [physics.id] });
    expect(res.body.data.map((ls: { subjectId: number }) => ls.subjectId)).toEqual([
      physics.id,
    ]);

    const curriculum = await call('GET', `/levels/${level.id}/subjects`);
    expect(curriculum.body.levelInfo.classesCount).toBe(2);

    const dash = await call('GET', `/schools/${schoolA}/dashboard`);
    const physicsRow = dash.body.data.subjectOverview.find(
      (s: { name: string }) => s.name === 'Physics',
    );
    // 3 h/week × 2 classes
    expect(physicsRow).toMatchObject({ classes: 2, hoursPerWeek: 6 });
  });

  it('rejects another school’s subject in a curriculum', async () => {
    const level = await create(`/schools/${schoolA}/levels`, { levelNumber: 8 });
    const foreign = await create(`/schools/${schoolB}/subjects`, { name: 'Chemistry' });
    const res = await call('PUT', `/levels/${level.id}/subjects`, {
      subjects: [foreign.id],
    });
    expect(res.status).toBe(409);
  });

  it('only assigns a teacher to a class for a subject they teach', async () => {
    const level = await create(`/schools/${schoolA}/levels`, { levelNumber: 9 });
    const subject = await create(`/schools/${schoolA}/subjects`, { name: 'History' });
    const teacher = await create(`/schools/${schoolA}/teachers`, { name: 'Hana' });
    const class_ = await server.db.class.create({
      data: { name: '9A', levelId: level.id, schoolId: schoolA, studentCount: 20 },
    });
    const key = { teacherId: teacher.id, classId: class_.id, subjectId: subject.id };

    expect((await call('POST', '/teacher-classes', key)).status).toBe(400);

    await call('POST', `/teachers/${teacher.id}/subjects`, { subjectId: subject.id });
    await create('/teacher-classes', { ...key, maxHoursPerWeek: 4 });

    const path = `/teacher-classes/${teacher.id}/${class_.id}/${subject.id}`;
    const check = await call('GET', `${path}/can-assign`);
    expect(check.body.data).toEqual({
      canAssign: false,
      reason: 'Teacher is already assigned to this class for this subject',
    });

    const list = await call('GET', `/schools/${schoolA}/teacher-classes`);
    expect(list.body.data.total).toBe(1);
    expect((await call('GET', `/schools/${schoolB}/teacher-classes`)).body.data.total).toBe(0);

    expect((await call('DELETE', path)).status).toBe(200);
    expect((await call('GET', path)).status).toBe(404);
  });

  it('validates availability times', async () => {
    const teacher = await create(`/schools/${schoolA}/teachers`, { name: 'Tim' });
    const bad = await call('POST', `/teachers/${teacher.id}/availability`, {
      dayOfWeek: 0,
      startTime: '10:00',
      endTime: '09:00',
    });
    expect(bad.status).toBe(400);
    await create(`/teachers/${teacher.id}/availability`, {
      dayOfWeek: 0,
      startTime: '08:00',
      endTime: '12:00',
    });
  });
});

describe('deleting schools', () => {
  it('blocks deleting a school that still has data', async () => {
    const res = await call('DELETE', `/schools/${schoolA}`);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/Remove them first/);
  });

  it('deletes an empty school', async () => {
    const empty = await create('/schools', { name: 'Empty' });
    expect((await call('DELETE', `/schools/${empty.id}`)).status).toBe(200);
  });
});

describe('analysis', () => {
  it('reports the English shortfall from real data', async () => {
    const school = (await create('/schools', { name: 'Analysis School' })).id;
    const english = await create(`/schools/${school}/subjects`, { name: 'English' });
    const level = await create(`/schools/${school}/levels`, {
      levelNumber: 10,
      totalStudents: 69,
      maxStudents: 23,
    });
    await call('PUT', `/levels/${level.id}/subjects`, { subjects: [english.id], hoursPerWeek: 10 });
    for (const name of ['10A', '10B', '10C']) {
      await server.db.class.create({
        data: { name, levelId: level.id, schoolId: school, studentCount: 23 },
      });
    }
    for (const name of ['Amal', 'Omar']) {
      const t = await create(`/schools/${school}/teachers`, { name, maxHoursPerWeek: 10 });
      await call('POST', `/teachers/${t.id}/subjects`, { subjectId: english.id });
    }

    const res = await call('GET', `/schools/${school}/analysis`);
    expect(res.status).toBe(200);
    const short = res.body.data.issues.find(
      (i: { id: string }) => i.id === `subject-short-${english.id}`,
    );
    expect(short).toMatchObject({ severity: 'error', title: 'English is 10 h/week short' });
    expect(res.body.data.summary).toMatchObject({ hoursNeeded: 30, hoursCovered: 20 });
  });
});

describe('list statistics', () => {
  it('cover every page, not just the one shown', async () => {
    const school = (await create('/schools', { name: 'Stats School' })).id;
    for (let n = 1; n <= 4; n++) {
      const level = await create(`/schools/${school}/levels`, { levelNumber: n, totalStudents: 50, maxStudents: 25 });
      await server.db.class.create({ data: { name: `${n}A`, levelId: level.id, schoolId: school, studentCount: 20 } });
      await server.db.class.create({ data: { name: `${n}B`, levelId: level.id, schoolId: school, studentCount: 25 } });
    }
    for (const [name, status] of [['A', 'Active'], ['B', 'Active'], ['C', 'Inactive']]) {
      await create(`/schools/${school}/teachers`, { name, status });
    }

    // one level per page: statistics are still about all four
    const page1 = (await call('GET', `/schools/${school}/levels?pageSize=1&page=1`)).body;
    const page3 = (await call('GET', `/schools/${school}/levels?pageSize=1&page=3`)).body;
    expect(page1.data).toHaveLength(1);
    expect(page1.data[0]._count.classes).toBe(2);
    expect(page1.summary).toEqual({ totalStudents: 200, subjectsAssigned: 0, classFillPercent: 90 });
    expect(page3.summary).toEqual(page1.summary);

    const teachers = (await call('GET', `/schools/${school}/teachers?pageSize=1`)).body;
    expect(teachers.summary).toEqual({ active: 2, inactive: 1 });
  });
});
