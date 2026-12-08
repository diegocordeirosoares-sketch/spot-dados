/* Publicar no Instagram: o gerencial grava a mídia e o pedido em ig/<id>/ do spot-dados;
   o GitHub Actions (publicar-instagram.yml) publica pela API oficial e grava o resultado.
   Destinos: feed (post ou carrossel), Reels e Stories. Usa a mesma senha do gerencial. */
(function () {
  'use strict';
  var E = window.MesaEdicao;
  var REPO = 'spot-dados'; // o Instagram busca a mídia no site, que sai deste repositório
  var RAMO = (location.search.match(/ramo=([\w\/.-]+)/) || [])[1] || 'main';
  var PARTE = 7 * 1048576, LISTA = 'mesa-ig-v1', LIMITE = 2200;
  var $ = function (s) { return document.querySelector(s); };
  var aviso = function (t, e) { window.__aviso && window.__aviso(t, e); };

  /* ---------- regras de cada formato ---------- */
  var NOMES = { feed: 'Feed', reels: 'Reels', stories: 'Stories' };
  function opcoesImagens(formato, n) {
    var feedOk = formato !== '9:16';
    return [
      { v: 'feed', txt: n > 1 ? 'Feed (carrossel de ' + n + ')' : 'Feed (post)', ok: feedOk,
        nota: feedOk ? (formato === '1:1' ? 'Quadrado 1:1.' : 'Retrato 4:5, o maior espaço no feed.') : 'O feed não aceita imagem 9:16. Troque o formato para 4:5 ou 1:1.' },
      { v: 'stories', txt: 'Stories' + (n > 1 ? ' (' + n + ' stories, um por slide)' : ''), ok: true,
        nota: formato === '9:16' ? 'Tela cheia 9:16.' : 'Fica com faixas em cima e embaixo. Para tela cheia, use 9:16.' }
    ];
  }
  function opcoesVideo(formato) {
    var nota = { '9:16': 'Em pé, tela cheia.', '4:5': 'Retrato: no Reels aparece com faixas.', '1:1': 'Quadrado: no Reels aparece com faixas.', '16:9': 'Deitado: no Reels e no Stories aparece com faixas.' }[formato] || '';
    return [
      { v: 'reels', txt: 'Reels (aparece também no feed)', ok: true, nota: nota },
      { v: 'stories', txt: 'Stories', ok: true, nota: formato === '9:16' ? 'Tela cheia. Vídeo de até 60 segundos.' : 'Fica com faixas. Vídeo de até 60 segundos.' }
    ];
  }

  /* ---------- janela de confirmação ---------- */
  function perguntar(op) {
    return new Promise(function (ok, falha) {
      var d = $('#ig-dlg');
      $('#ig-resumo').textContent = op.resumo;
      var cx = $('#ig-destinos'); cx.innerHTML = '';
      var primeiro = op.opcoes.findIndex(function (o) { return o.ok; });
      op.opcoes.forEach(function (o, i) {
        var l = document.createElement('label'); l.className = 'ig-op' + (o.ok ? '' : ' off');
        l.innerHTML = '<input type="checkbox" value="' + o.v + '"' + (o.ok ? '' : ' disabled') + (o.ok && i === primeiro ? ' checked' : '') + '><span>' + E.esc(o.txt) + '<small>' + E.esc(o.nota) + '</small></span>';
        cx.appendChild(l);
      });
      $('#ig-legenda').value = op.legenda || '';
      function marcados() { return Array.prototype.map.call(cx.querySelectorAll('input:checked'), function (x) { return x.value; }); }
      function conferir() {
        var m = marcados(), leg = $('#ig-legenda').value, msg = '';
        if (!m.length) msg = 'Escolha onde publicar.';
        else if (leg.length > LIMITE) msg = 'A legenda passou de ' + LIMITE + ' caracteres.';
        var soStories = m.length === 1 && m[0] === 'stories';
        $('#ig-legenda').hidden = $('#ig-leg-lab').hidden = soStories; // story não tem legenda
        $('#ig-alerta').hidden = !msg; $('#ig-alerta').textContent = msg;
        $('#ig-ok').disabled = !!msg;
      }
      cx.onchange = conferir; $('#ig-legenda').oninput = conferir; conferir();
      d.hidden = false;
      $('#ig-ok').onclick = function () { d.hidden = true; ok({ destinos: marcados(), legenda: $('#ig-legenda').value }); };
      $('#ig-cancelar').onclick = function () { d.hidden = true; falha(new Error('cancelado')); };
    });
  }

  /* ---------- enviar ---------- */
  function enviar(arquivos, escolha, progresso) {
    var id = E.carimbo(), base = 'ig/' + id + '/', midias = [], cadeia = Promise.resolve();
    arquivos.forEach(function (arq, k) {
      var ext = /video/.test(arq.type) ? 'mp4' : 'jpg';
      var nome = base + String(k + 1).padStart(2, '0') + '.' + ext, n = Math.ceil(arq.size / PARTE);
      var m = { arquivo: nome }; if (n > 1) m.partes = [];
      midias.push(m);
      for (var i = 0; i < n; i++) (function (i) {
        var alvo = n > 1 ? nome + '.p' + (i + 1) : nome; if (n > 1) m.partes.push(alvo);
        cadeia = cadeia.then(function () {
          progresso(arquivos.length > 1 ? 'Enviando ' + (k + 1) + ' de ' + arquivos.length + '…' : n > 1 ? 'Enviando parte ' + (i + 1) + ' de ' + n + '…' : 'Enviando…');
          return E.b64DeBlob(arq.slice(i * PARTE, (i + 1) * PARTE)).then(function (b) {
            return E.tentar(function () { return E.gravar(alvo, b, 'Instagram ' + id + ': mídia', REPO, RAMO); });
          });
        });
      })(i);
    });
    return cadeia.then(function () {
      progresso('Pedindo a publicação…');
      var pedido = { versao: 1, id: id, criadoEm: new Date().toISOString(), destinos: escolha.destinos, legenda: escolha.legenda, midias: midias };
      return E.gravar(base + 'pedido.json', E.b64DeTexto(JSON.stringify(pedido, null, 1)), 'Instagram ' + id + ': pedido', REPO, RAMO);
    }).then(function () { guardar({ id: id, destinos: escolha.destinos, n: arquivos.length, video: /video/.test(arquivos[0].type) }); return id; });
  }

  function publicar(arquivos, opcoes, resumo, legenda, botao) {
    var txt = botao && botao.textContent;
    return perguntar({ opcoes: opcoes, resumo: resumo, legenda: legenda }).then(function (escolha) {
      return E.pedirSenha().then(function () {
        if (botao) botao.disabled = true;
        return enviar(arquivos, escolha, function (m) { if (botao) botao.textContent = m; });
      });
    }).then(function () {
      if (botao) { botao.disabled = false; botao.textContent = txt; }
      aviso('Enviado. Entra no Instagram em poucos minutos.');
      atualizar();
    }, function (e) {
      if (botao) { botao.disabled = false; botao.textContent = txt; }
      if (e && e.message !== 'cancelado') aviso('Não publicou: ' + e.message, true);
    });
  }

  /* carrossel, post único ou story feitos no editor */
  function publicarPost() {
    var post = window.__post && window.__post();
    if (!post) return;
    var formato = post.cfg.formato || '4:5', b = $('#ig-post');
    b.disabled = true;
    window.__gerarArquivos().then(function (arqs) {
      b.disabled = false;
      var n = arqs.length;
      return publicar(arqs, opcoesImagens(formato, n), n + (n > 1 ? ' imagens' : ' imagem') + ', formato ' + formato + '.', post.legenda || '', b);
    }, function () { b.disabled = false; });
  }

  /* vídeo já pronto (editado no GitHub ou gerado no celular) */
  function publicarVideo(blob, formato, legenda) {
    var tipo = blob.type || 'video/mp4';
    if (!/mp4/.test(tipo)) { aviso('Este aparelho gerou o vídeo em ' + tipo.split(';')[0] + ', que o Instagram não aceita. Use "Enviar para editar".', true); return Promise.resolve(); }
    var arq = new File([blob], 'video.mp4', { type: 'video/mp4' });
    return publicar([arq], opcoesVideo(formato), 'Vídeo ' + formato + ', ' + (arq.size / 1048576).toFixed(1).replace('.', ',') + ' MB.', legenda, null);
  }

  /* ---------- acompanhar ---------- */
  function lista() { try { return JSON.parse(localStorage.getItem(LISTA)) || []; } catch (e) { return []; } }
  function guardar(item) { var l = lista().filter(function (x) { return x.id !== item.id; }); l.unshift(item); try { localStorage.setItem(LISTA, JSON.stringify(l.slice(0, 15))); } catch (e) {} }
  var ESTADOS = { 'na-fila': 'Na fila', enviando: 'Publicando', publicado: 'No ar', erro: 'Não publicou' };
  var cache = {}, tPoll = null;
  function desenhar() {
    var el = $('#ig-lista'), l = lista();
    if (!l.length) { el.innerHTML = '<p class="nota">Nada publicado pelo gerencial ainda.</p>'; return; }
    el.innerHTML = '';
    l.forEach(function (it) {
      var s = cache[it.id] || {}, est = s.estado || 'na-fila';
      var quando = it.id.replace(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2}).*/, '$3/$2 às $4h$5');
      var oque = (it.video ? 'Vídeo' : it.n > 1 ? it.n + ' imagens' : 'Imagem') + ' em ' + it.destinos.map(function (d) { return NOMES[d] || d; }).join(' e ');
      var links = (s.publicados || []).filter(function (p) { return p.link; }).map(function (p) {
        return '<a href="' + E.esc(p.link) + '" target="_blank" rel="noopener">Ver ' + E.esc(p.destino) + '</a>';
      }).join(' · ');
      var d = document.createElement('div'); d.className = 'ed-item';
      d.innerHTML = '<div class="ed-cab"><b>' + E.esc(oque) + '</b><span class="ed-est ' + (est === 'publicado' ? 'pronto' : est) + '">' + (ESTADOS[est] || est) + '</span></div>' +
        '<p class="nota">' + quando + (links ? ' · ' + links : '') + '</p>' +
        (est === 'erro' ? '<p class="nota">' + E.esc(s.erro || '') + '</p>' : '');
      el.appendChild(d);
    });
  }
  function atualizar() {
    clearTimeout(tPoll);
    return Promise.all(lista().map(function (it) {
      if (cache[it.id] && /publicado|erro/.test(cache[it.id].estado)) return null;
      return E.lerJSON('ig/' + it.id + '/status.json', REPO, RAMO).then(function (s) { cache[it.id] = s || { estado: 'na-fila' }; }).catch(function () {});
    })).then(function () {
      desenhar();
      if (lista().some(function (it) { return !/publicado|erro/.test((cache[it.id] || {}).estado || ''); })) tPoll = setTimeout(atualizar, 20000);
    });
  }

  function iniciar() {
    $('#ig-post').addEventListener('click', publicarPost);
    $('#ig-atualizar').addEventListener('click', function () { E.pedirSenha().then(atualizar, function () {}); });
    desenhar();
  }
  window.MesaInstagram = { iniciar: iniciar, publicarVideo: publicarVideo, atualizar: atualizar, _opcoesImagens: opcoesImagens, _opcoesVideo: opcoesVideo };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
