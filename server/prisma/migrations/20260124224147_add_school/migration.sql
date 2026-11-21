-- CreateTable
CREATE TABLE "School" (
    "id" SERIAL NOT NULL,
    "totalNormalClassesNumber" INTEGER NOT NULL,
    "totalScienceClassesNumber" INTEGER NOT NULL,
    "totalPhysicClassesNumber" INTEGER NOT NULL,
    "totalInformatiqueClassesNumber" INTEGER NOT NULL,
    "totalTechniqueClassesNumber" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);
