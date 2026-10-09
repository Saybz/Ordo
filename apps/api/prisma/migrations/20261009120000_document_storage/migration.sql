-- AlterTable
ALTER TABLE "Document" ADD COLUMN "storageKey" TEXT NOT NULL;
ALTER TABLE "Document" ADD COLUMN "mimeType" TEXT NOT NULL;
ALTER TABLE "Document" ADD COLUMN "sizeBytes" INTEGER NOT NULL;
ALTER TABLE "Document" ADD COLUMN "originalFilename" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Document_storageKey_key" ON "Document"("storageKey");
