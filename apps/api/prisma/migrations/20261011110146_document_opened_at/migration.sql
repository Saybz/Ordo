-- AlterTable
ALTER TABLE "Document" ADD COLUMN "openedAt" TIMESTAMP(3);

-- Les Documents déjà en bibliothèque ne deviennent pas tous « Nouveau ».
UPDATE "Document" SET "openedAt" = "createdAt" WHERE "openedAt" IS NULL;
