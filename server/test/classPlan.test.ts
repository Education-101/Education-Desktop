import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { planClasses } from '../src/lib/classPlan';
import { startTestServer } from './testServer';

const level = (extra: Partial<Parameters<typeof planClasses>[0]> = {}) => ({
  levelNumber: 7,
  branch: null,
  totalStudents: 95,
  maxStudents: 23,
  minStudents: 15,
  existing: [],
  ...extra,
});

describe('planning classes from student numbers', () => {
  it('creates enough classes and splits students evenly', () => {
    const plan = planClasses(level());
    if ('error' in plan) throw new Error(plan.error);
    expect(plan.needed).toBe(5);
    expect(plan.create).toEqual(['7A', '7B', '7C', '7D', '7E']);
    expect(plan.classes.map((c) => c.studentCount)).toEqual([19, 19, 19, 19, 19]);
  });

  it('keeps existing classes and continues their naming', () => {
    const lettered = planClasses(level({ existing: [{ id: 1, name: '7A' }, { id: 2, name: '7B' }] }));
    const numbered = planClasses(
      level({ branch: 'Sciences expérimentales', existing: [{ id: 1, name: '3Sc1' }] }),
    );
    if ('error' in lettered || 'error' in numbered) throw new Error('unexpected');
    expect(lettered.create).toEqual(['7C', '7D', '7E']);
    expect(lettered.classes.slice(0, 2).map((c) => c.id)).toEqual([1, 2]);
    expect(numbered.create).toEqual(['3Sc2', '3Sc3', '3Sc4', '3Sc5']);
  });

  it('names new sections from the branch', () => {
    const plan = planClasses(level({ levelNumber: 3, branch: 'Économie et gestion', totalStudents: 70, maxStudents: 36 }));
    if ('error' in plan) throw new Error(plan.error);
    expect(plan.create).toEqual(['3EG1', '3EG2']);
    expect(plan.classes.map((c) => c.studentCount)).toEqual([35, 35]);
  });

  it('never deletes: extra classes are reported', () => {
    const existing = ['7A', '7B', '7C'].map((name, i) => ({ id: i + 1, name }));
    const plan = planClasses(level({ totalStudents: 40, maxStudents: 25, existing }));
    if ('error' in plan) throw new Error(plan.error);
    expect(plan.needed).toBe(2);
    expect(plan.create).toEqual([]);
    expect(plan.surplus).toEqual(['7C']);
    expect(plan.classes.map((c) => c.studentCount)).toEqual([14, 13, 13]);
    expect(plan.warnings).toEqual([
      'Classes would have 13 students, below the minimum of 15',
      '40 students only need 2 classes; 7C could be removed',
    ]);
  });

  it('needs the total and the maximum', () => {
    expect(planClasses(level({ totalStudents: null }))).toEqual({ error: 'Set the level’s total students first' });
    expect(planClasses(level({ maxStudents: null }))).toEqual({ error: 'Set the maximum students per class first' });
  });
});

describe('build route', () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  let owner: string;
  let school: number;

  beforeAll(async () => {
    server = await startTestServer();
    owner = await server.setupSuperAdmin();
    school = (await server.call('POST', '/schools', { name: 'Build School' }, owner)).body.data.id;
  });
  afterAll(async () => {
    await server?.close();
  });

  it('previews, then builds, keeping existing classes and their teachers', async () => {
    const levelId = (await server.call('POST', `/schools/${school}/levels`, { levelNumber: 1, totalStudents: 100, maxStudents: 36 }, owner)).body.data.id;
    const existing = (await server.call('POST', `/schools/${school}/classes`, { name: '1A', levelId, studentCount: 40 }, owner)).body.data;

    const preview = await server.call('GET', `/levels/${levelId}/classes/plan`, undefined, owner);
    expect(preview.body.data).toMatchObject({ needed: 3, create: ['1B', '1C'] });
    // the preview changed nothing
    expect((await server.call('GET', `/schools/${school}/classes`, undefined, owner)).body.data).toHaveLength(1);

    const built = await server.call('POST', `/levels/${levelId}/classes/build`, undefined, owner);
    expect(built.status).toBe(200);
    const classes = built.body.data.classes.map((c: { id: number; name: string; studentCount: number }) => [c.name, c.studentCount]);
    expect(classes).toEqual([['1A', 34], ['1B', 33], ['1C', 33]]);
    expect(built.body.data.classes[0].id).toBe(existing.id);

    // building again changes nothing
    const again = await server.call('POST', `/levels/${levelId}/classes/build`, undefined, owner);
    expect(again.body.data.create).toEqual([]);
    expect(again.body.data.classes).toHaveLength(3);

    // the analysis is satisfied
    const analysis = await server.call('GET', `/schools/${school}/analysis`, undefined, owner);
    const titles = analysis.body.data.issues.map((i: { id: string }) => i.id);
    expect(titles.filter((id: string) => /^(level-too-|level-student-mismatch|class-over|class-under)/.test(id))).toEqual([]);
  });

  it('explains what is missing', async () => {
    const levelId = (await server.call('POST', `/schools/${school}/levels`, { levelNumber: 2 }, owner)).body.data.id;
    const res = await server.call('POST', `/levels/${levelId}/classes/build`, undefined, owner);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Set the level’s total students first');
  });

  it('lets view-only admins preview but not build', async () => {
    const levelId = (await server.call('POST', `/schools/${school}/levels`, { levelNumber: 3, totalStudents: 30, maxStudents: 30 }, owner)).body.data.id;
    await server.call('POST', '/users', { name: 'V', email: 'v@example.com', password: 'viewer-password', schools: [{ schoolId: school, access: 'VIEW' }] }, owner);
    const viewer = (await server.call('POST', '/auth/login', { email: 'v@example.com', password: 'viewer-password' })).body.data.token;
    expect((await server.call('GET', `/levels/${levelId}/classes/plan`, undefined, viewer)).status).toBe(200);
    expect((await server.call('POST', `/levels/${levelId}/classes/build`, undefined, viewer)).status).toBe(403);
  });
});
