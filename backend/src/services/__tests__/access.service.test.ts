import {
  COMMISSION_CENTS,
  FRANCHISE_MEALS,
  MAX_TIP_CENTS,
  computeCommissionCents,
  getEntitlements,
  isPremiumUser,
} from '../access.service';

describe('AccessService — droits et commission (offre de lancement 2027)', () => {
  const future = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  const past = new Date('2000-01-01');

  describe('computeCommissionCents', () => {
    it('ne prélève rien pendant la franchise des 10 premiers repas', () => {
      expect(computeCommissionCents(0)).toBe(0);
      expect(computeCommissionCents(9)).toBe(0);
    });

    it('prélève 1 € à partir du 11e repas', () => {
      expect(computeCommissionCents(FRANCHISE_MEALS)).toBe(COMMISSION_CENTS);
      expect(computeCommissionCents(42)).toBe(COMMISSION_CENTS);
    });

    it('tolère une valeur absente ou négative', () => {
      expect(computeCommissionCents(null)).toBe(0);
      expect(computeCommissionCents(-5)).toBe(0);
    });
  });

  describe('getEntitlements', () => {
    it("accorde les droits premium aux membres gratuits pendant l'offre de lancement", () => {
      const e = getEntitlements({ subscriptionType: 'FREE', launchGrantUntil: future });

      expect(e.isPremium).toBe(true);
      expect(e.hasLaunchGrant).toBe(true);
      expect(e.mealsPerWeek).toBe(3);
      expect(e.cancellationsPerMonth).toBe(12);
      expect(e.radiusKm).toBe(20);
      expect(e.canUseAdvancedFilters).toBe(true);
    });

    it("rend les droits gratuits une fois l'offre terminée", () => {
      const e = getEntitlements({ subscriptionType: 'FREE', launchGrantUntil: past });

      expect(e.isPremium).toBe(false);
      expect(e.hasLaunchGrant).toBe(false);
      expect(e.mealsPerWeek).toBe(1);
      expect(e.cancellationsPerMonth).toBe(4);
      expect(e.radiusKm).toBe(15);
      expect(e.canUseAdvancedFilters).toBe(false);
    });

    it("n'enlève jamais ses droits à un abonné payant", () => {
      const e = getEntitlements({ subscriptionType: 'PREMIUM_MONTHLY', launchGrantUntil: past });

      expect(e.isPremium).toBe(true);
      expect(e.isSubscriber).toBe(true);
    });

    it('expose le statut de membre fondateur et la franchise restante', () => {
      const e = getEntitlements({
        subscriptionType: 'FREE',
        launchGrantUntil: future,
        isFounder: true,
        founderNumber: 7,
        mealsServed: 4,
      });

      expect(e.isFounder).toBe(true);
      expect(e.founderNumber).toBe(7);
      expect(e.commissionCents).toBe(0);
      expect(e.franchiseMealsRemaining).toBe(6);
    });
  });

  describe('isPremiumUser', () => {
    it('reconnaît le premium payant et la gratuité de lancement', () => {
      expect(isPremiumUser({ subscriptionType: 'PREMIUM_MONTHLY' })).toBe(true);
      expect(isPremiumUser({ subscriptionType: 'FREE', launchGrantUntil: future })).toBe(true);
      expect(isPremiumUser({ subscriptionType: 'FREE', launchGrantUntil: past })).toBe(false);
      expect(isPremiumUser(null)).toBe(false);
    });
  });

  describe('constantes', () => {
    it('fige la commission à 1 € et le pourboire maximal à 3 €', () => {
      expect(COMMISSION_CENTS).toBe(100);
      expect(MAX_TIP_CENTS).toBe(300);
      expect(FRANCHISE_MEALS).toBe(10);
    });
  });
});
