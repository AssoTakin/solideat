/**
 * Régression : la connexion ne doit pas dépendre de la casse ou des espaces
 * saisis dans le champ email. Le bug constaté en production était un
 * « Email ou mot de passe incorrect » sur un compte pourtant valide, parce que
 * la recherche en base est un `=` exact.
 */
jest.mock('../../config/database', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
    },
  },
}));

import prisma from '../../config/database';
import { AuthService } from '../auth.service';

describe('AuthService.login — normalisation de l’email', () => {
  const findUnique = prisma.user.findUnique as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('cherche le compte en minuscules quand on saisit « SamDokpo@Gmail.COM »', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      new AuthService().login('SamDokpo@Gmail.COM', 'peu-importe')
    ).rejects.toThrow('Email ou mot de passe incorrect');

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'samdokpo@gmail.com' },
    });
  });

  it('ignore les espaces ajoutés par un copier-coller', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      new AuthService().login('  samdokpo@gmail.com ', 'peu-importe')
    ).rejects.toThrow('Email ou mot de passe incorrect');

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: 'samdokpo@gmail.com' },
    });
  });
});
