import { ipcMain } from "electron";
import { prisma } from "../prisma";


ipcMain.handle("get-teachers", async () => {
  try {
    const teachers = await prisma.teacher.findMany({
      include: {
        subjects: {
          include: {
            subject: true,
          },
        },
        availability: true,
      },
    });
    return { success: true, data: teachers };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});