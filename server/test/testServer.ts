// Real Postgres for tests, in-process: PGlite served over the wire protocol,
// with every migration in prisma/migrations applied.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { buildApp } from '../src/app';
import { createDb } from '../src/db';

const migrationsDir = join(import.meta.dirname, '..', 'prisma', 'migrations');

export const startTestServer = async () => {
  const pg = await PGlite.create();
  for (const dir of readdirSync(migrationsDir).filter((d) => /^\d+_/.test(d)).sort()) {
    await pg.exec(readFileSync(join(migrationsDir, dir, 'migration.sql'), 'utf8'));
  }

  const port = 40000 + Math.floor(Math.random() * 20000);
  const socket = new PGLiteSocketServer({ db: pg, port, host: '127.0.0.1' });
  await socket.start();

  const db = createDb(`postgresql://postgres@127.0.0.1:${port}/postgres`, 1);
  const app = buildApp(db, { logger: { level: process.env.TEST_LOG ?? 'silent' } });
  await app.ready();

  return {
    app,
    db,
    close: async () => {
      await app.close();
      await db.$disconnect();
      await socket.stop();
      await pg.close();
    },
  };
};
