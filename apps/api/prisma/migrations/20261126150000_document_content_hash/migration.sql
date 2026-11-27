-- Empreinte fichier pour dédoublonnage (import Boîte / suite #163).

ALTER TABLE "Document" ADD COLUMN "contentHash" TEXT;

CREATE INDEX "Document_ownerId_contentHash_idx" ON "Document"("ownerId", "contentHash");
