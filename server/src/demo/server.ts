/*
 * Local demo: a throwaway Postgres (PGlite) on disk, filled with dummy data,
 * and the API on it. Never touches DATABASE_URL.
 *
 *   npm run demo          start (seeds on first run, keeps changes afterwards)
 *   npm run demo:reset    wipe the demo database and seed it again
 */
// mail settings (SMTP_*) from server/.env; the demo never uses DATABASE_URL
import 'dotenv/config';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { buildApp } from '../app';
import { createDb } from '../db';
import { addMissingDemoSchools, DEMO_PASSWORD, DEMO_USERS, seedDemo } from './seedDemo';
import { DEMO_APP_USERS } from './classLife';

const root = join(import.meta.dirname, '..', '..');
const dataDir = process.env.DEMO_DB_DIR ?? join(root, '.demo-db');
const migrationsDir = join(root, 'prisma', 'migrations');
const PORT = Number(process.env.PORT ?? 4000);
const DB_PORT = Number(process.env.DEMO_DB_PORT ?? 54329);

if (process.argv.includes('--reset')) rmSync(dataDir, { recursive: true, force: true });
const fresh = !existsSync(dataDir);

const pg = await PGlite.create(dataDir);

// Apply migrations the demo database hasn't had yet, and remember them.
// Demo databases created before this tracking existed had every migration up
// to LAST_UNTRACKED, so those are recorded as applied.
const LAST_UNTRACKED = '20261027090000_timetable_optional_room';
await pg.exec('CREATE TABLE IF NOT EXISTS "_demo_migrations" ("name" TEXT PRIMARY KEY)');
const tracked = new Set(
  (await pg.query<{ name: string }>('SELECT "name" FROM "_demo_migrations"')).rows.map((r) => r.name),
);
const migrations = readdirSync(migrationsDir).filter((d) => /^\d+_/.test(d)).sort();
const pending: string[] = [];
for (const dir of migrations) {
  if (tracked.has(dir)) continue;
  if (!fresh && tracked.size === 0 && dir <= LAST_UNTRACKED) {
    await pg.query('INSERT INTO "_demo_migrations" ("name") VALUES ($1)', [dir]);
    continue;
  }
  await pg.exec(readFileSync(join(migrationsDir, dir, 'migration.sql'), 'utf8'));
  await pg.query('INSERT INTO "_demo_migrations" ("name") VALUES ($1)', [dir]);
  pending.push(dir);
}
if (!fresh && pending.length) console.log(`Updated the demo database: ${pending.join(', ')}`);
const socket = new PGLiteSocketServer({ db: pg, port: DB_PORT, host: '127.0.0.1' });
await socket.start();

// PGlite serves one connection at a time
const db = createDb(`postgresql://postgres@127.0.0.1:${DB_PORT}/postgres`, 1);
if (fresh) {
  console.log('Creating demo data…');
  await seedDemo(db);
} else {
  const added = await addMissingDemoSchools(db);
  if (added.length) console.log(`Added to the demo: ${added.join(', ')}`);
}

// HOST=0.0.0.0 lets phones on the same Wi-Fi reach the demo (mobile apps)
const HOST = process.env.HOST ?? '127.0.0.1';
const app = buildApp(db, { logger: { level: 'warn' }, corsAnyOrigin: true });
await app.listen({ host: HOST, port: PORT });

console.log(`
  Demo server running on http://${HOST}:${PORT}
  Demo database: ${dataDir}${fresh ? ' (new)' : ' (kept from last time — npm run demo:reset to start over)'}

  Sign in to the desktop app with (password: ${DEMO_PASSWORD}):
${DEMO_USERS.map((u) => `    ${u.email.padEnd(20)} ${u.role}`).join('\n')}

  Mobile apps (same password):
${DEMO_APP_USERS.map((u) => `    ${u.email.padEnd(20)} ${u.role}`).join('\n')}

  Ctrl+C to stop.
`);

const stop = async () => {
  await app.close();
  await db.$disconnect();
  await socket.stop();
  await pg.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
