'use strict';

const CACHE_NAME = 'opsflow-schedule-pwa-v3';
const CACHE_PREFIX = 'opsflow-schedule-pwa-';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
];

function isDynamicApiOrNavigation(req, url) {
  if (req.mode === 'navigate') return true;
  if (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) return true;
  if (url.hostname.endsWith('.supabase.co')) return true;
  return (
    url.pathname.includes('/functions/v1/') ||
    url.pathname.includes('/rest/v1/') ||
    url.pathname.includes('/auth/v1/') ||
    url.pathname.includes('/realtime/v1/')
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (isDynamicApiOrNavigation(req, url)) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok && url.origin === self.location.origin && req.mode === 'navigate') {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          }
          return resp;
        })
        .catch(() => {
          if (req.mode === 'navigate') {
            return caches.match('./index.html', { ignoreSearch: true })
              .then((cached) => cached || new Response('Offline', { status: 503 }));
          }
          return new Response('{"offline":true}', {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        }),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        const contentType = resp.headers.get('content-type') || '';
        const isJsRequest = /\.m?js(\?|$)/i.test(url.pathname);
        if (resp && resp.ok && resp.type === 'basic' && !(isJsRequest && contentType.includes('text/html'))) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return resp;
      }).catch(() => new Response('', { status: 503 }));
    }),
  );
});
