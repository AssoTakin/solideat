import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

/**
 * Le service worker est un fichier statique : aucun test ne l'exécutait, et il
 * lisait `message` alors que le backend envoie `body` — toutes les
 * notifications push partaient avec un corps vide. Ces tests chargent le
 * fichier réel et vérifient l'appel à showNotification.
 */
function loadServiceWorker() {
  const code = fs.readFileSync(path.resolve(__dirname, '../../public/sw.js'), 'utf8');
  const listeners: Record<string, (event: any) => void> = {};
  const showNotification = vi.fn().mockResolvedValue(undefined);
  const selfMock: any = {
    addEventListener: (type: string, cb: (event: any) => void) => {
      listeners[type] = cb;
    },
    registration: { showNotification },
    clients: {
      matchAll: vi.fn().mockResolvedValue([]),
      openWindow: vi.fn(),
    },
  };
  // eslint-disable-next-line no-new-func
  new Function('self', code)(selfMock);
  return { listeners, showNotification };
}

function dispatchPush(sw: ReturnType<typeof loadServiceWorker>, data: any) {
  const waits: Promise<any>[] = [];
  sw.listeners['push']({
    data,
    waitUntil: (p: Promise<any>) => waits.push(p),
  });
  return Promise.all(waits);
}

describe('service worker — évènement push', () => {
  it('affiche le corps envoyé par le backend (champ `body`)', async () => {
    const sw = loadServiceWorker();
    await dispatchPush(sw, {
      json: () => ({
        title: 'Nouvelle réservation',
        body: 'Sam a réservé votre repas « Couscous »',
        icon: '/icon-192x192.png',
        badge: '/badge-72x72.png',
        data: { type: 'MEAL_RESERVED', reservationId: 'res-1', link: '/reservations/res-1' },
      }),
    });

    expect(sw.showNotification).toHaveBeenCalledTimes(1);
    const [title, options] = sw.showNotification.mock.calls[0];
    expect(title).toBe('Nouvelle réservation');
    expect(options.body).toBe('Sam a réservé votre repas « Couscous »');
    expect(options.data.link).toBe('/reservations/res-1');
    // Deux notifications différentes ne doivent pas se remplacer mutuellement
    expect(options.tag).toBe('res-1');
  });

  it('accepte encore une charge héritée au champ `message`', async () => {
    const sw = loadServiceWorker();
    await dispatchPush(sw, {
      json: () => ({ title: 'Ancien format', message: 'texte hérité' }),
    });
    const [, options] = sw.showNotification.mock.calls[0];
    expect(options.body).toBe('texte hérité');
  });

  it('utilise le texte brut quand la charge n’est pas du JSON', async () => {
    const sw = loadServiceWorker();
    await dispatchPush(sw, {
      json: () => {
        throw new Error('pas du JSON');
      },
      text: () => 'ping brut',
    });
    const [title, options] = sw.showNotification.mock.calls[0];
    expect(title).toBe('Solideat');
    expect(options.body).toBe('ping brut');
  });
});
