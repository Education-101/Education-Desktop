import { ipcMain } from 'electron';
import { prisma } from '../prisma';
import { requireSchoolId } from './scope';

export const setUpDashboard = () => {
  ipcMain.handle('dashboard:stats', async (_event, schoolId: number) => {
    try {
      const id = requireSchoolId(schoolId);
      const [teachers, activeTeachers, classes, levels, subjects] =
        await Promise.all([
          prisma.teacher.count({ where: { schoolId: id } }),
          prisma.teacher.count({ where: { schoolId: id, status: 'Active' } }),
          prisma.class.count({ where: { schoolId: id } }),
          prisma.level.findMany({
            where: { schoolId: id },
            select: { branch: true },
          }),
          prisma.subject.findMany({
            where: { schoolId: id },
            orderBy: { name: 'asc' },
            select: {
              id: true,
              name: true,
              _count: { select: { teachers: true } },
              levelSubjects: {
                select: {
                  hoursPerWeek: true,
                  level: { select: { _count: { select: { classes: true } } } },
                },
              },
            },
          }),
        ]);

      // A subject is taught to every class of every level that includes it
      const subjectOverview = subjects.map((s) => ({
        id: s.id,
        name: s.name,
        teachers: s._count.teachers,
        classes: s.levelSubjects.reduce(
          (sum, ls) => sum + ls.level._count.classes,
          0,
        ),
        hoursPerWeek: s.levelSubjects.reduce(
          (sum, ls) => sum + ls.hoursPerWeek * ls.level._count.classes,
          0,
        ),
      }));

      return {
        success: true,
        data: {
          teachers,
          activeTeachers,
          subjects: subjects.length,
          classes,
          levels: levels.length,
          branches: new Set(levels.map((l) => l.branch).filter(Boolean)).size,
          subjectOverview,
        },
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
