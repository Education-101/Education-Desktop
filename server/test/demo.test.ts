// Keeps the demo data honest: Al Noor stays healthy, Riverside keeps its planted problems.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEMO_PASSWORD, DEMO_USERS, seedDemo } from '../src/demo/seedDemo';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let ids: Awaited<ReturnType<typeof seedDemo>>;
let owner: string;

beforeAll(async () => {
  server = await startTestServer();
  ids = await seedDemo(server.db);
  const login = await server.call('POST', '/auth/login', { email: 'owner@demo.school', password: DEMO_PASSWORD });
  owner = login.body.data.token;
}, 120_000);

afterAll(async () => {
  await server?.close();
});

const get = async (path: string, token = owner) => (await server.call('GET', path, undefined, token)).body.data;

describe('demo data', () => {
  it('signs in every demo user and shows them the right schools', async () => {
    const seen: Record<string, string[]> = {};
    for (const u of DEMO_USERS) {
      const res = await server.call('POST', '/auth/login', { email: u.email, password: DEMO_PASSWORD });
      expect(res.status, u.email).toBe(200);
      seen[u.email] = (await get('/schools', res.body.data.token)).map((s: { name: string; access: string }) => `${s.name}:${s.access}`);
    }
    expect(seen).toEqual({
      'owner@demo.school': ['Al Noor School:MANAGE', 'Riverside Academy:MANAGE'],
      'amal@demo.school': ['Al Noor School:MANAGE', 'Riverside Academy:VIEW'],
      'sami@demo.school': ['Riverside Academy:VIEW'],
    });
  });

  it('Al Noor is healthy with a complete timetable', async () => {
    const analysis = await get(`/schools/${ids.alNoorId}/analysis`);
    expect(analysis.issues).toEqual([]);
    const timetable = await get(`/schools/${ids.alNoorId}/timetable`);
    expect(timetable.lessonsPlaced).toBe(timetable.lessonsRequested);
    expect(timetable.lessonsRequested).toBeGreaterThan(200);
  });

  it('Riverside shows the planted problems', async () => {
    const analysis = await get(`/schools/${ids.riversideId}/analysis`);
    const titles = analysis.issues.map((i: { title: string }) => i.title);
    expect(titles).toEqual(
      expect.arrayContaining([
        'Level 7 needs 1 more class',
        'Class 7A is over the limit by 3',
        'English is 4 h/week short',
        'No teacher for Arabic',
        'Huda Najjar is assigned more hours than they are available',
        '4 classes share 3 classrooms',
      ]),
    );
  });
});
