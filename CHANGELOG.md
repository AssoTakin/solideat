# Journal des modifications — SOLID'EAT

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Dates au format AAAA-MM-JJ.

L'historique antérieur à cette date n'est pas reconstitué : il reste consultable via `git log` et les documents de `docs/dev/`.

## [2026-12-30] — Entité éditeur : l'association TAKA INSIDE, et un siège que SIRENE n'a pas suivi

**Question traitée** : la plateforme est branchée sur le compte Stripe de TAKA INSIDE (association loi 1901) et aucune autre structure n'existe au lancement. Faut-il créer une société avant d'ouvrir ?

**Réponse retenue** : non. On lance sous TAKA INSIDE, l'entité est renseignée dans les pages légales, et la bascule vers une SAS est bornée par trois déclencheurs écrits d'avance.

### Ajouté
- **Identité de l'éditeur dans `frontend/src/config/legal.ts`** : raison sociale `TAKA INSIDE`, forme « Association déclarée (loi du 1er juillet 1901), à but non lucratif », SIRET 914 156 666 00010 + RNA W133035692, siège statutaire 1 boulevard de la Pérouse 13008 Marseille, directeur de la publication Samuel DOKPONOU (Président). Nouvelle constante `LEGAL_BRAND_NOTE` affichée en tête des mentions légales : SOLID'EAT est présenté comme le nom d'une plateforme exploitée par l'association, pas comme une personne morale distincte.
- **CGU** : l'association est nommée comme éditrice et percevant les frais de service ; il est précisé que le contrat de vente du repas est conclu directement entre le Cuisinier et le Convive.
- **`docs/pm/ENTITE_JURIDIQUE_LANCEMENT.md`** : décision datée, état vérifié par sondes, limites du portage associatif (objet statutaire, seuil de 81 051 € de l'article 206-1-b du CGI, DAC7 et art. 242 bis), seuils de bascule vers une SAS Solideat + ESUS, variantes écartées, et les trois actions qui restent à Sam.
- **`docs/pm/OBJET_STATUTAIRE_EXTENSION.md`** : réponse à « une association culturelle peut-elle porter SOLID'EAT ? ». Les quatre interlocuteurs qui poseront la question (Stripe, banque, préfecture, juge), la formulation d'extension de l'objet prête à voter en AGE — objet élargi au patrimoine culinaire **et** clause d'activités économiques accessoires avec commissions —, la procédure pas à pas, le coût réel (**0 €**, la publication au JOAFE étant facultative depuis que le récépissé fait foi), et les options écartées (filiale SAS détenue par l'association, statu quo). Le coût annoncé la veille (50 € de JOAFE, 1 à 2 mois) était surévalué et a été corrigé dans `ENTITE_JURIDIQUE_LANCEMENT.md` §3.

### Modifié
- **Médiateur de la consommation toujours vide, volontairement** : le bandeau « document en cours de finalisation » reste affiché tant que l'adhésion (CM2C, MEDICYS) n'est pas signée. Un médiateur inventé serait pire qu'un champ vide.
- **Option clean documentée** : `OBJET_STATUTAIRE_EXTENSION.md` ne présente plus l'extension d'objet comme la seule voie. Ajout d'une comparaison SAS / SCIC / seconde association, de l'arbre de décision et d'un corollaire explicite — si la société dédiée arrive au premier euro de commission, **on ne touche pas aux statuts de l'association**. Correction corrélative dans `ENTITE_JURIDIQUE_LANCEMENT.md` §2 : les comptes Connect sont rattachés au compte plateforme, pas à son SIREN, donc un changement d'entité accepté par Stripe n'impose pas de ré-onboarder les cuisiniers. À faire trancher par le support Stripe.

### Corrigé
- **Canal de correction SIRENE erroné** : la première rédaction renvoyait vers le guichet unique INPI (`formalites.entreprises.gouv.fr`) et vers un nouveau passage par le téléservice e-modification. Faux pour une association dont le siège a déjà été déclaré : le récépissé préfectoral suffit (son NOTA précise que l'insertion au JOAFE est facultative et qu'il fait foi), et la mise à jour du répertoire relève de l'**INSEE** — formulaire associations `https://www.insee.fr/fr/information/7936646`, ou URSSAF si l'association est employeuse, ou le SIE si elle est redevable de TVA/IS. Corrigé dans `docs/pm/ENTITE_JURIDIQUE_LANCEMENT.md` §5 et dans le README.

### Constaté (non corrigé, action côté Sam)
- **SIRENE contredit le récépissé préfectoral** : `recherche-entreprises.api.gouv.fr` renvoie toujours `51 AVENUE ANDRE ZENATTI 13008 MARSEILLE` pour le SIRET 914 156 666 00010, alors que les statuts du 02/03/2024 et le récépissé du 17/05/2024 actent le 1 boulevard de la Pérouse. La déclaration préfectorale est faite et suffit ; la mise à jour du répertoire relève de l'**INSEE** (formulaire associations `https://www.insee.fr/fr/information/7936646`). Même cause que l'adresse obsolète de la fiche Dun & Bradstreet du compte Google Play de TAKA INSIDE. Les mentions légales publient le siège statutaire (le bon) ; c'est SIRENE qu'il faut aligner.
- **Coût de bascule mesuré au plus bas** : 3 comptes Stripe Connect créés, 1 seul onboarding terminé, 24 comptes, 10 repas, 6 réservations, 1 paiement. Changer de compte plateforme aujourd'hui coûte 3 ré-onboardings ; chaque cuisinier supplémentaire augmente ce coût.

### Vérifié
- Suite frontend avant commit : `tsc` 0 erreur, vitest vert, `vite build` OK. Backend non touché.

## [2026-12-28] — Exploitabilité : adresses d'envoi, CI, sauvegarde prouvée, pages légales

Quatre manques bloquants pour un lancement public, traités dans la même journée que le parcours KYC.

### Ajouté
- **Pages légales** : `/mentions-legales`, `/cgu` (CGU/CGV) et `/confidentialite` (`frontend/src/pages/Legal.tsx`), avec pied de page `frontend/src/components/LegalFooter.tsx` sur l'accueil et lien d'inscription repointé de `/help` vers `/cgu`. Les informations d'entité sont centralisées dans `frontend/src/config/legal.ts` ; tant qu'un champ obligatoire est vide, chaque page affiche un bandeau « document en cours de finalisation ». Contenu RGPD complet (bases légales, sous-traitants, transferts hors UE, durées, droits, CNIL) et CGV alignées sur le code réel : frais de service 1 € offerts sur les 10 premiers repas servis, pourboire 0–3 €, annulation jusqu'à 7 h avant retrait, KYC Connect conditionnant le reversement.
- **Intégration continue** : `.github/workflows/ci.yml`, deux jobs (backend `prisma generate` + `tsc` + `jest` ; frontend `tsc` + `vitest` + `vite build`) sur PR, push `main`/`dev/local-work` et `workflow_dispatch`, avec `concurrency` annulant les exécutions obsolètes.
- **Sauvegarde** : `scripts/backup-db.sh` (dump `-Fc` via `postgres:17`, vérification `pg_restore -l`, chiffrement AES256 GPG, SHA-256) et `scripts/restore-db.sh` (restauration dans une base de contrôle + compteurs). Workflow `.github/workflows/backup-db.yml` hebdomadaire (dimanche 03:00 UTC) publiant un artefact chiffré de 90 jours. Secrets de dépôt `SUPABASE_DIRECT_URL` (port direct 5432) et `BACKUP_PASSPHRASE` posés le 2026-12-28 ; premier run manuel vert (52 s, dump chiffré de 353 063 octets).

### Corrigé
- **CI rouge depuis son ajout** : `.gitignore` excluait `package-lock.json`, donc `actions/setup-node` (cache npm) échouait sur `Some specified paths were not resolved` et `npm ci` n'avait aucun lock à lire — chaque push terminait en échec en 20 s. Lockfiles de `backend/` et `frontend/` désormais versionnés (vérifiés synchrones par `npm ci --dry-run`), `.gitignore` commenté pour éviter le retour du problème. CI verte sur `main` (run `52324584719`, 1 min 49).
- **Empreinte de sauvegarde non portable** : `sha256sum "$FINAL"` inscrivait le chemin absolu du runner (`/home/runner/work/_temp/backups/…`) dans le `.sha256`, rendant le contrôle impossible après téléchargement de l'artefact. Le fichier est écrit en chemin relatif et l'étape « Empreinte » valide désormais la somme en CI (`… .dump.gpg: OK`).
- **Adresses d'envoi sur un domaine sans DNS** : `backend/src/services/email.service.ts` retombait sur `noreply@solideat.fr`, domaine **sans aucune zone DNS** — tout e-mail transactionnel partait en échec silencieux. Défaut remplacé par `noreply@solid-eat.com`. Même correction de cohérence sur `push-notification.service.ts` (`contact@solid-eat.com`) et l'adresse de support de `frontend/src/pages/Help.tsx`.

### Vérifié
- Sauvegarde **prouvée par restauration réelle** : dump de 569 530 octets, 514 objets, restauration dans `postgres:17` → 24 `User`, 10 `Meal`, 6 `Reservation`, 13 `_prisma_migrations`, identiques à la production. Les seules erreurs (`vault.secrets`) sont des schémas internes à Supabase, sans impact applicatif.
- Suite complète avant commit : backend `tsc` 0 erreur + jest **222/222**, frontend `tsc` 0 erreur + vitest **15/15** + `vite build` OK.

### Connu (non corrigé)
- **Aucun endpoint de remboursement Stripe** : une réservation payée puis annulée n'est remboursable que manuellement depuis le dashboard Stripe. Les CGV orientent vers le support en attendant l'automatisation.
- **Aucune suppression de compte en libre-service** : la demande passe par e-mail (documenté dans les CGV) faute d'endpoint.
- **Sauvegarde non hors site** : l'artefact GitHub expire à 90 jours ; il manque un bucket objet de destination.
- Champs d'entité légale (raison sociale, SIRET, siège, directeur de publication, médiateur) à renseigner pour retirer le bandeau d'avertissement des pages légales.

## [2026-12-28] — Parcours KYC guidé : relances planifiées et compteur visible

Deux trous constatés dans le parcours vendeur : les relances KYC ne partaient **qu'après une vente** (un cuisinier qui crée son compte Connect puis abandonne l'onboarding avant sa première vente ne recevait jamais rien — cas majoritaire au lancement), et le compteur du garde-fou n'était **jamais exposé** à l'interface (`grep paidMeals frontend/src` → 0 résultat), donc le blocage à 3 repas surgissait sans préavis.

### Ajouté
- **Job de relances KYC** (`backend/src/jobs/kyc.jobs.ts`, cron `15 4 * * *`) adossé au service `backend/src/services/kyc-reminder.service.ts` : cible les comptes Connect créés mais non prêts, envoie une relance à **J+3** puis un dernier rappel à **J+7**, par e-mail (`emailService.sendCookKycNudgeEmail`, nouvelle méthode distincte de l'e-mail post-vente) **et** notification in-app (`SYSTEM_MESSAGE`, lien `/connect-vendeur`). Les comptes de plus de **30 jours** (`KYC_NUDGE_MAX_AGE_DAYS`) sont considérés comme abandonnés et ne sont plus relancés : au lancement, relancer des inscriptions mortes ne convertit rien et dégrade la réputation d'expéditeur (bounces).
- **Nouvelle sonde `stripeService.getConnectedAccountReadiness(accountId)`** qui renvoie `true | false | null` : `null` quand Stripe est injoignable, pour ne jamais relancer un cuisinier déjà vérifié sur une erreur réseau (`isConnectedAccountReady` convertit toute erreur en `false`).
- **Colonnes `User.stripeConnectAccountCreatedAt`** (ancre des relances) et **`User.kycReminderStage`** (0 = aucune relance, 1 = J+3 envoyée, 2 = J+7 envoyée), migration `20261228120000_kyc_reminders`. L'idempotence est portée par le palier : un e-mail déjà parti pour un palier n'est jamais réémis.
- **Compteur exposé** : `GET /api/users/me/connect-status` et `GET /api/users/me` renvoient `paidMealsSoldBeforePayoutReady`, `paidMealsPayoutBlocked`, `paidMealsBeforeBlock` et `paidMealsKycLimit`.
- `backend/src/services/__tests__/kyc-reminder.service.test.ts` : 11 cas (paliers J+3/J+7, aucune double relance, resynchronisation sur compte en fait prêt, Stripe injoignable → silence, échec SMTP → palier non marqué, compte trop récent → silence, compte abandonné > 30 j → silence). Suite backend **222/222**.

### Modifié
- **Déployé en production le 2026-12-28** : merge `1493e7c` de `dev/local-work` → `main` après vérification amont (tsc back/front 0, jest 222/222, build front OK, healthcheck prod 200 avant fusion). Backend Railway `ae871444` construit sur `1493e7c` ; front Vercel `index-CE_ySEFb.js` ; migration `20261228120000_kyc_reminders` appliquée en base (13/13 migrations à jour).
- **Seuil centralisé** : `PAID_MEALS_KYC_LIMIT = 3` et `getPaidMealsBeforeBlock()` dans `access.service.ts`. `stripe.controller.ts` (`limit = 3` codé en dur) et `meal.service.ts` (message « limite de 3 repas ») les utilisent désormais — une seule valeur à changer le jour où le seuil bouge. Le seuil reste **3**, décision produit inchangée.
- **Tableau de bord** (`Dashboard.tsx`) : la bannière d'onboarding affiche « Il vous reste N repas payants avant blocage automatique », et une bannière rouge distincte apparaît quand la publication est effectivement bloquée (`paidMealsPayoutBlocked`), avec l'explication que les gains restent chez Stripe jusqu'à validation.
- **Création de repas** (`CreateMeal.tsx`) : le type `connectStatus` couvre les nouveaux champs et l'encart KYC bascule en rouge avec le décompte restant quand le blocage est actif.
- `createConnectAccount` horodate désormais la création du compte Connect — la date d'inscription à la plateforme ne sert plus d'ancre approximative.

### Non fait / limites
- Le webhook `account.updated` reste la voie normale de mise à jour ; le job ne fait que du rattrapage quotidien.
- Aucune relance n'est envoyée avant J+3, volontairement : l'e-mail de bienvenue et l'écran d'onboarding couvrent les premières 72 heures.

## [2026-12-24] — Notifications push : chaîne testée pour de vrai, corps des messages réparé

Test de bout en bout monté en local (PostgreSQL jetable, backend + front réels, paire VAPID de test, Chromium) pour répondre à la question « as-tu déjà testé les notifications ? ». Un abonnement FCM réel a été créé dans le navigateur, enregistré par `POST /api/push/subscribe`, puis une notification déclenchée par `notificationService.sendNotification()` — le chemin de code utilisé par les réservations, les messages et les jobs.

### Corrigé
- **Toutes les notifications push partaient avec un corps vide.** `backend/src/services/push-notification.service.ts` envoie `{ title, body, … }` mais `frontend/public/sw.js` ne lisait que `message` : `body` valait `''` à l'affichage. Preuve avant/après sur la notification réellement reçue par le service worker : `body: ""` → `body: "Corps reçu : la correction du service worker est active."`. Le défaut touchait **toutes** les notifications (réservation, message, avis, sanction, abonnement) et n'émettait aucune erreur.
- **`sw.js` accepte les deux noms** (`body`, puis `message` pour les charges héritées) et le texte brut d'un push sans JSON alimente désormais `body` au lieu de `message`.
- **Les notifications ne s'écrasent plus entre elles** : `tag` était `link || 'solideat-notification'`, donc deux notifications visant la même page (ou sans lien) se remplaçaient. Le tag dérive maintenant de l'identifiant métier (`data.id | mealId | reservationId | messageId`) avant le lien.
- **« Notifications push activées ✅ » alors que le serveur n'avait aucune ligne `PushSubscription`.** L'écran d'état se fondait sur l'abonnement du navigateur seul : un `POST /api/push/subscribe` refusé (jeton expiré, abonnement créé sur un autre compte, base purgée) laissait l'utilisateur croire que tout était actif. `PushSettings.tsx` resynchronise désormais l'abonnement local auprès du serveur au chargement (`/push/subscribe` est idempotent) et retombe sur le bouton « Activer » si le serveur ne le reconnaît pas.

### Ajouté
- `frontend/src/__tests__/service-worker-push.test.ts` : charge le `sw.js` réel dans un `self` simulé et vérifie l'appel à `showNotification` (charge `body`, charge héritée `message`, push texte, tag distinct par réservation). Aucun test n'exerçait jusqu'ici le service worker.
- `tests/unit/PushSettings.test.tsx` : cas « abonnement local resynchronisé » et « serveur qui refuse → l'écran revient à Activer ».
- Suite frontend **15/15** (6 fichiers), `npm run build` OK (`assets/index-DB9VmOVx.js`).

### Vérifié en conditions réelles (harnais local, 2026-12-24)
- `POST /api/auth/login` → jeton ; `POST /api/push/subscribe` → **200** `Abonnement push enregistré avec succès`, ligne `PushSubscription` en base (endpoint `https://fcm.googleapis.com/preprod/…`).
- `notificationService.sendNotification()` → ligne `Notification` créée **et** notification affichée par le service worker (titre + corps + `data.link`).
- **Purge des abonnements morts observée** : après désinscription du service worker dans le navigateur, l'envoi suivant a renvoyé un 404 FCM et le backend a supprimé la ligne (`DELETE FROM "PushSubscription"`) — le nettoyage 404/410 fonctionne.
- **Limite assumée** : la paire VAPID de production n'est pas accessible hors du conteneur Railway, donc la réception sur `solid-eat.com` n'a pas pu être rejouée avec la clé de prod. Ce qui est prouvé : le code de bout en bout (VAPID → FCM → service worker → affichage) et le défaut de corps vide qui affectait la production.

### Déploiement
- Merge `dev/local-work` → `main` (`c61a0ea`) et déploiement Vercel le 2026-12-24 : `https://solid-eat.com/sw.js` sert la version corrigée (`payload.body || payload.message`, 50 lignes, `cache-control: must-revalidate`), nouveau bundle front `assets/index-BKM0yq22.js`. Site 200, `/health` 200 (database + redis connected), `/api/push/key` 200.
- Audit de lancement du 2026-12-24 : routes publiques `/`, `/login`, `/register`, `/meals`, `/premium`, `/push-settings`, `/legal`, `/cgu`, `/charte-sanitaire` → 200 ; `api.solid-eat.com` 200 ; certificats TLS valides jusqu'en février-mars 2027 ; `solid-eat.com` expire le **2027-01-23**, `solid-eat.fr` le 2028-01-23 ; `solid-eat.com` et `solid-eat.fr` servent tous deux l'application ; **0 repas publié** (`/api/meals` → `total: 0`).

### Documentation
- `README.md` : contrat de charge entre `push-notification.service.ts` et `sw.js` (le champ lu par le service worker doit correspondre à celui envoyé), et renvoi vers le test de régression.
- `docs/dev/ETAT_ACTUEL_PROJET.md` : maillon « réception réelle » requalifié — testé en local, non rejoué avec la paire de production.
- `docs/dev/HARNAIS_TEST_PUSH.md` : procédure complète du harnais (base jetable, paire VAPID de test, `.env` non chargé par `npm run dev`, piège `VITE_USE_MOCK_DATA`, origine `localhost` imposée par le CORS, preuve via `getNotifications()`).

## [2026-12-23] — Cache Redis sain et notifications push réellement actives

### Corrigé
- **`[Redis] connection error:` en boucle en production** — `REDIS_URL` n'était pas posée sur le service backend : `backend/src/config/redis.ts` retombait sur `redis://localhost:6379`, adresse inexistante dans le conteneur Railway, et `ioredis` réessayait indéfiniment. Conséquence réelle : le `CacheService` basculait sur une `Map` mémoire **par instance** — codes de vérification perdus au redéploiement, compteur anti-brute-force de connexion (5 essais / 30 min) remis à zéro à chaque redéploiement et non partagé entre instances. Un service **Redis (Key Value)** a été déployé dans le projet railway `robust-integrity` et le backend référence désormais `REDIS_URL=${{Redis.REDIS_URL}}` (URL interne, aucun secret recopié à la main).
- **Notifications push silencieusement mortes** — aucune clé VAPID n'était configurée en production, donc `backend/src/index.ts` générait une paire **au démarrage de chaque conteneur**. Un abonnement push étant lié à la clé publique, chaque redéploiement rendait muets tous les abonnements déjà enregistrés, sans aucune erreur visible pour l'utilisateur. Une paire fixe est désormais posée sur Railway (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT=https://solid-eat.com`).
- **La génération automatique de clés VAPID est désactivée en production** (`src/index.ts`) : hors développement elle logue une erreur explicite au lieu de fabriquer une paire éphémère qui casse les abonnements. La génération dans `.env` reste réservée au développement.
- **Les clés VAPID étaient figées à l'import du module** (`push-notification.service.ts`) : une paire injectée après le chargement n'était jamais utilisée, et `getPublicKey()` renvoyait une valeur obsolète. Elles sont maintenant lues à chaque appel, et `setVapidDetails` est tenté paresseusement — une paire invalide dégrade le push (log) au lieu de faire planter le démarrage de l'API.

### Ajouté
- **`GET /health` expose l'état du cache** : `redis: connected | unavailable | timeout` (ping borné à 400 ms, sans effet sur le code HTTP — le cache reste optionnel par conception).
- Tests : `services/__tests__/push-notification.vapid.test.ts` (clé publique relue dynamiquement, clés absentes ou invalides → aucun envoi, aucune exception). Suite backend **211/211**, `tsc --noEmit` sans erreur.
- `README.md` : section « Cache Redis et notifications push (VAPID) » (variables, conséquence d'une `REDIS_URL` absente, règle « ne jamais régénérer la paire VAPID »), et correction de la ligne « Cache » (Railway Redis, plus Upstash).

### Documentation
Relue contre la production et corrigée (elle affirmait le contraire de la réalité sur deux points) :
- `docs/dev/VARIABLES_RAILWAY.md` : `REDIS_URL` y était marquée « ✅ Upstash » alors qu'elle n'existait pas — cause directe du diagnostic raté. Section remplacée par le service Railway et sa référence `${{Redis.REDIS_URL}}`, lignes `UPSTASH_*` marquées comme non utilisées, nouvelle section VAPID (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, règle de non-régénération).
- `docs/dev/ETAT_ACTUEL_PROJET.md` : date, commit prod (`1abcd60`), tests (33 suites / 211), état Redis/push, section « Notifications push » passée de « à valider en prod » à corrigé, prochaines actions réordonnées sur le seul maillon non testé (réception réelle d'une notification).
- `docs/dev/STATUT_DEPLOIEMENT.md` : déploiement de référence et ligne `REDIS_URL` mises à jour.
- `docs/archi/ARCHITECTURE_TECHNIQUE.md` : mentions « Upstash » remplacées par le service Redis Railway dans les sections d'hébergement et de coûts.
- Entrée plus ancienne du présent journal : le diagnostic « cache Upstash injoignable » y est conservé tel qu'il avait été écrit, avec renvoi vers la cause réelle.

## [2026-12-23] — solid-eat.fr : connexion réparée (liste blanche CORS)

### Corrigé
- **« Erreur lors de la connexion » sur `solid-eat.fr`** : le `.fr` sert exactement le même bundle que le `.com` (même `assets/index-D5qFwFmJ.js`) et appelle la même API, mais son origine n'était pas dans la liste blanche CORS. Le navigateur bloquait la réponse (préflight `200` **sans** `access-control-allow-origin`), axios remontait une erreur réseau et le front affichait « Erreur de la connexion » au lieu du message de l'API. Ce n'était donc **pas** un problème de compte : les comptes sont communs aux deux domaines (une seule base, une seule API).
- **Correction immédiate (sans déploiement)** : `CORS_EXTRA_ORIGINS=https://solid-eat.fr,https://www.solid-eat.fr` posée sur le service Railway `solideat` (redéploiement `347b8c97` SUCCESS). Vérifié en direct : préflight `.fr` **204** avec `ACAO=https://solid-eat.fr`, `.fr` `www` idem, `evil.com` **200 sans ACAO**, et dans un vrai navigateur le formulaire `.fr` affiche désormais « Email ou mot de passe incorrect » (vraie réponse de l'API) au lieu de l'erreur réseau.
- **Correction durable (code)** : `backend/src/config/cors.ts` autorise **toujours** les quatre origines du projet (`solid-eat.com`, `www.solid-eat.com`, `solid-eat.fr`, `www.solid-eat.fr`) via `PUBLIC_ORIGINS`, indépendamment de `FRONTEND_URL`. Une variable d'environnement incomplète ne peut plus rendre un domaine du projet inutilisable. Test de régression ajouté (`FRONTEND_URL` limité au `.com` → le `.fr` reste accepté).

### Ajouté
- Tests : `config/__tests__/cors.test.ts` (cas « FRONTEND_URL ne déclare que le .com »). Suite backend **207/207**, `tsc --noEmit` sans erreur.

### Déploiement
- Merge `--no-ff` `dev/local-work` → `main` = **`3804b5f`**, poussé sur `origin/main`. Railway : services `57da90ea…` et `bcf202f3…` en **SUCCESS** sur `3804b5f` (21:55 UTC). Front Vercel inchangé (`assets/index-D5qFwFmJ.js`).
- Vérifications post-déploiement : `/health` **200** `database: connected` ; `POST /api/auth/login` avec `"  SamDokpo@Gmail.com  "` → **401** « Email ou mot de passe incorrect » (l'ancien code renvoyait **400** sur cet email : preuve que la normalisation est active en ligne) ; `forgot-password` email mixte → **200** ; préflight `.fr` → **204** + `ACAO=https://solid-eat.fr` ; navigateur sur `solid-eat.fr/login` → le message de l'API s'affiche.

## [2026-12-23] — Connexion fiabilisée (email) et liens d'emails réparés

### Corrigé
- **« Email ou mot de passe incorrect » sur un compte valide** — la recherche du compte est un `=` exact en base et aucune couche ne normalisait la saisie : une majuscule (`Sam@Gmail.com`) ou un espace de copier-coller suffisait à ne trouver aucun compte, avec le même message qu'un vrai mauvais mot de passe. `normalizeEmail()` (`backend/src/utils/email.ts`) applique `trim` + minuscules au **login**, à l'**inscription** (stockage normalisé, plus de doublon apparent `Sam@` / `sam@`), au **mot de passe oublié** et au **renvoi de vérification** ; les schémas Zod de `auth.validator.ts` normalisent aussi la valeur reçue. Aucun compte existant à reprendre : toutes les adresses en base sont déjà en minuscules.
- **Liens des emails cassés quand `FRONTEND_URL` liste plusieurs origines** — la variable sert au CORS (liste séparée par des virgules) mais était interpolée brute dans les liens : avec `https://solid-eat.com,https://solid-eat.fr`, le lien de réinitialisation devenait `https://solid-eat.com,https://solid-eat.fr/auth/reset-password?token=…`. `frontendBaseUrl()` retient la première origine non vide et retire le slash final, appliqué aux **18 liens d'emails** et aux URLs de retour Stripe (`/connect-vendeur?status=…`).

### Ajouté
- Tests de régression : `utils/__tests__/email.test.ts`, `validators/__tests__/auth.validator.test.ts`, `services/__tests__/auth.service.email-normalization.test.ts`. Suite backend **206/206**, `tsc --noEmit` sans erreur.
- README : section « Comptes, connexion et liens envoyés par email » (normalisation, `frontendBaseUrl`, validité 1 h du lien de réinitialisation, indépendance vis-à-vis de Redis).

## [2026-12-23] — Mise en production de l'offre de lancement

### Déployé
- Fusion de `dev/local-work` dans `main` (`--no-ff`), déploiement Railway `c26e9d28` **SUCCESS** et reconstruction Vercel du frontend.
- Migration `20261223120000_launch_grant_founder_tip` **appliquée en production** — journal de démarrage : `Applying migration 20261223120000_launch_grant_founder_tip` puis `All migrations have been successfully applied.` (backfill des comptes existants compris).
- Vérifications post-déploiement : `https://solid-eat.com` **200**, bundle `index-D5qFwFmJ.js` contenant « Inclus pendant le lancement », « Sans pourboire », « Membre Fondateur » ; `https://api.solid-eat.com/health` **200** `database: connected` ; `GET /api/meals` **200** `total: 0` ; `POST /api/auth/login` (compte inexistant) **401** et non 500 → colonnes présentes.

### Constaté (préexistant, non bloquant)
- Le journal Railway répète `[Redis] connection error:` — le cache Upstash est injoignable depuis le conteneur ; l'application fonctionne sans (cache dégradé). À traiter séparément. *(Diagnostic corrigé le 2026-12-23 : il n'y avait aucun Upstash en jeu — `REDIS_URL` n'était simplement pas configurée. Voir l'entrée « Cache Redis sain et notifications push réellement actives ».)*
- `⚠️ Clés VAPID non configurées` — notifications push réelles inactives en production.
- Origine de préversion Vercel refusée par CORS sur `/api` : les URL `*.vercel.app` de préversion ne sont pas dans la liste blanche (attendu, ne concerne pas le domaine public).

## [2026-12-23] — Reversements Stripe fiables (KYC par cuisinier)

### Déployé
- Fusion de `dev/local-work` dans `main` (`--no-ff`), déploiement Railway `d58d9386` **SUCCESS** sur le commit `8b14bbc`. Journal de démarrage : `12 migrations found`, `No pending migrations to apply.` (ce lot ne contient aucune migration).
- Vérifications post-déploiement : `https://api.solid-eat.com/health` **200** `database: connected` ; `GET /api/meals?limit=1` **200** ; préflight CORS depuis `https://solid-eat.com` **204** ; bundle frontend inchangé (`index-D5qFwFmJ.js`, aucun changement d'interface dans ce lot).

### Corrigé
- **Double paiement du cuisinier** : au ramassage, `payoutAfterPickup` déclenchait un transfert manuel même lorsque le paiement avait été réglé par destination charge — le cuisinier aurait reçu sa part **deux fois** (−5 € par repas pour la plateforme). Le reversement vit désormais dans `payout.service.ts` et ne transfère jamais un paiement `payoutReady`.
- **Montant codé en dur** : le transfert versait 4,00 € quel que soit le repas, en ignorant le pourboire et la franchise (`transferNetAmountToCook`, supprimé). Le montant versé est le net exact enregistré au paiement (`payoutAmount`).
- **Fonds bloqués** : un paiement encaissé sur la plateforme pendant un KYC incomplet marquait la réservation `PAYOUT_DONE` sans qu'aucun transfert n'ait lieu — l'argent devenait invisible et non récupérable. La réservation reste `PAID` tant que le transfert n'a pas réussi.
- **Rattrapage automatique** : les nets en attente sont versés dès que le compte Connect devient capable de recevoir (webhook `account.updated`) et par un job quotidien à 03:30 (`jobs/payout.jobs.ts`).

### Ajouté
- `backend/src/services/payout.service.ts` — reversements idempotents (`payoutTransferId`), rattrapage par compte et par lot ; 6 tests dédiés (suite backend **184/184**).

## [2026-12-23] — CORS : préversions Vercel utilisables

### Déployé
- Fusion dans `main` (`6c52b62`), déploiement Railway `6d79c339` **SUCCESS**. Journal : `12 migrations found`, `No pending migrations to apply.`, puis `[CORS] Préversion autorisée: https://solideat-8n6su34bw-sam-takas-projects.vercel.app` — une vraie préversion appelle désormais l'API.
- Vérifications en direct : préflight `OPTIONS /api/meals` depuis `https://solideat-ebi91yf79-sam-takas-projects.vercel.app` → **204** avec `access-control-allow-origin` et `access-control-allow-credentials: true` ; préflight depuis `https://evil.com` → **200 sans** en-tête CORS et **sans 500** ; `GET /api/meals` depuis `https://solid-eat.com` → **200** avec en-tête CORS ; `/health` → **200** `database: connected`.

### Corrigé
- **Préversions Vercel inutilisables (CORS)** : toute URL `*.vercel.app` de préversion était refusée et le refus levait une erreur Express transformée en **500** (`Unhandled error in Express handler: Non autorisé par CORS`). La liste blanche vit dans `backend/src/config/cors.ts` : origines déclarées (`FRONTEND_URL`, variantes `www`), nouvelle variable `CORS_EXTRA_ORIGINS`, et préversions du projet (`solideat-<hash>-<équipe>.vercel.app`, `solideat-git-<branche>-…`) acceptées automatiquement. Un refus renvoie désormais l'absence d'en-tête CORS (blocage navigateur) et une ligne `[CORS] Origine refusée: …`, sans 500. Motif ancré sur `solideat` : `solideat.evil.vercel.app` et `solid-eat.com.evil.com` restent refusés. Tests : 6 unitaires + 5 HTTP (supertest), suite backend **195/195**.

## [Unreleased]
- **Offre de lancement 2027 — implémentation (variante C)** : la vente de repas n'est plus conditionnée à un abonnement. `backend/src/services/access.service.ts` centralise les droits (`COMMISSION_CENTS=100`, `FRANCHISE_MEALS=10`, `MAX_TIP_CENTS=300`, `LAUNCH_GRANT_MONTHS=6`, `LAUNCH_GRANT_EXTENSION_MONTHS=6`, `getEntitlements`, `isPremiumUser`, `computeCommissionCents`).
- `backend/src/services/launch.service.ts` : dotation de lancement à l'inscription (`initialLaunchGrantUntil`), attribution du badge **Membre Fondateur** avec rang (`tryAssignFounder`, cohorte plafonnée par `FOUNDER_COHORT_SIZE`, défaut 100), prolongation de 6 mois (`extendEligibleLaunchGrants`).
- `backend/src/jobs/launch.jobs.ts` : job quotidien (04:00) de prolongation des dotations, enregistré dans `index.ts`.
- `backend/prisma/migrations/20261223120000_launch_grant_founder_tip` : migration **strictement additive** — `User.launchGrantUntil`, `User.launchGrantExtended`, `User.isFounder`, `User.founderNumber` (unique), `Reservation.tipAmount`, `Transaction.tipAmount`, `Transaction.franchiseApplied` — avec **backfill idempotent** de `launchGrantUntil` pour les comptes antérieurs à l'offre.
- `GET /api/users/me` renvoie un objet **`entitlements`** ; `GET /api/subscriptions/current` renvoie `isPremium`, `hasLaunchGrant`, `source`, `launchGrantUntil`, `isFounder`, `founderNumber`, `commissionCents`, `franchiseMealsRemaining` — les abonnés payants conservent leurs droits.
- **Pourboire facultatif** : `POST /api/reservations/:id/pay` accepte `{ tipCents }` (0 à 300, borné côté serveur) ; `createMealPaymentIntent` reçoit `tipCents` et `commissionCents` ; le pourboire n'est **jamais commissionné** et `application_fee_amount` est calculé sur le total pour ne pas absorber les frais Stripe.
- `Transaction` enregistre les montants **lus dans les métadonnées du PaymentIntent** (brut, pourboire, commission, net, `franchiseApplied`), avec repli sur les valeurs historiques 5,00 / 1,00 / 4,00 pour les paiements antérieurs.
- Interface : sélecteur de pourboire (0 / 1 / 2 / 3 €) sur la page de paiement, bandeau « tout est inclus pendant le lancement » et affichage du badge Fondateur sur la page d'accès ; mention « Inclus pendant le lancement » à la place du bouton d'abonnement.
- `backend/src/services/__tests__/access.service.test.ts` : tests des droits, de la franchise, de la commission et des constantes.

### Modifié
- `backend/src/services/meal.service.ts` : suppression du verrou de vente `subscriptionType !== 'FREE'` ; prix verrouillé à 5 € avec message sur le net perçu ; `checkWeeklyQuota` renvoie `limit` et `remaining`.
- `backend/src/services/subscription.service.ts` : `getCurrentSubscription` ne déduit plus l'accès de `subscriptionType` seul.
- Frontend : `CreateMeal`, `EditMeal`, `Dashboard`, `EditProfile`, `SubscriptionPlans`, `MealFilters`, `BonusDonorList` lisent `entitlements.isPremium` (repli sur `subscriptionType` pour les sessions anciennes) ; `Help.tsx` mis à jour (plus d'abonnement à vendre).
- Tests adaptés au nouveau calcul des droits (mocks « membre gratuit hors offre de lancement ») et **178/178 verts** côté backend, **11/11** côté frontend.
- `README.md` : nouvelle section « Modèle économique et accès (offre de lancement 2027) ».
- **Décision produit** : l'abonnement premium cesse d'être vendu ; la plateforme se rémunère par la commission de 1 €/repas. Prix figé à 5 €, pourboire et franchise ajoutés en compensation.

### Ajouté
- `docs/pm/MODELE_ECONOMIQUE_2027.md` : diagnostic des trois défauts du modèle, point d'équilibre (7 repas/mois), modèle en trois couches (C2C / Pro / Collectivités), abandon de l'abonnement premium comme produit, véhicule juridique (SAS + ESUS), scénarios et seuils de décision.
- `docs/pm/OFFRE_LANCEMENT_2027.md` : offre de lancement « Membre Fondateur » (droits, règles, économie, 3 variantes, campagne, implémentation technique, découpage en US, risques).
- `docs/scrum/POINT_PROJET_2026-12-23.md` : point projet complet avec vérifications de production, échéances domaines/certificats, état du dépôt et plan de relance.
- `CHANGELOG.md` à la racine du dépôt.

### Modifié
- `docs/pm/OFFRE_LANCEMENT_2027.md` : **variante C retenue** (premium 6 + 6 mois conditionnels, vente offerte aux 100 premiers cuisiniers, badge Fondateur) ; **prix maintenu à 5 €** (proposition 3–15 € retirée, §5 bis) ; ajout du pourboire optionnel et de la franchise de commission sur les 10 premiers repas ; US-079 et US-080 ajoutées (34 pts).
- `docs/dev/AVANCEMENT_GLOBAL.md` : en-tête réaligné sur l'état vérifié du 2026-12-23 et renvoi vers le point projet.
- `references/build-notes.md` : audit d'état de production et limites d'accès relevées le 2026-12-23.

### Constats à corriger (relevés le 2026-12-23)
- `backend/src/services/email.service.ts:9` : expéditeur par défaut `noreply@solideat.fr`, domaine inexistant (aucun enregistrement DNS, RDAP 404) — risque d'absence totale d'envoi d'e-mails si `EMAIL_FROM` n'est pas défini en production.
- DNS : SPF de `solid-eat.com` limité à Hostinger (Resend couvert par DKIM seulement), `solid-eat.fr` sans SPF/MX/DMARC, DMARC de `solid-eat.com` en `p=none`.
- Vente de repas verrouillée derrière `subscriptionType !== 'FREE'` en 22 emplacements, sans distinction droit offert / abonnement payant.

### À traiter (non planifié)
- Renouvellement du domaine `solid-eat.com` avant le 2027-01-23.
- Commit des `package-lock.json` (actuellement ignorés, ce qui rend `npm ci` impossible et les déploiements non reproductibles).
- Vérification en production du statut Stripe Connect (`transfers` actif) et du versement cuisinier.

## [2026-12-23]

### Vérifié
- Production : `solid-eat.com` 200, `api.solid-eat.com/health` 200 avec base connectée.
- Dépôt : aucune modification fonctionnelle depuis le commit `b8c4509` du 2026-09-19 (merge `3c300df` du 2026-11-09 sans contenu nouveau).
- Qualité : build frontend et backend OK, 166/166 tests backend.
- Activité : 0 repas publié en production.
