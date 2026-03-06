import { ipcMain } from 'electron';
import { prisma } from '../prisma';
import { serialize } from './serialize';

export const setUpSchool = () => {
  // ─── GET ALL ───────────────────────────────────────────────────────────────
  ipcMain.handle('school:get', async () => {
    try {
      const schools = await prisma.school.findMany();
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
  ipcMain.handle(
    'school:create',
    async (
      _event,
      data: {
        totalNormalClassesNumber: number;
        totalSportClassesNumber: number;
        totalScienceClassesNumber: number;
        totalPhysicClassesNumber: number;
        totalInformatiqueClassesNumber: number;
        totalTechniqueClassesNumber: number;
      },
    ) => {
      try {
        const school = await prisma.school.create({ data });
        return {
          success: true,
          data: serialize(school), // single School object, matches createSchool.fulfilled
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );

  // ─── UPDATE ────────────────────────────────────────────────────────────────
  ipcMain.handle(
    'school:update',
    async (
      _event,
      id: number,
      data: {
        totalNormalClassesNumber: number;
        totalSportClassesNumber: number;
        totalScienceClassesNumber: number;
        totalPhysicClassesNumber: number;
        totalInformatiqueClassesNumber: number;
        totalTechniqueClassesNumber: number;
      },
    ) => {
      try {
        const school = await prisma.school.update({
          where: { id },
          data,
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
  ipcMain.handle('school:delete', async (_event, id: number) => {
    try {
      await prisma.school.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
