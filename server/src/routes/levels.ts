import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db';
import { access } from '../lib/auth';
import { resolvers } from '../lib/resolvers';
import type { Prisma } from '../../generated/prisma/client';
import { conflict, notFound } from '../lib/errors';
import {
  idParams,
  ListQuery,
  optionalText,
  paginate,
  SchoolParams,
} from '../lib/validation';

const studentCount = z.number().int().min(0).nullish();

const LevelBody = z.object({
  levelNumber: z.number().int().positive(),
  branch: optionalText,
  minStudents: studentCount,
  maxStudents: studentCount,
  totalStudents: studentCount,
  mainExamMinutes: z.number().int().min(15).max(480).optional(),
  secondaryExamMinutes: z.number().int().min(15).max(480).optional(),
});

const curriculumInclude = {
  subject: { select: { id: true, name: true, code: true } },
} as const;

type CurriculumRow = Prisma.LevelSubjectGetPayload<{
  include: typeof curriculumInclude;
}>;

const formatCurriculum = (rows: CurriculumRow[]) =>
  rows.map((ls) => ({
    id: ls.id,
    levelId: ls.levelId,
    subjectId: ls.subjectId,
    hoursPerWeek: ls.hoursPerWeek,
    week: ls.week,
    isMain: ls.isMain,
    examMinutes: ls.examMinutes,
    subject: ls.subject,
  }));

/** /schools/:schoolId/levels */
export const levelCollectionRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    app.get('/levels', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { page, pageSize, search } = ListQuery.parse(request.query);
      const numericSearch = Number(search);

      const where: Prisma.LevelWhereInput = { schoolId };
      if (search) {
        where.OR = [
          ...(isNaN(numericSearch) ? [] : [{ levelNumber: numericSearch }]),
          { branch: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [levels, totalCount, students, subjectsAssigned, classes] = await Promise.all([
        db.level.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: {
            levelSubjects: { include: { subject: true } },
            _count: { select: { classes: true } },
          },
          orderBy: [{ levelNumber: 'asc' }, { branch: 'asc' }],
        }),
        db.level.count({ where }),
        // the statistics cover every matching level, not just this page
        db.level.aggregate({ where, _sum: { totalStudents: true } }),
        db.levelSubject.count({ where: { level: where } }),
        db.class.findMany({
          where: { level: where },
          select: { studentCount: true, level: { select: { maxStudents: true } } },
        }),
      ]);

      // how full the classes are: students / (classes × max per class)
      const sized = classes.filter((c) => c.level.maxStudents);
      const places = sized.reduce((n, c) => n + (c.level.maxStudents ?? 0), 0);
      const seated = sized.reduce((n, c) => n + c.studentCount, 0);

      return {
        success: true,
        data: levels,
        pagination: paginate(page, pageSize, totalCount),
        summary: {
          totalStudents: students._sum.totalStudents ?? 0,
          subjectsAssigned,
          classFillPercent: places ? Math.round((seated / places) * 100) : 0,
        },
      };
    });

    app.post('/levels', access({ school: r.school() }), async (request, reply) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const data = LevelBody.parse(request.body);
      const level = await db.level.create({ data: { ...data, schoolId } });
      return reply.status(201).send({ success: true, data: level });
    });

    /** Curriculum by level number + branch instead of id */
    app.get('/levels/by-number', access({ school: r.school() }), async (request) => {
      const { schoolId } = SchoolParams.parse(request.params);
      const { levelNumber, branch } = z
        .object({ levelNumber: z.coerce.number().int().positive(), branch: optionalText })
        .parse(request.query);

      // findFirst: a compound unique lookup can't match a null branch
      const level = await db.level.findFirst({
        where: { schoolId, levelNumber, branch },
      });
      if (!level) {
        throw notFound(`Level ${levelNumber}${branch ? ` - ${branch}` : ''}`);
      }

      const levelSubjects = await db.levelSubject.findMany({
        where: { levelId: level.id },
        include: curriculumInclude,
        orderBy: { subject: { name: 'asc' } },
      });

      return {
        success: true,
        data: levelSubjects,
        count: levelSubjects.length,
        levelInfo: { id: level.id, levelNumber: level.levelNumber, branch: level.branch },
      };
    });
  };

/** /levels/:id, a level's curriculum, and a class's subjects */
export const levelItemRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const r = resolvers(db);
    const Params = idParams('id');
    const LevelIdParams = idParams('levelId');

    app.put('/levels/:id', access({ school: r.level() }), async (request) => {
      const { id } = Params.parse(request.params);
      const data = LevelBody.partial().parse(request.body);
      const level = await db.level.update({ where: { id }, data });
      return { success: true, data: level };
    });

    app.delete('/levels/:id', access({ school: r.level() }), async (request) => {
      const { id } = Params.parse(request.params);
      await db.level.delete({ where: { id } });
      return { success: true };
    });

    // ── Curriculum: subjects + weekly hours for every class of the level ─────
    app.get('/levels/:levelId/subjects', access({ school: r.level('levelId') }), async (request) => {
      const { levelId } = LevelIdParams.parse(request.params);
      const level = await db.level.findUnique({ where: { id: levelId } });
      if (!level) throw notFound(`Level with ID ${levelId}`);

      const [levelSubjects, classesCount] = await Promise.all([
        db.levelSubject.findMany({
          where: { levelId },
          include: curriculumInclude,
          orderBy: { subject: { name: 'asc' } },
        }),
        db.class.count({ where: { levelId } }),
      ]);

      const data = formatCurriculum(levelSubjects);
      return {
        success: true,
        data,
        count: data.length,
        levelInfo: {
          id: level.id,
          levelNumber: level.levelNumber,
          branch: level.branch,
          classesCount, // How many classes will inherit these subjects
        },
      };
    });

    /**
     * Replace the level's subject list. Either
     *   { items: [{ subjectId, hoursPerWeek, week }] } – each subject's own hours
     *     and week (EVERY, or A / B for subjects that alternate in one period), or
     *   { subjects: [ids], hoursPerWeek } – new subjects get these hours, others keep theirs.
     */
    app.put('/levels/:levelId/subjects', access({ school: r.level('levelId') }), async (request) => {
      const { levelId } = LevelIdParams.parse(request.params);
      const body = z
        .object({
          subjects: z.array(z.number().int().positive()).optional(),
          hoursPerWeek: z.number().int().positive().max(40).default(2),
          items: z
            .array(
              z.object({
                subjectId: z.number().int().positive(),
                hoursPerWeek: z.number().int().min(1, 'Hours: at least 1').max(40),
                week: z.enum(['EVERY', 'A', 'B']).default('EVERY'),
                /** a main (basic) subject of the level */
                isMain: z.boolean().default(false),
                /** this subject's exam length; null = the level's main / secondary length */
                examMinutes: z.number().int().min(15).max(480).nullish(),
              }),
            )
            .optional(),
          /** the level's exam lengths for main and other subjects */
          mainExamMinutes: z.number().int().min(15).max(480).optional(),
          secondaryExamMinutes: z.number().int().min(15).max(480).optional(),
        })
        .refine((b) => b.subjects || b.items, 'Send subjects or items')
        .parse(request.body);
      const items = body.items ?? (body.subjects ?? []).map((subjectId) => ({ subjectId, hoursPerWeek: body.hoursPerWeek, week: 'EVERY' as const, isMain: false, examMinutes: null }));
      const subjects = [...new Set(items.map((i) => i.subjectId))];

      const level = await db.level.findUnique({ where: { id: levelId } });
      if (!level) throw notFound(`Level with ID ${levelId}`);

      const foreignSubjects = await db.subject.count({
        where: { id: { in: subjects }, schoolId: { not: level.schoolId } },
      });
      if (foreignSubjects > 0) {
        throw conflict('Some subjects belong to a different school than this level');
      }

      const result = await db.$transaction(async (tx) => {
        if (body.mainExamMinutes !== undefined || body.secondaryExamMinutes !== undefined) {
          await tx.level.update({
            where: { id: levelId },
            data: { mainExamMinutes: body.mainExamMinutes, secondaryExamMinutes: body.secondaryExamMinutes },
          });
        }
        const existing = await tx.levelSubject.findMany({
          where: { levelId },
          select: { subjectId: true },
        });
        const existingIds = new Set(existing.map((e) => e.subjectId));
        const incomingIds = new Set(subjects);

        const toAssign = subjects.filter((id) => !existingIds.has(id));
        const toUnassign = [...existingIds].filter((id) => !incomingIds.has(id));

        if (toUnassign.length > 0) {
          await tx.levelSubject.deleteMany({
            where: { levelId, subjectId: { in: toUnassign } },
          });
        }
        if (toAssign.length > 0) {
          const itemOf = new Map(items.map((i) => [i.subjectId, i]));
          await tx.levelSubject.createMany({
            data: toAssign.map((subjectId) => ({ levelId, ...itemOf.get(subjectId)!, subjectId })),
            skipDuplicates: true,
          });
        }
        // with items, subjects already there take their new hours and week too
        if (body.items) {
          for (const item of body.items.filter((i) => existingIds.has(i.subjectId))) {
            await tx.levelSubject.update({
              where: { levelId_subjectId: { levelId, subjectId: item.subjectId } },
              data: { hoursPerWeek: item.hoursPerWeek, week: item.week, isMain: item.isMain, examMinutes: item.examMinutes ?? null },
            });
          }
        }
        return tx.levelSubject.findMany({
          where: { levelId },
          include: { subject: true, level: true },
        });
      });

      return { success: true, data: result };
    });

    app.delete('/levels/:levelId/subjects/:subjectId', access({ school: r.level('levelId') }), async (request) => {
      const { levelId, subjectId } = idParams('levelId', 'subjectId').parse(
        request.params,
      );
      await db.levelSubject.delete({
        where: { levelId_subjectId: { levelId, subjectId } },
      });
      return { success: true };
    });

    // ── A class's subjects = its level's curriculum ──────────────────────────
    app.get('/classes/:classId/subjects', access({ school: r.class('classId') }), async (request) => {
      const { classId } = idParams('classId').parse(request.params);
      const class_ = await db.class.findUnique({
        where: { id: classId },
        include: { level: true },
      });
      if (!class_) throw notFound(`Class with ID ${classId}`);

      const [levelSubjects, allClassesInLevel] = await Promise.all([
        db.levelSubject.findMany({
          where: { levelId: class_.levelId },
          include: curriculumInclude,
          orderBy: { subject: { name: 'asc' } },
        }),
        db.class.findMany({
          where: { levelId: class_.levelId },
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        }),
      ]);

      const data = formatCurriculum(levelSubjects);
      const { level } = class_;
      return {
        success: true,
        data,
        count: data.length,
        classInfo: {
          id: class_.id,
          name: class_.name,
          levelId: class_.levelId,
          levelNumber: level.levelNumber,
          branch: level.branch,
        },
        sharedClassesInfo: {
          totalClassesWithSameLevel: allClassesInLevel.length,
          classes: allClassesInLevel,
          message: `These subjects are shared by all ${allClassesInLevel.length} class(es) in Level ${level.levelNumber}${level.branch ? ` - ${level.branch}` : ''}`,
        },
      };
    });
  };
