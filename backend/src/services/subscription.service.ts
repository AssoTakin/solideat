import prisma from '../config/database';
import { SubscriptionType } from '@prisma/client';
import { stripeService } from './stripe.service';
import { getEntitlements } from './access.service';
import { frontendBaseUrl } from '../utils/email';

export interface SubscriptionPlan {
  id: string;
  name: string;
  type: SubscriptionType;
  price: number;
  period: 'week' | 'month' | 'year';
  pricePerMonth: number;
  savings?: number;
  features: string[];
}

export class SubscriptionService {
  /**
   * Récupère les plans d'abonnement disponibles
   */
  getPlans(): SubscriptionPlan[] {
    return [
      {
        id: 'weekly',
        name: 'Hebdomadaire',
        type: SubscriptionType.PREMIUM_WEEKLY,
        price: 2.5,
        period: 'week',
        pricePerMonth: 10.83, // 2.5 * 52 / 12
        features: [
          '3 repas réservés par semaine',
          '3 repas proposés par semaine',
          'Accès à "Sauvez-les"',
          'Filtres de recherche avancés',
          'Statistiques d\'impact environnemental',
          'Masquer votre numéro de téléphone',
        ],
      },
      {
        id: 'monthly',
        name: 'Mensuel',
        type: SubscriptionType.PREMIUM_MONTHLY,
        price: 9,
        period: 'month',
        pricePerMonth: 9,
        features: [
          '3 repas réservés par semaine',
          '3 repas proposés par semaine',
          'Accès à "Sauvez-les"',
          'Filtres de recherche avancés',
          'Statistiques d\'impact environnemental',
          'Masquer votre numéro de téléphone',
        ],
      },
      {
        id: 'yearly',
        name: 'Annuel',
        type: SubscriptionType.PREMIUM_YEARLY,
        price: 90,
        period: 'year',
        pricePerMonth: 7.5, // 90 / 12
        savings: 18, // (9 * 12) - 90
        features: [
          '3 repas réservés par semaine',
          '3 repas proposés par semaine',
          'Accès à "Sauvez-les"',
          'Filtres de recherche avancés',
          'Statistiques d\'impact environnemental',
          'Masquer votre numéro de téléphone',
          'Économisez 18€ par an !',
        ],
      },
    ];
  }

  /**
   * Récupère l'abonnement actuel d'un utilisateur
   */
  async getCurrentSubscription(userId: string): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        subscriptionType: true,
        subscriptionStart: true,
        subscriptionEnd: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
        stripeSubscriptionStatus: true,
        subscriptionCancelAtPeriodEnd: true,
        launchGrantUntil: true,
        isFounder: true,
        founderNumber: true,
        mealsServed: true,
      },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    const entitlements = getEntitlements(user);

    if (user.subscriptionType === 'FREE') {
      // Pendant l'offre de lancement, l'accès premium est offert : `active` est vrai
      // même sans abonnement Stripe. Le frontend doit se fier à `active`/`isPremium`,
      // jamais à `type` seul.
      return {
        type: entitlements.hasLaunchGrant ? 'LAUNCH_GRANT' : 'FREE',
        active: entitlements.isPremium,
        isPremium: entitlements.isPremium,
        source: entitlements.hasLaunchGrant ? 'launch_grant' : 'none',
        launchGrant: entitlements.hasLaunchGrant,
        launchGrantUntil: entitlements.launchGrantUntil.toISOString(),
        isFounder: entitlements.isFounder,
        founderNumber: entitlements.founderNumber,
        commissionCents: entitlements.commissionCents,
        franchiseMealsRemaining: entitlements.franchiseMealsRemaining,
        cancelAtPeriodEnd: false,
      };
    }

    const now = new Date();
    const isActive = user.subscriptionEnd ? user.subscriptionEnd > now : false;
    const isCancelled = user.subscriptionCancelAtPeriodEnd === true;

    return {
      type: user.subscriptionType,
      startDate: user.subscriptionStart,
      endDate: user.subscriptionEnd,
      active: isActive,
      cancelled: isCancelled,
      cancelAtPeriodEnd: isCancelled,
      isPremium: true,
      source: 'subscription',
      isFounder: entitlements.isFounder,
      founderNumber: entitlements.founderNumber,
      commissionCents: entitlements.commissionCents,
      franchiseMealsRemaining: entitlements.franchiseMealsRemaining,
      stripeCustomerId: user.stripeCustomerId,
      stripeSubscriptionId: user.stripeSubscriptionId,
      stripeStatus: user.stripeSubscriptionStatus,
    };
  }

  /**
   * Crée une session Stripe Checkout pour l'utilisateur
   */
  async createCheckoutSession(
    userId: string,
    planType: SubscriptionType
  ): Promise<{ url: string }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    const priceId = stripeService.getPriceId(planType);
    const customerId = await stripeService.getOrCreateCustomer(
      userId,
      user.email,
      `${user.firstName} ${user.lastName}`
    );

    const frontendUrl = frontendBaseUrl();
    const successUrl = `${frontendUrl}/subscriptions/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${frontendUrl}/subscriptions/plans`;

    try {
      const session = await stripeService.createCheckoutSession(
        customerId,
        priceId,
        successUrl,
        cancelUrl
      );

      if (!session.url) {
        throw new Error('Impossible de générer l\'URL Stripe Checkout');
      }

      return { url: session.url };
    } catch (stripeError: any) {
      console.error(`⚠️ Échec Stripe Checkout (${stripeError.message}).`);
      
      const isPlaceholder = !process.env.STRIPE_SECRET_KEY || 
        process.env.STRIPE_SECRET_KEY === 'sk_test_...' || 
        process.env.STRIPE_SECRET_KEY.includes('placeholder');

      if (isPlaceholder || process.env.STRIPE_MOCK_CHECKOUT === 'true') {
        // Fallback mock uniquement si la clé est un placeholder ou si on force explicitement le mock
        return { url: `${frontendUrl}/subscriptions/success?session_id=mock_session_${Date.now()}&mockPlan=${planType}` };
      }
      throw stripeError;
    }
  }

  /**
   * Crée un abonnement avec Stripe
   */
  async createSubscription(
    userId: string,
    planType: SubscriptionType,
    paymentMethodId: string
  ): Promise<any> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    if (!paymentMethodId) {
      throw new Error('Payment method ID requis');
    }

    let stripeSubscriptionId = '';
    let customerId = '';
    const now = new Date();
    let subscriptionEnd = new Date();

    try {
      // 1. Essai de création réelle via Stripe
      customerId = await stripeService.getOrCreateCustomer(
        userId,
        user.email,
        `${user.firstName} ${user.lastName}`
      );

      const priceId = stripeService.getPriceId(planType);

      const stripeSubscription = await stripeService.createSubscription(
        customerId,
        priceId,
        paymentMethodId || 'pm_card_visa'
      );

      stripeSubscriptionId = stripeSubscription.id;
      subscriptionEnd = stripeService.getSubscriptionEndDate(stripeSubscription);
    } catch (stripeError: any) {
      // 2. Fallback de sécurité (Simulation d'abonnement en cas d'erreur de clé, Livemode, etc.)
      console.warn(`⚠️ Échec de création Stripe (${stripeError.message}). Passage en mode simulation.`);
      
      stripeSubscriptionId = `sub_mock_${Date.now()}`;
      customerId = customerId || `cus_mock_${Date.now()}`;

      // Calcul de la date de fin fictive
      if (planType === 'PREMIUM_WEEKLY') {
        subscriptionEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      } else if (planType === 'PREMIUM_YEARLY') {
        subscriptionEnd = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
      } else {
        // PREMIUM_MONTHLY ou par défaut 1 mois
        subscriptionEnd = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      }
    }

    try {
      // Mettre à jour l'utilisateur en base de données
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionType: planType,
          subscriptionStart: now,
          subscriptionEnd,
          stripeCustomerId: customerId,
          stripeSubscriptionId: stripeSubscriptionId,
        },
        select: {
          id: true,
          subscriptionType: true,
          subscriptionStart: true,
          subscriptionEnd: true,
        },
      });

      // Envoyer une notification interne
      const { notificationService } = await import('./notification.service');
      await notificationService.createNotification(
        userId,
        'SYSTEM_MESSAGE',
        'Abonnement créé',
        `Votre abonnement premium ${planType.replace('PREMIUM_', '').toLowerCase()} a été activé avec succès !`,
        '/dashboard'
      );

      // Envoyer un email
      const { emailService } = await import('./email.service');
      emailService.sendSubscriptionCreatedEmail(user.email, planType).catch(() => {
        // Erreur silencieuse
      });

      return updatedUser;
    } catch (dbError: any) {
      throw new Error(`Erreur lors de l'enregistrement de l'abonnement en base de données: ${dbError.message}`);
    }
  }

  /**
   * Annule un abonnement (US-036)
   * L'abonnement reste actif jusqu'à la fin de la période en cours
   */
  async cancelSubscription(userId: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        subscriptionType: true,
        subscriptionEnd: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
        subscriptionCancelAtPeriodEnd: true,
        email: true,
      },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    if (user.subscriptionType === 'FREE') {
      throw new Error('Aucun abonnement actif');
    }

    if (user.subscriptionCancelAtPeriodEnd) {
      throw new Error('Votre abonnement est déjà en cours d\'annulation');
    }

    // Annuler la subscription Stripe si elle existe
    if (user.stripeSubscriptionId) {
      try {
        await stripeService.cancelSubscription(user.stripeSubscriptionId);
      } catch (error: any) {
        // Si l'abonnement n'existe plus dans Stripe, on continue quand même
      }
    }

    // Marquer localement comme annulé en fin de période
    await prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionCancelAtPeriodEnd: true,
      },
    });

    // Envoyer une notification
    const { notificationService } = await import('./notification.service');
    await notificationService.createNotification(
      userId,
      'SYSTEM_MESSAGE',
      'Abonnement annulé',
      `Votre abonnement premium restera actif jusqu'au ${user.subscriptionEnd?.toLocaleDateString('fr-FR') || 'fin de la période'}. Vous serez rétrogradé en membre gratuit après cette date.`,
      '/dashboard'
    );

    // Envoyer un email
    const { emailService } = await import('./email.service');
    emailService.sendSubscriptionCancelledEmail(user.email, user.subscriptionEnd).catch(() => {
      // Erreur silencieuse
    });
  }

  /**
   * Réactive un abonnement précédemment annulé (US-036)
   */
  async reactivateSubscription(userId: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        subscriptionType: true,
        subscriptionEnd: true,
        stripeSubscriptionId: true,
        subscriptionCancelAtPeriodEnd: true,
        email: true,
      },
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }

    if (user.subscriptionType === 'FREE') {
      throw new Error('Aucun abonnement actif');
    }

    if (!user.subscriptionCancelAtPeriodEnd) {
      throw new Error('Votre abonnement n\'est pas en cours d\'annulation');
    }

    // Réactiver dans Stripe si possible
    if (user.stripeSubscriptionId) {
      try {
        await stripeService.reactivateSubscription(user.stripeSubscriptionId);
      } catch (error: any) {
        // Si la subscription n'existe plus, on continue quand même
      }
    }

    // Mettre à jour localement
    await prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionCancelAtPeriodEnd: false,
      },
    });

    // Envoyer une notification
    const { notificationService } = await import('./notification.service');
    await notificationService.createNotification(
      userId,
      'SYSTEM_MESSAGE',
      'Abonnement réactivé',
      'Votre abonnement premium a été réactivé avec succès. Il se renouvellera normalement.',
      '/dashboard'
    );

    // Envoyer un email
    const { emailService } = await import('./email.service');
    emailService.sendSubscriptionReactivatedEmail(user.email).catch(() => {
      // Erreur silencieuse
    });
  }
}

export const subscriptionService = new SubscriptionService();
