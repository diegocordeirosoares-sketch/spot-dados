/* Motion pela fala (11/12, versão 2): desenha num canvas 1080 x 1920 o vídeo e os elementos que acompanham cada frase.
   O mesmo código serve para a prévia no gerencial e para o vídeo final (renderizado quadro a quadro no GitHub),
   então o que o Diego vê é o que sai.
   Versão 2, a pedido do Diego (motion "mais sofisticado", nível de comercial):
   - câmera contínua: o vídeo dele vira um cartão com sombra quando a informação entra, e volta para a tela cheia;
   - celular em 3D com a tela real do app $pot, luz passando no vidro e partes da tela que saem do vidro em direção à câmera
     (ideia das referências Heft Banking App e dos estudos de comercial com celular 3D e gravação real da interface);
   - gráfico com um marcador que percorre a linha, a câmera acompanha e no fim o marcador leva até a marca
     (ideia da referência Whence Analytics);
   - entradas com mola, saída com desfoque, grão de filme e vinheta leves;
   - a legenda gravada no vídeo original pode ser escondida (plano.esconder = [início, fim] em fração da altura).
   Plano: { fala: [{ inicio, fim, texto, palavras?: [{ t, i, f }], motion: { tipo, ... } }], legenda, esconder } */
(function () {
  'use strict';
  var W = 1080, H = 1920;
  var NAV = '#0B1320', DEST = '#FFB703', PAPEL = '#F7F5F2';
  var TIPOS = [
    ['nada', 'Só o vídeo'], ['celular', 'Celular com o app'], ['trajeto', 'Gráfico com trajeto até a marca'],
    ['numero', 'Número grande'], ['cartoes', 'Cartões'], ['digitando', 'Frase digitando'], ['comparar', 'Antes e depois'],
    ['grafico', 'Gráfico simples'], ['zoom', 'Zoom no rosto'], ['fonte', 'Fonte na tela'], ['marca', 'Marca no fim']
  ];
  /* letras do vídeo: t = texto, n = números e marca. O Diego escolhe no editor (plano.letra). */
  var LETRAS = {
    padrao: { nome: 'Inter e Source Serif', t: 'Inter', n: '"Source Serif"', pn: 400, map: false },
    manrope: { nome: 'Manrope', t: 'Manrope', n: 'Manrope', pn: 700, map: true },
    jakarta: { nome: 'Plus Jakarta Sans', t: '"Plus Jakarta Sans"', n: '"Plus Jakarta Sans"', pn: 700, map: true },
    sora: { nome: 'Sora', t: 'Sora', n: 'Sora', pn: 700, map: true }
  };
  var LETRA = LETRAS.padrao;
  function F(peso, px, numero) {
    if (numero) return LETRA.pn + ' ' + Math.round(px * (LETRA.map ? 0.9 : 1)) + 'px ' + LETRA.n;
    if (LETRA.map) peso = peso >= 600 ? 700 : 500;
    return peso + ' ' + px + 'px ' + LETRA.t;
  }
  var PALCO = ['celular', 'trajeto', 'numero', 'cartoes', 'digitando', 'comparar', 'grafico', 'marca'];
  var TELAS = { 'agora-dia': 'app-agora-dia.jpg', 'agora-semana': 'app-agora-semana.jpg' };

  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function suave(x) { x = lim(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function emio(x) { x = lim(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function mola(x) { x = lim(x, 0, 1); return x >= 1 ? 1 : 1 - Math.cos(x * Math.PI * 2.4) * Math.exp(-6.5 * x); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function rr(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function quebrar(ctx, t, larg) {
    var p = String(t || '').split(/\s+/), l = [], at = '';
    p.forEach(function (w) { var x = at ? at + ' ' + w : w; if (ctx.measureText(x).width > larg && at) { l.push(at); at = w; } else at = x; });
    if (at) l.push(at); return l;
  }
  function fraseEm(plano, t) { return (plano.fala || []).filter(function (f) { return t >= f.inicio && t < f.fim; })[0] || null; }
  function tela() { return document.createElement('canvas'); }
  function num(s) { var mm = String(s || '').match(/-?\d[\d.]*(,\d+)?/); if (!mm) return null; return { txt: mm[0], v: parseFloat(mm[0].replace(/\./g, '').replace(',', '.')), casas: mm[1] ? mm[1].length - 1 : 0 }; }
  function fmt(v, casas) { return v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }); }

  /* ---------- imagens (tela do app) ---------- */
  var BASE = (function () { try { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : ''; } catch (e) { return ''; } })();
  var IMG = {};
  function urlDe(n) {
    var nome = TELAS[n] || n;
    if (window.MOTION_IMAGENS && window.MOTION_IMAGENS[nome]) return window.MOTION_IMAGENS[nome];
    if (/^(data:|https?:|\/)/.test(nome)) return nome;
    return BASE + 'motion/' + nome;
  }
  function imagem(n) {
    if (!n) return null; var u = urlDe(n);
    if (!IMG[u]) { var im = new Image(); var o = { im: im, ok: false }; o.p = new Promise(function (r) { im.onload = function () { o.ok = true; r(); }; im.onerror = function () { r(); }; }); IMG[u] = o; im.src = u; }
    return IMG[u];
  }
  function pronto(plano) {
    var ps = [];
    (plano.fala || []).forEach(function (f) { var m = f.motion || {}; if (m.tipo === 'celular') ps.push(imagem(m.tela || 'agora-dia').p); if (m.tela2) ps.push(imagem(m.tela2).p); });
    return Promise.all(ps);
  }

  /* ---------- grão de filme (fixo, deslocado a cada quadro) ---------- */
  var GRAO = null;
  function grao() {
    if (GRAO) return GRAO;
    var c = tela(); c.width = c.height = 256; var g = c.getContext('2d'), d = g.createImageData(256, 256), s = 1234567;
    for (var i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; var v = s % 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); GRAO = c; return c;
  }

  /* ---------- câmera: quanto a cena está no modo "palco" (informação em cima, vídeo num cartão) ---------- */
  function janela(t, a, b, ent, sai) { if (t < a - ent || t > b + sai) return 0; return Math.min(emio((t - a + ent) / ent), 1 - emio((t - b) / sai)); }
  function noPalco(plano, t) {
    var k = 0; (plano.fala || []).forEach(function (f) {
      var m = f.motion; if (!m || PALCO.indexOf(m.tipo) < 0) return;
      k = Math.max(k, janela(t, f.inicio, f.fim, 0.5, 0.55));
    });
    return k;
  }
  function zoomEm(plano, t) {
    var z = 0; (plano.fala || []).forEach(function (f) { if (f.motion && f.motion.tipo === 'zoom') z = Math.max(z, janela(t, f.inicio, f.fim, 0.6, 0.5)); });
    return z;
  }

  /* ---------- vídeo como cartão que viaja entre tela cheia e palco ---------- */
  function cartaoVideo(plano, t) {
    var k = noPalco(plano, t), z = zoomEm(plano, t);
    var cheio = { x: 0, y: 0, w: W, h: H, r: 0 }, palco = { x: 64, y: 960, w: W - 128, h: 860, r: 46 };
    return { k: k, z: z, x: mix(cheio.x, palco.x, k), y: mix(cheio.y, palco.y, k), w: mix(cheio.w, palco.w, k), h: mix(cheio.h, palco.h, k), r: mix(cheio.r, palco.r, k) };
  }
  var BANDA = null;
  function desenharVideo(ctx, video, plano, t, c) {
    var iw = video && (video.videoWidth || video.width), ih = video && (video.videoHeight || video.height);
    ctx.save();
    if (c.k > 0.01) { ctx.shadowColor = 'rgba(0,0,0,' + (0.55 * c.k) + ')'; ctx.shadowBlur = 70 * c.k; ctx.shadowOffsetY = 30 * c.k; ctx.fillStyle = NAV; rr(ctx, c.x, c.y, c.w, c.h, c.r); ctx.fill(); ctx.shadowColor = 'transparent'; }
    rr(ctx, c.x, c.y, c.w, c.h, c.r); ctx.clip();
    if (iw) {
      var push = 1 + 0.035 * (t % 12) / 12 + 0.17 * c.z; // a câmera nunca fica parada
      var s = Math.max(c.w / iw, c.h / ih) * push, dw = iw * s, dh = ih * s;
      var fy = mix(0.42, 0.14, c.k); if (c.z) fy = mix(fy, 0.18, c.z);
      var x = c.x + (c.w - dw) / 2, y = c.y + (c.h - dh) * fy;
      ctx.drawImage(video, x, y, dw, dh);
      var esc = plano.esconder;
      if (esc && esc.length === 2) { // legenda que veio gravada no vídeo: desfoca a faixa, com bordas suaves
        var by0 = y + dh * esc[0], by1 = y + dh * esc[1], bh = Math.round(by1 - by0);
        if (bh > 4 && by1 > c.y && by0 < c.y + c.h) {
          if (!BANDA) BANDA = tela();
          BANDA.width = Math.ceil(c.w); BANDA.height = bh; var bg = BANDA.getContext('2d');
          bg.filter = 'blur(24px)'; bg.drawImage(video, x - c.x, y - by0, dw, dh); bg.filter = 'none';
          bg.fillStyle = 'rgba(11,19,32,.32)'; bg.fillRect(0, 0, BANDA.width, bh);
          var mk = bg.createLinearGradient(0, 0, 0, bh); mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(0.28, 'rgba(0,0,0,1)'); mk.addColorStop(0.72, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,0)');
          bg.globalCompositeOperation = 'destination-in'; bg.fillStyle = mk; bg.fillRect(0, 0, BANDA.width, bh); bg.globalCompositeOperation = 'source-over';
          ctx.drawImage(BANDA, c.x, by0);
        }
      }
    }
    if (c.k > 0.01) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.14 * c.k) + ')'; ctx.lineWidth = 2; rr(ctx, c.x + 1, c.y + 1, c.w - 2, c.h - 2, c.r); ctx.stroke(); }
    ctx.restore();
  }
  function palcoFundo(ctx, k, t) {
    ctx.fillStyle = NAV; ctx.fillRect(0, 0, W, H);
    if (k <= 0.01) return;
    ctx.save(); ctx.globalAlpha = k;
    var cx = W * (0.55 + 0.08 * Math.sin(t * 0.35)), g = ctx.createRadialGradient(cx, 380, 40, cx, 380, 900);
    g.addColorStop(0, 'rgba(56,92,133,.55)'); g.addColorStop(0.55, 'rgba(31,58,95,.18)'); g.addColorStop(1, 'rgba(11,19,32,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 1;
    for (var x = 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 940); ctx.stroke(); }
    ctx.restore();
  }

  /* ---------- celular em 3D ---------- */
  var CEL = { w: 420, h: 880 }, celTela = null;
  function ondeNasce(it, i) { return it[2] != null ? Number(it[2]) : ([0.24, 0.42, 0.6][i] || 0.3); }
  function corpoCelular(m, s) { // desenha o celular reto num canvas próprio; depois ele é projetado em perspectiva
    if (!celTela) { celTela = tela(); celTela.width = CEL.w; celTela.height = CEL.h; }
    var g = celTela.getContext('2d'), w = CEL.w, h = CEL.h, b = 16, tr = m.trocaEm != null ? Number(m.trocaEm) : 2.6;
    g.clearRect(0, 0, w, h);
    var corpo = g.createLinearGradient(0, 0, w, h); corpo.addColorStop(0, '#4A5363'); corpo.addColorStop(0.5, '#1A1F28'); corpo.addColorStop(1, '#3A4250');
    g.fillStyle = corpo; rr(g, 0, 0, w, h, 64); g.fill();
    g.fillStyle = '#05070A'; rr(g, 6, 6, w - 12, h - 12, 58); g.fill();
    g.save(); rr(g, b, b, w - 2 * b, h - 2 * b, 50); g.clip();
    g.fillStyle = '#0E1622'; g.fillRect(b, b, w - 2 * b, h - 2 * b);
    var a = imagem(m.tela || 'agora-dia'), a2 = m.tela2 ? imagem(m.tela2) : null, troca = a2 ? emio((s - tr) / 0.5) : 0;
    [[a, 1 - troca], [a2, troca]].forEach(function (x) {
      if (!x[0] || !x[0].ok || x[1] <= 0) return; var im = x[0].im, sw = w - 2 * b, sh = sw * im.height / im.width;
      g.globalAlpha = x[1]; g.drawImage(im, b, b, sw, Math.max(sh, h - 2 * b)); g.globalAlpha = 1;
    });
    if (a2 && s > tr - 0.35 && s < tr + 0.6) { // toque na aba
      var tp = (s - tr + 0.35) / 0.95, tx = b + (w - 2 * b) * (m.toqueX || 0.39), ty = b + (h - 2 * b) * (m.toqueY || 0.535);
      g.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - tp)) + ')'; g.beginPath(); g.arc(tx, ty, 18 + 60 * tp, 0, 7); g.fill();
    }
    (m.itens || []).forEach(function (it, i) { // onde cada cartão nasce: contorno amarelo antes de sair do vidro
      var nasce = 1.15 + i * 0.6, k = janela(s, nasce - 0.25, nasce + 0.15, 0.2, 0.35); if (k <= 0) return;
      var y = b + (h - 2 * b) * ondeNasce(it, i);
      g.strokeStyle = 'rgba(255,183,3,' + k + ')'; g.lineWidth = 4; rr(g, b + 14, y - 46, w - 2 * b - 28, 92, 16); g.stroke();
    });
    var lx = mix(-w, 2 * w, emio((s - 0.7) / 1.1)); // luz de produto passando no vidro
    var lu = g.createLinearGradient(lx - 160, 0, lx + 160, h * 0.35); lu.addColorStop(0, 'rgba(255,255,255,0)'); lu.addColorStop(0.5, 'rgba(255,255,255,.22)'); lu.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lu; g.fillRect(0, 0, w, h);
    var br = g.createLinearGradient(0, 0, w * 0.7, h * 0.5); br.addColorStop(0, 'rgba(255,255,255,.10)'); br.addColorStop(0.4, 'rgba(255,255,255,0)'); g.fillStyle = br; g.fillRect(0, 0, w, h);
    g.restore();
    g.fillStyle = '#000'; rr(g, w / 2 - 62, b + 14, 124, 36, 18); g.fill();
    return celTela;
  }
  function projetar(ctx, src, cx, cy, ang, esc) { // gira em Y com perspectiva, fatiando em colunas
    var w = src.width, h = src.height, f = 1700, cos = Math.cos(ang), sin = Math.sin(ang), passo = 3;
    function P(u) { var xl = (u - w / 2) * esc, z = xl * sin, k = f / (f + z); return { x: cx + xl * cos * k, k: k }; }
    var pts = []; for (var u = 0; u <= w; u += passo) pts.push([u, P(u)]);
    var e = P(0), d = P(w);
    ctx.save(); ctx.filter = 'blur(34px)'; ctx.fillStyle = 'rgba(0,0,0,.55)'; // sombra
    ctx.beginPath(); ctx.moveTo(e.x + 40, cy - h * esc * e.k / 2 + 60); ctx.lineTo(d.x + 40, cy - h * esc * d.k / 2 + 60); ctx.lineTo(d.x + 40, cy + h * esc * d.k / 2 + 60); ctx.lineTo(e.x + 40, cy + h * esc * e.k / 2 + 60); ctx.fill(); ctx.restore();
    var lado = sin > 0 ? e : d, dir = sin > 0 ? -1 : 1, esp = 26 * esc * Math.abs(sin); // espessura do aparelho
    ctx.fillStyle = '#272E39'; ctx.beginPath();
    ctx.moveTo(lado.x, cy - h * esc * lado.k / 2 + 30); ctx.lineTo(lado.x + dir * esp, cy - h * esc * lado.k / 2 + 36); ctx.lineTo(lado.x + dir * esp, cy + h * esc * lado.k / 2 - 36); ctx.lineTo(lado.x, cy + h * esc * lado.k / 2 - 30); ctx.fill();
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], hh = h * esc * a[1].k, dx = b[1].x - a[1].x;
      ctx.drawImage(src, a[0], 0, Math.min(passo, w - a[0]), h, a[1].x, cy - hh / 2, dx + 0.6, hh);
    }
    return function (u, v) { var p = P(u * w); return { x: p.x, y: cy + (v - 0.5) * h * esc * p.k, k: p.k }; };
  }

  /* poucos pontos: liga um ao outro com o sobe e desce de um gráfico de mercado (sempre passando pelos valores dados) */
  function oscilar(pts) {
    var amp = (Math.max.apply(null, pts) - Math.min.apply(null, pts) || Math.abs(pts[0]) * 0.02) * 0.16, sem = 0, out = [];
    pts.forEach(function (v) { sem = (sem * 31 + Math.round(v * 1000)) % 2147483647; });
    function rnd() { sem = (sem * 16807) % 2147483647; return sem / 2147483647 - 0.5; }
    var passos = Math.max(6, Math.round(40 / (pts.length - 1)));
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], ruido = 0, r = [];
      for (var k = 0; k < passos; k++) { ruido = ruido * 0.55 + rnd(); r.push(ruido); }
      for (k = 0; k < passos; k++) { var u = k / passos, ponte = r[k] - (r[passos - 1] * u); out.push(a + (b - a) * u + ponte * amp * Math.sin(Math.PI * u) * 1.4); }
    }
    out.push(pts[pts.length - 1]); return out;
  }

  /* ---------- elementos ---------- */
  var DESENHO = {
    celular: function (ctx, m, p, f, s) {
      var ent = emio(s / 1.0), giro = mix(1.25, -0.24, mola(s / 1.4)) + 0.06 * Math.sin(s * 0.6); // entra pela direita girando, como num comercial de produto
      var cy = mix(560, 470, ent) + 8 * Math.sin(s * 0.9), cx = mix(1500, 740, ent), esc = mix(0.82, 0.92, emio(s / 3));
      var onde = projetar(ctx, corpoCelular(m, s), cx, cy, giro, esc);
      (m.itens || []).forEach(function (it, i) { // cartões saindo do vidro em direção à câmera
        var nasce = 1.15 + i * 0.6; if (s < nasce) return; var k = mola((s - nasce) / 0.9);
        var o = onde(0.5, ondeNasce(it, i)), tw = 500, th = 156, tx = 70, ty = 130 + i * 196;
        var x = mix(o.x - tw * 0.3, tx, k), y = mix(o.y - th * 0.3, ty, k), sc = mix(0.6, 1, k);
        ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
        ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 50 * k; ctx.shadowOffsetY = 26 * k; ctx.shadowOffsetX = -10 * k;
        ctx.fillStyle = PAPEL; rr(ctx, 0, 0, tw, th, 26); ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.fillStyle = DEST; rr(ctx, 0, 30, 8, th - 60, 4); ctx.fill();
        ctx.fillStyle = '#5B6B80'; ctx.font = F(500, 30); ctx.fillText(it[0] || '', 40, 58);
        ctx.fillStyle = NAV; var tx2 = it[1] || '', s2 = 58; ctx.font = F(600, 58); while (ctx.measureText(tx2).width > tw - 70 && s2 > 30) { s2 -= 4; ctx.font = F(600, s2); }
        ctx.fillText(tx2, 40, 124);
        ctx.restore();
      });
    },
    trajeto: function (ctx, m, p, f, s) {
      var crus = String(Array.isArray(m.pontos) ? m.pontos.join(' ') : (m.pontos || '')).split(/[\s;]+/).filter(Boolean);
      var pts = crus.map(function (x) { return parseFloat(x.replace(',', '.')); }).filter(function (x) { return !isNaN(x); });
      if (pts.length < 2) return;
      if (pts.length < 8 && m.oscila !== false) pts = oscilar(pts);
      var dur = Math.max(1, f.fim - f.inicio), andar = Math.min(dur * 0.62, 3.2), q = emio(s / andar);
      var casasEixo = (crus[0].split(/[,.]/)[1] || '').length, x0 = 100, x1 = 900, y0 = 250, y1 = 760, mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts), d = (mx - mn) || 1;
      var X = function (i) { return x0 + (x1 - x0) * i / (pts.length - 1); }, Y = function (v) { return y1 - (y1 - y0) * (v - mn) / d; };
      var pos = q * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(pos)), fr = pos - j;
      var mxp = X(j) + (X(j + 1) - X(j)) * fr, myp = Y(pts[j]) + (Y(pts[j + 1]) - Y(pts[j])) * fr, val = pts[j] + (pts[j + 1] - pts[j]) * fr;
      var marca = m.marca !== false, sai = marca ? emio((s - andar - 0.5) / 0.9) : 0;
      var abre = emio((s - andar + 0.2) / 0.8), zoom = mix(1.25, 1, abre); // a câmera segue o marcador e abre no fim
      var camX = mix(mxp, W / 2, abre), camY = mix(myp, (y0 + y1) / 2, abre);
      ctx.save();
      ctx.translate(W / 2, 505); ctx.scale(zoom, zoom); ctx.translate(-camX, -camY);
      ctx.globalAlpha = 1 - sai * 0.8;
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2;
      [0, 0.25, 0.5, 0.75, 1].forEach(function (k) { var y = y0 + (y1 - y0) * k; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); });
      ctx.font = F(500, 24 / zoom * 1.1); ctx.fillStyle = 'rgba(175,192,211,.75)';
      [0, 0.5, 1].forEach(function (k) { var v = mx - (mx - mn) * k; ctx.fillText(fmt(v, casasEixo), x1 + 50, y0 + (y1 - y0) * k + 8); });
      function caminho() { ctx.beginPath(); ctx.moveTo(X(0), Y(pts[0])); for (var i = 1; i <= j; i++) ctx.lineTo(X(i), Y(pts[i])); ctx.lineTo(mxp, myp); }
      var area = ctx.createLinearGradient(0, y0, 0, y1); area.addColorStop(0, 'rgba(255,183,3,.28)'); area.addColorStop(1, 'rgba(255,183,3,0)');
      caminho(); ctx.lineTo(mxp, y1); ctx.lineTo(X(0), y1); ctx.closePath(); ctx.fillStyle = area; ctx.fill();
      caminho(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 / zoom * 1.2; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
      var mk = { x: W / 2 + (mxp - camX) * zoom, y: 505 + (myp - camY) * zoom }, alvo = { x: W / 2, y: 430 };
      var px = mix(mk.x, alvo.x, sai), py = mix(mk.y, alvo.y, sai) - Math.sin(sai * Math.PI) * 160, rad = mix(16, 64, sai);
      var gl = ctx.createRadialGradient(px, py, 0, px, py, 90 + rad); gl.addColorStop(0, 'rgba(255,183,3,' + (0.55 * (1 - sai * 0.6)) + ')'); gl.addColorStop(1, 'rgba(255,183,3,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, 90 + rad, 0, 7); ctx.fill();
      ctx.fillStyle = DEST; ctx.beginPath(); ctx.arc(px, py, rad, 0, 7); ctx.fill();
      var casas = m.casas != null && m.casas !== '' ? Number(m.casas) : ((crus[0].split(/[,.]/)[1] || '').length);
      var etq = (m.prefixo || '') + fmt(val, casas) + (m.sufixo || '');
      if (sai < 0.3 && s > 0.1) {
        ctx.globalAlpha = 1 - sai / 0.3; ctx.font = F(600, 50); var ew = ctx.measureText(etq).width, ex = lim(mk.x - ew / 2 - 24, 40, W - ew - 88), ey = mk.y - 116;
        ctx.fillStyle = PAPEL; rr(ctx, ex, ey, ew + 48, 74, 16); ctx.fill(); ctx.fillStyle = NAV; ctx.fillText(etq, ex + 24, ey + 54); ctx.globalAlpha = 1;
      }
      ctx.font = F(500, 34); ctx.fillStyle = 'rgba(175,192,211,' + (1 - sai) + ')'; ctx.fillText(m.rotulo || '', 110, 150);
      if (m.fonte) { ctx.font = F(500, 26); ctx.fillStyle = 'rgba(255,255,255,' + (0.6 * (1 - sai)) + ')'; ctx.fillText(m.fonte, 110, 880); }
      if (marca && sai > 0.75) { // o marcador vira a marca
        var mk2 = emio((sai - 0.75) / 0.25), sweep = emio((s - andar - 1.4) / 0.9);
        ctx.save(); ctx.globalAlpha = mk2; ctx.textAlign = 'center';
        ctx.fillStyle = NAV; ctx.font = F(600, 60); ctx.fillText('$', alvo.x, alvo.y + 22);
        ctx.fillStyle = '#fff'; ctx.font = F(400, 74, 1); ctx.fillText(m.marcaTexto || 'Mesa de Câmbio', alvo.x, alvo.y + 210);
        ctx.font = F(500, 34); ctx.fillStyle = '#AFC0D3'; var ap = m.marcaApoio || 'Diego Cordeiro'; ctx.fillText(ap, alvo.x, alvo.y + 272);
        var lw = ctx.measureText(ap).width; ctx.textAlign = 'left';
        ctx.fillStyle = DEST; ctx.fillRect(alvo.x - lw / 2, alvo.y + 300, lw * emio((sai - 0.8) / 0.2), 3);
        ctx.textAlign = 'center'; ctx.font = F(400, 74, 1); brilho(ctx, m.marcaTexto || 'Mesa de Câmbio', alvo.x, alvo.y + 210, sweep);
        ctx.restore();
      }
    },
    numero: function (ctx, m, p, f, s) { // número sobe de uma linha, conta até o valor, traço amarelo se desenha
      var alvo = String(m.numero || ''), n = num(alvo), conta = emio(s / 1.1), txt = alvo;
      if (n) txt = alvo.replace(n.txt, fmt(n.v * conta, n.casas));
      var sobe = mola(s / 0.9);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 330, W, 90); ctx.clip();
      ctx.font = F(500, 36); ctx.fillStyle = '#AFC0D3'; ctx.fillText(m.rotulo || '', 110, 400 + (1 - suave(s / 0.6)) * 80); ctx.restore();
      var sz = 170; ctx.font = F(400, 170, 1); while (ctx.measureText(alvo).width > W - 200 && sz > 100) { sz -= 10; ctx.font = F(400, sz, 1); }
      var base = 440 + sz * 0.92;
      ctx.save(); ctx.beginPath(); ctx.rect(0, base - sz * 1.05, W, sz * 1.3); ctx.clip();
      ctx.filter = 'blur(' + ((1 - lim(sobe, 0, 1)) * 10).toFixed(1) + 'px)';
      ctx.fillStyle = '#fff'; ctx.fillText(txt, 100, base + (1 - sobe) * sz * 0.9); ctx.filter = 'none'; ctx.restore();
      var tw = ctx.measureText(alvo).width;
      ctx.fillStyle = DEST; ctx.fillRect(110, base + 46, tw * emio((s - 0.8) / 0.6), 5);
      if (m.fonte) { ctx.globalAlpha = suave((s - 1.1) / 0.4); ctx.font = F(500, 30); ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fillText(m.fonte, 110, base + 112); ctx.globalAlpha = 1; }
    },
    cartoes: function (ctx, m, p, f, s) { // cartões viram de baixo para cima, um a um, com mola
      (m.itens || []).forEach(function (c, i) {
        if (s < 0.15 + i * 0.42) return; var k = mola((s - 0.15 - i * 0.42) / 0.8);
        var y = 140 + i * 186, h = 156;
        ctx.save(); ctx.translate(W / 2, y + h / 2 + (1 - k) * 90); ctx.transform(1, 0, (1 - k) * -0.18, Math.max(0.05, k), 0, 0); ctx.globalAlpha = lim(k * 1.6, 0, 1);
        ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
        ctx.fillStyle = 'rgba(31,58,95,.94)'; rr(ctx, -430, -h / 2, 860, h, 28); ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = DEST; rr(ctx, -398, -42, 84, 84, 20); ctx.fill();
        ctx.fillStyle = NAV; ctx.font = F(600, 44); ctx.textAlign = 'center'; ctx.fillText(String(i + 1), -356, 16); ctx.textAlign = 'left';
        ctx.font = F(500, 30); ctx.fillStyle = '#AFC0D3'; ctx.fillText(c[0] || '', -282, -14);
        ctx.font = F(600, 50); ctx.fillStyle = '#fff'; ctx.fillText(c[1] || '', -282, 44);
        ctx.restore();
      });
    },
    digitando: function (ctx, m, p, f, s) { // texto aparecendo num painel de vidro; a palavra-chave entra num bloco amarelo
      var txt = m.texto || f.texto, chave = m.destaque || '';
      var antes = chave && txt.indexOf(chave) >= 0 ? txt.slice(0, txt.indexOf(chave)).trim() : txt;
      var total = antes.length + chave.length, dur = Math.max(1, f.fim - f.inicio), n = Math.floor(lim(s / (dur * 0.55), 0, 1) * total);
      var pa = mola(s / 0.7);
      ctx.save(); ctx.globalAlpha = lim(pa, 0, 1); ctx.translate(0, (1 - pa) * 60);
      ctx.fillStyle = 'rgba(255,255,255,.06)'; rr(ctx, 70, 170, W - 140, 690, 36); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = F(500, 68); var l = quebrar(ctx, antes.slice(0, n), W - 260), y = 340;
      ctx.fillStyle = '#E6EAF0'; l.forEach(function (x, i) { ctx.fillText(x, 120, y + i * 86); });
      var yb = y + l.length * 86 + 74, cx = 120 + (l.length ? ctx.measureText(l[l.length - 1]).width + 14 : 0), cyy = y + (l.length - 1) * 86 - 56;
      if (chave && n > antes.length) {
        var parte = chave.slice(0, n - antes.length);
        ctx.font = F(600, 112); var w = ctx.measureText(parte).width;
        ctx.fillStyle = DEST; rr(ctx, 102, yb - 104, w + 52, 148, 22); ctx.fill();
        ctx.fillStyle = NAV; ctx.fillText(parte, 128, yb + 10); cx = 102 + w + 70; cyy = yb - 96;
        ctx.fillStyle = '#fff'; if (Math.floor(s * 3) % 2 === 0) ctx.fillRect(cx, cyy, 22, 132);
      } else { ctx.fillStyle = '#fff'; if (Math.floor(s * 3) % 2 === 0 || n < total) ctx.fillRect(cx, Math.max(cyy, 280), 18, 70); }
      ctx.restore();
    },
    comparar: function (ctx, m, p, f, s) {
      [[m.antesRotulo || 'Antes', m.antes || '', 0], [m.depoisRotulo || 'Agora', m.depois || '', 1]].forEach(function (b) {
        if (s < 0.1 + b[2] * 0.55) return; var k = mola((s - 0.1 - b[2] * 0.55) / 0.8);
        var x = 80 + b[2] * 470; ctx.save(); ctx.globalAlpha = lim(k * 1.5, 0, 1); ctx.translate(x + 225, 470); ctx.scale(mix(0.85, 1, k), mix(0.85, 1, k)); ctx.translate(-225, -330 + (1 - k) * 60);
        ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
        ctx.fillStyle = b[2] ? PAPEL : 'rgba(31,58,95,.94)'; rr(ctx, 0, 0, 450, 640, 32); ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.font = F(500, 32); ctx.fillStyle = b[2] ? '#5B6B80' : '#AFC0D3'; ctx.fillText(b[0], 40, 76);
        ctx.font = F(400, 72, 1); ctx.fillStyle = b[2] ? NAV : '#fff'; quebrar(ctx, b[1], 370).slice(0, 5).forEach(function (l, i) { ctx.fillText(l, 38, 190 + i * 84); });
        if (b[2]) { ctx.fillStyle = DEST; ctx.fillRect(40, 590, 120 * emio((s - 1) / 0.5), 5); }
        ctx.restore();
      });
    },
    grafico: function (ctx, m, p, f, s) { var mm = {}; for (var k in m) mm[k] = m[k]; mm.marca = false; DESENHO.trajeto(ctx, mm, p, f, s); },
    marca: function (ctx, m, p, f, s) {
      var k = mola(s / 1), sweep = emio((s - 0.6) / 1);
      ctx.save(); ctx.globalAlpha = lim(k, 0, 1); ctx.textAlign = 'center';
      ctx.fillStyle = DEST; ctx.beginPath(); ctx.arc(W / 2, 430, Math.max(1, 64 * k), 0, 7); ctx.fill();
      ctx.fillStyle = NAV; ctx.font = F(600, 60); ctx.fillText('$', W / 2, 452);
      ctx.fillStyle = '#fff'; ctx.font = F(400, 74, 1); ctx.fillText(m.texto || 'Mesa de Câmbio', W / 2, 640);
      ctx.font = F(500, 34); ctx.fillStyle = '#AFC0D3'; ctx.fillText(m.apoio || 'Diego Cordeiro', W / 2, 702);
      ctx.font = F(400, 74, 1); brilho(ctx, m.texto || 'Mesa de Câmbio', W / 2, 640, sweep); ctx.restore();
    },
    fonte: function (ctx, m, p, f, s, cv) { // selo pequeno logo acima da legenda
      var dur = Math.max(1, f.fim - f.inicio), a = suave(s / 0.3) * (1 - suave((s - dur + 0.3) / 0.3)); if (a <= 0) return; ctx.globalAlpha = a;
      ctx.font = F(500, 30); var t = m.texto || 'Fonte', w = ctx.measureText(t).width, y = cv ? cv.legendaY - 200 : 1300;
      ctx.fillStyle = 'rgba(11,19,32,.82)'; rr(ctx, 80, y, w + 60, 64, 32); ctx.fill(); ctx.fillStyle = '#E6EAF0'; ctx.fillText(t, 110, y + 43);
      ctx.globalAlpha = 1;
    }
  };

  /* ---------- legenda: a frase em até duas linhas, a palavra da vez num bloco amarelo que pula ---------- */
  function legenda(ctx, f, t, yBase) {
    if (!f) return;
    var pal = f.palavras && f.palavras.length ? f.palavras : distribuir(f);
    ctx.font = F(600, 52); ctx.textBaseline = 'alphabetic';
    var linhas = [[]], larg = 0, max = W - 200;
    pal.forEach(function (w) { var lw = ctx.measureText(w.t + ' ').width; if (larg + lw > max && linhas[linhas.length - 1].length) { linhas.push([]); larg = 0; } linhas[linhas.length - 1].push(w); larg += lw; });
    var at = 0; linhas.forEach(function (l, i) { if (l.some(function (w) { return t >= w.i; })) at = i; });
    var mostra = linhas.slice(Math.max(0, at - 1), at + 1), y = yBase - (mostra.length - 1) * 68;
    mostra.forEach(function (l, k) {
      var tw = l.reduce(function (s, w) { return s + ctx.measureText(w.t + ' ').width; }, 0), x = (W - tw) / 2;
      l.forEach(function (w) {
        var ww = ctx.measureText(w.t).width, agora = t >= w.i && t < w.f, yy = y + k * 68;
        if (agora) {
          var sc = mix(0.82, 1, mola((t - w.i) / 0.25));
          ctx.save(); ctx.translate(x + ww / 2, yy - 20); ctx.scale(sc, sc); ctx.fillStyle = DEST; rr(ctx, -ww / 2 - 12, -34, ww + 24, 68, 12); ctx.fill(); ctx.restore();
        }
        ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(11,19,32,.6)'; if (!agora) ctx.strokeText(w.t, x, yy);
        ctx.fillStyle = agora ? NAV : (t >= w.i ? '#fff' : 'rgba(255,255,255,.7)'); ctx.fillText(w.t, x, yy);
        x += ctx.measureText(w.t + ' ').width;
      });
    });
  }
  function distribuir(f) { // sem tempo por palavra: divide a frase pelo tamanho de cada palavra
    var ws = String(f.texto || '').split(/\s+/).filter(Boolean), tot = ws.reduce(function (s, w) { return s + w.length + 1; }, 0) || 1, t = f.inicio, d = f.fim - f.inicio;
    return ws.map(function (w) { var dur = d * (w.length + 1) / tot, o = { t: w, i: t, f: t + dur }; t += dur; return o; });
  }

  /* ---------- quadro inteiro ---------- */
  function brilho(ctx, txt, x, y, k) { // luz passando só nas letras
    var w = ctx.measureText(txt).width, x0 = ctx.textAlign === 'center' ? x - w / 2 : x, sx = mix(x0 - 200, x0 + w + 200, k);
    var g = ctx.createLinearGradient(sx - 140, 0, sx + 140, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,236,190,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.fillStyle = g; ctx.fillText(txt, x, y); ctx.restore();
  }
  function quadro(ctx, video, plano, t) {
    LETRA = LETRAS[plano.letra] || LETRAS.manrope; // Manrope é a padrão (escolha do Diego, 11/12)
    ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.globalAlpha = 1; ctx.filter = 'none';
    var cv = cartaoVideo(plano, t);
    cv.legendaY = mix(plano.esconder ? 1470 : 1600, cv.y + cv.h - 90, cv.k);
    palcoFundo(ctx, cv.k, t);
    var atras = [], frente = [];
    (plano.fala || []).forEach(function (f) {
      var m = f.motion; if (!m || !DESENHO[m.tipo]) return;
      var resta = m.tipo === 'fonte' ? 0 : (m.tipo === 'trajeto' || m.tipo === 'marca' ? 0.6 : 0.45);
      if (t < f.inicio || t >= f.fim + resta) return;
      (m.tipo === 'celular' || m.tipo === 'fonte' ? frente : atras).push(f);
    });
    function cena(f) {
      var m = f.motion, s = t - f.inicio, p = s / Math.max(0.3, f.fim - f.inicio), sai = t > f.fim ? emio((t - f.fim) / 0.45) : 0;
      ctx.save();
      if (sai > 0) { ctx.globalAlpha = 1 - sai; ctx.filter = 'blur(' + (sai * 14).toFixed(1) + 'px)'; ctx.translate(W / 2, 470); ctx.scale(1 + 0.06 * sai, 1 + 0.06 * sai); ctx.translate(-W / 2, -470 - 50 * sai); }
      var e = (Number(m.escala) || 100) / 100, dy = Number(m.y) || 0; // tamanho e altura que o Diego ajusta em cada frase
      if (m.tipo !== 'fonte' && (e !== 1 || dy)) { ctx.translate(W / 2, 480 + dy); ctx.scale(e, e); ctx.translate(-W / 2, -480); }
      DESENHO[m.tipo](ctx, m, p, f, s, cv); ctx.restore();
    }
    atras.forEach(cena);
    desenharVideo(ctx, video, plano, t, cv);
    frente.forEach(cena); // o celular passa na frente do cartão do vídeo
    if (plano.legenda !== false) legenda(ctx, fraseEm(plano, t), t, cv.legendaY);
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.28)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    var n = Math.floor(t * 30), ox = (n * 97) % 256, oy = (n * 57) % 256;
    ctx.save(); ctx.globalAlpha = 0.05; ctx.globalCompositeOperation = 'overlay'; ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(grao(), 'repeat'); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
    ctx.font = F(500, 26); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText('Diego Cordeiro', 70, 1880);
    var mc = 'Mesa de Câmbio'; ctx.fillText(mc, W - 70 - ctx.measureText(mc).width, 1880);
    ctx.restore();
  }

  window.MesaMotion = { W: W, H: H, TIPOS: TIPOS, TELAS: TELAS, LETRAS: LETRAS, PALCO: PALCO, quadro: quadro, fraseEm: fraseEm, distribuir: distribuir, pronto: pronto };
})();
