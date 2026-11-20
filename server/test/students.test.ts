// Students of a class with the people to contact about them.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;
let otherSchool: number;
let classA: number;
let classB: number;
let student: number;

const call = (method: string, url: string, payload?: unknown, token = owner) => server.call(method, url, payload, token);
const create = async (url: string, payload: unknown) => {
  const res = await call('POST', url, payload);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data;
};

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await create('/schools', { name: 'Students School' })).id;
  otherSchool = (await create('/schools', { name: 'Other School' })).id;
  const level = (await create(`/schools/${school}/levels`, { levelNumber: 1 })).id;
  classA = (await create(`/schools/${school}/classes`, { name: '1A', levelId: level, studentCount: 30 })).id;
  classB = (await create(`/schools/${school}/classes`, { name: '1B', levelId: level, studentCount: 30 })).id;
});
afterAll(async () => {
  await server?.close();
});

describe('students and their guardians', () => {
  it('adds a student with father and mother', async () => {
    const s = await create(`/classes/${classA}/students`, {
      name: 'Amine Ben Salah',
      phone: '+216 22 123 456',
      guardians: [
        { relation: 'FATHER', name: 'Karim Ben Salah', phone: '98 765 432' },
        { relation: 'MOTHER', name: 'Leila Trabelsi', phone: '' },
      ],
    });
    student = s.id;
    expect(s).toMatchObject({ name: 'Amine Ben Salah', phone: '+216 22 123 456', schoolId: school, classId: classA });
    expect(s.guardians.map((g: { relation: string; name: string; phone: string | null }) => `${g.relation} ${g.name} ${g.phone}`)).toEqual([
      'FATHER Karim Ben Salah 98 765 432',
      'MOTHER Leila Trabelsi null',
    ]);
  });

  it('rejects a phone with letters and an empty name', async () => {
    expect((await call('POST', `/classes/${classA}/students`, { name: 'X', phone: 'call me' })).body.error).toMatch(/Phone: use digits/);
    expect((await call('POST', `/classes/${classA}/students`, { name: ' ' })).status).toBe(400);
  });

  it('lists a class’s students, and counts them on the class', async () => {
    const list = (await call('GET', `/classes/${classA}/students`)).body.data;
    expect(list.map((s: { name: string }) => s.name)).toEqual(['Amine Ben Salah']);
    const classes = (await call('GET', `/schools/${school}/classes`)).body.data;
    expect(classes.find((c: { id: number }) => c.id === classA)._count.students).toBe(1);
  });

  it('edits a student, replacing guardians, and moves them to another class', async () => {
    const res = await call('PUT', `/students/${student}`, {
      name: 'Amine Ben Salah',
      phone: null,
      classId: classB,
      guardians: [{ relation: 'OTHER', name: 'Sami (oncle)', phone: '55 000 111' }],
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.data).toMatchObject({ classId: classB, phone: null });
    expect(res.body.data.guardians).toHaveLength(1);
    // not into another school's class
    const otherLevel = (await create(`/schools/${otherSchool}/levels`, { levelNumber: 1 })).id;
    const foreign = (await create(`/schools/${otherSchool}/classes`, { name: 'X1', levelId: otherLevel, studentCount: 1 })).id;
    expect((await call('PUT', `/students/${student}`, { name: 'Amine', classId: foreign })).status).toBe(409);
  });

  it('refuses to delete a class that still has students', async () => {
    const res = await call('DELETE', `/classes/${classB}`);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('1B still has 1 students: move or remove them first');
  });

  it('deletes a student with their guardians', async () => {
    expect((await call('DELETE', `/students/${student}`)).status).toBe(200);
    expect(await server.db.studentGuardian.count()).toBe(0);
    expect((await call('DELETE', `/classes/${classB}`)).status).toBe(200);
  });
});
