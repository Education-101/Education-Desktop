import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

export type Db = PrismaClient;

/** `max` limits the connection pool (tests use 1). */
export const createDb = (connectionString: string, max?: number): Db =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString, max }) });
