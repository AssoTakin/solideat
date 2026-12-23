import {
  buildAllowedOrigins,
  isAllowedOrigin,
  isPreviewOrigin,
  parseOriginList,
} from '../cors';

const env = {
  FRONTEND_URL: 'https://solid-eat.com, https://solid-eat.fr/',
  CORS_EXTRA_ORIGINS: 'https://staging.solid-eat.fr',
} as unknown as NodeJS.ProcessEnv;

describe('CORS — liste blanche', () => {
  const allowed = buildAllowedOrigins(env);

  it('découpe et nettoie FRONTEND_URL', () => {
    expect(parseOriginList('https://a.com , https://b.com/ ')).toEqual([
      'https://a.com',
      'https://b.com',
    ]);
  });

  it('accepte les domaines publics et leurs variantes www', () => {
    expect(isAllowedOrigin('https://solid-eat.com', allowed)).toBe(true);
    expect(isAllowedOrigin('https://www.solid-eat.com', allowed)).toBe(true);
    expect(isAllowedOrigin('https://solid-eat.fr', allowed)).toBe(true);
    expect(isAllowedOrigin('https://www.solid-eat.fr', allowed)).toBe(true);
  });

  it('accepte les origines supplémentaires et les applications mobiles', () => {
    expect(isAllowedOrigin('https://staging.solid-eat.fr', allowed)).toBe(true);
    expect(isAllowedOrigin('capacitor://localhost', allowed)).toBe(true);
    expect(isAllowedOrigin('http://localhost', allowed)).toBe(true);
  });

  it('accepte les préversions Vercel du projet', () => {
    const preview =
      'https://solideat-ebi91yf79-sam-takas-projects.vercel.app';
    expect(isAllowedOrigin(preview, allowed)).toBe(true);
    expect(isPreviewOrigin(preview)).toBe(true);
    expect(
      isAllowedOrigin(
        'https://solideat-git-dev-local-work-sam-takas-projects.vercel.app',
        allowed
      )
    ).toBe(true);
  });

  it('refuse les domaines qui imitent le projet', () => {
    expect(isAllowedOrigin('https://solid-eat.com.evil.com', allowed)).toBe(false);
    expect(isAllowedOrigin('https://solideat.evil.vercel.app', allowed)).toBe(false);
    expect(isAllowedOrigin('https://solideat-preview.com', allowed)).toBe(false);
    expect(isAllowedOrigin('http://solid-eat.com', allowed)).toBe(false);
    expect(isAllowedOrigin('https://evil.com', allowed)).toBe(false);
  });

  it('replie sur localhost quand FRONTEND_URL est vide', () => {
    const fallback = buildAllowedOrigins({} as unknown as NodeJS.ProcessEnv);
    expect(fallback).toContain('http://localhost:5173');
    expect(fallback).toContain('capacitor://localhost');
  });

  it('accepte solid-eat.fr même si FRONTEND_URL ne déclare que le .com', () => {
    // Régression : le .fr sert le même bundle que le .com. Une variable
    // d'environnement incomplète ne doit pas rendre le .fr inutilisable
    // (« Erreur lors de la connexion » alors que l'API répond 401/200).
    const onlyCom = buildAllowedOrigins({
      FRONTEND_URL: 'https://solid-eat.com',
    } as unknown as NodeJS.ProcessEnv);

    expect(isAllowedOrigin('https://solid-eat.fr', onlyCom)).toBe(true);
    expect(isAllowedOrigin('https://www.solid-eat.fr', onlyCom)).toBe(true);
    expect(isAllowedOrigin('https://www.solid-eat.com', onlyCom)).toBe(true);
  });
});
