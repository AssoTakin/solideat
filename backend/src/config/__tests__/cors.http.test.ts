import express from 'express';
import cors from 'cors';
import request from 'supertest';
import { buildCorsOptions, buildAllowedOrigins } from '../cors';

/**
 * Vérification au niveau HTTP du comportement CORS réel (preflight OPTIONS), avec les
 * mêmes options que celles branchées dans `src/index.ts`.
 */
function makeApp(env: NodeJS.ProcessEnv) {
  const app = express();
  app.use(cors(buildCorsOptions(buildAllowedOrigins(env))));
  app.get('/api/meals', (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      res.status(500).json({ error: err.message });
    }
  );
  return app;
}

const env = {
  FRONTEND_URL: 'https://solid-eat.com,https://solid-eat.fr',
} as unknown as NodeJS.ProcessEnv;

const PREVIEW = 'https://solideat-ebi91yf79-sam-takas-projects.vercel.app';

describe('CORS — comportement HTTP', () => {
  const app = makeApp(env);

  it('autorise le préflight d’une préversion Vercel (204 + en-tête)', async () => {
    const res = await request(app)
      .options('/api/meals')
      .set('Origin', PREVIEW)
      .set('Access-Control-Request-Method', 'GET');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(PREVIEW);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('autorise une requête simple depuis le domaine public', async () => {
    const res = await request(app).get('/api/meals').set('Origin', 'https://solid-eat.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('https://solid-eat.com');
  });

  it('refuse une origine inconnue sans provoquer de 500', async () => {
    const res = await request(app).options('/api/meals').set('Origin', 'https://evil.com');

    expect(res.status).not.toBe(500);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('refuse aussi un GET d’une origine inconnue sans 500', async () => {
    const res = await request(app).get('/api/meals').set('Origin', 'https://evil.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('laisse passer les appels sans origine (webhooks, serveur à serveur)', async () => {
    const res = await request(app).get('/api/meals');

    expect(res.status).toBe(200);
  });
});
