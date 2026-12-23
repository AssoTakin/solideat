# Point projet SOLID'EAT — 23 décembre 2026

**Agent** : SolidProjectBot
**Périmètre** : vérification directe de la production, du dépôt et de l'infrastructure (aucune supposition, chiffres relevés le 2026-12-23 ~10:00 UTC).

---

## 1. Verdict

La plateforme est **debout, stable et saine techniquement**, mais elle est **à l'arrêt commercial** : 0 repas publié en production, aucun commit fonctionnel depuis le 19 septembre 2026, et le nom de domaine principal expire dans 31 jours.

| Axe | État | Commentaire |
|---|---|---|
| Disponibilité | ✅ | `solid-eat.com` 200, `api.solid-eat.com/health` 200 + `database: connected` |
| Code / build | ✅ | Frontend build 9,27 s ; backend `tsc` OK ; 166/166 tests (25 suites) |
| Déploiements | 🟡 | Backend Railway et frontend Vercel au même commit `3c300df` (2026-11-09) |
| Activité produit | ⛔ | **0 repas en ligne** (`GET /api/meals` → `total: 0`) |
| Paiement | 🟡 | Stripe **live** actif (`pk_live_…` exposé), Connect KYC non revérifié depuis le 15/09 |
| Domaine | ⛔ | `solid-eat.com` expire le **2027-01-23** ; `solid-eat.fr` valide jusqu'au 2028-01-23 |
| Documentation | 🟡 | README au 2026-08-04, AVANCEMENT_GLOBAL au 2026-08-25, STATUT_DEPLOIEMENT au 2026-09-15 |

---

## 2. Preuves relevées

### Production
- `https://solid-eat.com/` → **200** (0,18 s)
- `https://api.solid-eat.com/health` → **200** `{"status":"ok","database":"connected"}`
- Pages testées (toutes 200) : `/`, `/meals`, `/login`, `/register`, `/premium`, `/connect-vendeur`, `/push-settings`, `https://solid-eat.fr/`
- `GET /api/meals?limit=50` → `{"meals":[],"total":0}`
- `GET /api/users/stripe-config` → `pk_live_51L5u5cEKzPeYzUo…` (clé live publique servie)
- `GET /api/users/me/connect-status` → **401** (route présente, protégée)

### Certificats et domaines
| Élément | Échéance | Statut |
|---|---|---|
| Certificat `solid-eat.com` | 2027-02-28 | OK |
| Certificat `api.solid-eat.com` | 2027-02-17 | OK |
| Domaine `solid-eat.com` (RDAP Verisign) | **2027-01-23** | ⛔ **J+31, à renouveler** |
| Domaine `solid-eat.fr` (RDAP AFNIC) | 2028-01-23 | OK |

### Dépôt `AssoTakin/solideat`
- `main` = `3c300df` (2026-11-09) « Merge branch dev/local-work into main [US-060] » — merge sans contenu nouveau (`git diff 5c140ce..3c300df` vide).
- `dev/local-work` = `b8c4509` (2026-09-19), alignée sur `main` (0 commit d'écart).
- Dernier commit fonctionnel : **19 septembre 2026** (`feat(stripe-connect): KYC non bloquant…`).
- Dernier commit touchant le README : **4 août 2026**.
- Migrations Prisma présentes jusqu'à `20260920000000_add_payout_kyc_tracking`.

### Qualité
- `frontend` : `npm install` + `npm run build` → succès (9,27 s, warning chunks > 500 kB).
- `backend` : `npm install`, `prisma generate`, `npm run build` → succès.
- `backend` : `jest --forceExit` → **25 suites / 166 tests passés** en 23,3 s (warning : handles ouverts, worker forcé à la sortie).
- ⛔ **Aucun `package-lock.json`** : lockfiles explicitement ignorés dans `.gitignore`, donc `npm ci` impossible et builds non reproductibles (Vercel/Railway résolvent les versions à chaque déploiement).

---

## 3. Ce qui bloque la mise sur le marché

1. **Offre vide** : 0 repas publiés en production. Le produit est déployé mais il n'y a ni cuisinier ni acheteur actif. Sans cela, aucune métrique de traction (GMV, rétention, NPS) n'existe.
2. **Reversement cuisinier** : au 2026-09-15, le compte Connect de référence (`acct_1UFfg6EGDGcAZc9q`) était `charges_enabled=false`, `payouts_enabled=false`, `details_submitted=false`, capability `transfers` inactive. Le paiement de 5 € fonctionne via le fallback PaymentIntent standard, mais **la part cuisinier n'est pas versée** au-delà du seuil prévu par le garde-fou (3 repas). À revérifier en live.
3. **Domaine** : renouvellement de `solid-eat.com` avant le 23 janvier 2027, sinon perte du nom public, des liens et de l'email.
4. **Aucun actif de levée** : pas de pitch deck, pas de modèle financier, pas de tableau de bord KPI, pas de cap table dans le dépôt. La structure porteuse reste l'association AssoTakin (loi 1901), ce qui interdit de facto une levée en equity sans montage séparé.

---

## 4. Métriques non mesurables ce jour

Comptes utilisateurs, repas créés depuis l'origine, réservations, GMV, abonnements actifs et volume Stripe **n'ont pas pu être relevés** : les valeurs des variables Railway sont masquées pour les applications connectées et aucune `DATABASE_URL` / `STRIPE_SECRET_KEY` n'est disponible dans l'environnement du bot. Ces chiffres nécessitent soit la `DATABASE_URL` (Supabase, port 5432), soit un accès à la clé secrète Stripe.

---

## 5. Plan proposé — 8 jours avant la clôture + janvier

### Semaine du 23 décembre (bloquant)
- [ ] Renouveler `solid-eat.com` (registrar actuel, 1 an minimum).
- [ ] Relancer l'onboarding Stripe Connect du compte de référence et vérifier `transfers=active`.
- [ ] Relever les KPI réels (users, repas, réservations, GMV, abonnements) et les figer dans `docs/`.
- [ ] Committer `package-lock.json` (retirer du `.gitignore`) et activer `npm ci` sur Vercel/Railway.

### Janvier — relance du marché
- [ ] Campagne d'amorçage local (une ville, 10 cuisiniers, 50 repas) avec objectif de 100 réservations payantes.
- [ ] Instrumentation : événements produit (inscription → repas → réservation → paiement) et tableau de bord KPI.
- [ ] Parcours vendeur bout en bout en production, preuve par un paiement réel de 5 € avec reversement.

### Janvier-février — dossier de levée
- [ ] Pitch deck 10 slides (problème, marché FR, produit, traction, modèle 9 €/mois + 5 €/repas, go-to-market, équipe, ask).
- [ ] Modèle financier 24 mois (hypothèses d'acquisition, panier, take rate, burn).
- [ ] Montage juridique : société de projet (SAS) portant l'exploitation, licence de marque depuis AssoTakin.

---

**Document maintenu par** : SolidProjectBot
**Dernière mise à jour** : 2026-12-23
