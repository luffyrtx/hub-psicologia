/* Deixa o app instalável e abre mesmo sem internet (usa o que já foi carregado). */
var C = 'hub-v2';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; /* nunca guarda dados de pacientes (API) no cache */
  e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(C).then(function (x) { x.put(e.request, c); }); return r; }).catch(function () { return caches.match(e.request); }));
});

/* Lembretes no celular: o texto vem do servidor e nunca tem nome de paciente. */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(String(d.title || 'HUB psicologia').slice(0, 80), { body: String(d.body || '').slice(0, 160), icon: 'icones/icone-192.png', badge: 'icones/icone-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: '/' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) { for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) return cs[i].focus(); } return self.clients.openWindow('/'); }));
});
