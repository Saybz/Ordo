-- CreateEnum
CREATE TYPE "DemarcheState" AS ENUM ('en_cours', 'terminee');

-- CreateTable
CREATE TABLE "Demarche" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dueOn" DATE,
    "state" "DemarcheState" NOT NULL DEFAULT 'en_cours',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Demarche_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemarcheDocument" (
    "demarcheId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DemarcheDocument_pkey" PRIMARY KEY ("demarcheId","documentId")
);

-- CreateIndex
CREATE INDEX "Demarche_ownerId_idx" ON "Demarche"("ownerId");

-- CreateIndex
CREATE INDEX "DemarcheDocument_documentId_idx" ON "DemarcheDocument"("documentId");

-- AddForeignKey
ALTER TABLE "Demarche" ADD CONSTRAINT "Demarche_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemarcheDocument" ADD CONSTRAINT "DemarcheDocument_demarcheId_fkey" FOREIGN KEY ("demarcheId") REFERENCES "Demarche"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemarcheDocument" ADD CONSTRAINT "DemarcheDocument_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
