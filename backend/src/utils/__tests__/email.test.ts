import { frontendBaseUrl, normalizeEmail } from '../email';

describe('frontendBaseUrl — liens des emails et retours Stripe', () => {
  const OLD = process.env.FRONTEND_URL;

  afterEach(() => {
    if (OLD === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = OLD;
  });

  it('utilise la première origine quand FRONTEND_URL en liste plusieurs (CORS)', () => {
    process.env.FRONTEND_URL = 'https://solid-eat.com,https://solid-eat.fr';
    expect(frontendBaseUrl()).toBe('https://solid-eat.com');
  });

  it('retire le slash final pour ne pas produire « //auth/reset-password »', () => {
    process.env.FRONTEND_URL = 'https://solid-eat.com/';
    expect(frontendBaseUrl()).toBe('https://solid-eat.com');
  });

  it('ignore espaces et entrées vides', () => {
    process.env.FRONTEND_URL = '   ,  https://solid-eat.fr  ';
    expect(frontendBaseUrl()).toBe('https://solid-eat.fr');
  });

  it('retombe sur le fallback fourni si la variable est absente', () => {
    delete process.env.FRONTEND_URL;
    expect(frontendBaseUrl()).toBe('http://localhost:5173');
    expect(frontendBaseUrl('https://solid-eat.com')).toBe('https://solid-eat.com');
  });
});

describe('normalizeEmail', () => {
  it('met en minuscules et retire les espaces', () => {
    expect(normalizeEmail(' SamDokpo@Gmail.COM ')).toBe('samdokpo@gmail.com');
  });
});
