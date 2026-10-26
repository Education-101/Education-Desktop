import { ipcMain } from "electron";
import { prisma } from "../prisma";
import { assertSameSchool, requireSchoolId } from "./scope";

export const setupTeacherClassHandlers = () => {
  // ==================== TEACHER CLASS ====================

  /**
   * Assign a class to a teacher with a specific subject
   * Creates a new teaching assignment
   */
  ipcMain.handle("teacherClass:assign", async (_event, data) => {
    try {
      const { teacherId, classId, subjectId, maxHoursPerWeek } = data;

      const [teacher, class_, subject] = await Promise.all([
        prisma.teacher.findUnique({ where: { id: teacherId } }),
        prisma.class.findUnique({ where: { id: classId } }),
        prisma.subject.findUnique({ where: { id: subjectId } }),
      ]);
      assertSameSchool({ Teacher: teacher, Class: class_, Subject: subject });

      // Validate that teacher teaches this subject
      const teacherSubject = await prisma.teacherSubject.findUnique({
        where: {
          teacherId_subjectId: {
            teacherId,
            subjectId,
          },
        },
      });

      if (!teacherSubject) {
        return {
          success: false,
          error: "Teacher does not teach this subject",
        };
      }

      // Create or update the assignment
      const teacherClass = await prisma.teacherClass.upsert({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId,
          },
        },
        update: {
          maxHoursPerWeek: maxHoursPerWeek || null,
        },
        create: {
          teacherId,
          classId,
          subjectId,
          maxHoursPerWeek: maxHoursPerWeek || null,
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true,
            },
          },
          subject: true,
        },
      });

      return { success: true, data: teacherClass };
    } catch (error) {
      console.error("Error assigning class to teacher:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Unassign a class from a teacher
   * Removes the teaching assignment
   */
  ipcMain.handle("teacherClass:unassign", async (_event, data) => {
    try {
      const { teacherId, classId, subjectId } = data;

      const result = await prisma.teacherClass.delete({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId,
          },
        },
      });

      return { success: true, data: result };
    } catch (error) {
      console.error("Error unassigning class from teacher:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get all classes assigned to a teacher
   */
  ipcMain.handle("teacherClass:getByTeacher", async (_event, teacherId) => {
    try {
      const teacherClasses = await prisma.teacherClass.findMany({
        where: { teacherId },
        include: {
          teacher: true,
          class: {
            include: {
              level: true,
            },
          },
          subject: true,
        },
        orderBy: [{ class: { name: "asc" } }, { subject: { name: "asc" } }],
      });

      return { success: true, data: teacherClasses };
    } catch (error) {
      console.error("Error getting teacher classes:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get all teachers assigned to a class
   */
  ipcMain.handle("teacherClass:getByClass", async (_event, classId) => {
    try {
      const teacherClasses = await prisma.teacherClass.findMany({
        where: { classId },
        include: {
          teacher: true,
          class: {
            include: {
              level: true,
            },
          },
          subject: true,
        },
        orderBy: [{ teacher: { name: "asc" } }, { subject: { name: "asc" } }],
      });

      return { success: true, data: teacherClasses };
    } catch (error) {
      console.error("Error getting class teachers:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get all teachers assigned to teach a specific subject in a class
   */
  ipcMain.handle("teacherClass:getBySubjectAndClass", async (_event, data) => {
    try {
      const { subjectId, classId } = data;

      const teacherClasses = await prisma.teacherClass.findMany({
        where: {
          subjectId,
          classId,
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true,
            },
          },
          subject: true,
        },
      });

      return { success: true, data: teacherClasses };
    } catch (error) {
      console.error("Error getting teachers by subject and class:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get a single teacher class assignment
   */
  ipcMain.handle("teacherClass:getOne", async (_event, data) => {
    try {
      const { teacherId, classId, subjectId } = data;

      const teacherClass = await prisma.teacherClass.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId,
          },
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true,
            },
          },
          subject: true,
        },
      });

      if (!teacherClass) {
        return {
          success: false,
          error: "Assignment not found",
        };
      }

      return { success: true, data: teacherClass };
    } catch (error) {
      console.error("Error getting teacher class:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get count of classes assigned to a teacher
   */
  ipcMain.handle("teacherClass:countByTeacher", async (_event, teacherId) => {
    try {
      const count = await prisma.teacherClass.count({
        where: { teacherId },
      });

      return { success: true, data: { count } };
    } catch (error) {
      console.error("Error counting teacher classes:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get count of teachers assigned to a class
   */
  ipcMain.handle("teacherClass:countByClass", async (_event, classId) => {
    try {
      const count = await prisma.teacherClass.count({
        where: { classId },
      });

      return { success: true, data: { count } };
    } catch (error) {
      console.error("Error counting class teachers:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Get all teacher class assignments with pagination
   * Useful for listing all assignments
   */
  ipcMain.handle("teacherClass:getAll", async (_event, data) => {
    try {
      const { schoolId, page = 1, limit = 10 } = data || {};
      const skip = (page - 1) * limit;
      const where = { class: { schoolId: requireSchoolId(schoolId) } };

      const [teacherClasses, total] = await Promise.all([
        prisma.teacherClass.findMany({
          where,
          include: {
            teacher: true,
            class: {
              include: {
                level: true,
              },
            },
            subject: true,
          },
          orderBy: [
            { teacher: { name: "asc" } },
            { class: { name: "asc" } },
            { subject: { name: "asc" } },
          ],
          skip,
          take: limit,
        }),
        prisma.teacherClass.count({ where }),
      ]);

      return {
        success: true,
        data: {
          assignments: teacherClasses,
          total,
          page,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error("Error getting all teacher classes:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Update max hours per week for a specific assignment
   */
  ipcMain.handle("teacherClass:updateMaxHours", async (_event, data) => {
    try {
      const { teacherId, classId, subjectId, maxHoursPerWeek } = data;

      const teacherClass = await prisma.teacherClass.update({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId,
          },
        },
        data: {
          maxHoursPerWeek,
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true,
            },
          },
          subject: true,
        },
      });

      return { success: true, data: teacherClass };
    } catch (error) {
      console.error("Error updating teacher class max hours:", error);
      return { success: false, error: (error as Error).message };
    }
  });

  /**
   * Check if a teacher can teach in a specific class
   * (teacher teaches the subject AND subject is required by class)
   */
  ipcMain.handle("teacherClass:canAssign", async (_event, data) => {
    try {
      const { teacherId, classId, subjectId } = data;

      // Check if teacher teaches this subject
      const teacherSubject = await prisma.teacherSubject.findUnique({
        where: {
          teacherId_subjectId: {
            teacherId,
            subjectId,
          },
        },
      });

      if (!teacherSubject) {
        return {
          success: true,
          data: {
            canAssign: false,
            reason: "Teacher does not teach this subject",
          },
        };
      }

      // Check if already assigned
      const existing = await prisma.teacherClass.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId,
          },
        },
      });

      if (existing) {
        return {
          success: true,
          data: {
            canAssign: false,
            reason:
              "Teacher is already assigned to this class for this subject",
          },
        };
      }

      return {
        success: true,
        data: {
          canAssign: true,
          reason: "Can assign",
        },
      };
    } catch (error) {
      console.error("Error checking if can assign:", error);
      return { success: false, error: (error as Error).message };
    }
  });
};
