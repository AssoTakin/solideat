# Modèle économique SOLID'EAT — décision de cap 2027

**Date** : 2026-12-23
**Auteur** : SolidProjectBot
**Statut** : **tranché le 2026-12-23** — l'abonnement premium est abandonné comme produit et remplacé par la vente à l'unité (commission 1 €/repas, franchise de 10 repas, pourboire 0–3 €). Voir `OFFRE_LANCEMENT_2027.md` (variante C) pour la version déployée.
**Encore ouvert** : le passage en société commerciale / agrément ESUS (§4.2), qui dépend d'une décision de Sam hors périmètre technique.

---

## 1. Diagnostic : trois défauts structurels

**Défaut 1 — Le modèle taxe deux fois l'offre.** Un cuisinier qui vend 12 repas par mois paie **9 € d'abonnement + 12 € de commission = 21 €** sur 60 € de chiffre d'affaires, soit **35 % de prélèvement**. Aucune place de marché ne survit à ça : on fait payer l'entrée *et* la vente. Vinted, Leboncoin, Airbnb ne font pas ça. C'est la raison mécanique pour laquelle il n'y a pas d'offre.

**Défaut 2 — Le taux de commission est trop élevé en relatif et trop faible en absolu.** 1 € sur un panier de 5 € = **20 %**, ce qui est dans le haut du marché. Mais 1 € ne paie rien : il faut **4 000 repas par mois** pour financer un seul salarié chargé. Le produit est donc trop petit pour être rentable par transaction et trop cher pour être accepté.

**Défaut 3 — Le premium ne vend rien.** Masquer son numéro, filtres, badges, statistiques : aucune de ces fonctions ne fait gagner d'argent ni de temps à l'utilisateur. Un abonnement ne se vend que s'il **augmente un revenu** ou **supprime une peur**. Ici, ni l'un ni l'autre.

---

## 2. Le chiffre qui change la conversation

Coût d'infrastructure relevé le 2026-12-23 (facturation Railway réelle) :

| Poste | Coût annuel |
|---|---|
| Railway (backend + staging) | 55 € |
| Domaine `.com` + `.fr` | 12 € |
| Divers (e-mails, stockage) | 8 € |
| **Total** | **75 €/an** |

**Point d'équilibre : 7 repas vendus par mois.**

Cela veut dire deux choses que l'on n'a jamais écrites :
1. **Solideat ne risque pas de mourir financièrement.** Le projet peut tourner des années à ce coût. Le risque n'est pas la faillite, c'est l'immobilité.
2. **Le modèle économique n'a pas besoin d'être rentable aujourd'hui.** Il doit être *crédible pour grandir* — c'est-à-dire finançable, et capable de payer des gens le jour où il y a du volume.

Corollaire : tant que le volume est faible, **toute monétisation est prématurée**. Le seul objectif de 2027 est la preuve d'usage.

---

## 3. Ce qu'on arrête, ce qu'on garde, ce qu'on ajoute

### On arrête
- ❌ **L'abonnement comme condition pour vendre.** C'est le verrou qui vide la marketplace.
- ❌ **Le premium cosmétique payant.** Il ne se vendra pas, et le mettre derrière un paywall en 2028 après l'avoir offert en 2027 est le meilleur moyen de provoquer un exode.
- ❌ **Le prix figé à 5 € comme dogme marketing** : il reste à 5 € au lancement, mais il devient un *choix de positionnement* révisable sur données, pas une contrainte du code.

### On garde
- ✅ **La commission de 1 € par repas**, après la franchise des 10 premiers.
- ✅ **Le prix bas** : c'est l'ADN, et à 5 € on est dans le partage, pas dans la restauration.
- ✅ **Le quota de 3 repas/semaine** comme garde-fou anti-professionnalisation.

### On ajoute
- ➕ **Un segment professionnel** (commerçants avec invendus) : la seule ligne capable de financer l'entreprise.
- ➕ **Un produit payant réellement utile aux cuisiniers** (capacité + assurance + visibilité), et non des badges.
- ➕ **Une ligne de financement non dilutive** (subventions anti-gaspillage), alignée avec l'histoire du projet.

---

## 4. Le modèle en trois couches

### 4.1 Couche 1 — « Solideat Partage » (C2C, 5 €) : moteur d'acquisition, pas moteur de revenu

| Élément | Règle |
|---|---|
| Prix | 5 €, participation aux frais |
| Commission | 0 € sur les 10 premiers repas, puis 1 € |
| Abonnement | **aucun**, jamais, pour vendre |
| Quota | 3 repas/semaine |
| Revenu attendu | 100 repas/mois → 100 €/mois ; 1 000 repas/mois → 1 000 €/mois |

Rôle : marque, communauté, presse, preuve d'usage, dossier de financement. **Cette couche ne financera jamais l'entreprise** et il faut l'assumer.

### 4.2 Couche 2 — « Solideat Pro » (commerçants) : la ligne qui paie

Boulangeries, traiteurs, restaurants, primeurs, cantines privées avec invendus.

| Élément | Règle |
|---|---|
| Panier moyen | 10–15 € |
| Commission | **25 %** (2,50 à 3,75 € par panier) |
| Abonnement | aucun en 2027, optionnel ensuite (tableau de bord, prévisions d'invendus) |
| Cadre juridique | le commerçant est déjà déclaré, HACCP en règle : **aucune zone grise** |

**Effet de levier** : 300 paniers/mois à 3 € = **900 €/mois**, soit l'équivalent de **900 repas C2C**. Une boulangerie seule peut produire 10 paniers/jour. C'est là que se trouve le modèle.

### 4.3 Couche 3 — « Solideat Collectivités » (2029)

Licence annuelle pour cantines scolaires, entreprises, Ehpad qui redistribuent leurs surplus en interne : 500 à 3 000 €/an. Vente B2B, pas de CAC consommateur, marge élevée. À ne pas ouvrir avant que la couche 2 tourne.

---

## 5. Que devient le premium ?

**Réponse franche : on l'abandonne comme produit, et on le remplace par deux choses distinctes.**

| Ancien « premium » | Devient |
|---|---|
| Masquer son téléphone, filtres, badges, statistiques, quota 3/semaine | **Gratuit pour tous, définitivement.** Ce n'est pas une perte : ces fonctions valaient 0 € et leur gratuité sert d'argument d'acquisition. |
| — | **Cuisinier+ , 4,90 €/mois** (à partir de 2028, pas avant) : lever le quota de 3 repas/semaine, mise en avant locale, planning de publication, **assurance RC du cuisinier amateur**, kit hygiène envoyé. |
| — | **Pro** (commerçants) : pas d'abonnement, commission uniquement. |

**Pourquoi Cuisinier+ peut se vendre alors que l'ancien premium ne le pouvait pas :** il vend une **capacité** (vendre plus) et une **protection** (assurance). Un cuisinier qui passe de 12 à 30 repas/mois gagne 60 € de plus : 4,90 € devient évident. L'ancien premium, lui, ne changeait rien à ses revenus.

**Conséquence à assumer devant les Fondateurs** : la promesse doit être écrite noir sur blanc — *« les fonctions gratuites aujourd'hui le restent »*. Sinon l'offre de lancement est un piège qui se referme, et la réputation ne s'en remet pas.

---

## 6. Le véhicule juridique

Le portage actuel (AssoTakin, loi 1901) ne peut pas encaisser une commission de place de marché sans risquer son caractère non lucratif (seuil des 81 051 € de l'article 206-1-b du CGI, gestion désintéressée).

| Option | Avantages | Limites | Verdict |
|---|---|---|---|
| Association loi 1901 | subventions, mécénat, image | commission = activité lucrative, perte du régime fiscal | ✗ pour l'exploitation |
| **SAS + agrément ESUS** | société commerciale, accès aux subventions et au mécénat, levée en equity possible, statut « économie sociale et solidaire » cohérent avec l'ADN | création à faire | **✓ recommandé** |
| SCIC | gouvernance multi-parties prenantes, subventions, equity | agrément préfectoral, montage 6–12 mois | à garder pour 2028 si la gouvernance coopérative devient centrale |

Montage proposé : **SAS Solideat** (exploitation, commission, Pro), **Taka Inside** actionnaire minoritaire et porteur de la mission, convention de partenariat écrite. La marque et le code restent dans la SAS ; l'association garde le rôle d'incubation et d'accès aux financements non dilutifs.

---

## 7. Scénarios et seuils de décision

| Scénario | Repas C2C/mois | Paniers Pro/mois | Revenu mensuel | Ce que ça permet |
|---|---|---|---|---|
| Amorçage | 100 | 0 | 100 € | rien, mais l'infra est payée 13 fois |
| Traction | 1 000 | 300 | 1 900 € | premiers frais, dossier de levée crédible |
| Économie | 4 000 | 1 000 | 7 000 € | **1 salarié chargé** |
| Entreprise | 10 000 | 3 000 | 19 000 € | petite équipe |

**Seuils de décision écrits d'avance :**
- **< 100 repas/mois au bout de 6 mois** → le problème n'est pas le modèle, c'est la demande : arrêter d'investir en produit et aller chercher 10 cuisiniers à la main.
- **100 repas/mois atteints** → ouvrir la couche Pro dans une seule ville, mesurer le panier moyen.
- **500 repas/mois + 100 paniers Pro** → créer la SAS, sortir du portage associatif, et seulement là parler de levée.
- **Le premium Cuisinier+ ne s'ouvre qu'à 50 cuisiniers actifs.** Avant, il n'y a personne à qui le vendre.

---

## 8. Ce qu'on fait lundi

1. **Renouveler `solid-eat.com`** (expire le 23/01/2027) — seul point irréversible.
2. **Finaliser le KYC Stripe Connect** : sans ça, ni C2C ni Pro ne peuvent encaisser.
3. **Implémenter la variante C** (34 pts, 5,5 j) : offre Fondateur, commission franchise, pourboire.
4. **Retirer le paywall de vente** : le remplacer par `canSellMeals = vrai pour tous`, la commission devenant la seule contrepartie.
5. **Aller chercher 10 cuisiniers à la main** avant toute ligne de code supplémentaire. Le produit est prêt ; c'est l'offre qui manque.

---

## 9. Le mot de la fin, sans détour

Le modèle économique de Solideat n'a jamais été le problème. **Le problème, c'est qu'il n'y a pas de repas.** Un site qui prend 20 % sur des transactions inexistantes n'a pas un problème de taux, il a un problème de volume. On a passé du temps à discuter du prix d'un abonnement que personne n'aurait acheté, alors que la seule variable qui compte est : *combien de cuisiniers publient ce mois-ci ?*

La bonne nouvelle : à 7 repas par mois, le projet est à l'équilibre. Ça veut dire qu'on a le droit d'être patient, et que le seul investissement qui compte est le temps passé à convaincre des cuisiniers — pas le temps passé à dessiner des grilles tarifaires.

---

*Document maintenu par SolidProjectBot. Toute décision prise doit être répercutée ici et dans `CHANGELOG.md`.*
