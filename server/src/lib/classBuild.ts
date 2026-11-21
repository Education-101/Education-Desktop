import type { Db } from '../db';
import { planClasses } from './classPlan';
import { badRequest, notFound } from './errors';

/** What building would do for one level (throws if totals are missing). */
export const planLevelClasses = async (db: Db, levelId: number) => {
  const level = await db.level.findUnique({
    where: { id: levelId },
    include: { classes: { select: { id: true, name: true } } },
  });
  if (!level) throw notFound('Level');
  // natural order: 3Sc2 before 3Sc10
  const existing = [...level.classes].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  const plan = planClasses({ ...level, existing });
  if ('error' in plan) throw badRequest(plan.error);
  return { level, plan };
};

/** Creates the level's missing classes and splits its students evenly. */
export const buildLevelClasses = async (db: Db, levelId: number) => {
  const { level, plan } = await planLevelClasses(db, levelId);
  await db.$transaction(async (tx) => {
    for (const c of plan.classes) {
      if (c.id !== null) {
        await tx.class.update({ where: { id: c.id }, data: { studentCount: c.studentCount } });
      } else {
        await tx.class.create({
          data: { name: c.name, studentCount: c.studentCount, levelId, schoolId: level.schoolId },
        });
      }
    }
  });
  return plan;
};
