import { ipcMain } from "electron";
import { prisma } from "../prisma";
import { serialize } from "./serialize";
import { requireSchoolId } from "./scope";

export const setupIpcLevelSubjectsHandlers = () => {
  /**
   * Assign subject to a Level (curriculum)
   * All classes with same levelNumber and branch will inherit these subjects
   */
ipcMain.handle("levelSubject:assign", async (event, data) => {
  try {
    const { levelId, subjects, hoursPerWeek = 2 } = data as {
      levelId: number;
      subjects: number[];
      hoursPerWeek?: number;
    };

    if (!levelId || !Array.isArray(subjects)) {
      return {
        success: false,
        error: "Level ID and subjects array are required",
      };
    }

    // Verify level exists
    const level = await prisma.level.findUnique({
      where: { id: levelId },
    });

    if (!level) {
      return {
        success: false,
        error: `Level with ID ${levelId} not found`,
      };
    }

    const foreignSubjects = await prisma.subject.count({
      where: { id: { in: subjects }, schoolId: { not: level.schoolId } },
    });
    if (foreignSubjects > 0) {
      return {
        success: false,
        error: "Some subjects belong to a different school than this level",
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1️⃣ Current assignments
      const existing = await tx.levelSubject.findMany({
        where: { levelId },
        select: { subjectId: true },
      });

      const existingIds = new Set(existing.map((e:any) => e.subjectId));
      const incomingIds = new Set(subjects);

      // 2️⃣ Diff
      const toAssign = subjects.filter((id) => !existingIds.has(id));
      const toUnassign = [...existingIds].filter(
        (id:any) => !incomingIds.has(id)
      );

      // 3️⃣ Unassign removed subjects
      if (toUnassign.length > 0) {
        await tx.levelSubject.deleteMany({
          where: {
            levelId,
            subjectId: { in: toUnassign },
          },
        });
      }

      // 4️⃣ Assign new subjects
      if (toAssign.length > 0) {
        await tx.levelSubject.createMany({
          data: toAssign.map((subjectId) => ({
            levelId,
            subjectId,
            hoursPerWeek,
          })),
          skipDuplicates: true,
        });
      }

      // 5️⃣ Return fresh state
      const updated = await tx.levelSubject.findMany({
        where: { levelId },
        include: {
          subject: true,
          level: true,
        },
      });

      return updated;
    });

    return {
      success: true,
      data: result.map(serialize),
    };
  } catch (error) {
    console.error("Error syncing subjects to level:", error);
    return { success: false, error: (error as Error).message };
  }
});




  /**
   * Unassign subject from a Level (curriculum)
   * All classes with same levelNumber and branch will lose access to this subject
   */
  ipcMain.handle("levelSubject:unassign", async (event, data) => {
    try {
      const { levelId, subjectId } = data;

      if (!levelId || !subjectId) {
        return {
          success: false,
          error: "Level ID and Subject ID are required",
        };
      }

      await prisma.levelSubject.delete({
        where: {
          levelId_subjectId: {
            levelId,
            subjectId,
          },
        },
      });

      return { success: true };
    } catch (error) {
      console.error("Error unassigning subject from level:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get all subjects for a level (curriculum)
   * These subjects apply to ALL classes with the same levelNumber and branch
   */
  ipcMain.handle("levelSubject:getByLevel", async (event, levelId: number) => {
    try {
      if (!levelId || typeof levelId !== "number") {
        return {
          success: false,
          error: "Invalid level ID provided",
        };
      }

      // Get level info
      const level = await prisma.level.findUnique({
        where: { id: levelId },
      });

      if (!level) {
        return {
          success: false,
          error: `Level with ID ${levelId} not found`,
        };
      }

      // Get all subjects assigned to this level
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

      // Get count of classes with this level
      const classesCount = await prisma.class.count({
        where: { levelId },
      });

      const formattedSubjects = levelSubjects.map((ls:any) => ({
        id: ls.id,
        levelId: ls.levelId,
        subjectId: ls.subjectId,
        hoursPerWeek: ls.hoursPerWeek,
        subject: {
          id: ls.subject.id,
          name: ls.subject.name,
          code: ls.subject.code,
        },
      }));

      return {
        success: true,
        data: formattedSubjects,
        count: formattedSubjects.length,
        levelInfo: {
          id: level.id,
          levelNumber: level.levelNumber,
          branch: level.branch,
          classesCount, // How many classes will inherit these subjects
        },
      };
    } catch (error) {
      console.error("Error getting level subjects:", error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  });

  /**
   * Get subjects for a specific class
   * Returns the level subjects (curriculum) for this class
   */
  ipcMain.handle("classSubject:getByClass", async (event, classId: number) => {
    try {
      if (!classId || typeof classId !== "number") {
        return {
          success: false,
          error: "Invalid class ID provided",
        };
      }

      // Get class and its level
      const class_ = await prisma.class.findUnique({
        where: { id: classId },
        include: { level: true },
      });

      if (!class_) {
        return {
          success: false,
          error: `Class with ID ${classId} not found`,
        };
      }

      // Get subjects for the level (all classes with same level inherit these)
      const levelSubjects = await prisma.levelSubject.findMany({
        where: { levelId: class_.levelId },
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

      // Get all classes with the same level (they all have same subjects)
      const allClassesInLevel = await prisma.class.findMany({
        where: { levelId: class_.levelId },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      });

      const formattedSubjects = levelSubjects.map((ls:any) => ({
        id: ls.id,
        levelId: ls.levelId,
        subjectId: ls.subjectId,
        hoursPerWeek: ls.hoursPerWeek,
        subject: {
          id: ls.subject.id,
          name: ls.subject.name,
          code: ls.subject.code,
        },
      }));

      return {
        success: true,
        data: formattedSubjects,
        count: formattedSubjects.length,
        classInfo: {
          id: class_.id,
          name: class_.name,
          levelId: class_.levelId,
          levelNumber: class_.level.levelNumber,
          branch: class_.level.branch,
        },
        sharedClassesInfo: {
          totalClassesWithSameLevel: allClassesInLevel.length,
          classes: allClassesInLevel,
          message: `These subjects are shared by all ${allClassesInLevel.length} class(es) in Level ${class_.level.levelNumber}${class_.level.branch ? ` - ${class_.level.branch}` : ""}`,
        },
      };
    } catch (error) {
      console.error("Error getting class subjects:", error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  });

  /**
   * Get curriculum (subjects) by levelNumber and branch
   * Useful for UI when you have the level number and branch instead of level ID
   */
  ipcMain.handle("levelSubject:getByLevelNumber", async (event, data) => {
    try {
      const { schoolId, levelNumber, branch } = data;

      if (!levelNumber) {
        return {
          success: false,
          error: "Level number is required",
        };
      }

      // Find the level (findFirst: compound unique lookups can't match a null branch)
      const level = await prisma.level.findFirst({
        where: {
          schoolId: requireSchoolId(schoolId),
          levelNumber,
          branch: branch || null,
        },
      });

      if (!level) {
        return {
          success: false,
          error: `Level ${levelNumber}${branch ? ` - ${branch}` : ""} not found`,
        };
      }

      // Get subjects for this level
      const levelSubjects = await prisma.levelSubject.findMany({
        where: { levelId: level.id },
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
        levelInfo: {
          id: level.id,
          levelNumber: level.levelNumber,
          branch: level.branch,
        },
      };
    } catch (error) {
      console.error("Error getting level subjects by number:", error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  });
};
