// Ônibus Studio — service worker: funciona offline depois da primeira abertura.
// Ao publicar uma versão nova do onibus.html, troque o número abaixo.
const VERSAO = 'onibus-studio-v1';
const ARQUIVOS = ['./onibus.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Three.js do CDN: usa o que já está guardado (as versões são fixas)
  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.open(VERSAO).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // Arquivos do próprio site: tenta a internet primeiro (pega atualização), senão usa o guardado
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copia = res.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
        return res;
      }).catch(() => caches.match(req).then(r => r || caches.match('./onibus.html')))
    );
  }
});
