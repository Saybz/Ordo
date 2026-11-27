-- CreateTable
CREATE TABLE "PossibleDoublon" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "otherDocumentId" TEXT NOT NULL,
    "reason" TEXT,
    "dismissedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PossibleDoublon_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PossibleDoublon_documentId_key" ON "PossibleDoublon"("documentId");

-- CreateIndex
CREATE INDEX "PossibleDoublon_ownerId_dismissedAt_idx" ON "PossibleDoublon"("ownerId", "dismissedAt");

-- CreateIndex
CREATE INDEX "PossibleDoublon_otherDocumentId_idx" ON "PossibleDoublon"("otherDocumentId");

-- AddForeignKey
ALTER TABLE "PossibleDoublon" ADD CONSTRAINT "PossibleDoublon_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PossibleDoublon" ADD CONSTRAINT "PossibleDoublon_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PossibleDoublon" ADD CONSTRAINT "PossibleDoublon_otherDocumentId_fkey" FOREIGN KEY ("otherDocumentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
