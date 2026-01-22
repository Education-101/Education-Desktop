import { ipcMain } from "electron";
import { prisma } from "../prisma";

export const setupIpcTeacherSubjectsHandlers = () => {
  ipcMain.handle("teacherSubject:assign", async (event, data) => {
    try {
      const teacherSubject = await prisma.teacherSubject.upsert({
        where: {
          teacherId_subjectId: {
            teacherId: data.teacherId,
            subjectId: data.subjectId,
          },
        },
        update: {
          maxHoursPerWeek: data.maxHoursPerWeek || 20,
        },
        create: {
          teacherId: data.teacherId,
          subjectId: data.subjectId,
          maxHoursPerWeek: data.maxHoursPerWeek || 20,
        },
        include: {
          subject: true,
          teacher: true,
        },
      });
      return { success: true, data: teacherSubject };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  ipcMain.handle(
    "teacherSubject:unassign",
    async (event, teacherId, subjectId) => {
      try {
        await prisma.teacherSubject.delete({
          where: {
            teacherId_subjectId: {
              teacherId,
              subjectId,
            },
          },
        });
        return { success: true };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );

  ipcMain.handle(
    "teacherSubject:getByTeacher",
    async (event, teacherId: number) => {
      try {
        // Validate teacherId
        if (!teacherId || typeof teacherId !== "number") {
          return {
            success: false,
            error: "Invalid teacher ID provided",
          };
        }

        // Check if teacher exists
        const teacher = await prisma.teacher.findUnique({
          where: { id: teacherId },
        });

        if (!teacher) {
          return {
            success: false,
            error: `Teacher with ID ${teacherId} not found`,
          };
        }

        // Get all subjects assigned to this teacher
        const teacherSubjects = await prisma.teacherSubject.findMany({
          where: {
            teacherId: teacherId,
          },
          include: {
            subject: {
              select: {
                id: true,
                name: true,
                code: true,
                hoursPerWeek: true,
              },
            },
          },
          orderBy: {
            subject: {
              name: "asc", // Sort alphabetically by subject name
            },
          },
        });

        // Format the response
        const formattedSubjects = teacherSubjects.map((ts) => ({
          id: ts.id,
          teacherId: ts.teacherId,
          subjectId: ts.subjectId,
          maxHoursPerWeek: ts.maxHoursPerWeek,
          subject: {
            id: ts.subject.id,
            name: ts.subject.name,
            code: ts.subject.code,
            hoursPerWeek: ts.subject.hoursPerWeek,
          },
        }));

        return {
          success: true,
          data: formattedSubjects,
          count: formattedSubjects.length,
        };
      } catch (error) {
        console.error("Error getting teacher subjects:", error);
        return {
          success: false,
          error: (error as Error).message,
        };
      }
    },
  );
};
