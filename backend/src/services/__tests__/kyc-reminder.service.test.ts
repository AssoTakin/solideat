jest.mock('../../config/database', () => ({
  __esModule: true,
  default: {
    user: { findMany: jest.fn(), update: jest.fn() },
  },
}));

jest.mock('../email.service', () => ({
  __esModule: true,
  emailService: { sendCookKycNudgeEmail: jest.fn() },
}));

jest.mock('../notification.service', () => ({
  __esModule: true,
  notificationService: { createNotification: jest.fn() },
}));

jest.mock('../stripe.service', () => ({
  __esModule: true,
  stripeService: { getConnectedAccountReadiness: jest.fn() },
}));

import prisma from '../../config/database';
import { emailService } from '../email.service';
import { notificationService } from '../notification.service';
import { stripeService } from '../stripe.service';
import {
  getDueReminderStage,
  sendPendingKycReminders,
  KYC_NUDGE_FIRST_DELAY_DAYS,
  KYC_NUDGE_LAST_DELAY_DAYS,
  KYC_NUDGE_MAX_AGE_DAYS,
} from '../kyc-reminder.service';

const prismaMock = prisma as any;
const emailMock = emailService.sendCookKycNudgeEmail as jest.Mock;
const notifMock = notificationService.createNotification as jest.Mock;
const readinessMock = stripeService.getConnectedAccountReadiness as jest.Mock;

const NOW = new Date('2026-12-28T04:15:00.000Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000);

function cook(overrides: Record<string, any> = {}) {
  return {
    id: 'user_1',
    email: 'cook@example.com',
    firstName: 'Awa',
    stripeConnectedAccountId: 'acct_test_1',
    stripeConnectAccountCreatedAt: daysAgo(4),
    kycReminderStage: 0,
    createdAt: daysAgo(30),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.user.update.mockResolvedValue({});
  emailMock.mockResolvedValue(undefined);
  notifMock.mockResolvedValue({});
  readinessMock.mockResolvedValue(false);
});

describe('getDueReminderStage', () => {
  it('ne relance pas avant J+3', () => {
    expect(getDueReminderStage(KYC_NUDGE_FIRST_DELAY_DAYS - 0.5, 0)).toBe(0);
  });

  it('relance à J+3 (palier 1)', () => {
    expect(getDueReminderStage(KYC_NUDGE_FIRST_DELAY_DAYS, 0)).toBe(1);
  });

  it('passe au palier 2 à J+7 si le palier 1 est déjà parti', () => {
    expect(getDueReminderStage(KYC_NUDGE_LAST_DELAY_DAYS, 1)).toBe(2);
  });

  it('envoie directement le palier 2 si le compte est ancien et vierge de relance', () => {
    expect(getDueReminderStage(10, 0)).toBe(2);
  });

  it('n envoie jamais deux fois le même palier', () => {
    expect(getDueReminderStage(4, 1)).toBe(0);
    expect(getDueReminderStage(20, 2)).toBe(0);
  });

  it('abandonne les comptes plus vieux que KYC_NUDGE_MAX_AGE_DAYS', () => {
    expect(getDueReminderStage(KYC_NUDGE_MAX_AGE_DAYS + 1, 0)).toBe(0);
    expect(getDueReminderStage(KYC_NUDGE_MAX_AGE_DAYS, 0)).toBe(2);
  });
});

describe('sendPendingKycReminders', () => {
  it('envoie la relance J+3 et marque le palier', async () => {
    prismaMock.user.findMany.mockResolvedValue([cook()]);

    const result = await sendPendingKycReminders(NOW);

    expect(emailMock).toHaveBeenCalledWith('cook@example.com', 'Awa', 1);
    expect(notifMock).toHaveBeenCalled();
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'user_1' },
      data: { kycReminderStage: 1 },
    });
    expect(result).toEqual({ sent: 1, resynced: 0, skipped: 0 });
  });

  it('resynchronise au lieu de relancer quand le compte est en fait prêt', async () => {
    prismaMock.user.findMany.mockResolvedValue([cook({ kycReminderStage: 1 })]);
    readinessMock.mockResolvedValue(true);

    const result = await sendPendingKycReminders(NOW);

    expect(emailMock).not.toHaveBeenCalled();
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'user_1' },
      data: {
        stripeConnectOnboardingComplete: true,
        paidMealsPayoutBlocked: false,
        paidMealsSoldBeforePayoutReady: 0,
        kycReminderStage: 0,
      },
    });
    expect(result).toEqual({ sent: 0, resynced: 1, skipped: 0 });
  });

  it('ne relance pas quand Stripe est injoignable (état inconnu)', async () => {
    prismaMock.user.findMany.mockResolvedValue([cook()]);
    readinessMock.mockResolvedValue(null);

    const result = await sendPendingKycReminders(NOW);

    expect(emailMock).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: 0, resynced: 0, skipped: 1 });
  });

  it('ne marque pas le palier si l e-mail échoue (relance rejouée le lendemain)', async () => {
    prismaMock.user.findMany.mockResolvedValue([cook()]);
    emailMock.mockRejectedValue(new Error('SMTP down'));

    const result = await sendPendingKycReminders(NOW);

    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: 0, resynced: 0, skipped: 1 });
  });

  it('ignore un compte trop récent sans rien envoyer', async () => {
    prismaMock.user.findMany.mockResolvedValue([cook({ stripeConnectAccountCreatedAt: daysAgo(1) })]);

    const result = await sendPendingKycReminders(NOW);

    expect(emailMock).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: 0, resynced: 0, skipped: 1 });
  });
});
