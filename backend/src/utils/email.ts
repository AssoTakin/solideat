/**
 * Utilitaires de fiabilité des liens envoyés aux utilisateurs.
 *
 * Deux bugs constatés en production viennent d'ici :
 * 1. `FRONTEND_URL` peut contenir plusieurs origines séparées par des virgules
 *    (CORS). Interpolée telle quelle dans un email, elle produit
 *    « https://solid-eat.com,https://solid-eat.fr/auth/reset-password?token=… »,
 *    lien cassé et réinitialisation impossible.
 * 2. La recherche d'un compte par email est un `=` exact : sans normalisation,
 *    « Sam@Gmail.com » ou un espace collé par un copier-coller ne trouvent pas
 *    le compte et l'utilisateur lit « Email ou mot de passe incorrect » alors
 *    que ses identifiants sont bons.
 */

/** Email tel qu'il doit être stocké et recherché : minuscules, sans espaces. */
export function normalizeEmail(email: string): string {
  return (email || '').trim().toLowerCase();
}

/**
 * Première origine publique du frontend, sans slash final.
 * Sert à construire les liens des emails et les URLs de retour Stripe.
 */
export function frontendBaseUrl(fallback = 'http://localhost:5173'): string {
  const first = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .find((o) => o.length > 0);

  return first || fallback;
}
