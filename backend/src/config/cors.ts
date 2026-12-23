/**
 * Liste blanche CORS.
 *
 * Deux natures d'origines sont acceptées :
 * 1. Les origines déclarées explicitement — `FRONTEND_URL` (séparées par des virgules,
 *    variantes `www` incluses) et `CORS_EXTRA_ORIGINS` pour les cas ponctuels.
 * 2. Les déploiements de préversion du projet sur Vercel, dont l'URL change à chaque
 *    commit (`solideat-<hash>-<équipe>.vercel.app`, `solideat-git-<branche>-<équipe>`).
 *    Sans cette règle, toute préversion est inutilisable : le navigateur bloque chaque
 *    appel API.
 *
 * Le motif reste ancré sur le nom du projet : un domaine tiers comme
 * `solideat.evil.vercel.app` ou `solid-eat-preview.com` n'est jamais accepté.
 */

import type { CorsOptions } from 'cors';

const PREVIEW_ORIGIN_PATTERNS: RegExp[] = [
  /^https:\/\/solideat(-[a-z0-9-]+)?\.vercel\.app$/,
];

/**
 * Domaines publics du projet, autorisés quoi qu'il arrive.
 *
 * `solid-eat.fr` et `solid-eat.com` servent le même bundle : si le `.fr` n'est pas
 * dans la liste blanche, le navigateur bloque chaque appel API et l'utilisateur lit
 * « Erreur lors de la connexion » alors que l'API répond correctement. Une variable
 * d'environnement incomplète ne doit pas pouvoir casser un domaine du projet.
 */
const PUBLIC_ORIGINS: string[] = [
  'https://solid-eat.com',
  'https://www.solid-eat.com',
  'https://solid-eat.fr',
  'https://www.solid-eat.fr',
];

/** Découpe une variable d'environnement « a,b,c » en liste propre. */
export function parseOriginList(value?: string | null): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}

function addWwwVariant(origin: string, target: Set<string>): void {
  if (origin.startsWith('https://www.')) {
    target.add(origin.replace('https://www.', 'https://'));
  } else if (origin.startsWith('https://')) {
    target.add(origin.replace('https://', 'https://www.'));
  } else if (origin.startsWith('http://www.')) {
    target.add(origin.replace('http://www.', 'http://'));
  } else if (origin.startsWith('http://')) {
    target.add(origin.replace('http://', 'http://www.'));
  }
}

/** Construit la liste blanche complète à partir de l'environnement. */
export function buildAllowedOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const declared = parseOriginList(env.FRONTEND_URL);
  const base = declared.length > 0 ? declared : ['http://localhost:5173'];

  const allowed = new Set<string>(PUBLIC_ORIGINS);
  base.forEach((origin) => allowed.add(origin));
  base.forEach((origin) => addWwwVariant(origin, allowed));
  parseOriginList(env.CORS_EXTRA_ORIGINS).forEach((origin) => allowed.add(origin));

  // Applications mobiles (Capacitor) et WebView Android.
  allowed.add('capacitor://localhost');
  allowed.add('http://localhost');

  return Array.from(allowed);
}

/** Une origine est-elle autorisée ? */
export function isAllowedOrigin(origin: string, allowed: string[]): boolean {
  if (allowed.includes(origin)) return true;
  return PREVIEW_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin));
}

/** Une origine est-elle une préversion Vercel du projet ? */
export function isPreviewOrigin(origin: string): boolean {
  return PREVIEW_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin));
}

/**
 * Options `cors` prêtes à l'emploi. Un refus renvoie simplement l'absence d'en-tête
 * CORS (le navigateur bloque) au lieu de lever une erreur transformée en 500.
 */
export function buildCorsOptions(allowed: string[] = buildAllowedOrigins()): CorsOptions {
  return {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (isAllowedOrigin(origin, allowed)) {
        if (isPreviewOrigin(origin)) {
          console.warn(`[CORS] Préversion autorisée: ${origin}`);
        }
        return callback(null, true);
      }
      console.warn(`[CORS] Origine refusée: ${origin}`);
      return callback(null, false);
    },
    credentials: true,
  };
}
