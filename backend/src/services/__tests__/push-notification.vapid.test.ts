import { pushNotificationService } from '../push-notification.service';

describe('pushNotificationService — clés VAPID', () => {
  const ORIGINAL = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL };
  });

  it('lit la clé publique à chaque appel, pas au chargement du module', () => {
    // Régression : la clé était capturée à l'import. Une paire injectée après
    // le démarrage (Railway, génération en dev) n'était jamais servie au
    // navigateur, donc l'abonnement était créé avec une clé inconnue du serveur.
    process.env.VAPID_PUBLIC_KEY = 'cle-injectee-apres-le-chargement';

    expect(pushNotificationService.getPublicKey()).toBe('cle-injectee-apres-le-chargement');
  });

  it('retourne une chaîne vide quand la clé publique est absente', () => {
    delete process.env.VAPID_PUBLIC_KEY;

    expect(pushNotificationService.getPublicKey()).toBe('');
  });

  it("n'envoie rien et ne lève pas quand les clés sont absentes", async () => {
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;

    await expect(pushNotificationService.sendPushNotification('user-1', { title: 't', message: 'm' })).resolves.toBeUndefined();
  });

  it('ne lève pas quand les clés sont invalides (dégradation, pas crash)', async () => {
    process.env.VAPID_PUBLIC_KEY = 'pas-une-vraie-cle-publique';
    process.env.VAPID_PRIVATE_KEY = 'pas-une-vraie-cle-privee';

    await expect(pushNotificationService.sendPushNotification('user-1', { title: 't', message: 'm' })).resolves.toBeUndefined();
  });
});
