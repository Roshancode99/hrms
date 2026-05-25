-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "teamIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "subject" TEXT;
