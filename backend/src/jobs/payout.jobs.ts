import cron from 'node-cron';
import { releaseAllPendingPayouts } from '../services/payout.service';

/**
 * Job de sécurité : versement des nets restés en attente.
 *
 * Un cuisinier peut vendre jusqu'à 3 repas avant d'avoir finalisé son KYC ; les
 * fonds sont alors encaissés sur le compte plateforme. Le webhook `account.updated`
 * déclenche le rattrapage dès que le compte devient capable de recevoir, mais un
 * webhook peut être manqué : ce job repasse tous les jours à 03:30.
 */
export function setupPayoutJob(): void {
  cron.schedule('30 3 * * *', async () => {
    try {
      const result = await releaseAllPendingPayouts();
      if (result.released > 0 || result.failed > 0) {
        console.log('[Payout] Rattrapage quotidien:', result);
      }
    } catch (error) {
      console.error('[Payout] Job en échec:', (error as Error).message);
    }
  });
}
