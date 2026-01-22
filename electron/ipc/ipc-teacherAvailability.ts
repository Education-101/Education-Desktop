import { ipcMain } from "electron";
import { prisma } from "../prisma";

export const setupIpcTeacherAvailabilityHandlers = () => {
  ipcMain.handle("availability:add", async (event, data) => {
    try {
      const availability = await prisma.teacherAvailability.create({
        data: {
          teacherId: data.teacherId,
          dayOfWeek: data.dayOfWeek,
          startTime: data.startTime,
          endTime: data.endTime,
        },
      });
      return { success: true, data: availability };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  ipcMain.handle("availability:getByTeacher", async (event, teacherId) => {
    try {
      const availability = await prisma.teacherAvailability.findMany({
        where: { teacherId },
      });
      return { success: true, data: availability };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  ipcMain.handle("availability:delete", async (event, id) => {
    try {
      await prisma.teacherAvailability.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });
};
