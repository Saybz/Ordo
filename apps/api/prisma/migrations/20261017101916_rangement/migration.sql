-- CreateTable
CREATE TABLE "Rangement" (
    "documentId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "path" TEXT[],
    "dismissedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Rangement_pkey" PRIMARY KEY ("documentId")
);

-- CreateIndex
CREATE INDEX "Rangement_ownerId_dismissedAt_idx" ON "Rangement"("ownerId", "dismissedAt");

-- AddForeignKey
ALTER TABLE "Rangement" ADD CONSTRAINT "Rangement_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rangement" ADD CONSTRAINT "Rangement_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
