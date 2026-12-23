import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from '../auth.validator';

describe('Validation auth — email normalisé', () => {
  it('loginSchema accepte une adresse en majuscules et la rend en minuscules', () => {
    const parsed = loginSchema.parse({
      email: ' SamDokpo@Gmail.COM ',
      password: 'peu-importe',
    });
    expect(parsed.email).toBe('samdokpo@gmail.com');
  });

  it('forgotPasswordSchema normalise aussi la casse', () => {
    const parsed = forgotPasswordSchema.parse({ email: 'SamDokpo@Gmail.com' });
    expect(parsed.email).toBe('samdokpo@gmail.com');
  });

  it('registerSchema stocke un email normalisé', () => {
    const parsed = registerSchema.parse({
      email: 'SAM.DOKPO@GMAIL.COM',
      password: 'motdepasse123',
      phone: '+33612345678',
      firstName: 'Sam',
      lastName: 'Dokpo',
      username: 'samtaka',
      addressStreet: '1 rue de la Paix',
      addressZipCode: '75002',
      addressCity: 'Paris',
      cguAccepted: true,
      sanitaryCharterAccepted: true,
    });
    expect(parsed.email).toBe('sam.dokpo@gmail.com');
  });

  it('refuse toujours une adresse invalide', () => {
    expect(() => loginSchema.parse({ email: 'pas-un-email', password: 'x' })).toThrow();
  });
});
