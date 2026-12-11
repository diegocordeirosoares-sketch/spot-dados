/* Capas de Reel (10/12, especificação do GPT, telas 12 e 13): três direções para o assunto real do vídeo.
   Arquivo mestre 1080 x 1920. Recortes simulados: grade 3:4 entre y=240 e y=1680, Feed 4:5 entre y=285 e y=1635.
   Mudar uma opção não mexe nas outras. A escolhida fica neste aparelho (mesa-capa-<id>) e no GitHub privado
   (spot-edicao/semana/capas/<id>.jpg); a Prova do Reel manda junto com o vídeo. */
(function () {
  'use strict';
  var E = window.MesaEdicao, esc = E.esc, REPO = 'spot-edicao';
  var $ = function (s) { return document.querySelector(s); };
  var W = 1080, H = 1920, CORTES = { grade: [240, 1680], feed: [285, 1635] };
  var NAV = '#0B1320', ACO = '#1F3A5F', DEST = '#FFB703';
  var OPC = [
    { k: 'a', nome: 'Retrato e pergunta', selo: 'Primeiro teste', y: 1330 },
    { k: 'b', nome: 'Cena e contraste', selo: 'Alternativa B', y: 470 },
    { k: 'c', nome: 'Capa editorial', selo: 'Alternativa C', y: 1250 }
  ];
  var sel = null, vista = 'reel', ativa = 'a', ops = {}, videos = {}, fav = {};

  function quebrar(ctx, t, larg) {
    var pal = String(t || '').split(/\s+/), l = [], at = '';
    pal.forEach(function (p) { var x = at ? at + ' ' + p : p; if (ctx.measureText(x).width > larg && at) { l.push(at); at = p; } else at = x; });
    if (at) l.push(at); return l;
  }
  // quadro do vídeo montado: o topo (caixa com o texto na tela) e a faixa de baixo ficam de fora, para a capa não repetir o título
  var RECORTE = [0.33, 0.70];
  function cobrir(ctx, img, x, y, w, h) {
    var iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height; if (!iw || !ih) return;
    var sy = 0, sh = ih; if (img.doVideo) { sy = Math.round(ih * RECORTE[0]); sh = Math.round(ih * (RECORTE[1] - RECORTE[0])); }
    var k = Math.max(w / iw, h / sh), dw = iw * k, dh = sh * k;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.drawImage(img, 0, sy, iw, sh, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); ctx.restore();
  }
  function rodape(ctx, cor) {
    ctx.font = '500 30px Inter'; ctx.fillStyle = cor; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Diego Cordeiro', 80, 1800); var t = 'Mesa de Câmbio'; ctx.fillText(t, W - 80 - ctx.measureText(t).width, 1800);
  }
  function desenhar(c, k, o, img) {
    var ctx = c.getContext('2d'); c.width = W; c.height = H; ctx.textBaseline = 'alphabetic';
    var rot = 'Quanto vale um dólar';
    if (k === 'a') {
      ctx.fillStyle = NAV; ctx.fillRect(0, 0, W, H); if (img) cobrir(ctx, img, 0, 0, W, img.doVideo ? 1240 : H);
      var g = ctx.createLinearGradient(0, 780, 0, 1236); g.addColorStop(0, 'rgba(11,19,32,0)'); g.addColorStop(1, 'rgba(11,19,32,1)');
      ctx.fillStyle = g; ctx.fillRect(0, 780, W, 460); ctx.fillStyle = NAV; ctx.fillRect(0, 1236, W, H - 1236);
      ctx.font = '400 92px "Source Serif"'; var l = quebrar(ctx, o.titulo, W - 160), y = o.y;
      ctx.fillStyle = DEST; ctx.fillRect(80, y - 113, 36, 3); ctx.font = '500 30px Inter'; ctx.fillStyle = '#E6EAF0'; ctx.fillText(rot, 130, y - 101);
      ctx.font = '400 92px "Source Serif"'; ctx.fillStyle = '#fff'; l.forEach(function (s, i) { ctx.fillText(s, 80, y + i * 108); });
      rodape(ctx, 'rgba(255,255,255,.82)');
    } else if (k === 'b') { // a cena inteira, escurecida em cima onde fica o título; sem faixa dividindo a tela
      ctx.fillStyle = NAV; ctx.fillRect(0, 0, W, H); if (img) cobrir(ctx, img, 0, 0, W, H);
      ctx.font = '600 96px Inter'; var lb = quebrar(ctx, o.titulo, W - 160), fimT = o.y + 30 + lb.length * 110;
      var gb = ctx.createLinearGradient(0, 0, 0, fimT + 380); gb.addColorStop(0, 'rgba(11,19,32,.94)'); gb.addColorStop(Math.max(0.05, (fimT - 60) / (fimT + 380)), 'rgba(11,19,32,.86)'); gb.addColorStop(1, 'rgba(11,19,32,0)');
      ctx.fillStyle = gb; ctx.fillRect(0, 0, W, fimT + 380);
      var gp = ctx.createLinearGradient(0, 1560, 0, H); gp.addColorStop(0, 'rgba(11,19,32,0)'); gp.addColorStop(1, 'rgba(11,19,32,.85)'); ctx.fillStyle = gp; ctx.fillRect(0, 1560, W, H - 1560);
      ctx.font = '500 30px Inter'; ctx.fillStyle = DEST; ctx.fillText(rot, 80, o.y - 86);
      ctx.font = '600 96px Inter'; ctx.fillStyle = '#fff'; lb.forEach(function (s, i) { ctx.fillText(s, 80, o.y + 30 + i * 110); });
      rodape(ctx, '#fff');
    } else { // editorial: foto de ponta a ponta em cima, título em serifa no papel, sem moldura nem faixas
      var PAPEL = '#F7F5F2', base = Math.max(620, Math.min(1300, o.y - 200));
      ctx.fillStyle = PAPEL; ctx.fillRect(0, 0, W, H); if (img) cobrir(ctx, img, 0, 0, W, base); else { ctx.fillStyle = '#DCE2EA'; ctx.fillRect(0, 0, W, base); }
      var gc = ctx.createLinearGradient(0, base - 220, 0, base); gc.addColorStop(0, 'rgba(247,245,242,0)'); gc.addColorStop(1, 'rgba(247,245,242,1)'); ctx.fillStyle = gc; ctx.fillRect(0, base - 220, W, 220);
      ctx.font = '500 30px Inter'; ctx.fillStyle = '#385C85'; ctx.fillText(rot, 80, o.y - 100);
      ctx.font = '400 94px "Source Serif"'; var lc = quebrar(ctx, o.titulo, W - 160); ctx.fillStyle = NAV; lc.forEach(function (s, i) { ctx.fillText(s, 80, o.y + i * 110); });
      ctx.fillStyle = 'rgba(11,19,32,.18)'; ctx.fillRect(80, 1740, W - 160, 1);
      ctx.font = '500 30px Inter'; ctx.fillStyle = '#4A515C'; ctx.fillText('Diego Cordeiro', 80, 1800); var t = 'Mesa de Câmbio'; ctx.fillText(t, W - 80 - ctx.measureText(t).width, 1800);
    }
  }

  /* ---------- vídeo e quadro ---------- */
  function lista() {
    return (window.__itens ? window.__itens() : []).filter(function (x) { return x.v && x.v.arquivo; });
  }
  function tituloDe(v) { return String((v.tela && v.tela.topo) || v.titulo.replace(/^Vídeo [^:]*: /, '').replace(/^./, function (c) { return c.toUpperCase(); })).replace(/\*/g, '').replace(/\s+/g, ' ').trim(); }
  function videoDe(v) {
    if (videos[v.id]) return videos[v.id];
    videos[v.id] = E.pedirSenha().then(function () { return E.lerArquivo(v.arquivo, REPO, 'main'); }).then(function (b) {
      var url = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })), el = document.createElement('video');
      el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = url;
      return new Promise(function (ok, falha) { el.onloadeddata = function () { ok(el); }; el.onerror = function () { falha(new Error('o vídeo não abriu')); }; });
    });
    videos[v.id].catch(function () { delete videos[v.id]; });
    return videos[v.id];
  }
  var fila = Promise.resolve();
  function quadro(el, t) { // um quadro por vez: o mesmo vídeo não pode buscar dois pontos ao mesmo tempo
    var r = fila.then(function () { return quadro1(el, t); }); fila = r.catch(function () {}); return r;
  }
  function quadro1(el, t) {
    return new Promise(function (ok) {
      var fim = function () { var c = document.createElement('canvas'); c.width = el.videoWidth; c.height = el.videoHeight; c.getContext('2d').drawImage(el, 0, 0); c.doVideo = true; ok(c); };
      if (Math.abs(el.currentTime - t) < 0.05 && el.readyState >= 2) return fim();
      el.onseeked = function () { el.onseeked = null; fim(); }; el.currentTime = Math.min(t, Math.max(0, (el.duration || 1) - 0.1));
    });
  }

  /* ---------- tela ---------- */
  function montar() {
    if ($('#sec-capas')) return;
    var s = document.createElement('section'); s.id = 'sec-capas'; s.className = 'pl-sec'; s.setAttribute('aria-label', 'Capas de Reel');
    s.innerHTML = '<div class="cp-barra"><select id="cp-video" aria-label="Vídeo"></select><div class="seg cp-vistas" id="cp-vistas"><button type="button" data-v="reel" class="sel">Reel 9:16</button><button type="button" data-v="grade">Grade 3:4</button><button type="button" data-v="feed">Feed 4:5</button></div><button type="button" class="bt-az" id="cp-usar">Usar esta capa</button></div>' +
      '<div class="cp-corpo"><div class="cp-opcoes" id="cp-opcoes"></div>' +
      '<aside class="cartao cp-aj"><div class="pv-l1"><b>Ajustes</b><span class="pl-qt" id="cp-qual"></span></div>' +
        '<label class="pv-lab" for="cp-titulo">Título da capa</label><textarea id="cp-titulo" rows="3"></textarea>' +
        '<label class="pv-lab" for="cp-y">Posição do título</label><input type="range" id="cp-y" min="330" max="1500" step="10">' +
        '<label class="pv-lab" for="cp-t">Quadro do vídeo <small id="cp-tt"></small></label><input type="range" id="cp-t" min="0" max="10" step="0.1">' +
        '<div class="cp-bts"><label class="mini-bt" for="cp-foto">Trocar imagem</label><input type="file" id="cp-foto" accept="image/*" hidden><button type="button" class="mini-bt" id="cp-quadro">Usar quadro do vídeo</button></div>' +
        '<div class="cp-bts"><button type="button" class="mini-bt" id="cp-png">Baixar PNG</button><button type="button" class="mini-bt" id="cp-rest">Restaurar</button></div>' +
        '<p class="nota" id="cp-st"></p></aside></div>' +
      '<p class="cp-nota"><b>Por que testar o retrato primeiro?</b> O rosto mostra quem explica e a pergunta nomeia a dúvida. Ainda não há medição de cliques em capa: é uma hipótese editorial, sem vencedora. Depois de alguns Reels, os resultados dizem qual direção funciona melhor.</p>';
    $('#sec-modelos').parentNode.insertBefore(s, $('#sec-modelos'));
    Array.prototype.forEach.call($('#cp-vistas').querySelectorAll('button'), function (b) { b.onclick = function () { vista = b.dataset.v; Array.prototype.forEach.call($('#cp-vistas').querySelectorAll('button'), function (x) { x.classList.toggle('sel', x === b); }); desenharTudo(); }; });
    $('#cp-video').onchange = function () { escolher(this.value); };
    $('#cp-titulo').oninput = function () { ops[ativa].titulo = this.value; desenharUma(ativa); };
    $('#cp-y').oninput = function () { ops[ativa].y = Number(this.value); desenharUma(ativa); };
    $('#cp-t').oninput = function () { var o = ops[ativa]; o.t = Number(this.value); $('#cp-tt').textContent = o.t.toFixed(1).replace('.', ',') + ' s'; o.foto = null; carregarQuadro(ativa); };
    $('#cp-quadro').onclick = function () { ops[ativa].foto = null; carregarQuadro(ativa); };
    $('#cp-foto').onchange = function (e) {
      var f = e.target.files[0]; e.target.value = ''; if (!f) return;
      var im = new Image(); im.onload = function () { ops[ativa].foto = im; ops[ativa].img = im; desenharUma(ativa); }; im.src = URL.createObjectURL(f);
    };
    $('#cp-png').onclick = function () { var c = document.createElement('canvas'); desenhar(c, ativa, ops[ativa], ops[ativa].img); c.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'capa-' + sel.id + '-' + ativa + '.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png'); };
    $('#cp-rest').onclick = function () { var o0 = OPC.filter(function (x) { return x.k === ativa; })[0]; ops[ativa] = { titulo: tituloDe(sel), y: o0.y, t: ops[ativa].t, img: ops[ativa].img }; painel(); desenharUma(ativa); };
    $('#cp-usar').onclick = usar;
  }
  function desenharUma(k) {
    var card = document.querySelector('.cp-op[data-k="' + k + '"]'); if (!card) return;
    var c = card.querySelector('canvas'); desenhar(c, k, ops[k], ops[k].img);
  }
  function desenharTudo() {
    var el = $('#cp-opcoes'); el.innerHTML = '';
    OPC.forEach(function (o) {
      var d = document.createElement('div'); d.className = 'cartao cp-op' + (o.k === ativa ? ' sel' : ''); d.dataset.k = o.k;
      d.innerHTML = '<div class="md-topo"><span class="cp-selo' + (o.k === 'a' ? ' prim' : '') + '">' + o.selo + '</span><button type="button" class="md-fav' + (fav[o.k] ? ' on' : '') + '" aria-label="Favoritar"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></div>' +
        '<div class="cp-quadro v-' + vista + '"><canvas></canvas>' + (vista !== 'reel' ? '<i class="cp-fora t" style="height:' + (CORTES[vista][0] / H * 100) + '%"></i><i class="cp-fora b" style="height:' + ((H - CORTES[vista][1]) / H * 100) + '%"></i>' : '') + '</div>' +
        '<label class="cp-esc"><input type="radio" name="cp-esc"' + (o.k === ativa ? ' checked' : '') + '>' + o.nome + '</label>';
      d.onclick = function (e) { if (e.target.closest('.md-fav')) return; ativa = o.k; Array.prototype.forEach.call(el.querySelectorAll('.cp-op'), function (x) { x.classList.toggle('sel', x === d); x.querySelector('input').checked = x === d; }); painel(); };
      d.querySelector('.md-fav').onclick = function () { fav[o.k] = !fav[o.k]; this.classList.toggle('on', fav[o.k]); };
      el.appendChild(d); desenharUma(o.k);
    });
  }
  function painel() {
    var o = ops[ativa]; if (!o) return;
    $('#cp-qual').textContent = 'Opção ' + ativa.toUpperCase(); $('#cp-titulo').value = o.titulo; $('#cp-y').value = o.y;
    $('#cp-t').value = o.t || 0; $('#cp-tt').textContent = (o.t || 0).toFixed(1).replace('.', ',') + ' s';
  }
  function carregarQuadro(k) {
    videoDe(sel).then(function (el) {
      $('#cp-t').max = Math.max(0.5, (el.duration || 10) - 0.2).toFixed(1);
      return quadro(el, ops[k].t || 0).then(function (c) { if (!ops[k].foto) { ops[k].img = c; desenharUma(k); } });
    }).catch(function (e) { if (e && e.message !== 'cancelado') $('#cp-st').textContent = 'Não abriu o vídeo: ' + e.message; });
  }
  function escolher(id) {
    sel = lista().map(function (x) { return x.v; }).filter(function (v) { return v.id === id; })[0]; if (!sel) return;
    ops = {}; OPC.forEach(function (o) { ops[o.k] = { titulo: tituloDe(sel), y: o.y, t: 1, img: null }; });
    ativa = 'a'; desenharTudo(); painel();
    $('#cp-st').textContent = window.__capaDoVideo && window.__capaDoVideo(sel.id) ? 'Este vídeo já tem uma capa escolhida. Usar outra substitui.' : '';
    OPC.forEach(function (o) { carregarQuadro(o.k); });
  }
  function usar() {
    if (!sel) return;
    var c = document.createElement('canvas'); desenhar(c, ativa, ops[ativa], ops[ativa].img);
    var url = c.toDataURL('image/jpeg', 0.9), b = $('#cp-usar');
    try { localStorage.setItem('mesa-capa-' + sel.id, url); } catch (e) { return window.__aviso('Não coube no aparelho. Baixe o PNG.', true); }
    b.disabled = true;
    E.pedirSenha().then(function () {
      var caminho = 'semana/capas/' + sel.id + '.jpg';
      return E.gh('/contents/' + caminho + '?ref=main', { repo: REPO, pode404: true }).then(function (r) {
        var body = { message: 'Capa do Reel ' + sel.id + ' (opção ' + ativa.toUpperCase() + ')', content: url.split(',')[1], branch: 'main' }; if (r && r.sha) body.sha = r.sha;
        return E.gh('/contents/' + caminho, { method: 'PUT', repo: REPO, body: body });
      });
    }).then(function () {
      b.disabled = false; $('#cp-st').textContent = 'Capa escolhida: ' + OPC.filter(function (o) { return o.k === ativa; })[0].nome + '. Ela vai junto na Prova do Reel.';
      window.__aviso('Capa guardada. Vai junto quando você agendar o Reel.');
    }, function (e) { b.disabled = false; $('#cp-st').textContent = 'Guardada neste aparelho. No GitHub não gravou: ' + (e && e.message); });
  }
  function abrir() {
    montar();
    var l = lista(), s = $('#cp-video');
    if (!l.length) { s.innerHTML = ''; $('#cp-opcoes').innerHTML = '<p class="pl-vazio">Nenhum vídeo pronto ainda. Os vídeos montados aparecem aqui para escolher a capa.</p>'; return; }
    var atual = sel && l.some(function (x) { return x.v.id === sel.id; }) ? sel.id : (location.hash.split('/')[1] || l.filter(function (x) { return new Date(x.q) > new Date(); }).concat(l)[0].v.id);
    s.innerHTML = l.map(function (x) { return '<option value="' + esc(x.v.id) + '"' + (x.v.id === atual ? ' selected' : '') + '>' + esc(tituloDe(x.v) + ' · ' + window.__quandoTxt(x.q)) + '</option>'; }).join('');
    if (!sel || sel.id !== atual) escolher(atual); else desenharTudo();
  }
  // capa guardada em outro aparelho: traz do GitHub privado quando faltar aqui
  window.__buscarCapa = function (id) {
    if (window.__capaDoVideo(id)) return Promise.resolve(window.__capaDoVideo(id));
    return E.gh('/contents/semana/capas/' + id + '.jpg?ref=main', { repo: REPO, pode404: true, cru: true }).then(function (b) {
      if (!b) return ''; return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { var u = String(r.result).replace(/^data:[^;]*;/, 'data:image/jpeg;'); try { localStorage.setItem('mesa-capa-' + id, u); } catch (e) {} ok(u); }; r.readAsDataURL(b); });
    }).catch(function () { return ''; });
  };
  window.MesaCapas = { abrir: abrir, desenhar: desenhar };
})();
