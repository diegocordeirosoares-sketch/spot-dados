/* Editor de carrossel e post do gerencial (Fase 1).
   Desenha cada slide num canvas 1080x1350 e exporta em JPEG.
   Tipos: A (foto do Diego no topo + texto), B (imagem com texto + texto), C (post único com imagem). */
(function () {
  'use strict';
  var W = 1080, H = 1350;
  var COR = {
    escuro: '#121212', claro: '#F3F3F1',
    tituloE: '#F7F7F5', tituloC: '#111111',
    corridoE: '#C9C9C6', corridoC: '#333331',
    cinzaE: '#8E8E8E', cinzaC: '#6B6B6B',
    linhaE: '#3C3C3C', linhaC: '#C4C4C0',
    azulE: '#4F86C6', azulC: '#173F67'
  };
  var F = {
    serif: "300 {s}px 'Plex Serif'", serifI: "italic 300 {s}px 'Plex Serif'",
    sans: "400 {s}px 'Plex Sans'", sansL: "300 {s}px 'Plex Sans'", sansB: "600 {s}px 'Plex Sans'",
    mono: "500 {s}px 'Plex Mono'", monoB: "600 {s}px 'Plex Mono'"
  };
  function f(k, s) { return F[k].replace('{s}', s); }
  var MAX_SLIDES = 10, LIMITE_LEGENDA = 2200;

  /* ---------- fontes e imagens ---------- */
  var fontes = [
    ['Plex Serif', 'fontes/ibm-plex-serif-latin-300-normal.woff2', { weight: '300' }],
    ['Plex Serif', 'fontes/ibm-plex-serif-latin-300-italic.woff2', { weight: '300', style: 'italic' }],
    ['Plex Sans', 'fontes/ibm-plex-sans-latin-300-normal.woff2', { weight: '300' }],
    ['Plex Sans', 'fontes/ibm-plex-sans-latin-400-normal.woff2', { weight: '400' }],
    ['Plex Sans', 'fontes/ibm-plex-sans-latin-600-normal.woff2', { weight: '600' }],
    ['Plex Mono', 'fontes/ibm-plex-mono-latin-500-normal.woff2', { weight: '500' }],
    ['Plex Mono', 'fontes/ibm-plex-mono-latin-600-normal.woff2', { weight: '600' }]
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
  // *trecho* vira itálico. Devolve lista de palavras {t, it}.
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
  function cobrir(ctx, im, x, y, w, h, foco) {
    var s = Math.max(w / im.width, h / im.height);
    var iw = im.width * s, ih = im.height * s;
    var fy = foco == null ? 0.5 : foco;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) * fy, iw, ih);
    ctx.restore();
  }
  function tema(escuro) {
    return escuro ? { fundo: COR.escuro, titulo: COR.tituloE, corrido: COR.corridoE, cinza: COR.cinzaE, linha: COR.linhaE, azul: COR.azulE }
                  : { fundo: COR.claro, titulo: COR.tituloC, corrido: COR.corridoC, cinza: COR.cinzaC, linha: COR.linhaC, azul: COR.azulC };
  }
  function faixaTopo(ctx, t, serie, n, total) {
    ctx.font = f('mono', 22); ctx.fillStyle = t.cinza; ctx.textBaseline = 'alphabetic';
    espacado(ctx, String(serie || 'MESA DE CÂMBIO').toUpperCase(), 84, 80, 2);
    if (total > 1) { ctx.textAlign = 'right'; ctx.fillText(n + '/' + total, W - 84, 80); ctx.textAlign = 'left'; }
    ctx.fillStyle = t.linha; ctx.fillRect(84, 104, W - 168, 1);
  }
  // régua de progresso no pé: marcas por slide e o trecho atual em azul
  function reguaProgresso(ctx, t, n, total, yy) {
    if (total < 2) return;
    var y = yy || H - 92, x0 = 84, x1 = W - 84, seg = (x1 - x0) / total;
    ctx.fillStyle = t.linha; ctx.fillRect(x0, y, x1 - x0, 2);
    for (var i = 0; i <= total; i++) ctx.fillRect(Math.round(x0 + i * seg) - 1, y - 9, 2, 20);
    ctx.fillStyle = t.azul; ctx.fillRect(Math.round(x0 + (n - 1) * seg), y - 1, Math.round(seg), 4);
  }
  function assinaturaCabecalho(ctx, t, foto, x, y, nome, arroba) {
    var d = 96;
    fotoCirculo(ctx, foto, x + d / 2, y + d / 2, d);
    ctx.fillStyle = t.azul; ctx.fillRect(x + d / 2 - 22, y + d + 14, 44, 4);
    ctx.font = f('sansB', 32); ctx.fillStyle = t.titulo; ctx.textBaseline = 'alphabetic';
    var nx = x + d + 26, base = y + 44;
    ctx.fillText(nome, nx, base);
    var nw = ctx.measureText(nome).width;
    ctx.fillStyle = t.azul; ctx.beginPath(); ctx.arc(nx + nw + 10, base - 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = f('mono', 22); ctx.fillStyle = t.cinza; ctx.fillText(arroba, nx, base + 38);
    return d + 18;
  }

  // Slide de texto (tipo A e miolo do B)
  function slideTexto(ctx, s, cfg, n, total, foto) {
    var escuro = fundoEscuro(cfg, n, total);
    var t = tema(escuro);
    ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, W, H);
    faixaTopo(ctx, t, cfg.serie, n, total);
    var x = 84, larg = W - 168;
    var capa = n === 1;
    var tt = capa ? 76 : 66, tlh = Math.round(tt * 1.17);
    var serifF = function (it) { return f(it ? 'serifI' : 'serif', tt); };
    var linT = quebrar(ctx, s.titulo, larg, serifF);
    var bt = 36, blh = Math.round(bt * 1.45);
    var paras = String(s.texto || '').split(/\n\s*\n/).filter(function (p) { return p.trim(); });
    var linP = paras.map(function (p) { return quebrar(ctx, p.replace(/\n/g, ' '), larg, function () { return f('sans', bt); }); });
    var temCab = cfg.cabecalho !== false;
    var hCab = temCab ? 96 + 18 + 56 : 0;
    var hT = linT.length ? (linT.length - 1) * tlh + tt : 0;
    var hP = 0; linP.forEach(function (l, i) { hP += l.length * blh + (i ? 22 : 0); });
    var hF = s.fonte ? 30 + 26 : 0;
    var gap = hP ? 40 : 0;
    var total_h = hCab + hT + gap + hP + hF;
    var topo = 150, fundo = H - 140;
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
    if (s.fonte) { ctx.font = f('sans', 21); ctx.fillStyle = t.cinza; ctx.fillText('Fonte: ' + s.fonte, x, y + 30 + 18); }
    reguaProgresso(ctx, t, n, total);
  }

  // Slide com imagem (tipo C e capa do B)
  function slideImagem(ctx, s, cfg, n, total, foto, img) {
    var t = tema(true);
    ctx.fillStyle = t.fundo; ctx.fillRect(0, 0, W, H);
    var hImg = 940;
    if (img) {
      cobrir(ctx, img, 0, 0, W, hImg, s.foco);
      var g = ctx.createLinearGradient(0, hImg - 300, 0, hImg);
      g.addColorStop(0, 'rgba(18,18,18,0)'); g.addColorStop(1, 'rgba(18,18,18,1)');
      ctx.fillStyle = g; ctx.fillRect(0, hImg - 300, W, 300);
    } else {
      ctx.fillStyle = '#1d1d1d'; ctx.fillRect(0, 0, W, hImg);
      ctx.font = f('mono', 22); ctx.fillStyle = t.cinza; ctx.textAlign = 'center';
      ctx.fillText('ESCOLHA UMA FOTO', W / 2, hImg / 2); ctx.textAlign = 'left';
    }
    if (total > 1) {
      ctx.font = f('mono', 22); ctx.fillStyle = 'rgba(247,247,245,.85)'; ctx.textAlign = 'right';
      ctx.fillText(n + '/' + total, W - 84, 80); ctx.textAlign = 'left';
    }
    if (s.credito) {
      ctx.save(); ctx.font = f('sans', 19); ctx.fillStyle = 'rgba(247,247,245,.7)';
      ctx.translate(W - 40, hImg - 330); ctx.rotate(-Math.PI / 2); ctx.fillText(s.credito, 0, 0); ctx.restore();
    }
    var x = 84, larg = W - 168;
    var tt = 74, tlh = Math.round(tt * 1.12);
    var serifF = function (it) { return f(it ? 'serifI' : 'serif', tt); };
    var linT = quebrar(ctx, s.titulo, larg, serifF);
    var hT = (linT.length - 1) * tlh + tt;
    // o título sobe sobre a foto conforme o número de linhas, terminando acima dos rótulos
    var yBase = total > 1 ? 1050 : 1080;
    var y0 = yBase - hT;
    desenharLinhas(ctx, linT, x, y0 + tt * 0.8, tlh, serifF, t.titulo, true, t.azul, tt);
    if (s.rotulos) {
      ctx.font = f('mono', 22); ctx.fillStyle = t.cinza;
      espacado(ctx, String(s.rotulos).toUpperCase(), x, yBase + 56, 2.5);
    }
    // assinatura
    var yb = total > 1 ? H - 128 : H - 96;
    ctx.font = f('sansB', 30); ctx.fillStyle = t.titulo;
    ctx.fillText(cfg.nome, x, yb);
    var nw = ctx.measureText(cfg.nome).width;
    ctx.fillStyle = t.azul; ctx.beginPath(); ctx.arc(x + nw + 10, yb - 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x, yb + 20, 36, 4);
    ctx.font = f('mono', 22); ctx.fillStyle = t.cinza;
    espacado(ctx, String(cfg.empresa || '').toUpperCase(), W - 84, yb, 2.5, 'dir');
    if (total > 1) reguaProgresso(ctx, t, n, total, H - 56);
  }

  function fundoEscuro(cfg, n, total) {
    if (cfg.fundo === 'escuro') return true;
    if (cfg.fundo === 'claro') return false;
    return n === 1 || n === total; // "mesa": capa e fechamento escuros
  }

  function desenhar(canvas, post, i) {
    var ctx = canvas.getContext('2d');
    var s = post.slides[i], total = post.tipo === 'C' ? 1 : post.slides.length;
    return Promise.all([imagem(post.cfg.foto), imagem(s.imagem)]).then(function (r) {
      ctx.clearRect(0, 0, W, H);
      var comImagem = post.tipo === 'C' || (post.tipo === 'B' && i === 0);
      if (comImagem) slideImagem(ctx, s, post.cfg, i + 1, total, r[0], r[1]);
      else slideTexto(ctx, s, post.cfg, i + 1, total, r[0]);
    });
  }

  window.MesaSlides = { W: W, H: H, carregarFontes: carregarFontes, desenhar: desenhar, MAX_SLIDES: MAX_SLIDES, LIMITE_LEGENDA: LIMITE_LEGENDA };
})();
