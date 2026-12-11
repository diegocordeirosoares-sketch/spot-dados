/* Fila do Instagram vista do servidor: lê ig/<id>/pedido.json e status.json do spot-dados,
   assim o que foi agendado aparece em qualquer aparelho. Também cancela (sem apagar),
   devolve para a fila, acusa repetidos e guarda o "Publicado por mim" (spot-edicao/semana/manual.json). */
(function () {
  'use strict';
  var E = window.MesaEdicao, REPO = 'spot-dados', PRIV = 'spot-edicao', MANUAL = 'semana/manual.json', APROV = 'semana/aprovados.json', RECUS = 'semana/recusados.json';
  var RAMO = (location.search.match(/ramo=([\w\/.-]+)/) || [])[1] || 'main';
  var NOMES = { feed: 'Feed', reels: 'Reels', stories: 'Stories' };
  var itens = [], manual = {}, aprovados = {}, recusados = {}, carregado = false, carregando = null;

  function dataDoId(id) { var m = String(id).match(/^(\d{4})(\d{2})(\d{2})/); return m ? new Date(m[1] + '-' + m[2] + '-' + m[3] + 'T12:00:00-03:00') : null; }
  function tituloDe(p) {
    if (p.titulo) return p.titulo;
    var d = window.__dadosSemana && window.__dadosSemana(), x = d && p.postId ? (d.posts || []).concat(d.videos || []).filter(function (y) { return y.id === p.postId; })[0] : null;
    if (x) return x.titulo;
    var l = String(p.legenda || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean)[0] || '';
    return l ? (l.length > 70 ? l.slice(0, 68) + '…' : l) : (p.video ? 'Vídeo' : 'Post') + ' do gerencial';
  }
  function situacao(it) { // agendado | publicando | publicado | erro | cancelado
    var e = it.status.estado || 'na-fila';
    if (e === 'na-fila') return it.quando && new Date(it.quando) > new Date() ? 'agendado' : 'publicando';
    if (e === 'enviando') return 'publicando';
    return e;
  }
  function marcarRepetidos() {
    var vivos = itens.filter(function (it) { return /agendado|publicando/.test(it.sit); });
    itens.forEach(function (it) { it.repetido = ''; });
    vivos.forEach(function (it) {
      var chave = it.postId || it.titulo;
      var outros = itens.filter(function (o) { return o !== it && (o.postId || o.titulo) === chave; });
      if (outros.some(function (o) { return o.sit === 'publicado'; })) it.repetido = 'Este post já saiu';
      else if (outros.some(function (o) { return /agendado|publicando/.test(o.sit) && o.id < it.id; })) it.repetido = 'Repetido: já está agendado outra vez';
      else if (outros.some(function (o) { return /agendado|publicando/.test(o.sit); })) it.repetido = 'Tem uma cópia agendada';
      else if (it.postId && manual[it.postId]) it.repetido = 'Você marcou que já publicou';
    });
  }
  function carregar(forcar) {
    if (carregando && !forcar) return carregando;
    var limite = new Date(Date.now() - 21 * 864e5);
    carregando = E.pedirSenha().then(function () {
      return Promise.all([
        E.listar('ig', REPO),
        E.lerJSON(MANUAL, PRIV).catch(function () { return null; }),
        E.lerJSON(APROV, PRIV).catch(function () { return null; }),
        E.lerJSON(RECUS, PRIV).catch(function () { return null; })
      ]);
    }).then(function (r) {
      manual = r[1] || {}; aprovados = r[2] || {}; var rec0 = JSON.stringify(recusados); recusados = r[3] || {}; if (JSON.stringify(recusados) !== rec0) document.dispatchEvent(new CustomEvent('mesa-recusados'));
      var pastas = (r[0] || []).filter(function (x) { return x.type === 'dir' && !/teste/.test(x.name) && (dataDoId(x.name) || 0) >= limite; });
      return Promise.all(pastas.map(function (x) {
        return Promise.all([E.lerJSON('ig/' + x.name + '/pedido.json', REPO, RAMO).catch(function () { return null; }),
          E.lerJSON('ig/' + x.name + '/status.json', REPO, RAMO).catch(function () { return null; })]).then(function (pr) {
          var p = pr[0]; if (!p) return null;
          var m0 = (p.midias || [])[0] || {};
          return { id: x.name, postId: p.postId || '', titulo: tituloDe(p), quando: p.quando || '', destinos: p.destinos || [], n: (p.midias || []).length,
            video: /\.mp4$/.test(m0.arquivo || ''), capa: /\.jpg$/.test(m0.arquivo || '') ? '../../' + m0.arquivo : '', status: pr[1] || { estado: 'na-fila' } };
        });
      }));
    }).then(function (l) {
      itens = l.filter(Boolean);
      itens.forEach(function (it) { it.sit = situacao(it); it.hora = it.quando || it.status.atualizadoEm || dataDoId(it.id).toISOString(); });
      itens.sort(function (a, b) { return new Date(a.hora) - new Date(b.hora); });
      marcarRepetidos();
      carregado = true; carregando = null;
      document.dispatchEvent(new CustomEvent('mesa-fila'));
      return itens;
    }, function (e) { carregando = null; throw e; });
    return carregando;
  }

  function sha(caminho, repo) { return E.gh('/contents/' + caminho + '?ref=' + RAMO + '&t=' + Date.now(), { repo: repo, pode404: true }).then(function (r) { return r && r.sha; }); }
  function escrever(caminho, obj, msg, repo) {
    return sha(caminho, repo).then(function (s) {
      var body = { message: msg, content: E.b64DeTexto(JSON.stringify(obj, null, 1) + '\n'), branch: RAMO }; if (s) body.sha = s;
      return E.gh('/contents/' + caminho, { method: 'PUT', repo: repo, body: body });
    });
  }
  function apagar(caminho, msg, repo) {
    return sha(caminho, repo).then(function (s) { if (s) return E.gh('/contents/' + caminho, { method: 'DELETE', repo: repo, body: { message: msg, sha: s, branch: RAMO } }); });
  }
  function agoraBR() { return new Date().toISOString(); }
  function cancelar(id) {
    var it = porId(id);
    return E.pedirSenha().then(function () {
      return escrever('ig/' + id + '/status.json', { estado: 'cancelado', atualizadoEm: agoraBR(), nota: 'Cancelado pelo gerencial. Para voltar à fila, use "Voltar para a fila".' }, 'Instagram ' + id + ': cancelado', REPO);
    }).then(function () { if (it) { it.status = { estado: 'cancelado' }; it.sit = 'cancelado'; marcarRepetidos(); } document.dispatchEvent(new CustomEvent('mesa-fila')); });
  }
  function voltar(id) {
    var it = porId(id);
    return E.pedirSenha().then(function () { return apagar('ig/' + id + '/status.json', 'Instagram ' + id + ': de volta à fila', REPO); })
      .then(function () { if (it) { it.status = { estado: 'na-fila' }; it.sit = situacao(it); marcarRepetidos(); } document.dispatchEvent(new CustomEvent('mesa-fila')); });
  }
  function marcarManual(postId, sim) {
    return E.pedirSenha().then(function () { return E.lerJSON(MANUAL, PRIV).catch(function () { return null; }); }).then(function (m) {
      m = m || {};
      if (sim) m[postId] = { em: agoraBR() }; else delete m[postId];
      manual = m;
      return escrever(MANUAL, m, (sim ? 'Publicado por mim: ' : 'Desmarcado: ') + postId, PRIV);
    }).then(function () { marcarRepetidos(); document.dispatchEvent(new CustomEvent('mesa-fila')); });
  }
  /* Aprovar uma versão (10/12, especificação do GPT): aprovar não agenda nem publica.
     Cada aprovação guarda a marca da versão; se a peça mudar, volta para revisão. */
  function aprovar(lista, sim) { // lista = [{ id, versao }]
    return E.pedirSenha().then(function () { return E.lerJSON(APROV, PRIV).catch(function () { return null; }); }).then(function (m) {
      m = m || {};
      lista.forEach(function (x) { if (sim) m[x.id] = { versao: x.versao, em: agoraBR() }; else delete m[x.id]; });
      aprovados = m;
      return escrever(APROV, m, (sim ? 'Aprovado: ' : 'Aprovação desfeita: ') + lista.map(function (x) { return x.id; }).join(', '), PRIV);
    }).then(function () { document.dispatchEvent(new CustomEvent('mesa-fila')); });
  }
  /* Recusar uma versão (11/12): some das listas, fica em "Versões recusadas" com Desfazer.
     Vale só para esta versão: se eu refizer a peça, ela volta para revisão. */
  function recusar(lista, sim, motivo) { // lista = [{ id, versao }]
    return E.pedirSenha().then(function () { return E.lerJSON(RECUS, PRIV).catch(function () { return null; }); }).then(function (m) {
      m = m || {};
      lista.forEach(function (x) { if (sim) m[x.id] = { versao: x.versao, em: agoraBR(), motivo: motivo || '' }; else delete m[x.id]; });
      recusados = m;
      if (sim) { var a = null; lista.forEach(function (x) { if (aprovados[x.id]) a = true; }); if (a) aprovar(lista, false).catch(function () {}); }
      return escrever(RECUS, m, (sim ? 'Versão recusada: ' : 'Recusa desfeita: ') + lista.map(function (x) { return x.id; }).join(', '), PRIV);
    }).then(function () { document.dispatchEvent(new CustomEvent('mesa-recusados')); document.dispatchEvent(new CustomEvent('mesa-fila')); });
  }
  function porId(id) { return itens.filter(function (x) { return x.id === id; })[0]; }
  function doPost(postId) { // o pedido mais importante deste post: no ar, agendado, publicando, erro
    var l = itens.filter(function (x) { return x.postId === postId && x.sit !== 'cancelado'; });
    var ordem = ['publicado', 'agendado', 'publicando', 'erro'];
    l.sort(function (a, b) { return ordem.indexOf(a.sit) - ordem.indexOf(b.sit); });
    return l[0] || null;
  }

  // textos prontos para as telas
  function partes(iso) {
    var p = {}; new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
    return p;
  }
  function quandoCurto(iso) { var p = partes(iso); return p.weekday.replace('.', '') + ' ' + p.day + '/' + p.month + ', ' + p.hour + 'h' + (p.minute !== '00' ? p.minute : ''); }
  function onde(it) { return it.destinos.map(function (d) { return NOMES[d] || d; }).join(' e '); }
  var ROT = { agendado: 'Agendado', publicando: 'Publicando agora', publicado: 'No ar', erro: 'Não publicou', cancelado: 'Cancelado' };

  /* linha de um pedido: capa, data grande, título, onde, avisos e botões */
  function linha(it, op) {
    op = op || {};
    var d = document.createElement('div'); d.className = 'fl-it ' + it.sit + (it.repetido ? ' rep' : ''); d.dataset.id = it.id;
    var capa = '<span>' + (it.video ? 'Vídeo' : 'Post') + '</span>';
    var vistos = {}, links = (it.status.publicados || []).filter(function (p) { if (!p.link || vistos[p.destino]) return false; vistos[p.destino] = 1; return true; })
      .map(function (p) { return '<a href="' + E.esc(p.link) + '" target="_blank" rel="noopener">Ver no ' + E.esc(p.destino) + '</a>'; }).join(' ');
    var dataTxt = it.sit === 'agendado' ? quandoCurto(it.quando) : it.sit === 'publicado' && it.status.atualizadoEm ? 'Saiu ' + quandoCurto(it.status.atualizadoEm) : it.quando ? quandoCurto(it.quando) : '';
    d.innerHTML = '<div class="fl-capa">' + capa + '</div>' +
      '<div class="fl-txt"><span class="fl-quando">' + E.esc(dataTxt) + '</span><b>' + E.esc(it.titulo) + '</b>' +
      '<small>' + E.esc(onde(it) + (it.n > 1 ? ', ' + it.n + ' imagens' : '')) + '</small>' +
      (it.repetido ? '<span class="fl-rep">' + E.esc(it.repetido) + '</span>' : '') +
      (it.sit === 'erro' && it.status.erro ? '<small class="fl-erro">' + E.esc(it.status.erro) + '</small>' : '') +
      (links ? '<span class="fl-links">' + links + '</span>' : '') + '</div>' +
      '<div class="fl-acoes"><span class="fl-selo ' + it.sit + '">' + ROT[it.sit] + '</span></div>';
    if (it.capa) { var im = new Image(); im.alt = ''; im.onload = function () { var c0 = d.querySelector('.fl-capa'); c0.innerHTML = ''; c0.appendChild(im); }; im.src = it.capa; }
    var ac = d.querySelector('.fl-acoes');
    if (it.postId && op.abrir !== false) {
      var a = document.createElement('button'); a.type = 'button'; a.className = 'mini-bt leve'; a.textContent = 'Abrir post';
      a.onclick = function () { location.hash = 'posts/' + it.postId; }; ac.appendChild(a);
    }
    if (it.sit === 'agendado') {
      var c = document.createElement('button'); c.type = 'button'; c.className = 'mini-bt fl-cancelar'; c.textContent = 'Cancelar';
      c.onclick = function () {
        if (!confirm('Cancelar "' + it.titulo + '" de ' + quandoCurto(it.quando) + '? Nada é apagado: dá para voltar para a fila depois.')) return;
        c.disabled = true; c.textContent = 'Cancelando…';
        cancelar(it.id).then(function () { window.__aviso && window.__aviso('Cancelado. Não sai mais no Instagram.'); }, function (e) { c.disabled = false; c.textContent = 'Cancelar'; window.__aviso && window.__aviso('Não cancelou: ' + e.message, true); });
      };
      ac.appendChild(c);
    }
    if (it.sit === 'cancelado' && it.quando && new Date(it.quando) > new Date()) {
      var v = document.createElement('button'); v.type = 'button'; v.className = 'mini-bt leve'; v.textContent = 'Voltar para a fila';
      v.onclick = function () { v.disabled = true; voltar(it.id).then(function () { window.__aviso && window.__aviso('De volta à fila. Sai ' + quandoCurto(it.quando) + '.'); }, function (e) { v.disabled = false; window.__aviso && window.__aviso('Não voltou: ' + e.message, true); }); };
      ac.appendChild(v);
    }
    return d;
  }

  window.MesaFila = {
    carregar: carregar, itens: function () { return itens; }, pronto: function () { return carregado; },
    agendados: function () { return itens.filter(function (x) { return x.sit === 'agendado' || x.sit === 'publicando'; }); },
    doPost: doPost, manual: function (postId) { return manual[postId] || null; }, marcarManual: marcarManual,
    aprovado: function (id) { return aprovados[id] || null; }, aprovar: aprovar,
    recusado: function (id) { return recusados[id] || null; }, recusar: recusar,
    cancelar: cancelar, voltar: voltar, linha: linha, quandoCurto: quandoCurto
  };
})();
