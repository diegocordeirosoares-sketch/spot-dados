/* Editar com IA: pede à OpenAI (GPT Image) uma versão nova da foto do slide, ali mesmo no editor.
   Você escreve o pedido, vê o resultado, pede de novo a partir dele e usa a que gostar.
   A chave da OpenAI fica guardada cifrada no GitHub privado (spot-edicao/segredos/openai.json):
   só abre com a chave do gerencial, então vale em todos os seus aparelhos e nunca aparece em texto. */
(function () {
  'use strict';
  var E = window.MesaEdicao, PRIV = 'spot-edicao', ARQ = 'segredos/openai.json';
  var MODELO = 'gpt-image-2.6-flare', API = 'https://api.openai.com/v1/images/';
  var REGRA = 'Foto realista para um post de Instagram sobre câmbio. Não escreva nenhum texto, letra, número ou logotipo na imagem: o texto do post é colocado depois. ';
  var $ = function (s) { return document.querySelector(s); };
  var chaveIA = null, base = null, tentativas = [], escolhida = -1, ocupado = false;
  var enc = new TextEncoder(), dec = new TextDecoder();
  var b64 = function (u) { var s = ''; u = new Uint8Array(u); for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  var deB64 = function (t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); };

  function derivar(sal) {
    return crypto.subtle.importKey('raw', enc.encode(E.token()), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 200000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function lerChave() {
    if (chaveIA) return Promise.resolve(chaveIA);
    return E.pedirSenha().then(function () { return E.lerJSON(ARQ, PRIV).catch(function () { return null; }); }).then(function (c) {
      if (!c || !c.ct) return null;
      return derivar(deB64(c.sal)).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(c.iv) }, k, deB64(c.ct)); })
        .then(function (pt) { chaveIA = dec.decode(pt); return chaveIA; }, function () { return null; });
    });
  }
  function guardarChave(txt) {
    var sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return E.pedirSenha().then(function () { return derivar(sal); }).then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, enc.encode(txt)); })
      .then(function (ct) {
        var obj = { v: 1, sal: b64(sal), iv: b64(iv), ct: b64(ct), guardadaEm: new Date().toISOString() };
        return E.gh('/contents/' + ARQ + '?ref=main&t=' + Date.now(), { repo: PRIV, pode404: true }).then(function (r) {
          var body = { message: 'Gerencial: chave da OpenAI (cifrada)', content: E.b64DeTexto(JSON.stringify(obj, null, 1)), branch: 'main' };
          if (r && r.sha) body.sha = r.sha;
          return E.gh('/contents/' + ARQ, { method: 'PUT', repo: PRIV, body: body });
        });
      }).then(function () { chaveIA = txt; });
  }

  function pedir(prompt) {
    var corpo = { model: MODELO, prompt: REGRA + prompt, size: '1024x1536', quality: 'medium', output_format: 'jpeg', output_compression: 88, n: 1 };
    if (base) corpo.images = [{ image_url: base }];
    return fetch(API + (base ? 'edits' : 'generations'), {
      method: 'POST', headers: { Authorization: 'Bearer ' + chaveIA, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j.data && j.data[0] && j.data[0].b64_json) return 'data:image/jpeg;base64,' + j.data[0].b64_json;
        var m = (j.error && j.error.message) || ('A OpenAI respondeu ' + r.status);
        if (r.status === 401) m = 'A chave da OpenAI não foi aceita. Confira se copiou inteira ou crie outra.';
        else if (r.status === 429 || /quota|billing|credit/i.test(m)) m = 'A conta da OpenAI está sem crédito ou chegou no limite. Veja em Billing na plataforma da OpenAI.';
        else if (/verif/i.test(m)) m = 'A OpenAI pede para verificar a organização antes de usar este modelo (Settings, Organization, Verify). ' + m;
        else if (/safety|moderation/i.test(m)) m = 'A OpenAI recusou este pedido pelas regras dela. Tente escrever de outro jeito.';
        throw new Error(m);
      });
    }, function () { throw new Error('Não consegui falar com a OpenAI. Confira a internet e tente de novo.'); });
  }

  /* ---------- janela ---------- */
  function desenhar() {
    var bx = $('#ia-base');
    bx.innerHTML = base ? '<img alt="Imagem de partida" src="' + base + '">' : '<span>Sem imagem de partida: a IA cria do zero</span>';
    $('#ia-sem-base').hidden = !base;
    var g = $('#ia-tentativas'); g.innerHTML = '';
    tentativas.forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ia-t' + (i === escolhida ? ' sel' : '');
      b.innerHTML = '<img alt=""><small></small>'; b.querySelector('img').src = t.img; b.querySelector('small').textContent = (i + 1) + '. ' + t.pedido;
      b.onclick = function () { escolhida = i; desenhar(); };
      g.appendChild(b);
    });
    var t = tentativas[escolhida];
    $('#ia-grande').innerHTML = t ? '<img alt="Resultado" src="' + t.img + '">' : '<span class="nota">' + (ocupado ? 'Criando… leva uns 20 a 40 segundos.' : 'O resultado aparece aqui.') + '</span>';
    $('#ia-usar').disabled = !t || ocupado; $('#ia-continuar').disabled = !t || ocupado;
    $('#ia-gerar').disabled = ocupado; $('#ia-gerar').textContent = ocupado ? 'Criando…' : tentativas.length ? 'Pedir de novo' : 'Criar';
  }
  function abrir() {
    var sl = window.__post && window.__post().slides[window.__slideAtual ? window.__slideAtual() : 0];
    base = sl && sl.imagem && /^data:image|^https?:|^\.\.?\//.test(sl.imagem) ? sl.imagem : null;
    tentativas = []; escolhida = -1;
    $('#ia-dlg').hidden = false; $('#ia-erro').hidden = true;
    lerChave().then(function (k) {
      $('#ia-sem-chave').hidden = !!k; $('#ia-corpo').hidden = !k;
      if (k) { desenhar(); setTimeout(function () { $('#ia-pedido').focus(); }, 50); }
    }, function () { $('#ia-dlg').hidden = true; });
  }
  function paraDataUrl(src) { // a imagem de partida precisa ir como data URL
    if (/^data:/.test(src)) return Promise.resolve(src);
    return new Promise(function (ok, falha) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () { var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); ok(c.toDataURL('image/jpeg', 0.9)); };
      im.onerror = function () { falha(new Error('Não consegui abrir a imagem de partida.')); }; im.src = src;
    });
  }
  function gerar() {
    var txt = $('#ia-pedido').value.trim();
    if (!txt) { $('#ia-pedido').focus(); return; }
    ocupado = true; $('#ia-erro').hidden = true; desenhar();
    (base ? paraDataUrl(base).then(function (d) { base = d; }) : Promise.resolve()).then(function () { return pedir(txt); }).then(function (img) {
      tentativas.push({ img: img, pedido: txt }); escolhida = tentativas.length - 1; ocupado = false; $('#ia-pedido').value = ''; desenhar();
    }, function (e) { ocupado = false; $('#ia-erro').textContent = e.message; $('#ia-erro').hidden = false; desenhar(); });
  }

  function iniciar() {
    if (!$('#bt-ia')) return;
    $('#bt-ia').addEventListener('click', abrir);
    $('#ia-fechar').addEventListener('click', function () { if (ocupado && !confirm('Ainda está criando. Fechar mesmo assim?')) return; $('#ia-dlg').hidden = true; });
    $('#ia-gerar').addEventListener('click', gerar);
    $('#ia-pedido').addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) gerar(); });
    $('#ia-continuar').addEventListener('click', function () { base = tentativas[escolhida].img; desenhar(); $('#ia-pedido').focus(); });
    $('#ia-sem-base').addEventListener('click', function () { base = null; desenhar(); });
    $('#ia-usar').addEventListener('click', function () {
      var t = tentativas[escolhida]; if (!t) return;
      window.__usarFoto(t.img);
      if (window.__guardarFoto) window.__guardarFoto(t.img, 'IA: ' + t.pedido.slice(0, 60));
      $('#ia-dlg').hidden = true; window.__aviso('Imagem nova no slide. Ficou guardada em Suas fotos.');
    });
    $('#ia-chave-ok').addEventListener('click', function () {
      var v = $('#ia-chave').value.trim();
      if (!/^sk-[\w-]{20,}$/.test(v)) { $('#ia-chave-erro').hidden = false; return; }
      $('#ia-chave-ok').disabled = true;
      guardarChave(v).then(function () {
        $('#ia-chave').value = ''; $('#ia-chave-ok').disabled = false; $('#ia-chave-erro').hidden = true;
        $('#ia-sem-chave').hidden = true; $('#ia-corpo').hidden = false; desenhar(); window.__aviso('Chave guardada. Vale em todos os seus aparelhos.');
      }, function (e) { $('#ia-chave-ok').disabled = false; window.__aviso('Não guardou: ' + e.message, true); });
    });
  }
  window.MesaIA = { _guardarChave: guardarChave, _lerChave: lerChave };
  iniciar();
})();
