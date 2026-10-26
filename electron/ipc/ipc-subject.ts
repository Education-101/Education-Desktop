import { ipcMain } from "electron";
import { prisma } from "../prisma";
import { serialize } from "./serialize";
import { ListParams, requireSchoolId } from "./scope";
import type { Prisma } from "../../generated/prisma/client";

export const setUpSubject = () => {
  // Get Subject
  ipcMain.handle(
    "subject:getAll",
    async (
      _event,
      { schoolId, page = 1, pageSize = 10, search = "" }: ListParams = {},
    ) => {
      try {
        const skip = (page - 1) * pageSize;
        // Build a dynamic where clause for search
        const where: Prisma.SubjectWhereInput = {
          schoolId: requireSchoolId(schoolId),
        };
        if (search) {
          where.OR = [
            { name: { contains: search, mode: "insensitive" } },
            { code: { contains: search, mode: "insensitive" } },
          ];
        }
        // ✅ Correct: Use Promise.all with individual prisma calls
        // This avoids the Transaction Timeout error
        const [subjects, totalCount] = await Promise.all([
          prisma.subject.findMany({
            where,
            skip: skip,
            take: pageSize,
            orderBy: { name: "asc" },
          }),
          prisma.subject.count({ where }),
        ]);

        return {
          success: true,
          data: subjects.map(serialize),
          pagination: {
            totalItems: totalCount,
            totalPages: Math.ceil(totalCount / pageSize),
            currentPage: page,
            pageSize: pageSize,
          },
        };
      } catch (error) {
        console.error("Prisma Fetch Error:", error);
        return {
          success: false,
          error:
            error instanceof Error ? error.message : "Unknown database error",
        };
      }
    },
  );
  // CREATE Subject
  ipcMain.handle(
    "subject:create",
    async (_event, data: { schoolId: number; name: string; code: string }) => {
      try {
        const newSubject = await prisma.subject.create({
          data: {
            schoolId: requireSchoolId(data.schoolId),
            name: data.name,
            code: data.code,
          },
        });
        return {
          success: true,
          data: {
            ...newSubject,
            createdAt: newSubject.createdAt.toISOString(),
            updatedAt: newSubject.updatedAt.toISOString(),
          },
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // UPDATE Subject
  ipcMain.handle(
    "subject:update",
    async (
      _event,
      data: {
        id: number;
        name: string;
        code: string;
      },
    ) => {
      try {
        const updatedSubjects = await prisma.subject.update({
          where: { id: data.id },
          data: {
            name: data.name,
            code: data.code,
          },
        });
        return {
          success: true,
          data: {
            ...updatedSubjects,
            createdAt: updatedSubjects.createdAt.toISOString(),
            updatedAt: updatedSubjects.updatedAt.toISOString(),
          },
        };
      } catch (error) {
        return { success: false, error: (error as Error).message };
      }
    },
  );
  // DELETE Subject
  ipcMain.handle("subject:delete", async (_event, id: number) => {
    try {
      // If you have an explicit join table (TeacherSubject),
      // Prisma usually deletes relations automatically if set to cascade,
      // otherwise, you might need to delete them first:
      // await prisma.teacherSubject.deleteMany({ where: { teacherId: id } });

      await prisma.subject.delete({
        where: { id: id },
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
