import { ipcMain } from "electron";
import { prisma } from "../prisma";
import { serialize } from "./serialize";

export const setupIpcTeacherAvailabilityHandlers = () => {
ipcMain.handle('availability:add', async (event, data) => {
  try {
    const { teacherId, slots } = data;

    // Run delete + insert in a transaction to avoid partial updates
    await prisma.$transaction([
      // 1️⃣ Delete all existing availability for this teacher
      prisma.teacherAvailability.deleteMany({
        where: { teacherId },
      }),

      // 2️⃣ Insert new slots, skipping duplicates if any
      prisma.teacherAvailability.createMany({
        data: slots.map((slot:any) => ({
          teacherId,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
        skipDuplicates: true, // avoids inserting duplicates
      }),
    ]);

    // Fetch the updated slots to return
    const updatedSlots = await prisma.teacherAvailability.findMany({
      where: { teacherId },
    });

    return { success: true, data: updatedSlots.map(serialize) };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});


  ipcMain.handle('availability:getByTeacher', async (event, teacherId) => {
    try {
      const availability = await prisma.teacherAvailability.findMany({
        where: { teacherId },
      });
      return { success: true, data: availability };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  ipcMain.handle('availability:delete', async (event, id) => {
    try {
      await prisma.teacherAvailability.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
