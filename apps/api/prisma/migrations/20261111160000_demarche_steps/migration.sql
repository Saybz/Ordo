-- Étapes ordonnées d'une Démarche (remplace nextAction libre).
CREATE TABLE "DemarcheStep" (
    "id" TEXT NOT NULL,
    "demarcheId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "doneAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DemarcheStep_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DemarcheStep_demarcheId_position_idx" ON "DemarcheStep"("demarcheId", "position");

ALTER TABLE "DemarcheStep" ADD CONSTRAINT "DemarcheStep_demarcheId_fkey" FOREIGN KEY ("demarcheId") REFERENCES "Demarche"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Migre l'ancienne prochaine action en première étape.
INSERT INTO "DemarcheStep" ("id", "demarcheId", "label", "position", "doneAt", "createdAt")
SELECT
    'c' || substr(md5(random()::text || d.id || clock_timestamp()::text), 1, 24),
    d.id,
    trim(d."nextAction"),
    0,
    NULL,
    CURRENT_TIMESTAMP
FROM "Demarche" d
WHERE d."nextAction" IS NOT NULL AND length(trim(d."nextAction")) > 0;

ALTER TABLE "Demarche" DROP COLUMN "nextAction";
