/*
  Warnings:

  - You are about to drop the column `hoursPerWeek` on the `Subject` table. All the data in the column will be lost.
  - You are about to drop the column `maxHoursPerWeek` on the `TeacherSubject` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[email]` on the table `Teacher` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[teacherId,dayOfWeek,startTime,endTime]` on the table `TeacherAvailability` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[dayOfWeek,startTime,endTime]` on the table `TimeSlot` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[classId,dayOfWeek,timeSlotId]` on the table `Timetable` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[teacherId,dayOfWeek,timeSlotId]` on the table `Timetable` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[classroomId,dayOfWeek,timeSlotId]` on the table `Timetable` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `updatedAt` to the `Class` table without a default value. This is not possible if the table is not empty.
  - Made the column `studentCount` on table `Class` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `updatedAt` to the `Level` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `LevelSubject` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Subject` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Teacher` table without a default value. This is not possible if the table is not empty.
  - Made the column `dayOfWeek` on table `TeacherAvailability` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `updatedAt` to the `TeacherClass` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slotNumber` to the `TimeSlot` table without a default value. This is not possible if the table is not empty.
  - Made the column `dayOfWeek` on table `TimeSlot` required. This step will fail if there are existing NULL values in that column.
  - Made the column `durationMinutes` on table `TimeSlot` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `classroomId` to the `Timetable` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Timetable` table without a default value. This is not possible if the table is not empty.
  - Made the column `dayOfWeek` on table `Timetable` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "Class" DROP CONSTRAINT "Class_levelId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherAvailability" DROP CONSTRAINT "TeacherAvailability_teacherId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherClass" DROP CONSTRAINT "TeacherClass_classId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherClass" DROP CONSTRAINT "TeacherClass_subjectId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherClass" DROP CONSTRAINT "TeacherClass_teacherId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherSubject" DROP CONSTRAINT "TeacherSubject_subjectId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherSubject" DROP CONSTRAINT "TeacherSubject_teacherId_fkey";

-- DropForeignKey
ALTER TABLE "Timetable" DROP CONSTRAINT "Timetable_classId_fkey";

-- DropForeignKey
ALTER TABLE "Timetable" DROP CONSTRAINT "Timetable_subjectId_fkey";

-- DropForeignKey
ALTER TABLE "Timetable" DROP CONSTRAINT "Timetable_teacherId_fkey";

-- DropForeignKey
ALTER TABLE "Timetable" DROP CONSTRAINT "Timetable_timeSlotId_fkey";

-- AlterTable
ALTER TABLE "Class" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "studentCount" SET NOT NULL;

-- AlterTable
ALTER TABLE "Level" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "maxStudents" INTEGER,
ADD COLUMN     "minStudents" INTEGER,
ADD COLUMN     "totalStudents" INTEGER,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "LevelSubject" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Subject" DROP COLUMN "hoursPerWeek",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Teacher" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "TeacherAvailability" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "dayOfWeek" SET NOT NULL;

-- AlterTable
ALTER TABLE "TeacherClass" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "TeacherSubject" DROP COLUMN "maxHoursPerWeek",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "TimeSlot" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "slotNumber" INTEGER NOT NULL,
ALTER COLUMN "dayOfWeek" SET NOT NULL,
ALTER COLUMN "durationMinutes" SET NOT NULL;

-- AlterTable
ALTER TABLE "Timetable" ADD COLUMN     "classroomId" INTEGER NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "dayOfWeek" SET NOT NULL;

-- CreateTable
CREATE TABLE "Classroom" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "building" TEXT,
    "floor" INTEGER,
    "capacity" INTEGER NOT NULL,
    "hasProjector" BOOLEAN NOT NULL DEFAULT true,
    "hasLab" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Classroom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassroomAvailability" (
    "id" SERIAL NOT NULL,
    "classroomId" INTEGER NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassroomAvailability_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Classroom_name_key" ON "Classroom"("name");

-- CreateIndex
CREATE INDEX "Classroom_capacity_idx" ON "Classroom"("capacity");

-- CreateIndex
CREATE INDEX "ClassroomAvailability_classroomId_dayOfWeek_idx" ON "ClassroomAvailability"("classroomId", "dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "ClassroomAvailability_classroomId_dayOfWeek_startTime_endTi_key" ON "ClassroomAvailability"("classroomId", "dayOfWeek", "startTime", "endTime");

-- CreateIndex
CREATE INDEX "Class_levelId_idx" ON "Class"("levelId");

-- CreateIndex
CREATE INDEX "Level_levelNumber_idx" ON "Level"("levelNumber");

-- CreateIndex
CREATE INDEX "LevelSubject_levelId_idx" ON "LevelSubject"("levelId");

-- CreateIndex
CREATE UNIQUE INDEX "Teacher_email_key" ON "Teacher"("email");

-- CreateIndex
CREATE INDEX "TeacherAvailability_teacherId_dayOfWeek_idx" ON "TeacherAvailability"("teacherId", "dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherAvailability_teacherId_dayOfWeek_startTime_endTime_key" ON "TeacherAvailability"("teacherId", "dayOfWeek", "startTime", "endTime");

-- CreateIndex
CREATE INDEX "TeacherClass_classId_idx" ON "TeacherClass"("classId");

-- CreateIndex
CREATE INDEX "TeacherClass_subjectId_idx" ON "TeacherClass"("subjectId");

-- CreateIndex
CREATE INDEX "TimeSlot_dayOfWeek_slotNumber_idx" ON "TimeSlot"("dayOfWeek", "slotNumber");

-- CreateIndex
CREATE UNIQUE INDEX "TimeSlot_dayOfWeek_startTime_endTime_key" ON "TimeSlot"("dayOfWeek", "startTime", "endTime");

-- CreateIndex
CREATE INDEX "Timetable_classId_idx" ON "Timetable"("classId");

-- CreateIndex
CREATE INDEX "Timetable_teacherId_idx" ON "Timetable"("teacherId");

-- CreateIndex
CREATE INDEX "Timetable_classroomId_idx" ON "Timetable"("classroomId");

-- CreateIndex
CREATE INDEX "Timetable_dayOfWeek_idx" ON "Timetable"("dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "Timetable_classId_dayOfWeek_timeSlotId_key" ON "Timetable"("classId", "dayOfWeek", "timeSlotId");

-- CreateIndex
CREATE UNIQUE INDEX "Timetable_teacherId_dayOfWeek_timeSlotId_key" ON "Timetable"("teacherId", "dayOfWeek", "timeSlotId");

-- CreateIndex
CREATE UNIQUE INDEX "Timetable_classroomId_dayOfWeek_timeSlotId_key" ON "Timetable"("classroomId", "dayOfWeek", "timeSlotId");

-- AddForeignKey
ALTER TABLE "TeacherSubject" ADD CONSTRAINT "TeacherSubject_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherSubject" ADD CONSTRAINT "TeacherSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherAvailability" ADD CONSTRAINT "TeacherAvailability_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Class" ADD CONSTRAINT "Class_levelId_fkey" FOREIGN KEY ("levelId") REFERENCES "Level"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassroomAvailability" ADD CONSTRAINT "ClassroomAvailability_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherClass" ADD CONSTRAINT "TeacherClass_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherClass" ADD CONSTRAINT "TeacherClass_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherClass" ADD CONSTRAINT "TeacherClass_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_timeSlotId_fkey" FOREIGN KEY ("timeSlotId") REFERENCES "TimeSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
