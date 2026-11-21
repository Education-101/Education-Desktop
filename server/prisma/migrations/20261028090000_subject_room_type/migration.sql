-- Subjects can require a room type (computer lab, technology lab, sports hall…).
-- Adds a nullable column only; existing subjects keep using any classroom.

-- AlterTable
ALTER TABLE "Subject" ADD COLUMN     "roomType" "LabType";

