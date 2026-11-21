/*
  Warnings:

  - You are about to drop the column `hasLab` on the `Classroom` table. All the data in the column will be lost.
  - Added the required column `totalSportClassesNumber` to the `School` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "LabType" AS ENUM ('PHYSIC', 'SCIENCE', 'INFORMATIQUE', 'SPORT', 'TECHNIQUE');

-- DropIndex
DROP INDEX "Teacher_email_key";

-- AlterTable
ALTER TABLE "Classroom" DROP COLUMN "hasLab",
ADD COLUMN     "labs" "LabType"[];

-- AlterTable
ALTER TABLE "School" ADD COLUMN     "totalSportClassesNumber" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Teacher" ADD COLUMN     "maxHoursPerWeek" INTEGER NOT NULL DEFAULT 20,
ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Teacher_name_phone_email_idx" ON "Teacher"("name", "phone", "email");
