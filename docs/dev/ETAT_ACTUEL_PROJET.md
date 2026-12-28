# ÉTAT ACTUEL DU PROJET SOLID'EAT

**Dernière mise à jour** : 2026-12-24  
**Agent** : SolidProjectBot  
**Statut** : Backend + Frontend compilent. API et site en ligne. Cache Redis et notifications push vérifiés en production le 2026-12-23 ; chaîne push exercée de bout en bout en local puis correction du corps vide **déployée en production** le 2026-12-24 (merge `c61a0ea` → `main`, `sw.js` corrigé servi par Vercel).

---

## 🌐 ÉTAT DE LA PRODUCTION

| Service | URL | Statut |
| :-- | :-- | :-- |
| Frontend | https://solid-eat.com | HTTP 200 ✅ |
| Backend | https://api.solid-eat.com/health | HTTP 200 ✅ |
| Cache (Redis) | `https://api.solid-eat.com/health` | `redis: connected` ✅ (2026-12-23) |
| Push (VAPID) | `https://api.solid-eat.com/api/push/key` | clé **fixe** servie ✅ (2026-12-23) |
| Branche locale | `dev/local-work` | alignée sur `origin/main` (`1abcd60`) |
| Dernier commit prod | `1abcd60` | `merge: Redis fiable + notifications push actives en production [US-085]` |

Le détail du dernier incident est dans `CHANGELOG.md` (entrée 2026-12-23) et `docs/dev/VARIABLES_RAILWAY.md`.

---

## ✅ INVENTAIRE TECHNIQUE RÉEL

### Backend (`/tmp/solideat/backend`)

- **Compilation** : `npm run build` ✅ sans erreur
- **Tests unitaires** : 33 suites, **211 tests passent / 211** ✅ (2026-12-23)
- **Services** : 22 services (auth, meal, reservation, review, message, user, subscription, notification, push-notification, badge, bonus-donor, environmental, dashboard, sanction, quota, antigaspi, geolocation, address, email, sms, upload, cache, stripe)
- **Controllers** : auth, user, meal, reservation, message, review, antigaspi, badge, bonus-donor, subscription, stripe, notification
- **Routes** : `/api/auth`, `/api/users`, `/api/meals`, `/api/reservations`, `/api/messages`, `/api/reviews`, `/api/notifications`, `/api/subscriptions`, `/api/bonus-donors`, `/api/badges`, `/api/push`, `/webhooks`
- **Jobs cron démarrés** : `meal.jobs` (expiration, anti-gaspi, rappel notation), `bonus.jobs`, `subscription.jobs`, `sanction.jobs`, `security.jobs`

### Frontend (`/tmp/solideat/frontend`)

- **Build production** : `npm run build` ✅ (warning chunk > 500 kB, non bloquant)
- **Pages** : Register, Login, Verify, ResetPassword, ForgotPassword, Home, Dashboard, UserProfile, EditProfile, MealList, MealDetails, CreateMeal, EditMeal, ReserveMeal, MyReservations, Conversations, Conversation, CreateReview, AntiGaspi, Notifications, SubscriptionPlans, SubscriptionSuccess, PaymentPage, PaymentStatusPage, Help, Diagnostic
- **Composants premium/bonus** : `EnvironmentalStats`, `BonusDonorList`, `BonusDonorTransfer`, `BadgeList`, `QuotaStatus`, `SystemMessages`, `MealFilters`
- **Service push** : `pushNotifications.ts` + `push.routes.ts` backend + table `PushSubscription`

### Base de données (Prisma)

Tables créées : `User`, `Meal`, `Reservation`, `Review`, `Message`, `Badge`, `UserBadge`, `BonusDonor`, `Sanction`, `Notification`, `PushSubscription`, `Transaction`.

---

## 📊 SYNTHÈSE DES SPRINTS

| Sprint | Thème | US | Points | Statut |
| :-- | :-- | :-- | :-- | :-- |
| 1 | Authentification | US-001 à US-007 | 24 | ✅ |
| 2 | Gestion des repas | US-010 à US-014 | 24 | ✅ |
| 3 | Réservations | US-015 à US-019 | 30 | ✅ |
| 4 | Messagerie | US-020 à US-023 | 14 | ✅ |
| 5 | Sauvez-les | US-024, US-025 | 8 | ✅ |
| 6 | Notation | US-030, US-031 | 11 | ✅ |
| 7 | Tâches automatiques (cron) | US-048 à US-050, US-052, US-053 | 19 | ✅ |
| 8 | Notifications | US-037, US-039 | 13 | ✅ |
| 9 | Abonnements, dashboard, géoloc, sanctions | US-033 à US-035, US-041 à US-047 | 56 | ✅ (backend + tests) |
| 10 | Mot de passe oublié, profil, confidentialité | US-006, US-008, US-009 | 13 | ✅ backend + frontend |
| 11 | Stats environnementales, bonus, badges | US-026, US-027, US-028, US-032 | 18 | ✅ backend + tests |
| 12 | Push PWA, annulation/renouvellement abonnement | US-036, US-038, US-054 | 18 | ✅ backend + tests |
| 13 | Expiration/transfer bonus | US-051, US-029 | 8 | ✅ |

**Total backend** : ~256 points, 13 sprints, l'ensemble des US P0/P1 est implémenté côté serveur.

---

## ⚠️ POINTS À FINALISER / VÉRIFIER AVANT PRODUCTION

### 1. Stripe (priorité haute)

- `stripe.service.ts`, `subscription.service.ts`, routes `/webhooks` et `/api/subscriptions` existent.
- Webhook handler basique présent.
- **À vérifier** : flux de paiement premium, renouvellement automatique réel, clés de prod.

### 2. Notifications push — ✅ corrigé en production le 2026-12-23

- Clés VAPID **fixes** en variables Railway ; la génération automatique est réservée au développement.
- Le service lit `process.env` à chaque appel et dégrade proprement si la paire est invalide (pas de crash au démarrage).
- `GET /api/push/key` sert la clé publique courante (vérifiée stable après redéploiement) ; `frontend/public/sw.js` servi en `200 application/javascript`.
- **Chaîne testée de bout en bout le 2026-12-24** sur un harnais local (PostgreSQL jetable, backend et front réels, paire VAPID de test, Chromium) : abonnement FCM réel → `POST /api/push/subscribe` → `notificationService.sendNotification()` → notification affichée par le service worker. Deux défauts trouvés et corrigés : le `sw.js` lisait `message` alors que le back envoie `body` (corps vide sur **toutes** les notifications), et l'écran « Notifications push » affichait « activées ✅ » même quand le serveur n'avait aucune ligne `PushSubscription`.
- **Non rejoué avec la paire de production** : `VAPID_PRIVATE_KEY` n'est accessible que dans le conteneur Railway. La réception sur `solid-eat.com` reste donc à confirmer sur un appareil réel, après réactivation des notifications dans le navigateur (les abonnements signés avec les anciennes paires sont morts et seront purgés par le back sur réponse 404/410).

### 3. Service Worker

- Le frontend appelle `navigator.serviceWorker.register('/sw.js')`.
- **À vérifier** : le fichier `public/sw.js` existe bien à la racine du build Vercel.

### 4. Frontend premium

- Composants `EnvironmentalStats`, `BadgeList`, `BonusDonorList`, `BonusDonorTransfer` existent.
- **À vérifier** : leur affichage conditionné au statut premium dans le dashboard.

### 5. Build / déploiement

- Backend et frontend compilent ; `npx tsc --noEmit` propre.
- Migrations Prisma appliquées en production (dernière **vérifiée en prod** : `20261223120000_launch_grant_founder_tip`).
- Migration `20261228120000_kyc_reminders` (relances KYC : `stripeConnectAccountCreatedAt`, `kycReminderStage`) présente dans le dépôt sur `dev/local-work`, **pas encore déployée** ; `start` l'appliquera via `npx prisma migrate deploy`.
- Déploiement : `start` exécute `npx prisma migrate deploy`, jamais `migrate dev`.

---

## 🎯 PROCHAINES ACTIONS RECOMMANDÉES

1. ~~Mettre en production la correction du service worker (`body` vide)~~ — **fait le 2026-12-24** : merge `c61a0ea` sur `main`, deploy Vercel, `sw.js` corrigé servi (`payload.body || payload.message`), nouveau bundle `index-BKM0yq22.js`. Reste : réabonnement sur un appareil réel pour confirmer la réception avec la paire de prod.
2. **Purger les abonnements `PushSubscription` morts** (anciennes paires VAPID) — le backend les supprime automatiquement au premier envoi en 404/410.
3. **Lancer un test E2E** inscription → création repas → réservation → paiement Stripe test.
4. **KYC Stripe Connect** — le KYC est **par cuisinier** (son propre compte Express), il n'y a pas de vérification globale de la plateforme à passer. Le garde-fou de 3 repas payants est en place (`PAID_MEALS_KYC_LIMIT`), le compteur restant est exposé à l'interface, et les relances J+3/J+7 sont automatisées (`backend/src/jobs/kyc.jobs.ts`). Reste à vérifier, avec une clé Stripe restreinte en lecture : l'état réel des comptes Connect existants (`details_submitted`, `charges_enabled`, `payouts_enabled`, `requirements.currently_due`).

---

*Document créé/mis à jour par SolidProjectBot.*
