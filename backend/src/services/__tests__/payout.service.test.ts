jest.mock('../../config/database', () => ({
  __esModule: true,
  default: {
    reservation: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    transaction: { updateMany: jest.fn() },
    user: { findMany: jest.fn() },
  },
}));

jest.mock('../stripe.service', () => ({
  __esModule: true,
  stripe: {
    paymentIntents: { retrieve: jest.fn() },
    transfers: { create: jest.fn() },
  },
  stripeService: { isConnectedAccountReady: jest.fn() },
}));

import prisma from '../../config/database';
import { stripe, stripeService } from '../stripe.service';
import {
  releasePayoutForReservation,
  releasePendingPayoutsForAccount,
} from '../payout.service';

const prismaMock = prisma as any;
const stripeMock = stripe as any;
const readyMock = stripeService.isConnectedAccountReady as jest.Mock;

function reservation(overrides: Record<string, any> = {}) {
  return {
    id: 'res_1',
    payoutTransferId: null,
    paymentStatus: 'PAID',
    payoutReady: false,
    payoutAmount: 3.67,
    stripePaymentIntentId: 'pi_1',
    meal: { cook: { id: 'cook_1', stripeConnectedAccountId: 'acct_1' } },
    ...overrides,
  };
}

describe('PayoutService — reversements (KYC par cuisinier)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    prismaMock.reservation.update.mockResolvedValue({});
    prismaMock.transaction.updateMany.mockResolvedValue({ count: 1 });
    stripeMock.paymentIntents.retrieve.mockResolvedValue({ latest_charge: 'ch_1' });
    stripeMock.transfers.create.mockResolvedValue({ id: 'tr_1' });
  });

  it('ne reverse rien quand le paiement était un destination charge', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue(reservation({ payoutReady: true }));

    const outcome = await releasePayoutForReservation('res_1');

    expect(outcome).toBe('already_paid');
    expect(stripeMock.transfers.create).not.toHaveBeenCalled();
    expect(prismaMock.reservation.update).toHaveBeenCalledWith({
      where: { id: 'res_1' },
      data: { paymentStatus: 'PAYOUT_DONE', payoutPendingReason: null },
    });
  });

  it('verse le net exact enregistré (commission et pourboire compris)', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue(reservation({ payoutAmount: 5.67 }));
    readyMock.mockResolvedValue(true);

    const outcome = await releasePayoutForReservation('res_1');

    expect(outcome).toBe('released');
    expect(stripeMock.transfers.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 567,
        currency: 'eur',
        destination: 'acct_1',
        source_transaction: 'ch_1',
        metadata: expect.objectContaining({ reservationId: 'res_1' }),
      })
    );
    expect(prismaMock.reservation.update).toHaveBeenCalledWith({
      where: { id: 'res_1' },
      data: {
        payoutTransferId: 'tr_1',
        paymentStatus: 'PAYOUT_DONE',
        payoutPendingReason: null,
      },
    });
  });

  it('laisse les fonds en attente quand le compte ne peut pas encore recevoir', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue(reservation());
    readyMock.mockResolvedValue(false);

    const outcome = await releasePayoutForReservation('res_1');

    expect(outcome).toBe('pending_kyc');
    expect(stripeMock.transfers.create).not.toHaveBeenCalled();
    expect(prismaMock.reservation.update).not.toHaveBeenCalled();
  });

  it('est idempotent : une réservation déjà versée n’est jamais repayée', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue(reservation({ payoutTransferId: 'tr_old' }));

    const outcome = await releasePayoutForReservation('res_1');

    expect(outcome).toBe('already_paid');
    expect(stripeMock.transfers.create).not.toHaveBeenCalled();
  });

  it('ne marque pas la réservation comme payée si le transfert échoue', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue(reservation());
    readyMock.mockResolvedValue(true);
    stripeMock.transfers.create.mockRejectedValue(new Error('insufficient funds'));

    const outcome = await releasePayoutForReservation('res_1');

    expect(outcome).toBe('failed');
    expect(prismaMock.reservation.update).not.toHaveBeenCalled();
  });

  it('verse en lot tous les nets en attente d’un compte devenu vérifié', async () => {
    readyMock.mockResolvedValue(true);
    prismaMock.reservation.findMany.mockResolvedValue([{ id: 'res_1' }, { id: 'res_2' }]);
    prismaMock.reservation.findUnique
      .mockResolvedValueOnce(reservation({ id: 'res_1' }))
      .mockResolvedValueOnce(reservation({ id: 'res_2', payoutTransferId: 'tr_2' }));

    const result = await releasePendingPayoutsForAccount('acct_1');

    expect(result).toEqual({ released: 1, alreadyPaid: 1, pendingKyc: 0, failed: 0 });
    expect(prismaMock.reservation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          paymentStatus: 'PAID',
          payoutTransferId: null,
          meal: { cook: { stripeConnectedAccountId: 'acct_1' } },
        }),
      })
    );
  });
});
