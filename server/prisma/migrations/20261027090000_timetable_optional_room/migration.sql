-- Lessons no longer need a room (schools may not record classrooms), and
-- deleting a room keeps its lessons with no room instead of deleting them.

-- DropForeignKey
ALTER TABLE "Timetable" DROP CONSTRAINT "Timetable_classroomId_fkey";

-- AlterTable
ALTER TABLE "Timetable" ALTER COLUMN "classroomId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id") ON DELETE SET NULL ON UPDATE CASCADE;

