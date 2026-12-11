/* Desenhos de página do carrossel (Fase B, 11/12). Catálogo da pesquisa: cada página com uma ideia só,
   número sempre com fonte, sem contador de página, sem foto encaixotada entre faixas, amarelo só no detalhe.
   Campos usados: titulo, texto (uma linha por item; "rótulo | valor" quando a página pede par), rotulo,
   numero, numeroRotulo, antes, fonte, imagem, credito, fundo ('claro' | 'escuro' | 'azul'). */
(function () {
  'use strict';
  var M = window.MesaSlides; if (!M || !M.registrar) return;
  var K = M.kit, f = K.f;
  var NAV = '#0B1320', ACO = '#23405F', ACAO = '#1F3A5F', AMA = '#FFB703', BR = '#FFFFFF';
  var serif = function (tam) { return function (b) { return f(b ? 'serifI' : 'serif', tam); }; };
  var sans = function (tam) { return function (b) { return f(b ? 'sansB' : 'sans', tam); }; };

  function itens(s) { return String(s.texto || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean); }
  function par(l) { var i = l.indexOf('|'); return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }
  function num(v) { var m = String(v).replace(/\./g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : NaN; }
  // título que diminui até caber no número de linhas
  function ajustar(ctx, txt, larg, tam, maxL, min) {
    var lin = K.quebrar(ctx, txt || '', larg, serif(tam));
    while (lin.length > maxL && tam > (min || 48)) { tam -= 4; lin = K.quebrar(ctx, txt || '', larg, serif(tam)); }
    return { lin: lin, tam: tam, lh: Math.round(tam * 1.1) };
  }
  function escreverTitulo(ctx, a, x, y, cor, ponto) { K.desenharLinhas(ctx, a.lin, x, y + a.tam * 0.82, a.lh, serif(a.tam), cor, true, ponto, a.tam); return (a.lin.length - 1) * a.lh + a.tam; }
  function corrido(ctx, txt, x, y, larg, tam, cor, lhK) {
    var lin = K.quebrar(ctx, txt || '', larg, sans(tam)), lh = Math.round(tam * (lhK || 1.42));
    K.desenharLinhas(ctx, lin, x, y + tam * 0.82, lh, sans(tam), cor, false, cor, tam); return lin.length ? (lin.length - 1) * lh + tam : 0;
  }
  function rodape(ctx, cfg, o, cor, cor2) {
    var y = o.H - 70 - o.baixo; ctx.textBaseline = 'alphabetic';
    ctx.font = f('sansB', 24); ctx.fillStyle = cor; ctx.textAlign = 'left'; ctx.fillText(cfg.nome || '', 84, y);
    ctx.font = f('sans', 24); ctx.fillStyle = cor2 || cor; ctx.textAlign = 'right'; ctx.fillText(cfg.empresa || '', o.W - 84, y); ctx.textAlign = 'left';
  }
  function fonteDado(ctx, s, o, cor) { if (!s.fonte) return; ctx.font = f('sans', 22); ctx.fillStyle = cor; ctx.fillText(s.fonte, 84, o.H - 118 - o.baixo); }
  function credito(ctx, s, x, y, cor, vertical) {
    if (!s.credito) return; ctx.save(); ctx.font = f('sans', 19); ctx.fillStyle = cor;
    if (vertical) { ctx.translate(x, y); ctx.rotate(-Math.PI / 2); ctx.fillText(s.credito, 0, 0); } else ctx.fillText(s.credito, x, y);
    ctx.restore();
  }
  function tema(s, padrao) {
    var k = s.fundo || padrao;
    if (k === 'claro') return { fundo: BR, tit: '#111111', txt: '#3A3A38', cinza: '#6B6B6B', linha: '#DADAD6', ponto: ACO, forte: ACO };
    if (k === 'azul') return { fundo: ACO, tit: BR, txt: '#DCE4EE', cinza: '#AFC0D4', linha: 'rgba(255,255,255,.22)', ponto: AMA, forte: BR };
    return { fundo: NAV, tit: BR, txt: '#C9D2DE', cinza: '#8C9AAD', linha: 'rgba(255,255,255,.16)', ponto: AMA, forte: BR };
  }
  function semFoto(ctx, o, y, h) { var g = ctx.createLinearGradient(0, y, o.W, y + h); g.addColorStop(0, '#2A3C55'); g.addColorStop(1, NAV); ctx.fillStyle = g; ctx.fillRect(0, y, o.W, h); }
  function escurecer(ctx, o, paradas) { var g = ctx.createLinearGradient(0, 0, 0, o.H); paradas.forEach(function (p) { g.addColorStop(p[0], 'rgba(8,12,20,' + p[1] + ')'); }); ctx.fillStyle = g; ctx.fillRect(0, 0, o.W, o.H); }

  var P = {};

  // 1. Capa de revista: foto sangrada, nome da Mesa no alto como cabeçalho de revista, título grande embaixo
  P.revista = function (ctx, s, cfg, o) {
    if (o.img) K.cobrir(ctx, o.img, 0, 0, o.W, o.H, s.foco, s.focoX, s.zoom); else semFoto(ctx, o, 0, o.H);
    escurecer(ctx, o, [[0, .62], [.22, .12], [.5, .2], [.78, .82], [1, .92]]);
    var x = 84, y = 92 + o.cima;
    ctx.fillStyle = BR; ctx.font = f('serifI', 76); ctx.textBaseline = 'alphabetic'; ctx.fillText(cfg.empresa || 'Mesa de Câmbio', x - 2, y + 62);
    ctx.fillRect(x, y + 92, o.W - 168, 2);
    ctx.font = f('sans', 24); ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillText(cfg.nome || '', x, y + 132);
    var larg = o.W - 168, a = ajustar(ctx, s.titulo, larg, 108, 4, 64), hT = (a.lin.length - 1) * a.lh + a.tam;
    var hX = s.texto ? 110 : 0, base = o.H - 150 - o.baixo - hX - hT;
    if (s.rotulo) { ctx.font = f('sansB', 30); ctx.fillStyle = AMA; ctx.fillText(s.rotulo, x, base - 30); }
    escreverTitulo(ctx, a, x, base, BR, AMA);
    if (s.texto) corrido(ctx, s.texto, x, base + hT + 34, larg, 34, 'rgba(255,255,255,.86)');
    credito(ctx, s, o.W - 34, o.H - 160 - o.baixo, 'rgba(255,255,255,.7)', true);
    rodape(ctx, cfg, o, BR, 'rgba(255,255,255,.75)');
  };

  // 2. Capa dividida: foto ocupa o alto de ponta a ponta, título no branco embaixo, sem linha no meio
  P.dividida = function (ctx, s, cfg, o) {
    var hF = Math.round(o.H * 0.56);
    ctx.fillStyle = BR; ctx.fillRect(0, 0, o.W, o.H);
    if (o.img) K.cobrir(ctx, o.img, 0, 0, o.W, hF, s.foco, s.focoX, s.zoom); else semFoto(ctx, o, 0, hF);
    credito(ctx, s, 84, hF - 22, 'rgba(255,255,255,.85)');
    var x = 84, y = hF + 64, larg = o.W - 168;
    if (s.rotulo) { ctx.font = f('sansB', 28); ctx.fillStyle = ACO; ctx.fillText(s.rotulo, x, y + 20); y += 52; }
    var a = ajustar(ctx, s.titulo, larg, 80, 3, 54); y += escreverTitulo(ctx, a, x, y, '#111111', ACO) + 30;
    if (s.texto) corrido(ctx, s.texto, x, y, larg, 32, '#4A4A48');
    rodape(ctx, cfg, o, '#111111', '#6B6B6B');
  };

  // 3. Frase de tese: uma frase grande, nada mais
  P.tese = function (ctx, s, cfg, o) {
    var t = tema(s, 'claro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, a = ajustar(ctx, s.titulo, larg, 118, 6, 64), hT = (a.lin.length - 1) * a.lh + a.tam;
    var hX = s.texto ? 130 : 0, y = Math.max(200 + o.cima, (o.H - hT - hX) / 2 - 30);
    ctx.fillStyle = AMA; ctx.fillRect(x, y - 70, 72, 4);
    escreverTitulo(ctx, a, x, y, t.tit, t.ponto);
    if (s.texto) corrido(ctx, s.texto, x, y + hT + 46, larg * 0.86, 32, t.cinza);
    rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 4. Número em destaque: o número decisivo no centro, com o que ele mede e a fonte
  P.numero = function (ctx, s, cfg, o) {
    var t = tema(s, 'escuro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 120 + o.cima;
    if (s.rotulo) { ctx.font = f('sansB', 30); ctx.fillStyle = t.cinza; ctx.fillText(s.rotulo, x, y); y += 40; }
    if (s.titulo) { var a = ajustar(ctx, s.titulo, larg, 64, 3, 46); y += escreverTitulo(ctx, a, x, y, t.tit, t.ponto); }
    var n = String(s.numero || '').trim(), tam = 280; ctx.font = f('sansB', tam);
    while (n && ctx.measureText(n).width > larg && tam > 100) { tam -= 8; ctx.font = f('sansB', tam); }
    var yN = Math.max(y + tam + 60, o.H * 0.62);
    if (n) { ctx.fillStyle = t.forte; ctx.fillText(n, x - 6, yN); ctx.fillStyle = AMA; ctx.fillRect(x, yN + 34, Math.min(larg, ctx.measureText(n).width), 6); }
    else { ctx.save(); ctx.strokeStyle = t.cinza; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.strokeRect(x, yN - 190, 600, 210); ctx.font = f('sansB', 34); ctx.fillStyle = t.cinza; ctx.fillText('Escreva o número', x + 32, yN - 74); ctx.restore(); }
    var yy = yN + 96;
    if (s.numeroRotulo) { ctx.font = f('sansB', 34); ctx.fillStyle = t.tit; ctx.fillText(s.numeroRotulo, x, yy); yy += 46; }
    if (s.antes) { ctx.font = f('sans', 30); ctx.fillStyle = t.cinza; ctx.fillText(s.antes, x, yy); }
    fonteDado(ctx, s, o, t.cinza); rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 5. Torre de números: até 3 números empilhados, o último é o decisivo
  P.torre = function (ctx, s, cfg, o) {
    var t = tema(s, 'claro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 120 + o.cima;
    if (s.titulo) { var a = ajustar(ctx, s.titulo, larg, 66, 2, 48); y += escreverTitulo(ctx, a, x, y, t.tit, t.ponto) + 40; }
    var l = itens(s).slice(0, 3), area = o.H - 170 - o.baixo - y, h = area / Math.max(1, l.length);
    l.forEach(function (it, i) {
      var p = par(it), yy = y + i * h, ult = i === l.length - 1;
      ctx.fillStyle = t.linha; ctx.fillRect(x, yy, larg, 2);
      if (ult) { ctx.fillStyle = AMA; ctx.fillRect(x, yy, 8, h - 20); }
      var tam = Math.min(150, h * 0.5); ctx.font = f('sansB', tam);
      while (ctx.measureText(p[0]).width > larg - 40 && tam > 60) { tam -= 6; ctx.font = f('sansB', tam); }
      ctx.fillStyle = ult ? t.forte : t.tit; ctx.fillText(p[0], x + (ult ? 34 : 0), yy + 30 + tam * 0.86);
      ctx.font = f('sans', 32); ctx.fillStyle = t.cinza; ctx.fillText(p[1], x + (ult ? 36 : 2), yy + 30 + tam + 44);
    });
    fonteDado(ctx, s, o, t.cinza); rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 6. Barras: comparação honesta, sempre a partir do zero
  P.barras = function (ctx, s, cfg, o) {
    var t = tema(s, 'claro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 120 + o.cima;
    if (s.rotulo) { ctx.font = f('sansB', 28); ctx.fillStyle = t.cinza; ctx.fillText(s.rotulo, x, y); y += 40; }
    if (s.titulo) { var a = ajustar(ctx, s.titulo, larg, 66, 3, 48); y += escreverTitulo(ctx, a, x, y, t.tit, t.ponto) + 60; }
    var l = itens(s).slice(0, 6).map(par), vs = l.map(function (p) { return num(p[1]); }), mx = Math.max.apply(null, vs.filter(function (v) { return !isNaN(v); }).concat([0.0001]));
    var passo = Math.min(190, (o.H - 200 - o.baixo - y) / Math.max(1, l.length)), wMax = larg - 210;
    l.forEach(function (p, i) {
      var yy = y + i * passo, v = vs[i], w = isNaN(v) ? 0 : Math.max(8, wMax * Math.max(0, v) / mx), ult = i === l.length - 1;
      ctx.font = f('sansB', 34); ctx.fillStyle = t.txt; ctx.fillText(p[0], x, yy + 32);
      if (isNaN(v)) { ctx.save(); ctx.setLineDash([12, 9]); ctx.lineWidth = 3; ctx.strokeStyle = t.cinza; ctx.strokeRect(x, yy + 50, wMax * 0.55, 62); ctx.restore(); ctx.font = f('sans', 28); ctx.fillStyle = t.cinza; ctx.fillText('Escreva o valor', x + 24, yy + 92); return; }
      ctx.fillStyle = ult ? ACO : '#C9D3DF'; if (s.fundo === 'escuro' || s.fundo === 'azul') ctx.fillStyle = ult ? AMA : 'rgba(255,255,255,.3)';
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, yy + 50, w, 62, 6); else ctx.rect(x, yy + 50, w, 62); ctx.fill();
      ctx.font = f('sansB', 44); ctx.fillStyle = t.tit; ctx.fillText(p[1], x + w + 22, yy + 97);
    });
    fonteDado(ctx, s, o, t.cinza); rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 7. Antes e depois: a página dividida em duas metades de cor
  P.antesdepois = function (ctx, s, cfg, o) {
    var l = itens(s).map(par), a1 = l[0] || ['Antes', ''], a2 = l[1] || ['Depois', ''], meio = Math.round(o.H * 0.5);
    ctx.fillStyle = '#E8ECF1'; ctx.fillRect(0, 0, o.W, meio); ctx.fillStyle = NAV; ctx.fillRect(0, meio, o.W, o.H - meio);
    var x = 84, larg = o.W - 168, y = 110 + o.cima;
    if (s.titulo) { ctx.font = f('sansB', 30); ctx.fillStyle = ACO; ctx.fillText(s.titulo.replace(/\*/g, ''), x, y); }
    function bloco(p, y0, y1, cor, corR) {
      var a = ajustar(ctx, p[1], larg, 70, 4, 44), h = (a.lin.length - 1) * a.lh + a.tam, yy = y0 + (y1 - y0 - h - 60) / 2;
      ctx.font = f('sansB', 30); ctx.fillStyle = corR; ctx.fillText(p[0], x, yy + 20);
      escreverTitulo(ctx, a, x, yy + 56, cor, AMA);
    }
    bloco(a1, y + 20, meio, '#111111', ACO);
    bloco(a2, meio, o.H - 110 - o.baixo, BR, AMA);
    rodape(ctx, cfg, o, BR, '#8C9AAD');
  };

  // 8. Certo e errado: "em vez de" riscado, "faça assim" com marca
  P.certoerrado = function (ctx, s, cfg, o) {
    var t = tema(s, 'claro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 120 + o.cima;
    if (s.titulo) { var a = ajustar(ctx, s.titulo, larg, 64, 3, 46); y += escreverTitulo(ctx, a, x, y, t.tit, t.ponto) + 56; }
    var l = itens(s), errado = l.filter(function (v) { return /^(-|x\s)/i.test(v); }).map(function (v) { return v.replace(/^(-|x\s)\s*/i, ''); }),
      certo = l.filter(function (v) { return /^\+/.test(v); }).map(function (v) { return v.replace(/^\+\s*/, ''); });
    function grupo(tit, lista, ok) {
      ctx.font = f('sansB', 32); ctx.fillStyle = ok ? ACO : t.cinza; ctx.fillText(tit, x, y); y += 36;
      lista.forEach(function (v) {
        var cx = x + 22, cy = y + 34;
        ctx.lineWidth = 4; ctx.strokeStyle = ok ? ACO : '#A3A3A0'; ctx.fillStyle = ok ? ACO : 'transparent';
        ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); if (ok) ctx.fill(); else ctx.stroke();
        ctx.strokeStyle = ok ? BR : '#A3A3A0'; ctx.lineWidth = 4; ctx.beginPath();
        if (ok) { ctx.moveTo(cx - 9, cy); ctx.lineTo(cx - 2, cy + 7); ctx.lineTo(cx + 10, cy - 7); } else { ctx.moveTo(cx - 7, cy - 7); ctx.lineTo(cx + 7, cy + 7); ctx.moveTo(cx + 7, cy - 7); ctx.lineTo(cx - 7, cy + 7); }
        ctx.stroke();
        var lin = K.quebrar(ctx, v, larg - 84, ok ? function () { return f('sansB', 44); } : sans(44)), lh = 58;
        K.desenharLinhas(ctx, lin, x + 74, y + 50, lh, ok ? function () { return f('sansB', 44); } : sans(44), ok ? t.tit : '#8A8A87', false, t.tit, 44);
        if (!ok) { ctx.fillStyle = '#B5B5B2'; lin.forEach(function (li, k) { ctx.fillRect(x + 74, y + 35 + k * lh, li.w, 3); }); }
        y += Math.max(92, lin.length * lh + 34);
      });
      y += 34;
    }
    var hL = (errado.length + certo.length) * 100 + 200; y = Math.max(y, y + (o.H - 160 - o.baixo - y - hL) / 2);
    grupo('Em vez de', errado, false); ctx.fillStyle = t.linha; ctx.fillRect(x, y - 20, larg, 2); y += 40; grupo('Faça assim', certo, true);
    rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 9. Passo a passo: degraus numerados ligados por uma linha, o último em destaque
  P.passos = function (ctx, s, cfg, o) {
    var t = tema(s, 'claro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 120 + o.cima;
    if (s.titulo) { var a = ajustar(ctx, s.titulo, larg, 64, 2, 46); y += escreverTitulo(ctx, a, x, y, t.tit, t.ponto) + 60; }
    var l = itens(s).slice(0, 5).map(par), passo = Math.min(300, (o.H - 200 - o.baixo - y) / Math.max(1, l.length)), cx = x + 40;
    ctx.fillStyle = t.linha; ctx.fillRect(cx - 2, y + 40, 4, Math.max(0, (l.length - 1) * passo));
    l.forEach(function (p, i) {
      var yy = y + i * passo, ult = i === l.length - 1;
      ctx.fillStyle = ult ? AMA : (s.fundo === 'escuro' || s.fundo === 'azul' ? BR : NAV); ctx.beginPath(); ctx.arc(cx, yy + 40, 40, 0, 7); ctx.fill();
      ctx.font = f('sansB', 38); ctx.fillStyle = ult || s.fundo === 'escuro' || s.fundo === 'azul' ? NAV : BR; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), cx, yy + 53); ctx.textAlign = 'left';
      ctx.font = f('sansB', 46); ctx.fillStyle = t.tit; ctx.fillText(p[0], x + 118, yy + 56);
      if (p[1]) corrido(ctx, p[1], x + 118, yy + 84, larg - 118, 34, t.cinza, 1.35);
    });
    fonteDado(ctx, s, o, t.cinza); rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 10. Três cartões: cartões brancos empilhados, levemente fora de esquadro, sobre o marinho
  P.cartoes = function (ctx, s, cfg, o) {
    var t = tema(s, 'escuro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 120 + o.cima;
    if (s.titulo) { var a = ajustar(ctx, s.titulo, larg, 66, 2, 48); y += escreverTitulo(ctx, a, x, y, t.tit, t.ponto) + 56; }
    var l = itens(s).slice(0, 3).map(par), area = o.H - 160 - o.baixo - y, h = Math.min(300, area / Math.max(1, l.length) - 26), rot = [-1.6, 1.1, -0.6];
    l.forEach(function (p, i) {
      var yy = y + i * (h + 26), ox = i % 2 ? 26 : 0;
      ctx.save(); ctx.translate(x + ox + (larg - 26) / 2, yy + h / 2); ctx.rotate(rot[i] * Math.PI / 180);
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; ctx.fillStyle = BR;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-(larg - 26) / 2, -h / 2, larg - 26, h, 26); else ctx.rect(-(larg - 26) / 2, -h / 2, larg - 26, h); ctx.fill();
      ctx.shadowColor = 'transparent';
      if (i === l.length - 1) { ctx.fillStyle = AMA; ctx.fillRect(-(larg - 26) / 2 + 44, -h / 2 + 44, 48, 6); }
      ctx.font = f('sansB', 40); ctx.fillStyle = '#111111'; ctx.fillText(p[0], -(larg - 26) / 2 + 44, -h / 2 + 108);
      if (p[1]) corrido(ctx, p[1], -(larg - 26) / 2 + 44, -h / 2 + 132, larg - 120, 30, '#4A4A48', 1.35);
      ctx.restore();
    });
    rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 11. Foto como prova: foto de ponta a ponta no alto, legenda de jornal embaixo com crédito
  P.prova = function (ctx, s, cfg, o) {
    var hF = Math.round(o.H * 0.62);
    ctx.fillStyle = BR; ctx.fillRect(0, 0, o.W, o.H);
    if (o.img) K.cobrir(ctx, o.img, 0, 0, o.W, hF, s.foco, s.focoX, s.zoom); else semFoto(ctx, o, 0, hF);
    var x = 84, larg = o.W - 168, y = hF + 40;
    if (s.credito) { ctx.font = f('sans', 20); ctx.fillStyle = '#7A7A77'; ctx.textAlign = 'right'; ctx.fillText(s.credito, o.W - 84, y); ctx.textAlign = 'left'; }
    y += 34;
    var a = ajustar(ctx, s.titulo, larg, 58, 2, 42); y += escreverTitulo(ctx, a, x, y, '#111111', ACO) + 22;
    if (s.texto) corrido(ctx, s.texto, x, y, larg, 30, '#4A4A48', 1.38);
    rodape(ctx, cfg, o, '#111111', '#6B6B6B');
  };

  // 12. Página de jornal: cabeçalho com régua dupla, manchete e texto em duas colunas
  P.jornal = function (ctx, s, cfg, o) {
    ctx.fillStyle = BR; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 96 + o.cima;
    ctx.font = f('serifI', 64); ctx.fillStyle = '#111111'; ctx.textAlign = 'center'; ctx.fillText(cfg.empresa || 'Mesa de Câmbio', o.W / 2, y + 54); ctx.textAlign = 'left';
    ctx.fillRect(x, y + 84, larg, 4); ctx.fillRect(x, y + 94, larg, 1.5);
    ctx.font = f('sans', 22); ctx.fillStyle = '#555'; ctx.fillText(s.rotulo || '', x, y + 128); ctx.textAlign = 'right'; ctx.fillText(cfg.nome || '', o.W - 84, y + 128); ctx.textAlign = 'left';
    ctx.fillRect(x, y + 146, larg, 1.5);
    y += 196;
    var a = ajustar(ctx, s.titulo, larg, o.img ? 86 : 104, o.img ? 3 : 4, 56); y += escreverTitulo(ctx, a, x, y, '#111111', ACO) + 48;
    if (o.img) { var hI = Math.round((o.H - y - 200 - o.baixo) * 0.5); K.cobrir(ctx, o.img, x, y, larg, hI, s.foco, s.focoX, s.zoom); y += hI + 10; if (s.credito) { ctx.font = f('sans', 18); ctx.fillStyle = '#7A7A77'; ctx.fillText(s.credito, x, y + 14); } y += 40; }
    var gap = 44, cw = (larg - gap) / 2, lin = K.quebrar(ctx, s.texto || '', cw, sans(32)), lh = 46, cab = Math.max(1, Math.floor((o.H - 130 - o.baixo - y) / lh)), metade = Math.min(cab, Math.ceil(lin.length / 2));
    K.desenharLinhas(ctx, lin.slice(0, metade), x, y + 28, lh, sans(32), '#2B2B2A', false, ACO, 32);
    K.desenharLinhas(ctx, lin.slice(metade, metade + cab), x + cw + gap, y + 28, lh, sans(32), '#2B2B2A', false, ACO, 32);
    ctx.fillStyle = '#D0D0CC'; ctx.fillRect(x + cw + gap / 2, y, 1.5, Math.min(metade, cab) * lh);
  };

  // 13. Resumo e chamada final
  P.resumo = function (ctx, s, cfg, o) {
    var t = tema(s, 'azul'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, y = 130 + o.cima;
    var a = ajustar(ctx, s.titulo, larg, 76, 3, 52); y += escreverTitulo(ctx, a, x, y, t.tit, t.ponto) + 60;
    var li = itens(s).slice(0, 5), folga = Math.max(40, Math.min(90, (o.H - 330 - o.baixo - y - li.length * 60) / Math.max(1, li.length)));
    li.forEach(function (v) {
      ctx.strokeStyle = AMA; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y + 28); ctx.lineTo(x + 13, y + 41); ctx.lineTo(x + 36, y + 12); ctx.stroke();
      y += corrido(ctx, v, x + 66, y, larg - 66, 44, t.tit, 1.28) + folga;
    });
    var cta = s.rotulo || 'Me chama no direct', yb = o.H - 210 - o.baixo;
    ctx.font = f('sansB', 34); var wc = ctx.measureText(cta).width + 80;
    ctx.fillStyle = BR; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, yb, wc, 84, 42); else ctx.rect(x, yb, wc, 84); ctx.fill();
    ctx.fillStyle = NAV; ctx.fillText(cta, x + 40, yb + 54);
    rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  // 14. Pergunta final: uma pergunta para a pessoa responder
  P.pergunta = function (ctx, s, cfg, o) {
    var t = tema(s, 'escuro'); ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, o.W, o.H);
    var x = 84, larg = o.W - 168, a = ajustar(ctx, s.titulo, larg, 104, 5, 60), hT = (a.lin.length - 1) * a.lh + a.tam, y = (o.H - hT) / 2 - 40;
    ctx.save(); ctx.globalAlpha = 0.12; ctx.font = f('serifI', 620); ctx.fillStyle = BR; ctx.fillText('?', o.W - 380, o.H * 0.58); ctx.restore();
    escreverTitulo(ctx, a, x, y, t.tit, AMA);
    ctx.fillStyle = AMA; ctx.fillRect(x, y + hT + 46, 72, 4);
    if (s.texto) corrido(ctx, s.texto, x, y + hT + 86, larg * 0.85, 32, t.txt);
    rodape(ctx, cfg, o, t.tit, t.cinza);
  };

  Object.keys(P).forEach(function (k) { M.registrar(k, P[k]); });
  M.NOMES_PAGINA = { revista: 'Capa de revista', dividida: 'Capa dividida', tese: 'Frase de tese', numero: 'Número em destaque', torre: 'Torre de números', barras: 'Barras', antesdepois: 'Antes e depois', certoerrado: 'Certo e errado', passos: 'Passo a passo', cartoes: 'Três cartões', prova: 'Foto como prova', jornal: 'Página de jornal', resumo: 'Resumo e chamada', pergunta: 'Pergunta final' };
  M.PAGINA_COM_FOTO = { revista: 1, dividida: 1, prova: 1, jornal: 1 };
})();
