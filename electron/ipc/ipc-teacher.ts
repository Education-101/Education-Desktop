import { ipcMain } from "electron";
import { prisma } from "../prisma";

ipcMain.handle("get-teachers", async () => {
  return prisma.teacher.findMany()
});
