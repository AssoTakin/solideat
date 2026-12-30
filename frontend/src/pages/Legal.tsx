import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { colors } from '../utils/theme';
import { getMainContentStyle, getPagePaddingBottom } from '../utils/layout';
import { LEGAL_ENTITY, LEGAL_BRAND_NOTE, LEGAL_UPDATED_AT, missingLegalFields } from '../config/legal';

type Section = { title: string; body: React.ReactNode };

const h3: React.CSSProperties = {
  fontSize: '16px',
  fontWeight: 'bold' as const,
  color: colors.textPrimary,
  marginBottom: '8px',
};

const p: React.CSSProperties = {
  fontSize: '14px',
  color: colors.textSecondary,
  lineHeight: '1.7',
  marginBottom: '16px',
};

function LegalLayout({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  const missing = missingLegalFields();
  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.backgroundLight }}>
      <Navigation />
      <main style={{ ...getMainContentStyle(), paddingBottom: getPagePaddingBottom() }}>
        <div style={{ maxWidth: '820px', margin: '0 auto 12px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Link to="/" style={{ color: colors.primary, fontWeight: 'bold', fontSize: '14px', textDecoration: 'none' }}>
            ← Accueil
          </Link>
          <Link to="/help" style={{ color: colors.textSecondary, fontSize: '14px', textDecoration: 'none' }}>
            Aide
          </Link>
        </div>
        <div
          style={{
            maxWidth: '820px',
            margin: '0 auto',
            backgroundColor: colors.backgroundWhite,
            borderRadius: '12px',
            padding: '32px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          }}
        >
          <h1 style={{ fontSize: '26px', fontWeight: 'bold', color: colors.textPrimary, marginBottom: '8px' }}>
            {title}
          </h1>
          <p style={{ fontSize: '13px', color: colors.textSecondary, marginBottom: '24px' }}>
            Dernière mise à jour : {LEGAL_UPDATED_AT}
          </p>

          {missing.length > 0 && (
            <div
              style={{
                border: `1px solid ${colors.error}`,
                backgroundColor: '#FDECEA',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '24px',
              }}
            >
              <p style={{ ...p, marginBottom: '4px', color: colors.error, fontWeight: 'bold' }}>
                Document en cours de finalisation
              </p>
              <p style={{ ...p, marginBottom: 0 }}>
                Informations manquantes : {missing.join(', ')}. Ce texte ne doit pas être considéré comme
                conforme avant leur publication.
              </p>
            </div>
          )}

          <p style={p}>{intro}</p>

          {sections.map((s, i) => (
            <section key={s.title} style={{ marginTop: '24px' }}>
              <h2 style={{ ...h3, fontSize: '17px' }}>
                {i + 1}. {s.title}
              </h2>
              {s.body}
            </section>
          ))}

          <div style={{ marginTop: '32px', paddingTop: '16px', borderTop: '1px solid #EEE' }}>
            <Link to="/help" style={{ color: colors.primary, fontWeight: 'bold', fontSize: '14px' }}>
              ← Centre d'aide
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <p style={p}>
      <strong style={{ color: colors.textPrimary }}>{label} : </strong>
      {value || '— non renseigné —'}
    </p>
  );
}

export function MentionsLegales() {
  return (
    <LegalLayout
      title="Mentions légales"
      intro="Conformément à l'article 6-III de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN), les informations suivantes sont portées à la connaissance des utilisateurs du site solid-eat.com."
      sections={[
        {
          title: 'Éditeur du site',
          body: (
            <div>
              <Info label="Dénomination" value={LEGAL_ENTITY.name} />
              <Info label="Forme juridique" value={LEGAL_ENTITY.legalForm} />
              <Info label="Immatriculation" value={LEGAL_ENTITY.registration} />
              <Info label="Siège social" value={LEGAL_ENTITY.address} />
              <Info label="Contact" value={LEGAL_ENTITY.contactEmail} />
              <Info label="Directeur de la publication" value={LEGAL_ENTITY.publicationDirector} />
              <p style={{ ...p, marginTop: '12px', fontStyle: 'italic' }}>{LEGAL_BRAND_NOTE}</p>
            </div>
          ),
        },
        {
          title: 'Hébergement',
          body: (
            <div>
              <p style={p}>
                <strong style={{ color: colors.textPrimary }}>Site web : </strong>
                Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com
              </p>
              <p style={p}>
                <strong style={{ color: colors.textPrimary }}>API et traitements applicatifs : </strong>
                Railway Corporation, 548 Market St PMB 68956, San Francisco, CA 94104, États-Unis — railway.com
              </p>
              <p style={p}>
                <strong style={{ color: colors.textPrimary }}>Base de données : </strong>
                Supabase Inc., États-Unis — supabase.com
              </p>
            </div>
          ),
        },
        {
          title: 'Paiements',
          body: (
            <p style={p}>
              Les paiements par carte bancaire sont traités par Stripe Payments Europe, Ltd. (1 Grand Canal Street
              Lower, Dublin 2, Irlande). SOLID'EAT ne stocke jamais les numéros de carte : ils sont saisis
              directement dans l'interface sécurisée de Stripe. Les reversements aux cuisiniers sont effectués via
              Stripe Connect.
            </p>
          ),
        },
        {
          title: 'Propriété intellectuelle',
          body: (
            <p style={p}>
              La structure du site, les textes, les visuels et les éléments graphiques produits par l'éditeur sont
              protégés par le droit d'auteur. Toute reproduction non autorisée est interdite. Les contenus publiés
              par les utilisateurs (photos de plats, descriptions, avis) restent leur propriété ; ils accordent à
              SOLID'EAT une licence non exclusive d'affichage sur la plateforme, pour la durée de leur publication.
            </p>
          ),
        },
        {
          title: 'Médiation de la consommation',
          body: (
            <p style={p}>
              {LEGAL_ENTITY.mediator
                ? `Conformément aux articles L612-1 et suivants du Code de la consommation, le consommateur peut recourir gratuitement au médiateur suivant : ${LEGAL_ENTITY.mediator}.`
                : "Le médiateur de la consommation compétent n'est pas encore renseigné. En application des articles L612-1 et suivants du Code de la consommation, cette information sera publiée avant toute mise en relation rémunérée entre utilisateurs."}
            </p>
          ),
        },
        {
          title: 'Signalement de contenu illicite',
          body: (
            <p style={p}>
              Tout contenu manifestement illicite peut être signalé à {LEGAL_ENTITY.contactEmail}. Le signalement
              doit comporter les éléments prévus par l'article 6-I-5 de la LCEN (date, identité du notifiant,
              description des faits, localisation du contenu).
            </p>
          ),
        },
      ]}
    />
  );
}

export function CGU() {
  return (
    <LegalLayout
      title="Conditions générales d'utilisation et de vente"
      intro="Les présentes conditions régissent l'utilisation de la plateforme SOLID'EAT, service de mise en relation entre particuliers souhaitant partager ou retirer des repas faits maison, dans une démarche de lutte contre le gaspillage alimentaire. En cochant la case prévue à l'inscription, l'utilisateur accepte sans réserve l'intégralité de ces conditions."
      sections={[
        {
          title: 'Objet et définitions',
          body: (
            <div>
              <p style={p}>
                « Plateforme » : le site solid-eat.com et son API. « Cuisinier » : utilisateur qui propose un repas.
                « Convive » : utilisateur qui réserve et retire un repas. « Repas » : prestation de restauration
                proposée par un Cuisinier à un horaire et un lieu de retrait déterminés.
              </p>
              <p style={p}>
                SOLID'EAT fournit un service d'intermédiaire technique de mise en relation. Ce service est édité et
                exploité par l'association TAKA INSIDE, qui perçoit à ce titre les frais de service définis à
                l'article « Prix, frais et paiement ». L'éditeur n'est ni restaurateur, ni préparateur, ni
                transporteur de denrées alimentaires : le repas est préparé et cédé par le Cuisinier au Convive, le
                contrat de vente du repas étant conclu directement entre eux.
              </p>
            </div>
          ),
        },
        {
          title: 'Inscription et compte',
          body: (
            <p style={p}>
              L'inscription est réservée aux personnes physiques majeures (18 ans révolus) et capables. Les
              informations fournies doivent être exactes et tenues à jour. Un seul compte par personne. Le compte
              est personnel : le partage d'identifiants est interdit. L'utilisateur est responsable de la
              confidentialité de son mot de passe et des actions effectuées depuis son compte. La vérification de
              l'adresse e-mail est requise pour accéder aux fonctionnalités de réservation et de publication.
            </p>
          ),
        },
        {
          title: 'Obligations du Cuisinier',
          body: (
            <div>
              <p style={p}>
                Le Cuisinier s'engage à préparer les repas dans un environnement domestique propre, à respecter la
                chaîne du froid, à cuire les denrées à cœur, à ne pas réutiliser de restes d'assiette, et à
                conserver les repas dans des conditions conformes jusqu'au retrait.
              </p>
              <p style={p}>
                Il déclare, pour chaque repas, la liste complète des allergènes majeurs au sens du règlement (UE)
                n° 1169/2011 (gluten, crustacés, œufs, poissons, arachides, soja, lait, fruits à coque, céleri,
                moutarde, sésame, sulfites, lupin, mollusques). Il décrit fidèlement la composition, les portions et
                les conditions de conservation.
              </p>
              <p style={p}>
                Il s'engage à honorer les réservations confirmées, à être présent au créneau de retrait annoncé, et
                à disposer des assurances nécessaires (responsabilité civile du foyer). La vente de denrées
                animales crues destinées à la consommation hors du domicile peut relever d'obligations
                réglementaires spécifiques que le Cuisinier s'engage à vérifier.
              </p>
            </div>
          ),
        },
        {
          title: 'Obligations du Convive',
          body: (
            <p style={p}>
              Le Convive s'engage à retirer le repas au créneau convenu, à se présenter avec les contenants requis
              le cas échéant, à signaler à l'avance toute allergie, à respecter le domicile du Cuisinier, et à
              consommer le repas dans un délai compatible avec sa conservation. Le défaut de retrait au créneau
              convenu ne donne pas droit à remboursement.
            </p>
          ),
        },
        {
          title: 'Prix, frais et paiement',
          body: (
            <div>
              <p style={p}>
                Le prix du repas est fixé par le Cuisinier et affiché en euros, toutes taxes comprises. SOLID'EAT
                perçoit des frais de service de 1 € par repas réservé, inclus dans le montant réglé par le Convive et
                détaillés avant validation du paiement. Dans le cadre de l'offre de lancement, ces frais sont offerts
                sur les dix premiers repas servis par chaque Cuisinier.
              </p>
              <p style={p}>
                Le Convive peut ajouter un pourboire facultatif, d'un montant compris entre 0 et 3 €, intégralement
                reversé au Cuisinier. Aucun pourboire n'est pré-coché ni présélectionné.
              </p>
              <p style={p}>
                Le paiement est exigible à la réservation, par carte bancaire, via Stripe. La réservation n'est
                confirmée qu'après encaissement effectif. Les abonnements éventuels sont souscrits pour la durée
                indiquée lors de la souscription et renouvelables ; ils peuvent être résiliés à tout moment depuis
                l'espace personnel, la résiliation prenant effet à la fin de la période en cours.
              </p>
              <p style={p}>
                Dans le cadre de l'offre de lancement, une dotation de repas peut être accordée aux nouveaux
                utilisateurs ; elle est gratuite, non monnayable et non remboursable.
              </p>
            </div>
          ),
        },
        {
          title: 'Reversement au Cuisinier',
          body: (
            <p style={p}>
              Le montant du repas et le pourboire sont reversés au Cuisinier par virement Stripe, sous réserve que
              son compte Stripe Connect soit activé et que les vérifications d'identité réglementaires (KYC) soient
              complétées. À défaut, les sommes dues sont conservées par la plateforme et reversées dès validation
              du compte. Le Cuisinier est informé du nombre de repas payants qu'il peut vendre avant que cette
              vérification ne soit terminée ; au-delà de ce seuil, la publication de nouveaux repas payants est
              suspendue jusqu'à régularisation. Le Cuisinier demeure seul responsable de la déclaration fiscale des
              revenus ainsi perçus.
            </p>
          ),
        },
        {
          title: 'Annulation et remboursement',
          body: (
            <p style={p}>
              Le Convive peut annuler depuis son espace personnel jusqu'à 7 heures avant le début du créneau de
              retrait, dans la limite des quotas d'annulation hebdomadaires et mensuels affichés sur son compte. Une
              réservation annulée dans ce délai ne donne pas lieu à prélèvement si le paiement n'a pas encore été
              effectué. Si le paiement a été encaissé, le remboursement intégral est assuré par la plateforme sur
              demande adressée à {LEGAL_ENTITY.contactEmail}, sur le moyen de paiement d'origine, dans un délai de
              14 jours. Passé le délai de 7 heures, l'annulation n'est plus possible depuis l'application et le repas
              est dû, sauf accord du Cuisinier. Si le Cuisinier annule ou ne peut honorer la réservation, le Convive
              est remboursé intégralement. Si le repas s'avère non conforme à sa description, le Convive peut
              contacter le support dans un délai de 48 heures après le retrait ; après instruction, un remboursement
              total ou partiel peut être accordé.
            </p>
          ),
        },
        {
          title: 'Avis et modération',
          body: (
            <p style={p}>
              Seul un Convive ayant effectivement retiré un repas peut déposer un avis sur ce repas. Les avis
              doivent être sincères et dépourvus de propos injurieux, discriminatoires ou étrangers à la prestation.
              La plateforme peut masquer un avis non conforme après en avoir informé son auteur. Aucune
              contrepartie n'est offerte en échange d'un avis.
            </p>
          ),
        },
        {
          title: 'Sanctions et suspension',
          body: (
            <p style={p}>
              En cas de manquement aux présentes conditions, de comportement frauduleux, de danger sanitaire
              signalé ou d'accumulation d'annulations, la plateforme peut prononcer, de façon proportionnée et
              après information de l'utilisateur : un avertissement, une restriction temporaire des quotas de
              réservation ou de publication, une suspension du compte, ou sa fermeture définitive en cas de
              manquement grave ou répété. L'utilisateur peut contester la mesure depuis son espace personnel.
            </p>
          ),
        },
        {
          title: 'Responsabilité',
          body: (
            <p style={p}>
              La plateforme met en œuvre les moyens raisonnables pour assurer la disponibilité du service et la
              véracité des informations diffusées, sans garantie de résultat. Elle ne peut être tenue responsable de
              la qualité sanitaire des repas, dont le Cuisinier répond, ni des dommages résultant d'une
              indisponibilité technique, d'une coupure réseau ou d'un usage non conforme. En tout état de cause, sa
              responsabilité est limitée, pour les utilisateurs professionnels, au montant des sommes versées sur les
              douze derniers mois.
            </p>
          ),
        },
        {
          title: 'Données personnelles',
          body: (
            <p style={p}>
              Le traitement des données personnelles est décrit dans la{' '}
              <Link to="/confidentialite" style={{ color: colors.primary, fontWeight: 'bold' }}>
                politique de confidentialité
              </Link>
              , qui fait partie intégrante des présentes conditions.
            </p>
          ),
        },
        {
          title: 'Résiliation',
          body: (
            <p style={p}>
              L'utilisateur peut demander la suppression de son compte à tout moment par e-mail à{' '}
              {LEGAL_ENTITY.contactEmail} ; la suppression est effective dans un délai de 30 jours. Elle entraîne
              l'anonymisation des données qui ne doivent pas être conservées au titre d'une obligation légale
              (comptabilité, lutte contre la fraude) et la perte des dotations et avantages en cours. Les
              réservations en cours demeurent soumises aux présentes conditions jusqu'à leur exécution.
            </p>
          ),
        },
        {
          title: 'Droit applicable et litiges',
          body: (
            <p style={p}>
              Les présentes conditions sont soumises au droit français. En cas de litige, l'utilisateur est invité à
              contacter {LEGAL_ENTITY.contactEmail} pour rechercher une solution amiable. À défaut d'accord, le
              consommateur peut recourir gratuitement au médiateur de la consommation mentionné dans les{' '}
              <Link to="/mentions-legales" style={{ color: colors.primary, fontWeight: 'bold' }}>
                mentions légales
              </Link>
              , ou saisir la juridiction compétente. Le consommateur peut également utiliser la plateforme
              européenne de règlement en ligne des litiges.
            </p>
          ),
        },
        {
          title: 'Évolution des conditions',
          body: (
            <p style={p}>
              La plateforme peut modifier les présentes conditions pour tenir compte d'une évolution du service ou
              de la réglementation. La version applicable est celle en vigueur au moment de la réservation. Toute
              modification substantielle est notifiée aux utilisateurs au moins 30 jours avant son entrée en
              vigueur ; à défaut d'acceptation, l'utilisateur peut supprimer son compte sans frais.
            </p>
          ),
        },
      ]}
    />
  );
}

export function Confidentialite() {
  return (
    <LegalLayout
      title="Politique de confidentialité"
      intro="Cette politique décrit les traitements de données personnelles mis en œuvre par SOLID'EAT, conformément au règlement (UE) 2016/679 (RGPD) et à la loi Informatique et Libertés du 6 janvier 1978 modifiée."
      sections={[
        {
          title: 'Responsable de traitement',
          body: (
            <div>
              <p style={p}>
                {LEGAL_ENTITY.name || "L'éditeur du site"} {LEGAL_ENTITY.legalForm ? `(${LEGAL_ENTITY.legalForm})` : ''}
                {LEGAL_ENTITY.address ? `, ${LEGAL_ENTITY.address}` : ''}, est responsable des traitements décrits
                ci-dessous. Contact pour toute question relative aux données personnelles :{' '}
                {LEGAL_ENTITY.contactEmail}.
              </p>
            </div>
          ),
        },
        {
          title: 'Données collectées',
          body: (
            <div>
              <p style={p}>
                <strong style={{ color: colors.textPrimary }}>Compte : </strong>
                nom, prénom, adresse e-mail, mot de passe (haché), date de naissance, photo de profil.
              </p>
              <p style={p}>
                <strong style={{ color: colors.textPrimary }}>Usage du service : </strong>
                repas publiés (description, photos, allergènes, adresse de retrait et coordonnées approximatives),
                réservations, messages échangés, avis déposés, historique des transactions.
              </p>
              <p style={p}>
                <strong style={{ color: colors.textPrimary }}>Paiement : </strong>
                identifiant client Stripe, statut d'abonnement, montants, statut de vérification d'identité du
                Cuisinier. Les données de carte bancaire sont saisies et conservées par Stripe, jamais par la
                plateforme.
              </p>
              <p style={p}>
                <strong style={{ color: colors.textPrimary }}>Technique : </strong>
                adresse IP, journaux de connexion, type d'appareil, abonnement aux notifications push (endpoint et
                clés de chiffrement du navigateur).
              </p>
            </div>
          ),
        },
        {
          title: 'Finalités et bases légales',
          body: (
            <div>
              <p style={p}>
                Exécution du contrat (art. 6.1.b RGPD) : création et gestion du compte, mise en relation,
                réservations, paiements, reversements, notifications liées au service.
              </p>
              <p style={p}>
                Obligation légale (art. 6.1.c) : conservation des pièces comptables, vérification d'identité des
                Cuisiniers au titre de la réglementation sur la lutte contre le blanchiment, réponse aux
                réquisitions judiciaires.
              </p>
              <p style={p}>
                Intérêt légitime (art. 6.1.f) : prévention de la fraude, sécurité du service, modération des
                contenus, amélioration du produit au moyen de mesures agrégées.
              </p>
              <p style={p}>
                Consentement (art. 6.1.a) : notifications push et e-mails non transactionnels. Le consentement peut
                être retiré à tout moment, sans effet sur les traitements antérieurs.
              </p>
            </div>
          ),
        },
        {
          title: 'Destinataires et sous-traitants',
          body: (
            <div>
              <p style={p}>
                Les données sont accessibles aux seuls personnels habilités et aux sous-traitants suivants, agissant
                sur instruction documentée : Stripe (paiements et reversements), Resend et le prestataire SMTP
                (acheminement des e-mails), Cloudinary (hébergement des photos), Twilio (SMS de vérification si
                activé), Google Maps (géocodage des adresses de retrait), Vercel (hébergement du site), Railway
                (hébergement de l'API), Supabase (base de données).
              </p>
              <p style={p}>
                Certains de ces prestataires sont établis hors de l'Union européenne, notamment aux États-Unis. Les
                transferts sont encadrés par les clauses contractuelles types de la Commission européenne et, le cas
                échéant, par le Data Privacy Framework. Aucune donnée n'est vendue ni cédée à des fins publicitaires.
              </p>
            </div>
          ),
        },
        {
          title: 'Durées de conservation',
          body: (
            <p style={p}>
              Compte actif : pendant la durée de la relation contractuelle. Après suppression du compte : les
              données de profil sont supprimées ou anonymisées dans un délai de 30 jours, à l'exception de celles
              qui doivent être conservées. Pièces comptables et transactions : 10 ans à compter de la clôture de
              l'exercice. Journaux techniques : 12 mois. Messages et avis : 3 ans après le dernier échange.
              Abonnements aux notifications push : jusqu'au retrait du consentement ou désinstallation.
            </p>
          ),
        },
        {
          title: 'Vos droits',
          body: (
            <p style={p}>
              Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de
              portabilité, ainsi que du droit de retirer votre consentement à tout moment. Ces droits s'exercent
              depuis votre espace personnel ou par e-mail à {LEGAL_ENTITY.contactEmail}. Une réponse est apportée
              dans un délai d'un mois, prorogeable de deux mois en cas de demande complexe. En cas de désaccord,
              vous pouvez introduire une réclamation auprès de la CNIL (3 place de Fontenoy, TSA 80715, 75334 Paris
              Cedex 07, cnil.fr).
            </p>
          ),
        },
        {
          title: 'Cookies et stockage local',
          body: (
            <p style={p}>
              Le site n'utilise aucun cookie publicitaire ni traceur d'audience tiers. Le stockage local du
              navigateur est employé exclusivement pour conserver votre jeton de session et vos préférences
              d'affichage. Ces éléments sont indispensables au fonctionnement du service et ne requièrent pas de
              consentement préalable. La suppression du stockage local vous déconnecte.
            </p>
          ),
        },
        {
          title: 'Sécurité',
          body: (
            <p style={p}>
              Les échanges sont chiffrés en transit (HTTPS/TLS). Les mots de passe sont stockés sous forme de
              condensat (bcrypt) et ne sont jamais lisibles. Les accès aux données de production sont restreints et
              journalisés. En cas de violation de données susceptible d'engendrer un risque élevé pour vos droits,
              vous en serez informé dans les conditions prévues à l'article 34 du RGPD, et la CNIL sera notifiée
              dans les 72 heures.
            </p>
          ),
        },
      ]}
    />
  );
}
