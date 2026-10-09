-- CreateTable
CREATE TABLE "Alerte" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "page" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "dismissedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alerte_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Alerte_ownerId_dismissedAt_idx" ON "Alerte"("ownerId", "dismissedAt");

-- CreateIndex
CREATE INDEX "Alerte_documentId_idx" ON "Alerte"("documentId");

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
