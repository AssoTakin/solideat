# 🔑 VARIABLES D'ENVIRONNEMENT RAILWAY - SOLID'EAT

**Date** : 4 août 2026 — **revu et corrigé le 2026-12-23**  
**Plateforme** : Railway (Backend Solideat)  
**Statut** : ✅ Configuration complète et synchronisée

---

## ✅ VARIABLES CONFIGURÉES

Toutes les variables sont injectées dans l'environnement **production** du service `solideat` sur Railway.

### Application
| Variable | Statut | Notes |
|---|---|---|
| `NODE_ENV` | ✅ | `production` |
| `PORT` | ✅ | `3000` |
| `API_URL` | ✅ | `https://api.solid-eat.com` |
| `FRONTEND_URL` | ✅ | `https://solid-eat.com` |

### Base de données
| Variable | Statut | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | Supabase PostgreSQL (Pooler IPv4/IPv6) |
| `DIRECT_URL` | ✅ | URL directe Supabase (migrations Prisma) |

### JWT
| Variable | Statut | Notes |
|---|---|---|
| `JWT_SECRET` | ✅ | Clé HS256 forte |
| `JWT_EXPIRES_IN` | ✅ | `7d` |

### Stripe (mode live en production)
| Variable | Statut | Notes |
|---|---|---|
| `STRIPE_SECRET_KEY` | ✅ | `sk_live_...` (clé live production) |
| `STRIPE_PUBLISHABLE_KEY` | ✅ | `pk_live_...` (servi via `/api/users/stripe-config`) |
| `STRIPE_WEBHOOK_SECRET` | ✅ | `whsec_...` (secret du webhook `we_1U0eVc...`) |
| `STRIPE_PRICE_ID_WEEKLY` | ✅ | ID prix abonnement hebdomadaire |
| `STRIPE_PRICE_ID_MONTHLY` | ✅ | ID prix abonnement mensuel |
| `STRIPE_PRICE_ID_YEARLY` | ✅ | ID prix abonnement annuel |

### Services externes
| Variable | Statut | Notes |
|---|---|---|
| `GOOGLE_MAPS_API_KEY` | ✅ | Geocoding + Places |
| `RESEND_API_KEY` | ✅ | Envoi d'e-mails |
| `TWILIO_ACCOUNT_SID` | ✅ | SMS vérification téléphone |
| `TWILIO_AUTH_TOKEN` | ✅ | SMS vérification téléphone |
| `TWILIO_PHONE_NUMBER` | ✅ | Numéro d'envoi Twilio |
| `CLOUDINARY_CLOUD_NAME` | ✅ | Upload images |
| `CLOUDINARY_API_KEY` | ✅ | Upload images |
| `CLOUDINARY_API_SECRET` | ✅ | Upload images |

### Cache / Queue
| Variable | Statut | Notes |
|---|---|---|
| `REDIS_URL` | ✅ (2026-12-23) | **Service Railway `Redis` du projet**, valeur = référence `${{Redis.REDIS_URL}}` (URL interne, aucun secret recopié). |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | ❌ | **Non utilisées** : le code lit uniquement `REDIS_URL` (`src/config/redis.ts`). Ces lignes d'un état antérieur étaient fausses et ont longtemps masqué une `REDIS_URL` absente. |

> **Historique** : jusqu'au 2026-12-23, `REDIS_URL` était documentée ici comme « ✅ Upstash » alors qu'elle **n'existait pas** en production. Le client retombait sur `redis://localhost:6379`, émettait `[Redis] connection error:` en boucle et le cache basculait sur une mémoire par instance (codes de vérification perdus au redéploiement, compteur anti-brute-force remis à zéro). Vérification qui ne trompe pas : `GET /health` doit renvoyer `redis: connected`.

### Notifications push (Web Push / VAPID)
| Variable | Statut | Notes |
|---|---|---|
| `VAPID_PUBLIC_KEY` | ✅ (2026-12-23) | Servie au navigateur par `GET /api/push/key`. |
| `VAPID_PRIVATE_KEY` | ✅ (2026-12-23) | Secret. **Ne jamais régénérer** : une nouvelle paire rend muets tous les abonnements existants. |
| `VAPID_SUBJECT` | ✅ (2026-12-23) | `https://solid-eat.com`. |

> Sans ces clés, le back générait une paire **au démarrage de chaque conteneur** (désormais interdit en production : `src/index.ts` logue une erreur explicite). Un abonnement accepté mais aucune notification reçue = paire changée ou service worker absent.

### Optionnelles
| Variable | Statut | Notes |
|---|---|---|
| `ADMIN_SECRET` | ❌ | Supprimé (route admin temporaire retirée) |

---

## 🔧 MISE À JOUR DES VARIABLES

Les variables peuvent être mises à jour via :
1. **Railway Dashboard** → Projet `robust-integrity` → Service `solideat` → Onglet **Variables**
2. **Railway CLI** : `railway variables --json`
3. **API GraphQL Railway** (automatisation SolidProjectBot) : `variableUpsert`

⚠️ **Chaque modification de variable déclenche un redéploiement automatique** du service.

---

## 🛡️ SÉCURITÉ

- Les valeurs sensibles ne sont **jamais commitées** dans Git.
- Les secrets sont injectés au runtime par Railway.
- Seuls `STRIPE_PUBLISHABLE_KEY` est exposé publiquement (par design Stripe).
- `STRIPE_WEBHOOK_SECRET` est utilisé pour valider les signatures des webhooks Stripe entrants.

---

## 📋 CHECKLIST VARIABLES RAILWAY - PRODUCTION

- [x] `NODE_ENV=production`
- [x] `PORT=3000`
- [x] `API_URL=https://api.solid-eat.com`
- [x] `FRONTEND_URL=https://solid-eat.com`
- [x] `DATABASE_URL=...`
- [x] `DIRECT_URL=...`
- [x] `JWT_SECRET=...`
- [x] `JWT_EXPIRES_IN=7d`
- [x] `STRIPE_SECRET_KEY=sk_live_...`
- [x] `STRIPE_PUBLISHABLE_KEY=pk_live_...`
- [x] `STRIPE_WEBHOOK_SECRET=whsec_...`
- [x] `STRIPE_PRICE_ID_WEEKLY=price_...`
- [x] `STRIPE_PRICE_ID_MONTHLY=price_...`
- [x] `STRIPE_PRICE_ID_YEARLY=price_...`
- [x] `GOOGLE_MAPS_API_KEY=...`
- [x] `RESEND_API_KEY=...`
- [x] `TWILIO_ACCOUNT_SID=...`
- [x] `TWILIO_AUTH_TOKEN=...`
- [x] `TWILIO_PHONE_NUMBER=...`
- [x] `CLOUDINARY_CLOUD_NAME=...`
- [x] `CLOUDINARY_API_KEY=...`
- [x] `CLOUDINARY_API_SECRET=...`
- [x] `REDIS_URL=...`

---

## 🚀 VÉRIFICATION

```bash
curl https://api.solid-eat.com/health
# {"status":"ok","timestamp":"...","database":"connected"}

curl https://api.solid-eat.com/api/users/stripe-config
# {"success":true,"data":{"publishableKey":"pk_live_..."}}
```

---

**Document créé par** : DEV  
**Dernière mise à jour** : 4 août 2026  
**⚠️ Note** : Les vraies valeurs sensibles sont stockées uniquement dans Railway
