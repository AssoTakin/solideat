# Harnais de test des notifications push (local)

> Dernière mise à jour : 2026-12-24
> Contexte : chaîne VAPID → FCM → service worker exercée pour de vrai, sans
> toucher la paire de production ni la base de production.

## Pourquoi un harnais

Le push échoue **silencieusement** : `sendPushNotification()` retourne sans rien
si `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` manquent, un service worker absent
n'affiche rien, et un champ mal nommé dans la charge donne une notification au
titre correct mais au corps vide. Un test unitaire ne prouve donc pas la
livraison. Ce harnais produit une notification réellement reçue par un
navigateur, avec un abonnement FCM réel.

**Ne jamais utiliser la paire VAPID de production ici** : une paire de test
suffit, et la paire de prod ne doit jamais être régénérée ni copiée hors de
Railway.

## 1. Base jetable

```bash
docker run -d --name solideat-push-test \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=solideat_push \
  -p 55432:5432 postgres:16-alpine
sleep 5 && pg_isready -h 127.0.0.1 -p 55432
```

Le port 5432 de la machine est déjà pris par `onair-db` : rester sur 55432.

## 2. `backend/.env` (non versionné)

```dotenv
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/solideat_push
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:55432/solideat_push
JWT_SECRET=push-e2e-local-secret
NODE_ENV=development
PORT=5055
FRONTEND_URL=http://localhost:5175
VAPID_PUBLIC_KEY=<paire de test>
VAPID_PRIVATE_KEY=<paire de test>
VAPID_SUBJECT=mailto:test@solideat.test
STRIPE_SECRET_KEY=sk_test_dummy_local_push_test
STRIPE_WEBHOOK_SECRET=whsec_dummy
EMAIL_FROM=noreply@example.test
```

Générer la paire de test :

```bash
cd backend && node -e "const w=require('web-push');console.log(w.generateVAPIDKeys())"
```

`npx prisma migrate deploy` applique le schéma sur la base jetable.

### Piège : `.env` n'est pas chargé tout seul

`src/services/stripe.service.ts` lit `process.env.STRIPE_SECRET_KEY` **à
l'import**, avant que le `dotenv.config()` de `src/index.ts` ne s'exécute. Un
`npm run dev` nu échoue sur `❌ STRIPE_SECRET_KEY non définie`. Lancer :

```bash
cd backend && set -a && . ./.env && set +a && npm run dev
```

## 3. `frontend/.env`

```dotenv
VITE_API_URL=http://localhost:5055
VITE_USE_MOCK_DATA=false
```

Sans `VITE_USE_MOCK_DATA=false`, `Login.tsx` pose un `mock-token-<timestamp>` et
`/push/subscribe` répond **401 « Token invalide ou expiré »** : l'abonnement
navigateur existe mais rien n'entre en base.

**Rester sur `http://localhost:5175`**, pas `127.0.0.1` : la liste blanche CORS
est dérivée de `FRONTEND_URL`, et `127.0.0.1` n'y figure pas — `/push/key`
échoue et l'écran affiche « Impossible de récupérer la clé VAPID ».

## 4. Utilisateur de test

Le login refuse un compte non vérifié (`auth.service.ts`, `emailVerified`).
Créer directement en base avec `bcrypt` (12 rounds) et `emailVerified: true`,
via un script `node` qui importe `@prisma/client` et `bcrypt` du `node_modules`
du backend.

## 5. Abonnement et envoi

1. Navigateur headless : `Browser.grantPermissions` (`notifications`) sur
   `http://localhost:5175`, connexion, page `/push-settings`, clic sur
   « Activer les notifications push » → message « Notifications push
   activées ✅ » et ligne dans `PushSubscription`.
2. Envoi par le chemin de code réel — `notificationService.sendNotification()`
   (creation en base + e-mail + push), le même que réservations, messages et
   jobs :

```ts
await notificationService.sendNotification(user.id, 'MEAL_RESERVED' as any,
  'Titre', 'Corps', '/push-settings', false);
```

`type` doit appartenir à l'enum Prisma `NotificationType` (`MEAL_RESERVED`,
`MESSAGE_RECEIVED`, …) : une valeur libre est rejetée par Prisma.

3. Preuve de réception, côté navigateur :

```js
navigator.serviceWorker.getRegistration()
  .then(r => r.getNotifications())
  .then(ns => ns.map(n => ({ title: n.title, body: n.body, tag: n.tag, data: n.data })))
```

Vérifier **titre + corps + `data.link`**. Un corps vide = champ mal nommé entre
`push-notification.service.ts` (`body`) et `sw.js` (`message` avant le
2026-12-24).

## 6. Purge des abonnements morts

Désinscrire le service worker dans le navigateur, puis relancer l'envoi : FCM
répond 404/410 et le backend supprime la ligne `PushSubscription`
(`DELETE FROM "PushSubscription"`). C'est le mécanisme prévu — le vérifier
plutôt que de purger la table à la main.

## 7. Nettoyage

```bash
docker rm -f solideat-push-test
rm backend/.env frontend/.env   # configurations de test, jamais versionnées
```
