import cron from 'node-cron';
import { sendPendingKycReminders } from '../services/kyc-reminder.service';

/**
 * Job : relances KYC planifiées (J+3 puis J+7) pour les cuisiniers ayant créé un
 * compte Stripe Connect sans terminer l'onboarding — y compris ceux qui n'ont
 * jamais vendu, que l'e-mail post-achat ne couvre pas.
 * Exécuté quotidiennement à 04:15, après le rattrapage des reversements (03:30).
 */
export function setupKycReminderJob(): void {
  cron.schedule('15 4 * * *', async () => {
    try {
      const result = await sendPendingKycReminders();
      if (result.sent > 0 || result.resynced > 0) {
        console.log('[KYC] Relances:', result);
      }
    } catch (error) {
      // Erreur silencieuse — le job sera réexécuté le lendemain.
      console.error('[KYC] Job en échec:', (error as Error).message);
    }
  });
}
