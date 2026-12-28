import * as webpush from 'web-push';
import prisma from '../config/database';
import { getEntitlements } from './access.service';

// Configuration Web Push.
//
// Les clés sont lues à chaque appel, jamais figées à l'import : une paire
// générée au démarrage (dev) ou injectée tardivement (Railway) doit être prise
// en compte, sinon le serveur signe avec une clé que le navigateur ne connaît
// pas et les abonnements existants deviennent silencieusement morts.
const DEFAULT_VAPID_SUBJECT = 'mailto:contact@solid-eat.com';

function vapidConfig() {
  return {
    publicKey: process.env.VAPID_PUBLIC_KEY || '',
    privateKey: process.env.VAPID_PRIVATE_KEY || '',
    subject: process.env.VAPID_SUBJECT || DEFAULT_VAPID_SUBJECT,
  };
}

let vapidConfigured = false;

/**
 * Configure web-push à la première utilisation réussie.
 * Ne lève jamais : une paire invalide doit dégrader le push, pas tuer l'API.
 */
function ensureVapid(): boolean {
  const { publicKey, privateKey, subject } = vapidConfig();
  if (!publicKey || !privateKey) return false;
  if (!vapidConfigured) {
    try {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      vapidConfigured = true;
    } catch (error) {
      console.error('[Push] Clés VAPID invalides, push désactivé:', (error as Error).message);
      return false;
    }
  }
  return true;
}

if (!ensureVapid()) {
  console.warn('⚠️ Clés VAPID non configurées. Les notifications push réelles seront inactives.');
}

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export class PushNotificationService {
  /**
   * Retourne la clé publique VAPID configurée
   */
  getPublicKey(): string {
    return vapidConfig().publicKey;
  }

  /**
   * Enregistre une subscription push pour un utilisateur (US-038)
   */
  async registerSubscription(userId: string, subscription: PushSubscription): Promise<void> {
    // Vérifier si l'abonnement existe déjà
    const existing = await prisma.pushSubscription.findUnique({
      where: { endpoint: subscription.endpoint },
    });

    if (existing) {
      if (existing.userId !== userId) {
        // Mettre à jour l'utilisateur si l'abonnement appartenait à quelqu'un d'autre
        await prisma.pushSubscription.update({
          where: { id: existing.id },
          data: { userId },
        });
      }
      return;
    }

    // Créer l'abonnement
    await prisma.pushSubscription.create({
      data: {
        userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
    });
  }

  /**
   * Désenregistre une subscription push
   */
  async unregisterSubscription(endpoint: string): Promise<void> {
    try {
      await prisma.pushSubscription.delete({
        where: { endpoint },
      });
    } catch (error) {
      // Ignorer si déjà supprimé
    }
  }

  /**
   * Envoie une notification push à un utilisateur
   */
  async sendPushNotification(userId: string, payload: {
    title: string;
    message: string;
    icon?: string;
    badge?: string;
    data?: any;
    link?: string;
  }): Promise<void> {
    // Si les clés ne sont pas configurées (ou invalides), on ne fait rien
    if (!ensureVapid()) {
      return;
    }

    // Récupérer les souscriptions de l'utilisateur
    const subscriptions = await prisma.pushSubscription.findMany({
      where: { userId },
    });

    if (subscriptions.length === 0) {
      return;
    }

    // Préparer le payload
    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.message,
      icon: payload.icon || '/icon-192x192.png',
      badge: payload.badge || '/badge-72x72.png',
      data: {
        ...payload.data,
        link: payload.link,
      },
    });

    // Envoyer à toutes les souscriptions actives
    const sendPromises = subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          notificationPayload
        );
      } catch (error: any) {
        // Si la souscription est obsolète (410 Gone ou 404 Not Found), on la supprime de la base
        if (error.statusCode === 410 || error.statusCode === 404) {
          await this.unregisterSubscription(sub.endpoint);
        }
      }
    });

    await Promise.all(sendPromises);
  }

  /**
   * Envoie une notification push pour un nouveau repas "Sauvez-les" (priorité premium)
   */
  async sendSaveThemNotification(userId: string, meal: any): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { subscriptionType: true, launchGrantUntil: true },
    });

    // Seuls les membres disposant des droits premium reçoivent les notifications "Sauvez-les"
    if (!user || !getEntitlements(user).isPremium) {
      return;
    }

    await this.sendPushNotification(userId, {
      title: 'Nouveau repas à sauver !',
      message: `${meal.name} est disponible dans "Sauvez-les"`,
      icon: meal.photo,
      data: {
        type: 'SAVE_THEM',
        mealId: meal.id,
      },
      link: `/meals/${meal.id}`,
    });
  }

  /**
   * Envoie une notification push pour une nouvelle réservation
   */
  async sendReservationNotification(userId: string, reservation: any): Promise<void> {
    await this.sendPushNotification(userId, {
      title: 'Nouvelle réservation',
      message: `${reservation.user.username} a réservé votre repas "${reservation.meal.name}"`,
      data: {
        type: 'RESERVATION',
        reservationId: reservation.id,
        mealId: reservation.meal.id,
      },
      link: `/reservations/${reservation.id}`,
    });
  }

  /**
   * Envoie une notification push pour un rappel de récupération
   */
  async sendPickupReminderNotification(userId: string, meal: any): Promise<void> {
    await this.sendPushNotification(userId, {
      title: 'Rappel : Récupération de repas',
      message: `N'oubliez pas de récupérer "${meal.name}" à ${meal.pickupAddress}`,
      data: {
        type: 'PICKUP_REMINDER',
        mealId: meal.id,
      },
      link: `/meals/${meal.id}`,
    });
  }

  /**
   * Envoie une notification push pour un nouveau message
   */
  async sendMessageNotification(userId: string, message: any): Promise<void> {
    await this.sendPushNotification(userId, {
      title: `Nouveau message de ${message.sender?.username || 'Un membre'}`,
      message: message.content.length > 80 ? `${message.content.substring(0, 77)}...` : message.content,
      data: {
        type: 'MESSAGE',
        messageId: message.id,
        mealId: message.mealId,
      },
      link: `/messages/${message.mealId}`,
    });
  }

  /**
   * Envoie une notification push pour un rappel d'avis obligatoire
   */
  async sendReviewReminderNotification(userId: string, meal: any): Promise<void> {
    await this.sendPushNotification(userId, {
      title: 'Avis obligatoire',
      message: `N'oubliez pas de laisser un avis sur le repas "${meal.name}" pour maintenir votre compte actif.`,
      data: {
        type: 'REVIEW_REMINDER',
        mealId: meal.id,
      },
      link: `/meals/${meal.id}/review`,
    });
  }
}

export const pushNotificationService = new PushNotificationService();
