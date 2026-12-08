/* Vídeo curto: o vídeo do Diego em pé (1080x1920), zoom lento, frase fixa no topo
   e falas que trocam ao longo do vídeo. Tudo desenhado num canvas e gravado no próprio aparelho. */
(function () {
  'use strict';
  var M = window.MesaSlides;
  var VW = 1080, VH = 1920;
  var FORMATOS = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };
  function aplicarFormato() { var f = FORMATOS[dados.formato] || FORMATOS['9:16']; VW = f[0]; VH = f[1]; if (canvas && (canvas.width !== VW || canvas.height !== VH)) { canvas.width = VW; canvas.height = VH; } }
  var CHAVE = 'mesa-conteudo-video-v1';
  var AZUL = '#173F67';
  var EXEMPLO = {
    topo: 'Antes de olhar a tela, a gente *olha a sua margem.*',
    falas: 'Toda conversa aqui na mesa começa pelo *mesmo número*\naté que taxa o seu negócio *fica de pé*\nCom ele na mão, travar *deixa de ser palpite*',
    zoom: true,
    legenda: 'Quando um cliente senta aqui na mesa, a primeira conta que a gente faz é a da margem dele: até que taxa a operação fica de pé.\n\nCom esse número na mão, a decisão de travar o câmbio fica muito mais clara. Quando a taxa está boa para a conta dele, a gente trava. Quando não está, ajusta custo e preço antes que o dólar decida por ele.\n\nSe você importa ou exporta e quer fazer essa conta comigo, me chama no direct.'
  };
  var $ = function (s) { return document.querySelector(s); };
  var dados; try { dados = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) {}
  if (!dados) dados = JSON.parse(JSON.stringify(EXEMPLO));
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch (e) {} }

  var video = document.createElement('video');
  video.playsInline = true; video.setAttribute('playsinline', ''); video.preload = 'auto'; video.crossOrigin = 'anonymous';
  var corte = { top: 0, bottom: 0 }; // faixas pretas detectadas
  var canvas = null, ctx = null, rodando = false, urlAtual = null, arquivoAtual = null;

  /* ---------- desenho ---------- */
  function linhasCentro(txt, larg, fonte) { return M.quebrar(ctx, txt, larg, fonte); }
  function caixaTopo(t) {
    if (!dados.topo) return;
    var tam = 64, lh = Math.round(tam * 1.18), larg = Math.min(VW - 140, 1200) - 72;
    var fonte = function (b) { return M.fonte(b ? 'serifI' : 'serif', tam); };
    var ls = linhasCentro(dados.topo, larg, fonte);
    var alpha = Math.min(1, Math.max(0, (t - 0.2) / 0.4));
    var h = (ls.length - 1) * lh + tam + 64, y = Math.round(VH * 0.156);
    ctx.save(); ctx.globalAlpha = alpha;
    var bx = Math.max(70, (VW - Math.min(VW - 140, 1200)) / 2); ctx.fillStyle = '#fff'; ctx.fillRect(bx, y, VW - 2 * bx, h);
    ctx.fillStyle = '#111'; ctx.textBaseline = 'alphabetic';
    ls.forEach(function (l, i) {
      var x0 = (VW - l.w) / 2, yy = y + 30 + tam * 0.82 + i * lh;
      l.itens.forEach(function (it, j) {
        var tx = it.t, ult = i === ls.length - 1 && j === l.itens.length - 1 && /\.$/.test(tx);
        if (ult) tx = tx.slice(0, -1);
        ctx.font = fonte(it.it); ctx.fillText(tx, x0 + it.x, yy);
        if (ult) { var r = 6.5; ctx.fillStyle = AZUL; ctx.beginPath(); ctx.arc(x0 + it.x + ctx.measureText(tx).width + r + 5, yy - r, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#111'; }
      });
    });
    ctx.restore();
  }
  function falaAtual(t, dur) {
    var fs = String(dados.falas || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!fs.length || !dur) return null;
    var inicio = 0.4, passo = (dur - inicio) / fs.length;
    if (t < inicio) return null;
    var i = Math.min(fs.length - 1, Math.floor((t - inicio) / passo));
    var dentro = t - inicio - i * passo;
    var a = Math.min(1, dentro / 0.25);
    if (i < fs.length - 1) a = Math.min(a, Math.max(0, (passo - dentro) / 0.2));
    return { txt: fs[i], alpha: a };
  }
  function fala(t, dur) {
    var f = falaAtual(t, dur); if (!f) return;
    var tam = 54, lh = Math.round(tam * 1.3), larg = Math.min(VW - 180, 1100);
    var fonte = function () { return M.fonte('sansB', tam); };
    var ls = linhasCentro(f.txt, larg, fonte);
    // equilibra duas linhas
    if (ls.length === 2 && ls[1].w < ls[0].w * 0.5) { var l2 = linhasCentro(f.txt, larg * 0.72, fonte); if (l2.length === 2) ls = l2; }
    var y0 = Math.round(VH * 0.72);
    ctx.save(); ctx.globalAlpha = f.alpha; ctx.textBaseline = 'alphabetic'; ctx.font = fonte();
    ls.forEach(function (l, i) {
      var x0 = (VW - l.w) / 2, yy = y0 + tam * 0.85 + i * lh;
      l.itens.forEach(function (it) {
        if (it.it) { ctx.fillStyle = AZUL; arred(x0 + it.x - 10, yy - tam * 0.86, it.w + 20, tam * 1.12, 6); }
      });
      l.itens.forEach(function (it) {
        ctx.shadowColor = it.it ? 'transparent' : 'rgba(0,0,0,.65)'; ctx.shadowBlur = it.it ? 0 : 14; ctx.shadowOffsetY = it.it ? 0 : 2;
        ctx.fillStyle = '#fff'; ctx.fillText(it.t, x0 + it.x, yy);
      });
    });
    ctx.restore();
  }
  function arred(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.fill(); }

  function quadro() {
    if (!ctx) return;
    ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, VW, VH);
    var dur = video.duration || 0, t = video.currentTime || 0;
    if (video.readyState >= 2 && video.videoWidth) {
      var sw = video.videoWidth, sh = video.videoHeight - corte.top - corte.bottom;
      var z = dados.zoom && dur ? 1 + 0.08 * (t / dur) : 1;
      var s = Math.max(VW / sw, VH / sh) * z;
      var dw = sw * s, dh = sh * s;
      ctx.drawImage(video, 0, corte.top, sw, sh, (VW - dw) / 2, (VH - dh) / 2, dw, dh);
    } else {
      ctx.font = M.fonte('sans', 34); ctx.fillStyle = '#8E8E8E'; ctx.textAlign = 'center';
      ctx.fillText('Escolha um vídeo do rolo da câmera', VW / 2, VH / 2); ctx.textAlign = 'left';
    }
    var tv = video.readyState >= 2 && !(video.paused && t < 0.5) ? t : 1.5; // parado no começo: mostra os textos
    caixaTopo(tv);
    fala(tv, dur || 10);
  }
  function laco() { quadro(); if (rodando) requestAnimationFrame(laco); }

  // acha faixas pretas em cima e embaixo (gravação de tela, vídeo com tarja)
  function detectarFaixas() {
    var c = document.createElement('canvas'), w = 60, h = Math.round(60 * video.videoHeight / video.videoWidth);
    c.width = w; c.height = h; var cx = c.getContext('2d');
    try { cx.drawImage(video, 0, 0, w, h); var px = cx.getImageData(0, 0, w, h).data; } catch (e) { return; }
    function escura(y) { var soma = 0; for (var x = 0; x < w; x++) { var k = (y * w + x) * 4; soma += px[k] + px[k + 1] + px[k + 2]; } return soma / (w * 3) < 18; }
    var top = 0; while (top < h / 3 && escura(top)) top++;
    var bot = 0; while (bot < h / 3 && escura(h - 1 - bot)) bot++;
    var esc = video.videoHeight / h;
    corte = { top: Math.round((top + (top ? 1 : 0)) * esc), bottom: Math.round((bot + (bot ? 1 : 0)) * esc) };
  }

  function abrirArquivo(arq) {
    arquivoAtual = arq;
    if (urlAtual) URL.revokeObjectURL(urlAtual);
    urlAtual = URL.createObjectURL(arq);
    carregarSrc(urlAtual, arq.name);
  }
  function carregarSrc(src, nome) {
    corte = { top: 0, bottom: 0 };
    video.src = src; video.muted = true; video.load();
    video.onloadeddata = function () {
      video.currentTime = Math.min(1, (video.duration || 2) / 2);
      video.onseeked = function () { video.onseeked = function () { video.onseeked = null; quadro(); }; detectarFaixas(); video.currentTime = 0; };
      var d = Math.round(video.duration || 0);
      $('#v-info').textContent = (nome || 'Vídeo') + ' · ' + d + ' s' + (d > 60 ? ' · vídeo longo, o curto é até uns 30 s' : '');
      $('#v-acoes').hidden = false;
    };
  }
  window.__videoCarregar = carregarSrc; // testes
  window.__videoArquivo = function (a) { arquivoAtual = a; };

  function tocar() {
    if (!video.src) return;
    if (video.paused) { video.play(); rodando = true; laco(); $('#v-tocar').textContent = 'Pausar'; }
    else { video.pause(); rodando = false; $('#v-tocar').textContent = 'Ver'; }
  }
  video.addEventListener('ended', function () { rodando = false; $('#v-tocar').textContent = 'Ver'; quadro(); });

  /* ---------- gerar o arquivo ---------- */
  function gerar() {
    if (!video.src) return Promise.reject(new Error('sem vídeo'));
    var stream = canvas.captureStream(30);
    var audioCtx = null;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var fonteA = video.__fonteAudio || (video.__fonteAudio = audioCtx.createMediaElementSource(video));
      var dest = audioCtx.createMediaStreamDestination(); fonteA.connect(dest);
      dest.stream.getAudioTracks().forEach(function (tr) { stream.addTrack(tr); });
    } catch (e) { audioCtx = null; }
    var tipos = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
    var mime = tipos.filter(function (t) { return window.MediaRecorder && MediaRecorder.isTypeSupported(t); })[0];
    var rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8000000 } : {});
    var partes = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
    return new Promise(function (ok) {
      rec.onstop = function () {
        rodando = false; video.muted = true;
        var tipo = (mime || 'video/webm').split(';')[0];
        ok(new File([new Blob(partes, { type: tipo })], 'mesa-video-' + new Date().toISOString().slice(0, 10) + (tipo === 'video/mp4' ? '.mp4' : '.webm'), { type: tipo }));
      };
      video.pause(); video.currentTime = 0; video.muted = false;
      video.onseeked = function () {
        video.onseeked = null;
        rec.start(250); video.play(); rodando = true; laco();
        video.addEventListener('ended', function fim() { video.removeEventListener('ended', fim); setTimeout(function () { rec.stop(); }, 150); });
      };
    });
  }
  window.__videoGerar = gerar;

  /* ---------- tela ---------- */
  function iniciar() {
    canvas = $('#v-canvas'); aplicarFormato(); canvas.width = VW; canvas.height = VH; ctx = canvas.getContext('2d');
    $('#v-formato').value = dados.formato || '9:16';
    $('#v-formato').addEventListener('change', function (e) { dados.formato = e.target.value; salvar(); aplicarFormato(); quadro(); });
    $('#v-topo').value = dados.topo || ''; $('#v-falas').value = dados.falas || '';
    $('#v-zoom').checked = !!dados.zoom; $('#v-legenda').value = dados.legenda || '';
    contar();
    $('#v-topo').addEventListener('input', function (e) { dados.topo = e.target.value; salvar(); quadro(); });
    $('#v-falas').addEventListener('input', function (e) { dados.falas = e.target.value; salvar(); quadro(); });
    $('#v-zoom').addEventListener('change', function (e) { dados.zoom = e.target.checked; salvar(); quadro(); });
    $('#v-legenda').addEventListener('input', function (e) { dados.legenda = e.target.value; salvar(); contar(); });
    $('#v-arquivo').addEventListener('change', function (e) { var a = e.target.files && e.target.files[0]; if (a) abrirArquivo(a); e.target.value = ''; });
    $('#v-tocar').addEventListener('click', tocar);
    canvas.addEventListener('click', tocar);
    $('#v-copiar').addEventListener('click', function () {
      (navigator.clipboard ? navigator.clipboard.writeText(dados.legenda || '') : Promise.reject()).then(function () { window.__aviso && window.__aviso('Legenda do post copiada'); });
    });
    $('#v-legfala').checked = !!dados.legendaFala; $('#v-pedido').value = dados.pedido || '';
    $('#v-legfala').addEventListener('change', function (e) { dados.legendaFala = e.target.checked; salvar(); });
    $('#v-pedido').addEventListener('input', function (e) { dados.pedido = e.target.value; salvar(); });
    if (window.MesaEdicao) window.MesaEdicao.iniciar(function () { return dados; }, function () { return arquivoAtual; });
    $('#v-gerar').addEventListener('click', function () {
      var b = $('#v-gerar'); b.disabled = true; b.textContent = 'Gerando, deixe a tela aberta';
      gerar().then(function (arq) {
        b.disabled = false; b.textContent = 'Gerar aqui no celular';
        if (navigator.canShare && navigator.canShare({ files: [arq] })) return navigator.share({ files: [arq] }).catch(function () {});
        var u = URL.createObjectURL(arq), l = document.createElement('a'); l.href = u; l.download = arq.name; document.body.appendChild(l); l.click(); l.remove();
      }, function () { b.disabled = false; b.textContent = 'Gerar aqui no celular'; });
    });
    $('#ig-video').addEventListener('click', function () {
      if (!arquivoAtual) { window.__aviso('Escolha o vídeo primeiro', true); return; }
      var b = $('#ig-video'); b.disabled = true; b.textContent = 'Gerando, deixe a tela aberta';
      gerar().then(function (arq) {
        b.disabled = false; b.textContent = 'Publicar no Instagram';
        return window.MesaInstagram.publicarVideo(arq, dados.formato || '9:16', dados.legenda || '');
      }, function () { b.disabled = false; b.textContent = 'Publicar no Instagram'; });
    });
    quadro();
  }
  function contar() { var n = ($('#v-legenda').value || '').length; $('#v-n-legenda').textContent = n + ' / 2200'; }
  window.MesaVideo = { iniciar: iniciar, quadro: quadro };
})();
