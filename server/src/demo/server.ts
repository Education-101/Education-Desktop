/*
 * Local demo: a throwaway Postgres (PGlite) on disk, filled with dummy data,
 * and the API on it. Never touches DATABASE_URL.
 *
 *   npm run demo          start (seeds on first run, keeps changes afterwards)
 *   npm run demo:reset    wipe the demo database and seed it again
 */
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { buildApp } from '../app';
import { createDb } from '../db';
import { addMissingDemoSchools, DEMO_PASSWORD, DEMO_USERS, seedDemo } from './seedDemo';

const root = join(import.meta.dirname, '..', '..');
const dataDir = process.env.DEMO_DB_DIR ?? join(root, '.demo-db');
const migrationsDir = join(root, 'prisma', 'migrations');
const PORT = Number(process.env.PORT ?? 4000);
const DB_PORT = Number(process.env.DEMO_DB_PORT ?? 54329);

if (process.argv.includes('--reset')) rmSync(dataDir, { recursive: true, force: true });
const fresh = !existsSync(dataDir);

const pg = await PGlite.create(dataDir);
if (fresh) {
  for (const dir of readdirSync(migrationsDir).filter((d) => /^\d+_/.test(d)).sort()) {
    await pg.exec(readFileSync(join(migrationsDir, dir, 'migration.sql'), 'utf8'));
  }
}
const socket = new PGLiteSocketServer({ db: pg, port: DB_PORT, host: '127.0.0.1' });
await socket.start();

// PGlite serves one connection at a time
const db = createDb(`postgresql://postgres@127.0.0.1:${DB_PORT}/postgres`, 1);
if (fresh) {
  console.log('Creating demo data…');
  await seedDemo(db);
} else {
  const added = await addMissingDemoSchools(db);
  if (added.length) console.log(`Added new demo school(s): ${added.join(', ')}`);
}

const app = buildApp(db, { logger: { level: 'warn' } });
await app.listen({ host: '127.0.0.1', port: PORT });

console.log(`
  Demo server running on http://127.0.0.1:${PORT}
  Demo database: ${dataDir}${fresh ? ' (new)' : ' (kept from last time — npm run demo:reset to start over)'}

  Sign in to the desktop app with (password: ${DEMO_PASSWORD}):
${DEMO_USERS.map((u) => `    ${u.email.padEnd(20)} ${u.role}`).join('\n')}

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
