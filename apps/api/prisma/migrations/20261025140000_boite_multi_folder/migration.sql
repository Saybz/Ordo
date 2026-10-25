-- Boite : PK ownerId → id ; dossier cible optionnel
ALTER TABLE "Boite" ADD COLUMN "id" TEXT;
UPDATE "Boite" SET "id" = "ownerId";
ALTER TABLE "Boite" ALTER COLUMN "id" SET NOT NULL;

ALTER TABLE "Boite" DROP CONSTRAINT "Boite_pkey";
ALTER TABLE "Boite" ADD CONSTRAINT "Boite_pkey" PRIMARY KEY ("id");

ALTER TABLE "Boite" ADD COLUMN "folderId" TEXT;

CREATE UNIQUE INDEX "Boite_ownerId_email_key" ON "Boite"("ownerId", "email");
CREATE INDEX "Boite_ownerId_idx" ON "Boite"("ownerId");
CREATE INDEX "Boite_folderId_idx" ON "Boite"("folderId");

ALTER TABLE "Boite" ADD CONSTRAINT "Boite_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "Folder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- BoiteMessage : vu par Boîte
ALTER TABLE "BoiteMessage" ADD COLUMN "boiteId" TEXT;
UPDATE "BoiteMessage" AS bm
SET "boiteId" = b."id"
FROM "Boite" AS b
WHERE b."ownerId" = bm."ownerId";

DELETE FROM "BoiteMessage" WHERE "boiteId" IS NULL;
ALTER TABLE "BoiteMessage" ALTER COLUMN "boiteId" SET NOT NULL;

DROP INDEX "BoiteMessage_ownerId_gmailMessageId_key";
CREATE UNIQUE INDEX "BoiteMessage_boiteId_gmailMessageId_key" ON "BoiteMessage"("boiteId", "gmailMessageId");
CREATE INDEX "BoiteMessage_boiteId_idx" ON "BoiteMessage"("boiteId");

ALTER TABLE "BoiteMessage" ADD CONSTRAINT "BoiteMessage_boiteId_fkey" FOREIGN KEY ("boiteId") REFERENCES "Boite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Document : origine Boîte (gmail)
ALTER TABLE "Document" ADD COLUMN "boiteId" TEXT;
CREATE INDEX "Document_boiteId_idx" ON "Document"("boiteId");
ALTER TABLE "Document" ADD CONSTRAINT "Document_boiteId_fkey" FOREIGN KEY ("boiteId") REFERENCES "Boite"("id") ON DELETE SET NULL ON UPDATE CASCADE;
