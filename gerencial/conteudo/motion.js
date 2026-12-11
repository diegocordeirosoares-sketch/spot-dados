/* Motion pela fala (11/12): desenha num canvas 1080 x 1920 o vídeo e os elementos que acompanham cada frase.
   O mesmo código serve para a prévia no gerencial e para o vídeo final (renderizado quadro a quadro no GitHub),
   então o que o Diego vê é o que sai. Ideias adaptadas de AIEV (MIT: faixa de cima com a ideia principal,
   legenda com a palavra da vez, zoom no rosto) e da referência de Reel com cartões e texto digitando.
   Plano: { fala: [{ inicio, fim, texto, palavras?: [{ t, i, f }], motion: { tipo, ... } }], legenda: true|false } */
(function () {
  'use strict';
  var W = 1080, H = 1920;
  var NAV = '#0B1320', ACO = '#1F3A5F', APOIO = '#385C85', DEST = '#FFB703', PAPEL = '#F7F5F2';
  var TIPOS = [
    ['nada', 'Só o vídeo'], ['digitando', 'Frase digitando'], ['cartoes', 'Cartões'], ['numero', 'Número grande'],
    ['grafico', 'Gráfico'], ['comparar', 'Antes e depois'], ['zoom', 'Zoom no rosto'], ['fonte', 'Fonte na tela']
  ];
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function suave(x) { x = lim(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function quebrar(ctx, t, larg) {
    var p = String(t || '').split(/\s+/), l = [], at = '';
    p.forEach(function (w) { var x = at ? at + ' ' + w : w; if (ctx.measureText(x).width > larg && at) { l.push(at); at = w; } else at = x; });
    if (at) l.push(at); return l;
  }
  function fraseEm(plano, t) { return (plano.fala || []).filter(function (f) { return t >= f.inicio && t < f.fim; })[0] || null; }

  /* ---------- vídeo de fundo, com zoom quando a frase pede ---------- */
  function fundo(ctx, video, plano, t) {
    ctx.fillStyle = NAV; ctx.fillRect(0, 0, W, H);
    var f = fraseEm(plano, t), z = 1;
    (plano.fala || []).forEach(function (x) {
      if (!x.motion || x.motion.tipo !== 'zoom') return;
      var ent = suave((t - x.inicio) / 0.45), sai = 1 - suave((t - x.fim + 0.3) / 0.3);
      if (t >= x.inicio && t < x.fim + 0.3) z = Math.max(z, 1 + 0.16 * Math.min(ent, sai));
    });
    var cima = temTopo(f) ? 0.36 : 0; // com elemento em cima, o vídeo desce e o topo fica para a informação
    if (!video || !(video.videoWidth || video.width)) return;
    var iw = video.videoWidth || video.width, ih = video.videoHeight || video.height;
    var y0 = Math.round(H * cima), h = H - y0, k = Math.max(W / iw, h / ih) * z, dw = iw * k, dh = ih * k;
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, h); ctx.clip();
    ctx.drawImage(video, (W - dw) / 2, y0 + (h - dh) * (cima ? 0.12 : 0.38), dw, dh); ctx.restore(); // com informação em cima, mostra a parte de cima da cena (rostos)
    if (cima) { var g = ctx.createLinearGradient(0, y0, 0, y0 + 260); g.addColorStop(0, NAV); g.addColorStop(1, 'rgba(11,19,32,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, 260); }
  }
  function temTopo(f) { return !!(f && f.motion && ['cartoes', 'numero', 'grafico', 'comparar', 'digitando'].indexOf(f.motion.tipo) >= 0); }

  /* ---------- elementos ---------- */
  var DESENHO = {
    digitando: function (ctx, m, p, f) { // texto aparecendo letra a letra; a palavra-chave entra num bloco amarelo
      var txt = m.texto || f.texto, chave = m.destaque || '';
      var antes = chave && txt.indexOf(chave) >= 0 ? txt.slice(0, txt.indexOf(chave)).trim() : txt;
      var total = antes.length + chave.length, n = Math.floor(lim(p / 0.55, 0, 1) * total);
      ctx.font = '500 64px Inter'; var l = quebrar(ctx, antes.slice(0, n), W - 220), y = 300;
      ctx.fillStyle = '#E6EAF0'; l.forEach(function (s, i) { ctx.fillText(s, 110, y + i * 82); });
      var yb = y + l.length * 82 + 40, cursorX = 110 + (l.length ? ctx.measureText(l[l.length - 1]).width + 14 : 0), cursorY = y + (l.length - 1) * 82 - 52;
      if (chave && n > antes.length) {
        var parte = chave.slice(0, n - antes.length);
        ctx.font = '600 118px Inter'; var w = ctx.measureText(parte).width;
        ctx.fillStyle = DEST; rr(ctx, 96, yb - 104, w + 52, 148, 22); ctx.fill();
        ctx.fillStyle = NAV; ctx.fillText(parte, 122, yb + 8);
        cursorX = 96 + w + 70; cursorY = yb - 96;
        ctx.fillStyle = '#fff'; if (Math.floor(p * 6) % 2 === 0 || p < 0.6) ctx.fillRect(cursorX, cursorY, 30, 128);
      } else { ctx.fillStyle = '#fff'; if (Math.floor(p * 6) % 2 === 0 || p < 0.55) ctx.fillRect(cursorX, Math.max(cursorY, 248), 22, 64); }
    },
    cartoes: function (ctx, m, p) { // cartões entram um por vez, de cima para baixo
      var it = m.itens || [], n = it.length || 1;
      it.forEach(function (c, i) {
        var a = suave((p - i * (0.5 / n)) / 0.18); if (a <= 0) return;
        var y = 150 + i * 168 + (1 - a) * 40;
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(31,58,95,.88)'; rr(ctx, 110, y, 860, 140, 26); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = APOIO; rr(ctx, 140, y + 28, 84, 84, 18); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '600 44px Inter'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), 182, y + 86); ctx.textAlign = 'left';
        ctx.font = '500 30px Inter'; ctx.fillStyle = '#AFC0D3'; ctx.fillText(c[0] || '', 256, y + 58);
        ctx.font = '600 50px Inter'; ctx.fillStyle = '#fff'; ctx.fillText(c[1] || '', 256, y + 114);
        ctx.globalAlpha = 1;
      });
    },
    numero: function (ctx, m, p) { // número que conta até o valor, com rótulo e fonte
      var a = suave(p / 0.2), alvo = String(m.numero || ''), mm = alvo.match(/-?[\d.]+(,\d+)?/);
      var txt = alvo;
      if (mm) { var v = parseFloat(mm[0].replace(/\./g, '').replace(',', '.')), casas = (mm[1] || '').length ? mm[1].length - 1 : 0, at = v * suave(p / 0.45);
        txt = alvo.replace(mm[0], at.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })); }
      ctx.globalAlpha = a;
      ctx.font = '500 34px Inter'; ctx.fillStyle = '#AFC0D3'; ctx.fillText(m.rotulo || '', 110, 250);
      ctx.font = '400 210px "Source Serif"'; ctx.fillStyle = '#fff';
      var s = 210; while (ctx.measureText(txt).width > W - 220 && s > 100) { s -= 10; ctx.font = '400 ' + s + 'px "Source Serif"'; }
      ctx.fillText(txt, 100, 250 + s * 0.92);
      ctx.fillStyle = DEST; ctx.fillRect(110, 250 + s * 0.92 + 40, 120 * suave((p - 0.35) / 0.2), 4);
      if (m.fonte) { ctx.font = '500 28px Inter'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(m.fonte, 110, 250 + s * 0.92 + 100); }
      ctx.globalAlpha = 1;
    },
    grafico: function (ctx, m, p) { // linha que se desenha, último ponto em destaque
      var pts = (m.pontos || []).map(Number).filter(function (x) { return !isNaN(x); }); if (pts.length < 2) return;
      var x0 = 120, x1 = 960, y0 = 180, y1 = 560, mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts), d = (mx - mn) || 1;
      var X = function (i) { return x0 + (x1 - x0) * i / (pts.length - 1); }, Y = function (v) { return y1 - (y1 - y0) * (v - mn) / d; };
      ctx.font = '500 32px Inter'; ctx.fillStyle = '#AFC0D3'; ctx.fillText(m.rotulo || '', x0, 140);
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; [0, 0.5, 1].forEach(function (k) { var y = y0 + (y1 - y0) * k; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); });
      var ate = lim(p / 0.6, 0, 1) * (pts.length - 1);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath();
      for (var i = 0; i <= Math.floor(ate); i++) { if (i === 0) ctx.moveTo(X(0), Y(pts[0])); else ctx.lineTo(X(i), Y(pts[i])); }
      var fr = ate - Math.floor(ate), j = Math.floor(ate);
      if (j < pts.length - 1) ctx.lineTo(X(j) + (X(j + 1) - X(j)) * fr, Y(pts[j]) + (Y(pts[j + 1]) - Y(pts[j])) * fr);
      ctx.stroke();
      if (ate >= pts.length - 1) {
        var lx = X(pts.length - 1), ly = Y(pts[pts.length - 1]);
        ctx.fillStyle = DEST; ctx.beginPath(); ctx.arc(lx, ly, 14, 0, 7); ctx.fill();
        if (m.ultimo) { ctx.font = '600 46px Inter'; var w = ctx.measureText(m.ultimo).width; ctx.fillStyle = DEST; rr(ctx, lx - w - 60, ly - 100, w + 40, 66, 14); ctx.fill(); ctx.fillStyle = NAV; ctx.fillText(m.ultimo, lx - w - 40, ly - 52); }
      }
      if (m.fonte) { ctx.font = '500 26px Inter'; ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fillText(m.fonte, x0, y1 + 56); }
    },
    comparar: function (ctx, m, p) { // dois blocos: antes e depois, o segundo entra depois
      [[m.antesRotulo || 'Antes', m.antes || '', 0], [m.depoisRotulo || 'Agora', m.depois || '', 1]].forEach(function (b) {
        var a = suave((p - b[2] * 0.25) / 0.2); if (a <= 0) return;
        var x = 110 + b[2] * 440; ctx.globalAlpha = a;
        ctx.fillStyle = b[2] ? 'rgba(255,183,3,.14)' : 'rgba(31,58,95,.85)'; rr(ctx, x, 170, 420, 380, 26); ctx.fill();
        ctx.strokeStyle = b[2] ? DEST : 'rgba(255,255,255,.12)'; ctx.lineWidth = b[2] ? 3 : 2; ctx.stroke();
        ctx.font = '500 32px Inter'; ctx.fillStyle = '#AFC0D3'; ctx.fillText(b[0], x + 36, 240);
        ctx.font = '400 72px "Source Serif"'; ctx.fillStyle = '#fff'; var l = quebrar(ctx, b[1], 350); l.slice(0, 3).forEach(function (s, i) { ctx.fillText(s, x + 34, 330 + i * 80); });
        ctx.globalAlpha = 1;
      });
    },
    fonte: function (ctx, m, p) { // selo pequeno embaixo, acima da legenda
      var a = suave(p / 0.15) * (1 - suave((p - 0.9) / 0.1)); if (a <= 0) return; ctx.globalAlpha = a;
      ctx.font = '500 30px Inter'; var t = m.texto || 'Fonte', w = ctx.measureText(t).width;
      ctx.fillStyle = 'rgba(11,19,32,.82)'; rr(ctx, 80, 1420, w + 60, 64, 32); ctx.fill(); ctx.fillStyle = '#E6EAF0'; ctx.fillText(t, 110, 1463);
      ctx.globalAlpha = 1;
    }
  };

  /* ---------- legenda: a frase em duas linhas, a palavra da vez destacada ---------- */
  function legenda(ctx, f, t) {
    if (!f) return;
    var pal = f.palavras && f.palavras.length ? f.palavras : distribuir(f);
    ctx.font = '600 58px Inter'; ctx.textBaseline = 'alphabetic';
    var linhas = [[]], larg = 0, max = W - 200;
    pal.forEach(function (w) { var lw = ctx.measureText(w.t + ' ').width; if (larg + lw > max && linhas[linhas.length - 1].length) { linhas.push([]); larg = 0; } linhas[linhas.length - 1].push(w); larg += lw; });
    var at = 0; linhas.forEach(function (l, i) { if (l.some(function (w) { return t >= w.i; })) at = i; });
    var mostra = linhas.slice(Math.max(0, at - 1), at + 1), y = 1600 - (mostra.length - 1) * 76;
    mostra.forEach(function (l, k) {
      var tw = l.reduce(function (s, w) { return s + ctx.measureText(w.t + ' ').width; }, 0), x = (W - tw) / 2;
      l.forEach(function (w) {
        var ww = ctx.measureText(w.t).width, agora = t >= w.i && t < w.f;
        if (agora) { ctx.fillStyle = DEST; rr(ctx, x - 12, y + k * 76 - 56, ww + 24, 74, 12); ctx.fill(); }
        ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(11,19,32,.55)'; if (!agora) ctx.strokeText(w.t, x, y + k * 76);
        ctx.fillStyle = agora ? NAV : (t >= w.i ? '#fff' : 'rgba(255,255,255,.72)'); ctx.fillText(w.t, x, y + k * 76);
        x += ctx.measureText(w.t + ' ').width;
      });
    });
  }
  function distribuir(f) { // sem tempo por palavra: divide a frase pelo tamanho de cada palavra
    var ws = String(f.texto || '').split(/\s+/).filter(Boolean), tot = ws.reduce(function (s, w) { return s + w.length + 1; }, 0) || 1, t = f.inicio, d = f.fim - f.inicio;
    return ws.map(function (w) { var dur = d * (w.length + 1) / tot, o = { t: w, i: t, f: t + dur }; t += dur; return o; });
  }

  /* ---------- quadro inteiro ---------- */
  function quadro(ctx, video, plano, t) {
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    fundo(ctx, video, plano, t);
    (plano.fala || []).forEach(function (f) {
      var m = f.motion; if (!m || !DESENHO[m.tipo]) return;
      var fim = f.fim + (m.tipo === 'cartoes' || m.tipo === 'numero' || m.tipo === 'comparar' ? 0.35 : 0);
      if (t < f.inicio || t >= fim) return;
      var p = (t - f.inicio) / Math.max(0.3, f.fim - f.inicio);
      var saida = 1 - suave((t - f.fim) / 0.35);
      ctx.save(); ctx.globalAlpha = t > f.fim ? saida : 1; DESENHO[m.tipo](ctx, m, p, f); ctx.restore();
    });
    if (plano.legenda !== false) legenda(ctx, fraseEm(plano, t), t);
    ctx.font = '500 26px Inter'; ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText('Diego Cordeiro', 70, 1850);
    var mc = 'Mesa de Câmbio'; ctx.fillText(mc, W - 70 - ctx.measureText(mc).width, 1850);
  }

  window.MesaMotion = { W: W, H: H, TIPOS: TIPOS, quadro: quadro, fraseEm: fraseEm, distribuir: distribuir };
})();
