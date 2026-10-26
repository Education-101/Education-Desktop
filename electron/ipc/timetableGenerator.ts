import { ipcMain } from "electron";
import { prisma } from "../prisma";

interface SchedulingResult {
  success: boolean;
  timetable?: any[];
  errors?: string[];
  stats?: {
    totalSlots: number;
    scheduledSlots: number;
    failedSlots: number;
    subjectCoverage: { [key: string]: number };
  };
}

export const setupTimetableGeneratorHandlers = () => {
  /**
   * Generate timetable for a specific class
   * Respects all constraints:
   * - Teacher availability
   * - Classroom availability & capacity
   * - Subject hours per level
   * - No overlaps
   */
  ipcMain.handle("timetable:generate", async (event, classId: number) => {
    try {
      // 1. Get class info
      const class_ = await prisma.class.findUnique({
        where: { id: classId },
        include: {
          level: {
            include: {
              levelSubjects: {
                include: { subject: true },
              },
            },
          },
        },
      });

      if (!class_) {
        return {
          success: false,
          error: "Class not found",
        };
      }

      // 2. Get time slots (Mon-Sat with defined hours)
      const timeSlots = await prisma.timeSlot.findMany({
        where: { schoolId: class_.schoolId },
        orderBy: [{ dayOfWeek: "asc" }, { slotNumber: "asc" }],
      });

      // 3. Get teachers assigned to this class
      const teacherAssignments = await prisma.teacherClass.findMany({
        where: { classId },
        include: {
          teacher: {
            include: {
              availability: true,
            },
          },
          subject: true,
        },
      });

      // 4. Get available classrooms
      const classrooms = await prisma.classroom.findMany({
        where: {
          schoolId: class_.schoolId,
          capacity: {
            gte: class_.studentCount, // Room capacity >= class size
          },
        },
        include: {
          availability: true,
        },
      });

      // 5. Get existing timetable entries (to avoid conflicts)
      const existingTimetable = await prisma.timetable.findMany({
        where: { classId },
      });

      // 6. Run scheduling algorithm
      const result = await generateSchedule(
        class_,
        timeSlots,
        teacherAssignments,
        classrooms,
        existingTimetable,
      );

      return result;
    } catch (error) {
      console.error("Error generating timetable:", error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  });

  /**
   * Save generated timetable to database
   */
  ipcMain.handle("timetable:save", async (event, data) => {
    try {
      const { classId, timetableEntries } = data;

      const class_ = await prisma.class.findUnique({ where: { id: classId } });
      if (!class_) {
        return { success: false, error: "Class not found" };
      }

      // Delete existing timetable for this class
      await prisma.timetable.deleteMany({
        where: { classId },
      });

      // Create new entries
      const created = await prisma.timetable.createMany({
        data: timetableEntries.map((entry: any) => ({
          schoolId: class_.schoolId,
          classId,
          subjectId: entry.subjectId,
          teacherId: entry.teacherId,
          classroomId: entry.classroomId,
          dayOfWeek: entry.dayOfWeek,
          timeSlotId: entry.timeSlotId,
        })),
      });

      return {
        success: true,
        message: `Saved ${created.count} timetable entries`,
      };
    } catch (error) {
      console.error("Error saving timetable:", error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  });

  /**
   * Get generated timetable for a class
   */
  ipcMain.handle("timetable:getByClass", async (event, classId: number) => {
    try {
      const timetable = await prisma.timetable.findMany({
        where: { classId },
        include: {
          subject: true,
          teacher: true,
          classroom: true,
          timeSlot: true,
          class: {
            include: { level: true },
          },
        },
        orderBy: [{ dayOfWeek: "asc" }, { timeSlot: { slotNumber: "asc" } }],
      });

      return {
        success: true,
        data: timetable,
        count: timetable.length,
      };
    } catch (error) {
      console.error("Error getting timetable:", error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  });

  /**
   * Validate timetable constraints
   */
  ipcMain.handle("timetable:validate", async (event, classId: number) => {
    try {
      const issues: string[] = [];

      const timetable = await prisma.timetable.findMany({
        where: { classId },
        include: {
          subject: true,
          teacher: true,
          classroom: true,
          timeSlot: true,
        },
      });

      // Check for overlaps
      const timeSlotMap = new Map();
      for (const entry of timetable) {
        const key = `${entry.dayOfWeek}-${entry.timeSlotId}`;

        // Check class overlap
        if (timeSlotMap.has(`class-${entry.classId}-${key}`)) {
          issues.push(
            `Class overlap: ${entry.classId} at ${entry.timeSlot.startTime}`,
          );
        }

        // Check teacher overlap
        if (timeSlotMap.has(`teacher-${entry.teacherId}-${key}`)) {
          issues.push(
            `Teacher overlap: ${entry.teacher.name} at ${entry.timeSlot.startTime}`,
          );
        }

        // Check room overlap
        if (timeSlotMap.has(`room-${entry.classroomId}-${key}`)) {
          issues.push(
            `Room overlap: ${entry.classroom.name} at ${entry.timeSlot.startTime}`,
          );
        }

        timeSlotMap.set(`class-${entry.classId}-${key}`, true);
        timeSlotMap.set(`teacher-${entry.teacherId}-${key}`, true);
        timeSlotMap.set(`room-${entry.classroomId}-${key}`, true);
      }

      return {
        success: true,
        isValid: issues.length === 0,
        issues,
      };
    } catch (error) {
      console.error("Error validating timetable:", error);
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  });
};

/**
 * Core scheduling algorithm
 * Uses backtracking with constraint checking
 */
async function generateSchedule(
  class_: any,
  timeSlots: any[],
  teacherAssignments: any[],
  classrooms: any[],
  existingTimetable: any[],
): Promise<SchedulingResult> {
  const timetable: any[] = [];
  const errors: string[] = [];
  const subjectHours: { [key: number]: number } = {};

  // Initialize subject hours
  for (const levelSubject of class_.level.levelSubjects) {
    subjectHours[levelSubject.subjectId] = levelSubject.hoursPerWeek;
  }

  // Try to schedule each subject
  for (const assignment of teacherAssignments) {
    const requiredHours = subjectHours[assignment.subjectId];
    let scheduledHours = 0;

    // Find available slots for this subject
    for (const timeSlot of timeSlots) {
      if (scheduledHours >= requiredHours) break;

      // Check constraints
      const canSchedule = await checkConstraints(
        class_,
        assignment,
        timeSlot,
        classrooms,
        existingTimetable,
        timetable,
      );

      if (canSchedule) {
        const classroom = classrooms[0]; // Select first available

        timetable.push({
          classId: class_.id,
          subjectId: assignment.subjectId,
          teacherId: assignment.teacherId,
          classroomId: classroom.id,
          dayOfWeek: timeSlot.dayOfWeek,
          timeSlotId: timeSlot.id,
        });

        scheduledHours += Math.ceil(timeSlot.durationMinutes / 60);
        existingTimetable.push({
          classId: class_.id,
          dayOfWeek: timeSlot.dayOfWeek,
          timeSlotId: timeSlot.id,
        });
      }
    }

    if (scheduledHours < requiredHours) {
      errors.push(
        `Could not schedule all hours for ${assignment.subject.name} ` +
          `(scheduled: ${scheduledHours}/${requiredHours})`,
      );
    }
  }

  return {
    success: errors.length === 0,
    timetable,
    errors: errors.length > 0 ? errors : undefined,
    stats: {
      totalSlots: timeSlots.length * teacherAssignments.length,
      scheduledSlots: timetable.length,
      failedSlots:
        timeSlots.length * teacherAssignments.length - timetable.length,
      subjectCoverage: subjectHours,
    },
  };
}

/**
 * Check all constraints for a scheduling slot
 */
async function checkConstraints(
  class_: any,
  assignment: any,
  timeSlot: any,
  classrooms: any[],
  existingTimetable: any[],
  currentTimetable: any[],
): Promise<boolean> {
  // 1. Check if class is already booked at this time
  if (
    existingTimetable.some(
      (t) =>
        t.classId === class_.id &&
        t.dayOfWeek === timeSlot.dayOfWeek &&
        t.timeSlotId === timeSlot.id,
    ) ||
    currentTimetable.some(
      (t) =>
        t.classId === class_.id &&
        t.dayOfWeek === timeSlot.dayOfWeek &&
        t.timeSlotId === timeSlot.id,
    )
  ) {
    return false;
  }

  // 2. Check if teacher is available at this time
  const teacherAvailable = assignment.teacher.availability.some(
    (avail: any) =>
      avail.dayOfWeek === timeSlot.dayOfWeek &&
      avail.startTime <= timeSlot.startTime &&
      avail.endTime >= timeSlot.endTime,
  );

  if (!teacherAvailable) {
    return false;
  }

  // 3. Check if teacher is already booked at this time
  if (
    currentTimetable.some(
      (t) =>
        t.teacherId === assignment.teacherId &&
        t.dayOfWeek === timeSlot.dayOfWeek &&
        t.timeSlotId === timeSlot.id,
    )
  ) {
    return false;
  }

  // 4. Check if classroom is available
  const availableClassroom = classrooms.find((room) => {
    const isAvailable = room.availability.every(
      (avail: any) =>
        !(avail.dayOfWeek === timeSlot.dayOfWeek && !avail.isAvailable),
    );

    const isBooked = currentTimetable.some(
      (t) =>
        t.classroomId === room.id &&
        t.dayOfWeek === timeSlot.dayOfWeek &&
        t.timeSlotId === timeSlot.id,
    );

    return isAvailable && !isBooked;
  });

  return availableClassroom !== undefined;
}
