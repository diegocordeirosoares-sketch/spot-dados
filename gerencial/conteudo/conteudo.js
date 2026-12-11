/* Editor de carrossel e post do gerencial (Fase 1).
   Desenha cada slide num canvas 1080x1350 e exporta em JPEG.
   Tipos: A (foto do Diego no topo + texto), B (imagem com texto + texto), C (post único com imagem). */
(function () {
  'use strict';
  var W = 1080, H = 1350;
  var cimaExtra = 0, baixoExtra = 0; // margens dos Stories (topo e caixa de resposta)
  var ALTURAS = { '4:5': 1350, '1:1': 1080, '9:16': 1920 };
  function altura(post) { return ALTURAS[(post.cfg && post.cfg.formato) || '4:5'] || 1350; }
  var COR = {
    escuro: '#121212', claro: '#FFFFFF',
    tituloE: '#F7F7F5', tituloC: '#111111',
    corridoE: '#C9C9C6', corridoC: '#333331',
    cinzaE: '#8E8E8E', cinzaC: '#6B6B6B',
    linhaE: '#3C3C3C', linhaC: '#C4C4C0',
    azulE: '#4F86C6', azulC: '#173F67',
    aco: '#23405F' // azul aço (09/12, o Diego gostou do azul do lote do GPT)
  };
  var F = {
    serif: "400 {s}px 'Source Serif'", serifI: "600 {s}px 'Source Serif'",
    sans: "400 {s}px 'Inter'", sansB: "600 {s}px 'Inter'",
    mono: "500 {s}px 'Inter'", monoB: "600 {s}px 'Inter'"
  };
  function f(k, s) { return F[k].replace('{s}', s); }
  var MAX_SLIDES = 10, LIMITE_LEGENDA = 2200;

  /* ---------- fontes e imagens ---------- */
  var fontes = [
    ['Source Serif', 'fontes/source-serif-4-latin-400-normal.woff2', { weight: '400' }],
    ['Source Serif', 'fontes/source-serif-4-latin-600-normal.woff2', { weight: '600' }],
    ['Inter', 'fontes/inter-latin-400-normal.woff2', { weight: '400' }],
    ['Inter', 'fontes/inter-latin-600-normal.woff2', { weight: '600' }],
    ['Inter', 'fontes/inter-latin-500-normal.woff2', { weight: '500' }]
  ];
  function carregarFontes() {
    return Promise.all(fontes.map(function (x) {
      var ff = new FontFace(x[0], 'url(' + x[1] + ')', x[2]);
      return ff.load().then(function (l) { document.fonts.add(l); });
    }));
  }
  var cacheImg = {};
  function imagem(src) {
    if (!src) return Promise.resolve(null);
    if (cacheImg[src]) return cacheImg[src];
    cacheImg[src] = new Promise(function (ok) {
      var im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { ok(null); };
      im.src = src;
    });
    return cacheImg[src];
  }

  /* ---------- texto ---------- */
  // *trecho* vira negrito (sem itálico, pedido do Diego). Devolve lista de palavras {t, it}.
  function palavras(txt) {
    var out = [], it = false;
    String(txt || '').split(/(\*)/).forEach(function (p) {
      if (p === '*') { it = !it; return; }
      p.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { if (/\n/.test(w)) out.push({ br: true }); else out.push({ sp: true }); return; }
        out.push({ t: w, it: it });
      });
    });
    return out;
  }
  // Quebra em linhas. fonte(it) devolve a string de fonte.
  function quebrar(ctx, txt, largura, fonte) {
    var ws = palavras(txt), linhas = [], atual = [], larg = 0;
    ctx.font = fonte(false);
    var esp = ctx.measureText(' ').width;
    function fecha() { linhas.push({ itens: atual, w: larg }); atual = []; larg = 0; }
    var pendEsp = false;
    ws.forEach(function (w) {
      if (w.br) { fecha(); pendEsp = false; return; }
      if (w.sp) { pendEsp = true; return; }
      ctx.font = fonte(w.it);
      var lw = ctx.measureText(w.t).width;
      var extra = atual.length && pendEsp ? esp : 0;
      if (atual.length && larg + extra + lw > largura) { fecha(); extra = 0; }
      atual.push({ t: w.t, it: w.it, x: larg + extra, w: lw });
      larg += extra + lw; pendEsp = false;
    });
    if (atual.length) fecha();
    // evita palavra sozinha na última linha quando dá para puxar uma da anterior
    if (linhas.length > 1) {
      var ul = linhas[linhas.length - 1], pen = linhas[linhas.length - 2];
      if (ul.itens.length === 1 && pen.itens.length > 2) {
        var mov = pen.itens.pop();
        pen.w = pen.itens[pen.itens.length - 1].x + pen.itens[pen.itens.length - 1].w;
        var desloc = mov.w + esp;
        ul.itens.forEach(function (i) { i.x += desloc; });
        mov.x = 0; ul.itens.unshift(mov); ul.w += desloc;
        if (ul.w > largura) { // desfaz se estourar
          ul.itens.shift(); ul.itens.forEach(function (i) { i.x -= desloc; }); ul.w -= desloc;
          mov.x = pen.w + esp; pen.itens.push(mov); pen.w = mov.x + mov.w;
        }
      }
    }
    return linhas;
  }
  function desenharLinhas(ctx, linhas, x, y, lh, fonte, cor, pontoAzul, corAzul, tam) {
    ctx.fillStyle = cor; ctx.textBaseline = 'alphabetic';
    linhas.forEach(function (l, i) {
      var yy = y + i * lh;
      l.itens.forEach(function (it, j) {
        var t = it.t;
        var ultimo = pontoAzul && i === linhas.length - 1 && j === l.itens.length - 1 && /\.$/.test(t);
        if (ultimo) t = t.slice(0, -1);
        ctx.font = fonte(it.it);
        ctx.fillText(t, x + it.x, yy);
        if (ultimo) {
          var r = Math.max(5, Math.round(tam * 0.085));
          var wx = x + it.x + ctx.measureText(t).width + r + Math.round(tam * 0.06);
          ctx.fillStyle = corAzul; ctx.beginPath(); ctx.arc(wx, yy - r, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = cor;
        }
      });
    });
  }
  function espacado(ctx, txt, x, y, track, alinhar) {
    // letras espaçadas (rótulos de terminal)
    var total = 0, ls = String(txt).split('');
    ls.forEach(function (c) { total += ctx.measureText(c).width + track; });
    total -= track;
    var xx = alinhar === 'dir' ? x - total : x;
    ls.forEach(function (c) { ctx.fillText(c, xx, y); xx += ctx.measureText(c).width + track; });
    return total;
  }

  /* ---------- peças ---------- */
  function fotoCirculo(ctx, im, cx, cy, d) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.clip();
    if (im) {
      var s = Math.max(d / im.width, d / im.height);
      ctx.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2, im.width * s, im.height * s);
    } else { ctx.fillStyle = '#888'; ctx.fillRect(cx - d / 2, cy - d / 2, d, d); }
    ctx.restore();
  }
  // foto cobrindo a área: foco (vertical) e focoX (horizontal) de 0 a 1, zoom a partir de 1
  function cobrir(ctx, im, x, y, w, h, foco, focoX, zoom) {
    var s = Math.max(w / im.width, h / im.height) * Math.max(1, zoom || 1);
    var iw = im.width * s, ih = im.height * s;
    var fy = foco == null ? 0.5 : foco, fx = focoX == null ? 0.5 : focoX;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(im, x + (w - iw) * fx, y + (h - ih) * fy, iw, ih);
    ctx.restore();
  }
  function tema(escuro) {
    if (escuro === 'azul') return { fundo: COR.aco, titulo: '#FFFFFF', corrido: '#DCE4EE', cinza: '#AFC0D4', linha: '#4A6688', azul: '#FFFFFF', caixa: '#141A21' };
    return escuro ? { fundo: COR.escuro, titulo: COR.tituloE, corrido: COR.corridoE, cinza: COR.cinzaE, linha: COR.linhaE, azul: COR.azulE }
                  : { fundo: COR.claro, titulo: COR.tituloC, corrido: COR.corridoC, cinza: COR.cinzaC, linha: COR.linhaC, azul: COR.azulC };
  }
  // 08/12: sem faixa de série em caixa alta, sem contador e sem régua (o Diego achou "cara de IA")
  function faixaTopo() {}
  function reguaProgresso() {}
  function assinaturaCabecalho(ctx, t, foto, x, y, nome, arroba) {
    var d = 96;
    fotoCirculo(ctx, foto, x + d / 2, y + d / 2, d);
    ctx.fillStyle = t.azul; ctx.fillRect(x + d / 2 - 22, y + d + 14, 44, 4);
    ctx.font = f('sansB', 32); ctx.fillStyle = t.titulo; ctx.textBaseline = 'alphabetic';
    var nx = x + d + 26, base = y + 44;
    ctx.fillText(nome, nx, base);
    var nw = ctx.measureText(nome).width;
    ctx.fillStyle = t.azul; ctx.beginPath(); ctx.arc(nx + nw + 10, base - 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = f('sans', 24); ctx.fillStyle = t.cinza; ctx.fillText(arroba, nx, base + 38);
    return d + 18;
  }

  // Slide de texto (tipo A e miolo do B)
  function slideTexto(ctx, s, cfg, n, total, foto) {
    var escuro = s.fundo ? (s.fundo === 'azul' ? 'azul' : s.fundo === 'escuro') : fundoEscuro(cfg, n, total);
    var t = tema(escuro);
    if (!t.caixa) t.caixa = COR.aco;
    ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, W, H);
    faixaTopo(ctx, t, cfg.serie, n, total);
    var x = 84, larg = W - 168;
    var capa = n === 1;
    var topo = 150 + cimaExtra, fundo = H - 140 - baixoExtra;
    var temCab = s.cabecalho != null ? !!s.cabecalho : cfg.cabecalho !== false;
    var tt, tlh, serifF, linT, bt, blh, linP, hCab, hT, hP, hF, gap, total_h, cxT, cxLh, linC, hC, colT, hCol;
    var paras = String(s.texto || '').split(/\n\s*\n/).filter(function (p) { return p.trim(); });
    // diminui a letra aos poucos se o texto não couber (quadrado tem menos altura)
    [1, 0.93, 0.86, 0.8, 0.74].some(function (k) {
      tt = Math.round((capa ? 70 : 60) * k); tlh = Math.round(tt * 1.2);
      serifF = function (it) { return f(it ? 'serifI' : 'serif', tt); };
      linT = quebrar(ctx, s.titulo, larg, serifF);
      bt = Math.round(34 * k); blh = Math.round(bt * 1.5);
      linP = paras.map(function (p) { return quebrar(ctx, p.replace(/\n/g, ' '), larg, function () { return f('sans', bt); }); });
      hCab = temCab ? 96 + 18 + Math.round(56 * k) : 0;
      hT = linT.length ? (linT.length - 1) * tlh + tt : 0;
      hP = 0; linP.forEach(function (l, i) { hP += l.length * blh + (i ? 22 : 0); });
      hF = s.fonte ? 30 + 26 : 0;
      gap = hP ? Math.round(40 * k) : 0;
      cxT = Math.round(34 * k); cxLh = Math.round(cxT * 1.45);
      linC = s.caixa ? String(s.caixa).split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return quebrar(ctx, l, larg - 80, function () { return f('sansB', cxT); }); }) : [];
      hC = 0; linC.forEach(function (l) { hC += l.length * cxLh; }); if (hC) hC += 72 + (linC.length - 1) * 14 + Math.round(40 * k);
      colT = Math.round((s.numerosGrandes ? 104 : 64) * k);
      hCol = s.colunas ? Math.round(40 * k) + Math.max.apply(null, s.colunas.map(function (c) { return (c.linhas || []).length; })) * Math.round(132 * k * colT / Math.round(64 * k)) : 0;
      total_h = hCab + hT + gap + hP + hC + hCol + hF;
      return total_h <= fundo - topo;
    });
    var y = Math.max(topo, topo + (fundo - topo - total_h) / 2);
    if (temCab) { assinaturaCabecalho(ctx, t, foto, x, y, cfg.nome, cfg.arroba); y += hCab; }
    desenharLinhas(ctx, linT, x, y + tt * 0.8, tlh, serifF, t.titulo, true, t.azul, tt);
    y += hT + gap;
    linP.forEach(function (l, i) {
      if (i) y += 22;
      ctx.font = f('sans', bt);
      desenharLinhas(ctx, l, x, y + bt * 0.78, blh, function () { return f('sans', bt); }, t.corrido, false);
      y += l.length * blh;
    });
    if (linC.length) { // caixa azul com perguntas ou frases curtas
      var cy0 = y + (hP ? 40 : 0), chh = 72 + (linC.length - 1) * 14; linC.forEach(function (l) { chh += l.length * cxLh; });
      ctx.fillStyle = t.caixa; ctx.fillRect(x, cy0, larg, chh);
      var yy = cy0 + 36;
      linC.forEach(function (l) { desenharLinhas(ctx, l, x + 40, yy + cxT * 0.8, cxLh, function () { return f('sansB', cxT); }, '#FFFFFF', false); yy += l.length * cxLh + 14; });
      y = cy0 + chh;
    }
    if (s.colunas) { // números lado a lado: rótulo curto em escrita normal + valor grande
      var cw = (larg - 60) / s.colunas.length, y0c = y + 40;
      s.colunas.forEach(function (c, ci) {
        var xx = x + ci * (cw + 60), yy = y0c;
        if (ci) { ctx.fillStyle = t.linha; ctx.fillRect(xx - 30, y0c, 2, hCol - 40); }
        (c.linhas || []).forEach(function (ln) {
          if (ln[3]) { ctx.fillStyle = t.titulo; ctx.fillRect(xx, yy - 10, Math.min(cw, 520), 3); yy += 8; } // linha de total da conta
          ctx.font = f('sans', 26); ctx.fillStyle = t.cinza; ctx.fillText(ln[0], xx, yy + 26);
          ctx.font = f('serifI', colT); ctx.fillStyle = ln[2] ? t.azul === '#FFFFFF' ? '#FFFFFF' : COR.aco : t.titulo; ctx.fillText(ln[1], xx, yy + 26 + 16 + colT * 0.85);
          yy += Math.round(132 * (colT / 64));
        });
      });
      y = y0c + hCol - 40;
    }
    if (s.fonte) { ctx.font = f('sans', 21); ctx.fillStyle = t.cinza; ctx.fillText('Fonte: ' + s.fonte, x, y + 30 + 18); }
    reguaProgresso(ctx, t, n, total);
  }

  // Slide com imagem (tipo C e capa do B)
  function slideImagem(ctx, s, cfg, n, total, foto, img) {
    var t = tema(true);
    ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, W, H);
    var hImg = Math.round(H * 0.696);
    if (img && cfg.fotoInteira) {
      // foto ocupando o slide inteiro, com um degradê suave só atrás do texto
      if (s.caber) { // foto deitada inteira (ex.: foto de grupo): fundo com a própria foto desfocada
        ctx.save(); ctx.filter = 'blur(36px) brightness(0.55)'; cobrir(ctx, img, -60, -60, W + 120, H + 120, 0.5, 0.5, 1); ctx.restore();
        var lw = W, lh = Math.round(img.height * W / img.width), ly = Math.round(Math.max(cimaExtra + 60, (H - baixoExtra - 420 - lh) / 2));
        ctx.drawImage(img, 0, ly, lw, lh);
      } else cobrir(ctx, img, 0, 0, W, H, s.foco, s.focoX, s.zoom);
      var gi = Math.round(H * 0.45), gs = ctx.createLinearGradient(0, gi, 0, H);
      gs.addColorStop(0, 'rgba(12,12,12,0)'); gs.addColorStop(0.55, 'rgba(12,12,12,.55)'); gs.addColorStop(1, 'rgba(12,12,12,.78)');
      ctx.fillStyle = gs; ctx.fillRect(0, gi, W, H - gi);
    } else if (img) {
      cobrir(ctx, img, 0, 0, W, hImg, s.foco, s.focoX, s.zoom);
      var g = ctx.createLinearGradient(0, hImg - 300, 0, hImg);
      g.addColorStop(0, 'rgba(18,18,18,0)'); g.addColorStop(1, 'rgba(18,18,18,1)');
      ctx.fillStyle = g; ctx.fillRect(0, hImg - 300, W, 300);
    } else {
      ctx.fillStyle = '#1d1d1d'; ctx.fillRect(0, 0, W, hImg);
      ctx.font = f('sans', 30); ctx.fillStyle = t.cinza; ctx.textAlign = 'center';
      ctx.fillText('Escolha uma foto', W / 2, hImg / 2); ctx.textAlign = 'left';
    }
    if (s.credito) {
      ctx.save(); ctx.font = f('sans', 19); ctx.fillStyle = 'rgba(247,247,245,.7)';
      ctx.translate(W - 40, hImg - 330); ctx.rotate(-Math.PI / 2); ctx.fillText(s.credito, 0, 0); ctx.restore();
    }
    var x = 84, larg = W - 168;
    var tt = 68, tlh = Math.round(tt * 1.16);
    var serifF = function (it) { return f(it ? 'serifI' : 'serif', tt); };
    var linT = quebrar(ctx, s.titulo, larg, serifF);
    var hT = (linT.length - 1) * tlh + tt;
    // o título sobe sobre a foto conforme o número de linhas, terminando acima dos rótulos
    var yBase = H - baixoExtra - 270;
    var y0 = yBase - hT;
    desenharLinhas(ctx, linT, x, y0 + tt * 0.8, tlh, serifF, t.titulo, true, t.azul, tt);
    if (s.rotulos) { // linha de contexto escrita normal, como legenda de foto
      ctx.font = f('serif', 32); ctx.fillStyle = t.corrido;
      ctx.fillText(String(s.rotulos).trim().replace(/\s{2,}/g, ', '), x, yBase + 58);
    }
    // assinatura
    var yb = H - 100 - baixoExtra;
    ctx.font = f('sansB', 30); ctx.fillStyle = t.titulo;
    ctx.fillText(cfg.nome, x, yb);
    var nw = ctx.measureText(cfg.nome).width;
    ctx.fillStyle = t.azul; ctx.beginPath(); ctx.arc(x + nw + 10, yb - 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x, yb + 20, 36, 4);
    ctx.font = f('sans', 26); ctx.fillStyle = t.cinza; ctx.textAlign = 'right';
    ctx.fillText(String(cfg.empresa || ''), W - 84, yb); ctx.textAlign = 'left';
  }

  function fundoEscuro(cfg, n, total) {
    if (cfg.fundo === 'escuro') return true;
    if (cfg.fundo === 'claro') return false;
    return n === 1 || n === total; // "mesa": capa e fechamento escuros
  }

  // cada slide tem o seu desenho: foto (foto inteira com título), caixa (frase numa caixa branca sobre a foto) ou texto
  function layout(post, i) {
    var s = post.slides[i];
    if (s.layout) return s.layout;
    return post.tipo === 'C' || (post.tipo === 'B' && i === 0) ? 'foto' : 'texto';
  }
  function slideCaixa(ctx, s, cfg, n, total, img) {
    ctx.fillStyle = '#1d1d1d'; ctx.fillRect(0, 0, W, H);
    if (img) cobrir(ctx, img, 0, 0, W, H, s.foco, s.focoX, s.zoom);
    var tam = 64, lh = Math.round(tam * 1.2), larg = W - 2 * 130;
    var fnt = function (it) { return f(it ? 'serifI' : 'serif', tam); };
    var lin = quebrar(ctx, s.titulo || '', larg, fnt);
    var hT = (lin.length - 1) * lh + tam, pad = 44;
    var cx = 60, cw = W - 120, ch = hT + pad * 2 + 10;
    var cy = Math.round(H * (s.caixaY == null ? 0.42 : s.caixaY) - ch / 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(cx, cy, cw, ch);
    // centraliza cada linha
    lin.forEach(function (l, k) {
      var w = 0; l.itens.forEach(function (it) { ctx.font = fnt(it.it); w = Math.max(w, it.x + ctx.measureText(it.t).width); });
      desenharLinhas(ctx, [l], (W - w) / 2, cy + pad + tam * 0.85 + k * lh, lh, fnt, '#111111', k === lin.length - 1, COR.azulC, tam);
    });

    if (s.credito) { ctx.font = f('sans', 19); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText(s.credito, 60, H - 50 - baixoExtra); }
  }

  // Resultado de decisão ou dado (Fed, Copom, payroll, inflação), 09/12: uma informação só, sem exagero.
  // Campos: rotulo (quem e quando), titulo (frase curta), apoio (uma linha), numeroRotulo, numero, antes, fonte.
  function slideResultado(ctx, s, cfg, foto, img) {
    var claro = s.fundo === 'claro';
    var t = claro ? { fundo: '#FFFFFF', titulo: '#111111', corrido: '#333331', cinza: '#6B6B6B', linha: '#D6D6D2', azul: COR.aco, num: COR.aco }
                  : { fundo: COR.aco, titulo: '#FFFFFF', corrido: '#DCE4EE', cinza: '#AFC0D4', linha: '#4A6688', azul: '#9CC1EA', num: '#FFFFFF' };
    ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, W, H);
    if (img) { // 09/12: foto real de fundo, escurecida para o texto ler bem (Diego preferiu com imagem)
      t = { fundo: '#000', titulo: '#FFFFFF', corrido: '#E6E6E3', cinza: '#C9CED6', linha: 'rgba(255,255,255,.35)', azul: '#9CC1EA', num: '#FFFFFF' };
      cobrir(ctx, img, 0, 0, W, H, s.foco, s.focoX, s.zoom);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(10,14,20,.78)'); g.addColorStop(0.42, 'rgba(10,14,20,.5)'); g.addColorStop(0.62, 'rgba(10,14,20,.86)'); g.addColorStop(1, 'rgba(10,14,20,.93)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (s.credito) { ctx.save(); ctx.font = f('sans', 19); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.translate(W - 36, H - 200 - baixoExtra); ctx.rotate(-Math.PI / 2); ctx.fillText(s.credito, 0, 0); ctx.restore(); }
    }
    var x = 84, larg = W - 168, y = 120 + cimaExtra;
    if (cfg.cabecalho !== false && foto) y += assinaturaCabecalho(ctx, t, foto, x, y, cfg.nome || '', cfg.arroba || '') + 70;
    else y += 40;
    if (s.rotulo) { ctx.font = f('sansB', 30); ctx.fillStyle = t.cinza; ctx.textBaseline = 'alphabetic'; ctx.fillText(s.rotulo, x, y); y += 40; }
    var tt = 84, tlh = Math.round(tt * 1.12), serifF = function (it) { return f(it ? 'serifI' : 'serif', tt); };
    var linT = quebrar(ctx, s.titulo || '', larg, serifF);
    while (linT.length > 3 && tt > 60) { tt -= 6; tlh = Math.round(tt * 1.12); linT = quebrar(ctx, s.titulo || '', larg, serifF); }
    desenharLinhas(ctx, linT, x, y + tt * 0.85, tlh, serifF, t.titulo, true, t.azul, tt);
    y += (linT.length - 1) * tlh + tt + 34;
    var apoio = s.apoio || s.texto;
    if (apoio) {
      var linA = quebrar(ctx, apoio, larg, function () { return f('sans', 36); });
      desenharLinhas(ctx, linA, x, y + 34, 52, function () { return f('sans', 36); }, t.corrido, false, t.azul, 36);
    }
    // número decisivo, embaixo, o maior elemento da peça
    var yb = H - 120 - baixoExtra;           // linha da fonte
    var yLinha = yb - 56;
    ctx.fillStyle = t.linha; ctx.fillRect(x, yLinha, larg, 2);
    var yNum = yLinha - (s.antes ? 104 : 56);
    var nt = 190; ctx.font = f('serifI', nt);
    while (ctx.measureText(s.numero || '').width > larg && nt > 90) { nt -= 6; ctx.font = f('serifI', nt); }
    if (String(s.numero || '').trim()) { ctx.fillStyle = t.num; ctx.fillText(s.numero, x - 4, yNum); }
    else { // sem número: aviso visível no desenho (a revisão não deixa publicar assim)
      ctx.save(); ctx.strokeStyle = t.cinza; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.strokeRect(x, yNum - 150, Math.min(larg, 560), 170);
      ctx.font = f('sansB', 34); ctx.fillStyle = t.cinza; ctx.fillText('Escreva o número', x + 32, yNum - 52); ctx.restore();
    }
    if (s.numeroRotulo) { ctx.font = f('sansB', 30); ctx.fillStyle = t.cinza; ctx.fillText(s.numeroRotulo, x, yNum - nt * 0.78 - 20); }
    if (s.antes) { ctx.font = f('sans', 30); ctx.fillStyle = t.cinza; ctx.fillText(s.antes, x, yNum + 66); }
    ctx.font = f('sans', 24); ctx.fillStyle = t.cinza; ctx.fillText(s.fonte || '', x, yb);
    ctx.textAlign = 'right'; ctx.font = f('sansB', 24); ctx.fillStyle = t.titulo; ctx.fillText(String(cfg.empresa || ''), W - 84, yb); ctx.textAlign = 'left';
  }
  function desenhar(canvas, post, i) {
    var ctx = canvas.getContext('2d');
    var s = post.slides[i], total = post.tipo === 'C' ? 1 : post.slides.length;
    var h = altura(post);
    if (canvas.height !== h) canvas.height = h;
    return Promise.all([imagem(post.cfg.foto), imagem(s.imagem)]).then(function (r) {
      H = canvas.height;
      var story = H === 1920; cimaExtra = story ? 260 : 0; baixoExtra = story ? 310 : 0;
      ctx.clearRect(0, 0, W, H);
      var lay = layout(post, i);
      if (lay === 'foto') slideImagem(ctx, s, post.cfg, i + 1, total, r[0], r[1]);
      else if (lay === 'caixa') slideCaixa(ctx, s, post.cfg, i + 1, total, r[1]);
      else if (lay === 'resultado') slideResultado(ctx, s, post.cfg, r[0], r[1]);
      else if (PAGINAS[lay]) PAGINAS[lay](ctx, s, post.cfg, { n: i + 1, total: total, foto: r[0], img: r[1], W: W, H: H, cima: cimaExtra, baixo: baixoExtra });
      else slideTexto(ctx, s, post.cfg, i + 1, total, r[0]);
    });
  }

  var PAGINAS = {}; // desenhos de página extras (paginas.js)
  function registrar(nome, fn) { PAGINAS[nome] = fn; }
  window.MesaSlides = { registrar: registrar, PAGINAS: PAGINAS, kit: { quebrar: quebrar, desenharLinhas: desenharLinhas, cobrir: cobrir, fotoCirculo: fotoCirculo, f: f, COR: COR, imagem: imagem }, layout: layout, W: W, H: H, altura: altura, quebrar: quebrar, fonte: f, carregarFontes: carregarFontes, desenhar: desenhar, MAX_SLIDES: MAX_SLIDES, LIMITE_LEGENDA: LIMITE_LEGENDA };
})();
