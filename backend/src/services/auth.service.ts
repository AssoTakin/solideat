import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { RegisterDto } from '../validators/auth.validator';
import { geolocationService } from './geolocation.service';
import { emailService } from './email.service';
import { smsService } from './sms.service';
import prisma from '../config/database';
import { phoneVerificationCache } from './cache.service';
import { initialLaunchGrantUntil, tryAssignFounder } from './launch.service';
import { normalizeEmail } from '../utils/email';

export interface AuthResult {
  user: {
    id: string;
    email: string;
    username: string;
    emailVerified: boolean;
    phoneVerified: boolean;
  };
  token: string;
}

export class AuthService {
  /**
   * Inscription d'un nouvel utilisateur
   */
  async register(data: RegisterDto): Promise<{ user: any; emailToken: string; phoneCode: string }> {
    // L'email est stocké normalisé : sinon « Sam@Gmail.com » créerait un second
    // compte à côté de « sam@gmail.com » et l'unicité ne serait qu'apparente.
    data = { ...data, email: normalizeEmail(data.email) };

    // Vérifier que l'email n'existe pas déjà
    const existingUserByEmail = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingUserByEmail) {
      throw new Error('Cet email est déjà utilisé');
    }

    // Vérifier que le pseudo n'existe pas déjà
    const existingUserByUsername = await prisma.user.findUnique({
      where: { username: data.username },
    });
    if (existingUserByUsername) {
      throw new Error('Ce pseudo est déjà utilisé');
    }

    // Vérifier que le téléphone n'existe pas déjà
    if (data.phone) {
      const existingUserByPhone = await prisma.user.findUnique({
        where: { phone: data.phone },
      });
      if (existingUserByPhone) {
        throw new Error('Ce numéro de téléphone est déjà utilisé');
      }
    }

    // Géocoder l'adresse
    const geocodeResult = await geolocationService.validateAndGeocodeAddress(
      `${data.addressStreet}, ${data.addressZipCode} ${data.addressCity}`
    );

    // Hasher le mot de passe
    const passwordHash = await bcrypt.hash(data.password, 12);

    // Générer les tokens de vérification
    const emailToken = jwt.sign(
      { email: data.email, type: 'email-verification' },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: '24h' }
    );

    const phoneCode = smsService.generateVerificationCode();

    // Créer l'utilisateur
    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        phone: data.phone,
        phoneVerified: false,
        emailVerified: false,
        firstName: data.firstName,
        lastName: data.lastName,
        username: data.username,
        addressStreet: data.addressStreet,
        addressZipCode: data.addressZipCode,
        addressCity: data.addressCity,
        latitude: geocodeResult.latitude,
        longitude: geocodeResult.longitude,
        description: data.description,
        culinaryStyle: data.culinaryStyle,
        cguAcceptedAt: new Date(),
        sanitaryCharterAcceptedAt: new Date(),
        // Offre de lancement 2027 : 6 mois de premium offert, sans carte bancaire.
        launchGrantUntil: initialLaunchGrantUntil(),
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
      },
    });

    // Badge Membre Fondateur (cohorte plafonnée), non bloquant.
    await tryAssignFounder(user.id);

    // Envoyer les emails et SMS (en arrière-plan, ne pas bloquer)
    emailService.sendVerificationEmail(data.email, emailToken).catch(() => {
      // Erreur silencieuse
    });
    if (data.phone) {
      // Stocker le code téléphone dans Redis avec expiration 10 minutes
      await phoneVerificationCache.set(user.id, phoneCode, 600);
      smsService.sendVerificationSMS(data.phone, phoneCode).catch(() => {
        // Erreur silencieuse
      });
    }

    return {
      user,
      emailToken,
      phoneCode, // En développement, on retourne le code. En production, ne pas le retourner.
    };
  }

  /**
   * Vérification de l'email
   */
  async verifyEmail(token: string): Promise<boolean> {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret') as any;

      if (decoded.type !== 'email-verification') {
        throw new Error('Token invalide');
      }

      const user = await prisma.user.findUnique({
        where: { email: decoded.email },
      });

      if (!user) {
        throw new Error('Utilisateur non trouvé');
      }

      if (user.emailVerified) {
        return true; // Déjà vérifié
      }

      await prisma.user.update({
        where: { email: decoded.email },
        data: { emailVerified: true },
      });

      return true;
    } catch (error: any) {
      throw new Error('Token de vérification invalide ou expiré');
    }
  }

  /**
   * Vérification du téléphone
   */
  async verifyPhone(userId: string, code: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    if (user.phoneVerified) {
      return true; // Déjà vérifié
    }

    const storedCode = await phoneVerificationCache.get(userId);

    if (!storedCode || storedCode !== code) {
      throw new Error('Code de vérification invalide ou expiré');
    }

    // Code valide : on valide le téléphone et on supprime le code
    await prisma.user.update({
      where: { id: userId },
      data: { phoneVerified: true },
    });

    await phoneVerificationCache.delete(userId);

    return true;
  }

  /**
   * Connexion
   */
  async login(email: string, password: string): Promise<AuthResult> {
    // Normalisation défensive : la recherche est un `=` exact en base, donc
    // toute majuscule ou espace parasite ferait échouer un compte existant.
    const user = await prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
    });

    if (!user) {
      throw new Error('Email ou mot de passe incorrect');
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      throw new Error('Email ou mot de passe incorrect');
    }

    // Vérifications conditionnelles :
    // - Email non vérifié : on refuse la connexion pour forcer la vérification.
    // - Téléphone non vérifié : on autorise le login mais le frontend gère
    //   l'erreur PHONE_NOT_VERIFIED via le middleware authentifié.
    if (!user.emailVerified) {
      throw new Error(
        "Votre email n'est pas encore vérifié. Veuillez cliquer sur le lien reçu par email pour vérifier votre compte."
      );
    }

    // Email vérifié : autoriser la connexion pour permettre au frontend
    // de diriger l'utilisateur vers la vérification téléphone si besoin.
    // Les fonctionnalités protégées restent bloquées par auth.middleware.

    // Générer le JWT
    const token = this.generateJWT(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
      },
      token,
    };
  }

  /**
   * Génère un JWT token
   */
  generateJWT(user: { id: string; email: string; subscriptionType: string }): string {
    const secret = process.env.JWT_SECRET || 'dev-secret';
    const payload = {
      userId: user.id,
      email: user.email,
      subscriptionType: user.subscriptionType,
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const options: any = {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    };
    return jwt.sign(payload, secret, options);
  }

  /**
   * Vérifie un JWT token
   */
  verifyJWT(token: string): { userId: string; email: string; subscriptionType: string } {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret') as any;
      return {
        userId: decoded.userId,
        email: decoded.email,
        subscriptionType: decoded.subscriptionType,
      };
    } catch (error) {
      throw new Error('Token invalide ou expiré');
    }
  }

  /**
   * Mot de passe oublié - Génère un token de réinitialisation
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
    });

    if (!user) {
      // Ne pas révéler si l'email existe ou non (sécurité)
      return;
    }

    // Générer un token de réinitialisation valide 1 heure
    const resetToken = jwt.sign(
      { userId: user.id, email: user.email, type: 'password-reset' },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: '1h' }
    );

    // Envoyer l'email avec le lien de réinitialisation
    await emailService.sendPasswordResetEmail(user.email, resetToken);
  }

  /**
   * Réinitialisation du mot de passe
   */
  async resetPassword(token: string, newPassword: string): Promise<boolean> {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret') as any;

      if (decoded.type !== 'password-reset') {
        throw new Error('Token invalide');
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user) {
        throw new Error('Utilisateur non trouvé');
      }

      // Hasher le nouveau mot de passe
      const passwordHash = await bcrypt.hash(newPassword, 12);

      // Mettre à jour le mot de passe
      await prisma.user.update({
        where: { id: decoded.userId },
        data: { passwordHash },
      });

      return true;
    } catch (error) {
      throw new Error('Token de réinitialisation invalide ou expiré');
    }
  }
}

export const authService = new AuthService();
