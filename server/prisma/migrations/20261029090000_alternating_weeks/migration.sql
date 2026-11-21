-- Subjects taught every week, or only in week A / week B (alternating).
CREATE TYPE "WeekType" AS ENUM ('EVERY', 'A', 'B');

ALTER TABLE "LevelSubject" ADD COLUMN "week" "WeekType" NOT NULL DEFAULT 'EVERY';
ALTER TABLE "Timetable" ADD COLUMN "week" "WeekType" NOT NULL DEFAULT 'EVERY';

-- an A lesson and a B lesson may share a class / teacher / room period
DROP INDEX "Timetable_classId_dayOfWeek_timeSlotId_key";
DROP INDEX "Timetable_teacherId_dayOfWeek_timeSlotId_key";
DROP INDEX "Timetable_classroomId_dayOfWeek_timeSlotId_key";
CREATE UNIQUE INDEX "Timetable_classId_dayOfWeek_timeSlotId_week_key" ON "Timetable"("classId", "dayOfWeek", "timeSlotId", "week");
CREATE UNIQUE INDEX "Timetable_teacherId_dayOfWeek_timeSlotId_week_key" ON "Timetable"("teacherId", "dayOfWeek", "timeSlotId", "week");
CREATE UNIQUE INDEX "Timetable_classroomId_dayOfWeek_timeSlotId_week_key" ON "Timetable"("classroomId", "dayOfWeek", "timeSlotId", "week");
