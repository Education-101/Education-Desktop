-- Multi-school support.
-- Every top-level entity now belongs to a School. Existing rows are assigned to
-- the oldest School; if data exists but no School does, a "Default School" is
-- created to own it. Columns are added nullable, backfilled, then made NOT NULL.

-- ─── School: new columns ─────────────────────────────────────────────────────
ALTER TABLE "School" ADD COLUMN     "address" TEXT,
ADD COLUMN     "code" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "name" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "totalNormalClassesNumber" SET DEFAULT 0,
ALTER COLUMN "totalSportClassesNumber" SET DEFAULT 0,
ALTER COLUMN "totalScienceClassesNumber" SET DEFAULT 0,
ALTER COLUMN "totalPhysicClassesNumber" SET DEFAULT 0,
ALTER COLUMN "totalInformatiqueClassesNumber" SET DEFAULT 0,
ALTER COLUMN "totalTechniqueClassesNumber" SET DEFAULT 0;

UPDATE "School" SET "name" = 'School ' || "id" WHERE "name" IS NULL;
ALTER TABLE "School" ALTER COLUMN "name" SET NOT NULL;

-- ─── Owner school for pre-existing data ──────────────────────────────────────
INSERT INTO "School" ("name")
SELECT 'Default School'
WHERE NOT EXISTS (SELECT 1 FROM "School")
  AND (
       EXISTS (SELECT 1 FROM "Teacher")
    OR EXISTS (SELECT 1 FROM "Subject")
    OR EXISTS (SELECT 1 FROM "Level")
    OR EXISTS (SELECT 1 FROM "Classroom")
    OR EXISTS (SELECT 1 FROM "TimeSlot")
  );

-- ─── Add schoolId (nullable for now) ─────────────────────────────────────────
ALTER TABLE "Teacher"   ADD COLUMN "schoolId" INTEGER;
ALTER TABLE "Subject"   ADD COLUMN "schoolId" INTEGER;
ALTER TABLE "Level"     ADD COLUMN "schoolId" INTEGER;
ALTER TABLE "Class"     ADD COLUMN "schoolId" INTEGER;
ALTER TABLE "Classroom" ADD COLUMN "schoolId" INTEGER;
ALTER TABLE "TimeSlot"  ADD COLUMN "schoolId" INTEGER;
ALTER TABLE "Timetable" ADD COLUMN "schoolId" INTEGER;

-- ─── Backfill ────────────────────────────────────────────────────────────────
UPDATE "Teacher"   SET "schoolId" = (SELECT MIN("id") FROM "School");
UPDATE "Subject"   SET "schoolId" = (SELECT MIN("id") FROM "School");
UPDATE "Level"     SET "schoolId" = (SELECT MIN("id") FROM "School");
UPDATE "Classroom" SET "schoolId" = (SELECT MIN("id") FROM "School");
UPDATE "TimeSlot"  SET "schoolId" = (SELECT MIN("id") FROM "School");
-- Derived from parents so they always stay consistent with them
UPDATE "Class" c SET "schoolId" = l."schoolId" FROM "Level" l WHERE c."levelId" = l."id";
UPDATE "Timetable" t SET "schoolId" = c."schoolId" FROM "Class" c WHERE t."classId" = c."id";

ALTER TABLE "Teacher"   ALTER COLUMN "schoolId" SET NOT NULL;
ALTER TABLE "Subject"   ALTER COLUMN "schoolId" SET NOT NULL;
ALTER TABLE "Level"     ALTER COLUMN "schoolId" SET NOT NULL;
ALTER TABLE "Class"     ALTER COLUMN "schoolId" SET NOT NULL;
ALTER TABLE "Classroom" ALTER COLUMN "schoolId" SET NOT NULL;
ALTER TABLE "TimeSlot"  ALTER COLUMN "schoolId" SET NOT NULL;
ALTER TABLE "Timetable" ALTER COLUMN "schoolId" SET NOT NULL;

-- ─── Replace global uniqueness with per-school uniqueness ────────────────────
DROP INDEX "Subject_name_key";
DROP INDEX "Subject_code_key";
DROP INDEX "Level_levelNumber_idx";
DROP INDEX "Level_levelNumber_branch_key";
DROP INDEX "Classroom_name_key";
DROP INDEX "Classroom_capacity_idx";
DROP INDEX "TimeSlot_dayOfWeek_slotNumber_idx";
DROP INDEX "TimeSlot_dayOfWeek_startTime_endTime_key";

CREATE UNIQUE INDEX "School_code_key" ON "School"("code");
CREATE INDEX "Teacher_schoolId_idx" ON "Teacher"("schoolId");
CREATE UNIQUE INDEX "Subject_schoolId_name_key" ON "Subject"("schoolId", "name");
CREATE UNIQUE INDEX "Subject_schoolId_code_key" ON "Subject"("schoolId", "code");
CREATE INDEX "Level_schoolId_levelNumber_idx" ON "Level"("schoolId", "levelNumber");
CREATE UNIQUE INDEX "Level_schoolId_levelNumber_branch_key" ON "Level"("schoolId", "levelNumber", "branch");
CREATE INDEX "Class_schoolId_idx" ON "Class"("schoolId");
CREATE INDEX "Classroom_schoolId_capacity_idx" ON "Classroom"("schoolId", "capacity");
CREATE UNIQUE INDEX "Classroom_schoolId_name_key" ON "Classroom"("schoolId", "name");
CREATE INDEX "TimeSlot_schoolId_dayOfWeek_slotNumber_idx" ON "TimeSlot"("schoolId", "dayOfWeek", "slotNumber");
CREATE UNIQUE INDEX "TimeSlot_schoolId_dayOfWeek_startTime_endTime_key" ON "TimeSlot"("schoolId", "dayOfWeek", "startTime", "endTime");
CREATE INDEX "Timetable_schoolId_idx" ON "Timetable"("schoolId");

-- ─── Foreign keys (RESTRICT: empty a school before deleting it) ──────────────
ALTER TABLE "Teacher" ADD CONSTRAINT "Teacher_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Level" ADD CONSTRAINT "Level_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Class" ADD CONSTRAINT "Class_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Classroom" ADD CONSTRAINT "Classroom_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TimeSlot" ADD CONSTRAINT "TimeSlot_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Timetable" ADD CONSTRAINT "Timetable_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
