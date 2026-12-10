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
        nota: formato === '9:16' ? 'Tela cheia 9:16.' : 'Sai numa versão 9:16 própria, em tela cheia.' }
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
        l.innerHTML = '<input type="checkbox" value="' + o.v + '"' + (o.ok ? '' : ' disabled') + (o.ok && (op.marcar ? op.marcar.indexOf(o.v) >= 0 : i === primeiro) ? ' checked' : '') + '><span>' + E.esc(o.txt) + '<small>' + E.esc(o.nota) + '</small></span>';
        cx.appendChild(l);
      });
      $('#ig-legenda').value = op.legenda || '';
      var hora = $('#ig-hora'), radios = document.querySelectorAll('input[name=ig-q]');
      hora.value = op.quando ? op.quando.slice(0, 16) : '';
      $('#ig-sug').textContent = op.quando ? 'Sugerido: ' + op.quando.slice(8, 10) + '/' + op.quando.slice(5, 7) + ' às ' + op.quando.slice(11, 16).replace(':00', 'h').replace(':', 'h') : '';
      radios[op.quando ? 1 : 0].checked = true; hora.hidden = !op.quando;
      Array.prototype.forEach.call(radios, function (r) { r.onchange = function () { hora.hidden = radios[0].checked; conferir(); }; });
      hora.oninput = conferir;
      function agendado() { return radios[1].checked ? hora.value : ''; }
      function marcados() { return Array.prototype.map.call(cx.querySelectorAll('input:checked'), function (x) { return x.value; }); }
      function conferir() {
        var m = marcados(), leg = $('#ig-legenda').value, msg = '';
        if (!m.length) msg = 'Escolha onde publicar.';
        else if (leg.length > LIMITE) msg = 'A legenda passou de ' + LIMITE + ' caracteres.';
        else if (radios[1].checked && !hora.value) msg = 'Escolha o dia e a hora.';
        else if (radios[1].checked && new Date(hora.value) < new Date()) msg = 'Esse horário já passou.';
        var soStories = m.length === 1 && m[0] === 'stories';
        $('#ig-legenda').hidden = $('#ig-leg-lab').hidden = soStories; // story não tem legenda
        $('#ig-alerta').hidden = !msg; $('#ig-alerta').textContent = msg;
        $('#ig-ok').disabled = !!msg;
        var onde = m.map(function (x) { return NOMES[x]; }).join(' e ');
        $('#ig-ok').textContent = (radios[1].checked ? 'Agendar' : 'Publicar') + (onde ? ' no ' + onde : '');
      }
      cx.onchange = conferir; $('#ig-legenda').oninput = conferir; conferir();
      d.hidden = false;
      $('#ig-ok').onclick = function () { d.hidden = true; ok({ destinos: marcados(), legenda: $('#ig-legenda').value, quando: agendado() ? agendado() + ':00-03:00' : '' }); };
      $('#ig-cancelar').onclick = function () { d.hidden = true; falha(new Error('cancelado')); };
    });
  }

  /* ---------- enviar ---------- */
  function enviar(arquivos, escolha, progresso, arquivosStories) {
    var id = E.carimbo(), base = 'ig/' + id + '/', midias = [], midiasSt = [], cadeia = Promise.resolve();
    var todos = arquivos.map(function (a) { return [a, '']; }).concat((arquivosStories || []).map(function (a) { return [a, 's']; }));
    todos.forEach(function (par, k) {
      var arq = par[0], ext = /video/.test(arq.type) ? 'mp4' : 'jpg';
      var nome = base + par[1] + String(k + 1).padStart(2, '0') + '.' + ext, n = Math.ceil(arq.size / PARTE);
      var m = { arquivo: nome }; if (n > 1) m.partes = [];
      (par[1] ? midiasSt : midias).push(m);
      for (var i = 0; i < n; i++) (function (i) {
        var alvo = n > 1 ? nome + '.p' + (i + 1) : nome; if (n > 1) m.partes.push(alvo);
        cadeia = cadeia.then(function () {
          progresso(todos.length > 1 ? 'Enviando ' + (k + 1) + ' de ' + todos.length + '…' : n > 1 ? 'Enviando parte ' + (i + 1) + ' de ' + n + '…' : 'Enviando…');
          return E.b64DeBlob(arq.slice(i * PARTE, (i + 1) * PARTE)).then(function (b) {
            return E.tentar(function () { return E.gravar(alvo, b, 'Instagram ' + id + ': mídia', REPO, RAMO); });
          });
        });
      })(i);
    });
    if (escolha.capa) cadeia = cadeia.then(function () { // capa do Reels (Capas de Reel)
      progresso('Enviando a capa…');
      return E.b64DeBlob(escolha.capa).then(function (b) { return E.tentar(function () { return E.gravar(base + 'capa.jpg', b, 'Instagram ' + id + ': capa', REPO, RAMO); }); });
    });
    return cadeia.then(function () {
      progresso('Pedindo a publicação…');
      var pedido = { versao: 1, id: id, criadoEm: new Date().toISOString(), destinos: escolha.destinos, legenda: escolha.legenda, midias: midias };
      var sug = window.__sugestao || {}; if (sug.id) { pedido.postId = sug.id; if (sug.titulo) pedido.titulo = sug.titulo; }
      if (midiasSt.length) pedido.midiasStories = midiasSt;
      if (escolha.quando) pedido.quando = escolha.quando;
      if (escolha.capa) pedido.capa = base + 'capa.jpg';
      if (escolha.feed === false) pedido.feed = false;
      return E.gravar(base + 'pedido.json', E.b64DeTexto(JSON.stringify(pedido, null, 1)), 'Instagram ' + id + ': pedido', REPO, RAMO);
    }).then(function () { guardar({ id: id, postId: (window.__sugestao || {}).id || '', destinos: escolha.destinos, n: arquivos.length, video: /video/.test(arquivos[0].type), quando: escolha.quando || '' }); return id; });
  }

  function publicar(arquivos, opcoes, resumo, legenda, botao, extraStories, marcar) {
    var txt = botao && botao.textContent, sug = window.__sugestao || {}, escolhida;
    return perguntar({ opcoes: opcoes, resumo: resumo, legenda: legenda, marcar: marcar || sug.destinos, quando: sug.quando }).then(function (escolha) {
      escolhida = escolha;
      return E.pedirSenha().then(function () {
        if (botao) botao.disabled = true;
        var st = extraStories && escolha.destinos.indexOf('stories') >= 0 ? extraStories() : Promise.resolve(null);
        return st.then(function (arqSt) { return enviar(arquivos, escolha, function (m) { if (botao) botao.textContent = m; }, arqSt); });
      });
    }).then(function () {
      if (botao) { botao.disabled = false; botao.textContent = txt; }
      aviso(escolhida.quando ? 'Agendado. Sai no horário marcado.' : 'Enviado. Entra no Instagram em poucos minutos.');
      atualizar();
      if (window.MesaFila) window.MesaFila.carregar(true).catch(function () {});
    }, function (e) {
      if (botao) { botao.disabled = false; botao.textContent = txt; }
      if (e && e.message !== 'cancelado') aviso('Não publicou: ' + e.message, true);
    });
  }

  /* Prova do Feed / do Reel: a escolha (destinos, legenda, horário, capa) já foi conferida na tela de revisão */
  function enviarConferido(arquivos, escolha, extraStories, progresso) {
    return E.pedirSenha().then(function () {
      var st = extraStories && escolha.destinos.indexOf('stories') >= 0 ? extraStories() : Promise.resolve(null);
      return st.then(function (arqSt) { return enviar(arquivos, escolha, progresso || function () {}, arqSt); });
    }).then(function (id) {
      aviso(escolha.quando ? 'Agendado. Sai no horário marcado.' : 'Enviado. Entra no Instagram em poucos minutos.');
      atualizar();
      if (window.MesaFila) window.MesaFila.carregar(true).catch(function () {});
      return id;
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
      var st = formato === '9:16' ? null : function () { return window.__gerarArquivos('9:16'); }; // Stories ganha versão própria em tela cheia
      return publicar(arqs, opcoesImagens(formato, n), n + (n > 1 ? ' imagens' : ' imagem') + ', formato ' + formato + '.', post.legenda || '', b, st, window.__destinos && window.__destinos());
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
  var ESTADOS = { agendado: 'Agendado', 'na-fila': 'Na fila', enviando: 'Publicando', publicado: 'No ar', erro: 'Não publicou' };
  var cache = {}, tPoll = null;
  function desenhar() {
    var el = $('#ig-lista'), l = lista();
    if (!l.length) { el.innerHTML = '<p class="nota">Nada publicado pelo gerencial ainda.</p>'; return; }
    el.innerHTML = '';
    l.forEach(function (it) {
      var s = cache[it.id] || {}, est = s.estado || 'na-fila';
      if (est === 'na-fila' && it.quando && new Date(it.quando) > new Date()) est = 'agendado';
      var quando = it.id.replace(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2}).*/, '$3/$2 às $4h$5');
      var oque = (it.video ? 'Vídeo' : it.n > 1 ? it.n + ' imagens' : 'Imagem') + ' em ' + it.destinos.map(function (d) { return NOMES[d] || d; }).join(' e ');
      var links = (s.publicados || []).filter(function (p) { return p.link; }).map(function (p) {
        return '<a href="' + E.esc(p.link) + '" target="_blank" rel="noopener">Ver ' + E.esc(p.destino) + '</a>';
      }).join(' · ');
      var d = document.createElement('div'); d.className = 'ed-item';
      d.innerHTML = '<div class="ed-cab"><b>' + E.esc(oque) + '</b><span class="ed-est ' + (est === 'publicado' ? 'pronto' : est) + '">' + (ESTADOS[est] || est) + '</span></div>' +
        '<p class="nota">' + (est === 'agendado' ? 'Sai em ' + it.quando.slice(8, 10) + '/' + it.quando.slice(5, 7) + ' às ' + it.quando.slice(11, 16) : 'Enviado em ' + quando) + (links ? ' · ' + links : '') + '</p>' +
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
    $('#ig-post').addEventListener('click', function () { if (window.MesaProva) window.MesaProva.abrirPost(); else publicarPost(); });
    $('#ig-atualizar').addEventListener('click', function () { E.pedirSenha().then(atualizar, function () {}); });
    desenhar();
  }
  window.MesaInstagram = { lista: lista, estado: function (id) { return (cache[id] || {}).estado; }, iniciar: iniciar, publicarVideo: publicarVideo, publicarPost: publicarPost, enviarConferido: enviarConferido, atualizar: atualizar, _opcoesImagens: opcoesImagens, _opcoesVideo: opcoesVideo };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
