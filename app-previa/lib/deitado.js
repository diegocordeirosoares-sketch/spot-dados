/* 31/12/2026 (Diego: "a cotação não está passando quando viro o celular"): com o celular deitado, as cotações passam numa faixa no
 * meio da tela, sem encher a tela toda. Em pé, o app volta para onde estava. Só no celular; iPad, Duo aberto e computador seguem iguais.
 *
 * Os dados vêm de window.SPOT_FITA() (painel.js): {titulo, hora, itens:[{k, n, v, s, c, ban}]}. Aqui fica só o desenho.
 * No iPhone, quem libera a tela para girar é o app ("girar", ios/Spot/Navegador.swift). */
(function () {
  'use strict';
  var PASSO = 38, CALMO = matchMedia('(prefers-reduced-motion:reduce)'), casa = null, T, faixa, trilho, x = 0, larg = 0, parada = false, quadro = 0, antes = 0, relogio = 0, chave = '';
  // celular deitado: tela de toque, mais larga que alta e baixinha. O teclado aberto em pé não conta, porque a largura continua pequena
  function celular() { return innerWidth > innerHeight && innerWidth >= 560 && innerHeight < 500 && matchMedia('(pointer:coarse)').matches; }
  function pronto() { return document.body.classList.contains('ag5') && !document.querySelector('.sroda, .sent, .e3') && !!window.SPOT_FITA && !document.fullscreenElement; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var CSS = ':host{position:fixed;inset:0;z-index:2147483000;display:block}*{box-sizing:border-box;margin:0}.d{position:absolute;inset:0;overflow:hidden;background:linear-gradient(#0B1F3B,#123A63);color:#E6DECF;font:500 15px/20px ManropeV,Manrope,sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;display:flex;flex-direction:column;justify-content:center;gap:clamp(12px,7vh,34px)}' +
    '.d>svg{position:absolute;inset:0}.fr{position:absolute;right:10px;top:-30px;width:430px;opacity:.2;mix-blend-mode:screen;filter:grayscale(1);-webkit-mask:radial-gradient(closest-side,#000 40%,transparent);mask:radial-gradient(closest-side,#000 40%,transparent)}' +
    '.l{position:relative;display:flex;justify-content:space-between;align-items:baseline;gap:24px;padding:0 62px}h1{font:400 27px/32px "Plex Serif Texto",Georgia,serif;color:#F6ECD9;letter-spacing:-.012em}h1 em{font-style:normal}h1 .U{color:#FF9D98}h1 .D{color:#7FE0A0}.h{font-weight:600;font-size:16px;text-align:right}' +
    '.f{position:relative;height:clamp(112px,36vh,146px);background:#FFFDF8;color:#0B1F3B;overflow:hidden;box-shadow:0 10px 34px rgba(3,10,22,.35)}.t{position:absolute;left:0;top:0;height:100%;display:flex;align-items:center;will-change:transform}.i{flex:none;display:flex;align-items:center;gap:16px;padding-right:52px}.i>span{flex:none;width:52px;height:52px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#EDE5D5;color:#2F5D8C}.i>span svg{width:52px;height:52px;display:block}.i>span svg.k{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.i>span .k .f{fill:currentColor;stroke:none}' +
    '.i small{display:block;font-size:16px;line-height:20px;font-weight:600;color:#5A5F69;white-space:nowrap}.i p{display:flex;align-items:baseline;gap:12px;white-space:nowrap}.i b{font-size:46px;line-height:50px;font-weight:600;letter-spacing:-.035em;font-variant-numeric:tabular-nums}.i i{font-style:normal;font-size:18px;font-weight:700;color:#5A5F69}.i i.up{color:#D0142B}.i i.dn{color:#007A32}.f:after{content:"";position:absolute;right:0;top:0;bottom:0;width:70px;background:linear-gradient(90deg,rgba(255,253,248,0),#FFFDF8);pointer-events:none}';
  function cria() {
    casa = document.createElement('div'); casa.id = 'deitado'; casa.setAttribute('role', 'dialog'); casa.setAttribute('aria-label', 'Cotações'); var s = casa.attachShadow({ mode: 'open' });
    s.innerHTML = '<style>' + CSS + '</style><div class="d">' + (window.SpotClaro ? SpotClaro.LINHAS(960, 440) : '') + '<img class="fr" src="imagens/agora/franklin-mais.jpg" alt=""><div class="l"><h1></h1><span class="h"></span></div><div class="f"><div class="t"></div></div><div class="l"><span class="q"></span><span>Deixe em pé para voltar ao app</span></div></div>';
    T = s.querySelector('.d'); faixa = s.querySelector('.f'); trilho = s.querySelector('.t'); document.body.appendChild(casa); dedo(); chave = '';
  }
  function dica() { T.querySelector('.q').textContent = CALMO.matches ? 'Arraste para ver as outras.' : parada ? 'Toque para continuar.' : 'Toque para parar. Arraste para voltar.'; }
  function item(i) { return '<div class="i" data-k="' + esc(i.k) + '"><span>' + i.ban + '</span><div><small>' + esc(i.n) + '</small><p><b>' + esc(i.v) + '</b><i class="' + (i.c || '') + '">' + esc(i.s) + '</i></p></div></div>'; }
  // valor novo troca no lugar, sem a faixa pular; ela só é refeita quando entra ou sai uma cotação
  function pinta() {
    var d = SPOT_FITA(); if (!d || !d.itens.length) return false;
    T.querySelector('h1').innerHTML = d.titulo; T.querySelector('.h').textContent = d.hora || '';
    var k = d.itens.map(function (i) { return i.k; }).join() + innerWidth;
    if (k !== chave) {
      chave = k; var um = d.itens.map(item).join(''); trilho.innerHTML = um; larg = trilho.scrollWidth || 1; var n = Math.ceil(innerWidth / larg) + 1; trilho.innerHTML = um + new Array(n + 1).join('<div aria-hidden="true" style="display:flex;flex:none">' + um + '</div>');
      larg = trilho.lastChild.getBoundingClientRect().width || larg; x = 62;
    } else d.itens.forEach(function (i) { trilho.querySelectorAll('[data-k="' + i.k + '"]').forEach(function (e) { var b = e.querySelector('b'), s = e.querySelector('i'); if (b.textContent !== i.v) b.textContent = i.v; if (s.textContent !== i.s) s.textContent = i.s; s.className = i.c || ''; }); });
    poe(); return true;
  }
  function poe() { while (x <= -larg + 62) x += larg; while (x > 62) x -= larg; trilho.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; }
  function anda(t) { quadro = requestAnimationFrame(anda); var dt = Math.min(64, t - antes); antes = t; if (parada || segura || CALMO.matches) return; x -= PASSO * dt / 1000; poe(); }
  var segura = 0;
  function dedo() {
    var x0 = 0, px = 0, andou = 0;
    T.onpointerdown = function (e) { segura = 1; andou = 0; x0 = e.clientX; px = x; try { T.setPointerCapture(e.pointerId); } catch (_) {} };
    T.onpointermove = function (e) { if (!segura) return; var d = e.clientX - x0; if (Math.abs(d) > 6) andou = 1; if (andou) { x = px + d; var y = x; poe(); px += x - y; } };
    T.onpointerup = function () { if (segura && !andou && !CALMO.matches) { parada = !parada; dica(); } segura = 0; };
    T.onpointercancel = function () { segura = 0; };
  }
  function abre() {
    if (casa) return; cria(); if (!pinta()) { casa.remove(); casa = null; return; }
    var a = document.activeElement; if (a && a.blur && a !== document.body) a.blur();
    parada = false; dica(); document.documentElement.classList.add('deit'); antes = performance.now(); quadro = requestAnimationFrame(anda); relogio = setInterval(pinta, 3000); if (window.SPOT_FITA.conta) SPOT_FITA.conta();
  }
  function fecha() { if (!casa) return; cancelAnimationFrame(quadro); clearInterval(relogio); casa.remove(); casa = null; document.documentElement.classList.remove('deit'); }
  var liberou = false;
  function ve() {
    var ok = pronto(); if (ok && !liberou && window.SpotNativo && SpotNativo.pedir) { liberou = true; SpotNativo.pedir('girar', { pode: true }).catch(function () {}); }
    if (ok && celular()) { if (casa) pinta(); else abre(); } else fecha();
  }
  addEventListener('resize', ve); addEventListener('orientationchange', function () { setTimeout(ve, 250); }); document.addEventListener('fullscreenchange', ve); setInterval(ve, 1000);
  window.SpotDeitado = { celular: celular, aberto: function () { return !!casa; } };
})();
