import cron from 'node-cron';
import { extendEligibleLaunchGrants } from '../services/launch.service';

/**
 * Job : prolongation de la gratuité premium (+6 mois) des membres ayant publié
 * au moins un repas dans les 60 jours suivant leur inscription.
 * Exécuté quotidiennement à 04:00.
 * Voir docs/pm/OFFRE_LANCEMENT_2027.md (variante C).
 */
export function setupLaunchGrantJob(): void {
  cron.schedule('0 4 * * *', async () => {
    try {
      await extendEligibleLaunchGrants();
    } catch {
      // Erreur silencieuse — le job sera réexécuté le lendemain.
    }
  });
}
