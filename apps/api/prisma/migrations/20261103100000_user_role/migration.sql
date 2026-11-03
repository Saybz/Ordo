-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('perso', 'demo');

-- AlterTable
ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'perso';
