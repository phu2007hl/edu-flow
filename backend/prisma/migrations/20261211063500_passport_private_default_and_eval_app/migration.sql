-- AlterTable
ALTER TABLE "Evaluation" ADD COLUMN     "applicationId" TEXT;

-- AlterTable
ALTER TABLE "SkillPassport" ALTER COLUMN "isPublic" SET DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "Evaluation_applicationId_key" ON "Evaluation"("applicationId");

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE SET NULL ON UPDATE CASCADE;
