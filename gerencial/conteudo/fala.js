/* Editar pela fala (11/12, especificação do GPT): o Diego fala o que quer mudar na peça.
   Grava o áudio no aparelho; onde o navegador transcreve (Safari, Chrome), o texto aparece enquanto ele fala e dá para corrigir.
   O áudio vai junto com o pedido para o GitHub privado (spot-edicao/semana/pedidos/audio/); se o texto vier vazio,
   o Whisper transcreve lá antes de o Claude ajustar a peça. O áudio é apagado depois de transcrito. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var LIMITE = 120; // segundos
  var rec = null, fala = null, pedacos = [], audio = null, t0 = 0, rel = null, base = '', ctxA = null, an = null, raf = 0;

  var caixa = document.createElement('div'); caixa.className = 'fl-caixa'; caixa.id = 'fl-caixa';
  caixa.innerHTML = '<button type="button" class="fl-bt" id="fl-bt" aria-label="Falar o pedido"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>' +
    '<div class="fl-meio"><b id="fl-st">Falar o pedido</b><span id="fl-sub">Toque no microfone e diga o que quer mudar. Toque de novo para parar.</span><i class="fl-nivel" id="fl-nivel"><i></i></i></div>' +
    '<div class="fl-fim" id="fl-fim" hidden><audio id="fl-audio" controls preload="metadata"></audio><button type="button" class="mini-bt" id="fl-apagar">Apagar áudio</button></div>';
  var alvo = $('#aj-texto'), lab = document.querySelector('label[for="aj-texto"]'); (lab || alvo).parentNode.insertBefore(caixa, lab || alvo);
  // atalho na barra da peça aberta: abre o pedido já gravando
  var aj = $('#bt-ajuste'), bf = document.createElement('button');
  bf.type = 'button'; bf.className = 'leve'; bf.id = 'bt-falar'; bf.hidden = aj.hidden;
  bf.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg><span class="so-pc">Pedir pela fala</span><span class="so-fone">Falar</span>';
  aj.parentNode.insertBefore(bf, aj.nextSibling);
  new MutationObserver(function () { bf.hidden = aj.hidden; }).observe(aj, { attributes: true, attributeFilter: ['hidden'] });
  bf.onclick = function () { aj.click(); window.MesaFala.abrirFalando(); };

  function tipo() {
    var l = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
    for (var i = 0; i < l.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(l[i])) return l[i];
    return '';
  }
  function relogio() { var s = Math.floor((Date.now() - t0) / 1000); $('#fl-st').textContent = 'Gravando ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (s >= LIMITE) parar(); }
  function nivel() {
    if (!an) return; var d = new Uint8Array(an.fftSize); an.getByteTimeDomainData(d);
    var m = 0; for (var i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i] - 128));
    $('#fl-nivel i').style.width = Math.min(100, m / 64 * 100) + '%'; raf = requestAnimationFrame(nivel);
  }
  function transcrever() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
    var s = new SR(); s.lang = 'pt-BR'; s.continuous = true; s.interimResults = true;
    base = alvo.value.trim(); base = base ? base + ' ' : '';
    s.onresult = function (e) {
      var fim = '', meio = '';
      for (var i = 0; i < e.results.length; i++) { if (e.results[i].isFinal) fim += e.results[i][0].transcript; else meio += e.results[i][0].transcript; }
      alvo.value = (base + fim + meio).replace(/\s+/g, ' ').trim(); alvo.dispatchEvent(new Event('input'));
    };
    s.onerror = function () {}; s.onend = function () { if (rec && rec.state === 'recording') { try { s.start(); } catch (e) {} } };
    try { s.start(); } catch (e) { return null; }
    return s;
  }
  function comecar() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { window.__aviso('Este navegador não grava áudio. Escreva o pedido.', true); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      pedacos = []; var t = tipo();
      rec = t ? new MediaRecorder(stream, { mimeType: t }) : new MediaRecorder(stream);
      rec.ondataavailable = function (e) { if (e.data && e.data.size) pedacos.push(e.data); };
      rec.onstop = function () {
        stream.getTracks().forEach(function (x) { x.stop(); });
        var mt = (rec.mimeType || t || 'audio/webm').split(';')[0];
        audio = new Blob(pedacos, { type: mt }); rec = null;
        $('#fl-audio').src = URL.createObjectURL(audio); $('#fl-fim').hidden = false;
        var temTexto = !!alvo.value.trim();
        $('#fl-st').textContent = 'Áudio gravado';
        $('#fl-sub').textContent = temTexto ? 'Confira o texto abaixo e corrija se precisar. O áudio vai junto.' : 'O texto aparece depois: o áudio é transcrito no GitHub e o pedido segue para o ajuste.';
        caixa.classList.remove('on'); atualizarBotao();
      };
      rec.start(1000); t0 = Date.now(); caixa.classList.add('on'); $('#fl-fim').hidden = true;
      $('#fl-sub').textContent = 'Fale com calma. Toque de novo para parar.';
      relogio(); rel = setInterval(relogio, 500);
      try { ctxA = new (window.AudioContext || window.webkitAudioContext)(); an = ctxA.createAnalyser(); an.fftSize = 512; ctxA.createMediaStreamSource(stream).connect(an); nivel(); } catch (e) {}
      fala = transcrever();
    }, function () { window.__aviso('Sem acesso ao microfone. Libere nas configurações do navegador.', true); });
  }
  function parar() {
    clearInterval(rel); cancelAnimationFrame(raf); $('#fl-nivel i').style.width = '0';
    if (ctxA) { ctxA.close().catch(function () {}); ctxA = null; an = null; }
    if (fala) { var f = fala; fala = null; f.onend = null; try { f.stop(); } catch (e) {} }
    if (rec && rec.state === 'recording') rec.stop();
  }
  function limpar() {
    parar(); audio = null; pedacos = []; $('#fl-fim').hidden = true; $('#fl-audio').removeAttribute('src');
    $('#fl-st').textContent = 'Falar o pedido'; $('#fl-sub').textContent = 'Toque no microfone e diga o que quer mudar. Toque de novo para parar.';
    caixa.classList.remove('on'); atualizarBotao();
  }
  function atualizarBotao() { var ok = $('#aj-ok'); if (ok) ok.disabled = !(alvo.value.trim() || audio); }
  $('#fl-bt').onclick = function () { if (rec && rec.state === 'recording') parar(); else comecar(); };
  $('#fl-apagar').onclick = limpar;
  alvo.addEventListener('input', atualizarBotao);
  $('#aj-cancelar').addEventListener('click', limpar);

  window.MesaFala = {
    audio: function () { return audio; },
    gravando: function () { return !!(rec && rec.state === 'recording'); },
    parar: function () { return new Promise(function (ok) { if (!(rec && rec.state === 'recording')) return ok(); var r = rec; var o = r.onstop; r.onstop = function () { o(); ok(); }; parar(); }); },
    limpar: limpar, atualizar: atualizarBotao,
    abrirFalando: function () { setTimeout(comecar, 60); }
  };
})();
