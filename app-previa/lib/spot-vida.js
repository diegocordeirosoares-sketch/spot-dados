/* A vida do $pot (29/12/2026, pedido do Diego): corpo que pesa e pula, rosto que vira, olhos que olham de verdade para onde a coisa está.
 * O desenho oficial não muda: aqui só se movem as peças que já existem (casco, visor, olhos, orelhas e antena). Nada de braço, boca ou seta.
 * Regra: todo gesto quer dizer alguma coisa. Parado, ele flutua devagar, pisca, balança e olha em volta; o quadro a quadro desliga quando ele assenta.
 * SpotVida.ligar(svg, prefixo, op) devolve:
 *   olha(x, y, ms)      vira o rosto, de -1 a 1 (y positivo = para baixo)
 *   para(alvo, ms)      olha para um elemento ou ponto {x, y} da tela
 *   gesto(nome)         chega | novidade | sobe | desce | toque | conta | feliz
 *   dorme(sim)          mercado fechado: os mesmos movimentos, mais devagar
 *   leva(vx, vy)        no ar, na ponta do dedo: o corpo pende para trás do movimento
 *   pousa()             soltou: cai, amassa e volta ao normal
 * op.interesse()        devolve o elemento que ele espia quando está parado (a novidade, o gráfico) */
(function (raiz) {
  'use strict';
  var calmo = raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NADA = { olha: function () {}, para: function () {}, gesto: function () {}, dorme: function () {}, leva: function () {}, pousa: function () {}, fim: function () {}, parado: function () { return true; } };
  // cada medida tem a própria mola: os olhos chegam primeiro, o rosto depois, e a antena por último
  var MOLAS = { ex: [420, 34], ey: [420, 34], fx: [150, 19], fy: [150, 19], y: [260, 17], s: [340, 15], r: [130, 13], a: [150, 7.5], p: [900, 60] };
  function f1(z) { return z.toFixed(1); }
  function ligar(svg, pre, op) {
    op = op || {};
    if (!svg || calmo) return NADA;
    var q = function (s) { return svg.querySelector(s); }, casco = q('#' + pre + 'shell'), olhos = q('#' + pre + 'eyes'), antena = q('#' + pre + 'antenna'), orelhas = q('#' + pre + 'ears');
    if (!casco || !olhos || !antena) return NADA;
    var NS = 'http://www.w3.org/2000/svg', g = function () { return document.createElementNS(NS, 'g'); };
    // a sombra do chão fica fora do corpo: quando ele pula, ela encolhe
    var corpo = g(), rosto = g(), sombra = q('ellipse[filter]'), brilho = casco.nextElementSibling, visor = [], n = brilho && brilho.nextElementSibling;
    while (n && n !== olhos) { visor.push(n); n = n.nextElementSibling; }
    var irmaos = [], k = sombra.nextElementSibling; while (k) { irmaos.push(k); k = k.nextElementSibling; }
    svg.appendChild(corpo); irmaos.forEach(function (e) { corpo.appendChild(e); });
    corpo.insertBefore(rosto, olhos); visor.forEach(function (e) { rosto.appendChild(e); });
    var olhar = g(); olhos.parentNode.insertBefore(olhar, olhos); olhar.appendChild(olhos); rosto.appendChild(olhar);
    var pq = orelhas ? orelhas.querySelectorAll('rect, text') : [];
    svg.classList.add('vida');
    /* 31/12 (Diego: "praticamente estático", "a sombra está imperceptível"): ele flutua devagar o tempo todo e a sombra no chão, agora escura de verdade, encolhe e clareia quando ele sobe.
     * Movimento do próprio navegador (translate e scale), por cima do que as molas fazem: não gasta quadro de JavaScript nem muda o desenho. */
    // 31/12 (Diego: "não precisa inventar muito, só fazer o que já está fazendo no app da loja"): são os dois laços da loja, a flutuação (sw-flutua2) e o passeio de lado (sw-deriva).
    // BASE: parte de um pouco mais baixo, para o cifrão da antena não sair pelo alto da tela. O passeio é para a direita, longe da fala
    var SOBE = 28, BASE = 26, LADO = 30, VOLTAS = 3, CICLO = 10200, flutua = [];
    svg.style.overflow = 'visible'; sombra.setAttribute('fill', '#000'); sombra.setAttribute('ry', '9'); sombra.setAttribute('rx', '86'); sombra.style.opacity = '.62';
    if (corpo.animate) {
      var qc = [], qs = [];
      for (var i = 0; i <= 90; i++) {
        var w = i / 90 * 2 * Math.PI, sobe = (1 - Math.cos(w * VOLTAS)) / 2, pende = Math.sin(w * VOLTAS), a = 2 * pende * Math.PI / 180, enc = 1 - .34 * sobe, lx = LADO * (.85 + Math.sin(w));
        // gira em volta do pé (172, 292), sem mudar a origem do desenho
        qc.push({ translate: f1(lx + 172 - 172 * Math.cos(a) + 292 * Math.sin(a)) + 'px ' + f1(BASE - SOBE * sobe + 292 - 172 * Math.sin(a) - 292 * Math.cos(a)) + 'px', rotate: f1(2 * pende) + 'deg' });
        qs.push({ opacity: f1(10 * (.7 - .34 * sobe)) / 10, translate: f1(lx + 173 * (1 - enc)) + 'px ' + f1(298 * (1 - enc) + BASE + 8) + 'px', scale: String(enc) });
      }
      flutua = [corpo.animate(qc, { duration: CICLO, iterations: Infinity }), sombra.animate(qs, { duration: CICLO, iterations: Infinity })];
    }
    var x = {}, v = {}, alvo = {}; Object.keys(MOLAS).forEach(function (c) { x[c] = v[c] = alvo[c] = 0; }); x.p = alvo.p = 1;
    var quadro = 0, antes = 0, vivo = true, dormindo = false, ocupado = 0, T = [];
    var f = function (z) { return z.toFixed(2); };
    function pinta() {
      var s = x.s, inc = x.fy;
      corpo.setAttribute('transform', 'translate(172 292) translate(0 ' + f(-Math.max(0, x.y)) + ') rotate(' + f(x.r) + ') scale(' + f(1 + s) + ' ' + f(1 - s * 1.15 + (x.y < 0 ? x.y / 300 : 0)) + ') translate(-172 -292)');
      sombra.setAttribute('transform', 'translate(173 298) scale(' + f(Math.max(.45, 1 - Math.max(0, x.y) / 90)) + ') translate(-173 -298)');
      rosto.setAttribute('transform', 'translate(' + f(x.fx * 17) + ' ' + f(inc * 15) + ')');
      // olhar para baixo encurta os olhos, como numa cabeça que se inclina
      olhar.setAttribute('transform', 'translate(' + f(x.ex * 23) + ' ' + f(x.ey * 15 + 186) + ') scale(1 ' + f(Math.max(.1, x.p) * (1 - Math.max(0, x.ey) * .16)) + ') translate(0 -186)');
      if (brilho) brilho.style.transform = 'translate(' + f(x.fx * -7) + 'px,' + f(inc * 5) + 'px)';
      antena.setAttribute('transform', 'rotate(' + f(x.a) + ' 172 98) translate(' + f(x.fx * 5) + ' ' + f(inc * 4) + ')');
      // virou para um lado: a orelha desse lado some um pouco atrás da cabeça e a outra aparece mais
      pq.forEach(function (e, i) { e.setAttribute('transform', 'translate(' + f(x.fx * -9) + ' ' + f(inc * -7) + ')'); });
    }
    function passo(t) {
      quadro = 0; if (!vivo) return;
      var dt = Math.min(.034, (t - (antes || t - 16)) / 1000), mexe = false; antes = t;
      for (var h = 0; h < 4; h++) Object.keys(MOLAS).forEach(function (c) {
        var m = MOLAS[c], d = dt / 4; v[c] += (m[0] * (alvo[c] - x[c]) - m[1] * v[c]) * d; x[c] += v[c] * d;
        if (c === 'y' && x.y < 0 && v.y < 0) { v.s += -v.y * .0011 * 6; v.y *= -.18; x.y = 0; } // bateu no chão: amassa
      });
      Object.keys(MOLAS).forEach(function (c) { if (Math.abs(alvo[c] - x[c]) > .003 || Math.abs(v[c]) > .02) mexe = true; });
      if (!mexe) Object.keys(MOLAS).forEach(function (c) { x[c] = alvo[c]; v[c] = 0; });
      pinta(); if (mexe) anda(); else antes = 0;
    }
    function anda() { if (!quadro && vivo) quadro = requestAnimationFrame(passo); }
    function depois(ms, fn) { var t = setTimeout(function () { T.splice(T.indexOf(t), 1); if (vivo) fn(); }, ms); T.push(t); }
    var volta = 0;
    function olha(a, b, ms) {
      a = Math.max(-1, Math.min(1, a)); b = Math.max(-1, Math.min(1, b));
      alvo.ex = a; alvo.ey = b; alvo.fx = a * .85; alvo.fy = b * .85; alvo.r = a * 4.5; v.a += (a - x.fx) * -60; anda();
      clearTimeout(volta); if (ms !== 0) volta = setTimeout(function () { olha(0, 0, 0); }, ms || 1500);
    }
    function centro() { var r = casco.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function para(al, ms) {
      if (!al) return; if (al.getBoundingClientRect) { var r = al.getBoundingClientRect(); if (!r.width) return; al = { x: r.left + Math.min(r.width, 160) / 2, y: r.top + r.height / 2 }; }
      var c = centro(), dx = al.x - c.x, dy = al.y - c.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 60); olha(dx / d * k, dy / d * k, ms);
    }
    function pisca(duas) { alvo.p = .08; anda(); depois(95, function () { alvo.p = 1; anda(); if (duas) depois(150, function () { pisca(); }); }); }
    function pula(forca) { v.s += 1.5; anda(); depois(95, function () { v.y += forca || 430; v.s -= 3.2; v.a += 90; anda(); }); }
    var GESTOS = {
      chega: function () { x.y = 0; x.s = .24; v.s = 0; v.a += 90; depois(110, function () { v.y += 150; anda(); }); anda(); /* sem esticar: o cifrão não pode sair pelo alto da tela */ depois(520, pisca); },
      novidade: function () { pula(520); depois(620, function () { pula(300); }); depois(1150, function () { pisca(true); }); if (raiz.SpotDesenho) SpotDesenho.pulsar(svg, pre); },
      sobe: function () { olha(x.fx, -.9, 1300); v.s -= 2.6; v.a += 70; anda(); },
      desce: function () { olha(x.fx, .95, 1300); v.s += 2.4; v.a -= 50; anda(); },
      toque: function () { v.s += 3.6; v.a += 130; anda(); depois(130, function () { pisca(); }); depois(330, function () { v.y += 200; anda(); }); },
      conta: function () { v.y += 150; v.r += 40; anda(); depois(420, function () { v.y += 110; v.r -= 50; anda(); }); },
      feliz: function () { pula(480); v.r += 120; depois(560, function () { pula(380); v.r -= 150; }); }
    };
    function gesto(nome) { if (dormindo && nome !== 'toque' && nome !== 'novidade') return; ocupado = Date.now() + 1800; if (GESTOS[nome]) GESTOS[nome](); }
    // parado: pisca com frequência de gente, e a cada poucos segundos espia o que interessa na tela
    var vez = 0, tI, fora = 0, lado = 1, olhou = 1;
    // 01/01 (Diego: "às vezes fica olhando para a direita, onde não tem nada"): perto da borda ele só olha para dentro da tela, ora de lado, ora para baixo
    function espia(forca, baixo, ms) {
      var c = centro().x / innerWidth, d = c > .6 ? -1 : c < .4 ? 1 : 0; olhou = -olhou;
      if (!d) olha(olhou * forca, baixo, ms); else if (olhou < 0) olha(d * forca, baixo, ms); else olha(d * .25, .8, ms);
    }
    function aVista() { if (document.hidden || !svg.isConnected) return false; var r = svg.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; }
    function ocioso() {
      clearTimeout(tI); if (!vivo) return; if (svg.isConnected) fora = 0; else if (++fora > 3) { vivo = false; return; } // a tela foi redesenhada: esta cópia acabou
      tI = setTimeout(ocioso, dormindo ? 2600 : 1500 + Math.random() * 1200);
      if (!aVista() || Date.now() < ocupado) return; vez++;
      // mercado fechado: as mesmas coisas, com calma (era só respirar, e no feriado ele parecia parado)
      if (dormindo) { if (vez % 3 === 0) espia(.7, .2, 1400); else if (vez % 3 === 2) { lado = -lado; v.r += lado * 34; v.a += lado * 80; anda(); } else { v.s += .8; pisca(); } return; }
      if (vez % 4 === 2) { lado = -lado; v.r += lado * 45; v.a += lado * 100; v.s += 1.1; anda(); depois(360, function () { pisca(); }); return; } // balança de leve, um lado de cada vez
      if (vez % 4 === 0) { var i = op.interesse && op.interesse(); if (i) { para(i, 1500); return; } espia(.8, .35, 1200); return; }
      pisca(vez % 5 === 0);
    }
    function chegou() { if (!vivo || !svg.isConnected) { raiz.removeEventListener('spot-aba', chegou); return; } if (aVista() && svg.getClientRects().length) { ocupado = Date.now() + 1500; GESTOS.chega(); } }
    raiz.addEventListener('spot-aba', chegou);
    pinta(); ocioso();
    return { olha: function (a, b, ms) { ocupado = Date.now() + 1500; olha(a, b, ms); }, para: function (a, ms) { ocupado = Date.now() + (ms || 1500); para(a, ms); }, gesto: gesto, pisca: pisca,
      // 30/12 (Diego: "não estou conseguindo mover o spot"): na ponta do dedo ele fica no ar, pende para trás e olha para onde vai
      leva: function (vx, vy) { ocupado = Date.now() + 1500; clearTimeout(volta); var l = function (z, m) { return Math.max(-m, Math.min(m, z)); }; alvo.y = 9; alvo.r = l(vx * 16, 15); alvo.ex = alvo.fx = l(vx * 1.6, 1); alvo.ey = alvo.fy = l(vy * 1.6, 1); v.a += l(vx * -40, 50); anda(); },
      pousa: function () { ocupado = Date.now() + 1500; alvo.y = alvo.r = 0; v.y -= 260; olha(0, 0, 0); depois(420, function () { pisca(); }); },
      dorme: function (s) { if (dormindo !== !!s) vez = 0; dormindo = !!s; flutua.forEach(function (a) { a.playbackRate = dormindo ? .85 : 1; }); }, parado: function () { return !quadro; }, medidas: function () { return Object.assign({}, x); },
      fim: function () { vivo = false; raiz.removeEventListener('spot-aba', chegou); flutua.forEach(function (a) { a.cancel(); }); cancelAnimationFrame(quadro); clearTimeout(volta); clearTimeout(tI); T.forEach(clearTimeout); } };
  }
  /* arrastar com o dedo (30/12): passou de 8 px, ele vem junto; menos que isso é toque. Um risco muito rápido (rolar a tela por cima dele) não vale.
   * op: comeca(), move(dx, dy, vx, vy), solta(valeu) */
  function pegavel(el, op) {
    var id = null, x0, y0, t0, ux, uy, ut, foi = false, engole = 0;
    el.style.touchAction = 'none'; el.style.webkitUserSelect = el.style.userSelect = 'none'; el.style.webkitTouchCallout = 'none';
    ['contextmenu', 'dragstart', 'selectstart'].forEach(function (n) { el.addEventListener(n, function (e) { e.preventDefault(); }); });
    el.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); e.stopPropagation(); }, { passive: false });
    el.addEventListener('pointerdown', function (e) { if (id !== null || e.button > 0) return; id = e.pointerId; foi = false; x0 = ux = e.clientX; y0 = uy = e.clientY; t0 = ut = e.timeStamp; });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return; var dx = e.clientX - x0, dy = e.clientY - y0;
      if (!foi) { if (Math.hypot(dx, dy) < 8) return; if (op.comeca() === false) { id = null; return; } foi = true; try { el.setPointerCapture(id); } catch (er) {} }
      e.stopPropagation(); var dt = Math.max(8, e.timeStamp - ut); op.move(dx, dy, (e.clientX - ux) / dt, (e.clientY - uy) / dt); ux = e.clientX; uy = e.clientY; ut = e.timeStamp;
    });
    function fim(e) { if (e.pointerId !== id) return; id = null; if (!foi) return; foi = false; engole = Date.now() + 400; op.solta(e.type === 'pointerup' && e.timeStamp - t0 > 160); }
    el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
    el.addEventListener('click', function (e) { if (Date.now() < engole) { engole = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  }
  /* o que ele não pode cobrir: textos, botões, figuras pequenas e a linha do gráfico. O vazio em volta da linha é livre. fora: seletor do que não conta */
  function caixas(raizes, fora) {
    var L = [], H = innerHeight, poe = function (r, f, peso) { if (r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < H) L.push([r.left - f, r.top - f, r.right + f, r.bottom + f, peso || 1]); };
    var ve = function (e) { return !(fora && e.closest(fora)) && (e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : e.getClientRects().length > 0); };
    raizes.forEach(function (raizE) {
      if (!raizE) return; var w = document.createTreeWalker(raizE, NodeFilter.SHOW_TEXT), g = document.createRange(), n;
      while ((n = w.nextNode())) { if (!n.data.trim() || !ve(n.parentElement)) continue; g.selectNodeContents(n); [].forEach.call(g.getClientRects(), function (r) { poe(r, 1); }); }
      raizE.querySelectorAll('button, nav, img, circle, i, input').forEach(function (e) { if (!ve(e)) return; var r = e.getBoundingClientRect(); if (e.localName === 'nav' || r.width < innerWidth * .62 && r.height < H * .2) poe(r, 0, e.localName === 'button' || e.localName === 'nav' || e.localName === 'input' ? 5 : 1); });
      raizE.querySelectorAll('svg path[fill=none]').forEach(function (l) { if ((l.getAttribute('d') || '').length < 60 || l.closest('button') || !ve(l)) return; var m = l.getScreenCTM(), t = l.getTotalLength(); if (!m || l.getBoundingClientRect().width < 120) return; for (var d = 0; d <= t; d += 6) { var q = l.getPointAtLength(d), x = q.x * m.a + m.e, y = q.y * m.d + m.f; poe({ left: x - 3, top: y - 3, right: x + 3, bottom: y + 3, width: 6, height: 6 }, 0); } });
    });
    return L;
  }
  /* o lugar livre mais perto de onde a pessoa soltou: nunca em cima de número, texto, botão ou da linha. caixas: [esq, alto, dir, baixo]; b: limites iguais */
  function perto(x, y, w, h, caixas, b) {
    var cobre = function (px, py) { var a = 0; for (var i = 0; i < caixas.length; i++) { var c = caixas[i], ix = Math.min(px + w, c[2]) - Math.max(px, c[0]), iy = Math.min(py + h, c[3]) - Math.max(py, c[1]); if (ix > 0 && iy > 0) a += ix * iy * (c[4] || 1); } return a / (w * h); };
    var lim = function (z, m, n) { return Math.max(m, Math.min(n, z)); }; x = lim(x, b[0], b[2] - w); y = lim(y, b[1], b[3] - h);
    var melhor = { x: x, y: y, c: cobre(x, y) }, nota = melhor.c; if (melhor.c < .01) return melhor;
    for (var r = 6; r <= 420; r += 6) for (var k = 0, n = Math.max(12, Math.round(r / 5)); k < n; k++) {
      var px = lim(x + Math.cos(k / n * 6.2832) * r, b[0], b[2] - w), py = lim(y + Math.sin(k / n * 6.2832) * r, b[1], b[3] - h), c = cobre(px, py);
      if (c < .01) return { x: px, y: py, c: c }; if (r < 200 && c + r / 1500 < nota) { nota = c + r / 1500; melhor = { x: px, y: py, c: c }; }
    }
    return melhor;
  }
  raiz.SpotVida = { ligar: ligar, pegavel: pegavel, perto: perto, caixas: caixas };
})(typeof window !== 'undefined' ? window : globalThis);
