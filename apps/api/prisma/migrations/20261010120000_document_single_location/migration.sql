-- ADR 004 : un Document a un seul emplacement (racine ou un Folder).

-- AlterTable
ALTER TABLE "Document" ADD COLUMN "folderId" TEXT;

-- Reprise des liens M2M : chaque Document garde son lien le plus ancien.
UPDATE "Document" AS d
SET "folderId" = first_link."folderId"
FROM (
    SELECT DISTINCT ON ("documentId") "documentId", "folderId"
    FROM "DocumentFolder"
    ORDER BY "documentId", "createdAt" ASC, "folderId" ASC
) AS first_link
WHERE d."id" = first_link."documentId";

-- DropTable
DROP TABLE "DocumentFolder";

-- CreateIndex
CREATE INDEX "Document_folderId_idx" ON "Document"("folderId");

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "Folder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
