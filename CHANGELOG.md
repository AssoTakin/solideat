# Journal des modifications — SOLID'EAT

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Dates au format AAAA-MM-JJ.

L'historique antérieur à cette date n'est pas reconstitué : il reste consultable via `git log` et les documents de `docs/dev/`.

## [Unreleased]

### Ajouté
- `docs/scrum/POINT_PROJET_2026-12-23.md` : point projet complet avec vérifications de production, échéances domaines/certificats, état du dépôt et plan de relance.
- `CHANGELOG.md` à la racine du dépôt.

### Modifié
- `docs/dev/AVANCEMENT_GLOBAL.md` : en-tête réaligné sur l'état vérifié du 2026-12-23 et renvoi vers le point projet.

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
