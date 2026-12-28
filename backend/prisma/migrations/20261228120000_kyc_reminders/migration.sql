-- Relances KYC : date de création du compte Connect et palier de relance déjà envoyé.
-- Colonnes ajoutées sans perte : valeurs par défaut sûres pour les comptes existants
-- (aucune relance envoyée, date de création inconnue).

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "stripeConnectAccountCreatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "kycReminderStage" INTEGER NOT NULL DEFAULT 0;
