import { ipcMain } from 'electron';
import { prisma } from '../prisma';
import { serialize } from './serialize';

type SchoolData = {
  name: string;
  code?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive?: boolean;
  totalNormalClassesNumber?: number;
  totalSportClassesNumber?: number;
  totalScienceClassesNumber?: number;
  totalPhysicClassesNumber?: number;
  totalInformatiqueClassesNumber?: number;
  totalTechniqueClassesNumber?: number;
};

const toPrismaData = (data: SchoolData) => ({
  ...data,
  name: data.name?.trim(),
  // empty string would collide on the unique index; store null instead
  code: data.code?.trim() || null,
});

export const setUpSchool = () => {
  // ─── GET ALL ───────────────────────────────────────────────────────────────
  ipcMain.handle('school:get', async () => {
    try {
      const schools = await prisma.school.findMany({
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { teachers: true, classes: true, levels: true } },
        },
      });
      return {
        success: true,
        data: serialize(schools), // always returns School[]
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Unknown database error',
      };
    }
  });

  // ─── CREATE ────────────────────────────────────────────────────────────────
  ipcMain.handle('school:create', async (_event, data: SchoolData) => {
    try {
      if (!data?.name?.trim()) {
        return { success: false, error: 'School name is required' };
      }
      const school = await prisma.school.create({ data: toPrismaData(data) });
      return {
        success: true,
        data: serialize(school), // single School object, matches createSchool.fulfilled
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // ─── UPDATE ────────────────────────────────────────────────────────────────
  ipcMain.handle(
    'school:update',
    async (_event, id: number, data: SchoolData) => {
      try {
        if (data?.name !== undefined && !data.name.trim()) {
          return { success: false, error: 'School name is required' };
        }
        const school = await prisma.school.update({
          where: { id },
          data: toPrismaData(data),
        });
        return {
          success: true,
          data: serialize(school), // single School object, matches updateSchool.fulfilled
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );

  // ─── DELETE ────────────────────────────────────────────────────────────────
  // Foreign keys are RESTRICT, so this fails while the school still has data.
  ipcMain.handle('school:delete', async (_event, id: number) => {
    try {
      await prisma.school.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      const message = (error as Error).message;
      if (/foreign key/i.test(message)) {
        return {
          success: false,
          error:
            'This school still has teachers, subjects, levels or classes. Remove them first.',
        };
      }
      return { success: false, error: message };
    }
  });
};
