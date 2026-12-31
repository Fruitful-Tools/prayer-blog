import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join, resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const cachePrefix = 'prayer-offline-';
const offlineStatus = '[data-offline-status]';
const sample = '/prayer/for-wife/day30';
const throttled = '/prayer/for-children/day1';
const types: Record<string, string> = {
  html: 'text/html',
  js: 'text/javascript',
  json: 'application/json',
  xml: 'application/xml',
  css: 'text/css',
  webmanifest: 'application/manifest+json',
  png: 'image/png',
};

async function activate(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const waiting = (await navigator.serviceWorker.getRegistration())
          ?.waiting;
        return waiting?.state === 'installed';
      }),
    )
    .toBe(true);
  await page
    .evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration?.waiting) throw new Error('No waiting Prayer release');
      const changed = new Promise<void>((done) => {
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => done(),
          { once: true },
        );
      });
      registration.waiting.postMessage({ type: 'PRAYER_ACTIVATE' });
      await changed;
    })
    .catch(async (error: unknown) => {
      // An existing Astro tab reloads itself as soon as the controller changes.
      await page.waitForLoadState();
      if (
        !(error instanceof Error) ||
        !error.message.includes('Execution context was destroyed')
      )
        throw error;
    });
}

test('keeps a healthy snapshot through a failed refresh, upgrades existing installations and restores an older release', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  const realLegacy = process.env.PRAYER_LEGACY_OUT;
  const legacyDir = realLegacy ? resolve(realLegacy) : '';
  const dir = resolve('dist');
  const first = await readFile(join(dir, 'sw.js'), 'utf8');
  const repair = await readFile('scripts/repair-sw.js', 'utf8');
  const version = /"version":"([a-f0-9]{64})"/.exec(first)?.[1];
  if (!version) throw new Error('Missing offline release version');
  const later = 'f'.repeat(64);
  const second = first.replace(version, later);
  let throttledHits = 0;
  let state: 'legacy' | 'first' | 'failed' | 'throttled' | 'repair' = 'legacy';

  const server = createServer(async (request, response) => {
    try {
      const path = new URL(request.url ?? '/', 'http://localhost').pathname;
      if (
        state === 'throttled' &&
        path === throttled &&
        throttledHits++ === 0
      ) {
        response.writeHead(429, { 'cache-control': 'no-store' });
        response.end();
        return;
      }
      let file = path === '/' ? '/index.html' : decodeURIComponent(path);
      if (!file.split('/').at(-1)?.includes('.')) file += '.html';
      const root = state === 'legacy' && legacyDir ? legacyDir : dir;
      const extension = file.split('.').at(-1) ?? '';
      let body;
      if (state === 'legacy' && !realLegacy && path === '/') {
        body =
          '<!doctype html><title>Legacy Prayer</title><h1>Legacy Prayer</h1><script>navigator.serviceWorker.register("/sw.js")</script>';
      } else if (state === 'legacy' && !realLegacy && path === '/sw.js') {
        body =
          'self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));';
      } else if (path === '/sw.js' && state !== 'legacy') {
        body = state === 'repair' ? repair : state === 'first' ? first : second;
      } else if (state === 'failed' && path === '/pagefind/pagefind.js') {
        body = 'Changed after the release manifest was generated.';
      } else {
        body = await readFile(join(root, file));
      }
      response.writeHead(200, {
        'content-type': types[extension] ?? 'application/octet-stream',
        'cache-control': 'no-store',
      });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const update = () =>
    page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update();
    });
  const versions = () => page.evaluate(() => caches.keys());
  try {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) =>
      route.abort(),
    );
    await page.goto(origin);
    await page.waitForFunction(() =>
      Boolean(navigator.serviceWorker.controller),
    );
    expect(
      await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
    ).toBe(origin + '/sw.js');

    state = 'first';
    await update();
    await activate(page);
    await page.reload();
    await expect(page.locator(offlineStatus)).toHaveText('可離線閱讀');
    expect(await versions()).toContain(cachePrefix + version);

    state = 'failed';
    await update();
    await expect(page.locator(offlineStatus)).toHaveText('離線資料下載中斷。');
    expect(await versions()).toContain(cachePrefix + version);
    expect(await versions()).not.toContain(cachePrefix + later);
    await context.setOffline(true);
    await page.goto(origin + sample);
    await expect(page.locator('[data-prayer-body]')).toBeVisible();

    await context.setOffline(false);
    state = 'throttled';
    await update();
    await activate(page);
    await expect(page.locator(offlineStatus)).toHaveText('可離線閱讀');
    expect(throttledHits).toBe(2);
    expect(await versions()).toEqual(
      expect.arrayContaining([cachePrefix + version, cachePrefix + later]),
    );

    state = 'first';
    await update();
    await activate(page);
    await expect(page.locator(offlineStatus)).toHaveText('可離線閱讀');
    await context.setOffline(true);
    await page.goto(origin + '/prayer/for-family/day2');
    await expect(page.locator('[data-prayer-body]')).toBeVisible();

    await context.setOffline(false);
    state = 'repair';
    await update();
    await expect(page.locator(offlineStatus)).toHaveText('離線閱讀暫停。');
    expect(await versions()).toContain(cachePrefix + version);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((done) => server.close(() => done()));
  }
});
