-- DropForeignKey
ALTER TABLE "Partnership" DROP CONSTRAINT "Partnership_companyId_fkey";

-- AlterTable
ALTER TABLE "Partnership" ADD COLUMN     "companyName" TEXT,
ALTER COLUMN "companyId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Partnership" ADD CONSTRAINT "Partnership_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
