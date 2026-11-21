-- Rooms get a short tag and a list of equipment ("PCs" x30, "Projector / smart board"…).
-- Subjects say which equipment they need instead of a fixed lab type.
-- Existing lab types and projectors are converted to equipment.

-- ─── Room tag ────────────────────────────────────────────────────────────────
ALTER TABLE "Classroom" ADD COLUMN "code" TEXT;
CREATE UNIQUE INDEX "Classroom_schoolId_code_key" ON "Classroom"("schoolId", "code");

-- ─── Equipment ───────────────────────────────────────────────────────────────
CREATE TABLE "RoomEquipment" (
    "id" SERIAL NOT NULL,
    "classroomId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "RoomEquipment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RoomEquipment_classroomId_name_key" ON "RoomEquipment"("classroomId", "name");
ALTER TABLE "RoomEquipment" ADD CONSTRAINT "RoomEquipment_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- lab types → equipment
INSERT INTO "RoomEquipment" ("classroomId", "name", "quantity")
SELECT c."id",
       CASE lab
         WHEN 'INFORMATIQUE' THEN 'PCs'
         WHEN 'TECHNIQUE'    THEN 'Technology workshop'
         WHEN 'SCIENCE'      THEN 'Lab benches (SVT)'
         WHEN 'PHYSIC'       THEN 'Lab benches (physique)'
         WHEN 'SPORT'        THEN 'Sports ground / gym'
       END,
       CASE WHEN lab = 'INFORMATIQUE' THEN 15 ELSE 1 END
FROM "Classroom" c, unnest(c."labs") AS lab
ON CONFLICT DO NOTHING;

-- projector flag → equipment
INSERT INTO "RoomEquipment" ("classroomId", "name", "quantity")
SELECT "id", 'Projector / smart board', 1 FROM "Classroom" WHERE "hasProjector" = true
ON CONFLICT DO NOTHING;

-- ─── Subjects: needed equipment instead of a lab type ───────────────────────
ALTER TABLE "Subject" ADD COLUMN "requiredEquipment" TEXT;
UPDATE "Subject" SET "requiredEquipment" = CASE "roomType"
    WHEN 'INFORMATIQUE' THEN 'PCs'
    WHEN 'TECHNIQUE'    THEN 'Technology workshop'
    WHEN 'SCIENCE'      THEN 'Lab benches (SVT)'
    WHEN 'PHYSIC'       THEN 'Lab benches (physique)'
    WHEN 'SPORT'        THEN 'Sports ground / gym'
  END
WHERE "roomType" IS NOT NULL;
ALTER TABLE "Subject" DROP COLUMN "roomType";
