# Journal des modifications — SOLID'EAT

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Dates au format AAAA-MM-JJ.

L'historique antérieur à cette date n'est pas reconstitué : il reste consultable via `git log` et les documents de `docs/dev/`.

## [Unreleased]

### Ajouté
- `docs/pm/MODELE_ECONOMIQUE_2027.md` : diagnostic des trois défauts du modèle, point d'équilibre (7 repas/mois), modèle en trois couches (C2C / Pro / Collectivités), abandon de l'abonnement premium comme produit, véhicule juridique (SAS + ESUS), scénarios et seuils de décision.
- `docs/pm/OFFRE_LANCEMENT_2027.md` : offre de lancement « Membre Fondateur » (droits, règles, économie, 3 variantes, campagne, implémentation technique, découpage en US, risques).
- `docs/scrum/POINT_PROJET_2026-12-23.md` : point projet complet avec vérifications de production, échéances domaines/certificats, état du dépôt et plan de relance.
- `CHANGELOG.md` à la racine du dépôt.

### Modifié
- `docs/pm/OFFRE_LANCEMENT_2027.md` : **variante C retenue** (premium 6 + 6 mois conditionnels, vente offerte aux 100 premiers cuisiniers, badge Fondateur) ; **prix maintenu à 5 €** (proposition 3–15 € retirée, §5 bis) ; ajout du pourboire optionnel et de la franchise de commission sur les 10 premiers repas ; US-079 et US-080 ajoutées (34 pts).
- `docs/dev/AVANCEMENT_GLOBAL.md` : en-tête réaligné sur l'état vérifié du 2026-12-23 et renvoi vers le point projet.
- `references/build-notes.md` : audit d'état de production et limites d'accès relevées le 2026-12-23.

### Constats à corriger (relevés le 2026-12-23)
- `backend/src/services/email.service.ts:9` : expéditeur par défaut `noreply@solideat.fr`, domaine inexistant (aucun enregistrement DNS, RDAP 404) — risque d'absence totale d'envoi d'e-mails si `EMAIL_FROM` n'est pas défini en production.
- DNS : SPF de `solid-eat.com` limité à Hostinger (Resend couvert par DKIM seulement), `solid-eat.fr` sans SPF/MX/DMARC, DMARC de `solid-eat.com` en `p=none`.
- Vente de repas verrouillée derrière `subscriptionType !== 'FREE'` en 22 emplacements, sans distinction droit offert / abonnement payant.

### À traiter (non planifié)
- Renouvellement du domaine `solid-eat.com` avant le 2027-01-23.
- Commit des `package-lock.json` (actuellement ignorés, ce qui rend `npm ci` impossible et les déploiements non reproductibles).
- Vérification en production du statut Stripe Connect (`transfers` actif) et du versement cuisinier.

## [2026-12-23]

### Vérifié
- Production : `solid-eat.com` 200, `api.solid-eat.com/health` 200 avec base connectée.
- Dépôt : aucune modification fonctionnelle depuis le commit `b8c4509` du 2026-09-19 (merge `3c300df` du 2026-11-09 sans contenu nouveau).
- Qualité : build frontend et backend OK, 166/166 tests backend.
- Activité : 0 repas publié en production.
