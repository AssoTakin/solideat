# Build Notes - Solideat

**Projet** : Solideat / solid-eat.com  
**Repo** : github.com/AssoTakin/solideat  
**Branche active** : `dev/local-work`  
**Branche production** : `main`  
**Dernière mise à jour** : 2026-12-28

> ⚠️ Les sections datées ci-dessous sont **historiques**. Les chiffres (nombre de tests, bundle) et les écarts listés ont été corrigés depuis : voir `CHANGELOG.md` pour l'état courant. En particulier, les routes Stripe Connect existent (`createConnectAccount`, `getConnectStatus`, onboarding) et le garde-fou KYC de 3 repas payants est implémenté avec relances J+3/J+7.

---

## 🩺 Santé production (2026-09-14)

|| Service | URL | Statut |
||---|---|---|
|| Frontend | https://solid-eat.com | HTTP 200 |
|| Backend | https://api.solid-eat.com | HTTP 200 |
|| Backend health DB | https://api.solid-eat.com/health | database: connected |
|| Staging | https://solideat-staging-staging.up.railway.app/health | HTTP 200 |

### Tests backend
- **166/166 passent** ✅
- Build frontend : ✅

### Écarts détectés pendant la vérification E2E
- Le backend ne dispose pas encore des routes Stripe Connect pour les cuisiniers (`/api/stripe/connect-account`, `/api/stripe/onboarding-link`, `/api/stripe/connect-status`).
- La création d’un repas premium (5€) est bloquée en production par cette absence.
- Le webhook `account.updated` Stripe n’a pas de handler backend visible.
- Le frontend mentionne Stripe Connect (page `SellerConnect`, `PremiumMealSaleAudit`) mais le backend ne l’expose pas.

---

## 🔀 Workflow Git

1. Toujours travailler sur `dev/local-work`.
2. Toujours faire `git pull --ff-only` avant de commencer.
3. Ne jamais push directement sur `main`.
4. Créer un tag de rollback avant toute opération non triviale.

### Commandes courantes

```bash
git checkout dev/local-work
git pull --ff-only origin dev/local-work
```

---

## 📈 Avancement global

| Indicateur | Valeur |
|---|---|
| Sprints terminés | 10/10 (P0 complété) |
| User stories | 44/54 (~81 %) |
| Points | ~212/250 (~85 %) |
| Tests unitaires | 124/124 passent (100 %) |
| Compilation | ✅ Backend + Frontend |

### Sprints terminés

- Sprint 1 : Authentification
- Sprint 2 : Gestion des repas
- Sprint 3 : Réservation
- Sprint 4 : Messagerie
- Sprint 5 : Sauvez-les
- Sprint 6 : Notation
- Sprint 7 : Tâches automatiques
- Sprint 8 : Notifications
- Sprint 9 : Abonnements, géolocalisation, dashboard, sanctions
- Sprint 10 : Finalisation MVP P0

### Reste à faire (P1)

- ~~Impact environnemental (US-026)~~ ✅
- ~~Bonus donateur (US-027, US-028)~~ ✅
- ~~Badges (US-032)~~ ✅
- ~~Annulation abonnement (US-036)~~ ✅ — implémentée + réactivation + statut "annulation programmée"
- ~~Notifications push (US-038)~~ ✅ — service-worker, API registration, événements critiques
- ~~Expiration bonus (US-051)~~ ✅ — job quotidien `bonus.jobs.ts`
- ~~Renouvellement abonnements (US-054)~~ ✅ — job quotidien `subscription.jobs.ts`, respecte `cancelAtPeriodEnd`

### Fix tests - 2026-08-25

- Problème : `npm test` restait bloqué après avoir passé 124/124 tests à cause de handles asynchrones non fermés.
- Cause racine : ioredis tente des reconnexions infinies dans l'environnement de test (où Redis n'est pas disponible), laissant des sockets ouverts à chaque test qui importe un service utilisant le cache.
- Solution propre : ajout de `retryStrategy: () => null` dans `backend/src/config/redis.ts` quand `NODE_ENV === 'test'`. Pas de `forceExit`.
- Résultat : `npm test` passe en ~8 s sans timeout et sans forcer la sortie.

### Fichiers clés modifiés ce tour

- `backend/src/config/redis.ts` : désactive les reconnexions Redis en test
- `backend/jest.config.js` : retire le `forceExit` temporaire
- `docs/dev/AVANCEMENT_GLOBAL.md` : compteur tests 124/124
- `references/build-notes.md` : fix tests documenté

### Fichiers clés modifiés tour précédent

- `backend/prisma/schema.prisma` : champs `stripeSubscriptionStatus`, `subscriptionCancelAtPeriodEnd`
- `backend/src/services/subscription.service.ts` : `cancelSubscription`, `reactivateSubscription`, statut retourné
- `backend/src/controllers/subscription.controller.ts` : route `reactivateSubscription`
- `backend/src/routes/subscription.routes.ts` : `PATCH /subscriptions/reactivate`
- `backend/src/services/stripe.service.ts` : `cancelSubscription`, `reactivateSubscription` déjà présentes
- `backend/src/jobs/subscription.jobs.ts` : nettoyage statut annulation, champs synchronisés
- `backend/src/services/push-notification.service.ts` : helpers `sendMessageNotification`, `sendReviewReminderNotification`
- `backend/src/services/message.service.ts` : push sur nouveau message
- `backend/src/services/reservation.service.ts` : push sur nouvelle réservation
- `backend/src/jobs/meal.jobs.ts` : push sur rappel d'avis
- `backend/src/services/email.service.ts` : email réactivation abonnement
- `frontend/src/services/subscription.service.ts` : méthode `reactivateSubscription`, types étendus
- `frontend/src/pages/SubscriptionPlans.tsx` : UI réactivation + bannière "annulation programmée"

- `backend/src/controllers/stripe.controller.ts`
- `frontend/src/pages/ReserveMeal.tsx`
- `frontend/src/pages/CreateMeal.tsx`

---

## 💰 Flow premium (5 € / repas)

- Cuisinier Premium crée un repas à 5 €.
- Mangeur Premium réserve et paie via Stripe PaymentElement.
- Reversement automatique : 4 € au cuisinier, 1 € de frais plateforme.
- Webhook `payment_intent.succeeded` met à jour la réservation.
- Statut final : `PAYOUT_DONE`.

### Fichiers clés

- `backend/src/services/meal.service.ts`
- `backend/src/services/reservation.service.ts`
- `backend/src/services/stripe.service.ts`
- `backend/src/controllers/stripe.controller.ts`
- `frontend/src/pages/ReserveMeal.tsx`
- `frontend/src/pages/CreateMeal.tsx`

---

## 🛠 Commandes utiles

### Healthcheck

```bash
bash scripts/healthcheck.sh
```

### Développement local

```bash
# Backend
cd backend
npm run dev

# Frontend
cd frontend
npm run dev
```

### Prisma

```bash
cd backend
npx prisma migrate status
npx prisma studio
```

---

## 🚨 Points de vigilance

- Branche `dev/local-work` est la seule branche de travail.
- Rollback : utiliser le tag local `rollback-YYYYMMDD-HHMMSS` créé avant chaque intervention.
- Documentation source de vérité : `docs/dev/AVANCEMENT_GLOBAL.md` doit rester synchronisée.
- Scope fundraise : France uniquement, Bénin exclu.

---

## 📚 Références

- `docs/dev/AVANCEMENT_GLOBAL.md`
- `docs/dev/STATUS_APPLICATION.md`
- `docs/dev/POINT_SITUATION.md`
- `docs/PREMIUM_MEAL_SALE_AUDIT.md`

---

## 2026-12-23 — Audit d'état avant clôture d'année

Relevés directs (aucune supposition) :

- `solid-eat.com` 200, `api.solid-eat.com/health` 200 `database: connected`.
- `GET /api/meals` → `total: 0` : **aucune offre en production**.
- Stripe live servi (`pk_live_51L5u5cEKzPeYzUo…`) ; `/api/users/me/connect-status` répond 401 (route protégée présente).
- `main` = `3c300df` (2026-11-09), merge sans contenu nouveau ; dernier commit fonctionnel `b8c4509` (2026-09-19).
- Build frontend (9,27 s) et backend (`tsc`) OK ; `jest --forceExit` → 25 suites / 166 tests.
- **Aucun `package-lock.json`** : lockfiles dans `.gitignore`, donc `npm ci` impossible et déploiements non reproductibles.
- Domaines (RDAP) : `solid-eat.com` expire **2027-01-23**, `solid-eat.fr` 2028-01-23. Certificats TLS jusqu'en février 2027.

Blocages identifiés : offre vide, KYC Stripe Connect du compte `acct_1UFfg6EGDGcAZc9q` non revérifié depuis le 2026-09-15, renouvellement de domaine imminent, absence totale d'actifs de levée (deck, modèle financier, KPI, cap table) et portage associatif incompatible avec une levée en equity.

Limite d'accès : les valeurs des variables Railway sont masquées pour les applications connectées et aucune `DATABASE_URL` / `STRIPE_SECRET_KEY` n'est présente dans l'environnement du bot — les KPI base (users, repas historiques, GMV) restent à relever avec un accès direct.

---

*Document maintenu par SolidProjectBot. Mettre à jour après chaque changement non trivial.*
