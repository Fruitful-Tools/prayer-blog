self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch('/manifest.webmanifest', {
        cache: 'reload',
      });
      if (!response.ok || (await response.json()).id !== '/') {
        throw new Error('The live Prayer installation could not be verified.');
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  if (
    event.data?.type === 'PRAYER_STATUS' ||
    event.data?.type === 'PRAYER_SYNC'
  ) {
    event.source?.postMessage({ type: 'PRAYER_OFFLINE', phase: 'repair' });
  }
});
