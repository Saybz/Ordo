-- Mémoire des messages vus : survit au disconnect (clé owner + email + gmailMessageId).

ALTER TABLE "BoiteMessage" ADD COLUMN "email" TEXT;

UPDATE "BoiteMessage" AS bm
SET "email" = b."email"
FROM "Boite" AS b
WHERE bm."boiteId" = b."id";

-- Lignes orphelines impossibles en pratique ; sécurité si données incohérentes.
DELETE FROM "BoiteMessage" WHERE "email" IS NULL OR "email" = '';

ALTER TABLE "BoiteMessage" ALTER COLUMN "email" SET NOT NULL;

ALTER TABLE "BoiteMessage" DROP CONSTRAINT "BoiteMessage_boiteId_fkey";

DROP INDEX "BoiteMessage_boiteId_gmailMessageId_key";

ALTER TABLE "BoiteMessage" ALTER COLUMN "boiteId" DROP NOT NULL;

ALTER TABLE "BoiteMessage" ADD CONSTRAINT "BoiteMessage_boiteId_fkey" FOREIGN KEY ("boiteId") REFERENCES "Boite"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE UNIQUE INDEX "BoiteMessage_ownerId_email_gmailMessageId_key" ON "BoiteMessage"("ownerId", "email", "gmailMessageId");

CREATE INDEX "BoiteMessage_ownerId_email_idx" ON "BoiteMessage"("ownerId", "email");
