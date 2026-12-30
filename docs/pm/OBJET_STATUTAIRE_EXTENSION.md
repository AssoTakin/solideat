# L'objet statutaire face à SOLID'EAT — trois options, une recommandation

> Dernière mise à jour : 2026-12-30
> Décision liée : `ENTITE_JURIDIQUE_LANCEMENT.md` (éditeur = TAKA INSIDE, pas de société avant les seuils)

## La question, posée sans détour

TAKA INSIDE est une association culturelle : « promouvoir le Bénin à travers le monde par les musiques, arts et cultures sous toutes leurs formes ». SOLID'EAT est une place de marché alimentaire anti-gaspillage qui encaisse une commission de 1 € par repas. **Une association culturelle qui exploite une marketplace alimentaire, c'est un portage qui tient six mois, pas cinq ans.** Le problème n'est pas la pureté juridique — c'est que trois interlocuteurs vont poser la question, et qu'aucun n'acceptera « la cuisine est une culture » comme réponse suffisante :

| Interlocuteur | Ce qu'il regarde | Ce qu'il fait si ça ne colle pas |
|---|---|---|
| Stripe (risque) | description d'activité déclarée ≠ flux réels | gel des reversements, demande de justificatifs |
| Banque | objet statutaire vs encaissements | blocage de compte, clôture |
| Préfecture / INSEE | objet déclaré vs activité réelle | signalement, refus de mise à jour |
| Juge, en cas de litige | le président a-t-il engagé l'association dans son objet ? | **responsabilité personnelle du dirigeant** |

Le quatrième risque est le seul qui coûte cher à Sam personnellement : un dirigeant qui engage une association sur une activité hors objet peut être tenu responsable à titre personnel. Une phrase dans les statuts suffit à l'écarter — elle coûte zéro euro.

## Option A — Élargir l'objet (recommandée)

Une assemblée générale extraordinaire ajoute un alinéa à l'article « Objet », puis une déclaration de modification est déposée en préfecture.

**Formulation proposée** (à insérer après la phrase existante, sans rien retirer) :

> L'association a également pour objet de promouvoir une alimentation durable et la lutte contre le gaspillage alimentaire, notamment par la mise à disposition d'outils numériques — plateformes, applications, services en ligne — permettant la mise en relation de particuliers autour du partage et de la valorisation de repas, ainsi que par toute action d'éducation, de sensibilisation et d'animation culturelle liée à la cuisine et au patrimoine culinaire.
>
> Pour la réalisation de son objet, l'association peut exercer toutes activités économiques accessoires, conclure toutes conventions, percevoir des cotisations, des subventions, des dons, des produits de prestations et de commissions, et gérer tout établissement ou service s'y rapportant.

**Pourquoi cette rédaction et pas une autre** : elle rattache l'activité à l'objet culturel (« patrimoine culinaire ») *et* sécurise l'activité économique (« activités accessoires », « commissions »). C'est la seconde phrase qui protège le président ; la première ne suffit pas.

**Ce que ça change concrètement**

| Point | Avant | Après |
|---|---|---|
| Objet couvre la marketplace | non, défendable au prix d'un risque personnel | oui, explicitement |
| Commissions perçues | tolérées si accessoires | prévues par les statuts |
| Revue de risque Stripe | « activité hors objet » possible | cohérent |
| Formalités | — | AGE + PV + déclaration préfectorale (3 mois max) |
| Coût | — | **0 €** (déclaration en ligne gratuite ; publication JOAFE facultative, le récépissé fait foi) |
| Délai | — | 2 à 4 semaines (convocation 15 jours + instruction préfecture) |
| Identité culturelle de TAKA INSIDE | intacte | intacte — l'objet initial n'est pas modifié, on ajoute |

**Procédure, dans l'ordre**

1. Convoquer une AGE (convocation 15 jours avant, ordre du jour : « modification de l'article Objet »). Vérifier dans les statuts signés le quorum et la majorité applicables aux modifications statutaires (le texte de référence doit être relu, pas supposé).
2. Tenir l'AGE, voter, rédiger le PV signé + le texte consolidé des statuts.
3. Déposer la déclaration de modification dans les **3 mois** (Compte Asso / téléservice e-modification). Pièces : PV, statuts modifiés, récépissé précédent.
4. Recevoir le récépissé. La publication au JOAFE est facultative — le récépissé fait foi pour les tiers.
5. Faire répercuter au répertoire SIRENE (formulaire INSEE, voir `ENTITE_JURIDIQUE_LANCEMENT.md` §5). L'APE ne change pas : « modification de la situation hors APE ».
6. Mettre à jour `frontend/src/config/legal.ts` si la forme ou la dénomination évolue (ce n'est pas le cas ici).

## Option A bis — « et si on ne touchait pas aux statuts ? » (la vraie option clean)

Sam a posé la bonne objection le 2026-12-30 : élargir l'objet d'une association culturelle pour y loger une marketplace, **c'est de la bidouille juridique**. C'est vrai. L'option A n'est pas sale — elle est *temporaire* : elle achète 12 à 24 mois de portage acceptable, elle ne règle pas la nature commerciale de l'activité. Si SOLID'EAT doit vivre plus de deux ans, la bonne réponse est une structure dédiée.

Trois véhicules possibles, comparés sur ce qui compte ici :

| | SAS / SASU SOLID'EAT | SCIC (ou SAS coopérative) | 2ᵉ association loi 1901 |
|---|---|---|---|
| Ce qu'elle règle | tout : commissions = CA normal, equity possible, ESUS, salariat | idem + gouvernance multi-parties prenantes (cuisiniers, convives, bénévoles) | séparation des missions, coût nul |
| Ce qu'elle coûte | ~190–220 € (greffe + annonce légale), comptable 600–1 200 €/an | agrément préfectoral, 2 à 4 mois, réserves impartageables, capital variable | 0 €, mais nouveau SIREN |
| Délai | 10 jours + compte pro 48 h (Qonto/Shine) | 2 à 4 mois | 2 à 4 semaines |
| Equity | oui | oui, mais plafonnée et à parts non spéculatives | non |
| Subventions publiques | non (la structure qui les reçoit reste l'association) | oui, souvent | oui |
| Pertinent à 0 vente ? | oui, c'est le moins cher des trois qui règle le problème | non — surdimensionné | non — même question fiscale, sans equity |

**Recommandation : SAS, avec l'association au capital (même symboliquement) et une convention de partenariat.** L'association garde la mission culturelle, les subventions et le récit d'impact ; la SAS porte l'activité commerciale, la marque et les flux. C'est le schéma standard des projets ESS qui passent à l'échelle.

**Le point technique qui change tout, et que j'avais annoncé de travers** : le coût de cette bascule n'est pas « ré-onboarding de tous les cuisiniers ». Les comptes Connect sont rattachés au **compte plateforme**, pas à son SIREN. Si Stripe accepte de modifier l'entité juridique du compte existant (nom, SIREN, forme) plutôt que d'exiger un nouveau compte, les 3 comptes Connect suivent sans ré-onboarding. À faire trancher par le support Stripe **avant** de créer la SAS — la réponse conditionne le calendrier. Si Stripe refuse, alors seulement on recrée un compte et on ré-onboarde.

**Quand créer la SAS ?** Pas pour faire joli : **au premier euro de commission réellement dû**, c'est-à-dire à la première réservation payante — pas aux 500 repas/mois du §4, qui était un seuil de confort. D'ici là, la franchise de commission (10 premiers repas) et le lancement à 0 vente rendent le portage associatif fiscalement neutre.

**Corollaire, et c'est la décision à prendre maintenant** : si la SAS arrive au premier euro encaissé, **ne pas modifier les statuts de l'association du tout**. Une AGE d'extension d'objet qui devient obsolète en trois mois crée plus de confusion (préfecture, Stripe, partners) qu'elle n'en évite. L'option A ne se justifie que si le choix est de garder SOLID'EAT dans l'association pour de bon.

**Arbre de décision**

- SOLID'EAT reste dans TAKA INSIDE ≥ 2 ans, sans investisseur → **option A** (AGE, 0 €, 2–4 semaines).
- SOLID'EAT doit lever, salarier un fondateur, ou l'activité commerciale devient majoritaire → **SAS dédiée**, et l'objet statutaire de l'association n'est pas touché.
- Gouvernance réellement partagée avec les cuisiniers dès le lancement → **SCIC**, mais pas avant 50 cuisiniers actifs.


## Option B — Filiale : une SAS détenue par l'association (variante de l'option A bis)

L'association reste propriétaire de la mission et des marques ; une SAS porte l'activité commerciale.

- Coût : 300 à 500 € de greffe, 1 500 à 3 000 €/an de comptable, 1 à 3 semaines + ouverture bancaire.
- Effet immédiat sur SOLID'EAT : **nouveau compte Stripe plateforme → ré-onboarding de tous les comptes Connect** (3 créés, 1 finalisé aujourd'hui).
- Bon modèle à terme : l'association garde le récit et l'impact, la SAS garde les flux. C'est ce que font les structures ESS qui grandissent.

## Option C — Ne rien faire

On garde l'objet culturel, on lance, et on assume le risque personnel en espérant qu'aucun des quatre interlocuteurs ne regarde. C'est l'option la moins chère aujourd'hui et la plus chère en cas d'incident. À écarter dès lors que l'option A est gratuite.

## Seuils de bascule vers la société (rappel, chiffrés)

Déclencheurs écrits dans `ENTITE_JURIDIQUE_LANCEMENT.md` §4, à réviser si besoin :

1. **500 repas/mois pendant deux mois consécutifs** — la commission devient un revenu significatif, la question fiscale n'est plus théorique ;
2. **levée en equity** — incompatible avec une association ;
3. **menace sur le rescrit d'intérêt général** de TAKA INSIDE.

Signal d'alerte intermédiaire, à suivre en compta : les recettes d'activités lucratives accessoires d'une association cessent d'être exonérées au-delà du seuil de l'article 206-1-b du CGI (81 051 €) **et** si elles dépassent les recettes non lucratives. À faire confirmer par le comptable sur l'exercice réel — ce n'est pas un calcul à faire de tête.

## Ce qui reste indépendant de l'objet

- **DAC7** : dès la première vente d'un cuisinier, la plateforme doit déclarer les vendeurs à la DGFiP avant le 31 janvier N+1 au-delà de 30 transactions ou 2 000 € par vendeur. Vrai quelle que soit la structure.
- **Article 242 bis CGI** : obligation d'information des vendeurs (régime social et fiscal de leurs revenus), intégrée au parcours vendeur.
- **Médiateur de la consommation** : obligatoire en B2C, indépendant de la forme. Champ encore vide dans `legal.ts`.
