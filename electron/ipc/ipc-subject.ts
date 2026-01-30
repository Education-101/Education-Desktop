import { ipcMain } from "electron";
import { prisma } from "../prisma";

export const setupIpcSubjectHandlers = () => {
  // Create a new subject
  ipcMain.handle("subject:create", async (event, data) => {
    try {
      // Validate required fields
      if (!data.name || typeof data.name !== "string") {
        return { success: false, error: "Subject name is required" };
      }

      const subject = await prisma.subject.create({
        data: {
          name: data.name.trim(),
          code: data.code ? data.code.trim() : null,
        },
        include: {
          teachers: {
            include: {
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });

      return { success: true, data: subject };
    } catch (error) {
      const errorMessage = (error as Error).message;
      // Handle unique constraint violation
      if (errorMessage.includes("Unique constraint failed")) {
        return { success: false, error: "Subject name or code already exists" };
      }
      return { success: false, error: errorMessage };
    }
  });

  // Get a single subject by ID
  ipcMain.handle("subject:getById", async (event, subjectId: number) => {
    try {
      if (!subjectId || typeof subjectId !== "number") {
        return { success: false, error: "Invalid subject ID" };
      }

      const subject = await prisma.subject.findUnique({
        where: { id: subjectId },
        include: {
          teachers: {
            include: {
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          timetables: {
            select: {
              id: true,
              dayOfWeek: true,
              class: { select: { id: true, name: true } },
              teacher: { select: { id: true, name: true } },
              classroom: { select: { id: true, name: true } },
              timeSlot: {
                select: { id: true, startTime: true, endTime: true },
              },
            },
          },
          levelSubjects: {
            include: {
              level: { select: { id: true, levelNumber: true, branch: true } },
            },
          },
        },
      });

      if (!subject) {
        return {
          success: false,
          error: `Subject with ID ${subjectId} not found`,
        };
      }

      return { success: true, data: subject };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // Get all subjects
  ipcMain.handle("subject:getAll", async (event, options = {}) => {
    try {
      const {
        skip = 0,
        take = 50,
        sortBy = "name",
        sortOrder = "asc",
        search = "",
      } = options as {
        skip?: number;
        take?: number;
        sortBy?: "name" | "code" | "createdAt";
        sortOrder?: "asc" | "desc";
        search?: string;
      };

      // Build where clause for search
      const where: any = search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
            ],
          }
        : {};

      const [subjects, total] = await Promise.all([
        prisma.subject.findMany({
          where,
          skip,
          take,
          orderBy: { [sortBy]: sortOrder },
          include: {
            _count: {
              select: {
                teachers: true,
                timetables: true,
                levelSubjects: true,
              },
            },
          },
        }),
        prisma.subject.count({ where }),
      ]);

      return {
        success: true,
        data: subjects,
        total,
        skip,
        take,
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // Update a subject
  ipcMain.handle("subject:update", async (event, subjectId: number, data) => {
    try {
      if (!subjectId || typeof subjectId !== "number") {
        return { success: false, error: "Invalid subject ID" };
      }

      // Check if subject exists
      const existingSubject = await prisma.subject.findUnique({
        where: { id: subjectId },
      });

      if (!existingSubject) {
        return {
          success: false,
          error: `Subject with ID ${subjectId} not found`,
        };
      }

      // Validate data
      const updateData: any = {};
      if (data.name !== undefined) {
        if (typeof data.name !== "string" || !data.name.trim()) {
          return { success: false, error: "Subject name cannot be empty" };
        }
        updateData.name = data.name.trim();
      }

      if (data.code !== undefined) {
        updateData.code = data.code ? data.code.trim() : null;
      }

      const subject = await prisma.subject.update({
        where: { id: subjectId },
        data: updateData,
        include: {
          teachers: {
            include: {
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          levelSubjects: {
            include: {
              level: { select: { id: true, levelNumber: true, branch: true } },
            },
          },
        },
      });

      return { success: true, data: subject };
    } catch (error) {
      const errorMessage = (error as Error).message;
      if (errorMessage.includes("Unique constraint failed")) {
        return { success: false, error: "Subject name or code already exists" };
      }
      return { success: false, error: errorMessage };
    }
  });

  // Delete a subject
  ipcMain.handle("subject:delete", async (event, subjectId: number) => {
    try {
      if (!subjectId || typeof subjectId !== "number") {
        return { success: false, error: "Invalid subject ID" };
      }

      // Check if subject exists
      const subject = await prisma.subject.findUnique({
        where: { id: subjectId },
        include: {
          _count: {
            select: {
              teachers: true,
              timetables: true,
              levelSubjects: true,
              teacherClasses: true,
            },
          },
        },
      });

      if (!subject) {
        return {
          success: false,
          error: `Subject with ID ${subjectId} not found`,
        };
      }

      // Check if subject is in use
      if (
        subject._count.teachers > 0 ||
        subject._count.timetables > 0 ||
        subject._count.levelSubjects > 0 ||
        subject._count.teacherClasses > 0
      ) {
        return {
          success: false,
          error:
            "Cannot delete subject that is assigned to teachers, classes, or timetables",
          inUse: {
            teachers: subject._count.teachers,
            timetables: subject._count.timetables,
            levels: subject._count.levelSubjects,
            classes: subject._count.teacherClasses,
          },
        };
      }

      await prisma.subject.delete({
        where: { id: subjectId },
      });

      return { success: true, message: "Subject deleted successfully" };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // Get subjects by level
  ipcMain.handle("subject:getByLevel", async (event, levelId: number) => {
    try {
      if (!levelId || typeof levelId !== "number") {
        return { success: false, error: "Invalid level ID" };
      }

      const levelSubjects = await prisma.levelSubject.findMany({
        where: { levelId },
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
          subject: { name: "asc" },
        },
      });

      return {
        success: true,
        data: levelSubjects,
        count: levelSubjects.length,
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // Get subjects taught by a teacher
  ipcMain.handle("subject:getByTeacher", async (event, teacherId: number) => {
    try {
      if (!teacherId || typeof teacherId !== "number") {
        return { success: false, error: "Invalid teacher ID" };
      }

      const teacher = await prisma.teacher.findUnique({
        where: { id: teacherId },
      });

      if (!teacher) {
        return {
          success: false,
          error: `Teacher with ID ${teacherId} not found`,
        };
      }

      const teacherSubjects = await prisma.teacherSubject.findMany({
        where: { teacherId },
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
          subject: { name: "asc" },
        },
      });

      return {
        success: true,
        data: teacherSubjects,
        count: teacherSubjects.length,
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // Bulk create subjects
  ipcMain.handle(
    "subject:bulkCreate",
    async (event, subjects: Array<{ name: string; code?: string }>) => {
      try {
        if (!Array.isArray(subjects) || subjects.length === 0) {
          return { success: false, error: "Invalid subjects array" };
        }

        // Validate all subjects before creating
        for (const subject of subjects) {
          if (!subject.name || typeof subject.name !== "string") {
            return { success: false, error: "All subjects must have a name" };
          }
        }

        const created = await prisma.subject.createMany({
          data: subjects.map((s) => ({
            name: s.name.trim(),
            code: s.code ? s.code.trim() : null,
          })),
          skipDuplicates: true,
        });

        return {
          success: true,
          message: `${created.count} subjects created`,
          count: created.count,
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );

  // Search subjects
  ipcMain.handle("subject:search", async (event, query: string, limit = 10) => {
    try {
      if (!query || typeof query !== "string") {
        return { success: false, error: "Search query is required" };
      }

      const subjects = await prisma.subject.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { code: { contains: query, mode: "insensitive" } },
          ],
        },
        take: limit,
        orderBy: { name: "asc" },
      });

      return {
        success: true,
        data: subjects,
        count: subjects.length,
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
