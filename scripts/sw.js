const cachePrefix = 'prayer-offline-';
const cacheName = cachePrefix + offlineRelease.version;
const complete = '/.prayer-offline-complete';
const assets = new Map(
  offlineRelease.assets.map((asset) => [asset.path, asset]),
);
const offlinePage = '/offline';
// Keep offline downloads under the edge limit of 100 requests per 10 seconds with room for readers.
const loopback = /^(?:localhost|127(?:\.\d{1,3}){3}|\[?::1\]?)$/.test(
  self.location.hostname,
);
const downloadSpacing = loopback ? 0 : 160;
const defaultRetryDelay = loopback ? 100 : 10_000;
// Cap Retry-After so a server cannot stall offline installation indefinitely.
const maxRetryDelay = 60_000;
let nextDownloadStart = 0;
let downloadsPausedUntil = 0;
let installing;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDownloadSlot() {
  for (;;) {
    const now = Date.now();
    const start = Math.max(nextDownloadStart, downloadsPausedUntil);
    if (now < start) {
      await sleep(start - now);
      continue;
    }
    nextDownloadStart = now + downloadSpacing;
    return;
  }
}

function retryDelay(header) {
  const value = header?.trim();
  if (value) {
    const seconds = /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
    if (Number.isFinite(seconds))
      return Math.min(seconds * 1000, maxRetryDelay);
    const date = Date.parse(value);
    if (Number.isFinite(date))
      return Math.min(Math.max(date - Date.now(), 0), maxRetryDelay);
  }
  return defaultRetryDelay;
}

async function digest(response) {
  const hash = await crypto.subtle.digest(
    'SHA-256',
    await response.clone().arrayBuffer(),
  );
  return `sha256-${btoa(String.fromCharCode(...new Uint8Array(hash)))}`;
}

const fetchOptions = {
  cache: 'reload',
  mode: 'same-origin',
  redirect: 'error',
};

async function downloadAsset(path, integrity) {
  await waitForDownloadSlot();
  let response = await fetch(path, fetchOptions);
  if (response.status === 429) {
    downloadsPausedUntil = Math.max(
      downloadsPausedUntil,
      Date.now() + retryDelay(response.headers.get('Retry-After')),
    );
    await waitForDownloadSlot();
    response = await fetch(path, fetchOptions);
  }
  if (response.status !== 200)
    throw new Error(`Offline download failed: ${path}`);
  if ((await digest(response)) !== integrity)
    throw new Error(`Offline asset integrity check failed: ${path}`);
  return response;
}

async function report(phase, detail) {
  const clients = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  });
  for (const client of clients)
    client.postMessage({ type: 'PRAYER_OFFLINE', phase, detail });
}

async function synchronize() {
  const cache = await caches.open(cacheName);
  if (await cache.match(complete)) {
    const responses = await Promise.all(
      [...assets.keys()].map((path) => cache.match(path)),
    );
    if (responses.every(Boolean)) return;
    await cache.delete(complete);
  }

  const queue = offlineRelease.assets[Symbol.iterator]();
  const download = async () => {
    for (const { path, integrity } of queue) {
      const response = await downloadAsset(path, integrity);
      await cache.put(path, response);
    }
  };

  try {
    await report('syncing');
    const results = await Promise.allSettled(
      Array.from({ length: 6 }, download),
    );
    const failure = results.find(({ status }) => status === 'rejected');
    if (failure) throw failure.reason;
    await cache.put(complete, new Response(offlineRelease.version));
  } catch (error) {
    await caches.delete(cacheName);
    await report(
      'failed',
      error.name === 'QuotaExceededError' ? 'quota' : 'download',
    );
    throw error;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(synchronize());
});

async function completeVersions() {
  const found = [];
  for (const name of (await caches.keys()).reverse()) {
    if (
      name.startsWith(cachePrefix) &&
      (await caches.match(complete, { cacheName: name }))
    ) {
      found.push(name);
    }
  }
  return found;
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const previous = (await completeVersions()).filter(
        (name) => name !== cacheName,
      );
      await Promise.all(previous.slice(1).map((name) => caches.delete(name)));
      await self.clients.claim();
      await report('ready');
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'PRAYER_ACTIVATE') {
    event.waitUntil(
      (async () => {
        if (await caches.match(complete, { cacheName }))
          await self.skipWaiting();
      })(),
    );
  } else if (event.data?.type === 'PRAYER_STATUS') {
    event.waitUntil(
      (async () => {
        const ready = await caches.match(complete, { cacheName });
        event.source?.postMessage({
          type: 'PRAYER_OFFLINE',
          phase: ready ? 'ready' : 'missing',
        });
      })(),
    );
  } else if (event.data?.type === 'PRAYER_SYNC') {
    installing ??= synchronize()
      .then(() => report('ready'))
      .finally(() => {
        installing = undefined;
      });
    event.waitUntil(installing);
  }
});

async function serve(request, pathname, navigation, asset) {
  const cached = await caches.match(pathname, { cacheName });
  if (cached && (navigation || !asset?.document)) return cached;

  if (/^\/(?:_astro|_next\/static|pagefind)\//.test(pathname)) {
    for (const name of await completeVersions()) {
      if (name === cacheName) continue;
      const older = await caches.match(pathname, { cacheName: name });
      if (older) return older;
    }
    if (pathname.startsWith('/_next/static/')) {
      const legacy = await caches.match(pathname);
      if (legacy) return legacy;
    }
  }

  try {
    return await fetch(request);
  } catch (error) {
    if (!navigation) throw error;
    return (await caches.match(offlinePage, { cacheName })) ?? Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname === '/sw.js'
  ) {
    return;
  }
  const navigation = request.mode === 'navigate';
  const asset = assets.get(url.pathname);
  if (
    navigation ||
    (asset && !asset.document) ||
    /^\/(?:_astro|_next\/static|pagefind)\//.test(url.pathname)
  ) {
    event.respondWith(serve(request, url.pathname, navigation, asset));
  }
});
