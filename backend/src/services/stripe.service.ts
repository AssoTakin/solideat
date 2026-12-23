import Stripe from 'stripe';
import prisma from '../config/database';
import { SubscriptionType } from '@prisma/client';
import { COMMISSION_CENTS, MAX_TIP_CENTS } from './access.service';

// Initialiser Stripe avec la clé API
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  throw new Error('STRIPE_SECRET_KEY n\'est pas définie dans les variables d\'environnement');
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2026-02-25.clover' as any,
});

// IDs des produits Stripe (à configurer dans Stripe Dashboard)
const STRIPE_PRODUCT_IDS = {
  [SubscriptionType.PREMIUM_WEEKLY]: process.env.STRIPE_PRICE_ID_WEEKLY || '',
  [SubscriptionType.PREMIUM_MONTHLY]: process.env.STRIPE_PRICE_ID_MONTHLY || '',
  [SubscriptionType.PREMIUM_YEARLY]: process.env.STRIPE_PRICE_ID_YEARLY || '',
};

export class StripeService {
  /**
   * Crée ou récupère un customer Stripe pour un utilisateur
   */
  async getOrCreateCustomer(userId: string, email: string, name?: string): Promise<string> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { stripeCustomerId: true },
    });

    // Si le customer existe déjà, le retourner
    if (user?.stripeCustomerId) {
      try {
        await stripe.customers.retrieve(user.stripeCustomerId);
        return user.stripeCustomerId;
      } catch (error) {
        // Le customer n'existe plus dans Stripe, on en crée un nouveau
      }
    }

    // Créer un nouveau customer Stripe
    const customer = await stripe.customers.create({
      email,
      name: name || email,
      metadata: {
        userId,
      },
    });

    // Mettre à jour l'utilisateur avec le customer ID
    await prisma.user.update({
      where: { id: userId },
      data: { stripeCustomerId: customer.id },
    });

    return customer.id;
  }

  /**
   * Crée une subscription Stripe
   */
  async createSubscription(
    customerId: string,
    priceId: string,
    paymentMethodId: string
  ): Promise<Stripe.Subscription> {
    // Attacher le payment method au customer
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId,
    });

    // Définir comme payment method par défaut
    await stripe.customers.update(customerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    // Créer la subscription
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: { save_default_payment_method: 'on_subscription' },
      expand: ['latest_invoice.payment_intent'],
    });

    return subscription;
  }

  /**
   * Crée une session Stripe Checkout pour un abonnement avec offre de lancement
   */
  async createCheckoutSession(
    customerId: string,
    priceId: string,
    successUrl: string,
    cancelUrl: string
  ): Promise<Stripe.Checkout.Session> {
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        trial_period_days: 90, // 90 jours (3 mois) d'essai gratuit pour le lancement
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
    };

    return await stripe.checkout.sessions.create(sessionParams);
  }

  /**
   * Récupère les détails d'un compte Stripe Connect.
   */
  async getAccountDetails(accountId: string): Promise<any> {
    const account = await stripe.accounts.retrieve(accountId);
    return {
      id: account.id,
      type: account.type,
      email: account.email,
      charges_enabled: account.charges_enabled,
      payouts_enabled: account.payouts_enabled,
      details_submitted: account.details_submitted,
      capabilities: account.capabilities,
      requirements: account.requirements,
    };
  }

  /**
   * Récupère le price ID selon le type d'abonnement
   */
  getPriceId(subscriptionType: SubscriptionType): string {
    if (subscriptionType === SubscriptionType.FREE) {
      throw new Error('Le type FREE n\'a pas de price ID Stripe');
    }
    const priceId = STRIPE_PRODUCT_IDS[subscriptionType];
    if (!priceId) {
      throw new Error(`Price ID non configuré pour le type d'abonnement: ${subscriptionType}`);
    }
    return priceId;
  }

  /**
   * Annule une subscription Stripe
   * L'abonnement reste actif jusqu'à la fin de la période
   */
  async cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }

  /**
   * Réactive une subscription annulée
   */
  async reactivateSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false,
    });
  }

  /**
   * Renouvelle une subscription (création d'un nouvel invoice)
   */
  async renewSubscription(subscriptionId: string): Promise<Stripe.Invoice> {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    
    // Créer un invoice pour le renouvellement
    const invoice = await stripe.invoices.create({
      customer: subscription.customer as string,
      subscription: subscriptionId,
      auto_advance: true, // Auto-finaliser l'invoice
    });

    // Finaliser et payer l'invoice
    await stripe.invoices.finalizeInvoice(invoice.id);
    await stripe.invoices.pay(invoice.id);

    return invoice;
  }

  /**
   * Récupère une subscription Stripe
   */
  async getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return await stripe.subscriptions.retrieve(subscriptionId);
  }

  /**
   * Récupère les invoices d'un customer
   */
  async getInvoices(customerId: string, limit: number = 10): Promise<Stripe.Invoice[]> {
    const invoices = await stripe.invoices.list({
      customer: customerId,
      limit,
    });
    return invoices.data;
  }

  /**
   * Vérifie le statut d'une subscription
   */
  isSubscriptionActive(subscription: Stripe.Subscription): boolean {
    return subscription.status === 'active' || subscription.status === 'trialing';
  }

  /**
   * Vérifie si une subscription est annulée mais toujours active
   */
  isSubscriptionCancelled(subscription: Stripe.Subscription): boolean {
    return subscription.cancel_at_period_end === true;
  }

  /**
   * Calcule la date de fin d'abonnement depuis une subscription Stripe
   */
  getSubscriptionEndDate(subscription: Stripe.Subscription): Date {
    const periodEnd = (subscription as any).current_period_end;
    if (periodEnd) {
      return new Date(periodEnd * 1000);
    }
    // Fallback : offre de lancement avec trial_end
    const trialEnd = (subscription as any).trial_end;
    if (trialEnd) {
      return new Date(trialEnd * 1000);
    }
    throw new Error('current_period_end non disponible dans la subscription');
  }

  /**
   * Crée un PaymentIntent pour l'achat d'un repas premium (5€ = 500 centimes).
   * Frais plateforme : 1€, reversement cuisinier : 4€.
   */
  /**
   * Calcule les frais de transaction Stripe estimés pour un montant donné (en centimes).
   * Tarif Stripe FR standard : 1,5% + 0,25€ par transaction.
   */
  estimateStripeFeeCents(amountCents: number): number {
    const fixedFeeCents = 25; // 0,25€
    const variableFeeCents = Math.round(amountCents * 0.015); // 1,5%
    return fixedFeeCents + variableFeeCents;
  }

  async createMealPaymentIntent(
    buyerCustomerId: string,
    cookConnectedAccountId: string,
    reservationId: string,
    mealPriceCents = 500,
    options: { tipCents?: number; commissionCents?: number } = {}
  ): Promise<Stripe.PaymentIntent> {
    // Pourboire facultatif, plafonné, jamais commissionné (100 % cuisinier).
    const tipCents = Math.max(0, Math.min(options.tipCents ?? 0, MAX_TIP_CENTS));
    const amountCents = mealPriceCents + tipCents; // ex: 5€ + 2€ de pourboire
    // Les frais Stripe sont calculés sur le TOTAL (repas + pourboire) : sinon la
    // plateforme absorberait les frais du pourboire (~0,03 €/repas).
    const stripeFeeCents = this.estimateStripeFeeCents(amountCents);
    const commissionCents = Math.max(0, options.commissionCents ?? COMMISSION_CENTS);
    const platformFeeCents = commissionCents + stripeFeeCents; // commission (0 pendant la franchise) + frais transaction
    if (amountCents - platformFeeCents <= 0) {
      throw new Error('Montant de paiement invalide');
    }
    // Le cuisinier reçoit le montant total moins la commission Solideat qui inclut les frais Stripe
    // Destination charge : Stripe prélève ses frais sur le montant total; l'application fee reste nette pour Solideat

    // Vérifier que le compte Connect est prêt avant d'utiliser un destination charge.
    // Si le KYC Connect n'est pas finalisé, on crée un PaymentIntent standard et on
    // effectuera le reversement manuellement après récupération (transfert de 4€ au cuisinier).
    const isCookReady = await this.isConnectedAccountReady(cookConnectedAccountId);

    const params: Stripe.PaymentIntentCreateParams = {
      amount: amountCents,
      currency: 'eur',
      customer: buyerCustomerId,
      application_fee_amount: platformFeeCents,
      metadata: {
        reservationId,
        type: 'meal_payment',
        mealPriceCents: String(mealPriceCents),
        tipCents: String(tipCents),
        commissionCents: String(commissionCents),
        stripeFeeCents: String(stripeFeeCents),
        netToCookCents: amountCents - platformFeeCents,
      },
      automatic_payment_methods: { enabled: true },
    };

    if (isCookReady) {
      params.transfer_data = { destination: cookConnectedAccountId };
    } else {
      // Compte Connect non prêt : pas de destination charge ni de application fee
      // car ils nécessitent une capability transfers active. Le paiement est encaissé
      // sur le compte plateforme et le reversement sera fait manuellement après pickup.
      delete (params as any).application_fee_amount;
      params.metadata!.cookConnectedAccountId = cookConnectedAccountId;
      params.metadata!.transfersBypassed = 'true';
    }

    return await stripe.paymentIntents.create(params);
  }

  /**
   * Transfère manuellement le revenu net (4€) au compte Stripe Connect du cuisinier.
   *
   * IMPORTANT : en production nous utilisons un "destination charge" lors de la
   * création du PaymentIntent (`transfer_data.destination` + `application_fee_amount`).
   * Cela transfère automatiquement 4€ au cuisinier et 1€ à la plateforme au moment du
   * paiement. Cette méthode n'est donc normalement plus appelée dans le flow standard.
   * Elle est conservée pour les cas où un transfert manuel serait nécessaire, et utilise
   * obligatoirement le `chargeId` (pas le `paymentIntentId`) comme `source_transaction`.
   */
  async transferNetAmountToCook(
    cookConnectedAccountId: string,
    paymentIntentId: string,
    reservationId: string
  ): Promise<Stripe.Transfer> {
    const netAmountCents = 400; // 4€

    // Récupère la charge associée au PaymentIntent pour source_transaction
    const piResponse = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['charges.data'],
    });
    const paymentIntent = piResponse as any;
    const chargeId =
      paymentIntent.latest_charge ||
      paymentIntent.charges?.data?.[0]?.id ||
      null;

    if (!chargeId) {
      throw new Error(`Aucune charge trouvée pour le PaymentIntent ${paymentIntentId}`);
    }

    return await stripe.transfers.create({
      amount: netAmountCents,
      currency: 'eur',
      destination: cookConnectedAccountId,
      source_transaction: chargeId,
      metadata: {
        reservationId,
        type: 'meal_payout',
      },
    });
  }

  /**
   * Crée un compte Stripe Connect Express pour un cuisinier.
   */
  async createConnectedAccount(email: string, userId: string): Promise<Stripe.Account> {
    return await stripe.accounts.create({
      type: 'express',
      email,
      metadata: { userId },
      capabilities: {
        transfers: { requested: true },
      },
    });
  }

  /**
   * Vérifie si le compte Connect a la capability transfers active.
   */
  async isConnectedAccountReady(accountId: string): Promise<boolean> {
    try {
      const account = await stripe.accounts.retrieve(accountId);
      // Un destination charge exige la capability 'transfers' active.
      // Le statut 'pending' ne suffit pas : Stripe refuse le transfert.
      return account.capabilities?.transfers === 'active';
    } catch {
      return false;
    }
  }

  /**
   * Crée un lien d'onboarding Stripe Connect.
   */
  async createAccountLink(accountId: string, refreshUrl: string, returnUrl: string): Promise<Stripe.AccountLink> {
    return await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: 'account_onboarding',
    });
  }
}

export const stripeService = new StripeService();
