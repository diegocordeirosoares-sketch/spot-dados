// Guarda a última versão do app para ele abrir mesmo sem internet. Sempre tenta a rede primeiro.
var CACHE = 'spot-app-v22';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // vídeo e áudio ficam com o navegador: o iPhone precisa pedir pedaços do arquivo (Range) para tocar
  if (/\.(mp4|mov|m4v|webm|m4a|mp3|aac|ogg|wav)$/i.test(u.pathname) || r.headers.get('range')) return;
  var chave = u.origin + u.pathname; // hoje.json?t=... vira uma chave só
  // no-cache: confere com o servidor a cada vez, para versão nova chegar na hora (o GitHub guarda 10 min)
  e.respondWith(fetch(new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' })).then(function (res) {
    if (res.ok) { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(chave, c); }); }
    return res;
  }).catch(function () { return caches.match(chave).then(function (m) { return m || Response.error(); }); }));
});
