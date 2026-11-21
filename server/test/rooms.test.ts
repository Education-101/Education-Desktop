import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;

const call = (method: string, url: string, payload?: unknown) => server.call(method, url, payload, owner);

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await call('POST', '/schools', { name: 'Rooms School' })).body.data.id;
});
afterAll(async () => {
  await server?.close();
});

type Room = { id: number; name: string; code: string | null; equipment: { name: string; quantity: number }[] };

describe('rooms: counts, tags and equipment', () => {
  it('creates rooms from counts with a tag and default equipment', async () => {
    await call('POST', `/schools/${school}/rooms/sync`, {
      counts: { NORMAL: 2, INFORMATIQUE: 1, SPORT: 1 },
      apply: true,
    });
    const rooms: Room[] = (await call('GET', `/schools/${school}/classrooms`)).body.data;
    expect(rooms.map((r) => `${r.name}|${r.code}|${r.equipment.map((e) => `${e.name}×${e.quantity}`).join(',')}`)).toEqual([
      'Labo Informatique 1|INF1|PCs×15,Projector / smart board×1',
      'Salle 1|S1|Projector / smart board×1',
      'Salle 2|S2|Projector / smart board×1',
      'Salle de sport 1|SPT1|Sports ground / gym×1',
    ]);
  });

  it('edits a room: name, tag and its whole equipment list', async () => {
    const rooms: Room[] = (await call('GET', `/schools/${school}/classrooms`)).body.data;
    const lab = rooms.find((r) => r.code === 'INF1')!;
    const res = await call('PUT', `/classrooms/${lab.id}`, {
      name: 'Salle Info A',
      code: 'INFA',
      equipment: [
        { name: 'PCs', quantity: 30 },
        { name: 'pcs', quantity: 31 }, // same item, last one wins
        { name: '3D printer' }, // custom item, quantity 1
      ],
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Salle Info A', code: 'INFA' });
    expect(res.body.data.equipment.map((e: { name: string; quantity: number }) => `${e.name}×${e.quantity}`)).toEqual([
      '3D printer×1',
      'pcs×31',
    ]);
  });

  it('gives a room added by hand the next free tag of its kind', async () => {
    const plain = await call('POST', `/schools/${school}/classrooms`, { name: 'Annexe', capacity: 30 });
    expect(plain.status, JSON.stringify(plain.body)).toBe(201);
    expect(plain.body.data.code).toBe('S3');
    const lab = await call('POST', `/schools/${school}/classrooms`, { name: 'Labo SVT', capacity: 30, labs: ['SCIENCE'], code: '' });
    expect(lab.body.data.code).toBe('SVT1');
    await call('DELETE', `/classrooms/${plain.body.data.id}`);
    await call('DELETE', `/classrooms/${lab.body.data.id}`);
  });

  it('keeps tags unique in a school', async () => {
    const rooms: Room[] = (await call('GET', `/schools/${school}/classrooms`)).body.data;
    const salle2 = rooms.find((r) => r.code === 'S2')!;
    expect((await call('PUT', `/classrooms/${salle2.id}`, { code: 'S1' })).status).toBe(409);
  });

  it('suggests every equipment name in use plus the standard ones', async () => {
    const names: string[] = (await call('GET', `/schools/${school}/equipment`)).body.data;
    expect(names).toEqual(expect.arrayContaining(['PCs', 'Projector / smart board', 'Lab benches (SVT)', 'Sports ground / gym', '3D printer']));
    expect(names.filter((n) => n.toLowerCase() === 'pcs')).toHaveLength(1);
  });
});

describe('migration from lab types to equipment', () => {
  it('turns labs, projectors and subject room types into equipment', async () => {
    const dir = join(import.meta.dirname, '..', 'prisma', 'migrations');
    const all = readdirSync(dir).filter((d) => /^\d+_/.test(d)).sort();
    const target = '20261028140000_room_equipment';
    const pg = await PGlite.create();
    for (const m of all.filter((m) => m < target)) await pg.exec(readFileSync(join(dir, m, 'migration.sql'), 'utf8'));

    await pg.exec(`
      INSERT INTO "School"(name) VALUES ('Old');
      INSERT INTO "Classroom"("schoolId", name, capacity, "hasProjector", labs, "updatedAt") VALUES
        (1, 'Lab', 30, false, '{INFORMATIQUE}', now()),
        (1, 'Gym', 60, false, '{SPORT}', now()),
        (1, 'R1', 30, true, '{}', now());
      INSERT INTO "Subject"("schoolId", name, "roomType", "updatedAt") VALUES (1, 'Info', 'INFORMATIQUE', now()), (1, 'Maths', NULL, now());
    `);
    await pg.exec(readFileSync(join(dir, target, 'migration.sql'), 'utf8'));

    const equipment = await pg.query<{ room: string; name: string; quantity: number }>(
      'SELECT c.name AS room, e.name, e.quantity FROM "RoomEquipment" e JOIN "Classroom" c ON c.id = e."classroomId" ORDER BY c.name, e.name',
    );
    expect(equipment.rows.map((r) => `${r.room}:${r.name}×${r.quantity}`)).toEqual([
      'Gym:Sports ground / gym×1',
      'Lab:PCs×15',
      'R1:Projector / smart board×1',
    ]);
    const subjects = await pg.query<{ name: string; requiredEquipment: string | null }>(
      'SELECT name, "requiredEquipment" FROM "Subject" ORDER BY name',
    );
    expect(subjects.rows).toEqual([
      { name: 'Info', requiredEquipment: 'PCs' },
      { name: 'Maths', requiredEquipment: null },
    ]);
    await pg.close();
  });
});

describe('the school year', () => {
  it('stores the dates in order and refuses them out of order', async () => {
    const school = (await server.call('POST', '/schools', { name: 'Year School' }, owner)).body.data.id;
    const ok = await server.call('PUT', `/schools/${school}`, { yearStart: '2026-09-15', semester2Start: '2027-01-04', yearEnd: '2027-06-30' }, owner);
    expect(ok.body.data).toMatchObject({ yearStart: '2026-09-15', semester2Start: '2027-01-04', yearEnd: '2027-06-30' });
    const bad = await server.call('PUT', `/schools/${school}`, { semester2Start: '2026-09-01' }, owner);
    expect(bad.body.error).toBe('Semester 2 must start after the school year starts');
    const cleared = await server.call('PUT', `/schools/${school}`, { yearEnd: '' }, owner);
    expect(cleared.body.data.yearEnd).toBeNull();
  });
});
