-- CreateEnum
CREATE TYPE "AlertePriority" AS ENUM ('a_noter', 'urgente');

-- AlterTable
ALTER TABLE "Alerte" ADD COLUMN "priority" "AlertePriority" NOT NULL DEFAULT 'a_noter';
