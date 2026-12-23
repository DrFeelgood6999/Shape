// Sala do Tempo — service worker (funciona offline; busca a versão nova quando há internet)
// Com um treino em andamento, a página continua na versão em cache até o treino ser salvo.
const CACHE = 'shape-v6';
const FILES = ['./', './index.html', './manifest.webmanifest', './icone-v4-192.png', './icone-v4-512.png', './icone-v4-maskable-512.png', './apple-touch-icon-v4.png', './app.ico'];
const HOLD = './__hold';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('message', e => {
  if (e.data && 'hold' in e.data) e.waitUntil(caches.open(CACHE).then(c => c.put(HOLD, new Response(e.data.hold ? '1' : '0'))));
});
async function held() { try { const r = await caches.match(HOLD); return r ? (await r.text()) === '1' : false; } catch (e) { return false; } }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const isPage = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  e.respondWith((async () => {
    if (isPage && await held()) { const c = await caches.match('./index.html') || await caches.match('./'); if (c) return c; }
    try { const r = await fetch(e.request); if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(isPage ? './index.html' : e.request, cp)); } return r; }
    catch (err) { return (await caches.match(e.request)) || (await caches.match('./index.html')); }
  })());
});
