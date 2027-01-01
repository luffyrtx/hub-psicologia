/* Deixa o app instalável e abre mesmo sem internet. Guarda os arquivos do próprio app na instalação.
   Nunca guarda respostas da API (dados de pacientes): só arquivos do mesmo site. */
var C = 'hub-v11', ARQUIVOS = ["./", "index.html", "manifest.webmanifest", "estilos/aparencia.css", "scripts/acesso.js", "scripts/agenda.js", "scripts/ajuda.js", "scripts/ajustes.js", "scripts/armazenamento.js", "scripts/arquivos-anexos.js", "scripts/avisos-push.js", "scripts/carregando.js", "scripts/borboleta.js", "scripts/login-anim.js", "scripts/senha.js", "scripts/configuracao.js", "scripts/desenhos.js", "scripts/disco-local.js", "scripts/documento-pdf.js", "scripts/exemplos.js", "scripts/financeiro.js", "scripts/imagens.js", "scripts/inicio.js", "scripts/nuvem.js", "scripts/pacientes.js", "scripts/planilha-excel.js", "scripts/primeiro-acesso.js", "scripts/prontuario.js", "scripts/relatorios.js", "scripts/sincronizacao.js", "scripts/sino.js", "scripts/supabase-cliente.js", "scripts/tela-hoje.js", "scripts/toques.js", "scripts/novidades.js", "scripts/extras.js", "version.json", "scripts/utilidades.js", "scripts/visual.js", "icones/icone-192.png", "icones/icone-512.png", "icones/icone-adaptavel.png", "icones/logo-borboleta.png"];
/* A versão em uso só muda quando a pessoa toca em "Atualizar". */
var ESCOLHA = 'hub-escolha';
function escolhida() { return caches.open(ESCOLHA).then(function (c) { return c.match('atual'); }).then(function (r) { return r ? r.text() : ''; }); }
function escolher(n) { return caches.open(ESCOLHA).then(function (c) { return c.put('atual', new Response(n)); }); }
function limpar() { return escolhida().then(function (e) { return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C && k !== e && k !== ESCOLHA; }).map(function (k) { return caches.delete(k); })); }); }); }
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.addAll(ARQUIVOS.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(escolhida().then(function (v) { if (!v) return escolher(C); }).then(limpar).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  if (e.data === 'atualizar') e.waitUntil(escolher(C).then(limpar).then(function () { e.ports[0].postMessage('ok'); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/api/') === 0 || (u.search && u.pathname.endsWith('version.json'))) return;
  e.respondWith(escolhida().then(function (v) { return caches.open(v || C); }).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request).catch(function () { return c.match('index.html'); }); });
  }));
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
