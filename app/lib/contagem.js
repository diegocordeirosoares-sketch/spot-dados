// Contagem de acessos do app no GoatCounter (mesadecambio.goatcounter.com).
// Sem cookies e sem dado pessoal: só a página ou o evento, o site de onde veio e o tamanho da tela.
// Feito aqui no próprio site (em vez do count.js de fora) por causa das travas de segurança (CSP) do app.
(function () {
  'use strict';
  var URL_CONTA = 'https://mesadecambio.goatcounter.com/count';
  var LOCAL = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
  var robo = navigator.webdriver ? 150 : 0;
  function enviar(p) {
    if (LOCAL) return;
    var q = Object.keys(p).filter(function (k) { return p[k] != null && p[k] !== ''; })
      .map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&');
    var url = URL_CONTA + '?' + q + '&rnd=' + Math.random().toString(36).slice(2);
    try { if (navigator.sendBeacon && navigator.sendBeacon(url)) return; } catch (e) {}
    var img = new Image(); img.src = url;
  }
  var tela = (screen.width || 0) + ',' + (screen.height || 0) + ',' + (window.devicePixelRatio || 1);
  var instalado = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  // Visita: conta o app uma vez por abertura (instalado na tela de início ou no navegador)
  function visita() {
    enviar({ p: location.pathname, t: window.SPOT_NATIVO ? '$pot (app iPhone)' : /^android-app:/.test(document.referrer || '') ? '$pot (app Android)' : instalado ? '$pot (instalado)' : '$pot (navegador)', r: document.referrer, s: tela, b: robo });
  }
  // Evento: abas e toques principais (aparecem no painel com o nome do evento)
  window.SpotConta = function (nome) {
    if (!nome) return;
    enviar({ p: String(nome).slice(0, 80), t: String(nome).slice(0, 80), e: 'true', s: tela, b: robo });
  };
  if (document.visibilityState === 'prerender') document.addEventListener('visibilitychange', function f() { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', f); visita(); } });
  else visita();
})();
