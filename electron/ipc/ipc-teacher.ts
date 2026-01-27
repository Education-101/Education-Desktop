import { ipcMain } from 'electron';
import { prisma } from '../prisma';

export const setUpTeacher = () => {
  // Get Teachers
  ipcMain.handle(
    'teacher:getAll',
    async (event, { page = 1, pageSize = 10 } = {}) => {
      try {
        const skip = (page - 1) * pageSize;

        // Fetch data and total count in parallel
        const [teachers, totalCount] = await prisma.$transaction([
          prisma.teacher.findMany({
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
          prisma.teacher.count(),
        ]);

        return {
          success: true,
          data: teachers,
          pagination: {
            totalItems: totalCount,
            totalPages: Math.ceil(totalCount / pageSize),
            currentPage: page,
            pageSize: pageSize,
          },
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // CREATE Teacher
  ipcMain.handle(
    'teacher:create',
    async (
      event,
      data: { name: string; email: string; phone: string; status: string },
    ) => {
      try {
        const newTeacher = await prisma.teacher.create({
          data: {
            name: data.name,
            email: data.email,
            phone: data.phone,
            status: data.status || 'Active', // Default to Active if not provided
          },
        });
        return { success: true, data: newTeacher };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // UPDATE Teacher
  ipcMain.handle(
    'teacher:update',
    async (
      event,
      data: {
        id: number;
        name: string;
        email: string;
        phone: string;
        status: string;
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
          },
        });
        return { success: true, data: updatedTeacher };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
   // DELETE Teacher
  ipcMain.handle('teacher:delete', async (event, id: number) => {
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

