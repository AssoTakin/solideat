import api from './api';
import { USE_MOCK_DATA, mockSubscriptionPlans, mockUsers } from '../data/mockData';

let mockCurrentSubscription: any = null;


export interface SubscriptionPlan {
  id: string;
  name: string;
  type: string;
  price: number;
  period: 'week' | 'month' | 'year';
  pricePerMonth: number;
  savings?: number;
  features: string[];
}

export interface CurrentSubscription {
  type: string;
  active: boolean;
  /** Vrai si l'accès premium est effectif (abonnement payant OU gratuité de lancement). */
  isPremium?: boolean;
  /** Origine de l'accès : 'subscription' | 'launch_grant' | 'none'. */
  source?: string;
  launchGrant?: boolean;
  launchGrantUntil?: string;
  isFounder?: boolean;
  founderNumber?: number | null;
  commissionCents?: number;
  franchiseMealsRemaining?: number;
  startDate?: string;
  endDate?: string;
  stripeCustomerId?: string;
  cancelled?: boolean;
  cancelAtPeriodEnd?: boolean;
  stripeStatus?: string;
}

export interface CreateSubscriptionDto {
  planId: string;
  paymentMethodId?: string; // Pour Stripe
}

export const subscriptionService = {
  /**
   * Récupère les plans d'abonnement disponibles
   */
  async getPlans(): Promise<{ success: boolean; data?: SubscriptionPlan[]; error?: string }> {
    if (USE_MOCK_DATA) {
      return {
        success: true,
        data: mockSubscriptionPlans as any[],
      };
    }
    const response = await api.get('/subscriptions/plans');
    return response.data;
  },

  /**
   * Récupère l'abonnement actuel de l'utilisateur
   */
  async getCurrentSubscription(): Promise<{ success: boolean; data?: CurrentSubscription; error?: string }> {
    if (USE_MOCK_DATA) {
      const isUserPremium = mockUsers[0].subscriptionType === 'PREMIUM';
      if (isUserPremium && !mockCurrentSubscription) {
        mockCurrentSubscription = {
          type: 'PREMIUM',
          active: true,
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        };
      }
      return {
        success: true,
        data: mockCurrentSubscription || undefined,
      };
    }
    const response = await api.get('/subscriptions/current');
    return response.data;
  },

  /**
   * Crée un nouvel abonnement
   */
  async createSubscription(data: CreateSubscriptionDto): Promise<{ success: boolean; data?: any; error?: string }> {
    if (USE_MOCK_DATA) {
      mockCurrentSubscription = {
        type: 'PREMIUM',
        active: true,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };
      // Mettre à jour l'utilisateur connecté mocké
      const user = mockUsers[0] as any;
      user.subscriptionType = 'PREMIUM';
      return {
        success: true,
        data: mockCurrentSubscription,
      };
    }

    // Traduire le planId du frontend en planType attendu par le validateur Zod du backend
    const planTypeMap: { [key: string]: string } = {
      'weekly': 'PREMIUM_WEEKLY',
      'monthly': 'PREMIUM_MONTHLY',
      'yearly': 'PREMIUM_YEARLY'
    };

    const backendPayload = {
      planType: planTypeMap[data.planId] || data.planId,
      paymentMethodId: data.paymentMethodId || 'pm_card_visa' // Token de test de carte Visa par défaut pour Stripe en mode test
    };

    const response = await api.post('/subscriptions', backendPayload);
    return response.data;
  },

  /**
   * Crée une session Stripe Checkout
   */
  async createCheckoutSession(planId: string): Promise<{ success: boolean; data?: { url: string }; error?: string }> {
    if (USE_MOCK_DATA) {
      return {
        success: true,
        data: {
          url: `/subscriptions/success?session_id=mock_session_${Date.now()}&mockPlan=${planId}`
        }
      };
    }

    const planTypeMap: { [key: string]: string } = {
      'weekly': 'PREMIUM_WEEKLY',
      'monthly': 'PREMIUM_MONTHLY',
      'yearly': 'PREMIUM_YEARLY'
    };

    const backendPayload = {
      planType: planTypeMap[planId] || planId
    };

    const response = await api.post('/subscriptions/checkout-session', backendPayload);
    return response.data;
  },

  /**
   * Annule l'abonnement actuel (US-036)
   */
  async cancelSubscription(): Promise<{ success: boolean; message?: string; error?: string }> {
    if (USE_MOCK_DATA) {
      if (!mockCurrentSubscription) {
        return { success: false, error: 'Aucun abonnement actif' };
      }
      mockCurrentSubscription.cancelAtPeriodEnd = true;
      mockCurrentSubscription.cancelled = true;
      return {
        success: true,
        message: 'Abonnement annulé avec succès',
      };
    }
    const response = await api.delete('/subscriptions');
    return response.data;
  },

  /**
   * Réactive un abonnement annulé (US-036)
   */
  async reactivateSubscription(): Promise<{ success: boolean; message?: string; error?: string }> {
    if (USE_MOCK_DATA) {
      if (!mockCurrentSubscription) {
        return { success: false, error: 'Aucun abonnement actif' };
      }
      mockCurrentSubscription.cancelAtPeriodEnd = false;
      mockCurrentSubscription.cancelled = false;
      return {
        success: true,
        message: 'Abonnement réactivé avec succès',
      };
    }
    const response = await api.patch('/subscriptions/reactivate');
    return response.data;
  },
};
