/* A entrada nova (26/12/2026, aprovada pelo Diego em 25/12): a abertura em 3D e três passos, objetivo, valor e aviso.
   Entra no lugar de lib/spot-entrada.js, com a mesma chamada: SpotEntrada.inicio(op). Continua valendo um objetivo por vez:
   trocar encerra o anterior (a tela "Trocar de objetivo?" conta antes o que para) e o mesmo objetivo só muda valor, data e aviso.
   Estilos só daqui (tudo começa por e3-), para não esbarrar no painel.css nem ele aqui.
   Opções a mais, todas dispensáveis: op.mes [números, um mês de fechamentos, para o gráfico do aviso], op.aoEntrar(j) (a pessoa
   entrou com o e-mail e os dados dela voltaram; sem isso, o app recarrega) e o segundo argumento de aoTerminar(p, {aviso, entrou}). */

// ---------- a abertura em 3D ----------
// Abertura do $pot. SpotAbertura.abrir({ modo, alvo, destino, aoFim }) cobre a tela, toca e sai sozinha.
// modo 'longa' (primeira vez, 5 s): pergunta, resposta, o que o app faz e convite. modo 'curta' (1,2 s): $pot e o nome.
// destino {x, y, larg, titulo: {x, y, tamanho, linha}}: onde o $pot e a pergunta ficam na próxima tela; os dois voam até lá no fim.
// destino.esconder: o título e o $pot da próxima tela; ficam ocultos até os da abertura chegarem no lugar.
// aoSair(motivo): chamado quando os textos começam a sair, para acender a tela de baixo. aoFim(motivo): quando a abertura já saiu.
// O relógio começa na hora: se o 3D não chegar a tempo, a mesma abertura segue com o desenho parado.
(function () {
  var PERGUNTA = '<span>Quanto vale</span><span>um dólar?</span>', RESPOSTA = 'Depende do seu objetivo e de quanto tempo você pode esperar.', CONVITE = 'Vou ajudar você no seu planejamento.', CHAMADA = 'Vamos lá?';
  var FIM = { longa: 5, curta: 1.2 }, SAIDA = { longa: .42, curta: .28 }, ESPERA = { longa: .85, curta: .3 }, GUARDA = 'spot-3d-v1';
  var T = { resp: 1.05, desce: 1.42, anda: 1.75, chega: 3.05, conv: 3.2, sai: 4.58 };
  var LINHA = [.62, .5, .66, .9, .74, .52, .6, .36, .44, .22, 0]; // desenho do dólar, sem número: 0 é a linha do "seu preço"
  var preso = null, chegando = null;
  // o motor 3D (633 KB) só desce para quem vai ver a abertura; o app de todo dia não o carrega
  function motor3d() {
    if (window.SpotMotor) return Promise.resolve();
    if (!chegando) { chegando = new Promise(function (ok, erro) { var s = document.createElement('script'); s.src = 'lib/spot3d-motor.js?v=1'; s.onload = ok; s.onerror = function () { chegando = null; erro(new Error('motor')); }; document.head.appendChild(s); }); chegando.catch(function () {}); }
    return chegando;
  }
  function lim(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function suave(v) { v = lim(v); return v * v * (3 - 2 * v); }
  function solta(v) { v = lim(v); return 1 - Math.pow(1 - v, 3); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function pulso(t, d) { return t < 0 || t > d ? 0 : Math.pow(Math.sin(Math.PI * t / d), .7); }
  function mola(t, forca) { return t < 0 ? 0 : forca * Math.exp(-4.2 * t) * Math.sin(15 * t); }
  function baixar(url) { // guarda o modelo no aparelho: da segunda vez em diante não usa internet
    if (preso) return preso;
    var rede = function () { return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r; }); }, tem = false;
    try { tem = !!window.caches; } catch (e) {}
    preso = (tem ? caches.open(GUARDA).then(function (c) {
      return c.match(url).then(function (m) { return m || rede().then(function (r) { return c.put(url, r.clone()).catch(function () {}).then(function () { return r; }); }); });
    }).catch(rede) : rede()).then(function (r) { return r.arrayBuffer(); });
    preso.catch(function () { preso = null; });
    return preso;
  }
  function altura(k) { var n = LINHA.length - 1, i = Math.min(n - 1, Math.floor(k * n)), f = k * n - i; return mix(LINHA[i], LINHA[i + 1], f * f * (3 - 2 * f)); }
  function medidas(L, A) {
    var w = Math.min(L, 460), x0 = L / 2 - w * .35, x1 = L / 2 + w * .29, topo = A * .47, alto = Math.min(A * .15, 120);
    return { x0: x0, x1: x1, topo: topo, alto: alto, eixo: topo + alto + 30, ponto: function (k) { return { x: mix(x0, x1, k), y: topo + altura(k) * alto }; } };
  }
  // tudo que se move sai daqui: o mesmo t dá sempre a mesma tela. entra = quando o 3D ficou pronto
  function pose(modo, t, L, A, entra, destino) {
    var w = Math.min(L, 460), p = { giro: 0, inclina: 0, tomba: 0, antena: 0, pisca: 0, olharX: 0, olharY: 0, perg: 0, resp: 0, conv: 0, cham: 0, nome: 0, anda: 0, graf: 0, sino: -1, fundo: 1 };
    var sai = FIM[modo] - SAIDA[modo];
    if (modo === 'curta') {
      var c = Math.min(w * .27, 124); p.x = L / 2 - c * .8; p.y = A * .44; p.larg = c * mix(.94, 1, solta(t / .25)); p.alfa = lim(t / .12);
      p.pisca = pulso(t - .2, .2); p.antena = mola(t - .2, .16); p.nome = solta((t - .3) / .28);
      if (t > sai) { var s = (t - sai) / SAIDA.curta; p.alfa *= 1 - lim(s / .5); p.nome *= 1 - lim(s / .5); p.fundo = 1 - suave((s - .3) / .7); }
      return p;
    }
    var m = medidas(L, A), e = Math.min(ESPERA.longa, Math.max(.05, entra || 0)), k = (t - e) / 1.05, g = Math.min(w * .54, 230), peq = Math.min(w * .22, 92), med = Math.min(w * .34, 144);
    p.alfa = lim((t - e) / .15);
    p.perg = solta((t - .05) / .35); p.resp = solta((t - T.resp) / .35) * (1 - lim((t - T.conv + .2) / .18)); p.conv = solta((t - T.conv) / .3); p.cham = solta((t - T.conv - .35) / .3);
    // 1. gira: USD, frente, BRL, frente
    p.giro = k < .62 ? mix(1, -.8, suave((k / .62 - .16) / .84)) : mix(-.8, 0, solta((k - .62) / .38)); p.tomba = k < .62 ? mix(-.07, .05, suave(k / .62)) : mix(.05, 0, solta((k - .62) / .38));
    p.antena = mola(t - e - .75, .28);
    // 2. desce para o começo da linha e anda na ponta dela, inclinando com a subida e a queda
    var a = m.ponto(0), d = suave((t - T.desce) / (T.anda - T.desce)); p.anda = lim((t - T.anda) / (T.chega - T.anda)); p.anda = mix(p.anda, suave(p.anda), .5); p.graf = suave((t - T.desce) / .35); p.preco = suave((t - 2.15) / .3);
    var q = m.ponto(p.anda), pe = peq * .4; p.x = mix(L / 2, a.x, d); p.y = mix(A * .53, a.y - pe, d); p.larg = mix(g * mix(.88, 1, solta((t - e) / .3)), peq, d);
    if (t >= T.anda) { var q2 = m.ponto(Math.min(1, p.anda + .03)), q1 = m.ponto(Math.max(0, p.anda - .03)), incl = (q2.y - q1.y) / (q2.x - q1.x || 1), v = Math.sin(Math.PI * p.anda); p.x = q.x; p.y = q.y - pe; p.tomba += -.16 * Math.max(-1, Math.min(1, incl)) * Math.min(1, v * 3); p.giro += .3 * Math.min(1, v * 2.2); p.olharX = .8 * Math.min(1, v * 3); p.olharY = -.35 * p.olharX; p.antena += .12 * Math.sin(t * 13) * v; }
    // 3. chegou no preço: avisa, cresce e convida
    p.sino = t - T.chega; p.antena += mola(t - T.chega, .42); p.pisca = Math.max(pulso(t - T.chega - .06, .17), pulso(t - 4.3, .17));
    var f = suave((t - T.conv) / .42); p.x = mix(p.x, L / 2, f); p.y = mix(p.y, m.topo - pe * .2 + med * .05, f); p.larg = mix(p.larg, med, f); p.graf *= 1 - .999 * f;
    var ac = pulso(t - 3.7, .42); p.inclina = .26 * ac; p.tomba += -.09 * ac;
    // 4. voa para o lugar do $pot na próxima tela
    if (t > sai) {
      var z = (t - sai) / SAIDA.longa, tx = 1 - lim(z / .4), o = destino || { x: L / 2, y: A * .2, larg: med }, vo = suave(z);
      p.perg = destino && destino.titulo ? 1 : p.perg * tx; p.voo = vo; p.conv *= tx; p.cham *= tx; p.x = mix(p.x, o.x, vo); p.y = mix(p.y, o.y, vo); p.larg = mix(p.larg, o.larg, vo); p.fundo = 1 - suave((z - .3) / .6); p.alfa = 1 - lim((z - .9) / .1); if (destino && destino.titulo) p.perg = z < .9 ? 1 : 0;
    }
    return p;
  }
  function abrir(o) {
    var modo = o.modo || 'longa', alvo = o.alvo || document.body, base = o.base || '', calma = o.movimentoReduzido != null ? o.movimentoReduzido : matchMedia('(prefers-reduced-motion: reduce)').matches;
    var el = document.createElement('div'); el.className = 'e3-abre'; el.setAttribute('role', 'img');
    el.setAttribute('aria-label', modo === 'longa' ? 'Quanto vale um dólar? ' + RESPOSTA + ' ' + CONVITE + ' ' + CHAMADA : '$pot');
    el.innerHTML = '<svg aria-hidden="true"></svg><canvas></canvas><img alt="" src="' + base + 'spot-parado.webp"><b>$pot</b><p class="e3-perg">' + PERGUNTA + '</p><p class="e3-resp">' + RESPOSTA + '</p><p class="e3-conv">' + CONVITE + '<strong>' + CHAMADA + '</strong></p>';
    alvo.appendChild(el);
    var $ = function (s) { return el.querySelector(s); }, svg = $('svg'), tela = $('canvas'), img = $('img'), nome = $('b'), perg = $('.e3-perg'), resp = $('.e3-resp'), conv = $('.e3-conv'), cham = $('strong');
    var L = el.clientWidth, A = el.clientHeight, m = medidas(L, A), motor = null, plano = false, entra = 0, ini = performance.now(), acabou = false, toque = null, extra = 0, ult = null, quadro = 0;
    var c = pose('curta', .8, L, A); nome.style.left = (c.x + c.larg * .82) + 'px'; nome.style.top = (c.y + 2) + 'px'; nome.style.fontSize = (c.larg * .62) + 'px';
    perg.style.top = (A * .135) + 'px'; resp.style.top = conv.style.top = Math.max(A * .715, m.eixo + 36) + 'px';
    var y0 = m.topo, dia = m.x1;
    svg.innerHTML = '<g><path d="M' + m.x0 + ' ' + m.eixo + 'H' + dia + '" stroke="#8191a5" stroke-opacity=".45" stroke-width="1.5"/><circle cx="' + m.x0 + '" cy="' + m.eixo + '" r="3.5" fill="#8191a5"/><circle cx="' + dia + '" cy="' + m.eixo + '" r="3.5" fill="#8191a5"/>' +
      '<text x="' + m.x0 + '" y="' + (m.eixo + 22) + '" text-anchor="middle" fill="#B2BFD6">hoje</text><text x="' + dia + '" y="' + (m.eixo + 22) + '" text-anchor="middle" fill="#B2BFD6">seu dia</text>' +
      '<g class="e3-p0"><path d="M' + (m.x0 - 14) + ' ' + y0 + 'H' + (L - 18) + '" stroke="#EFC55E" stroke-width="2" stroke-dasharray="7 6"/><text x="' + (m.x0 - 14) + '" y="' + (y0 - 11) + '" fill="#EFC55E" style="font-size:16px">seu preço</text></g>' +
      '<path class="e3-l0" fill="none" stroke="#FFF8EB" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle class="e3-m0" cy="' + m.eixo + '" r="5" fill="#FFF8EB"/></g><circle class="e3-s0" fill="none" stroke="#EFC55E" stroke-width="3"/>';
    var preco = $('.e3-p0'), linhas = perg.children, casas = null, gr = $('g'), traco = $('.e3-l0'), marca = $('.e3-m0'), onda = $('.e3-s0');
    function some(x, v, dy) { x.style.opacity = v; if (dy) x.style.transform = 'translateY(' + ((1 - v) * dy) + 'px)'; }
    // a pergunta viaja, linha por linha, até virar o título da próxima tela
    function voar(v) {
      var d = o.destino && o.destino.titulo; if (!d) return;
      if (!v) { if (casas) { casas = null; [0, 1].forEach(function (i) { linhas[i].style.transform = ''; }); } return; }
      if (!casas) { var b = el.getBoundingClientRect(), f = parseFloat(getComputedStyle(perg).fontSize); perg.style.transform = 'none'; casas = [0, 1].map(function (i) { var q = linhas[i].getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top + q.height / 2, k: d.tamanho / f }; }); }
      perg.style.transform = 'none';
      casas.forEach(function (c, i) { var k = mix(1, c.k, v), y = mix(c.y, d.y + d.linha * (i + .5), v); linhas[i].style.transform = 'translate(' + (mix(c.x, d.x, v) - c.x) + 'px,' + (y - c.y) + 'px) scale(' + k + ')'; });
    }
    function escrever(p) {
      nome.style.opacity = p.nome; nome.style.transform = 'translate(' + ((1 - p.nome) * -18) + 'px,-50%)';
      some(perg, p.perg, 14); some(resp, p.resp, 10); some(conv, p.conv, 10); some(cham, p.cham, 8); gr.style.opacity = p.graf; preco.style.opacity = p.preco || 0; voar(p.voo || 0); if (p.voo && p.alfa < 1) destapar(true);
      if (p.graf > 0) { var d = '', n = Math.max(1, Math.round(p.anda * 90)); for (var i = 0; i <= n; i++) { var q = m.ponto(p.anda * i / n); d += (i ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); } traco.setAttribute('d', d); marca.setAttribute('cx', mix(m.x0, m.x1, p.anda)); }
      var s = lim(p.sino / .55), f = m.ponto(1); onda.setAttribute('cx', f.x); onda.setAttribute('cy', f.y - 32); onda.setAttribute('r', 40 + 46 * solta(s)); onda.style.opacity = p.sino > 0 && s < 1 ? .9 * (1 - s) : 0;
      // o fundo some sem levar o $pot junto: ele ainda está voando para a próxima tela
      el.style.background = p.fundo >= 1 ? '' : 'none'; veu.style.opacity = p.fundo < 1 ? p.fundo : 0;
    }
    var veu = document.createElement('div'); veu.style.cssText = 'position:absolute;inset:0;opacity:0;background:var(--abre-fundo,radial-gradient(120% 52% at 50% 38%,rgba(46,92,160,.34),transparent),linear-gradient(#0b1220,#070b13 30%,#04070c 62%,#000))'; el.insertBefore(veu, svg);
    function fim(motivo) { if (acabou) return; acabou = true; cancelAnimationFrame(quadro); destapar(true); if (motor) motor.limpar(); el.remove(); if (o.aoFim) o.aoFim(motivo); }
    function fechar(motivo) { // pular: some depressa, de onde estiver
      if (acabou || el.dataset.sai) return; el.dataset.sai = 1; saiu(motivo); el.style.pointerEvents = 'none'; el.style.transition = 'opacity 140ms ease'; el.style.opacity = 0; setTimeout(function () { fim(motivo); }, 140);
    }
    function desenhar(t) {
      var p = pose(modo, Math.max(0, t), L, A, entra, o.destino);
      if (toque) { // resposta ao toque: pisca, balança a antena e olha para o dedo
        var q = toque.d, f = suave(q / .12) * (1 - suave((q - .7) / .25)); p.pisca = Math.max(p.pisca, pulso(q - .05, .18)); p.antena += mola(q, .32);
        p.olharX = mix(p.olharX, toque.x, f); p.olharY = mix(p.olharY, toque.y, f); p.giro += toque.x * .28 * f; p.inclina += -toque.y * .2 * f;
      }
      ult = p;
      if (motor) { tela.style.opacity = p.alfa; motor.desenhar(p); }
      else if (plano) { var w = p.larg * 346 / 270; img.style.display = 'block'; img.style.width = w + 'px'; img.style.opacity = p.alfa; img.style.transform = 'translate(' + (p.x - w / 2) + 'px,' + (p.y - w * .5) + 'px) rotate(' + (-p.tomba) + 'rad)'; }
      escrever(p); return p;
    }
    var parada = 0, avisou = false;
    var tapados = o.destino && o.destino.esconder || [];
    function destapar(v) { tapados.forEach(function (x) { x.style.visibility = v ? '' : 'hidden'; }); }
    destapar(modo !== 'longa');
    function saiu(motivo) { if (motivo !== 'fim' && motivo !== 'parada' || calma) destapar(true); if (!avisou) { avisou = true; if (o.aoSair) o.aoSair(motivo); } }
    function passo(agora) {
      if (acabou) return;
      var t = (agora - ini) / 1000;
      if (!motor && !plano && t > ESPERA[modo]) { plano = true; entra = ESPERA[modo]; tela.style.display = 'none'; }
      // toque no mascote: o filme espera a reação terminar
      if (toque) { toque.d = t - toque.t; if (toque.d > .95) { ini += (t - toque.t) * 1000; t = toque.t; toque = null; } else t = toque.t; }
      if (t >= FIM[modo] - SAIDA[modo]) saiu(motor ? 'fim' : 'parada'); desenhar(t); if (t >= FIM[modo]) return fim(motor ? 'fim' : 'parada');
      quadro = requestAnimationFrame(passo);
    }
    el.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); if (acabou || calma) return fechar('pulou');
      var q = el.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top, t = (performance.now() - ini) / 1000;
      if (motor && ult && !toque && extra < 2 && t < FIM[modo] - SAIDA[modo] && Math.abs(x - ult.x) < ult.larg * .66 && y > ult.y - ult.larg * .66 && y < ult.y + ult.larg * .42) {
        var lado = function (v) { return Math.max(-1, Math.min(1, v / (ult.larg * .4))); }; toque = { t: t, d: 0, x: lado(x - ult.x), y: lado(ult.y - y) }; extra++;
      } else fechar('pulou');
    });
    if (calma) { // movimento reduzido: tudo parado, com tempo de ler
      plano = true; tela.style.display = 'none'; var w = Math.min(L * .36, 150) * 346 / 270; img.style.cssText = 'display:block;width:' + w + 'px;transform:translate(' + (modo === 'longa' ? L / 2 - w / 2 : c.x - w / 2) + 'px,' + ((modo === 'longa' ? A * .4 : A * .44) - w * .42) + 'px)';
      if (modo === 'longa') { perg.style.opacity = resp.style.opacity = conv.style.opacity = 1; resp.style.top = (A * .555) + 'px'; conv.style.top = (A * .72) + 'px'; } else { nome.style.opacity = 1; nome.style.transform = 'translateY(-50%)'; img.style.width = (c.larg * 346 / 270) + 'px'; }
      gr.style.opacity = onda.style.opacity = 0; if (!o.manual) parada = setTimeout(function () { fechar('parada'); }, modo === 'longa' ? 6000 : 900);
    } else {
      Promise.resolve().then(function () { if (o.falhar) throw new Error('teste'); motor3d(); return baixar(base + 'spot.glb'); })
        .then(function (glb) { if (!plano && !acabou) return motor3d().then(function () { return window.SpotMotor.criar(tela, glb); }); })
        .then(function (n) {
          if (!n) return; if (plano || acabou) { n.limpar(); return; }
          n.tamanho(L, A); entra = o.manual ? .05 : (performance.now() - ini) / 1000; motor = n;
          tela.addEventListener('webglcontextlost', function () { if (!acabou) fechar('falha'); });
        }).catch(function () { if (o.manual) plano = true; });
      if (!o.manual) quadro = requestAnimationFrame(passo);
    }
    return { el: el, fechar: fechar, parar: function () { clearTimeout(parada); fim('troca'); }, pronto: function () { return !!motor || plano; }, quadro: desenhar, tocar: function (d, x, y) { toque = d == null ? null : { d: d, x: x, y: y }; } };
  }
  window.SpotAbertura = { abrir: abrir, baixar: baixar, preparar: function (base) { motor3d(); baixar(base + 'spot.glb').catch(function () {}); }, pose: pose, FIM: FIM, SAIDA: SAIDA };
})();

// ---------- os três passos ----------
(function (raiz) {
  'use strict';
  var FOTOS = 'imagens/entrada/', MEIO = 'spot-entrada-meio';
  var CALMO = false; try { CALMO = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) {}

  // ---------- os objetivos. id, quem e conta são os que o app já guarda; nome vai para a conta quando a pessoa tem um para ela ----------
  var P = [1e3, 2e3, 3e3, 5e3, 1e4, 2e4], F = [500, 1e3, 2e3, 3e3, 5e3, 1e4], G = [1e4, 3e4, 5e4, 1e5, 3e5, 5e5], R = [5e4, 1e5, 2e5, 3e5, 5e5, 1e6], V = [1e3, 5e3, 1e4, 2e4, 5e4, 1e5];
  function L(k, id, quem, conta, t, ic, foto, v, nome, pos) { return { k: k, id: id, quem: quem, conta: conta, t: t, ic: ic, foto: foto, v: v, nome: nome || '', pos: pos || '50%' }; }
  var LADOS = [
    L('viagem', 'viagem', 'pessoa', 'paga', 'Vou viajar', 'mala', 'aeroporto', P, '', '92%'),
    L('estudo', 'estudo', 'pessoa', 'paga', 'Estudo fora', 'estudo', 'estudo', V, 'Estudo'),
    L('familia', 'familia', 'pessoa', 'paga', 'Mando para a família', 'familia', 'globo', F, 'Família', '80%'),
    L('paga-p', 'paga', 'pessoa', 'paga', 'Pago contas lá fora', 'conta', 'notas', [500, 1e3, 2e3, 5e3, 1e4, 2e4]),
    L('investe', 'investe', 'pessoa', 'paga', 'Invisto lá fora', 'graf', 'investe', V, 'Investimento'),
    L('imovel', 'imovel', 'pessoa', 'paga', 'Imóvel lá fora', 'casa', 'imovel', R, 'Imóvel', '78%'),
    L('mudanca', 'mudanca', 'pessoa', 'paga', 'Vou morar fora', 'caixa', 'cidade', V, 'Mudança', '82%'),
    L('paga-e', 'paga', 'empresa', 'paga', 'Importo', 'cont', 'importa', G),
    L('empresa', 'empresa', 'empresa', 'paga', 'Capital lá fora', 'emp', 'cidade', G, 'Capital lá fora', '20%'),
    L('recebe-p', 'recebe', 'pessoa', 'recebe', 'Recebo de fora', 'nota', 'notas', P),
    L('recebe-e', 'recebe', 'empresa', 'recebe', 'Exporto', 'navio', 'exporta', G),
    L('familia-r', 'familia', 'pessoa', 'recebe', 'Recebo da família', 'familia', 'globo', F, 'Família', '100%'),
    L('investe-r', 'investe', 'pessoa', 'recebe', 'Trago investimento', 'graf', 'investe', V, 'Investimento'),
    L('imovel-r', 'imovel', 'pessoa', 'recebe', 'Recebo de imóvel', 'casa', 'imovel', R, 'Imóvel', '78%'),
    L('outro-r', 'recebe', 'pessoa', 'recebe', 'Outro recebimento', 'conta', 'neutra', V, 'Outro recebimento', '70%')
  ];
  var ACOMPANHA = { k: 'acompanha', id: 'acompanha', quem: '', t: 'Só acompanho', conta: 'acompanha', v: [], nome: '' };
  var IC = { mala: '<rect x="4" y="7.5" width="16" height="12" rx="2.5"/><path d="M9 7.5v-2A1.5 1.5 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500v2M9 7.500v12M15 7.500v12"/>', estudo: '<path d="M2.500 9.500 12 5l9.500 4.500L12 14z"/><path d="M6.500 11.500v4.500c3 2.500 8 2.500 11 0v-4.500"/>', familia: '<circle cx="8.500" cy="8.500" r="3"/><circle cx="16.500" cy="10" r="2.300"/><path d="M3 19c.4-3.500 2.600-5.300 5.500-5.300S13.600 15.500 14 19M15.500 14.800c2.800-.4 5 1.200 5.500 4.200"/>', conta: '<rect x="3.500" y="6" width="17" height="12.500" rx="2.500"/><path d="M3.500 10.500h17M7 15h3.500"/>', graf: '<path d="M4 17 9.500 11l3.500 3.500L20 7"/><path d="M15.500 7H20v4.500"/>', casa: '<path d="M4 11 12 4.500 20 11v8.500h-5.500V14h-5v5.500H4z"/>', cont: '<rect x="3" y="7" width="18" height="11" rx="1.500"/><path d="M7.500 7v11M12 7v11M16.500 7v11"/>', caixa: '<path d="M4 8 12 4l8 4v8.500L12 20.500 4 16.500z"/><path d="M4 8l8 4 8-4M12 12v8.500"/>', emp: '<rect x="5" y="4" width="14" height="16" rx="1.500"/><path d="M9 8.500h1.500M13.500 8.500H15M9 12h1.500M13.500 12H15M10 20v-4h4v4"/>', nota: '<rect x="3" y="6.500" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.500"/><path d="M6.500 12h.01M17.500 12h.01"/>', navio: '<path d="M3.500 14h17l-2.500 5.500H6z"/><path d="M6.500 14V9.500h11V14M10 9.500V6h4v3.500"/>' };
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  var CSS = [
    '@font-face{font-family:"Manrope E3";font-weight:200 800;font-style:normal;font-display:swap;src:url(fontes/manrope-variavel.woff2) format("woff2")}',
    '.e3{--t:#FFF8EB;--c:#B2BFD6;--c3:#9BA9C3;--al:#EFC55E;--br:#6FA8DC;--s1:#0F1A2C;--s2:#1A2840;--b0:#0B1322;--b1:#060A13;--bt:#2F6BA8;--ln:rgba(200,220,250,.1);--m1:cubic-bezier(.3,1.25,.4,1);--m2:cubic-bezier(.2,.85,.25,1);--e3f:"Manrope E3",Manrope;',
    'position:fixed;inset:0;z-index:2000;overflow:hidden;overflow:clip;color:var(--t);background:var(--ceu-app);font:450 15px/1.4 var(--e3f),-apple-system,system-ui,sans-serif;font-variant-numeric:tabular-nums;word-spacing:.07em;text-align:left;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;-webkit-text-size-adjust:100%;color-scheme:dark;transition:opacity .42s}',
    '.e3.e3-sai{opacity:0;pointer-events:none}',
    '.e3 :where(*){box-sizing:border-box;margin:0;padding:0;min-width:0;letter-spacing:inherit;font-family:inherit}',
    '.e3 :where(button){all:unset;box-sizing:border-box;cursor:pointer;touch-action:manipulation;text-align:center;-webkit-tap-highlight-color:transparent}',
    '.e3 :where(button:focus-visible,[role=slider]:focus-visible,[role=button]:focus-visible,a:focus-visible){outline:2px solid var(--br);outline-offset:2px}',
    '.e3 :where(h1){font-size:34px;line-height:38px;font-weight:500;letter-spacing:-.03em;word-spacing:.05em;color:var(--t);text-transform:none}',
    '.e3 :where(b){font-weight:500}.e3 :where(i){font-style:normal}',
    '.e3 .e3-col{position:absolute;inset:0;max-width:460px;margin:auto;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 4px) 20px 0;overflow:hidden;overflow:clip}',
    '.e3 .e3-cab{flex:none;height:44px;display:flex;align-items:center;justify-content:space-between;gap:8px}.e3 .e3-cab img{height:30px;width:88px;object-fit:contain;object-position:left}',
    '.e3 .e3-volta{width:44px;height:44px;margin-left:-13px;display:grid;place-items:center}.e3 .e3-x{width:44px;height:44px;border-radius:50%;background:var(--s2);display:grid;place-items:center;flex:none}.e3 .e3-cab .e3-x{background:none;margin-left:-13px}',
    '.e3 .e3-ps{font-size:14px;color:var(--c)}.e3 .e3-ps b{color:var(--t)}',
    '.e3 .e3-tr{flex:none;display:flex;gap:6px;height:44px;margin-bottom:2px}',
    '.e3 .e3-tr button{flex:1;height:44px;padding:8px 0 0;text-align:left;font-size:13px;line-height:18px;font-weight:450;color:var(--c3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.e3 .e3-tr button:disabled{cursor:default}',
    '.e3 .e3-tr button:before{content:"";display:block;height:4px;border-radius:2px;margin-bottom:6px;background:linear-gradient(90deg,var(--br) 50%,var(--s2) 50%) 100% 0/200% 100%;transition:background-position .5s cubic-bezier(.3,.8,.3,1)}',
    '.e3 .e3-tr .e3-ok:before{background-position:0 0}.e3 .e3-tr .e3-on:before{background-position:58% 0}.e3 .e3-tr .e3-on{color:var(--t)}.e3 .e3-tr .e3-ok{color:var(--c)}.e3 .e3-tr svg{margin-right:4px;vertical-align:-1px;color:var(--br)}',
    '.e3 .e3-meio{flex:1;min-height:0;display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:none;margin:0 -20px;padding:0 20px}.e3 .e3-meio::-webkit-scrollbar,.e3 .e3-ms::-webkit-scrollbar{display:none}',
    '.e3 .e3-pe{flex:none;padding:10px 0 calc(12px + env(safe-area-inset-bottom,0px))}',
    '.e3 .e3-h{flex:none;position:relative;min-height:76px;padding:8px 76px 0 0}.e3 .e3-pq h1{font-size:28px;line-height:33px}.e3 .e3-h p{margin:8px -70px 0 0;font-size:16px;line-height:22px;color:var(--c)}',
    '.e3 .e3-pq p{margin-right:0}',
    '.e3 .e3-sp{position:absolute;right:0;top:4px;width:72px;height:80px}.e3 .e3-sp svg{width:100%;height:100%;overflow:visible;display:block}',
    '.e3 .e3-sd{flex:none;display:flex;position:relative;height:46px;border-radius:15px;background:var(--s1);padding:4px;margin-top:16px}.e3 .e3-sd button{flex:1;position:relative;font-size:15px;font-weight:500;color:var(--c);border-radius:11px;transition:color .25s}',
    '.e3 .e3-sd i{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:11px;background:var(--bt);transition:transform .38s var(--m1)}.e3 .e3-sd.e3-r i{transform:translateX(100%)}.e3 .e3-sd [aria-checked=true]{color:#fff}',
    '.e3 .e3-lg{flex:none;font-size:14px;line-height:20px;color:var(--c);margin:10px 0}.e3 .e3-lg b{color:#79D9A0}',
    '.e3 .e3-gd{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:minmax(84px,118px);gap:8px;align-content:start}.e3 .e3-gd.e3-2{grid-template-columns:repeat(2,1fr)}',
    '.e3 .e3-gd button{position:relative;border-radius:16px;overflow:hidden;background:var(--s1);text-align:left;padding:11px;display:flex;flex-direction:column;justify-content:space-between;font-size:14.5px;line-height:17px;font-weight:500;letter-spacing:-.012em;transition:transform .2s}',
    '.e3 .e3-gd i{position:absolute;inset:0;background-size:cover;background-repeat:no-repeat;filter:saturate(.7) brightness(1.12);opacity:.9}',
    '.e3 .e3-gd button:after{content:"";position:absolute;inset:0;border-radius:16px;background:linear-gradient(rgba(15,26,44,.12),rgba(15,26,44,.42) 45%,rgba(15,26,44,.9) 90%);transition:box-shadow .2s}',
    '.e3 .e3-gd svg,.e3 .e3-gd span{position:relative;z-index:1}.e3 .e3-gd svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;opacity:.92}',
    '.e3 .e3-gd button:active{transform:scale(.96)}.e3 .e3-gd .e3-on:after{box-shadow:inset 0 0 0 1.5px var(--br)}',
    '.e3 .e3-rd{display:flex;justify-content:space-between;gap:10px}.e3 .e3-rd button{min-height:44px;font-size:15px;font-weight:500;color:var(--c)}',
    '.e3 .e3-ct{flex:none;position:relative;border-radius:22px;background:var(--s1);overflow:hidden;margin-top:18px;padding:14px 18px 0}',
    '.e3 .e3-fo{position:absolute;inset:0 0 0 22%;background-position:50% 60%;background-size:cover;opacity:.3;filter:saturate(.45);-webkit-mask-image:linear-gradient(90deg,transparent,rgba(0,0,0,.45) 45%,#000);mask-image:linear-gradient(90deg,transparent,rgba(0,0,0,.45) 45%,#000)}',
    '.e3 .e3-ct>div{position:relative}.e3 .e3-c1{display:flex;align-items:center;justify-content:space-between;gap:10px;height:36px;font-size:15px;color:var(--c)}.e3 .e3-c1 span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.e3 .e3-md{flex:none;display:flex;border-radius:11px;background:#060A13;padding:3px}.e3 .e3-md button{min-width:50px;height:32px;border-radius:8px;font-size:14px;font-weight:500;color:var(--c);position:relative}.e3 .e3-md button:after{content:"";position:absolute;inset:-7px 0}.e3 .e3-md [aria-checked=true]{background:var(--s2);color:var(--t)}',
    '.e3 .e3-nu{display:flex;align-items:baseline;gap:8px;margin-top:8px;height:52px}.e3 .e3-nu small{font-size:22px;font-weight:500;color:var(--c)}',
    '.e3 .e3-nu input{all:unset;flex:1;min-width:0;width:0;font-size:44px;line-height:52px;font-weight:600;letter-spacing:-.035em;color:var(--t);caret-color:var(--br);user-select:text;-webkit-user-select:text}.e3 input::placeholder{color:var(--c3);opacity:1}',
    '.e3 .e3-nu button{flex:none;align-self:center;height:36px;padding:0 14px;border-radius:18px;background:var(--s2);font-size:14px;font-weight:500;position:relative}.e3 .e3-nu button:after{content:"";position:absolute;inset:-5px}.e3 .e3-nu input:focus+button{display:none}',
    '.e3 .e3-eq{margin:12px -18px 0;padding:0 18px;height:48px;display:flex;align-items:center;gap:6px;font-size:17px;color:var(--c);background:rgba(0,0,0,.2);box-shadow:inset 0 1px 0 var(--ln)}.e3 .e3-eq:empty{display:none}.e3 .e3-eq b{color:var(--t)}',
    '.e3 .e3-lb{flex:none;font-size:16px;font-weight:500;margin:22px 0 10px}.e3 .e3-h+.e3-lb{margin-top:16px}.e3 .e3-p3 .e3-lb{margin:16px 0 8px}',
    '.e3 .e3-ch{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.e3 .e3-ch button{height:58px;border-radius:15px;background:var(--s1);font-size:17px;font-weight:500;transition:transform .15s}.e3 .e3-ch button:active{transform:scale(.96)}.e3 .e3-ch .e3-on{box-shadow:inset 0 0 0 1px var(--br)}',
    '.e3 .e3-b1{display:block;width:100%;min-height:46px;line-height:46px;border-radius:23px;background:var(--bt);color:#fff;font-size:16px;font-weight:500;letter-spacing:-.01em}.e3 .e3-b1:active{transform:scale(.985)}.e3 .e3-am{background:var(--al);color:#1D1605}.e3 .e3-b1:disabled{opacity:.7;cursor:default}',
    '.e3 .e3-b2{display:block;width:100%;height:44px;line-height:44px;margin-top:4px;font-size:15px;font-weight:500;color:var(--c)}',
    '.e3 .e3-pv{flex:none;display:flex;align-items:baseline;gap:9px;margin-top:14px;font-size:15px;color:var(--c)}.e3 .e3-pv b,.e3 .e3-pv input{font-size:32px;line-height:36px;font-weight:550;letter-spacing:-.035em;color:var(--al)}.e3 .e3-pv b{cursor:pointer}.e3 .e3-un{font-size:17px;font-weight:500;color:var(--al);margin-right:-4px}.e3 .e3-pv input{all:unset;width:100px;font-size:32px;line-height:36px;font-weight:550;letter-spacing:-.035em;color:var(--al);user-select:text;-webkit-user-select:text}',
    '.e3 .e3-sb{flex:none;font-size:15px;line-height:20px;color:var(--c);margin-top:2px;min-height:20px}.e3 .e3-sb b{color:var(--t)}.e3 .e3-wa{color:var(--al)}',
    '.e3 .e3-gr{flex:1 1 170px;min-height:132px;max-height:230px;position:relative;margin-top:14px;border-radius:22px;background:var(--s1);touch-action:none;overflow:hidden;cursor:ns-resize}.e3 .e3-gr svg{position:absolute;inset:0;width:100%;height:100%}',
    '.e3 .e3-at{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:10px}.e3 .e3-at button{height:50px;border-radius:14px;background:var(--s1);font-size:16px;line-height:19px;font-weight:500;display:flex;flex-direction:column;align-items:center;justify-content:center}.e3 .e3-at small{display:block;font-size:12.5px;line-height:15px;font-weight:450;color:var(--c)}.e3 .e3-at .e3-on{box-shadow:inset 0 0 0 1px var(--al)}',
    '.e3 .e3-pz{flex:none;display:flex;gap:6px}.e3 .e3-pz button{flex:1 1 auto;height:44px;border-radius:14px;background:var(--s1);font-size:14.5px;font-weight:500;padding:0 4px;white-space:nowrap}.e3 .e3-pz .e3-on{box-shadow:inset 0 0 0 1px var(--br)}',
    '.e3 .e3-folha{position:absolute;inset:0;z-index:70;background:rgba(6,7,7,.62);display:flex;align-items:flex-end;justify-content:center;padding-bottom:var(--e3-teclado,0px);animation:e3-ve .25s}',
    '.e3 .e3-folha>div{width:100%;max-width:460px;max-height:100%;overflow-y:auto;background:var(--s1);border-radius:26px 26px 0 0;padding:18px 20px calc(20px + env(safe-area-inset-bottom,0px));animation:e3-so .42s var(--m2)}',
    '@keyframes e3-ve{from{opacity:0}}@keyframes e3-so{from{transform:translateY(100%)}}',
    '.e3 .e3-ft{display:flex;align-items:center;justify-content:space-between;font-size:19px;font-weight:500}',
    '.e3 .e3-fcorpo p{font-size:15px;line-height:21px;color:var(--c);margin:6px 0 14px}.e3 .e3-fcorpo p b{color:var(--t);overflow-wrap:anywhere}.e3 .e3-fcorpo .e3-msg{color:var(--al);margin:2px 0 10px;min-height:21px}',
    '.e3 .e3-fcorpo input:not([type=checkbox]){all:unset;box-sizing:border-box;display:block;width:100%;height:52px;border-radius:15px;background:var(--b0);padding:0 16px;font-size:17px;margin-bottom:10px;user-select:text;-webkit-user-select:text}.e3 .e3-fcorpo .e3-cod{font-size:24px;letter-spacing:.3em}',
    '.e3 .e3-ac{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:20px;color:var(--c);padding:6px 0}.e3 .e3-ac input{width:20px;height:20px;flex:none;accent-color:var(--bt)}.e3 .e3-ac a{color:var(--br)}',
    '.e3 .e3-ms{position:relative;display:flex;gap:6px;overflow-x:auto;margin:14px -20px 12px;padding:0 20px;scrollbar-width:none}.e3 .e3-ms button{flex:none;height:44px;padding:0 15px;border-radius:14px;background:var(--s2);font-size:15px;font-weight:500;color:var(--c)}.e3 .e3-ms .e3-on{color:#fff;background:var(--bt)}',
    '.e3 .e3-cl{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;min-height:292px;align-content:start}.e3 .e3-cl span{font-size:13px;color:var(--c3);line-height:28px}.e3 .e3-cl button{height:44px;font-size:17px;font-weight:500;border-radius:14px}.e3 .e3-cl button:disabled{color:#46536A;cursor:default}.e3 .e3-cl .e3-fs{color:var(--c3)}.e3 .e3-cl .e3-on{background:var(--bt);color:#fff}',
    '.e3 .e3-fm{position:absolute;inset:0;z-index:5;background:var(--ceu-app);display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 20px 0;animation:e3-ve .25s}.e3 .e3-fc{flex:1;min-height:0;overflow-y:auto;display:flex;padding:20px 8px 60px}.e3 .e3-fi{margin:auto 0;width:100%}.e3 .e3-pe:last-child{position:relative}.e3 .e3-fm:has(.e3-pe) .e3-fc{padding-bottom:20px}',
    '.e3 .e3-fm .e3-sp{position:static;width:96px;height:106px}.e3 .e3-fm h1{margin:20px 0 18px}.e3 .e3-fm p{font-size:16px;line-height:22px;color:var(--c)}.e3 .e3-res{margin:14px 0 18px;padding:14px 16px;border-radius:16px;background:var(--s1);font-size:18px;line-height:24px;font-weight:500}',
    '.e3 .e3-fm ul{list-style:none}.e3 .e3-fm li{display:flex;align-items:center;gap:12px;font-size:18px;line-height:24px;padding:9px 0;animation:e3-li .4s both cubic-bezier(.2,.8,.3,1)}.e3 .e3-fm li:nth-child(2){animation-delay:.14s}.e3 .e3-fm li:nth-child(3){animation-delay:.28s}.e3 .e3-fm li:nth-child(4){animation-delay:.42s}@keyframes e3-li{from{opacity:0;transform:translateY(10px)}}',
    '.e3 .e3-fm li svg{flex:none;width:24px;height:24px;border-radius:50%;background:var(--bt);padding:5px}.e3 .e3-fm .e3-av svg{background:var(--al);color:#1D1605}.e3 .e3-fm .e3-para{font-size:16px;padding:5px 0}.e3 .e3-para:before{content:"";flex:none;width:12px;height:1.5px;background:var(--c3)}.e3 .e3-foi{margin-top:14px}.e3 .e3-fm .e3-cv{margin-top:14px}.e3 .e3-fm .e3-cv svg{width:26px;height:26px;border-radius:0;background:none;padding:0;color:var(--br)}',
    '.e3.e3-digita .e3-col{bottom:var(--e3-teclado,0px)}.e3.e3-digita .e3-b2{display:none}.e3.e3-digita .e3-pe{padding-bottom:10px}',
    '.e3 .e3-abre{position:absolute;inset:0;z-index:65;overflow:hidden;background:radial-gradient(120% 52% at 50% 38%,rgba(46,92,160,.34),transparent),linear-gradient(#0b1220,#070b13 30%,#04070c 62%,#000);color:#f5f8fc;touch-action:manipulation}',
    '.e3 .e3-abre canvas,.e3 .e3-abre svg{position:absolute;inset:0;width:100%;height:100%}.e3 .e3-abre canvas{opacity:0}.e3 .e3-abre img{display:none;position:absolute;left:0;top:0;max-width:none}.e3 .e3-abre b{position:absolute;opacity:0;font-weight:800;letter-spacing:-.045em;line-height:1}',
    '.e3 .e3-perg,.e3 .e3-resp,.e3 .e3-conv{position:absolute;left:0;right:0;padding:0 28px;text-align:center;opacity:0;text-wrap:balance}.e3 .e3-perg{font-size:clamp(36px,11.3vw,48px);line-height:1.06;font-weight:500;letter-spacing:-.03em;word-spacing:.05em}.e3 .e3-perg span{display:block;width:max-content;margin:0 auto;transform-origin:0 50%}',
    '.e3 .e3-resp,.e3 .e3-conv{font-size:clamp(20px,6.2vw,26px);line-height:1.28;color:#d5deea}.e3 .e3-conv strong{display:block;margin-top:8px;font-size:1.45em;line-height:1.1;font-weight:600;letter-spacing:-.025em;color:#f5f8fc}.e3 .e3-abre svg text{font-size:14px;font-weight:500}',
    '@media(max-width:385px){.e3 .e3-h .e3-sp{top:-3px;width:66px;height:74px}.e3 .e3-pz{gap:5px}.e3 .e3-pz button{font-size:13.5px;padding:0 3px}}',
    '@media(max-width:345px){.e3 .e3-pz{flex-wrap:wrap}.e3 .e3-pz button{flex:1 1 30%}.e3 .e3-tr button{font-size:12px}.e3 .e3-gd button{font-size:13px;line-height:15px}.e3 .e3-rd button{font-size:14px}}',
    '@media(max-height:700px){.e3 .e3-pq h1{font-size:25px;line-height:29px}.e3 .e3-h{min-height:66px;padding-top:4px}.e3 .e3-h:not(.e3-pq) h1{font-size:30px;line-height:33px}.e3 .e3-h p{margin-top:5px;font-size:15px;line-height:20px}.e3 .e3-sd{margin-top:10px;height:44px}.e3 .e3-lg{margin:7px 0}',
    '.e3 .e3-gd{gap:7px;grid-auto-rows:minmax(56px,118px)}.e3 .e3-gd svg{position:absolute;top:8px;right:8px;width:18px;height:18px}.e3 .e3-gd button{justify-content:flex-end;padding:8px 9px}.e3 .e3-ct{margin-top:12px}.e3 .e3-ch button{height:48px}.e3 .e3-lb{margin:15px 0 8px}.e3 .e3-p3 .e3-lb{margin:10px 0 6px}.e3 .e3-gr{margin-top:8px;min-height:112px}.e3 .e3-pv{margin-top:8px}.e3 .e3-at{margin-top:8px}.e3 .e3-at button{height:46px}.e3 .e3-b2{margin-top:0}.e3 .e3-pe{padding-top:7px;padding-bottom:calc(6px + env(safe-area-inset-bottom,0px))}.e3 .e3-rd button{min-height:40px}}',
    '@media(min-width:600px) and (min-height:900px){.e3 .e3-col{max-height:820px}.e3 .e3-folha{align-items:center}.e3 .e3-folha>div{border-radius:26px}.e3 .e3-fm{padding-top:0}}',
    '@media(prefers-reduced-motion:reduce){.e3,.e3 *,.e3 *:before,.e3 *:after{animation:none!important;transition:none!important}}'
  ].join('\n');
  var posto = false;
  function css() { if (posto) return; posto = true; var s = document.createElement('style'); s.id = 'e3-estilo'; s.textContent = CSS; document.head.appendChild(s); }

  // ---------- contas e palavras ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function br(v) { return Math.round(v).toLocaleString('pt-BR'); }
  function n3(v) { return (v + 1e-7).toFixed(3).replace('.', ','); }
  function mil3(v) { return Math.round(v * 1000) / 1000; }
  function curto(v) { return Math.round(v / 1e3) >= 1e3 ? (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi' : v >= 1e3 ? (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : String(v); }
  function dois(n) { return ('0' + n).slice(-2); }
  function hojeISO() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
  function iso(a, m, d) { return a + '-' + dois(m + 1) + '-' + dois(d); }
  // daqui a n meses, em dia de semana. 31 de janeiro mais um mês é 28 de fevereiro, nunca março
  function daquiA(n) {
    var h = hojeISO().split('-'), t = +h[1] - 1 + n, a = +h[0] + Math.floor(t / 12), m = t % 12, d = Math.min(+h[2], new Date(Date.UTC(a, m + 1, 0)).getUTCDate()), x = new Date(Date.UTC(a, m, d));
    while (x.getUTCDay() % 6 === 0) x.setUTCDate(x.getUTCDate() - 1);
    return x.toISOString().slice(0, 10);
  }
  function svg(d, w, g) { return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (g || 2.2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var OK = svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>', 12), XX = svg('<path d="M6 6l12 12M18 6 6 18"/>', 18), VOLTA = svg('<path d="M14.500 5.500 8 12l6.500 6.500"/>', 24);
  function emPe(o) { return (o.rec ? LADOS.filter(function (l) { return l.conta === 'recebe'; }) : LADOS.filter(function (l) { return l.conta === 'paga'; })); }

  var nS = 0;
  function spot(el, olhos) {
    if (!el || !raiz.SpotDesenho) return; var pre = 'e3s' + (++nS) + '-';
    el.innerHTML = SpotDesenho.svg(pre); SpotDesenho.aplicar(el.firstElementChild, pre, { olhos: olhos || 'neutral', etiqueta: null, legenda: '' });
    var b = el.querySelector('#' + pre + 'badge'); if (b) b.style.display = 'none';
  }

  function erroConta(j) {
    var e = j && j.erro;
    return e === 'espere' ? 'Mandei um código agora há pouco. Espere ' + (j.segundos || 60) + ' segundos para pedir outro.' : e === 'limite' || e === 'limite-dia' ? 'Muitos pedidos de código. Tente de novo mais tarde.' : e === 'email' ? 'Confira o e-mail digitado.' : e === 'aceite' ? 'Marque que leu os Termos e a Política de privacidade.' :
      e === 'codigo' ? 'Código errado.' + (j.restam ? ' Restam ' + j.restam + (j.restam === 1 ? ' tentativa.' : ' tentativas.') : '') : e === 'expirou' ? 'Esse código não vale mais. Peça um novo.' : e === 'envio' || e === 'email-desligado' ? 'Não consegui mandar o e-mail agora. Tente de novo em instantes.' : 'Sem conexão com o servidor. Tente de novo em instantes.';
  }
  // op: direto (trocar), alvo, atual {objetivo, quem, lado, valor, moeda, data, nome}, cotacao, limite, serie, antigo {nome, data, alertas},
  //     avisos {ligar, ajustes}, alerta() -> {validar, salvar}, salvar(p) -> {guardou, titulo, resumo}, aoTerminar(p, extra), aoEvento(nome)
  function inicio(op) {
    css(); op = op || {};
    var T = op.cotacao > 0 ? op.cotacao : null, A = op.atual || {}, teto = Math.min(op.limite || 1e6, 1e7), avisou = {};
    function ev(x) { if (op.aoEvento) op.aoEvento('entrada/' + x); }
    function uma(x) { if (!avisou[x]) { avisou[x] = 1; ev(x); } }
    // v fica na moeda em que a pessoa anotou (moe); rec = vou receber; sem = ainda não sabe o valor; t = preço do aviso; dia ou pz = quando
    var S = { p: 1, rec: 0, k: null, v: 0, mx: 0, sem: 0, vok: 0, moe: 'USD', t: 0, pz: 0, dia: '' }, l = null, extra = null, fechado = false, concluiu = false;

    var o = document.createElement('div'); o.className = 'e3' + (op.direto ? ' e3-direto' : ''); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', op.direto ? 'Trocar o meu objetivo' : 'Boas-vindas do $pot');
    o.innerHTML = '<div class="e3-col"><div class="e3-cab"></div><div class="e3-tr" role="group" aria-label="Seus passos"></div><div class="e3-meio"></div><div class="e3-pe"></div></div>';
    document.body.appendChild(o);
    var col = o.firstElementChild, CA = col.children[0], TR = col.children[1], M = col.children[2], PE = col.children[3];
    // tocar ou focar um campo nunca empurra a tela inteira (no iPhone, overflow:hidden ainda rola sozinho)
    [o, col].forEach(function (x) { x.addEventListener('scroll', function () { x.scrollTop = x.scrollLeft = 0; }); });
    function cada(raizEl, s, f) { [].forEach.call(raizEl.querySelectorAll(s), f); }
    function usd() { return S.moe === 'USD'; }
    function lista() { var r = emPe(S); return extra && (extra.conta === 'recebe') === !!S.rec ? r.concat(extra) : r; }
    function acha(k) { return LADOS.concat(extra || []).filter(function (x) { return x.k === k; })[0] || null; }
    function mesmo() { return !!(op.direto && l && A.objetivo === l.id && (!A.quem || !l.quem || A.quem === l.quem)); }
    function emReais(v) { return usd() ? v * T : v; }
    function guardar() { if (op.direto) return; try { if (S.k) localStorage.setItem(MEIO, JSON.stringify({ em: Date.now(), s: S })); else localStorage.removeItem(MEIO); } catch (e) {} }
    function esquecer() { try { localStorage.removeItem(MEIO); } catch (e) {} }

    // ---------- moldura ----------
    function falta() { return S.sem ? 'Sem valor' : usd() ? 'USD ' + curto(S.v) : 'R$ ' + curto(Math.round(S.v / 100) * 100); }
    function barra() {
      CA.innerHTML = (S.p > 1 ? '<button type="button" class="e3-volta" aria-label="Voltar um passo">' + VOLTA + '</button>' : op.direto ? '<button type="button" class="e3-x" data-x aria-label="Fechar sem mudar">' + XX + '</button>' : '<img src="imagens/marca-mesa.png" alt="Mesa de Câmbio">') +
        '<span class="e3-ps" role="status"><b>Passo ' + S.p + ' de 3</b>' + (S.p === 3 ? ', o último' : '') + '</span>';
      var v = CA.querySelector('.e3-volta'), x = CA.querySelector('[data-x]');
      if (v) v.onclick = function () { vai(S.p - 1); };
      if (x) x.onclick = function () { ev('fechou'); sair(null); };
      var N = [l && S.p > 1 ? l.t : 'Objetivo', S.vok && S.p > 1 ? falta() : 'Valor', 'Aviso'], ok = [l && S.p > 1, S.vok && S.p > 2, false];
      TR.innerHTML = N.map(function (t, i) { return '<button type="button" class="' + (ok[i] ? 'e3-ok' : i + 1 === S.p ? 'e3-on' : '') + '"' + (i + 1 === S.p ? ' aria-current="step"' : '') + (ok[i] ? ' aria-label="Mudar ' + ['o objetivo', 'o valor'][i] + ': ' + esc(t) + '"' : ' disabled') + ' data-passo="' + (i + 1) + '">' + (ok[i] ? OK : '') + esc(t) + '</button>'; }).join('');
      cada(TR, 'button', function (b) { b.onclick = function () { vai(+b.dataset.passo); }; });
    }
    function vai(n) { var d = n > S.p ? 1 : -1; S.p = n; guardar(); pinta(d); }
    function pinta(d) {
      if (fechado) return;
      barra(); M.scrollTop = 0; M.className = 'e3-meio e3-p' + S.p; des = null; [0, p1, p2, p3][S.p]();
      cada(M, '.e3-sp', function (e) { spot(e, e.dataset.o); });
      if (d && !CALMO) [M, PE].forEach(function (e) { if (e.animate) e.animate([{ transform: 'translateX(' + d * 36 + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.8,.25,1)' }); });
    }
    function cabeca(t, s, olhos, pq) { return '<div class="e3-h' + (pq ? ' e3-pq' : '') + '"><h1>' + t + '</h1>' + (s ? '<p>' + s + '</p>' : '') + '<div class="e3-sp" data-o="' + olhos + '" aria-hidden="true"></div></div>'; }
    function depois(f, ms) { setTimeout(function () { if (!fechado) f(); }, CALMO ? 0 : ms); }

    // ---------- 1. objetivo: o sentido e a foto no mesmo passo ----------
    function p1() {
      M.innerHTML = (op.direto ? cabeca('Qual é o seu<br>objetivo?', 'Eu acompanho um por vez.', 'focus') : cabeca('Quanto vale<br>um dólar?', 'Depende do seu objetivo. Qual é o seu?', 'neutral')) +
        '<div class="e3-sd" role="radiogroup" aria-label="Você precisa de dólar ou vai receber?"><i></i><button type="button" role="radio" data-rec="0">Vou precisar</button><button type="button" role="radio" data-rec="1">Vou receber</button></div><p class="e3-lg" role="status"></p><div class="e3-gd"></div>';
      var conta = !op.direto && raiz.SpotPerfil && SpotPerfil.pedirCodigo && !SpotPerfil.logado();
      PE.innerHTML = '<div class="e3-rd"><button type="button" data-acomp>Só quero acompanhar</button>' + (conta ? '<button type="button" data-ja>Já uso o app</button>' : '') + '</div>';
      var sd = M.querySelector('.e3-sd'), g = M.querySelector('.e3-gd');
      function lado(anima) {
        sd.classList.toggle('e3-r', !!S.rec); cada(sd, 'button', function (b) { b.setAttribute('aria-checked', String(+b.dataset.rec === S.rec)); });
        M.querySelector('.e3-lg').innerHTML = 'Para você, é bom quando o dólar <b>' + (S.rec ? 'sobe' : 'cai') + '</b>.';
        g.classList.toggle('e3-2', !!S.rec);
        g.innerHTML = lista().map(function (x) { return '<button type="button" data-lado="' + x.k + '" class="' + (S.k === x.k ? 'e3-on' : '') + '" aria-pressed="' + (S.k === x.k) + '"><i style="background-image:url(' + FOTOS + 'obj-' + x.foto + '.jpg);background-position:' + x.pos + ' 50%' + (x.k === 'familia-r' ? ';background-size:170%' : '') + '"></i><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[x.ic] + '</svg><span>' + esc(x.t) + '</span></button>'; }).join('');
        if (anima && !CALMO) [].forEach.call(g.children, function (e, i) { if (e.animate) e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 22, fill: 'backwards', easing: 'ease-out' }); });
        cada(g, 'button', function (b) { b.onclick = function () { escolher(b); }; });
      }
      function escolher(b) {
        cada(g, '.e3-on', function (x) { x.classList.remove('e3-on'); }); b.classList.add('e3-on');
        var x = acha(b.dataset.lado); if (S.k !== x.k) { S.k = x.k; l = x; comecarLado(); } l = x;
        ev('lado/' + x.k); depois(function () { if (op.direto && op.antigo && !mesmo()) return troca(function () { vai(2); }); vai(2); }, 170);
      }
      lado();
      cada(sd, 'button', function (b) { b.onclick = function () { var n = +b.dataset.rec; if (S.rec === n) return; S.rec = n; S.k = null; l = null; S.t = 0; if (!S.mx) S.vok = 0; lado(true); }; });
      PE.querySelector('[data-acomp]').onclick = function () { ev('so-acompanhar'); var f = function () { l = ACOMPANHA; concluir({}); }; if (op.direto && op.antigo) { l = ACOMPANHA; troca(f); } else f(); };
      if (conta) PE.querySelector('[data-ja]').onclick = folhaConta;
    }
    // o objetivo que a pessoa já tem abre com o valor e o dia dele; um novo começa com um exemplo
    function comecarLado() {
      S.t = 0;
      if (mesmo() && A.valor > 0) { S.moe = A.moeda === 'BRL' ? 'BRL' : 'USD'; S.v = A.valor; S.mx = 1; S.sem = 0; S.pz = 0; S.dia = A.data && A.data >= hojeISO() ? A.data : ''; return; }
      if (!S.mx) S.v = sugestoes()[2];
    }
    function sugestoes() { return l.v.map(function (v) { return usd() ? Math.min(v, teto) : Math.min(v * 5, 1e7); }); }

    // mudar de objetivo encerra o atual: a pessoa lê o que para antes de trocar
    function troca(sim) {
      var q = op.antigo, para = (q.data ? ['Aviso do vencimento', 'Checklist até o dia'] : []).concat(q.alertas.length ? [(q.alertas.length > 1 ? 'Avisos em ' : 'Aviso em ') + q.alertas.join(' e ')] : []);
      var f = tela('<div class="e3-sp" data-o="think"></div><h1>Trocar de<br>objetivo?</h1><p>Eu acompanho um por vez. Este vai para o seu histórico:</p><div class="e3-res">' + esc(q.nome) + '</div>' + (para.length ? '<p>E eu paro de acompanhar:</p><ul>' + para.map(function (x) { return '<li class="e3-para">' + esc(x) + '</li>'; }).join('') + '</ul>' : ''),
        '<button type="button" class="e3-b1" data-trocar-sim>Trocar</button><button type="button" class="e3-b2" data-trocar-nao>Ficar com o atual</button>');
      f.querySelector('[data-trocar-sim]').onclick = function () { ev('trocar/sim'); f.remove(); sim(); };
      f.querySelector('[data-trocar-nao]').onclick = function () { ev('trocar/nao'); sair(null); };
    }
    function tela(h, pe) { var f = document.createElement('div'); f.className = 'e3-fm'; f.innerHTML = '<div class="e3-fc"><div class="e3-fi">' + h + '</div></div>' + (pe ? '<div class="e3-pe">' + pe + '</div>' : ''); col.appendChild(f); cada(f, '.e3-sp', function (e) { spot(e, e.dataset.o); }); return f; }

    // ---------- 2. valor ----------
    function p2() {
      M.innerHTML = cabeca(S.rec ? 'Quanto você<br>vai receber?' : 'Quanto você<br>vai precisar?', '', 'focus', 1) +
        '<div class="e3-ct"><i class="e3-fo" style="background-image:url(' + FOTOS + 'obj-' + l.foto + '.jpg)"></i><div class="e3-c1"><span></span><div class="e3-md" role="radiogroup" aria-label="Moeda do valor"><button type="button" role="radio" data-m="USD">USD</button><button type="button" role="radio" data-m="BRL">R$</button></div></div>' +
        '<div class="e3-nu"><small></small><input type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="Seu valor" data-dig><button type="button" data-alterar>Alterar</button></div><div class="e3-eq" role="status"></div></div><div class="e3-lb">Toque em um valor</div><div class="e3-ch"></div>';
      PE.innerHTML = '<button type="button" class="e3-b1" data-seguir></button><button type="button" class="e3-b2" data-sem>Ainda não sei o valor</button>';
      var I = M.querySelector('input'), bt = PE.querySelector('[data-seguir]'), vazio = false, cheio = false, par = null;
      function lim() { return usd() ? teto : 1e7; }
      function txt() {
        M.querySelector('.e3-c1 span').textContent = S.mx ? (mesmo() && A.nome) || l.t : 'Por exemplo'; M.querySelector('.e3-nu small').textContent = usd() ? 'USD' : 'R$';
        M.querySelector('.e3-eq').innerHTML = cheio ? 'O limite é o equivalente a R$ 10 milhões.' : !T ? '' : usd() ? 'Hoje ' + (S.rec ? 'dariam' : 'custariam') + ' <b>R$ ' + br(S.v * T) + '</b>' : 'Hoje ' + (S.rec ? 'seriam' : 'compram') + ' <b>USD ' + br(S.v / T) + '</b>';
        cada(M, '[data-m]', function (b) { b.setAttribute('aria-checked', String(b.dataset.m === S.moe)); });
        bt.textContent = vazio ? 'Digite a partir de ' + (usd() ? 'USD' : 'R$') + ' 100' : 'Continuar com ' + (usd() ? 'USD ' : 'R$ ') + br(S.v);
        cada(M, '[data-v]', function (b) { b.classList.toggle('e3-on', !!S.mx && +b.dataset.v === S.v); });
      }
      function chips() { M.querySelector('.e3-ch').innerHTML = sugestoes().map(function (v) { return '<button type="button" data-v="' + v + '">' + curto(v) + '</button>'; }).join(''); cada(M, '[data-v]', function (b) { b.onclick = function () { S.v = +b.dataset.v; S.mx = 1; poe(); segue(); }; }); }
      function poe() { vazio = cheio = false; I.value = br(S.v); txt(); }
      function segue() { S.vok = 1; S.sem = 0; ev('valor/' + l.k); depois(function () { vai(3); }, 200); }
      chips(); poe();
      // trocar a moeda converte; voltar devolve o número de antes, sem perder centavos na ida e volta
      cada(M, '[data-m]', function (b) { b.onclick = function () {
        if (b.dataset.m === S.moe) return; var de = S.moe, v = S.v; S.moe = b.dataset.m;
        S.v = !S.mx ? sugestoes()[2] : par && par.v === v && par.para === de ? par.antes : Math.max(100, Math.min(lim(), Math.round(usd() ? v / (T || 5) : v * (T || 5))));
        par = { v: S.v, para: S.moe, antes: v }; chips(); poe();
      }; });
      M.querySelector('[data-alterar]').onclick = function () { I.focus(); };
      I.onfocus = function () { I.placeholder = I.value; I.value = ''; };
      I.oninput = function () { var d = +I.value.replace(/\D/g, '').slice(0, 9), n = Math.min(d, lim()); cheio = d > n; I.value = n ? br(n) : ''; vazio = n < 100; if (!vazio) { S.v = n; S.mx = 1; } txt(); };
      I.onblur = function () { poe(); };
      I.onkeydown = function (e) { if (e.key !== 'Enter') return; e.preventDefault(); if (vazio) return; I.blur(); segue(); };
      bt.onpointerdown = function (e) { e.preventDefault(); };
      bt.onclick = function () { if (vazio) return I.focus(); S.mx = 1; segue(); };
      PE.querySelector('[data-sem]').onclick = function () { ev('pulou-valor/' + l.k); S.sem = 1; S.vok = 1; if (querAviso()) vai(3); else concluir({}); };
    }

    // ---------- 3. aviso e prazo ----------
    var LINHA = (op.mes && op.mes.length > 5 ? op.mes : op.serie || []).filter(function (v) { return v > 0; }), des = null;
    if (LINHA.length > 60) { var passo = Math.ceil(LINHA.length / 60); LINHA = LINHA.filter(function (v, i) { return i % passo === 0; }); }
    if (T) { if (LINHA.length < 2) LINHA = [T, T]; else LINHA[LINHA.length - 1] = T; }
    // o mesmo objetivo com um aviso já marcado fica com ele; trocando de objetivo, o antigo sai e a pessoa marca outro
    function querAviso() { return !!(T && op.alerta && (op.direto && op.antigo && !mesmo() || op.alerta())); }
    function confere(t) {
      if (!(t > 0)) return 'Digite um preço, por exemplo ' + n3(T * (S.rec ? 1.01 : .99)) + '.';
      var a = op.alerta(), pc = (t / T - 1) * 100; if (a) return a.validar(t) || '';
      return Math.abs(pc) > 20 ? 'Escolha um preço entre R$ ' + n3(T * .8) + ' e R$ ' + n3(T * 1.2) + '.' : Math.abs(pc) < .05 ? 'É praticamente o preço de agora. Escolha um pouco acima ou abaixo.' : '';
    }
    function frase(t, forte) {
      var B = function (x) { return forte ? '<b>' + x + '</b>' : x; }, r = 'R$ ' + br(usd() ? S.v * t : S.v), u = 'USD ' + br(usd() ? S.v : S.v / t);
      return usd() ? 'Seus ' + u + ' dariam ' + B(r) : S.rec ? r + ' seriam ' + B(u) : 'Seus ' + r + ' comprariam ' + B(u);
    }
    var PZ = [['1 mês', 1], ['3 meses', 3], ['6 meses', 6], ['1 ano', 12]];
    function data() { return S.sem ? '' : S.dia || (S.pz ? daquiA(S.pz) : ''); }
    function diaTxt(d, longo) { var a = d.slice(0, 4) !== hojeISO().slice(0, 4), m = +d.slice(5, 7) - 1; return longo ? +d.slice(8) + ' de ' + MESL[m] + (a ? ' de ' + d.slice(0, 4) : '') : +d.slice(8) + ' ' + MES[m] + (a ? ' ' + d.slice(2, 4) : ''); }
    function prazo() {
      var e = M.querySelector('.e3-pz'); if (!e) return;
      e.innerHTML = PZ.map(function (x) { var on = S.pz === x[1] && !S.dia; return '<button type="button" data-pz="' + x[1] + '" class="' + (on ? 'e3-on' : '') + '" aria-pressed="' + on + '">' + x[0] + '</button>'; }).join('') + '<button type="button" data-dia class="' + (S.dia ? 'e3-on' : '') + '" aria-pressed="' + !!S.dia + '">' + (S.dia ? diaTxt(S.dia) : 'Tenho o dia') + '</button>';
      cada(e, '[data-pz]', function (b) { b.onclick = function () { var n = +b.dataset.pz; S.pz = S.pz === n && !S.dia ? 0 : n; S.dia = ''; guardar(); prazo(); }; });
      e.querySelector('[data-dia]').onclick = calendario;
    }
    function p3() {
      var tempo = S.sem ? '' : '<div class="e3-lb">Quanto tempo você pode esperar?</div><div class="e3-pz"></div>';
      if (!querAviso()) { // já tem aviso, ou o app está sem a cotação: sobra o dia
        M.innerHTML = cabeca('Para quando?', op.direto && op.antigo && op.antigo.alertas.length ? 'Seu aviso em ' + esc(op.antigo.alertas.join(' e ')) + ' continua valendo.' : '', 'wink', 1) + tempo;
        PE.innerHTML = '<button type="button" class="e3-b1" data-salvar>' + (op.direto ? 'Salvar' : 'Ver o meu dólar') + '</button>'; PE.firstElementChild.onclick = function () { concluir({}); }; return prazo();
      }
      var sg = S.rec ? 1 : -1, at = [1, 2, 3].map(function (p) { return mil3(T * (1 + sg * p / 100)); }), erro = ''; if (!S.t) S.t = at[0];
      M.innerHTML = cabeca('Que preço você<br>espera?', '', 'wink', 1) + '<div class="e3-pv"><span>Dólar a</span><span class="e3-un">R$</span><b role="button" tabindex="0" aria-label="Digitar o preço"></b></div><p class="e3-sb" role="status"></p><div class="e3-gr" role="slider" tabindex="0" aria-label="Preço do aviso" aria-valuemin="' + (T * .8).toFixed(3) + '" aria-valuemax="' + (T * 1.2).toFixed(3) + '"></div>' +
        '<div class="e3-at">' + at.map(function (t, i) { return '<button type="button" data-al="' + t + '">' + n3(t) + '<small>' + (i + 1) + '% ' + (S.rec ? 'acima' : 'abaixo') + '</small></button>'; }).join('') + '<button type="button" data-outro>Outro<small>digitar</small></button></div>' + tempo;
      PE.innerHTML = '<button type="button" class="e3-b1 e3-am" data-al-ok>Me avise nesse preço</button><button type="button" class="e3-b2" data-al-nao>Agora não</button>';
      var g = M.querySelector('.e3-gr'), bt = PE.querySelector('[data-al-ok]'), nao = PE.querySelector('[data-al-nao]');
      var mn = Math.min.apply(null, LINHA), mx = Math.max.apply(null, LINHA), LO = S.rec ? Math.min(mn * .99, T * .985) : Math.min(mn * .995, T * .945), HI = S.rec ? Math.max(mx * 1.005, T * 1.06) : Math.max(mx * 1.005, T * 1.01);
      des = function () {
        var W = g.clientWidth, H = g.clientHeight; if (!W || !H) return;
        var y = function (v) { return 16 + (HI - v) / (HI - LO) * (H - 32); }, XB = W - 62, x = function (i) { return 16 + i / (LINHA.length - 1) * (XB - 30); }, t = Math.min(HI, Math.max(LO, S.t)), yt = y(t), yp = y(T), perto = Math.abs(yt - yp) < 27;
        var d = LINHA.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(''), cor = (LINHA[0] > T) === !S.rec ? '#79D9A0' : '#EE7C7C';
        g.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + (op.mes ? '<text x="16" y="' + (H - 12) + '" font-size="12" fill="#9BA9C3" opacity="' + (yt > H - 34 ? 0 : 1) + '">Último mês</text>' : '') + '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + x(LINHA.length - 1) + '" cy="' + yp + '" r="4.5" fill="#fff"/>' +
          '<text x="' + (W - 14) + '" y="' + (yp + (perto ? (yt > yp ? -9 : 17) : 4.5)) + '" text-anchor="end" font-size="13" font-weight="500" fill="#B2BFD6">' + n3(T) + '</text>' + (perto ? '' : '<text x="' + (W - 14) + '" y="' + (yp - 11) + '" text-anchor="end" font-size="12" fill="#B2BFD6">agora</text>') +
          '<path d="M16 ' + yt + 'H' + XB + '" stroke="#EFC55E" stroke-width="1.8" stroke-dasharray="6 5"/><rect x="' + (W - 66) + '" y="' + (yt - 14) + '" width="58" height="28" rx="14" fill="#EFC55E"/><text x="' + (W - 37) + '" y="' + (yt + 4.8) + '" text-anchor="middle" font-size="14" font-weight="550" fill="#1D1605">' + n3(S.t) + '</text></svg>';
      };
      function txt() {
        var b = M.querySelector('.e3-pv b'), pc = (S.t / T - 1) * 100, s = M.querySelector('.e3-sb'), lado = Math.abs(pc).toFixed(1).replace('.0', '').replace('.', ',') + '% ' + (pc > 0 ? 'acima' : 'abaixo') + ' do dólar de agora.', aviso = erro || (Math.abs(pc) > 20 ? 'Confira: está ' + Math.abs(pc).toFixed(0) + '% ' + (pc > 0 ? 'acima' : 'abaixo') + ' do dólar de agora.' : '');
        if (b) b.textContent = n3(S.t); s.classList.toggle('e3-wa', !!aviso);
        if (aviso) s.textContent = aviso; else s.innerHTML = Math.abs(pc) < .05 ? 'É o preço de agora.' : S.sem ? lado : frase(S.t, 1) + '.';
        cada(M, '[data-al]', function (x) { x.classList.toggle('e3-on', +x.dataset.al === S.t); x.setAttribute('aria-pressed', String(+x.dataset.al === S.t)); });
        g.setAttribute('aria-valuenow', S.t); g.setAttribute('aria-valuetext', n3(S.t)); des();
      }
      function poe(t) { S.t = mil3(t); erro = ''; txt(); }
      txt(); requestAnimationFrame(function () { if (!fechado && des) des(); });
      cada(M, '[data-al]', function (b) { b.onclick = function () { poe(+b.dataset.al); guardar(); }; });
      var on = false;
      function mexe(e) { var r = g.getBoundingClientRect(), t = Math.round((HI - (e.clientY - r.top - 16) / (r.height - 32) * (HI - LO)) * 200) / 200; poe(Math.min(HI, Math.max(LO, t))); }
      g.onpointerdown = function (e) { on = true; try { g.setPointerCapture(e.pointerId); } catch (x) {} mexe(e); };
      g.onpointermove = function (e) { if (on) mexe(e); };
      g.onpointerup = g.onpointercancel = function () { on = false; guardar(); };
      g.onkeydown = function (e) { var d = { ArrowUp: .005, ArrowRight: .005, ArrowDown: -.005, ArrowLeft: -.005 }[e.key]; if (d) { e.preventDefault(); poe(S.t + d); } };
      function digitar() {
        var b = M.querySelector('.e3-pv b'); if (!b) return M.querySelector('.e3-pv input').focus();
        var i = document.createElement('input'), antes = S.t; i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.placeholder = n3(S.t); i.setAttribute('aria-label', 'Preço do dólar'); i.setAttribute('data-al-dig', '');
        b.replaceWith(i); i.focus();
        i.oninput = function () { // a vírgula entra sozinha depois do primeiro número
          var t = i.value.replace('.', ',').replace(/[^\d,]/g, ''); if (t.indexOf(',') < 0 && t.length > 1) t = t[0] + ',' + t.slice(1);
          var q = t.split(','); i.value = q[1] == null ? q[0] : q[0].slice(0, 2) + ',' + q[1].slice(0, 3); var v = parseFloat(i.value.replace(',', '.')); erro = ''; S.t = v >= 1 ? v : antes; txt();
        };
        i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } };
        i.onblur = function () { if (i.parentNode) i.replaceWith(b); guardar(); txt(); };
      }
      var pb = M.querySelector('.e3-pv b'); pb.onclick = M.querySelector('[data-outro]').onclick = digitar; pb.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); digitar(); } };
      prazo();
      bt.onpointerdown = function (e) { e.preventDefault(); };
      bt.onclick = function () { // o pedido do celular precisa sair deste toque: gravar e pedir vêm juntos, sem espera
        var i = M.querySelector('.e3-pv input'); if (i) i.blur();
        erro = confere(S.t); if (erro) return txt();
        concluir({ t: S.t, bt: bt, nao: nao });
      };
      nao.onclick = function () { ev('alerta/agora-nao'); concluir({ semAviso: true }); };
    }

    // ---------- folhas ----------
    function folha(t, h) {
      var f = document.createElement('div'); f.className = 'e3-folha'; f.innerHTML = '<div role="dialog" aria-label="' + t + '"><div class="e3-ft">' + t + '<button type="button" class="e3-x" aria-label="Fechar">' + XX + '</button></div>' + h + '</div>'; o.appendChild(f);
      f.onclick = function (e) { if (e.target === f) f.remove(); }; f.querySelector('.e3-x').onclick = function () { f.remove(); }; return f;
    }
    function calendario() {
      var h = hojeISO(), A0 = +h.slice(0, 4), M0 = +h.slice(5, 7) - 1, N = 25, mv = S.dia ? (+S.dia.slice(0, 4) - A0) * 12 + +S.dia.slice(5, 7) - 1 - M0 : 1; if (mv >= N) N = mv + 1;
      var ms = ''; for (var i = 0; i < N; i++) { var q = (M0 + i) % 12; ms += '<button type="button" data-mes="' + i + '">' + MES[q] + (q === 0 ? ' ' + String(A0 + Math.floor((M0 + i) / 12)).slice(2) : '') + '</button>'; }
      var f = folha('Qual é o dia?', '<div class="e3-ms">' + ms + '</div><div class="e3-cl"></div>'), fx = f.querySelector('.e3-ms'), C = f.querySelector('.e3-cl');
      function meio(b, s) { fx.scrollTo({ left: b.offsetLeft - fx.clientWidth / 2 + b.offsetWidth / 2, behavior: s && !CALMO ? 'smooth' : 'auto' }); }
      function mostra() {
        var a = A0 + Math.floor((M0 + mv) / 12), m = (M0 + mv) % 12, ini = new Date(Date.UTC(a, m, 1)).getUTCDay(), t = new Date(Date.UTC(a, m + 1, 0)).getUTCDate(), r = '';
        cada(fx, 'button', function (b) { b.classList.toggle('e3-on', +b.dataset.mes === mv); });
        for (var i = 1; i <= t; i++) { var d = iso(a, m, i), w = (ini + i - 1) % 7; r += '<button type="button" data-d="' + d + '"' + (d < h ? ' disabled' : '') + ' class="' + (S.dia === d ? 'e3-on' : w === 0 || w === 6 ? 'e3-fs' : '') + '" aria-label="' + i + ' de ' + MESL[m] + ' de ' + a + '">' + i + '</button>'; }
        C.innerHTML = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (x) { return '<span aria-hidden="true">' + x + '</span>'; }).join('') + new Array(ini + 1).join('<i></i>') + r;
        cada(C, 'button', function (b) { b.onclick = function () { S.dia = b.dataset.d; S.pz = 0; guardar(); b.classList.add('e3-on'); depois(function () { f.remove(); prazo(); }, 160); }; });
      }
      cada(fx, 'button', function (b) { b.onclick = function () { mv = +b.dataset.mes; mostra(); meio(b, 1); }; }); mostra(); meio(fx.children[mv]);
    }
    // "Já uso o app": o código chega por e-mail e os dados da conta voltam como estavam
    function folhaConta() {
      ev('ja-uso'); var mail = '', f = folha('Entrar com o meu e-mail', '<div class="e3-fcorpo"></div>'), c = f.querySelector('.e3-fcorpo');
      function passoEmail() {
        c.innerHTML = '<p>Seu valor, seus avisos e seu histórico voltam como estavam.</p><input type="email" inputmode="email" autocomplete="email" autocapitalize="none" enterkeyhint="send" placeholder="Seu e-mail" aria-label="Seu e-mail" value="' + esc(mail) + '"><label class="e3-ac"><input type="checkbox"><span>Li e aceito os <a href="../termos/" target="_blank" rel="noopener">Termos de uso</a> e a <a href="../privacidade/" target="_blank" rel="noopener">Política de privacidade</a>.</span></label><p class="e3-msg" role="status"></p><button type="button" class="e3-b1" data-codigo>Receber o código</button>';
        var i = c.querySelector('[type=email]'), ac = c.querySelector('[type=checkbox]'), b = c.querySelector('[data-codigo]'), msg = c.querySelector('.e3-msg');
        i.oninput = ac.onchange = function () { msg.textContent = ''; }; i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); b.click(); } };
        b.onclick = function () {
          mail = i.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(mail)) { msg.textContent = erroConta({ erro: 'email' }); return; }
          if (!ac.checked) { msg.textContent = erroConta({ erro: 'aceite' }); return; }
          b.disabled = true; b.textContent = 'Enviando…'; var volta = function (j) { msg.textContent = erroConta(j); b.disabled = false; b.textContent = 'Receber o código'; };
          SpotPerfil.pedirCodigo(mail).then(function (j) { if (j.ok) passoCodigo(); else volta(j); }, function () { volta(null); });
        };
      }
      function passoCodigo() {
        c.innerHTML = '<p>Mandei um código de 6 números para <b>' + esc(mail) + '</b>.</p><input type="text" class="e3-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="Código de 6 números"><p class="e3-msg" role="status"></p><button type="button" class="e3-b1" data-entrar>Entrar</button><div class="e3-rd"><button type="button" data-outro-cod>Mandar outro código</button><button type="button" data-outro-mail>Trocar o e-mail</button></div>';
        var i = c.querySelector('input'), b = c.querySelector('[data-entrar]'), msg = c.querySelector('.e3-msg'); i.focus();
        i.oninput = function () { i.value = i.value.replace(/\D/g, '').slice(0, 6); msg.textContent = ''; if (i.value.length === 6) b.click(); };
        b.onclick = function () {
          if (b.disabled) return; if (i.value.length !== 6) { msg.textContent = 'O código tem 6 números.'; return; }
          b.disabled = true; b.textContent = 'Entrando…'; var volta = function (j) { msg.textContent = erroConta(j); b.disabled = false; b.textContent = 'Entrar'; i.select(); };
          SpotPerfil.entrar(mail, i.value).then(function (j) { if (!j.ok) return volta(j); ev(j.restaurou ? 'ja-uso/voltou' : 'ja-uso/vazia'); if (j.restaurou) voltou(j); else nova(); }, function () { volta(null); });
        };
        c.querySelector('[data-outro-cod]').onclick = function () { SpotPerfil.pedirCodigo(mail).then(function (j) { msg.textContent = j.ok ? 'Mandei outro código.' : erroConta(j); }, function () { msg.textContent = erroConta(null); }); };
        c.querySelector('[data-outro-mail]').onclick = passoEmail;
      }
      function voltou(j) { esquecer(); f.remove(); convite(null, { entrou: true, aviso: 'Pronto. Trouxe o que estava guardado na sua conta.' }, function () { if (op.aoEntrar) op.aoEntrar(j); else location.reload(); }); }
      function nova() { c.innerHTML = '<p>E-mail confirmado. Esta conta ainda não tem um objetivo guardado. Escolha o seu e ele fica salvo nela.</p><button type="button" class="e3-b1">Escolher o meu objetivo</button>'; c.querySelector('button').onclick = function () { f.remove(); p1(); cada(M, '.e3-sp', function (e) { spot(e, e.dataset.o); }); }; }
      passoEmail();
    }

    // ---------- fim ----------
    function fechar() { if (fechado) return; fechado = true; soltar(); o.classList.add('e3-sai'); setTimeout(function () { o.remove(); }, CALMO ? 0 : 440); }
    function sair(p, x, fim) { if (fechado) return; fechar(); setTimeout(function () { if (op.aoTerminar) op.aoTerminar(p || null, x || {}); if (fim) fim(); }, CALMO ? 0 : 300); }
    // q: {t: preço do aviso, bt e nao: os botões do passo 3}, {semAviso} ou {} (sem perguntar de aviso)
    function concluir(q) {
      if (concluiu) return; concluiu = true; esquecer();
      var ac = l.id === 'acompanha', v = !ac && !S.sem && S.v >= 100 ? Math.round(S.v) : 0, d = v ? data() : '';
      var p = { quem: l.quem || A.quem || undefined, lado: ac ? 'acompanha' : S.rec ? 'recebe' : 'paga', objetivo: l.id, valor: v, moeda: v && !usd() ? 'BRL' : undefined, data: d, nome: l.nome };
      var r = (op.salvar && op.salvar(p)) || {}; ev('entrou/' + l.k + (d ? '/com-data' : ''));
      var a = q.t && op.alerta && op.alerta(), tem = !!a && !a.validar(q.t); if (tem) { a.salvar(q.t); ev('alerta/anotou'); }
      if (!tem) { if (r.guardou) return pronto(p, r, 0, ''); return convite(p, { aviso: ac ? 'Pronto. O dólar de hoje está aqui.' : q.semAviso ? 'Pronto. Você marca o aviso quando quiser.' : 'Pronto.' }); }
      if (!op.avisos) return pronto(p, r, q.t, raiz.SpotAvisos && !(SpotAvisos.ligado() && SpotAvisos.situacao() === 'pode') ? 'desligado' : 'ligado');
      // a janela do celular pode demorar: ninguém fica preso esperando por ela
      var foi = false, segue = function (como) { if (foi) return; foi = true; pronto(p, r, q.t, como); };
      q.bt.disabled = true; q.bt.textContent = 'Ligando os avisos…'; q.nao.textContent = 'Seguir sem as notificações'; q.nao.onclick = function () { ev('avisos/agora-nao'); segue('desligado'); }; ev('avisos/ligar');
      var pedido; try { pedido = Promise.resolve(op.avisos.ligar()); } catch (e) { pedido = Promise.reject(e); }
      pedido.then(function () { segue('ligado'); }, function (e) { segue(e && e.message === 'negado' ? 'negado' : 'desligado'); });
    }
    // 30/12 (Diego: "o usuário está sendo avisado para ativar os avisos?"): quem não marcou preço também recebe o convite, uma vez, antes de
    // entrar. Só na primeira vez e só onde o celular ainda pode pedir; a janela do celular sai do toque em "Ligar os avisos".
    function convite(p, x, fim) {
      if (op.direto || !op.avisos) return sair(p, x, fim);
      ev('convite'); x.convite = 1;
      var i = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
      var f = tela('<div class="e3-sp" data-o="wink"></div><h1>Posso te<br>avisar?</h1><p role="status">Mando uma mensagem no celular, mesmo com o app fechado, quando sair:</p><ul class="e3-cv"><li>' + i('<path d="M4 17l5-5 4 3 7-8M15 7h5v5"/>') + 'Expectativa do dólar</li><li>' + i('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>') + 'Áudio e vídeo da Mesa</li><li>' + i('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>') + 'Fechamento do dólar</li></ul>',
        '<button type="button" class="e3-b1" data-cv-sim>Ligar os avisos</button><button type="button" class="e3-b2" data-cv-nao>Agora não</button>');
      var b = f.querySelector('[data-cv-sim]'), n = f.querySelector('[data-cv-nao]'), foi = false;
      var ir = function (m) { if (foi) return; foi = true; if (m) x.aviso = m; sair(p, x, fim); };
      n.onclick = function () { ev('convite/agora-nao'); ir(); };
      b.onclick = function () {
        b.disabled = true; b.textContent = 'Ligando os avisos…'; n.textContent = 'Seguir sem os avisos'; ev('convite/ligar');
        var q; try { q = Promise.resolve(op.avisos.ligar()); } catch (e) { q = Promise.reject(e); }
        q.then(function () { ir('Pronto. Os avisos estão ligados.'); }, function (e) {
          if (foi) return; if (!(e && e.message === 'negado' && op.avisos.ajustes)) return ir('Os avisos ficaram desligados. Para ligar, toque em Alertas no menu.');
          f.querySelector('h1').innerHTML = 'Os avisos<br>ficaram desligados.'; f.querySelector('p').textContent = 'Para receber com o app fechado, ligue as notificações nos Ajustes do iPhone.'; f.querySelector('ul').remove();
          b.disabled = false; b.textContent = 'Abrir os Ajustes'; b.onclick = function () { ev('convite/ajustes'); op.avisos.ajustes(); ir(); };
        });
      };
    }
    function pronto(p, r, t, como) {
      var ac = l.id === 'acompanha', prende = como === 'negado' && op.avisos && op.avisos.ajustes;
      var li = ac ? [] : [l.t + (S.rec && !/receb/i.test(l.t) ? ', vou receber' : ''), p.valor ? (usd() ? 'USD ' : 'R$ ') + br(p.valor) : '', p.data ? 'Até ' + diaTxt(p.data, 1) : ''].filter(Boolean);
      var f = tela('<div class="e3-sp" data-o="wink"></div><h1>' + (t ? 'Seu plano<br>está pronto.' : 'Pronto,<br>está trocado.') + '</h1><ul>' + li.map(function (x) { return '<li>' + OK + esc(x) + '</li>'; }).join('') + (t ? '<li class="e3-av">' + OK + 'Aviso em ' + n3(t) + '</li>' : '') + '</ul>' + (r.guardou ? '<p class="e3-foi">' + esc(r.guardou) + ' foi para o seu histórico.</p>' : '') +
        (prende ? '<p class="e3-foi">As notificações ficaram desligadas. Para receber o aviso com o app fechado, ligue nos Ajustes do iPhone.</p>' : ''),
        prende ? '<button type="button" class="e3-b1" data-aj>Abrir os Ajustes</button><button type="button" class="e3-b2" data-aj-nao>Seguir sem as notificações</button>' : '');
      f.setAttribute('role', 'status');
      var msg = !t ? 'Pronto. O que você acompanha agora está aqui.' : como === 'ligado' ? 'Eu te aviso quando chegar a ' + n3(t) + '.' : 'Sem as notificações, o aviso só aparece com o app aberto.', ir = function () { sair(p, { aviso: msg }); };
      if (prende) { f.querySelector('[data-aj]').onclick = function () { ev('avisos/ajustes'); op.avisos.ajustes(); ir(); }; f.querySelector('[data-aj-nao]').onclick = ir; return; }
      f.onclick = ir; setTimeout(ir, r.guardou ? 3400 : 1900);
    }

    // ---------- teclado, tamanho e começo ----------
    function teclado() { var vv = raiz.visualViewport, k = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)); o.style.setProperty('--e3-teclado', (k > 120 ? k : 0) + 'px'); o.classList.toggle('e3-digita', k > 120); if (des) des(); }
    function tamanho() { if (des) des(); }
    function soltar() { removeEventListener('resize', tamanho); if (raiz.visualViewport) { visualViewport.removeEventListener('resize', teclado); visualViewport.removeEventListener('scroll', teclado); } }
    addEventListener('resize', tamanho); if (raiz.visualViewport) { visualViewport.addEventListener('resize', teclado); visualViewport.addEventListener('scroll', teclado); }

    var retomou = false;
    if (op.direto) {
      var rec = A.lado === 'recebe', cand = LADOS.filter(function (x) { return x.id === A.objetivo && (x.conta === 'recebe') === rec; });
      if (cand.length > 1) cand = cand.filter(function (x) { return A.quem && x.quem === A.quem; });
      if (cand.length > 1) cand = cand.filter(function (x) { return x.nome === (A.nome || ''); }).concat(cand);
      // conta de um lado que não está nas fotos (trazer de volta o capital, por exemplo): entra como mais uma opção, para não sumir
      if (!cand.length && A.objetivo && A.objetivo !== 'acompanha') { var m = LADOS.filter(function (x) { return x.id === A.objetivo && (!A.quem || x.quem === A.quem); })[0]; if (m && LADOS.filter(function (x) { return x.id === A.objetivo; }).every(function (x) { return (x.conta === 'recebe') !== rec; })) { extra = {}; for (var z in m) extra[z] = m[z]; extra.k = m.k + '-v'; extra.conta = rec ? 'recebe' : 'paga'; cand = [extra]; } }
      l = cand[0] || null; S.rec = rec ? 1 : 0;
      if (op.alvo && op.alvo !== 'acompanha' && (!l || l.id !== op.alvo)) { var alvo = LADOS.filter(function (x) { return x.id === op.alvo && (!A.quem || x.quem === A.quem); })[0] || LADOS.filter(function (x) { return x.id === op.alvo; })[0]; if (alvo) { l = alvo; S.rec = alvo.conta === 'recebe' ? 1 : 0; } }
      if (l) { S.k = l.k; comecarLado(); }
    } else {
      // fechou no meio: volta de onde parou, por até 7 dias
      try { var g = JSON.parse(localStorage.getItem(MEIO) || 'null'), s = g && g.s; if (s && Date.now() - g.em < 7 * 864e5 && acha(s.k) && s.p >= 1 && s.p <= 3 && s.v >= 0) { for (var c in S) if (typeof s[c] === typeof S[c] || c === 'k') S[c] = s[c]; if (S.dia && S.dia < hojeISO()) S.dia = ''; l = acha(S.k); S.rec = l.conta === 'recebe' ? 1 : 0; S.t = 0; if (S.p === 3 && !S.vok) S.p = 2; retomou = true; } } catch (e) {}
    }
    pinta(0);
    if (!op.direto && !retomou && !CALMO && op.abertura !== false && raiz.SpotAbertura) abrirCena(); else if (!op.direto) uma('comecar');
    // a pergunta da abertura vira o título do primeiro passo: as medidas saem dele, já com a letra certa
    function abrirCena() {
      col.style.visibility = 'hidden';
      var H = M.querySelector('.e3-h h1'), sp = M.querySelector('.e3-h .e3-sp'), foi = false, vai3 = function () {
        if (foi || fechado) return; foi = true;
        var a = o.getBoundingClientRect(), h = H.getBoundingClientRect(), s = sp.getBoundingClientRect(), cs = getComputedStyle(H);
        try {
          SpotAbertura.abrir({ modo: 'longa', alvo: o, base: FOTOS, destino: { x: s.left - a.left + s.width / 2, y: s.top - a.top + s.height * .62, larg: 58, titulo: { x: h.left - a.left, y: h.top - a.top, tamanho: parseFloat(cs.fontSize), linha: parseFloat(cs.lineHeight) }, esconder: [H, sp] },
            aoSair: function (motivo) { acende(); ev('abertura/' + motivo); }, aoFim: function () {} });
        } catch (e) { acende(); }
      };
      function acende() {
        col.style.visibility = ''; uma('comecar'); if (CALMO) return;
        [CA, TR].concat([].filter.call(M.children, function (e) { return !e.classList.contains('e3-h'); }), M.querySelector('.e3-h p') || [], PE).forEach(function (e, i) { if (e.animate) e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 45, fill: 'backwards', easing: 'ease-out' }); });
      }
      var letra = document.fonts && document.fonts.load ? document.fonts.load('500 34px "Manrope E3"') : Promise.resolve();
      letra.then(vai3, vai3); setTimeout(vai3, 500);
    }
    return { fechar: function () { sair(null); } };
  }
  raiz.SpotEntrada = { inicio: inicio, LADOS: LADOS.concat(ACOMPANHA), css: css, erroConta: erroConta };
  // primeira vez no app: o 3D começa a descer já, junto com os dados do dia
  try { if (!CALMO && !localStorage.getItem('spot-inicio-visto') && raiz.SpotAbertura) SpotAbertura.preparar(FOTOS); } catch (e) {}
})(window);
