import 'dotenv/config';
import { buildApp } from './app';
import { createDb } from './db';

const { DATABASE_URL, HOST = '127.0.0.1', PORT = '4000', DB_POOL_MAX } = process.env;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set — copy .env.example to .env');
  process.exit(1);
}

const db = createDb(DATABASE_URL, DB_POOL_MAX ? Number(DB_POOL_MAX) : undefined);
const app = buildApp(db, { logger: true });

const shutdown = async () => {
  await app.close();
  await db.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

app.listen({ host: HOST, port: Number(PORT) }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
