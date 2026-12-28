import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import webpush from 'web-push';
import { PrismaClient } from '@prisma/client';
import redis from './config/redis';
import {
  setupMealExpirationJob,
  setupAntiGaspiJob,
  setupReviewReminderJob,
} from './jobs/meal.jobs';
import { setupBonusExpirationJob } from './jobs/bonus.jobs';
import { setupSubscriptionRenewalJob } from './jobs/subscription.jobs';
import { setupLaunchGrantJob } from './jobs/launch.jobs';
import { setupPayoutJob } from './jobs/payout.jobs';
import { setupKycReminderJob } from './jobs/kyc.jobs';
import { buildAllowedOrigins, buildCorsOptions } from './config/cors';
import { setupSanctionCheckJob } from './jobs/sanction.jobs';
import { setupSecurityAuditJob } from './jobs/security.jobs';

// Charger les variables d'environnement
dotenv.config();

// Clés VAPID.
//
// En production elles DOIVENT venir de l'environnement (Railway). Les générer au
// démarrage produirait une nouvelle paire à chaque redéploiement : tous les
// abonnements push déjà enregistrés deviendraient silencieusement morts.
// En développement, la paire est générée une fois puis écrite dans .env.
const isProduction = process.env.NODE_ENV === 'production';

if (!isProduction && (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY)) {
  console.log('🔑 Génération des clés VAPID locales pour le développement...');
  const keys = webpush.generateVAPIDKeys();
  process.env.VAPID_PUBLIC_KEY = keys.publicKey;
  process.env.VAPID_PRIVATE_KEY = keys.privateKey;

  try {
    const envPath = path.resolve(__dirname, '../.env');
    if (fs.existsSync(envPath)) {
      let envContent = fs.readFileSync(envPath, 'utf-8');
      envContent = envContent
        .split('\n')
        .filter(
          (line) => !line.startsWith('VAPID_PUBLIC_KEY=') && !line.startsWith('VAPID_PRIVATE_KEY=')
        )
        .join('\n');
      envContent += `\nVAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}\n`;
      fs.writeFileSync(envPath, envContent, 'utf-8');
      console.log('✅ Clés VAPID enregistrées dans .env');
    }
  } catch (error: any) {
    console.warn("⚠️ Échec de l'écriture des clés VAPID dans .env :", error.message);
  }
} else if (isProduction && (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY)) {
  console.error(
    '❌ VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY absentes en production : ' +
      'les notifications push sont désactivées (aucune paire ne sera générée automatiquement).'
  );
}

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

// Liste blanche CORS : origines déclarées (FRONTEND_URL, CORS_EXTRA_ORIGINS) et
// préversions Vercel du projet. Voir src/config/cors.ts.
const allowedOrigins = buildAllowedOrigins();

// Middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://js.stripe.com'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https://api.solid-eat.com', 'https://*.solid-eat.com', 'https://api.stripe.com'],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: [],
        frameSrc: ['https://js.stripe.com', 'https://hooks.stripe.com'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(cors(buildCorsOptions(allowedOrigins)));

// Ajouter les headers de sécurité manquants
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
// IMPORTANT: Les webhooks Stripe doivent être configurés AVANT express.json()
// car ils nécessitent le body brut pour la vérification de signature
import stripeRoutes from './routes/stripe.routes';
app.use('/webhooks', express.raw({ type: 'application/json' }), stripeRoutes);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Route de base
app.get('/', (_req, res) => {
  res.status(200).json({
    message: "Solid'Eat API",
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      api: '/api',
      webhooks: '/webhooks/stripe',
    },
  });
});

// Health check
app.get('/health', async (_req, res) => {
  // Sonde Redis bornée (400 ms) : le cache est optionnel (fallback mémoire),
  // il ne doit jamais faire échouer le healthcheck de la plateforme.
  const redisStatus = await Promise.race([
    redis
      .ping()
      .then(() => 'connected')
      .catch(() => 'unavailable'),
    new Promise<string>((resolve) => setTimeout(() => resolve('timeout'), 400)),
  ]);

  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: 'connected',
      redis: redisStatus,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      redis: redisStatus,
    });
  }
});

// Routes
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import mealRoutes from './routes/meal.routes';
import reservationRoutes from './routes/reservation.routes';
import messageRoutes from './routes/message.routes';
import reviewRoutes from './routes/review.routes';
import notificationRoutes from './routes/notification.routes';
import subscriptionRoutes from './routes/subscription.routes';
import bonusDonorRoutes from './routes/bonus-donor.routes';
import badgeRoutes from './routes/badge.routes';
import pushRoutes from './routes/push.routes';

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/bonus-donors', bonusDonorRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/push', pushRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
  });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error in Express handler:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message || 'Something went wrong',
  });
});

// Démarrage du serveur (seulement si pas en mode test et si le script est exécuté directement)
if (process.env.NODE_ENV !== 'test' && require.main === module) {
  const server = app.listen(PORT, () => {
    // Démarrer les jobs cron
    setupMealExpirationJob();
    setupAntiGaspiJob();
    setupReviewReminderJob();
    setupBonusExpirationJob();
    setupSubscriptionRenewalJob();
    setupLaunchGrantJob();
    setupPayoutJob();
    setupKycReminderJob();
    setupSanctionCheckJob();
    setupSecurityAuditJob();
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });

  process.on('SIGINT', async () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
} else if (process.env.NODE_ENV === 'test') {
  // En mode test, ne pas démarrer les jobs cron
  // Les mocks s'en chargeront
}

export default app;
