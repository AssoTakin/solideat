# SOLID'EAT - Plateforme de cuisine collaborative entre particuliers

> Dernière mise à jour : 2026-12-28
> Journal des changements : `CHANGELOG.md`

**SOLID'EAT** est une plateforme qui permet aux particuliers de partager leurs repas cuisinés, de réduire le gaspillage alimentaire et de créer du lien social autour de la cuisine.

## 📋 Vue d'ensemble

SOLID'EAT connecte les cuisiniers amateurs qui ont préparé trop de repas avec des personnes qui souhaitent récupérer ces repas. La plateforme gère les réservations, les quotas, les notations et un système de bonus pour encourager le partage.

## 🏗️ Architecture

- **Frontend** : React 18+ avec TypeScript, Vite, Redux Toolkit, React Hook Form, Zod, Axios
- **Backend** : Node.js 20 avec Express.js et TypeScript
- **ORM** : Prisma
- **Base de données** : Supabase PostgreSQL (ou PostgreSQL 15+ avec Prisma ORM)
- **Cache/Queue** : Redis 7+ (en production : service **Railway Redis**, joint par URL interne)
- **Stockage** : Cloudinary (images)
- **Paiements** : Stripe (repas 5 € + commission 1 € + pourboire, Stripe Connect Express pour les cuisiniers)

## 💶 Modèle économique et accès (offre de lancement 2027)

Le produit a changé de logique en décembre 2026 : **rien n'est payant pour vendre**. L'abonnement premium n'est plus un produit vendu, il est **inclus gratuitement** pendant l'offre de lancement.

**Prix et rémunération**

- **Prix d'un repas figé à 5 €** (constante `meal.service.ts`). Pas de fourchette, pas de négociation : au-delà, l'activité bascule dans la restauration au sens juridique (HACCP, TVA, cotisations).
- **Commission Solideat de 1 € par repas vendu**, prélevée via `application_fee_amount` (Stripe Connect).
- **Franchise : commission offerte sur les 10 premiers repas vendus** de chaque cuisinier.
- **Pourboire facultatif de 0 à 3 €**, intégralement reversé au cuisinier et **jamais commissionné**.
- Frais Stripe estimés : `25 + round(montant × 1,5 %)` centimes, soit **0,33 € sur un repas de 5 €**.

Nets cuisinier : **3,67 €** (commission 1 €) · **4,67 €** (franchise) · **6,64 €** (franchise + pourboire 2 €).

**Versement au cuisinier (KYC par cuisinier)**

Le KYC n'est pas une étape de la plateforme : **chaque cuisinier a son propre compte Stripe Connect Express** et fait vérifier sa propre identité (pièce d'identité, adresse, date de naissance, IBAN) avant de pouvoir encaisser. Solideat n'a aucune vérification globale à passer : son compte plateforme est déjà actif.

- Cuisinier vérifié → **destination charge** : sa part part sur son compte **au moment du paiement**.
- Cuisinier non vérifié → le paiement est encaissé sur la plateforme, les fonds sont **mis en attente** sur la réservation (`payoutAmount`, `payoutPendingReason = kyc_incomplete`) et lui sont versés automatiquement dès que son compte devient capable de recevoir (webhook `account.updated`, plus un rattrapage quotidien à 03:30).
- Garde-fou : au-delà de **3 repas payants vendus sans KYC** (`PAID_MEALS_KYC_LIMIT` dans `backend/src/services/access.service.ts`), la vente est bloquée, avec e-mail et rappel dans le tableau de bord. Le compteur restant (`paidMealsBeforeBlock`) est renvoyé par `GET /api/users/me/connect-status` et par `GET /api/users/me`, et affiché dans le tableau de bord et l'écran de création de repas.
- Relances automatiques : un job quotidien (`backend/src/jobs/kyc.jobs.ts`, 04:15) relance par e-mail **et** notification in-app les cuisiniers dont le compte Connect n'est pas prêt, à **J+3** puis **J+7** après la création du compte (`kycReminderStage`), y compris s'ils n'ont jamais vendu. Il resynchronise le statut auprès de Stripe avant chaque envoi et ne relance jamais un compte déjà vérifié, ni quand l'état Stripe est inconnu, ni un compte de plus de 30 jours (considéré comme abandonné).
- Le reversement est **idempotent** (`payoutTransferId`) et utilise toujours le net réellement dû, pourboire compris.

**Droits accordés à tous pendant l'offre de lancement**

| Droit | Membre gratuit | Abonné payant (hérité) |
|---|---|---|
| Repas publiés / semaine | 3 | 3 |
| Annulations / mois | 12 | 12 |
| Rayon de visibilité | 20 km | 20 km |
| Filtres avancés, masquage, statistiques | inclus | inclus |
| Vente de repas | gratuite | gratuite |

L'offre court **6 mois, prolongée de 6 mois** si l'utilisateur a publié au moins un repas dans les 60 jours (`launchGrantUntil`, `launchGrantExtended`). Les **100 premiers cuisiniers** reçoivent en plus un **badge Membre Fondateur** permanent (`isFounder`, `founderNumber`).

**Source de vérité des droits : le backend.** `backend/src/services/access.service.ts` calcule les droits (`getEntitlements`) ; `GET /api/users/me` renvoie un objet `entitlements` et `GET /api/subscriptions/current` renvoie `isPremium` / `hasLaunchGrant`. **Le frontend ne doit jamais déduire un droit de `subscriptionType` seul** — il lit `entitlements.isPremium` (avec repli historique sur `active`).

**Variables d'environnement ajoutées** : `FOUNDER_COHORT_SIZE` (défaut `100`). Le job `jobs/launch.jobs.ts` prolonge les dotations chaque nuit à 04:00.

**Migration** : `backend/prisma/migrations/20261223120000_launch_grant_founder_tip` (strictement additive — `ADD COLUMN IF NOT EXISTS`). En production, `npm start` exécute `prisma migrate deploy`.

Détail complet : `docs/pm/OFFRE_LANCEMENT_2027.md` et `docs/pm/MODELE_ECONOMIQUE_2027.md`.

## 📁 Structure du projet

```
solideat/
├── backend/          # API Backend (Node.js + Express + Prisma)
├── frontend/         # Application React
└── docs/             # Documentation (analyst, pm, archi, story-creator, ux, scrum)
```

## 🚀 Démarrage rapide

### Prérequis

- Node.js 18+ installé
- PostgreSQL 15+ installé et configuré (ou Supabase)
- Redis 7+ installé et configuré (ou service cloud ; en production : service Redis Railway)
- Comptes API externes :
  - Google Maps API (géocodage)
  - SendGrid (emails)
  - Twilio (SMS)
  - Cloudinary (images)
  - Stripe (paiements)

### Installation

1. **Cloner le repository**
   ```bash
   git clone https://github.com/AssoTakin/solideat.git
   cd solideat
   ```

2. **Installer les dépendances**
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

3. **Configurer les variables d'environnement**
   
   Copier les fichiers `.env.example` et remplir les valeurs :
   ```bash
   # Backend
   cp backend/.env.example backend/.env
   
   # Frontend
   cp frontend/.env.example frontend/.env
   ```

4. **Initialiser la base de données**
   ```bash
   cd backend
   npx prisma migrate dev
   npx prisma generate
   ```

5. **Démarrer les services**
   
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm run dev
   
   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

## 📚 Documentation

Toute la documentation du projet se trouve dans le dossier `/docs` :

- **ANALYST** : Analyse complète du projet
- **PM** : Spécifications fonctionnelles
- **ARCHITECT** : Architecture technique détaillée
- **STORY-CREATOR** : User Stories avec critères d'acceptation
- **UX** : Design System et maquettes
- **SCRUM** : Planification des sprints
- **DEV** : Guides de développement et déploiement

## 🧪 Tests

```bash
# Backend unitaires
cd backend
npm test              # 211 tests unitaires (33 suites)

# Backend E2E premium (clés Stripe test requises)
cd backend
npx jest src/e2e/premium-flow.e2e.test.ts --testTimeout=60000

# Backend E2E staging Railway (clés Stripe test requises)
cd backend
npx jest src/e2e/premium-flow.staging.e2e.test.ts --testTimeout=60000

# Frontend
cd frontend
npm test              # Tests unitaires
npm run test:e2e      # Tests E2E (Playwright)
```

## 🔧 Scripts disponibles

### Backend
- `npm run dev` : Démarre le serveur en mode développement
- `npm run build` : Compile TypeScript
- `npm run start` : Démarre le serveur en production
- `npm test` : Lance les tests unitaires
- `npm run lint` : Vérifie le code avec ESLint
- `npm run format` : Formate le code avec Prettier

### Frontend
- `npm run dev` : Démarre le serveur de développement
- `npm run build` : Build de production
- `npm run preview` : Prévisualise le build de production
- `npm test` : Lance les tests
- `npm run lint` : Vérifie le code avec ESLint
- `npm run format` : Formate le code avec Prettier

## 📝 Workflow Git

- **Branches principales** :
  - `main` : Code en production (déployé automatiquement sur Railway + Vercel)
  - `dev/local-work` : Branche de travail active
  - `feature/US-XXX` : Branches pour chaque User Story

- **Convention de commits** : `type(scope): description [US-XXX]`
  - Types : `feat`, `fix`, `test`, `docs`, `refactor`, `style`, `chore`

- **Règle** : ne jamais push directement sur `main`. Pousser sur `dev/local-work`, puis merger dans `main` via une PR ou un merge `--no-ff` avec validation.

## ✅ Intégration continue

`.github/workflows/ci.yml` s'exécute sur chaque pull request, sur push vers `main` et `dev/local-work`, et manuellement (`workflow_dispatch`). Deux jobs indépendants, Node 20 et cache npm :

| Job | Étapes |
|---|---|
| `backend` | `npm ci` → `prisma generate` → `tsc --noEmit` → `jest --forceExit --ci` |
| `frontend` | `npm ci` → `tsc --noEmit` → `vitest run` → `vite build` |

- `concurrency` avec `cancel-in-progress` : un push qui en remplace un autre annule la CI précédente au lieu de la laisser tourner.
- `npm` ignore les scripts de build de `prisma` hors besoin ; `prisma generate` est lancé explicitement car le client n'est pas versionné.
- **Les `package-lock.json` de `backend/` et `frontend/` sont versionnés** et ne doivent jamais être réignorés : sans eux, `npm ci` n'a rien à installer et le cache de `actions/setup-node` échoue sur `Some specified paths were not resolved, unable to cache dependencies`. C'était la cause de la CI rouge entre son ajout et le 2026-12-28 ; un fichier de lock modifié sans `package.json` correspondant est désormais visible dans le diff.
- Un job rouge n'est pas un détail de confort : c'est ce qui empêche un merge sans vérification. Le pousser sur `main` le rend bloquant sur la branche de production.

## 🚀 Déploiement

### Production

| Composant | Service | URL |
|---|---|---|
| Frontend | Vercel | `https://solid-eat.com` |
| Frontend | Vercel | `https://solid-eat.fr` |
| Backend | Railway | `https://api.solid-eat.com` |
| Base de données | Supabase | PostgreSQL |
| Cache | Railway (Redis Key Value) | Redis, URL interne `redis://…` |

### Environnements

| Environnement | Branche | Backend | Stripe | Usage |
|---|---|---|---|---|
| Local | `dev/local-work` | `npm run dev` | Test (`sk_test_...`) | Développement |
| Staging | `main` | `solideat-staging` sur Railway | Test (`sk_test_...`) | Tests E2E |
| Production | `main` | `solideat` sur Railway | Live (`sk_live_...`) | Production |

Voir `docs/dev/STATUT_DEPLOIEMENT.md` et `docs/dev/VARIABLES_RAILWAY.md` pour les détails complets.

### Cache Redis et notifications push (VAPID)

| Variable | Service | Rôle |
|---|---|---|
| `REDIS_URL` | backend | URL du cache. Référence Railway `${{Redis.REDIS_URL}}` : la valeur reste interne au projet. |
| `VAPID_PUBLIC_KEY` | backend | Clé publique Web Push, servie au navigateur par `GET /api/push/key`. |
| `VAPID_PRIVATE_KEY` | backend | Clé privée Web Push (secret, jamais exposée ni versionnée). |
| `VAPID_SUBJECT` | backend | Identité de l'émetteur (`https://solid-eat.com` en production). |

- **Sans `REDIS_URL`, le client retombe sur `redis://localhost:6379`** (`backend/src/config/redis.ts`), une adresse qui n'existe pas dans le conteneur : le log `[Redis] connection error:` se répète indéfiniment. Le cache bascule alors sur une `Map` mémoire **propre à chaque instance** : codes de vérification perdus au redéploiement, compteur anti-brute-force de connexion (5 essais / 30 min) remis à zéro à chaque redéploiement et non partagé entre instances.
- **`GET /health` sonde Redis** (ping borné à 400 ms) et renvoie `redis: connected | unavailable | timeout`. Le champ n'affecte pas le code HTTP : le cache est optionnel par conception, une panne Redis ne doit pas faire échouer la sonde de la plateforme.
- **Les clés VAPID doivent être posées une fois en production et ne jamais être régénérées.** Un abonnement push est lié à la clé publique : changer la paire rend silencieusement muets tous les abonnements déjà enregistrés. C'est pourquoi le back **ne génère plus de paire en production** (il logue une erreur explicite si les variables manquent) ; la génération automatique dans `.env` reste réservée au développement.
- Test de bout en bout du push : ouvrir la page « Notifications » du site sur un vrai appareil, accepter, puis déclencher une notification (nouvelle réservation ou message) — un abonnement accepté mais aucun message reçu signale une paire VAPID qui a changé ou un service worker absent.
- **Contrat de charge entre le back et le service worker** : `POST /api/push/subscribe` enregistre l'abonnement ; le back envoie `{ title, body, icon, badge, data: { …, link } }` et `frontend/public/sw.js` affiche `body` (l'ancien nom `message` reste accepté). Toute nouvelle clé ajoutée côté `push-notification.service.ts` doit être lue par le service worker, sinon la notification s'affiche vide sans erreur : `frontend/src/__tests__/service-worker-push.test.ts` charge le `sw.js` réel et vérifie l'appel à `showNotification`.

### CORS et préversions Vercel

L'API n'accepte que les origines déclarées, plus les préversions Vercel du projet.

| Variable | Rôle |
|---|---|
| `FRONTEND_URL` | Origines autorisées, séparées par des virgules (ex. `https://solid-eat.com,https://solid-eat.fr`). Les variantes `www` sont ajoutées automatiquement. |
| `CORS_EXTRA_ORIGINS` | Origines ponctuelles supplémentaires (staging, tunnel local, domaine de test), séparées par des virgules. |

- Les URL de préversion (`https://solideat-<hash>-<équipe>.vercel.app`, `https://solideat-git-<branche>-<équipe>.vercel.app`) sont acceptées automatiquement : elles changent à chaque commit et n'ont pas à être listées. Le motif est ancré sur `solideat` — `solideat.evil.vercel.app` ou `solid-eat.com.evil.com` sont refusés.
- Une origine refusée ne provoque **pas** d'erreur serveur : l'API répond sans en-tête CORS (le navigateur bloque) et journalise `[CORS] Origine refusée: …`.
- ⚠️ Une préversion appelle la **même API et la même base** que la production. Ne pas tester de paiement réel depuis une préversion sans précaution.

### Comptes, connexion et liens envoyés par email

- **Les emails sont stockés et recherchés en minuscules, sans espaces.** `backoffice` et API normalisent la saisie (`src/utils/email.ts` → `normalizeEmail`) avant toute recherche : `Sam@Gmail.com` et `sam@gmail.com` désignent le même compte. Sans cette normalisation, une majuscule ou un espace de copier-coller produisait « Email ou mot de passe incorrect » sur un compte pourtant valide.
- **Tous les liens des emails partent de la première origine de `FRONTEND_URL`** (`frontendBaseUrl`) : si la variable liste plusieurs origines pour le CORS (`https://solid-eat.com,https://solid-eat.fr`), l'interpoler telle quelle casserait le lien (`https://solid-eat.com,https://solid-eat.fr/auth/reset-password?…`). Le slash final est retiré.
- **Le domaine des adresses d'envoi est `solid-eat.com`, jamais `solideat.fr`** : `solideat.fr` n'a aucune zone DNS (ni A, ni MX, ni TXT), donc toute adresse `@solideat.fr` est morte — les e-mails partent alors en 550 sans que l'application ne signale d'erreur. Les valeurs par défaut du code (`EMAIL_FROM`, `VAPID_SUBJECT`, adresse de support de la page Aide) pointent sur `solid-eat.com` / `contact@solid-eat.com`. En production, `EMAIL_FROM` doit être posé explicitement dans les variables Railway : sans lui, le code retombe sur son défaut.
- **Les deux domaines du projet sont autorisés en dur.** `solid-eat.com` et `solid-eat.fr` servent le même bundle et la même API ; `PUBLIC_ORIGINS` (`backend/src/config/cors.ts`) les accepte avec et sans `www`, indépendamment de `FRONTEND_URL`. Sinon le `.fr` renvoie « Erreur lors de la connexion » alors que l'API répond correctement — symptôme trompeur qui fait croire à un problème de compte.
- **Réinitialisation du mot de passe** : `POST /auth/forgot-password` répond toujours `200` (ne révèle pas l'existence du compte) et envoie un lien `https://solid-eat.com/auth/reset-password?token=…` valable **1 heure**. Si aucun email n'arrive, vérifier d'abord la graphie exacte de l'adresse — une adresse inconnue ne déclenche aucun envoi, silencieusement.
- **La connexion ne dépend ni de Redis ni d'un service externe** : JWT signé à la volée, aucun jeton stocké côté serveur. Une panne Redis dégrade le cache, pas l'authentification.

## 💾 Sauvegarde et restauration

Deux scripts, éprouvés par une restauration réelle (pas seulement un `pg_dump` supposé bon).

| Script | Rôle |
|---|---|
| `scripts/backup-db.sh` | `pg_dump -Fc` via l'image `postgres:17`, vérification `pg_restore -l`, chiffrement AES256 (GPG) si `BACKUP_PASSPHRASE` est fourni, empreinte SHA-256. |
| `scripts/restore-db.sh` | Déchiffre puis restaure dans une base de contrôle et affiche les compteurs `User` / `Meal` / `_prisma_migrations`. |

```bash
# Sauvegarde chiffrée
DIRECT_URL='postgresql://…:5432/postgres' BACKUP_PASSPHRASE='…' ./scripts/backup-db.sh ./backups

# Contrôle : restauration dans une base jetable
TARGET_DATABASE_URL='postgresql://postgres:…@127.0.0.1:5544/postgres' \
BACKUP_PASSPHRASE='…' ./scripts/restore-db.sh ./backups/solid-eat-<horodatage>.dump.gpg
```

- **La version du client `pg_dump` doit être ≥ celle du serveur** (Supabase : PostgreSQL 17). Un binaire local en 16 produit `aborting because of server version mismatch` ; les scripts passent donc par Docker, jamais par le `pg_dump` du poste.
- **L'URL doit pointer sur le port direct `5432`.** Le pooler `6543` (`pgbouncer=true`) ne supporte pas le protocole de `pg_dump` : les scripts refusent explicitement une URL en 6543.
- **Restauration de référence (2026-12-28)** : dump de 569 530 octets, 514 objets, restauration dans `postgres:17` → 24 `User`, 10 `Meal`, 6 `Reservation`, 13 `_prisma_migrations`, identiques à la production. Les erreurs `relation "vault.secrets" does not exist` sont normales : ce sont des schémas internes à Supabase, absents d'un PostgreSQL standard, et sans effet sur les tables applicatives.
- **Automatisation** : `.github/workflows/backup-db.yml` (dimanche 03:00 UTC, `workflow_dispatch` manuel) appelle `scripts/backup-db.sh` et publie le dump chiffré en artefact de workflow (conservation 90 jours). Deux secrets de dépôt sont requis — `SUPABASE_DIRECT_URL` (port 5432) et `BACKUP_PASSPHRASE` — **posés le 2026-12-28** ; la phrase de chiffrement est conservée dans le `.env` du profil d'exploitation (600) car **sans elle aucun dump n'est déchiffrable**. Un job muet laisserait croire à une sauvegarde inexistante : le workflow échoue si un secret manque.
- **L'empreinte `.sha256` doit être écrite en chemin relatif.** Avec `sha256sum "$FINAL"` le fichier contenait `/home/runner/work/_temp/backups/…` et devenait invérifiable hors du runner (`sha256sum -c` → `No such file or directory`) : le dump n'était plus contrôlable après téléchargement. Le script écrit désormais le nom de base, et l'étape « Empreinte » du workflow valide la somme (`… .dump.gpg: OK`) avant l'upload.
- **Preuve de bout en bout (2026-12-28)** : artefact du run `52323810373` téléchargé depuis GitHub, SHA-256 recalculé puis déchiffré avec la `BACKUP_PASSPHRASE` réelle et restauré dans `postgres:17` → 24 `User`, 10 `Meal`, 13 `_prisma_migrations`, identiques à la production. Un run ultérieur (`52324589980`, 52 s) a refait la chaîne complète avec le contrôle de somme portable.
- **Limite connue** : un artefact GitHub n'est pas un stockage hors site durable (90 jours, lié au dépôt). La cible suivante est un bucket objet (R2/B2/S3) + rétention longue, à ajouter quand un secret de destination existera.

## ⚖️ Pages légales

| Route | Contenu |
|---|---|
| `/mentions-legales` | Éditeur, hébergeurs, prestataire de paiement, propriété intellectuelle, médiation, signalement LCEN. |
| `/cgu` | CGU/CGV : objet, obligations du cuisinier (hygiène, allergènes INCO), prix et frais, reversement Stripe Connect, annulation, avis, sanctions, droit applicable. |
| `/confidentialite` | RGPD : données, bases légales, sous-traitants, transferts hors UE, durées, droits, cookies, sécurité. |

- Les informations d'entité sont centralisées dans `frontend/src/config/legal.ts` : **tant qu'un champ obligatoire est vide, chaque page affiche un bandeau « document en cours de finalisation »**. Ne pas retirer ce garde-fou avant d'avoir renseigné raison sociale, forme juridique, SIRET/RCS, siège, directeur de publication et médiateur de la consommation.
- **Entité éditeur : l'association TAKA INSIDE** (SIRET 914 156 666 00010, RNA W133035692, siège statutaire 1 boulevard de la Pérouse, 13008 Marseille). SOLID'EAT n'est pas une personne morale distincte : la plateforme est éditée et exploitée par l'association, qui perçoit les frais de service. `LEGAL_BRAND_NOTE` affiche ce rattachement en tête des mentions légales, et les CGU nomment l'association éditrice. Le compte Stripe plateforme (`acct_1L5u5cEKzPeYzUoc`) est celui de cette même association : mentions légales et profil Stripe doivent rester alignés. Décision, seuils de bascule vers une SAS et variantes écartées : `docs/pm/ENTITE_JURIDIQUE_LANCEMENT.md`. Formulation d'extension de l'objet statutaire et procédure d'AGE : `docs/pm/OBJET_STATUTAIRE_EXTENSION.md`.
- **Seul champ légal encore vide : le médiateur de la consommation** (obligatoire en B2C, art. L612-1 C. conso). Tant qu'il n'est pas renseigné, le bandeau reste affiché — c'est voulu, on n'invente pas un médiateur.
- **Anomalie connue au 2026-12-30** : la base SIRENE affiche encore l'ancien siège (51 avenue André Zénatti) alors que le récépissé préfectoral du 17/05/2024 acte le 1 boulevard de la Pérouse. **La déclaration préfectorale est faite et suffit** (récépissé n° W133035692 du 17/05/2024 ; l'insertion au JOAFE est facultative et le récépissé fait foi). Ce qui manque est la mise à jour du répertoire SIRENE, qui relève de l'**INSEE** et non du guichet unique : formulaire associations `https://www.insee.fr/fr/information/7936646` (Siren 914156666, « Modification de la situation hors APE », récépissé + statuts en pièce jointe). Ne pas renvoyer vers e-modification : la formalité est déjà accomplie. Vérification : `https://recherche-entreprises.api.gouv.fr/search?q=914156666`.
- Le pied de page (`components/LegalFooter.tsx`, présent sur l'accueil) et le lien « Conditions Générales d'Utilisation » de l'inscription pointent sur ces routes ; l'ancien onglet CGU de `/help` reste accessible mais n'est plus le point d'entrée.
- Les règles rédigées sont celles **réellement appliquées par le code** : frais de service 1 € offerts sur les 10 premiers repas servis (`access.service.ts`), pourboire facultatif 0–3 €, annulation jusqu'à 7 h avant le retrait avec quotas. Un texte légal qui promet un comportement absent du code est un risque juridique, pas de la documentation.
- **Écart fonctionnel à traiter** : il n'existe aucun endpoint de remboursement Stripe. Une réservation payée puis annulée n'est donc remboursable que manuellement depuis le dashboard Stripe — les pages légales l'assument en orientant vers le support, mais l'automatisation manque.

## 📄 Licence

[À définir]

## 👥 Équipe

Développement suivant la méthode d'orchestration BMAD avec les agents :
- ANALYST, PM, ARCHITECT, UX, SCRUM-MASTER, STORY-CREATOR, DEV, TESTER
