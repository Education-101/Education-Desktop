import Fastify from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { installAuth } from '../src/lib/auth';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string; // super admin token

const call = (method: string, url: string, payload?: unknown, token?: string) =>
  server.call(method, url, payload, token);

const login = async (email: string, password: string) => {
  const res = await call('POST', '/auth/login', { email, password });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body.data.token as string;
};

beforeAll(async () => {
  server = await startTestServer();
});

afterAll(async () => {
  await server?.close();
});

describe('first run', () => {
  it('asks for setup, allows it once, then never again', async () => {
    expect((await call('GET', '/auth/status')).body.data.needsSetup).toBe(true);
    owner = await server.setupSuperAdmin();
    expect((await call('GET', '/auth/status')).body.data.needsSetup).toBe(false);

    const again = await call('POST', '/auth/setup', {
      name: 'Intruder',
      email: 'intruder@example.com',
      password: 'whatever123',
    });
    expect(again.status).toBe(409);
  });

  it('identifies the super admin', async () => {
    const me = await call('GET', '/auth/me', undefined, owner);
    expect(me.body.data).toMatchObject({ email: 'owner@example.com', role: 'SUPER_ADMIN' });
  });
});

describe('signing in', () => {
  it('rejects missing and bogus tokens', async () => {
    expect((await call('GET', '/schools')).status).toBe(401);
    expect((await call('GET', '/schools', undefined, 'not-a-token')).status).toBe(401);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await call('POST', '/auth/login', {
      email: 'owner@example.com',
      password: 'nope-nope',
    });
    const unknown = await call('POST', '/auth/login', {
      email: 'nobody@example.com',
      password: 'nope-nope',
    });
    expect(wrongPassword).toEqual(unknown);
    expect(unknown.status).toBe(401);
  });

  it('accepts emails in any case', async () => {
    await login('OWNER@Example.com', 'owner-password');
  });

  it('locks an email after 5 failed attempts', async () => {
    const attempt = () =>
      call('POST', '/auth/login', { email: 'target@example.com', password: 'guess-guess' });
    for (let i = 0; i < 5; i++) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });

  it('signs out', async () => {
    const token = await login('owner@example.com', 'owner-password');
    expect((await call('POST', '/auth/logout', undefined, token)).status).toBe(200);
    expect((await call('GET', '/auth/me', undefined, token)).status).toBe(401);
  });
});

describe('admins only reach their own schools', () => {
  let admin: string;
  let adminId: number;
  const ids = { manage: 0, view: 0, none: 0 };
  const teachers = { manage: 0, none: 0 };
  let foreignSubject: number;

  beforeAll(async () => {
    for (const key of ['manage', 'view', 'none'] as const) {
      const res = await call('POST', '/schools', { name: `School ${key}` }, owner);
      ids[key] = res.body.data.id;
    }
    teachers.manage = (
      await call('POST', `/schools/${ids.manage}/teachers`, { name: 'Mine' }, owner)
    ).body.data.id;
    teachers.none = (
      await call('POST', `/schools/${ids.none}/teachers`, { name: 'Not mine' }, owner)
    ).body.data.id;
    foreignSubject = (
      await call('POST', `/schools/${ids.none}/subjects`, { name: 'Elsewhere' }, owner)
    ).body.data.id;

    const created = await call(
      'POST',
      '/users',
      {
        name: 'Amal',
        email: 'amal@example.com',
        password: 'amal-password',
        schools: [
          { schoolId: ids.manage, access: 'MANAGE' },
          { schoolId: ids.view, access: 'VIEW' },
        ],
      },
      owner,
    );
    expect(created.status).toBe(201);
    expect(JSON.stringify(created.body)).not.toContain('passwordHash');
    adminId = created.body.data.id;
    admin = await login('amal@example.com', 'amal-password');
  });

  it('lists only assigned schools, with the access level', async () => {
    const res = await call('GET', '/schools', undefined, admin);
    const seen = res.body.data.map((s: { id: number; access: string }) => [s.id, s.access]);
    expect(seen).toHaveLength(2);
    expect(seen).toEqual(
      expect.arrayContaining([
        [ids.manage, 'MANAGE'],
        [ids.view, 'VIEW'],
      ]),
    );
  });

  it('can read and change a MANAGE school', async () => {
    expect((await call('GET', `/schools/${ids.manage}/teachers`, undefined, admin)).status).toBe(200);
    expect((await call('POST', `/schools/${ids.manage}/subjects`, { name: 'Art' }, admin)).status).toBe(201);
    expect((await call('PUT', `/teachers/${teachers.manage}`, { name: 'Renamed' }, admin)).status).toBe(200);
    expect((await call('PUT', `/schools/${ids.manage}`, { name: 'Renamed school' }, admin)).status).toBe(200);
  });

  it('can only read a VIEW school', async () => {
    expect((await call('GET', `/schools/${ids.view}/dashboard`, undefined, admin)).status).toBe(200);
    expect((await call('GET', `/schools/${ids.view}/analysis`, undefined, admin)).status).toBe(200);
    const write = await call('POST', `/schools/${ids.view}/subjects`, { name: 'Music' }, admin);
    expect(write.status).toBe(403);
    expect(write.body.error).toMatch(/read-only/);
    expect((await call('PUT', `/schools/${ids.view}`, { name: 'x' }, admin)).status).toBe(403);
  });

  it('cannot touch an unassigned school by any route', async () => {
    const attempts = [
      call('GET', `/schools/${ids.none}/teachers`, undefined, admin),
      call('GET', `/schools/${ids.none}/dashboard`, undefined, admin),
      call('GET', `/schools/${ids.none}/analysis`, undefined, admin),
      call('PUT', `/teachers/${teachers.none}`, { name: 'hacked' }, admin),
      call('DELETE', `/teachers/${teachers.none}`, undefined, admin),
      call('GET', `/teachers/${teachers.none}/subjects`, undefined, admin),
      call('POST', `/teachers/${teachers.none}/availability`, { dayOfWeek: 0, startTime: '08:00', endTime: '09:00' }, admin),
      call('DELETE', `/subjects/${foreignSubject}`, undefined, admin),
      call('POST', '/teacher-classes', { teacherId: teachers.none, classId: 1, subjectId: foreignSubject }, admin),
    ];
    for (const res of await Promise.all(attempts)) {
      expect(res.status).toBe(403);
    }
    // the teacher is untouched
    const list = await call('GET', `/schools/${ids.none}/teachers`, undefined, owner);
    expect(list.body.data[0].name).toBe('Not mine');
  });

  it('cannot mix records from two schools in an assignment key', async () => {
    const res = await call(
      'GET',
      `/teacher-classes/${teachers.manage}/1/${foreignSubject}/can-assign`,
      undefined,
      admin,
    );
    expect(res.status).toBe(404);
  });

  it('cannot do super-admin things', async () => {
    expect((await call('POST', '/schools', { name: 'Mine now' }, admin)).status).toBe(403);
    expect((await call('DELETE', `/schools/${ids.none}`, undefined, admin)).status).toBe(403);
    expect((await call('GET', '/users', undefined, admin)).status).toBe(403);
    expect(
      (await call('PUT', `/users/${adminId}`, { role: 'SUPER_ADMIN' }, admin)).status,
    ).toBe(403);
  });

  it('loses access as soon as it is removed', async () => {
    await call('PUT', `/users/${adminId}/schools`, { schools: [] }, owner);
    expect((await call('GET', `/schools/${ids.manage}/teachers`, undefined, admin)).status).toBe(403);
    expect((await call('GET', '/schools', undefined, admin)).body.data).toEqual([]);
  });

  it('is signed out everywhere when deactivated', async () => {
    await call('PUT', `/users/${adminId}`, { isActive: false }, owner);
    expect((await call('GET', '/auth/me', undefined, admin)).status).toBe(401);
    const relogin = await call('POST', '/auth/login', {
      email: 'amal@example.com',
      password: 'amal-password',
    });
    expect(relogin.status).toBe(401);
  });
});

describe('managing users', () => {
  it('signs a user out when the super admin resets their password', async () => {
    const created = await call(
      'POST',
      '/users',
      { name: 'Badr', email: 'badr@example.com', password: 'badr-password' },
      owner,
    );
    const old = await login('badr@example.com', 'badr-password');
    await call('PUT', `/users/${created.body.data.id}`, { password: 'new-password-1' }, owner);
    expect((await call('GET', '/auth/me', undefined, old)).status).toBe(401);
    await login('badr@example.com', 'new-password-1');
  });

  it('changing your own password signs out your other devices only', async () => {
    const other = await login('owner@example.com', 'owner-password');
    const res = await call(
      'PUT',
      '/auth/password',
      { currentPassword: 'owner-password', newPassword: 'owner-password-2' },
      owner,
    );
    expect(res.status).toBe(200);
    expect((await call('GET', '/auth/me', undefined, owner)).status).toBe(200);
    expect((await call('GET', '/auth/me', undefined, other)).status).toBe(401);
  });

  it('always keeps one active super admin', async () => {
    const me = (await call('GET', '/auth/me', undefined, owner)).body.data;
    expect((await call('PUT', `/users/${me.id}`, { role: 'ADMIN' }, owner)).status).toBe(409);
    expect((await call('PUT', `/users/${me.id}`, { isActive: false }, owner)).status).toBe(409);
    expect((await call('DELETE', `/users/${me.id}`, undefined, owner)).status).toBe(400);
  });

  it('rejects weak passwords and duplicate emails', async () => {
    const weak = await call(
      'POST',
      '/users',
      { name: 'Weak', email: 'weak@example.com', password: 'short' },
      owner,
    );
    expect(weak.status).toBe(400);
    const dup = await call(
      'POST',
      '/users',
      { name: 'Dup', email: 'BADR@example.com', password: 'long-enough-1' },
      owner,
    );
    expect(dup.status).toBe(409);
  });
});

describe('fail closed', () => {
  it('refuses to start with a route that has no access rule', async () => {
    const app = Fastify();
    installAuth(app, server.db);
    await expect(
      (async () => {
        app.get('/forgotten', async () => ({ secret: true }));
        await app.ready();
      })(),
    ).rejects.toThrow(/no access rule/);
  });
});
