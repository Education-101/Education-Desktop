import { ipcMain } from 'electron';
import { prisma } from '../prisma';
import { serialize } from './serialize';
import { requireSchoolId } from './scope';

export const setUpLevel = () => {
  ipcMain.removeHandler('level:getAll');
  ipcMain.removeHandler('level:create');
  ipcMain.removeHandler('level:update');
  ipcMain.removeHandler('level:delete');
  // Get Level
  ipcMain.handle(
    'level:getAll',
    async (event, { schoolId, page = 1, pageSize = 10, search = '' } = {} as any) => {
      try {
        const skip = (page - 1) * pageSize;
        // Build a dynamic where clause for search
        const numericSearch = Number(search);

        const where: any = { schoolId: requireSchoolId(schoolId) };
        if (search) {
          Object.assign(where, {
              OR: [
                // numeric exact match if valid
                !isNaN(numericSearch) && { levelNumber: numericSearch },

                // branch partial (case-insensitive)
                {
                  branch: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
              ].filter(Boolean), // remove false entries
          });
        }
        // ✅ Correct: Use Promise.all with individual prisma calls
        // This avoids the Transaction Timeout error
        const [levels, totalCount] = await Promise.all([
          prisma.level.findMany({
            where,
            skip: skip,
            take: pageSize,
            include: {
              levelSubjects: {
                include: {
                  subject: true,
                },
              },
            },
            orderBy: { totalStudents: 'asc' },
          }),
          prisma.level.count({ where }),
        ]);

        return {
          success: true,
          data: levels.map(serialize),
          pagination: {
            totalItems: totalCount,
            totalPages: Math.ceil(totalCount / pageSize),
            currentPage: page,
            pageSize: pageSize,
          },
        };
      } catch (error) {
        console.error('Prisma Fetch Error:', error);
        return {
          success: false,
          error:
            error instanceof Error ? error.message : 'Unknown database error',
        };
      }
    },
  );
  // CREATE Subject
  ipcMain.handle(
    'level:create',
    async (
      event,
      data: {
        schoolId: number;
        levelNumber: number;
        branch: string;
        minStudents: number;
        maxStudents: number;
        totalStudents: number;
      },
    ) => {
      try {
        const newLevel = await prisma.level.create({
          data: {
            schoolId: requireSchoolId(data.schoolId),
            levelNumber: data.levelNumber,
            branch: data.branch,
            minStudents: data.minStudents,
            maxStudents: data.maxStudents,
            totalStudents: data.totalStudents,
          },
        });
        return {
          success: true,
          data: {
            ...newLevel,
            createdAt: newLevel.createdAt.toISOString(),
            updatedAt: newLevel.updatedAt.toISOString(),
          },
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // UPDATE Subject
  ipcMain.handle(
    'level:update',
    async (
      event,
      data: {
        id: number;
        levelNumber: number;
        branch: string;
        minStudents: number;
        maxStudents: number;
        totalStudents: number;
      },
    ) => {
      try {
        const updatedLevel = await prisma.level.update({
          where: { id: data.id },
          data: {
            levelNumber: data.levelNumber,
            branch: data.branch,
            minStudents: data.minStudents,
            maxStudents: data.maxStudents,
            totalStudents: data.totalStudents,
          },
        });
        return {
          success: true,
          data: {
            ...updatedLevel,
            createdAt: updatedLevel.createdAt.toISOString(),
            updatedAt: updatedLevel.updatedAt.toISOString(),
          },
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // DELETE Subject
  ipcMain.handle('level:delete', async (event, id: number) => {
    try {
      // If you have an explicit join table (TeacherSubject),
      // Prisma usually deletes relations automatically if set to cascade,
      // otherwise, you might need to delete them first:
      // await prisma.teacherSubject.deleteMany({ where: { teacherId: id } });

      await prisma.level.delete({
        where: { id: id },
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
