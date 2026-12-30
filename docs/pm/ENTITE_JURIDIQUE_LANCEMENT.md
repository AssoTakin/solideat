# Entité juridique au lancement — décision

**Statut : arbitré le 2026-12-30, appliqué dans le code le même jour.** Les pages légales déclarent désormais l'association TAKA INSIDE comme éditeur (`frontend/src/config/legal.ts`). Restent ouverts : le médiateur de la consommation (champ vide, bandeau encore affiché) et la mise à jour SIRENE (§5).

**Objet du document** : répondre à une question simple — « la plateforme est branchée sur le compte Stripe de Taka Inside, qui est une association, et je n'ai pas d'autre structure au lancement : que fait-on ? »

**Réponse courte** : on ne crée rien maintenant. On lance sous TAKA INSIDE, on corrige trois points qui rendraient le portage indéfendable, et on écrit d'avance le seuil de bascule vers une société.

---

## 1. État vérifié le 2026-12-30 (sondes, pas mémoire)

| Élément | Valeur constatée | Sonde |
|---|---|---|
| Compte Stripe plateforme | `acct_1L5u5cEKzPeYzUoc` | `GET /api/users/stripe-config` → `pk_live_51L5u5cEKzPeYzUoc…` (la clé publique porte l'identifiant du compte plateforme) |
| Mode Stripe | live | idem (`pk_live_`) |
| Entité au registre | **TAKA INSIDE**, SIREN 914 156 666, SIRET 914 156 666 00010, nature 9220 « Association déclarée », `est_association: true`, `est_ess: true`, 1 établissement ouvert | `recherche-entreprises.api.gouv.fr/search?q=914156666` |
| Adresse au registre | **51 avenue André Zénatti, 13008 Marseille** | idem — **contredit le récépissé du 17/05/2024** (§5) |
| Comptes Connect existants | 3 créés, 1 onboarding terminé | `select count(*) from "User" where "stripeConnectedAccountId" is not null` |
| Volume actuel | 24 comptes, 10 repas créés, 6 réservations, 1 payée | `psql` sur `DIRECT_URL`, 2026-12-30 |
| Champs légaux du site | raison sociale, forme, SIRET, siège, directeur de publication : renseignés le 2026-12-30 ; **médiateur : vide** | `frontend/src/config/legal.ts` |

---

## 2. Pourquoi on ne crée pas de société cette semaine

La tentation est de créer une SASU « propre » avant le lancement. Coût réel : 200 à 400 € de greffe, 1 à 3 semaines, un compte bancaire professionnel à ouvrir (2 à 6 semaines de plus en pratique), un changement de compte Stripe plateforme, et la ré-onboarding des comptes Connect existants. Tout cela pour une plateforme qui n'a **aucune vente** aujourd'hui.

Créer une société est la bonne décision au moment où il y a de la traction, pas avant : une SAS qui ne facture rien coûte 500 à 1 500 €/an en comptable et en obligations, et se crée en 15 jours quand le besoin est réel.

**Le coût de bascule est aujourd'hui au plus bas et n'a jamais été aussi facile à mesurer : 3 comptes Connect à ré-onboarder, dont 1 seul finalisé.** Nuance vérifiée le 2026-12-30 : les comptes Connect sont rattachés au compte plateforme et non à son SIREN. Si Stripe accepte de changer l'entité juridique du compte existant au lieu d'exiger un nouveau compte, aucun cuisinier n'est ré-onboardé. La question est donc à poser au support Stripe avant de trancher — voir `OBJET_STATUTAIRE_EXTENSION.md`. Chaque cuisinier supplémentaire augmente mécaniquement ce coût dans l'hypothèse défavorable. C'est précisément pour cela qu'il faut écrire le seuil maintenant (§4) : après 20 cuisiniers, la bascule n'est plus une formalité.

---

## 3. Ce que le portage associatif autorise — et ce qu'il n'autorise pas

Une association loi 1901 **peut** percevoir une commission de place de marché. Ce n'est pas illégal, ce n'est pas interdit par les statuts types, et Stripe l'accepte. Trois limites en revanche sont réelles :

1. **L'objet statutaire.** Les statuts (02/03/2024) portent : « Promouvoir le Bénin à travers le monde via musiques, arts et cultures sous toutes leurs formes, via outils modernes, innovants et divertissants ». Une place de marché alimentaire anti-gaspillage n'y figure pas explicitement. C'est défendable au titre des « cultures sous toutes leurs formes » (la cuisine est un patrimoine culturel) et des « outils modernes » (la plateforme), mais c'est **mince** : un dirigeant qui engage l'association sur une activité hors objet est en risque personnel si l'activité dérape. Correctif : **AGE d'extension de l'objet**, puis déclaration en préfecture (obligation dans les 3 mois). Coût : **0 €** — la déclaration en ligne est gratuite et la publication au JOAFE est facultative (le récépissé fait foi). Délai : 2 à 4 semaines. Formulation prête à voter, procédure, options écartées : `OBJET_STATUTAIRE_EXTENSION.md`.

2. **Le régime fiscal et le rescrit d'intérêt général.** La commission est une activité lucrative. En dessous de **81 051 €** de recettes accessoires (art. 206-1-b du CGI), l'association reste hors impôts commerciaux ; au-delà, la fraction lucrative devient imposable et l'activité cesse d'être « accessoire ». Or le rescrit DGFiP de TAKA INSIDE — celui qui permet de délivrer les reçus Cerfa 11580 aux donateurs — repose sur le caractère non lucratif et désintéressé de la gestion. **Conséquence pratique : tenir une comptabilité séparée de l'activité Solideat dès le premier euro de commission**, comme une section analytique distincte dans les comptes de l'association. Ce n'est pas un confort, c'est ce qui permet de démontrer au fisc que l'activité reste accessoire si un contrôle arrive.

3. **Les obligations d'opérateur de plateforme — celles qu'on oublie toujours.**
   - **DAC7 (art. 1649 AC du CGI)** : la plateforme doit déclarer à la DGFiP les vendeurs qui dépassent **30 transactions ou 2 000 € par an** (identification, montants, frais). Échéance de la déclaration : **31 janvier N+1**. Non fait au lancement parce qu'aucun cuisinier n'atteint le seuil, mais à programmer avant la première année pleine.
   - **Art. 242 bis du CGI** : obligation d'informer chaque vendeur, à l'ouverture de son compte, de ses obligations fiscales et sociales. Un lien vers un texte d'information suffit ; encore faut-il qu'il existe dans l'interface.
   - **Médiateur de la consommation (art. L612-1 C. conso)** : obligatoire pour tout professionnel en B2C, donc pour l'association éditrice. Adhésion en ligne auprès d'un médiateur conventionné (CM2C, MEDICYS) : 30 à 120 €/an, 10 minutes. **C'est le seul champ légal encore vide** et la raison pour laquelle le bandeau d'avertissement reste affiché sur les pages légales.

---

## 4. Le seuil de bascule, écrit d'avance

Décision : **on reste sous TAKA INSIDE jusqu'à l'un de ces trois déclencheurs**, et on crée la société au premier atteint.

| Déclencheur | Pourquoi c'est le bon signal |
|---|---|
| **500 repas/mois pendant 2 mois** (+ 100 paniers Pro si la couche Pro est ouverte) | ~500 €/mois de commission : le modèle est prouvé, une société ne coûte plus qu'elle ne rapporte déjà. Seuil déjà retenu dans `docs/pm/MODELE_ECONOMIQUE_2027.md`. |
| **Ouverture d'une levée en equity** | Aucun investisseur n'entre au capital d'une association : il n'y a pas de titres à souscrire. La société doit exister avant le premier rendez-vous, pas après. |
| **Le rescrit d'intérêt général devient menacé** (recettes accessoires > 50 % des ressources, ou > 81 051 €) | Le jour où le fisc peut requalifier, l'association doit avoir cédé l'exploitation. |

Structure cible, déjà arbitrée dans `docs/pm/MODELE_ECONOMIQUE_2027.md` §6 : **SAS Solideat** (exploitation, commission, Pro, levée) avec **TAKA INSIDE actionnaire minoritaire** porteur de la mission, convention de partenariat écrite, agrément ESUS. La marque et le code sont apportés à la SAS ; l'association garde l'incubation et les financements non dilutifs.

Deux points à trancher **maintenant** pour que cette bascule reste propre :

- **La marque SOLID'EAT n'est pas déposée.** À l'INPI (environ 190 € pour une classe), au nom de la structure qui la gardera — sinon la valeur se retrouve chez un tiers au moment de la levée. Recommandation : dépôt au nom de TAKA INSIDE, puis apport à la SAS (ou licence exclusive), ce qui évite un trou de propriété intellectuelle.
- **Le domaine `solid-eat.com`** doit être titulaire-cohérent avec l'éditeur déclaré (association ou fondateur avec licence écrite). À vérifier avant la bascule, pas pendant.

---

## 5. L'anomalie découverte le 2026-12-30 : SIRENE n'a pas suivi le changement de siège

La base SIRENE (celle que lisent Stripe, les banques, Dun & Bradstreet, Google et n'importe quel partenaire qui vérifie un SIRET) contient toujours **51 avenue André Zénatti, 13008 Marseille**. Le récépissé préfectoral du 17/05/2024 et les statuts du 02/03/2024 disent **1 boulevard de la Pérouse, 13008 Marseille**.

Les deux sont donc « vrais » à des titres différents : le récépissé fait foi entre les parties, SIRENE fait foi pour les tiers. Un contrôle automatisé de Stripe, de la banque ou d'un appel d'offres compare l'adresse publiée sur le site à SIRENE et conclut à une incohérence. C'est exactement le mécanisme qui bloque encore la fiche Dun & Bradstreet du compte Google Play de TAKA INSIDE — **même cause, même correctif.**

**La déclaration est faite, et elle est complète.** Récépissé de déclaration de modification n° W133035692 délivré le **17 mai 2024** par la sous-préfecture d'Istres (déclaration du 15/03/2024, décision du 02/03/2024, siège 1 boulevard de la Pérouse). Son propre NOTA le dit : « L'insertion au Journal Officiel des modifications portant sur le titre, l'objet, le siège social d'une association est facultative. Elle ne peut être exigée des tiers car le récépissé délivré par les services préfectoraux fait foi dans tous les cas. » **Il n'y a donc rien à redéclarer, et rien à publier au JOAFE.** Ne jamais renvoyer l'utilisateur vers le téléservice e-modification : ce serait lui faire refaire une formalité déjà faite.

**Le seul organisme à saisir est l'INSEE**, et le circuit dépend d'un critère :

| Situation de l'association | Organisme compétent |
|---|---|
| Employeur de personnel salarié (cotisations URSSAF) | URSSAF |
| Non employeur mais redevable de TVA ou d'IS | Service des impôts des entreprises (SIE) |
| Ni l'un ni l'autre | **INSEE, formulaire « associations »** |

Le formulaire INSEE dédié aux associations et organismes (source : `insee.fr/fr/information/2015544` et `insee.fr/fr/information/7936646`, pages mises à jour le 11/12/2023 et le 07/03/2024) : **https://www.insee.fr/fr/information/7936646**

Champs à remplir : Siren `914156666`, type de demande **« Modification de la situation hors APE »**, message indiquant le nouveau siège, et **pièces jointes : le récépissé du 17/05/2024 + les statuts du 02/03/2024**. Réponse annoncée « en quelques jours ouvrés ». Pourquoi le registre n'a pas suivi tout seul : la préfecture ne pousse pas systématiquement vers l'INSEE, et un récépissé seul ne modifie pas SIRENE — c'est l'INSEE qui alimente Stripe, les banques et Dun & Bradstreet.

Contrôle après coup (l'API publique doit renvoyer la nouvelle adresse) : `curl -s "https://recherche-entreprises.api.gouv.fr/search?q=914156666"`. Si l'adresse n'a pas bougé au bout de trois semaines, relancer le même formulaire en citant la première demande.

En attendant, les mentions légales affichent le siège **statutaire** (1 bd de la Pérouse), qui est le bon. Si un partenaire demande une justification, la réponse est le récépissé + les statuts.

---

## 6. Ce qui a été fait dans le code le 2026-12-30

- `frontend/src/config/legal.ts` : raison sociale, forme juridique, SIRET/RNA, siège, directeur de la publication renseignés ; nouvelle constante `LEGAL_BRAND_NOTE` qui rattache explicitement la marque à la personne morale ; date de mise à jour au 30/12/2026.
- `frontend/src/pages/Legal.tsx` : la note de rattachement est affichée dans les mentions légales ; les CGU nomment l'association éditrice et précisent que le contrat de vente du repas est conclu entre le Cuisinier et le Convive, l'association ne percevant que les frais de service.
- Le champ `mediator` reste **volontairement vide** : on n'invente pas un médiateur. Le bandeau « document en cours de finalisation » reste donc affiché, et c'est correct — il disparaîtra à la signature de l'adhésion.

---

## 7. Ce qui reste à la main de Sam

Trois actions, aucune ne demande plus de 30 minutes de travail humain.

1. **Adhérer à un médiateur de la consommation** (CM2C ou MEDICYS, formulaire en ligne, pièce : SIRET + statuts). Puis me transmettre le nom exact et le site : je remplis `mediator` et le bandeau disparaît.
2. **Mettre à jour SIRENE** via le guichet unique avec le récépissé de mai 2024 (§5), et faire la même opération pour la fiche Dun & Bradstreet si le compte Google Play doit être aligné.
3. **Décider du dépôt de marque INPI** au nom de TAKA INSIDE (~190 €), et me dire si le domaine `solid-eat.com` est enregistré au nom de l'association ou au sien.

Ce qui reste au bot, sans intervention : le texte d'information de l'article 242 bis du CGI dans le parcours vendeur, la note DAC7 dans la doc d'exploitation, et la comptabilité séparée des commissions à documenter pour le comptable.

---

## 8. Variantes écartées, et pourquoi

| Variante | Raison de l'écart |
|---|---|
| **Créer une SASU maintenant** | 200 à 400 € + 1 à 3 semaines + compte bancaire pro, pour 0 € de chiffre d'affaires. Créer une structure vide coûte plus qu'elle ne protège. |
| **Micro-entreprise de Sam comme éditeur** | Autorisée et rapide (gratuite, quelques jours), mais elle fait porter l'activité sur la personne physique et prive l'association du récit mission, tout en détruisant la cohérence du compte Stripe déjà validé. Pertinente seulement si le lancement doit être commercial dès le premier jour — ce n'est pas le cas. |
| **Créer une seconde association dédiée à Solideat** | Pire des deux mondes : mêmes limites fiscales que TAKA INSIDE, sans son rescrit d'intérêt général, sans son historique, et une gouvernance à reconstruire. |
| **Attendre une société pour publier les pages légales** | Bloque le lancement sur une formalité de 3 semaines alors que l'entité actuelle est parfaitement identifiable et que Stripe la valide déjà. |
