import prisma from '../config/database';
import { stripe, stripeService } from './stripe.service';

/**
 * Reversement au cuisinier.
 *
 * Rappel d'architecture :
 * - Si le compte Connect du cuisinier avait la capability `transfers` active au
 *   moment du paiement, le PaymentIntent est un **destination charge** : l'argent
 *   est déjà parti vers son compte (montant - application_fee). Il ne faut donc
 *   **jamais** transférer une seconde fois au ramassage.
 * - Sinon, le paiement a été encaissé sur le compte plateforme : les fonds
 *   attendent un transfert manuel. C'est ce que fait ce service, avec le montant
 *   exact enregistré sur la réservation (`payoutAmount`), pourboire inclus.
 */

export type PayoutOutcome = 'released' | 'already_paid' | 'pending_kyc' | 'failed';

export interface PayoutBatchResult {
  released: number;
  alreadyPaid: number;
  pendingKyc: number;
  failed: number;
}

/** Récupère l'identifiant de charge Stripe nécessaire à `source_transaction`. */
async function getChargeId(paymentIntentId: string): Promise<string | null> {
  const paymentIntent: any = await stripe.paymentIntents.retrieve(paymentIntentId, {
    expand: ['latest_charge'],
  });
  const latest = paymentIntent.latest_charge;
  if (latest && typeof latest === 'object' && latest.id) return latest.id;
  if (typeof latest === 'string') return latest;
  const charges = paymentIntent.charges?.data;
  return charges && charges.length > 0 ? charges[0].id : null;
}

/**
 * Verse au cuisinier le net réellement dû pour une réservation.
 * Idempotent : une réservation déjà versée n'est jamais reversée deux fois.
 */
export async function releasePayoutForReservation(
  reservationId: string,
  options: { accountReady?: boolean } = {}
): Promise<PayoutOutcome> {
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: {
      meal: {
        include: {
          cook: { select: { id: true, stripeConnectedAccountId: true } },
        },
      },
    },
  });

  if (!reservation) return 'failed';
  if (reservation.payoutTransferId) return 'already_paid';
  if (reservation.paymentStatus === 'PAYOUT_DONE') return 'already_paid';

  // Destination charge : les fonds sont déjà sur le compte du cuisinier.
  if (reservation.payoutReady) {
    await markPaid(reservationId);
    return 'already_paid';
  }

  const accountId = reservation.meal.cook?.stripeConnectedAccountId;
  const paymentIntentId = reservation.stripePaymentIntentId;
  const amountCents = Math.round((reservation.payoutAmount ?? 0) * 100);

  if (!accountId || !paymentIntentId || amountCents <= 0) return 'pending_kyc';

  const ready =
    options.accountReady ?? (await stripeService.isConnectedAccountReady(accountId));
  if (!ready) return 'pending_kyc';

  try {
    const chargeId = await getChargeId(paymentIntentId);
    if (!chargeId) return 'failed';

    const transfer = await stripe.transfers.create({
      amount: amountCents,
      currency: 'eur',
      destination: accountId,
      source_transaction: chargeId,
      metadata: {
        reservationId,
        type: 'meal_payout',
      },
    });

    await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        payoutTransferId: transfer.id,
        paymentStatus: 'PAYOUT_DONE',
        payoutPendingReason: null,
      },
    });
    await prisma.transaction.updateMany({
      where: { reservationId },
      data: { status: 'PAYOUT_DONE' },
    });

    return 'released';
  } catch (error) {
    console.error(
      `[Payout] Échec du reversement de la réservation ${reservationId}:`,
      (error as Error).message
    );
    return 'failed';
  }
}

async function markPaid(reservationId: string): Promise<void> {
  await prisma.reservation.update({
    where: { id: reservationId },
    data: { paymentStatus: 'PAYOUT_DONE', payoutPendingReason: null },
  });
  await prisma.transaction.updateMany({
    where: { reservationId },
    data: { status: 'PAYOUT_DONE' },
  });
}

/**
 * Rattrapage : verse tous les nets en attente d'un cuisinier dont le compte
 * Connect vient de devenir capable de recevoir des transferts (KYC finalisé).
 * Appelé depuis le webhook `account.updated` et par le job quotidien.
 */
export async function releasePendingPayoutsForAccount(
  connectedAccountId: string
): Promise<PayoutBatchResult> {
  const result: PayoutBatchResult = { released: 0, alreadyPaid: 0, pendingKyc: 0, failed: 0 };

  const ready = await stripeService.isConnectedAccountReady(connectedAccountId);
  if (!ready) {
    return result;
  }

  const reservations = await prisma.reservation.findMany({
    where: {
      paymentStatus: 'PAID',
      payoutTransferId: null,
      payoutAmount: { gt: 0 },
      meal: { cook: { stripeConnectedAccountId: connectedAccountId } },
    },
    select: { id: true },
    take: 200,
  });

  for (const { id } of reservations) {
    const outcome = await releasePayoutForReservation(id, { accountReady: true });
    if (outcome === 'released') result.released += 1;
    else if (outcome === 'already_paid') result.alreadyPaid += 1;
    else if (outcome === 'pending_kyc') result.pendingKyc += 1;
    else result.failed += 1;
  }

  return result;
}

/**
 * Job de sécurité : parcourt les comptes Connect déjà validés et verse les nets
 * restés en attente (paiement reçu pendant que le KYC était incomplet).
 */
export async function releaseAllPendingPayouts(): Promise<PayoutBatchResult> {
  const total: PayoutBatchResult = { released: 0, alreadyPaid: 0, pendingKyc: 0, failed: 0 };

  const accounts = await prisma.user.findMany({
    where: {
      stripeConnectedAccountId: { not: null },
      stripeConnectOnboardingComplete: true,
    },
    select: { stripeConnectedAccountId: true },
    take: 500,
  });

  const seen = new Set<string>();
  for (const { stripeConnectedAccountId } of accounts) {
    if (!stripeConnectedAccountId || seen.has(stripeConnectedAccountId)) continue;
    seen.add(stripeConnectedAccountId);
    const partial = await releasePendingPayoutsForAccount(stripeConnectedAccountId);
    total.released += partial.released;
    total.alreadyPaid += partial.alreadyPaid;
    total.pendingKyc += partial.pendingKyc;
    total.failed += partial.failed;
  }

  return total;
}
