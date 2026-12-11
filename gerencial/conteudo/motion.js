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
  var NAV = '#0B1320', ACO = '#1F3A5F', DEST = '#FFB703', PAPEL = '#F7F5F2';
  var TIPOS = [
    ['nada', 'Só o vídeo'], ['celular', 'Celular com o app'], ['trajeto', 'Gráfico com trajeto até a marca'],
    ['numero', 'Número grande'], ['cartoes', 'Cartões'], ['digitando', 'Frase digitando'], ['comparar', 'Antes e depois'],
    ['grafico', 'Gráfico simples'], ['zoom', 'Zoom no rosto'], ['apoio', 'Sua gravação por cima'], ['fonte', 'Fonte na tela'], ['marca', 'Marca no fim']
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
  /* estilos do vídeo (11/12, pedido do Diego: escolher o estilo; referências do GPT e skills de motion iart-ai e Charlie Hills, MIT) */
  var ESTILOS = {
    comercial: { nome: 'Comercial de app', desc: 'Celular 3D, cartão com sombra e luz de produto em fundo grafite. Calmo e preciso.', forma: 'card', fundo: 'grafite', legenda: 'karaoke', mola: 0.35 },
    cortes: { nome: 'Cortes rápidos', desc: 'Cortes secos com zoom, suas gravações entrando por cima da fala e legenda curta, como anúncio.', forma: 'cheio', fundo: 'navy', legenda: 'curta', mola: 0.15, cortes: true },
    boomerang: { nome: 'Boomerang', desc: 'Suas gravações vão e voltam no ritmo da fala, com cortes com zoom.', forma: 'cheio', fundo: 'navy', legenda: 'curta', mola: 0.3, cortes: true, boomerang: true },
    colagem: { nome: 'Colagem animada', desc: 'Papel, recortes, fita e fotos que entram como colagem.', forma: 'polaroid', fundo: 'papel', legenda: 'tiras', mola: 0.55, recorte: true },
    stopmotion: { nome: 'Stop motion', desc: 'Recortes de papel que andam quadro a quadro, com tremidinha de animação feita à mão.', forma: 'rasgado', fundo: 'kraft', legenda: 'tiras', mola: 0.45, recorte: true, passo: 10 },
    marca: { nome: 'Marca forte', desc: 'Blocos de cor que varrem a tela, você num círculo e palavras grandes.', forma: 'circulo', fundo: 'cor', legenda: 'karaoke', mola: 0.2, faixas: true }
  };
  var EST = ESTILOS.comercial;
  var PALCO = ['celular', 'trajeto', 'numero', 'cartoes', 'digitando', 'comparar', 'grafico', 'marca'];
  var TELAS = { 'agora-dia': 'app-agora-dia.jpg', 'agora-semana': 'app-agora-semana.jpg' };

  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function suave(x) { x = lim(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function emio(x) { x = lim(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function molaCrua(x) { x = lim(x, 0, 1); return x >= 1 ? 1 : 1 - Math.cos(x * Math.PI * 2.4) * Math.exp(-6.5 * x); }
  function mola(x) { var a = EST ? EST.mola : 0.5; return mix(suave(x), molaCrua(x), a); } // conteúdo financeiro: pouca sobra no fim do movimento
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

  /* ---------- vídeo: cartão que viaja entre tela cheia e palco, com a forma do estilo ---------- */
  function cartaoVideo(plano, t) {
    var k = EST.forma === 'cheio' ? 0 : noPalco(plano, t), z = zoomEm(plano, t);
    var P = { card: { x: 64, y: 960, w: W - 128, h: 860, r: 46 }, polaroid: { x: 110, y: 990, w: W - 220, h: 760, r: 4 }, rasgado: { x: 80, y: 980, w: W - 160, h: 820, r: 0 }, circulo: { x: W / 2 - 390, y: 1010, w: 780, h: 780, r: 390 } }[EST.forma] || { x: 0, y: 0, w: W, h: H, r: 0 };
    var c = { k: k, z: z, x: mix(0, P.x, k), y: mix(0, P.y, k), w: mix(W, P.w, k), h: mix(H, P.h, k), r: mix(0, P.r, k) };
    c.rot = EST.forma === 'polaroid' ? -0.035 * k : EST.forma === 'rasgado' ? 0.02 * k : 0;
    if (EST.cortes) { // corte seco: cada frase com um enquadramento, e um soco de zoom no corte
      var i = (plano.fala || []).indexOf(fraseEm(plano, t)), Z = [1, 1.16, 1.05, 1.24], X = [0, -0.06, 0.04, 0.05];
      if (i >= 0) { var f = plano.fala[i], u = (t - f.inicio) / 0.14; c.corteZ = Z[i % 4] + (u < 1 ? 0.06 * (1 - u) : 0); c.corteX = X[i % 4]; }
    }
    return c;
  }
  function formaVideo(ctx, c, seed) {
    if (EST.forma === 'rasgado' && c.k > 0.01) { rasgado(ctx, c.x, c.y, c.w, c.h, seed || 7, 14 * c.k); return; }
    rr(ctx, c.x, c.y, c.w, c.h, c.r);
  }
  var BANDA = null;
  function desenharVideo(ctx, video, plano, t, c) {
    var iw = video && (video.videoWidth || video.width), ih = video && (video.videoHeight || video.height);
    ctx.save();
    if (c.rot) { ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.rotate(c.rot + tremer(3).r); ctx.translate(-(c.x + c.w / 2), -(c.y + c.h / 2)); }
    if (c.k > 0.01) {
      ctx.shadowColor = 'rgba(0,0,0,' + (0.5 * c.k) + ')'; ctx.shadowBlur = 60 * c.k; ctx.shadowOffsetY = 26 * c.k;
      if (EST.forma === 'polaroid') { ctx.fillStyle = '#FBFAF7'; ctx.fillRect(c.x - 22 * c.k, c.y - 22 * c.k, c.w + 44 * c.k, c.h + 120 * c.k); }
      else if (EST.forma === 'circulo') { ctx.fillStyle = DEST; ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + c.h / 2, c.w / 2 + 14 * c.k, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = EST.forma === 'rasgado' ? '#FBFAF7' : NAV; if (EST.forma === 'rasgado') { rasgado(ctx, c.x - 16, c.y - 16, c.w + 32, c.h + 32, 11, 12); ctx.fill(); } else { formaVideo(ctx, c); ctx.fill(); } }
      ctx.shadowColor = 'transparent';
    }
    formaVideo(ctx, c, 7); ctx.clip();
    if (iw) {
      var push = (1 + 0.035 * (t % 12) / 12 + 0.17 * c.z) * (c.corteZ || 1); // a câmera nunca fica parada
      var s = Math.max(c.w / iw, c.h / ih) * push, dw = iw * s, dh = ih * s;
      var fy = mix(0.42, EST.forma === 'circulo' ? 0.2 : 0.14, c.k); if (c.z) fy = mix(fy, 0.18, c.z);
      var x = c.x + (c.w - dw) / 2 + (c.corteX || 0) * dw, y = c.y + (c.h - dh) * fy;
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
    if (c.k > 0.01 && EST.forma === 'card') { ctx.strokeStyle = 'rgba(255,255,255,' + (0.14 * c.k) + ')'; ctx.lineWidth = 2; rr(ctx, c.x + 1, c.y + 1, c.w - 2, c.h - 2, c.r); ctx.stroke(); }
    ctx.restore();
    if (EST.forma === 'polaroid' && c.k > 0.3) fita(ctx, c.x + c.w / 2 - 90, c.y - 50, 180, 54, -0.05, c.k);
  }

  /* ---------- papel, recortes, fita e tremidinha (colagem e stop motion) ---------- */
  var semente = 1;
  function rnd(i) { var x = Math.sin(i * 127.1 + semente * 311.7) * 43758.5453; return x - Math.floor(x); }
  var TQ = 0; // tempo em passos do stop motion
  function tremer(i) { if (!EST.passo) return { x: 0, y: 0, r: 0 }; var n = TQ * 13 + i * 7; return { x: (rnd(n) - 0.5) * 5, y: (rnd(n + 1) - 0.5) * 5, r: (rnd(n + 2) - 0.5) * 0.012 }; }
  function rasgado(ctx, x, y, w, h, seed, amp) {
    var pts = [], n = 26, i;
    for (i = 0; i <= n; i++) pts.push([x + w * i / n, y + (rnd(seed + i) - 0.5) * amp]);
    for (i = 1; i <= n; i++) pts.push([x + w + (rnd(seed + 40 + i) - 0.5) * amp, y + h * i / n]);
    for (i = 1; i <= n; i++) pts.push([x + w - w * i / n, y + h + (rnd(seed + 80 + i) - 0.5) * amp]);
    for (i = 1; i < n; i++) pts.push([x + (rnd(seed + 120 + i) - 0.5) * amp, y + h - h * i / n]);
    ctx.beginPath(); pts.forEach(function (p, k) { if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath();
  }
  function fita(ctx, x, y, w, h, rot, a) {
    ctx.save(); ctx.globalAlpha = 0.82 * (a == null ? 1 : a); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot);
    ctx.fillStyle = '#EADFC6'; rasgado(ctx, -w / 2, -h / 2, w, h, 3, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-w / 2, -h / 2 + 6, w, 8); ctx.restore();
  }
  var TEXTURAS = {};
  function textura(tipo) {
    if (TEXTURAS[tipo]) return TEXTURAS[tipo];
    var c = tela(); c.width = 540; c.height = 960; var g = c.getContext('2d'), base = tipo === 'kraft' ? [196, 164, 120] : [239, 233, 222];
    g.fillStyle = 'rgb(' + base.join(',') + ')'; g.fillRect(0, 0, 540, 960);
    for (var i = 0; i < 2600; i++) { var x = rnd(i) * 540, y = rnd(i + 9000) * 960, l = 4 + rnd(i + 5000) * 18, a = rnd(i + 7000) * Math.PI, d = rnd(i + 3000) > 0.5 ? 255 : 0;
      g.strokeStyle = 'rgba(' + d + ',' + d + ',' + d + ',' + (0.025 + rnd(i + 1) * 0.04) + ')'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    TEXTURAS[tipo] = c; return c;
  }
  var CAMADA = null, CONTORNO = null;
  function recortar(ctx, desenhar, seed, k) { // desenha a cena num painel azul de papel rasgado, com borda branca de adesivo e fita
    if (!CAMADA) { CAMADA = tela(); CAMADA.width = W; CAMADA.height = 960; CONTORNO = tela(); CONTORNO.width = W; CONTORNO.height = 960; }
    var g = CAMADA.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, 960);
    g.save(); g.fillStyle = NAV; rasgado(g, 60, 70, W - 120, 840, seed, 16); g.fill(); g.restore();
    g.save(); desenhar(g); g.restore();
    var o = CONTORNO.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, 960); o.globalCompositeOperation = 'source-over';
    for (var a = 0; a < 8; a++) o.drawImage(CAMADA, Math.cos(a * Math.PI / 4) * 9, Math.sin(a * Math.PI / 4) * 9);
    o.globalCompositeOperation = 'source-in'; o.fillStyle = '#FBFAF7'; o.fillRect(0, 0, W, 960); o.globalCompositeOperation = 'source-over';
    var tr = tremer(seed), rot = (rnd(seed) - 0.5) * 0.04 + tr.r;
    ctx.save(); ctx.translate(W / 2 + tr.x, 480 + tr.y); ctx.rotate(rot); ctx.translate(-W / 2, -480);
    ctx.shadowColor = 'rgba(40,30,15,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 16; ctx.drawImage(CONTORNO, 0, 0); ctx.shadowColor = 'transparent';
    ctx.drawImage(CAMADA, 0, 0);
    fita(ctx, 90, 40, 170, 50, -0.3, k); fita(ctx, W - 260, 40, 170, 50, 0.25, k);
    ctx.restore();
  }
  function adesivo(ctx, x, y, r, k, seed) { // selo amarelo de recorte com o cifrão
    var tr = tremer(seed + 50), sc = mola(k);
    ctx.save(); ctx.translate(x + tr.x, y + tr.y); ctx.rotate(-0.2 + tr.r * 3); ctx.scale(sc, sc);
    ctx.shadowColor = 'rgba(40,30,15,.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FBFAF7'; ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.fillStyle = DEST; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = NAV; ctx.font = F(700, r * 1.1); ctx.textAlign = 'center'; ctx.fillText('$', 0, r * 0.38); ctx.restore();
  }

  function rabisco(ctx, seed, k) { // contorno de giz feito à mão, aparece em saltos
    k = lim(k, 0, 1); if (k <= 0) return; var n = Math.floor(k * 6) / 6, tr = tremer(seed + 90);
    ctx.save(); ctx.translate(W / 2 + tr.x, 470 + tr.y); ctx.rotate(-0.06);
    ctx.strokeStyle = 'rgba(255,183,3,.95)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath();
    for (var a = 0; a <= n * Math.PI * 2.15; a += 0.08) { var r = 1 + (rnd(seed + Math.floor(a * 3)) - 0.5) * 0.05; var x = Math.cos(a - 2.6) * 470 * r, y = Math.sin(a - 2.6) * 300 * r; if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke(); ctx.restore();
  }
  function confete(ctx) { // recortes de papel espalhados no kraft, que pulam a cada passo
    var cores = ['#FBFAF7', DEST, '#385C85', NAV];
    for (var i = 0; i < 18; i++) { var tr = tremer(200 + i), x = rnd(300 + i) * W, y = 980 + rnd(400 + i) * 900, w = 26 + rnd(500 + i) * 40;
      ctx.save(); ctx.translate(x + tr.x * 2, y + tr.y * 2); ctx.rotate(rnd(600 + i) * 6 + tr.r * 20); ctx.fillStyle = cores[i % 4]; ctx.globalAlpha = 0.85;
      if (i % 3) { ctx.fillRect(-w / 2, -w / 6, w, w / 3); } else { ctx.beginPath(); ctx.arc(0, 0, w / 3, 0, 7); ctx.fill(); } ctx.restore(); }
  }
  /* ---------- fundo do palco por estilo ---------- */
  function palcoFundo(ctx, k, t) {
    ctx.fillStyle = NAV; ctx.fillRect(0, 0, W, H);
    if (EST.fundo === 'papel' || EST.fundo === 'kraft') { ctx.drawImage(textura(EST.fundo), 0, 0, W, H); if (EST.fundo === 'kraft' && k > 0.5) confete(ctx); return; }
    if (EST.fundo === 'cor') {
      ctx.fillStyle = ACO; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W - 120, 260); ctx.rotate(t * 0.15);
      ctx.fillStyle = DEST; ctx.beginPath(); ctx.arc(0, 0, 330, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; [420, 520, 640].forEach(function (r) { ctx.beginPath(); ctx.arc(0, 0, r, 0.3, 4.2); ctx.stroke(); });
      ctx.restore();
      ctx.fillStyle = 'rgba(11,19,32,.35)'; ctx.fillRect(0, 0, W, H); return;
    }
    if (k <= 0.01) return;
    if (EST.fundo === 'grafite') { // regra do comercial do $pot: grafite neutro, luz suave, sem azul pesado
      ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#17191C'; ctx.fillRect(0, 0, W, H);
      var gx = W * (0.5 + 0.1 * Math.sin(t * 0.3)), gg = ctx.createRadialGradient(gx, 520, 30, gx, 520, 1000);
      gg.addColorStop(0, 'rgba(255,255,255,.13)'); gg.addColorStop(0.5, 'rgba(255,255,255,.04)'); gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H); ctx.restore(); return;
    }
    ctx.save(); ctx.globalAlpha = k;
    var cx = W * (0.55 + 0.08 * Math.sin(t * 0.35)), g = ctx.createRadialGradient(cx, 380, 40, cx, 380, 900);
    g.addColorStop(0, 'rgba(56,92,133,.55)'); g.addColorStop(0.55, 'rgba(31,58,95,.18)'); g.addColorStop(1, 'rgba(11,19,32,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 1;
    for (var x = 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 940); ctx.stroke(); }
    ctx.restore();
  }

  /* ---------- sua gravação por cima da fala (apoio), normal ou indo e voltando ---------- */
  function apoioEm(plano, t) {
    var f = (plano.fala || []).filter(function (x) { return x.motion && x.motion.tipo === 'apoio' && t >= x.inicio && t < x.fim; })[0];
    if (!f) return null;
    var m = f.motion, n = Math.max(0, Number(m.n) || 0), s = t - f.inicio, de = m.de != null ? Number(m.de) : 0.6, tl;
    if (m.modo === 'boomerang' || (EST.boomerang && m.modo !== 'normal')) { var P = 1.1, u = (s * 1.25) % (2 * P); tl = de + (u < P ? u : 2 * P - u); }
    else tl = de + s;
    if (EST.passo) tl = Math.floor(tl * 12) / 12;
    return { f: f, n: n, tl: tl, s: s };
  }
  function desenharApoio(ctx, v, a, cv) {
    if (!v || !(v.videoWidth || v.width)) return;
    var iw = v.videoWidth || v.width, ih = v.videoHeight || v.height, s = a.s, dur = a.f.fim - a.f.inicio;
    ctx.save();
    if (EST.recorte) { // foto que cai sobre o papel
      var k = mola(s / 0.6), tr = tremer(21), x = 90, y = 160, w = W - 180, h = 1480;
      ctx.translate(W / 2 + tr.x, mix(-900, y + h / 2, k) + tr.y); ctx.rotate(mix(0.2, 0.025, k) + tr.r); ctx.translate(-W / 2, -(y + h / 2));
      ctx.shadowColor = 'rgba(40,30,15,.4)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20; ctx.fillStyle = '#FBFAF7'; ctx.fillRect(x - 24, y - 24, w + 48, h + 130); ctx.shadowColor = 'transparent';
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      var sc = Math.max(w / iw, h / ih); ctx.drawImage(v, x + (w - iw * sc) / 2, y + (h - ih * sc) / 2, iw * sc, ih * sc);
      ctx.restore(); fita(ctx, W / 2 - 100, 100, 200, 56, 0.04, 1); return;
    }
    var punch = EST.cortes ? 1 + 0.08 * Math.max(0, 1 - s / 0.16) : 1 + 0.06 * s / Math.max(1, dur);
    if (!EST.cortes && !EST.faixas) ctx.globalAlpha = lim(s / 0.25, 0, 1) * lim((dur - s) / 0.2, 0, 1);
    var sc2 = Math.max(W / iw, H / ih) * punch; ctx.drawImage(v, (W - iw * sc2) / 2, (H - ih * sc2) / 2, iw * sc2, ih * sc2);
    var g = ctx.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(11,19,32,0)'); g.addColorStop(1, 'rgba(11,19,32,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  /* ---------- faixas de cor que varrem a tela na troca de cena (marca forte) ---------- */
  function faixas(ctx, plano, t) {
    (plano.fala || []).forEach(function (f) {
      var m = f.motion; if (!m || (PALCO.indexOf(m.tipo) < 0 && m.tipo !== 'apoio')) return;
      [f.inicio, m.tipo === 'apoio' ? f.fim : -9].forEach(function (t0) {
        var u = (t - t0 + 0.28) / 0.56; if (u <= 0 || u >= 1) return;
        [[DEST, 0], [ACO, 0.14], [NAV, 0.26]].forEach(function (b) {
          var q = emio((u - b[1]) / 0.74); if (q <= 0 || q >= 1) return;
          var x0 = mix(-W * 1.6, W * 1.2, q);
          ctx.fillStyle = b[0]; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + W * 0.9, 0); ctx.lineTo(x0 + W * 0.4, H); ctx.lineTo(x0 - W * 0.5, H); ctx.closePath(); ctx.fill();
        });
      });
    });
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

  /* legenda curta (cortes e boomerang): duas ou três palavras por vez, no meio da tela, a da vez em amarelo */
  function legendaCurta(ctx, f, t, yBase) {
    if (!f) return;
    var pal = f.palavras && f.palavras.length ? f.palavras : distribuir(f), grupos = [[]];
    pal.forEach(function (w, i) { var g = grupos[grupos.length - 1]; if (g.length >= 3 || (g.length && (w.i - g[g.length - 1].f > 0.35 || /[.,?!]$/.test(g[g.length - 1].t)))) grupos.push([w]); else g.push(w); });
    var g = grupos.filter(function (x) { return t >= x[0].i - 0.05; }).pop(); if (!g) return;
    var pop = mola((t - g[0].i) / 0.22), txt = g.map(function (w) { return w.t; }).join(' ');
    ctx.save(); ctx.font = F(700, 70); ctx.textAlign = 'left';
    var tw = ctx.measureText(txt).width, sc = mix(0.86, 1, pop) * Math.min(1, (W - 140) / tw), x = -tw / 2;
    ctx.translate(W / 2, yBase); ctx.scale(sc, sc);
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
    g.forEach(function (w) { ctx.fillStyle = t >= w.i && t < w.f + 0.12 ? DEST : '#fff'; ctx.fillText(w.t, x, 0); x += ctx.measureText(w.t + ' ').width; });
    ctx.restore();
  }
  /* legenda em tiras de papel (colagem e stop motion) */
  function legendaTiras(ctx, f, t, yBase) {
    if (!f) return;
    var pal = f.palavras && f.palavras.length ? f.palavras : distribuir(f);
    ctx.save(); ctx.font = F(700, 50);
    var linhas = [[]], larg = 0, max = W - 260;
    pal.forEach(function (w) { var lw = ctx.measureText(w.t + ' ').width; if (larg + lw > max && linhas[linhas.length - 1].length) { linhas.push([]); larg = 0; } linhas[linhas.length - 1].push(w); larg += lw; });
    var at = 0; linhas.forEach(function (l, i) { if (l.some(function (w) { return t >= w.i; })) at = i; });
    var mostra = linhas.slice(Math.max(0, at - 1), at + 1);
    mostra.forEach(function (l, k) {
      var idx = linhas.indexOf(l), tw = l.reduce(function (s, w) { return s + ctx.measureText(w.t + ' ').width; }, 0) - ctx.measureText(' ').width;
      var y = yBase - (mostra.length - 1 - k) * 84, tr = tremer(60 + idx), rot = (idx % 2 ? 1 : -1) * 0.022 + tr.r;
      ctx.save(); ctx.translate(W / 2 + tr.x, y + tr.y); ctx.rotate(rot);
      ctx.shadowColor = 'rgba(40,30,15,.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5; ctx.fillStyle = '#FBFAF7'; rasgado(ctx, -tw / 2 - 26, -54, tw + 52, 74, 30 + idx, 6); ctx.fill(); ctx.shadowColor = 'transparent';
      var x = -tw / 2;
      l.forEach(function (w) {
        var ww = ctx.measureText(w.t).width, agora = t >= w.i && t < w.f;
        if (agora) { ctx.fillStyle = DEST; ctx.fillRect(x - 6, -44, ww + 12, 56); }
        ctx.fillStyle = t >= w.i ? NAV : 'rgba(11,19,32,.45)'; ctx.fillText(w.t, x, 0); x += ctx.measureText(w.t + ' ').width;
      });
      ctx.restore();
    });
    ctx.restore();
  }

  /* ---------- quadro inteiro ---------- */
  function brilho(ctx, txt, x, y, k) { // luz passando só nas letras
    var w = ctx.measureText(txt).width, x0 = ctx.textAlign === 'center' ? x - w / 2 : x, sx = mix(x0 - 200, x0 + w + 200, k);
    var g = ctx.createLinearGradient(sx - 140, 0, sx + 140, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,236,190,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.fillStyle = g; ctx.fillText(txt, x, y); ctx.restore();
  }
  function usar(plano) { LETRA = LETRAS[plano.letra] || LETRAS.manrope; EST = ESTILOS[plano.estilo] || ESTILOS.comercial; }
  function tempoVideo(plano, t) { usar(plano); return EST.passo ? Math.floor(t * 12) / 12 : t; } // stop motion: o vídeo também anda aos saltos
  function quadro(ctx, video, plano, t, apoios) {
    usar(plano); // Manrope é a padrão (escolha do Diego, 11/12)
    var tg = EST.passo ? Math.floor(t * EST.passo) / EST.passo : t; TQ = Math.floor(t * (EST.passo || 30));
    ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.globalAlpha = 1; ctx.filter = 'none';
    var cv = cartaoVideo(plano, t);
    cv.legendaY = EST.legenda === 'curta' ? (plano.esconder ? 1470 : 1350) : mix(plano.esconder ? 1470 : 1600, cv.y + cv.h - (EST.forma === 'circulo' ? 40 : 90), cv.k);
    palcoFundo(ctx, cv.k, t);
    var atras = [], frente = [], palco = 0;
    (plano.fala || []).forEach(function (f) {
      var m = f.motion; if (!m || !DESENHO[m.tipo]) return;
      var resta = m.tipo === 'fonte' ? 0 : (m.tipo === 'trajeto' || m.tipo === 'marca' ? 0.6 : 0.45);
      if (tg < f.inicio || tg >= f.fim + resta) return;
      (m.tipo === 'celular' || m.tipo === 'fonte' || EST.forma === 'cheio' ? frente : atras).push(f);
    });
    function cena(f, c2) {
      c2 = c2 || ctx;
      var m = f.motion, s = tg - f.inicio, p = s / Math.max(0.3, f.fim - f.inicio), sai = tg > f.fim ? emio((tg - f.fim) / 0.45) : 0;
      c2.save();
      if (sai > 0) { c2.globalAlpha = 1 - sai; if (!EST.passo) c2.filter = 'blur(' + (sai * 14).toFixed(1) + 'px)'; c2.translate(W / 2, 470); c2.scale(1 + 0.06 * sai, 1 + 0.06 * sai); c2.translate(-W / 2, -470 - 50 * sai); }
      var e = (Number(m.escala) || 100) / 100, dy = Number(m.y) || 0; // tamanho e altura que o Diego ajusta em cada frase
      if (m.tipo !== 'fonte' && (e !== 1 || dy)) { c2.translate(W / 2, 480 + dy); c2.scale(e, e); c2.translate(-W / 2, -480); }
      DESENHO[m.tipo](c2, m, p, f, s, cv); c2.restore();
    }
    function cenas(lista) {
      lista.forEach(function (f) {
        if (EST.recorte && f.motion.tipo !== 'fonte') { // colagem e stop motion: a cena vira um recorte de papel
          var i = plano.fala.indexOf(f), s = tg - f.inicio, sai = tg > f.fim ? emio((tg - f.fim) / 0.45) : 0, ent = mola(s / 0.55);
          ctx.save(); ctx.globalAlpha = 1 - sai; ctx.translate(0, (1 - ent) * -1100 + sai * -80);
          recortar(ctx, function (g) { cena(f, g); }, 100 + i * 17, ent);
          adesivo(ctx, W - 150, 860, 62, (s - 0.4) / 0.5, i);
          if (EST.passo) rabisco(ctx, i, (s - 0.5) / 0.8);
          ctx.restore();
        } else cena(f);
      });
    }
    cenas(atras);
    if (EST.forma === 'cheio') { frente = frente.filter(function (f) { return f.motion.tipo === 'fonte' || tg < f.fim; }); if (frente.some(function (f) { return PALCO.indexOf(f.motion.tipo) >= 0; })) palco = 1; }
    desenharVideo(ctx, video, plano, t, cv);
    var a = apoioEm(plano, t); if (a) desenharApoio(ctx, apoios && apoios[a.n % Math.max(1, apoios.length)], a, cv);
    if (palco) { // cortes e boomerang: a informação corta para a tela inteira e depois volta para você (nada cobre o rosto pela metade)
      ctx.save(); EST = { forma: 'card', fundo: 'navy', mola: EST.mola, cortes: true, legenda: 'curta' }; palcoFundo(ctx, 1, t); EST = ESTILOS[plano.estilo];
      ctx.translate(0, 330); cenas(frente.filter(function (f) { return f.motion.tipo !== 'fonte'; })); ctx.restore();
      cenas(frente.filter(function (f) { return f.motion.tipo === 'fonte'; }));
    } else cenas(frente); // o celular passa na frente do cartão do vídeo
    if (EST.faixas) faixas(ctx, plano, t);
    if (plano.legenda !== false) { var fr = fraseEm(plano, t); if (EST.legenda === 'curta') legendaCurta(ctx, fr, t, cv.legendaY); else if (EST.legenda === 'tiras') legendaTiras(ctx, fr, t, cv.legendaY); else legenda(ctx, fr, t, cv.legendaY); }
    if (!EST.recorte) { var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.28)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
    var n = Math.floor(t * 30), ox = (n * 97) % 256, oy = (n * 57) % 256;
    ctx.save(); ctx.globalAlpha = EST.recorte ? 0.07 : 0.05; ctx.globalCompositeOperation = 'overlay'; ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(grao(), 'repeat'); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
    ctx.font = F(500, 26); ctx.fillStyle = EST.recorte ? 'rgba(11,19,32,.7)' : 'rgba(255,255,255,.78)'; ctx.fillText('Diego Cordeiro', 70, 1880);
    var mc = 'Mesa de Câmbio'; ctx.fillText(mc, W - 70 - ctx.measureText(mc).width, 1880);
    ctx.restore();
  }

  window.MesaMotion = { W: W, H: H, TIPOS: TIPOS, TELAS: TELAS, LETRAS: LETRAS, ESTILOS: ESTILOS, PALCO: PALCO, quadro: quadro, fraseEm: fraseEm, distribuir: distribuir, pronto: pronto, apoioEm: apoioEm, tempoVideo: tempoVideo };
})();
