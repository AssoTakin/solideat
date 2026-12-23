-- Offre de lancement 2027 (variante C) : droits de lancement, statut Fondateur, pourboire.
-- Migration strictement additive : aucune colonne existante n'est modifiée ni supprimée.

-- AlterTable User
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "launchGrantUntil" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "launchGrantExtended" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "isFounder" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "founderNumber" INTEGER;

-- AlterTable Reservation : pourboire facultatif (0 à 3 €)
ALTER TABLE "Reservation" ADD COLUMN IF NOT EXISTS "tipAmount" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable Transaction : pourboire + trace de la franchise de commission
ALTER TABLE "Transaction" ADD COLUMN IF NOT EXISTS "tipAmount" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Transaction" ADD COLUMN IF NOT EXISTS "franchiseApplied" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex (rang unique dans la cohorte fondatrice)
CREATE UNIQUE INDEX IF NOT EXISTS "User_founderNumber_key" ON "User"("founderNumber");

-- Backfill : les comptes créés avant l'offre de lancement en bénéficient aussi.
-- Idempotent (WHERE "launchGrantUntil" IS NULL) : une seule exécution effective.
UPDATE "User"
   SET "launchGrantUntil" = NOW() + INTERVAL '6 months'
 WHERE "launchGrantUntil" IS NULL;
