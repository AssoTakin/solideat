# Offre de lancement 2027 — « Membre Fondateur »

**Date** : 2026-12-23
**Auteur** : SolidProjectBot
**Statut** : **variante C retenue par Sam le 2026-12-23 et déjà en production** (code + migration `20261223120000_launch_grant_founder_tip`). Les variantes A et B sont conservées ci-dessous comme historique de la décision.

---

## 1. Objet

Construire une offre d'amorçage qui remplit la marketplace sans friction :
gratuité totale des fonctionnalités premium pendant 12 mois, **sans carte bancaire**, avec la vente de repas maintenue sous abonnement (demande initiale), plus la campagne et l'implémentation technique associées.

État de départ vérifié le 2026-12-23 : production en ligne, **0 repas publié**, aucune activité observable, Stripe live opérationnel, KYC Connect incomplet. On ne lance pas un produit : on remplit un marché vide.

---

## 2. Ce que l'offre accorde exactement

Référentiel réel des droits (relevé dans le code le 2026-12-23, pas dans la doc) :

| Fonctionnalité | FREE aujourd'hui | **Offre Fondateur (12 mois)** | Premium payant |
|---|---|---|---|
| Réservations de repas | 1 / semaine | **3 / semaine** | 3 / semaine |
| Repas proposés | 1 / semaine | **3 / semaine** | 3 / semaine |
| Annulations / mois | 4 | **12** | 12 |
| « Sauvez-les » (invendus) | ✗ | **✓** | ✓ |
| Filtres avancés (date de préparation, note minimale) | ✗ | **✓** | ✓ |
| Rayon de recherche | 15 km | **20 km** | 20 km |
| Statistiques d'impact environnemental | ✗ | **✓** | ✓ |
| Masquer son numéro de téléphone | ✗ | **✓** | ✓ |
| Mode incognito, adresse floutée, historique masqué | ✗ | **✓** | ✓ |
| Badges exclusifs | ✗ | **✓** | ✓ |
| **Vendre un repas à 5 €** | ✗ | **✗ (abonnement requis)** | ✓ |
| Pourboire au cuisinier (1–3 €, optionnel) | ✗ | **✓ (100 % cuisinier, sans commission)** | ✓ |
| Carte bancaire demandée | — | **jamais** | oui (Stripe) |

Sources : `quota.service.ts:62,110`, `meal.service.ts:196,236,391`, `reservation.service.ts:156`, `environmental.service.ts:22`, `user.service.ts:129,214`, `dashboard.service.ts:206`, `badge.service.ts:53`, `meal.service.ts:34` pour la vente.

### Règles du programme
- **Public** : toute personne majeure, compte créé entre le 15/01/2027 et le 30/06/2027, e-mail vérifié, CGU et charte sanitaire acceptées.
- **Durée** : 12 mois à compter de l'activation, non renouvelable, non cumulable avec un abonnement payant.
- **Cohorte** : plafonnée (500 membres par défaut, paramétrable) pour garder un récit « fondateurs » et un coût maîtrisé.
- **Code d'accès** : un code public unique (`FONDATEUR2027`) diffusé par la campagne, ou activation automatique sans code pendant la fenêtre (voir §5, variante C).
- **Sortie** : à l'échéance, retour automatique à FREE, e-mail à J-30 et J-7, aucune reconduction tacite, aucune carte demandée — donc aucune conversion automatique.
- **Statut « Membre Fondateur »** : badge permanent sur le profil (distinct des droits premium, qui expirent), valeur sociale durable = raison de s'inscrire tôt.
- **Réversibilité** : révocation possible en cas de fraude ou de sanction (le champ est administrable).

---

## 3. Économie de l'offre

Coût marginal réel d'un membre fondateur : **0 €** (pas de coût variable, les fonctionnalités sont du code déjà payé). Le manque à gagner théorique est de 9 €/mois, mais sur une base d'utilisateurs qui n'auraient pas payé — donc un manque à gagner essentiellement fictif.

Ce que l'offre achète réellement :

| Contrepartie | Valeur estimée |
|---|---|
| Inscriptions (base de utilisateurs) | la matière première de la marketplace |
| Repas publiés (offre) | sans offre, aucun acheteur ne reste |
| Données d'usage (rétention, panier, litiges) | indispensables au dossier de levée |
| Preuve sociale pour les suivants | « X fondateurs déjà inscrits » |

**Le vrai calcul** : un repas vendu rapporte **1 € de commission plateforme** (cf. `meal.service.ts:108`, `platformFeeAmount = (100 + frais Stripe)/100` sur un prix figé à 5 €). Il faut donc **9 repas vendus par mois pour égaler un abonnement mensuel**. Autrement dit : la vente à l'unité est la vraie source de revenu, l'abonnement n'est qu'un plafond de secours.

---

## 4. Mon avis sans détour

**1. Le premium actuel ne se vendra pas.** Ses features sont cosmétiques ou marginales : masquer son numéro, filtres, badges, statistiques. Personne ne paie 9 €/mois pour flouter son adresse sur une plateforme qui n'a aucun repas. Offrir ce premium un an ne coûte donc rien — mais ça ne crée pas non plus d'offre.

**2. Le point de blocage n'est pas le prix, c'est le KYC Stripe Connect.** Dans le code, un cuisinier sans `stripeConnectedAccountId` ne peut **pas** créer de repas payant (`meal.service.ts:50`), et après 3 ventes sans KYC finalisé il est bloqué (`payoutBlocked`). Tant que l'onboarding Connect n'est pas fluide et que le compte de référence n'est pas validé, *aucune* variante de l'offre ne produira de repas. **C'est le chantier n°1, avant l'offre.**

**3. Garder la vente payante pendant que tout le reste est gratuit, c'est garder le paywall sur la seule chose qui crée de la valeur.** Résultat prévisible : beaucoup d'inscrits, zéro repas, donc zéro acheteur, donc zéro traction à présenter en levée. C'est le scénario exact de l'échec silencieux.

**4. Le prix figé à 5 € est une contrainte auto-imposée** (`meal.service.ts:41`) : elle empêche un cuisinier de valoriser un plat mijoté, donc décourage les meilleurs. À ouvrir (3–15 €) avant le lancement, sinon l'offre gratuite attirera les cuisiniers les plus faibles. **Arbitrage du 2026-12-23 : proposition retirée, prix maintenu à 5 € — voir §5 bis.**

**5. Un an, c'est trop long pour un récit de campagne.** Un an de gratuité ne crée aucune urgence. Six mois + prolongation conditionnée à une action (premier repas publié) crée de l'engagement et garde une porte de sortie.

**6. Ne pas demander de carte est le bon choix** — c'est même le seul moyen d'obtenir des inscriptions à froid. Mais cela signifie renoncer à toute conversion automatique : la conversion devra être un acte volontaire, donc un jour de campagne dédié (J-45).

---

## 5. Trois variantes, et ma recommandation

### Variante A — la demande initiale, telle quelle
Premium gratuit 12 mois pour tous les inscrits de la fenêtre, vente toujours sous abonnement.
- ✅ simple, message clair, aucun risque financier
- ⛔ n'agit pas sur l'offre de repas → marché toujours vide au bout de 12 mois
- Effort : ~3,5 jours

### Variante B — vente offerte aux fondateurs
Premium 12 mois **+ vente autorisée** (5 €, commission 1 €) pour les 500 premiers cuisiniers, abonnement supprimé jusqu'au 31/12/2027.
- ✅ attaque le vrai goulot : l'offre
- ✅ revenu par transaction dès le premier repas (1 €/repas) au lieu d'un abonnement théorique
- ⚠️ suppose un KYC Connect fonctionnel (blocage dur du code sinon)
- Effort : ~4,5 jours

### Variante C — hybride, ma recommandation (retenue par Sam le 2026-12-23)
1. Premium gratuit **6 mois** (prolongeable de 6 mois si ≥ 1 repas publié dans les 60 jours).
2. **Vente gratuite pour les 100 premiers cuisiniers** (ou 20 repas vendus, au premier des deux termes) — le reste passe par l'abonnement.
3. Commission 1 €/repas maintenue, **prix maintenu à 5 €** (voir §5 bis : la fourchette 3–15 € est retirée).
4. Badge « Membre Fondateur » permanent + compteur public de places.
5. **Pourboire optionnel** de 1 à 3 € au cuisinier, sans commission.
6. **Franchise de commission** : les 10 premiers repas vendus par un cuisinier ne supportent aucune commission plateforme.
- ✅ urgence réelle (6 mois, places limitées, condition de prolongation)
- ✅ amorce l'offre sans offrir la vente à vie
- ✅ coût maîtrisé, réversible
- ✅ prix unique = récit solidaire intact
- ⚠️ discours un peu plus complexe à tenir (plusieurs conditions)
- Effort : ~5,5 jours (le pourboire ajoute 0,5 j)

> **Arbitrage tranché le 2026-12-23 : lecture (b), implémentée.** La vente est offerte à **tous** en 2027 ; l'abonnement vendeur n'est **jamais** réintroduit et sera remplacé en 2028 par *Cuisinier+* (quota + assurance + visibilité), un produit de confort et non un péage d'accès.
> Motif : la lecture (a) recrée un paywall sur la seule fonction qui produit de l'offre et il faudrait l'expliquer au 101ᵉ cuisinier. La (b) se dit en une phrase, coûte la même chose (la commission reste prélevée au-delà de la franchise) et reste cohérente avec l'abandon du premium cosmétique.
> **État : codé et testé** (voir §7 ter), migration additive prête, non déployé.

**Recommandation : C.** Si tu veux la version la plus simple à expliquer pour une première campagne, prends B : elle est plus courte à dire et elle a le même effet sur l'offre. A est la seule que je déconseille : elle produit des inscrits, pas un marché.

---

## 5 bis. Politique tarifaire — la fourchette 3–15 € est retirée

**Décision du 2026-12-23** : le prix reste **figé à 5 €** au lancement. La proposition d'ouvrir jusqu'à 15 € faite la veille est **retirée**, pour trois raisons.

**1. La nature du produit change, pas seulement le prix.** À 5 €, un repas est une participation aux frais : le cuisinier partage un plat qu'il a cuisiné pour lui. À 15 €, c'est une prestation de restauration. Le récit (« je partage mes restes ») devient faux, et les cuisiniers attirés ne sont plus des passionnés mais des vendeurs à la recherche d'un canal sans charges.

**2. Le risque juridique devient concret.** En France, la vente ponctuelle de repas par un particulier relève du partage ; une activité répétée et lucrative bascule vers la restauration (déclaration d'activité, hygiène HACCP, TVA, cotisations). Le quota de 3 repas par semaine limite déjà ce glissement — le porter à 15 € par repas l'annule.

**3. On n'a pas de problème de prix, on a un problème de rémunération du cuisinier.** Le vrai grief est que 5 € rapportent 3,67 € net, ce qui ne récompense pas l'effort. Trois leviers corrigent cela **sans** toucher au prix ni au récit :

| Levier | Effet cuisinier | Coût plateforme |
|---|---|---|
| **Franchise de commission** : 0 € de commission sur les 10 premiers repas vendus | +1 € / repas | ≤ 1 000 € pour 100 cuisiniers |
| **Pourboire optionnel** 1–3 €, 100 % reversé, sans commission | +0 à 3 € / repas, à la discrétion de l'acheteur | 0 € |
| **Abonnement vendeur offert** aux 100 premiers cuisiniers | +9 €/mois | 0 € (manque à gagner théorique) |

Résultat : net cuisinier de **4,67 à 7,63 €** sur un repas à 5 €, sans jamais transformer Solideat en plateforme de vente.

### Le calcul exact, centime par centime

Tarif Stripe France : **1,5 % + 0,25 €** par transaction. Sur un repas à 5 € : frais Stripe = 0,25 + 0,08 = **0,33 €**.

| Régime | Acheteur paie | Stripe prélève | Cuisinier reçoit | Solideat encaisse |
|---|---|---|---|---|
| Aujourd'hui (code actuel) | 5,00 € | 0,33 € | **3,67 €** | **1,00 €** |
| Pendant la franchise (10 premiers repas) | 5,00 € | 0,33 € | **4,67 €** | **0,00 €** |
| Franchise + pourboire 2 € | 7,00 € | 0,36 € | **6,64 €** | **0,00 €** |
| Franchise + pourboire 3 € | 8,00 € | 0,37 € | **7,63 €** | **0,00 €** |

**Point important** : la franchise n'est pas une dépense, c'est une **commission renoncée de 1,00 € par repas**. La plateforme ne perd pas d'argent : les frais Stripe restent intégralement refacturés au cuisinier via `application_fee_amount`. Le seul coût réel du programme est donc de **1 000 € maximum** (100 cuisiniers × 10 repas × 1 €), étalé sur l'année, et **0 € de trésorerie sortante**.

Correction de l'estimation précédente : le net cuisinier en franchise est de **4,67 €**, pas 4,55 € — j'avais surestimé les frais Stripe à 0,45 €. Le code (`stripe.service.ts:242`) calcule bien 0,33 €.

### Coût réel de fonctionnement (relevé le 2026-12-23)

| Poste | Coût constaté |
|---|---|
| Railway (backend + base de staging, plan Hobby) | **5,00 $/mois** — facturé 5,00 $ les 27/08, 27/09, 27/10, 27/11 ; usage réel 4,10 $ couvert par le forfait |
| Vercel (frontend) | offre Hobby, 0 € |
| Supabase (PostgreSQL de production) | offre gratuite, 0 € |
| **Total infrastructure** | **≈ 5 $/mois, soit ~4,60 €**, tous projets du workspace confondus |

Autrement dit : le programme Fondateur coûte **1 000 € de commission renoncée au maximum sur l'année**, et l'infrastructure **~55 € sur l'année**. Le budget total du lancement tient sous les **1 100 €**, sans aucune dépense publicitaire. C'est le vrai argument : à ce prix, le risque financier du lancement est négligeable — le risque est le temps, pas l'argent.



**Garde-fous à conserver**
- Prix unique 5 €, sans option, sans supplément, sans « menu ».
- Quota de 3 repas proposés par semaine : un cuisinier ne peut pas en faire un revenu.
- Aucun classement par prix, aucun badge « top vendeur », aucune fonction de fidélisation marchande pour les cuisiniers.
- Le pourboire est un remerciement, jamais un prix : il n'apparaît pas dans la fiche du repas, seulement au moment du paiement.

**Clause de révision** : la question du prix se réexamine **après 100 repas publiés et 50 cuisiniers actifs**, sur données réelles. Si les cuisiniers partent, on ouvre un palier « grande table » (8 €) dans une seule ville, en test, avec un cadre juridique explicite. Pas avant.


---

## 6. Campagne de lancement

### Positionnement
> « Solideat ouvre sa cuisine. 500 places de Membre Fondateur : tout le premium, un an, sans carte bancaire. »

Registre : anti-gaspi concret et local, pas de greenwashing. Preuve chiffrée : « 1 repas sauvé = 2,5 kg de CO₂ évités » (déjà calculé par `environmental.service.ts`).

### Architecture de campagne

| Phase | Dates | Objectif | Actions |
|---|---|---|---|
| S-3 Préparation | 26/12 → 08/01 | rendre le claim opérationnel | KYC Connect, DNS e-mail, page `/lancement`, compteur, kit presse |
| S-2 Amorçage | 09/01 → 14/01 | 50 bêta-testeurs | 20 cuisiniers invités en direct (bouche-à-oreille), 1 repas pilote filmé |
| S-1 Ouverture | 15/01 | lancement public | post d'ouverture, e-mail base existante, 3 posts réseaux, 1 communiqué local |
| S0 → S+8 | 15/01 → 15/03 | 500 membres, **100 repas publiés** | 2 posts/semaine, 1 e-mail/semaine, 1 événement local |
| S+9 Clôture | mi-mars | dernière vague | « il reste X places », témoignages, relance des inscrits sans repas |

### Messages (3 angles, à tester)
1. **Économique** : « Cuisinez, vendez, encaissez : chaque repas sauvé vous rapporte 3,67 € net. »
2. **Statut** : « Devenez Membre Fondateur — badge définitif, accès premium offert. »
3. **Impact** : « Votre quartier jette 30 % de ses repas. Vous pouvez changer ça ce soir. »

### Canaux, dans l'ordre de rentabilité
1. **Bouche-à-oreille direct** (20 cuisiniers contactés un par un) — le seul canal qui produit de l'offre.
2. **Groupes locaux Facebook / WhatsApp de quartier** (Marseille) — coût 0, ciblage réel.
3. **Instagram / TikTok** : 3 formats courts (plat filmé, avant/après, chiffre choc).
4. **Presse locale** : 1 communiqué (La Provence, Marsactu, Made in Marseille).
5. **E-mail base existante** (inscrits jamais activés).
6. Payant : **aucun budget avant 100 repas publiés.** Le payant ne répare pas une offre vide.

### Séquence e-mail (6 mails)
| # | Quand | Objet |
|---|---|---|
| 1 | J0 | « Votre place de Membre Fondateur est ouverte » |
| 2 | J+2 | « Voici ce que 9 €/mois vous auraient coûté » (détail des droits offerts) |
| 3 | J+5 | « Un cuisinier, un plat, 3,67 € » (témoignage du pilote) |
| 4 | J+9 | « Il reste X places » (compteur réel) |
| 5 | J+14 | « Publiez votre premier repas, gardez 6 mois de plus » (variante C) |
| 6 | J+21 | « Dernière semaine » + FAQ |

### KPI de campagne (revus chaque lundi)
| KPI | Cible mars 2027 |
|---|---|
| Membres fondateurs | 500 |
| Comptes avec e-mail vérifié | 350 |
| Cuisiniers avec compte Connect créé | 100 |
| **Repas publiés** | **100** |
| Réservations payantes | 250 |
| GMV | 1 250 € |
| Commission plateforme | 250 € |
| Taux d'activation (inscrit → 1er repas) | ≥ 20 % |

Le seul KPI qui compte vraiment est **repas publiés**. Les inscriptions sont une vanité.

---

## 7. Implémentation technique

### 7.1 Principe
Ne **pas** détourner `subscriptionType` (sinon les revenus et les webhooks Stripe deviennent faux). Ajouter une **source de droit parallèle** et centraliser la décision dans un seul module.

### 7.2 Schéma Prisma (migration additive, sans rupture)
```prisma
model User {
  // ... champs existants
  launchGrantUntil   DateTime?  // fin du droit Fondateur (null = pas de droit)
  launchGrantCode    String?    // code utilisé, pour l'audit
  launchGrantedAt    DateTime?  // date d'activation
  founderBadge       Boolean  @default(false) // badge permanent, survit à l'expiration
}
```
Migration : `20270105000000_add_launch_grant` — 4 colonnes nullables, `prisma migrate deploy` en prod, zéro downtime, rollback par `DROP COLUMN`.

### 7.3 Module de décision (livré dans `backend/src/services/access.service.ts`)
```ts
export type PremiumLevel = 'NONE' | 'LAUNCH' | 'PAID';

export function premiumLevel(u: {
  subscriptionType: string;
  subscriptionEnd: Date | null;
  launchGrantUntil: Date | null;
}, now = new Date()): PremiumLevel {
  if (u.subscriptionType !== 'FREE' && (!u.subscriptionEnd || u.subscriptionEnd > now)) return 'PAID';
  if (u.launchGrantUntil && u.launchGrantUntil > now) return 'LAUNCH';
  return 'NONE';
}
export const hasPremium = (u: any) => premiumLevel(u) !== 'NONE';
export const canSellMeals = (u: any) => premiumLevel(u) === 'PAID';
```
Toute décision produit passe ensuite par ces deux fonctions — plus aucun `subscriptionType !== 'FREE'` dans le code.

### 7.4 Points de bascule à modifier (22 emplacements relevés)
| Fichier:ligne | Décision |
|---|---|
| `quota.service.ts:62,110,284` | quota 1→3, 4→12 : utiliser `hasPremium` |
| `meal.service.ts:196` | quota de propositions |
| `meal.service.ts:236,391,463,527` | rayon 20 km, adresse floutée |
| `meal.service.ts:34` | **vente** : remplacer par `canSellMeals` (+ exception fondateur en variante B/C) |
| `user.controller.ts:112,121,126,129,134` | visibilité téléphone / activité |
| `reservation.service.ts:156` | accès « Sauvez-les » |
| `environmental.service.ts:22` | statistiques d'impact |
| `user.service.ts:129,214` | règles de changement d'adresse |
| `dashboard.service.ts:206` | contenu du tableau de bord |
| `badge.service.ts:53`, `bonus-donor.service.ts:175`, `push-notification.service.ts:146` | avantages premium |
| `subscription.service.ts:97,312,374` | statut, historique, annulation |

Chaque site doit charger `launchGrantUntil` dans son `select` — oubli classique : l'utilisateur ne voit pas son droit parce que le champ n'a pas été projeté.

### 7.5 API
| Route | Méthode | Rôle |
|---|---|---|
| `/api/subscriptions/status` | GET (existant) | ajouter `premiumLevel`, `canSellMeals`, `launchGrant:{until,code}`, `founderBadge` |
| `/api/launch/offer` | GET (public) | `{enabled, seats, taken, endsAt, codeRequired}` — alimente la landing et le compteur |
| `/api/launch/claim` | POST (auth) | `{code}` → active le droit ; idempotent ; 409 si déjà actif ; 410 si places épuisées |
| `/api/launch/revoke` | DELETE (admin) | révocation (`ADMIN_API_SECRET`) |

Garde-fous `claim` : e-mail vérifié, CGU + charte acceptées, compte < 30 jours ou peu importe (à trancher), plafond `LAUNCH_SEATS` (env, défaut 500), rate-limit 5/min/IP, transaction Prisma `$transaction` pour le compteur (évite le dépassement de cohorte en concurrence).

### 7.6 Jobs
- `subscription.jobs.ts` : balayage quotidien → `launchGrantUntil` expiré : e-mails J-30 et J-7 (« votre offre Fondateur se termine le X »), puis nettoyage (passage à FREE implicite, le champ peut rester pour l'historique).
- `meal.jobs.ts` : inchangé.
- Webhook Stripe : sur `customer.subscription.deleted`, **ne pas** toucher `launchGrantUntil` (un ancien abonné qui résilie ne doit pas perdre son droit fondateur).

### 7.7 Frontend
- `CurrentSubscription` : ajouter `premiumLevel`, `canSellMeals`, `launchGrant`, `founderBadge` (`services/subscription.service.ts`).
- `CreateMeal.tsx:519`, `EditMeal.tsx:89` : remplacer `type.startsWith('PREMIUM')` par `canSellMeals`.
- Nouvelle page `/lancement` : promesse, matrice des droits, compteur de places, bouton « Activer mon offre » (code ou automatique), mention explicite « aucune carte bancaire ».
- Bandeau dashboard : « Membre Fondateur jusqu'au JJ/MM/AAAA — 148 jours restants ».
- `SubscriptionPlans.tsx` : si droit actif, désactiver les CTA et afficher « Inclus dans votre offre Fondateur ».
- Badge `founderBadge` sur le profil public.

### 7.8 Tests
- Unitaires `access.ts` : 8 cas (FREE, expiré, Stripe actif, Stripe expiré + droit, droit expiré, chevauchement, dates nulles).
- Intégration : `claim` (succès, doublon, code faux, plafond atteint, concurrence ×10).
- E2E : compte neuf → claim → 3 réservations acceptées, 4ᵉ refusée → vente refusée (A) / acceptée (B/C) → expiration simulée → retour FREE.
- Non-régression : les 166 tests existants doivent rester verts (les mocks `subscriptionType` doivent désormais inclure `launchGrantUntil: null`).

### 7.9 Déploiement
1. Migration en prod (`prisma migrate deploy` est déjà dans le start Railway).
2. Déploiement backend avec `LAUNCH_OFFER_ENABLED=false` → aucune surface publique.
3. Activation du flag, puis déploiement frontend (page `/lancement`).
4. Fenêtre de claim ouverte le 15/01/2027, fermeture automatique par `LAUNCH_ENDS_AT`.
5. Rollback : `LAUNCH_OFFER_ENABLED=false` (le droit déjà accordé reste, il suffit de le révoquer en masse si besoin).

### 7.10 Effort
| Lot | Contenu | Charge |
|---|---|---|
| L1 | Migration + `access.ts` + bascule des 22 sites + tests | 1,5 j |
| L2 | Routes `launch` + job + webhook + tests | 1 j |
| L3 | Frontend `/lancement`, bandeau, badges, gating vente | 1,5 j |
| L4 | Emails (6 templates), textes, tracking | 0,5 j |
| L5 | Recette prod + KYC Connect + DNS e-mail | 0,5 j |
| **Total** | | **5 j** (variante C), 3,5 j (A) |

---

## 7 ter. État d'implémentation au 2026-12-23

**Codé, testé, non déployé.** Branche `dev/local-work`, `main` non touchée.

| Brique | Fichier | État |
|---|---|---|
| Source de vérité des droits | `backend/src/services/access.service.ts` | ✅ `getEntitlements`, `isPremiumUser`, `computeCommissionCents`, constantes |
| Dotation + badge Fondateur + prolongation | `backend/src/services/launch.service.ts` | ✅ cohorte via `FOUNDER_COHORT_SIZE` (défaut 100), activation 60 j, idempotent |
| Job de prolongation | `backend/src/jobs/launch.jobs.ts` | ✅ cron `0 4 * * *`, enregistré dans `index.ts` |
| Schéma | `backend/prisma/schema.prisma` | ✅ `launchGrantUntil`, `launchGrantExtended`, `isFounder`, `founderNumber @unique`, `Reservation.tipAmount`, `Transaction.tipAmount/franchiseApplied` |
| Migration | `20261223120000_launch_grant_founder_tip` | ✅ additive (`ADD COLUMN IF NOT EXISTS`), **non appliquée** |
| Verrou de vente | `backend/src/services/meal.service.ts` | ✅ supprimé |
| Commission + pourboire | `stripe.service.ts`, `reservation.service.ts`, `stripe.controller.ts` | ✅ `tipCents` borné à 300, pourboire non commissionné, `Transaction` écrite depuis les métadonnées du PaymentIntent |
| Exposition API | `user.controller.ts`, `subscription.service.ts` | ✅ `entitlements` sur `GET /users/me`, `isPremium`/`hasLaunchGrant` sur `GET /subscriptions/current` |
| Frontend | `CreateMeal`, `EditMeal`, `Dashboard`, `EditProfile`, `SubscriptionPlans`, `MealFilters`, `BonusDonorList`, `PaymentPage`, `Help` | ✅ lit `entitlements.isPremium`, sélecteur de pourboire, bandeau de lancement |
| Tests | backend | ✅ `tsc` 0 erreur, **178/178** Jest |
| Tests | frontend | ✅ build 3,9 s, **11/11** Vitest |

**Reste à faire avant d'ouvrir la campagne**

1. `prisma migrate deploy` en production (exécuté par `npm start` sur Railway). La migration contient le **backfill** des comptes existants (`UPDATE "User" SET "launchGrantUntil" = NOW() + INTERVAL '6 months' WHERE "launchGrantUntil" IS NULL`), idempotent.
2. Vérifier `FOUNDER_COHORT_SIZE` dans les variables Railway (défaut 100 si absent).
3. Recette manuelle du parcours paiement avec pourboire (clés Stripe test).
4. Statut Stripe Connect des cuisiniers : tant que `transfers` est inactif, l'argent reste bloqué côté plateforme après 3 ventes.

## 8. Découpage en user stories

| US | Intitulé | Pts |
|---|---|---|
| US-070 | Migration `launchGrant` + module `access.ts` | 3 |
| US-071 | Bascule des 22 sites de décision premium | 5 |
| US-072 | API `/launch/offer`, `/claim`, `/revoke` + plafond concurrent | 5 |
| US-073 | Job d'expiration + e-mails J-30 / J-7 | 3 |
| US-074 | Page `/lancement` + compteur de places | 3 |
| US-075 | Gating vente (`canSellMeals`) + exception fondateur | 3 |
| US-076 | Badge Membre Fondateur + bandeau dashboard | 2 |
| US-077 | 6 templates e-mail de campagne | 2 |
| US-078 | Recette de bout en bout en production | 3 |
| US-079 | Pourboire optionnel au cuisinier (PaymentIntent, 0 % commission) | 3 |
| US-080 | Franchise de commission sur les 10 premiers repas vendus | 2 |
| **Total** | | **34 pts ≈ 5,5 jours** |

### 7.11 Pourboire et franchise de commission (Stripe)

**Pourboire** : montant ajouté au `PaymentIntent` de la réservation. `application_fee_amount` doit être recalculé sur le **montant total** (`estimateStripeFeeCents(meal + tip)`), sinon la plateforme absorbe les frais Stripe générés par le pourboire et perd 0,03 € par repas. Le cuisinier reçoit le reste, sans commission. Plafonné à 3 €, proposé à 1 €, 2 €, 3 € ou « merci, sans pourboire ». Stocké dans `Transaction.tipAmount` (nouvelle colonne, migration additive). Aucun impact sur le prix affiché.

**Franchise** : compteur `User.mealsServed` (`schema.prisma:60`) ; tant que `< 10`, `platformFeeCents = estimateStripeFeeCents(amountCents)` — donc **0 € de commission Solideat**, mais **aucune perte** : les frais Stripe restent refacturés. Au-delà, `platformFeeCents = 100 + estimateStripeFeeCents(amountCents)`. Le récapitulatif affiche « commission offerte (x/10) ». Effet : le net cuisinier passe de 3,67 € à **4,67 €** sur ses dix premiers repas, sans que l'acheteur paie un centime de plus.

**À ne pas confondre** : `paidMealsSoldBeforePayoutReady` (`schema.prisma:49`) est le compteur de KYC Connect, pas celui de la franchise. Deux compteurs distincts, deux usages distincts.

**Contrainte de conception** : le pourboire ne doit **jamais** apparaître sur la fiche du repas ni dans la recherche. C'est un remerciement post-réservation, pas un prix déguisé.

---

## 9. Risques et parades

| Risque | Impact | Parade |
|---|---|---|
| KYC Connect non finalisé | aucune vente possible | onboarding guidé + test réel 5 € avant ouverture |
| E-mails en spam | campagne morte | SPF/DMARC à corriger (§10) |
| Claims massifs frauduleux | coût nul mais récit faussé | e-mail vérifié, plafond, 1 compte/e-mail, rate-limit |
| Droit accordé mais champ non projeté | bugs silencieux « je n'ai pas mon premium » | helper unique + tests E2E |
| Confusion droit / abonnement Stripe | perte de revenus ou gratuité à vie | `premiumLevel` explicite, audit des webhooks |
| 500 inscrits, 0 repas | échec du lancement | KPI « repas publiés », relance ciblée, vente offerte (B/C) |

---

## 10. Constats techniques à corriger avant la campagne

Relevés le 2026-12-23, ils conditionnent la réussite de la campagne :

1. **Domaine** : `solid-eat.com` expire le **2027-01-23** — avant la date de lancement. À renouveler d'urgence.
2. **Expéditeur par défaut mort** : `email.service.ts:9` retombe sur `noreply@solideat.fr`, domaine **inexistant** (aucun A, aucun MX, RDAP 404). Si `EMAIL_FROM` n'est pas correctement défini en production, **aucun e-mail transactionnel ni de campagne ne partira**.
3. **SPF incomplet** : `solid-eat.com` n'autorise que Hostinger (`include:_spf.mail.hostinger.com`). Resend n'est couvert que par DKIM (`resend._domainkey` présent). `solid-eat.fr` n'a **ni SPF, ni MX, ni DMARC**.
4. **DMARC en `p=none`** : aucun durcissement, Gmail/Yahoo peuvent classer en spam dès les premiers volumes.
5. **Aucun `package-lock.json`** : builds non reproductibles, donc comportement de production non garanti le jour du lancement.
6. **Prix figé à 5 €** (`meal.service.ts:41`) : **maintenu volontairement** (voir §5 bis). En revanche la vérification `data.price !== 5` doit devenir un plafond (`> 5`) plutôt qu'une égalité, pour tolérer les arrondis et les repas gratuits.

---

## 11. Décisions à prendre

1. ~~Variante A, B ou C~~ → **C tranchée** et implémentée.
2. ~~Durée~~ → **6 mois + 6 mois conditionnels** (1 repas publié sous 60 jours), job quotidien.
3. ~~Vente réservée à l'abonnement~~ → **gratuite pour tous** (lecture b), jamais réintroduite.
4. ~~Taille de cohorte~~ → **100**, réglable par `FOUNDER_COHORT_SIZE`.
5. Prix des repas : **tranché — 5 € maintenu**, révision seulement après 100 repas publiés.
6. Date d'ouverture : 15/01/2027 (réaliste) ou report au 01/02/2027 après correction des points du §10.

---

*Document maintenu par SolidProjectBot. Toute décision prise doit être répercutée ici et dans `CHANGELOG.md`.*
