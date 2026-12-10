/* Editar no GitHub: o gerencial manda o vídeo e o pedido; o GitHub Actions devolve o vídeo pronto.
   Usa a mesma chave do gerencial, guardada cifrada neste aparelho e aberta com a mesma senha. */
(function () {
  'use strict';
  var DONO = 'diegocordeirosoares-sketch';
  var REPO = 'spot-edicao'; // privado: os vídeos brutos não ficam no repositório público
  var RAMO = (location.search.match(/ramo=([\w\/.-]+)/) || [])[1] || 'main';
  var API = 'https://api.github.com/repos/' + DONO + '/' + REPO;
  var PARTE_MB = 7, MAX_MB = 90;
  var COFRE = 'spot-cofre';
  var chave = '';
  var $ = function (s) { return document.querySelector(s); };
  var deB64 = function (t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); };

  /* ---------- senha (mesma do gerencial) ---------- */
  function derivar(senha, sal) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    });
  }
  function destrancar(senha) {
    var c = JSON.parse(localStorage.getItem(COFRE));
    return derivar(senha, deB64(c.sal)).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(c.iv) }, k, deB64(c.ct)); })
      .then(function (pt) { return new TextDecoder().decode(pt); });
  }
  function pedirSenha() {
    if (chave) return Promise.resolve();
    // lembrada neste aparelho (30 dias): não pede a senha de novo
    return (window.SpotSessao ? window.SpotSessao.ler() : Promise.resolve('')).then(function (t) {
      if (t) { chave = t; return; }
      return perguntarSenha();
    });
  }
  function perguntarSenha() {
    var temCofre = false; try { temCofre = !!localStorage.getItem(COFRE); } catch (e) {}
    if (!temCofre) return Promise.reject(new Error('Abra o gerencial uma vez neste aparelho e crie a senha.'));
    return new Promise(function (ok, falha) {
      var d = $('#senha-dlg'); d.hidden = false; $('#senha-in').value = ''; setTimeout(function () { $('#senha-in').focus(); }, 50);
      $('#senha-ok').onclick = function () {
        destrancar($('#senha-in').value).then(function (c) { chave = c; if (window.SpotSessao) window.SpotSessao.guardar(c); d.hidden = true; ok(); }, function () { $('#senha-erro').hidden = false; });
      };
      $('#senha-cancelar').onclick = function () { d.hidden = true; falha(new Error('cancelado')); };
    });
  }

  /* ---------- GitHub ---------- */
  function gh(caminho, op) {
    op = op || {};
    var h = { Authorization: 'Bearer ' + chave, Accept: op.cru ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    var base = op.repo ? 'https://api.github.com/repos/' + DONO + '/' + op.repo : API;
    return fetch(base + caminho, { method: op.method || 'GET', cache: 'no-store', headers: h, body: op.body ? JSON.stringify(op.body) : undefined }).then(function (r) {
      if (r.status === 404 && op.pode404) return null;
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { var e = new Error(j.message || ('GitHub respondeu ' + r.status)); e.status = r.status; throw e; });
      return op.cru ? r.blob() : r.status === 204 ? {} : r.json();
    });
  }
  function gravar(caminho, b64, msg, repo, ramo) { return gh('/contents/' + caminho, { method: 'PUT', repo: repo, body: { message: msg, content: b64, branch: ramo || RAMO } }); }
  function b64DeBlob(b) { return new Promise(function (ok, falha) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = falha; r.readAsDataURL(b); }); }
  function b64DeTexto(s) { var b = new TextEncoder().encode(s), r = ''; for (var i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); }
  function lerJSON(caminho, repo, ramo) { // raw: a API só manda o conteúdo em base64 até 1 MB; cru vai até 100 MB
    return gh('/contents/' + caminho + '?ref=' + (ramo || RAMO) + '&t=' + Date.now(), { pode404: true, repo: repo, cru: true }).then(function (b) { return b ? b.text().then(JSON.parse) : null; });
  }

  function carimbo() {
    var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return p.year + p.month + p.day + '-' + p.hour + p.minute + p.second;
  }

  /* ---------- enviar ---------- */
  function enviar(arq, dados, progresso) {
    var id = carimbo(), base = 'edicao/' + id + '/';
    var ext = (arq.name.match(/\.(\w+)$/) || [, 'mp4'])[1].toLowerCase();
    var tam = PARTE_MB * 1048576, n = Math.ceil(arq.size / tam);
    var nomes = n <= 1 ? [base + 'entrada.' + ext] : Array.from({ length: n }, function (_, i) { return base + 'entrada.p' + (i + 1) + '.' + ext; });
    var cadeia = Promise.resolve();
    nomes.forEach(function (nome, i) {
      cadeia = cadeia.then(function () {
        progresso('Enviando o vídeo' + (n > 1 ? ' (parte ' + (i + 1) + ' de ' + n + ')' : '') + '…');
        return b64DeBlob(arq.slice(i * tam, (i + 1) * tam)).then(function (b) { return tentar(function () { return gravar(nome, b, 'Edição ' + id + ': vídeo' + (n > 1 ? ' ' + (i + 1) + '/' + n : '')); }); });
      });
    });
    return cadeia.then(function () {
      progresso('Enviando o pedido…');
      var pedido = {
        versao: 1, id: id, criadoEm: new Date().toISOString(),
        video: n <= 1 ? { arquivo: nomes[0] } : { partes: nomes },
        topo: dados.topo || '', falas: String(dados.falas || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
        formato: dados.formato || '9:16', zoom: !!dados.zoom, legendaFala: !!dados.legendaFala, pedido: dados.pedido || '', legendaPost: dados.legenda || ''
      };
      // o pedido vai por último: é ele que faz o GitHub começar a editar
      return gravar(base + 'pedido.json', b64DeTexto(JSON.stringify(pedido, null, 1)), 'Edição ' + id + ': pedido');
    }).then(function () { guardarId(id); return id; });
  }
  function tentar(fn, t) {
    t = t || 1;
    return fn().catch(function (e) { if (e.status === 422 && t > 1) return; if (t >= 3) throw e; return new Promise(function (r) { setTimeout(r, 3000 * t); }).then(function () { return tentar(fn, t + 1); }); });
  }

  /* ---------- acompanhar ---------- */
  var LISTA = 'mesa-edicoes-v1';
  function ids() { try { return JSON.parse(localStorage.getItem(LISTA)) || []; } catch (e) { return []; } }
  function guardarId(id) { var l = ids().filter(function (x) { return x !== id; }); l.unshift(id); try { localStorage.setItem(LISTA, JSON.stringify(l.slice(0, 12))); } catch (e) {} }
  var ESTADOS = { 'na-fila': 'Na fila', editando: 'Editando', pronto: 'Pronto', erro: 'Não deu certo' };
  var cacheStatus = {}, tPoll = null, urls = {};
  function desenharLista() {
    var el = $('#ed-lista'), l = ids();
    if (!l.length) { el.innerHTML = '<p class="nota">Nenhum vídeo enviado para editar ainda.</p>'; return; }
    el.innerHTML = '';
    l.forEach(function (id) {
      var s = cacheStatus[id] || {}, est = s.estado || 'na-fila';
      var div = document.createElement('div'); div.className = 'ed-item';
      var quando = id.replace(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2}).*/, '$3/$2 às $4h$5');
      div.innerHTML = '<div class="ed-cab"><b>Vídeo de ' + quando + '</b><span class="ed-est ' + est + '">' + (ESTADOS[est] || est) + '</span></div>' +
        (s.pedidoFeito ? '<p class="nota">' + esc(s.pedidoFeito) + '</p>' : '') +
        (s.aviso ? '<p class="nota">' + esc(s.aviso) + '</p>' : '') +
        (est === 'erro' ? '<p class="nota">' + esc(s.erro || '') + '</p>' : '') +
        (est === 'pronto' ? '<video controls playsinline preload="none"></video><div class="acoes"><button type="button" class="b-salvar">Salvar no celular</button>' +
          (window.MesaInstagram ? '<button type="button" class="leve b-ig">Publicar no Instagram</button>' : '') +
          (s.transcricao ? '<button type="button" class="leve b-fala">Copiar o que foi falado</button>' : '') + '</div>' : '');
      el.appendChild(div);
      if (est === 'pronto') {
        var v = div.querySelector('video');
        baixar(id, s).then(function (u) { v.src = u; }).catch(function () {});
        div.querySelector('.b-salvar').onclick = function () { salvar(id, s); };
        var bi = div.querySelector('.b-ig'); if (bi) bi.onclick = function () {
          baixar(id, s).then(function () { window.MesaInstagram.publicarVideo(urls[id + ':blob'], s.formato || '9:16', s.legendaPost || ''); });
        };
        var bf = div.querySelector('.b-fala'); if (bf) bf.onclick = function () { navigator.clipboard.writeText(s.transcricao); window.__aviso && window.__aviso('Texto da fala copiado'); };
      }
    });
  }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function baixar(id, s) {
    if (urls[id]) return Promise.resolve(urls[id]);
    return gh('/contents/' + s.video + '?ref=' + RAMO, { cru: true }).then(function (b) { var v = new Blob([b], { type: 'video/mp4' }); urls[id] = URL.createObjectURL(v); urls[id + ':blob'] = v; return urls[id]; });
  }
  function salvar(id, s) {
    baixar(id, s).then(function () {
      var arq = new File([urls[id + ':blob']], 'mesa-' + id + '.mp4', { type: 'video/mp4' });
      if (navigator.canShare && navigator.canShare({ files: [arq] })) return navigator.share({ files: [arq] }).catch(function () {});
      var a = document.createElement('a'); a.href = urls[id]; a.download = arq.name; document.body.appendChild(a); a.click(); a.remove();
    });
  }
  function atualizar() {
    clearTimeout(tPoll);
    if (!chave) { desenharLista(); return Promise.resolve(); }
    return Promise.all(ids().map(function (id) {
      if (cacheStatus[id] && /pronto|erro/.test(cacheStatus[id].estado)) return null;
      return lerJSON('edicao/' + id + '/status.json').then(function (s) { cacheStatus[id] = s || { estado: 'na-fila' }; });
    })).then(function () {
      desenharLista();
      var pendente = ids().some(function (id) { return !/pronto|erro/.test((cacheStatus[id] || {}).estado || ''); });
      if (pendente) tPoll = setTimeout(atualizar, 20000);
    });
  }

  function iniciar(obterDados, obterArquivo) {
    $('#ed-enviar').addEventListener('click', function () {
      var arq = obterArquivo();
      if (!arq) { window.__aviso('Escolha o vídeo primeiro', true); return; }
      if (arq.size > MAX_MB * 1048576) { window.__aviso('Vídeo acima de ' + MAX_MB + ' MB. Exporte em 1080p e tente de novo.', true); return; }
      var b = $('#ed-enviar'), txt = b.textContent;
      pedirSenha().then(function () {
        b.disabled = true;
        return enviar(arq, obterDados(), function (m) { b.textContent = m; });
      }).then(function () {
        b.disabled = false; b.textContent = txt; window.__aviso('Enviado. Fica pronto em alguns minutos.');
        atualizar();
      }, function (e) {
        b.disabled = false; b.textContent = txt;
        if (e && e.message !== 'cancelado') window.__aviso('Não enviou: ' + e.message, true);
      });
    });
    $('#ed-atualizar').addEventListener('click', function () { pedirSenha().then(atualizar, function () {}); });
    $('#senha-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#senha-ok').click(); });
    desenharLista();
  }
  window.MesaEdicao = { iniciar: iniciar, atualizar: atualizar, _definirChave: function (c) { chave = c; },
    // usados pela publicação no Instagram (instagram.js)
    pedirSenha: pedirSenha, gravar: gravar, lerJSON: lerJSON, gh: gh, token: function () { return chave; },
    lerArquivo: function (caminho, repo, ramo) { return gh('/contents/' + caminho + '?ref=' + (ramo || RAMO), { repo: repo, cru: true }); }, b64DeBlob: b64DeBlob, b64DeTexto: b64DeTexto, carimbo: carimbo, tentar: tentar, esc: esc,
    listar: function (caminho, repo) { return gh('/contents/' + caminho + '?ref=' + RAMO + '&t=' + Date.now(), { repo: repo, pode404: true }).then(function (r) { return r || []; }); } };
})();
