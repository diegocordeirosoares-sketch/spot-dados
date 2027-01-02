// Guarda a última versão do app para ele abrir mesmo sem internet. Sempre tenta a rede primeiro.
// PRÉVIA (16/12): cópia do redesenho só para o teste do Diego no TestFlight. Guarda e limpa só os caches da prévia,
// para não apagar a cópia offline do app de sempre (mesmo site)
var CACHE = 'spot-previa-v140p135';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf('spot-previa') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // vídeo e áudio ficam com o navegador: o iPhone precisa pedir pedaços do arquivo (Range) para tocar
  if (/\.(mp4|mov|m4v|webm|m4a|mp3|aac|ogg|wav)$/i.test(u.pathname) || r.headers.get('range')) return;
  var chave = u.origin + u.pathname; // hoje.json?t=... vira uma chave só
  // o $pot da abertura (lib/abertura.js) sai do aparelho: não pode esperar a internet. Desenho novo entra com outro número no nome
  if (u.pathname.indexOf('/imagens/abertura/') > 0) { e.respondWith(caches.match(chave).then(function (m) { return m || fetch(r).then(function (res) { if (res.ok) { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(chave, c); }); } return res; }); })); return; }
  // no-cache: confere com o servidor a cada vez, para versão nova chegar na hora (o GitHub guarda 10 min)
  e.respondWith(fetch(new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' })).then(function (res) {
    if (res.ok) { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(chave, c); }); }
    return res;
  }).catch(function () { return caches.match(chave).then(function (m) { return m || Response.error(); }); }));
});
// Avisos com o app fechado (Fase 3): o servidor spot-avisos manda {titulo, corpo, url, tag}
self.addEventListener('push', function (e) {
  var m = {}; try { m = e.data ? e.data.json() : {}; } catch (x) { m = { corpo: e.data && e.data.text() }; }
  // 31/12: só o alerta de preço da pessoa traz "corpoNome", com {nome} no lugar do nome; quem escreve o nome é o celular (lib/lembretes.js guarda)
  var nome = m.corpoNome ? caches.open('spot-eu').then(function (c) { return c.match('/spot-eu-nome'); }).then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; }) : Promise.resolve('');
  e.waitUntil(nome.then(function (n) { return self.registration.showNotification(m.titulo || '$pot', {
    body: (n ? m.corpoNome.split('{nome}').join(n) : m.corpo) || '', icon: 'icone-192.png', badge: 'icone-192.png', tag: m.tag || 'spot', renotify: true,
    data: { url: m.url || './' }
  }); }).then(selo));
});
// 07/12 (Diego): o ícone do app na tela de início mostra o número de avisos ainda não vistos (iPhone 16.4+ e Android)
function selo() {
  if (!self.navigator || !self.navigator.setAppBadge) return;
  return self.registration.getNotifications().then(function (ns) { return ns.length ? self.navigator.setAppBadge(ns.length) : self.navigator.clearAppBadge(); }).catch(function () {});
}
self.addEventListener('notificationclose', function (e) { e.waitUntil(selo() || Promise.resolve()); });
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); selo();
  var alvo = new URL((e.notification.data && e.notification.data.url) || './', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if (cs[i].url.indexOf(self.registration.scope) === 0 && 'focus' in cs[i]) { return cs[i].navigate ? cs[i].navigate(alvo).then(function (c) { return c && c.focus(); }) : cs[i].focus(); } }
    return self.clients.openWindow(alvo);
  }));
});
