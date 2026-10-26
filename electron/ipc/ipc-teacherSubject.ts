import { ipcMain } from "electron";
import { prisma } from "../prisma";
import { assertSameSchool } from "./scope";

export const setupIpcTeacherSubjectsHandlers = () => {
  ipcMain.handle("teacherSubject:assign", async (_event, data) => {
    try {
      const [teacher, subject] = await Promise.all([
        prisma.teacher.findUnique({ where: { id: data.teacherId } }),
        prisma.subject.findUnique({ where: { id: data.subjectId } }),
      ]);
      assertSameSchool({ Teacher: teacher, Subject: subject });

      const teacherSubject = await prisma.teacherSubject.upsert({
        where: {
          teacherId_subjectId: {
            teacherId: data.teacherId,
            subjectId: data.subjectId,
          },
        },

        create: {
          teacherId: data.teacherId,
          subjectId: data.subjectId,
        },
        update: {},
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
    async (_event, teacherId, subjectId) => {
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
    async (_event, teacherId: number) => {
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
          subject: {
            id: ts.subject.id,
            name: ts.subject.name,
            code: ts.subject.code,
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
