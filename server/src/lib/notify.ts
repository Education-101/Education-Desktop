import type { Db } from '../db';
import type { Prisma } from '../../generated/prisma/client';

export type NotificationKind = 'ABSENCE' | 'LATE' | 'EXCLUSION' | 'REPORT';

/**
 * Adds a notification to each user's list in the mobile apps. Texts are kept
 * in English and translated when the app reads them (see lib/i18n.ts).
 */
export const notify = async (
  db: Db | Prisma.TransactionClient,
  userIds: (number | null | undefined)[],
  n: { kind: NotificationKind; title: string; body: string; data?: Prisma.InputJsonValue },
) => {
  const ids = [...new Set(userIds.filter((id): id is number => typeof id === 'number'))];
  if (!ids.length) return;
  await db.notification.createMany({ data: ids.map((userId) => ({ userId, ...n })) });
};

/** The accounts of a student's parents. */
export const parentAccounts = async (db: Db | Prisma.TransactionClient, studentId: number) =>
  (
    await db.studentGuardian.findMany({ where: { studentId, userId: { not: null } }, select: { userId: true } })
  ).map((g) => g.userId);
