// 01/01/2027 (Diego: "deixe o Mascote em 3D na tela fazendo algo até que ele se conecte com o servidor").
// Enquanto a Agora não chega, o $pot em 3D olha a linha do dólar. Quando ela chega, ele voa até o lugar dele no alto da tela.
// O primeiro desenho vem dentro do index.html e aparece sem internet nenhuma; os 48 quadros do movimento chegam depois, uma vez por versão (sw.js).
// A abertura nunca segura a pessoa: quem decide a hora de sair é a tela pronta, e na saída os toques já valem para ela.
(function () {
  var H = document.documentElement, saiu = false;
  function el(q) { return document.querySelector('#espera ' + q); }
  function anda() {
    var t = el('.ab-tira'); if (!t) return;
    var vai = function () { if (!saiu && t.naturalWidth) H.classList.add('ab-anda'); };
    t.onload = vai; t.src = t.getAttribute('data-src');
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { if (document.getElementById('espera')) anda(); else document.addEventListener('DOMContentLoaded', anda); }
  function sair() {
    if (!H.classList.contains('espera')) return;
    saiu = true;
    var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, e = document.getElementById('espera'), s = el('.ab-spot'), ag = document.getElementById('ag5');
    var lugar = ag && ag.shadowRoot && ag.shadowRoot.querySelector('#s-spot'), entrada = document.querySelector('.sroda, .sent, .e3, .e3-abre, .sr-ini');
    var a = s && s.getBoundingClientRect(), b = lugar && lugar.getBoundingClientRect();
    H.classList.remove('espera');
    if (!e || entrada || calmo || !a || !a.width || !b || !b.width || !e.animate) { H.classList.remove('ab-anda'); return; }
    H.classList.add('ab-sai');
    // o corpo ocupa 206 dos 320 do quadro e fica 26/320 abaixo do meio; no alto ele termina do tamanho do $pot de sempre
    var k = b.width * .8 / (a.width * 206 / 320), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height * .56 - a.top - a.height / 2 - a.width * 26 / 320 * k;
    var op = { duration: 460, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'forwards' };
    var voo = s.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * .9 + 'px,' + dy * .9 + 'px) scale(' + (k + (1 - k) * .1) + ')', opacity: 1, offset: .82 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')', opacity: 0 }], op);
    var alto = innerWidth < 600 ? 366 : 300;
    var sobe = 'translateY(' + -Math.max(0, innerHeight - alto) + 'px)'; // só transform e opacity: seguem lisos mesmo com a tela ainda trabalhando
    el('.ab-ceu').animate([{ transform: 'none', opacity: 1 }, { transform: sobe, opacity: 1, offset: .7 }, { transform: sobe, opacity: 0 }], op);
    voo.onfinish = voo.oncancel = function () { H.classList.remove('ab-sai', 'ab-anda'); };
  }
  window.SpotAbre = { sair: sair };
})();
