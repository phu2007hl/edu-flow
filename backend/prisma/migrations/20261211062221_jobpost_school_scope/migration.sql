-- AlterTable
ALTER TABLE "JobPost" ADD COLUMN     "schoolId" TEXT,
ALTER COLUMN "companyId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "JobPost_schoolId_status_idx" ON "JobPost"("schoolId", "status");

-- AddForeignKey
ALTER TABLE "JobPost" ADD CONSTRAINT "JobPost_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
