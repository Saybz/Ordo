-- CreateEnum
CREATE TYPE "DocumentSource" AS ENUM ('manuel', 'gmail');

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "source" "DocumentSource" NOT NULL DEFAULT 'manuel';
