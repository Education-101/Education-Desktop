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

  /** inject() as a given user (token) — or anonymously. */
  const call = async (method: string, url: string, payload?: unknown, token?: string) => {
    const res = await app.inject({
      method: method as 'GET',
      url,
      payload: payload as object | undefined,
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
    if (res.statusCode >= 400) {
      // pglite-socket resets the connection after a database error (real
      // Postgres doesn't); absorb that so the next request gets a fresh one.
      await db.$queryRaw`SELECT 1`.catch(() => {});
    }
    return { status: res.statusCode, body: res.json() };
  };

  /** Creates the first super admin through the setup endpoint; returns its token. */
  const setupSuperAdmin = async (email = 'owner@example.com', password = 'owner-password') => {
    const res = await call('POST', '/auth/setup', { name: 'Owner', email, password });
    if (res.status !== 200) throw new Error(`setup failed: ${JSON.stringify(res.body)}`);
    return res.body.data.token as string;
  };

  return {
    app,
    db,
    call,
    setupSuperAdmin,
    close: async () => {
      await app.close();
      await db.$disconnect();
      await socket.stop();
      await pg.close();
    },
  };
};
