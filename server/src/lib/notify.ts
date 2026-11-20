import type { Db } from '../db';
import type { Prisma } from '../../generated/prisma/client';
import { translate, type Lang } from './i18n';

export type NotificationKind = 'ABSENCE' | 'LATE' | 'EXCLUSION' | 'REPORT';
type Notice = { kind: NotificationKind; title: string; body: string; data?: Prisma.InputJsonValue };

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
/** Push is off in tests, and wherever PUSH=off is set. */
const pushEnabled = () => process.env.PUSH !== 'off' && process.env.NODE_ENV !== 'test' && !process.env.VITEST;

/**
 * Sends a push notification to every phone signed in to these accounts, each
 * in its app's language. Failures are ignored: the notification is also in
 * the app's list.
 */
const push = async (db: Db | Prisma.TransactionClient, userIds: number[], n: Notice) => {
  if (!pushEnabled()) return;
  const tokens = await db.pushToken.findMany({ where: { userId: { in: userIds } } });
  if (!tokens.length) return;
  const messages = tokens.map((t) => ({
    to: t.token,
    title: translate(t.lang as Lang, n.title),
    body: translate(t.lang as Lang, n.body),
    data: n.data ?? {},
    sound: 'default',
  }));
  try {
    await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    /* offline or Expo unreachable: the list in the app still has it */
  }
};

/**
 * Adds a notification to each user's list in the mobile apps and pushes it to
 * their phones. Texts are kept in English and translated when read.
 */
export const notify = async (db: Db | Prisma.TransactionClient, userIds: (number | null | undefined)[], n: Notice) => {
  const ids = [...new Set(userIds.filter((id): id is number => typeof id === 'number'))];
  if (!ids.length) return;
  await db.notification.createMany({ data: ids.map((userId) => ({ userId, ...n })) });
  void push(db, ids, n);
};

/** The accounts of a student's parents. */
export const parentAccounts = async (db: Db | Prisma.TransactionClient, studentId: number) =>
  (
    await db.studentGuardian.findMany({ where: { studentId, userId: { not: null } }, select: { userId: true } })
  ).map((g) => g.userId);

type Lesson = { subject: string | null; date: string; startTime: string; endTime: string };
const lessonLine = (l: Lesson) => [l.subject, l.date, `${l.startTime}–${l.endTime}`].filter(Boolean).join(' · ');

/** What a student's parents (and the student) are told about an absence or a late arrival. */
export const attendanceNotice = (studentId: number, name: string, status: 'ABSENT' | 'LATE', lesson: Lesson): Notice => ({
  kind: status === 'ABSENT' ? 'ABSENCE' : 'LATE',
  title: status === 'ABSENT' ? `Absent: ${name}` : `Late: ${name}`,
  body: lessonLine(lesson),
  data: { studentId, ...lesson },
});

/** …and about being sent out of class: the teacher's reason. */
export const exclusionNotice = (studentId: number, name: string, reason: string, lesson: Lesson): Notice => ({
  kind: 'EXCLUSION',
  title: `Sent out of class: ${name}`,
  body: `${reason}\n${lessonLine(lesson)}`,
  data: { studentId, reason, ...lesson },
});
