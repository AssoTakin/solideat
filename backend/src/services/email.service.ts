import * as nodemailer from 'nodemailer';
import axios from 'axios';
import { frontendBaseUrl } from '../utils/email';

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private fromEmail: string;

  constructor() {
    this.fromEmail = process.env.EMAIL_FROM || 'noreply@solid-eat.com';

    const host = process.env.SMTP_HOST;
    const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS || process.env.RESEND_API_KEY;

    // Détecter si on doit utiliser l'API HTTP Resend au lieu du SMTP classique
    const isResendAPI = pass?.startsWith('re_') || host === 'smtp.resend.com' || !!process.env.RESEND_API_KEY;

    if (host && user && pass && !isResendAPI) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user,
          pass,
        },
      });
    } else if (isResendAPI && pass) {
      console.log("📨 Utilisation de l'API HTTP Resend pour l'envoi de mails.");
    } else {
      console.warn("⚠️ SMTP non configuré. L'envoi d'e-mails réels sera désactivé.");
    }
  }

  /**
   * Envoie un e-mail via l'API HTTP de Resend ou le transporteur SMTP configuré
   */
  private async sendMail(to: string, subject: string, html: string, text: string, silent = true): Promise<void> {
    const pass = process.env.SMTP_PASS || process.env.RESEND_API_KEY;
    const host = process.env.SMTP_HOST;
    const isResend = pass?.startsWith('re_') || host === 'smtp.resend.com' || !!process.env.RESEND_API_KEY;

    // 1. Envoi via l'API HTTP HTTPS (Port 443) si c'est Resend
    if (isResend && pass) {
      try {
        await axios.post(
          'https://api.resend.com/emails',
          {
            from: this.fromEmail,
            to,
            subject,
            html,
            text,
          },
          {
            headers: {
              'Authorization': `Bearer ${pass}`,
              'Content-Type': 'application/json',
            },
          }
        );
        console.log(`✅ E-mail envoyé avec succès via l'API Resend à ${to}`);
        return;
      } catch (error: any) {
        const resData = error.response?.data;
        const errorDetail = resData ? JSON.stringify(resData) : (error.message || error);
        const errorMsg = `Échec de l'envoi de l'e-mail via l'API Resend à ${to} : ${errorDetail}`;
        console.error(errorMsg);
        if (!silent) {
          throw new Error(errorMsg);
        }
        return;
      }
    }

    // 2. Envoi via SMTP classique (Nodemailer)
    if (!this.transporter) {
      console.warn(`[Email non envoyé - SMTP non configuré] À : ${to} | Sujet : ${subject}`);
      if (!silent) {
        throw new Error("Service d'envoi d'e-mail non configuré (SMTP_HOST, SMTP_USER ou SMTP_PASS manquant dans Railway).");
      }
      return;
    }

    const mailOptions = {
      from: this.fromEmail,
      to,
      subject,
      text,
      html,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ E-mail envoyé avec succès via SMTP à ${to}`);
    } catch (error: any) {
      const errorMsg = `Échec de l'envoi de l'e-mail via SMTP à ${to} : ${error.message || error}`;
      console.error(errorMsg);
      if (!silent) {
        throw new Error(errorMsg);
      }
    }
  }

  /**
   * Envoie un email de vérification
   */
  async sendVerificationEmail(to: string, token: string): Promise<void> {
    const verificationUrl = `${frontendBaseUrl()}/verify?token=${token}`;

    const subject = 'Vérifiez votre email - SOLID\'EAT';
    const html = `
      <h1>Bienvenue sur SOLID'EAT !</h1>
      <p>Merci de vous être inscrit. Veuillez vérifier votre adresse email en cliquant sur le lien ci-dessous :</p>
      <p><a href="${verificationUrl}">Vérifier mon email</a></p>
      <p>Ce lien est valide pendant 24 heures.</p>
      <p>Si vous n'avez pas créé de compte, ignorez cet email.</p>
    `;
    const text = `Bienvenue sur SOLID'EAT ! Vérifiez votre email : ${verificationUrl}`;

    await this.sendMail(to, subject, html, text, false);
  }

  /**
   * Renvoie un email de vérification
   */
  async resendVerificationEmail(to: string, token: string): Promise<void> {
    return this.sendVerificationEmail(to, token);
  }

  /**
   * Envoie un email de notification générique (US-038)
   */
  async sendNotificationEmail(to: string, title: string, message: string, link?: string): Promise<void> {
    const actionUrl = link
      ? (link.startsWith('http') ? link : `${frontendBaseUrl()}${link}`)
      : `${frontendBaseUrl()}/notifications`;

    const subject = `${title} - SOLID'EAT`;
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2C3E50; max-width: 600px; margin: 0 auto; border: 1px solid #ECF0F1; border-radius: 8px; padding: 20px;">
        <h1 style="color: #FF6B35; font-size: 24px; margin-top: 0;">SOLID'EAT</h1>
        <h2 style="font-size: 18px; border-bottom: 2px solid #FF6B35; padding-bottom: 8px;">${title}</h2>
        <p style="font-size: 16px;">${message}</p>
        <p style="margin-top: 24px;">
          <a href="${actionUrl}" style="background-color: #FF6B35; color: #FFFFFF; text-decoration: none; padding: 10px 20px; border-radius: 6px; font-weight: bold; display: inline-block;">Voir sur SOLID'EAT</a>
        </p>
        <hr style="border: none; border-top: 1px solid #ECF0F1; margin-top: 30px;" />
        <p style="font-size: 12px; color: #7F8C8D; text-align: center; margin-bottom: 0;">
          Vous recevez cet e-mail suite à une activité sur votre compte SOLID'EAT.<br/>
          Vous pouvez ajuster vos préférences de notification depuis votre profil.
        </p>
      </div>
    `;
    const text = `${title} : ${message}\n\nPour voir les détails, rendez-vous à l'adresse suivante : ${actionUrl}`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour les bonus donateurs reçus
   */
  async sendBonusDonorEmail(to: string, count: number): Promise<void> {
    const subject = `Vous avez reçu ${count} bonus donateur${count > 1 ? 's' : ''} - SOLID'EAT`;
    const html = `
      <h1>Félicitations !</h1>
      <p>Vous avez reçu ${count} bonus donateur${count > 1 ? 's' : ''} pour votre contribution à la lutte contre le gaspillage alimentaire.</p>
      <p>Ces bonus sont valables pendant 2 semaines. Utilisez-les pour réserver des repas sans en proposer en retour.</p>
      <p><a href="${frontendBaseUrl()}/dashboard">Voir mes bonus</a></p>
    `;
    const text = `Vous avez reçu ${count} bonus donateur${count > 1 ? 's' : ''}. Valables 2 semaines.`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un bonus donateur reçu par transfert
   */
  async sendBonusDonorReceivedEmail(to: string, senderName: string): Promise<void> {
    const subject = 'Vous avez reçu un bonus donateur - SOLID\'EAT';
    const html = `
      <h1>Bonus donateur reçu !</h1>
      <p>${senderName} vous a transféré un bonus donateur.</p>
      <p>Ce bonus est valable pendant 2 semaines. Utilisez-le pour réserver des repas sans en proposer en retour.</p>
      <p><a href="${frontendBaseUrl()}/dashboard">Voir mes bonus</a></p>
    `;
    const text = `${senderName} vous a transféré un bonus donateur. Valable 2 semaines.`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un bonus donateur expirant
   */
  async sendBonusDonorExpiringEmail(to: string, daysLeft: number): Promise<void> {
    const subject = `Votre bonus donateur expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''} - SOLID'EAT`;
    const html = `
      <h1>Rappel : Bonus donateur expirant</h1>
      <p>Votre bonus donateur expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}.</p>
      <p>Utilisez-le rapidement pour réserver un repas sans en proposer en retour !</p>
      <p><a href="${frontendBaseUrl()}/dashboard">Voir mes bonus</a></p>
    `;
    const text = `Votre bonus donateur expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}. Utilisez-le rapidement !`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email de réinitialisation de mot de passe
   */
  async sendPasswordResetEmail(to: string, token: string): Promise<void> {
    const resetUrl = `${frontendBaseUrl()}/auth/reset-password?token=${token}`;

    const subject = 'Réinitialisation de votre mot de passe - SOLID\'EAT';
    const html = `
      <h1>Réinitialisation de votre mot de passe</h1>
      <p>Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le lien ci-dessous :</p>
      <p><a href="${resetUrl}">Réinitialiser mon mot de passe</a></p>
      <p>Ce lien est valide pendant 1 heure.</p>
      <p>Si vous n'avez pas demandé cette réinitialisation, ignorez cet email. Votre mot de passe ne sera pas modifié.</p>
    `;
    const text = `Réinitialisation de votre mot de passe : ${resetUrl}`;

    await this.sendMail(to, subject, html, text, false);
  }

  /**
   * Envoie un email pour un badge obtenu
   */
  async sendBadgeEarnedEmail(to: string, badgeName: string): Promise<void> {
    const subject = `Nouveau badge obtenu : ${badgeName} - SOLID'EAT`;
    const html = `
      <h1>Félicitations !</h1>
      <p>Vous avez obtenu le badge "${badgeName}" !</p>
      <p>Continuez ainsi pour obtenir d'autres badges.</p>
      <p><a href="${frontendBaseUrl()}/dashboard">Voir mes badges</a></p>
    `;
    const text = `Vous avez obtenu le badge "${badgeName}" !`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un abonnement annulé
   */
  async sendSubscriptionCancelledEmail(to: string, endDate: Date | null): Promise<void> {
    const dateStr = endDate ? endDate.toLocaleDateString('fr-FR') : 'fin de la période';
    const subject = 'Abonnement annulé - SOLID\'EAT';
    const html = `
      <h1>Abonnement annulé</h1>
      <p>Votre abonnement premium a été annulé.</p>
      <p>Il restera actif jusqu'au ${dateStr}.</p>
      <p>Vous serez rétrogradé en membre gratuit après cette date.</p>
      <p><a href="${frontendBaseUrl()}/subscriptions">Gérer mon abonnement</a></p>
    `;
    const text = `Votre abonnement premium a été annulé. Il restera actif jusqu'au ${dateStr}.`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un abonnement expirant
   */
  async sendSubscriptionExpiringEmail(to: string, daysLeft: number): Promise<void> {
    const subject = `Votre abonnement expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''} - SOLID'EAT`;
    const html = `
      <h1>Rappel : Abonnement expirant</h1>
      <p>Votre abonnement premium expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}.</p>
      <p>Il sera renouvelé automatiquement si votre carte de paiement est valide.</p>
      <p><a href="${frontendBaseUrl()}/subscriptions">Gérer mon abonnement</a></p>
    `;
    const text = `Votre abonnement premium expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}. Il sera renouvelé automatiquement si votre carte est valide.`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un abonnement expiré
   */
  async sendSubscriptionExpiredEmail(to: string): Promise<void> {
    const subject = 'Votre abonnement a expiré - SOLID\'EAT';
    const html = `
      <h1>Abonnement expiré</h1>
      <p>Votre abonnement premium a expiré.</p>
      <p>Vous êtes maintenant membre gratuit. Vous pouvez souscrire à un nouvel abonnement à tout moment.</p>
      <p><a href="${frontendBaseUrl()}/subscriptions">Souscrire à un abonnement</a></p>
    `;
    const text = 'Votre abonnement premium a expiré. Vous êtes maintenant membre gratuit.';

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un abonnement créé
   */
  async sendSubscriptionCreatedEmail(to: string, planType: string): Promise<void> {
    const planName = planType.replace('PREMIUM_', '').toLowerCase();
    const planDisplayName = {
      weekly: 'Hebdomadaire',
      monthly: 'Mensuel',
      yearly: 'Annuel',
    }[planName] || planName;

    const subject = 'Abonnement créé avec succès - SOLID\'EAT';
    const html = `
      <h1>Bienvenue dans Premium !</h1>
      <p>Votre abonnement premium ${planDisplayName} a été activé avec succès.</p>
      <p>Vous avez maintenant accès à toutes les fonctionnalités premium :</p>
      <ul>
        <li>3 repas réservés par semaine</li>
        <li>3 repas proposés par semaine</li>
        <li>Accès à "Sauvez-les"</li>
        <li>Filtres de recherche avancés</li>
        <li>Statistiques d'impact environnemental</li>
        <li>Masquer votre numéro de téléphone</li>
      </ul>
      <p><a href="${frontendBaseUrl()}/dashboard">Accéder à mon tableau de bord</a></p>
    `;
    const text = `Votre abonnement premium ${planDisplayName} a été activé avec succès.`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un abonnement réactivé
   */
  async sendSubscriptionReactivatedEmail(to: string): Promise<void> {
    const subject = 'Abonnement réactivé - SOLID\'EAT';
    const html = `
      <h1>Abonnement réactivé</h1>
      <p>Votre abonnement premium a été réactivé avec succès.</p>
      <p>Il se renouvellera normalement à la fin de la période en cours.</p>
      <p><a href="${frontendBaseUrl()}/subscriptions">Gérer mon abonnement</a></p>
    `;
    const text = 'Votre abonnement premium a été réactivé avec succès. Il se renouvellera normalement.';

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email pour un échec de paiement d'abonnement
   */
  async sendSubscriptionPaymentFailedEmail(to: string): Promise<void> {
    const subject = 'Échec de paiement - SOLID\'EAT';
    const html = `
      <h1>Échec de paiement</h1>
      <p>Le paiement de votre abonnement premium a échoué.</p>
      <p>Veuillez mettre à jour votre méthode de paiement pour continuer à profiter de votre abonnement premium.</p>
      <p><a href="${frontendBaseUrl()}/subscriptions">Mettre à jour ma méthode de paiement</a></p>
      <p>Si vous ne mettez pas à jour votre méthode de paiement, votre abonnement sera suspendu.</p>
    `;
    const text = 'Le paiement de votre abonnement premium a échoué. Veuillez mettre à jour votre méthode de paiement.';

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Envoie un email de rappel KYC au cuisinier après une vente sans compte Connect prêt.
   */
  async sendCookKycReminderEmail(to: string, mealName: string, soldCount: number, remainingCount: number): Promise<void> {
    const onboardingUrl = `${frontendBaseUrl()}/connect-vendeur`;
    const isLastWarning = remainingCount <= 0;

    const subject = isLastWarning
      ? 'Action requise : limite de ventes atteinte - SOLID\'EAT'
      : `Rappel : finalisez votre KYC pour recevoir vos reversements - SOLID'EAT`;

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2C3E50; max-width: 600px; margin: 0 auto; border: 1px solid #ECF0F1; border-radius: 8px; padding: 20px;">
        <h1 style="color: #FF6B35; font-size: 24px; margin-top: 0;">SOLID'EAT</h1>
        <h2 style="font-size: 18px; border-bottom: 2px solid #FF6B35; padding-bottom: 8px;">${isLastWarning ? 'Limite technique atteinte' : 'Paiement reçu – action requise'}</h2>
        <p style="font-size: 16px;">Bravo, votre repas <strong>"${mealName}"</strong> vient d'être vendu (5€).</p>
        <p style="font-size: 16px;">
          ${isLastWarning
            ? 'Vous avez atteint la limite de <strong>3 repas vendus</strong> sans avoir finalisé votre inscription Stripe Connect. Vous ne pourrez plus mettre de repas en vente tant que votre KYC ne sera pas terminé.'
            : `Pour l'instant, le reversement de votre revenu est en attente car votre vérification Stripe Connect (KYC) n'est pas finalisée. Vous pouvez encore vendre <strong>${remainingCount} repas${remainingCount > 1 ? 's' : ''}</strong> avant d'atteindre la limite technique.`}
        </p>
        <p style="margin-top: 24px; text-align: center;">
          <a href="${onboardingUrl}" style="background-color: #FF6B35; color: #FFFFFF; text-decoration: none; padding: 14px 24px; border-radius: 6px; font-weight: bold; display: inline-block;">Finaliser mon inscription Stripe</a>
        </p>
        <p style="font-size: 14px; color: #7F8C8D; margin-top: 24px;">Cette vérification est obligatoire pour recevoir automatiquement vos reversements sur votre compte bancaire.</p>
        <hr style="border: none; border-top: 1px solid #ECF0F1; margin-top: 30px;" />
        <p style="font-size: 12px; color: #7F8C8D; text-align: center; margin-bottom: 0;">
          Vous recevez cet e-mail suite à une activité sur votre compte SOLID'EAT.
        </p>
      </div>
    `;

    const text = isLastWarning
      ? `Limite atteinte. Finalisez votre inscription Stripe Connect : ${onboardingUrl}`
      : `Paiement reçu pour "${mealName}" (${soldCount} repas vendu${soldCount > 1 ? 's' : ''}). Finalisez votre KYC Stripe pour recevoir vos reversements : ${onboardingUrl}`;

    await this.sendMail(to, subject, html, text, true);
  }

  /**
   * Relance KYC planifiée pour un cuisinier qui a créé son compte Stripe Connect
   * mais n'a jamais terminé l'onboarding (souvent avant même la première vente).
   * Distincte de `sendCookKycReminderEmail`, qui part après une vente.
   *
   * @param stage 1 = relance à J+3, 2 = dernier rappel à J+7
   */
  async sendCookKycNudgeEmail(to: string, firstName: string, stage: 1 | 2): Promise<void> {
    const onboardingUrl = `${frontendBaseUrl()}/connect-vendeur`;
    const isLast = stage >= 2;

    const subject = isLast
      ? 'Dernier rappel : votre compte vendeur SOLID\'EAT attend votre vérification'
      : 'Votre compte vendeur SOLID\'EAT n\'est pas encore actif';

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2C3E50; max-width: 600px; margin: 0 auto; border: 1px solid #ECF0F1; border-radius: 8px; padding: 20px;">
        <h1 style="color: #FF6B35; font-size: 24px; margin-top: 0;">SOLID'EAT</h1>
        <h2 style="font-size: 18px; border-bottom: 2px solid #FF6B35; padding-bottom: 8px;">
          ${isLast ? 'Votre vérification est incomplète' : 'Il reste une étape'}
        </h2>
        <p style="font-size: 16px;">Bonjour ${firstName},</p>
        <p style="font-size: 16px;">
          ${
            isLast
              ? 'Vous avez commencé votre inscription vendeur il y a une semaine, mais la vérification d\'identité (KYC) n\'est toujours pas terminée. Vos repas peuvent être publiés, mais <strong>les reversements restent bloqués chez Stripe</strong> tant que cette étape n\'est pas faite.'
              : 'Vous avez commencé votre inscription vendeur, mais la vérification d\'identité (KYC) n\'est pas terminée. Ce n\'est pas bloquant pour publier vos repas, mais <strong>vous ne serez pas reversé</strong> avant la validation de votre compte.'
          }
        </p>
        <p style="font-size: 16px;">
          Rappel de la règle : sans vérification finalisée, vous pouvez vendre jusqu'à
          <strong>3 repas payants</strong>. Au-delà, la publication de nouveaux repas payants est bloquée
          jusqu'à ce que Stripe valide votre compte.
        </p>
        <p style="margin-top: 24px; text-align: center;">
          <a href="${onboardingUrl}" style="background-color: #FF6B35; color: #FFFFFF; text-decoration: none; padding: 14px 24px; border-radius: 6px; font-weight: bold; display: inline-block;">
            Finaliser ma vérification
          </a>
        </p>
        <p style="font-size: 14px; color: #7F8C8D; margin-top: 24px;">
          Prévoyez une pièce d'identité et votre IBAN. L'opération prend quelques minutes ;
          la validation par Stripe peut demander quelques heures.
        </p>
        <hr style="border: none; border-top: 1px solid #ECF0F1; margin-top: 30px;" />
        <p style="font-size: 12px; color: #7F8C8D; text-align: center; margin-bottom: 0;">
          Vous recevez cet e-mail car un compte vendeur a été créé sur SOLID'EAT.
        </p>
      </div>
    `;

    const text = isLast
      ? `Bonjour ${firstName}, votre vérification Stripe n'est pas terminée. Sans elle, vos reversements restent bloqués et vous ne pouvez pas vendre plus de 3 repas. Finalisez ici : ${onboardingUrl}`
      : `Bonjour ${firstName}, il reste une étape pour activer vos reversements SOLID'EAT. Finalisez votre vérification Stripe : ${onboardingUrl}`;

    await this.sendMail(to, subject, html, text, true);
  }
}

export const emailService = new EmailService();
