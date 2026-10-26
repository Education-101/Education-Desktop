import { ipcMain } from 'electron';
import { prisma } from '../prisma';
import { serialize } from './serialize';
import { ListParams, requireSchoolId } from './scope';
import type { Prisma } from '../../generated/prisma/client';

export const setUpTeacher = () => {
  // Get Teachers
  ipcMain.handle(
    'teacher:getAll',
    async (
      _event,
      { schoolId, page = 1, pageSize = 10, search = '' }: ListParams = {},
    ) => {
      try {
        const skip = (page - 1) * pageSize;
        // Build a dynamic where clause for search
        const where: Prisma.TeacherWhereInput = {
          schoolId: requireSchoolId(schoolId),
        };
        if (search) {
          where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
            {
              subjects: {
                some: {
                  subject: {
                    name: { contains: search, mode: 'insensitive' },
                  },
                },
              },
            },
          ];
        }
        // ✅ Correct: Use Promise.all with individual prisma calls
        // This avoids the Transaction Timeout error
        const [teachers, totalCount] = await Promise.all([
          prisma.teacher.findMany({
            where,
            skip: skip,
            take: pageSize,
            include: {
              subjects: {
                include: {
                  subject: true,
                },
              },
              availability: true,
            },
            orderBy: { name: 'asc' },
          }),
          prisma.teacher.count({ where }),
        ]);

        return {
          success: true,
          data: teachers.map(serialize),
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
  // CREATE Teacher
  ipcMain.handle(
    'teacher:create',
    async (
      _event,
      data: {
        schoolId: number;
        name: string;
        email: string;
        phone: string;
        status: string;
        maxHoursPerWeek: number;
      },
    ) => {
      try {
        const newTeacher = await prisma.teacher.create({
          data: {
            schoolId: requireSchoolId(data.schoolId),
            name: data.name,
            email: data.email,
            phone: data.phone,
            status: data.status || 'Active', // Default to Active if not provided
            maxHoursPerWeek: data.maxHoursPerWeek,
          },
        });
        return {
          success: true,
          data: {
            ...newTeacher,
            createdAt: newTeacher.createdAt.toISOString(),
            updatedAt: newTeacher.updatedAt.toISOString(),
          },
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // UPDATE Teacher
  ipcMain.handle(
    'teacher:update',
    async (
      _event,
      data: {
        id: number;
        name: string;
        email: string;
        phone: string;
        status: string;
        maxHoursPerWeek: number;
      },
    ) => {
      try {
        const updatedTeacher = await prisma.teacher.update({
          where: { id: data.id },
          data: {
            name: data.name,
            email: data.email,
            phone: data.phone,
            status: data.status,
            maxHoursPerWeek: data.maxHoursPerWeek,
          },
        });
        return {
          success: true,
          data: {
            ...updatedTeacher,
            createdAt: updatedTeacher.createdAt.toISOString(),
            updatedAt: updatedTeacher.updatedAt.toISOString(),
          },
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // DELETE Teacher
  ipcMain.handle('teacher:delete', async (_event, id: number) => {
    try {
      // If you have an explicit join table (TeacherSubject),
      // Prisma usually deletes relations automatically if set to cascade,
      // otherwise, you might need to delete them first:
      // await prisma.teacherSubject.deleteMany({ where: { teacherId: id } });

      await prisma.teacher.delete({
        where: { id: id },
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
