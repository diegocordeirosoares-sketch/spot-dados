/* Referências (10/12, especificação do GPT, tela 03): guardar um post visto na internet ou um carrossel inteiro.
   Fica no GitHub privado: spot-edicao/referencias/<id>/info.json + p01.jpg, p02.jpg... (ou .pdf), na ordem escolhida. */
(function () {
  'use strict';
  var E = window.MesaEdicao, REPO = 'spot-edicao', PASTA = 'referencias';
  var $ = function (s) { return document.querySelector(s); };
  var esc = E.esc;
  var ATENCAO = ['Abertura', 'Sequência', 'Composição', 'Tipografia', 'Ritmo', 'Dados na tela', 'Texto', 'Cor'];
  var FMT = { post: 'Post', carrossel: 'Carrossel', video: 'Vídeo', capa: 'Capa' };
  var pags = [], formato = 'post', atencao = [], salvas = null, filtro = 'todas', urls = {};

  /* ---------- nova referência ---------- */
  function chips() {
    $('#rf-chips').innerHTML = ATENCAO.map(function (a) { return '<button type="button" class="' + (atencao.indexOf(a) >= 0 ? 'sel' : '') + '" aria-pressed="' + (atencao.indexOf(a) >= 0) + '">' + esc(a) + '</button>'; }).join('');
    Array.prototype.forEach.call($('#rf-chips').querySelectorAll('button'), function (b, i) {
      b.onclick = function () { var a = ATENCAO[i], k = atencao.indexOf(a); if (k < 0) atencao.push(a); else atencao.splice(k, 1); chips(); };
    });
  }
  function seg() {
    Array.prototype.forEach.call($('#rf-formato').querySelectorAll('button'), function (b) {
      b.classList.toggle('sel', b.dataset.f === formato);
      b.onclick = function () { formato = b.dataset.f; seg(); };
    });
  }
  function desenharPags() {
    var el = $('#rf-pags'); el.innerHTML = '';
    pags.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'rf-pag';
      d.innerHTML = (p.pdf ? '<span class="rf-pdf">PDF</span>' : '<img alt="">') + '<b>' + (i + 1) + '</b><span class="rf-mv"><button type="button" aria-label="Mover para antes"' + (i ? '' : ' disabled') + '>‹</button><button type="button" aria-label="Mover para depois"' + (i < pags.length - 1 ? '' : ' disabled') + '>›</button><button type="button" aria-label="Tirar">×</button></span>';
      if (!p.pdf) d.querySelector('img').src = p.url;
      var bs = d.querySelectorAll('.rf-mv button');
      bs[0].onclick = function () { var t = pags[i - 1]; pags[i - 1] = pags[i]; pags[i] = t; desenharPags(); };
      bs[1].onclick = function () { var t = pags[i + 1]; pags[i + 1] = pags[i]; pags[i] = t; desenharPags(); };
      bs[2].onclick = function () { pags.splice(i, 1); desenharPags(); };
      el.appendChild(d);
    });
    if (pags.length > 1 && formato === 'post') { formato = 'carrossel'; seg(); }
  }
  function reduzir(arq) { // imagem em JPEG de até 1600 px, para não pesar no GitHub
    return new Promise(function (ok, falha) {
      var u = URL.createObjectURL(arq), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (b) { ok({ blob: b, url: URL.createObjectURL(b), nome: arq.name }); }, 'image/jpeg', 0.86);
      };
      im.onerror = function () { falha(new Error('Não abriu ' + arq.name)); };
      im.src = u;
    });
  }
  function adicionar(lista) {
    var l = Array.prototype.slice.call(lista || []);
    l.sort(function (a, b) { return a.name.localeCompare(b.name, 'pt-BR', { numeric: true }); });
    var cadeia = Promise.resolve();
    l.forEach(function (arq) {
      cadeia = cadeia.then(function () {
        if (/pdf$/i.test(arq.type) || /\.pdf$/i.test(arq.name)) {
          if (arq.size > 7 * 1048576) { window.__aviso(arq.name + ' passa de 7 MB. Mande os prints das páginas.', true); return; }
          pags.push({ pdf: true, blob: arq, nome: arq.name }); return;
        }
        if (!/^image\//.test(arq.type)) return;
        return reduzir(arq).then(function (p) { pags.push(p); });
      });
    });
    return cadeia.then(desenharPags, function (e) { window.__aviso(e.message, true); desenharPags(); });
  }
  function limpar() { pags = []; atencao = []; formato = 'post'; $('#rf-link').value = ''; $('#rf-nota').value = ''; $('#rf-status').textContent = ''; desenharPags(); chips(); seg(); }
  function salvar() {
    var link = $('#rf-link').value.trim();
    if (!link && !pags.length) return window.__aviso('Cole um link ou escolha os arquivos', true);
    if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
    var id = E.carimbo(), base = PASTA + '/' + id + '/', bt = $('#rf-salvar'), st = $('#rf-status');
    var arquivos = pags.map(function (p, i) { var n = String(i + 1); return 'p' + (n.length < 2 ? '0' + n : n) + (p.pdf ? '.pdf' : '.jpg'); });
    bt.disabled = true;
    E.pedirSenha().then(function () {
      var cadeia = Promise.resolve();
      pags.forEach(function (p, i) {
        cadeia = cadeia.then(function () {
          st.textContent = 'Enviando ' + (i + 1) + ' de ' + pags.length + '…';
          return E.b64DeBlob(p.blob).then(function (b) { return E.tentar(function () { return E.gravar(base + arquivos[i], b, 'Referência ' + id + ': página ' + (i + 1), REPO); }); });
        });
      });
      return cadeia;
    }).then(function () {
      var info = { id: id, link: link, formato: formato, atencao: atencao.slice(), nota: $('#rf-nota').value.trim(), arquivos: arquivos, favorita: false, criadaEm: new Date().toISOString() };
      return E.gravar(base + 'info.json', E.b64DeTexto(JSON.stringify(info, null, 1) + '\n'), 'Referência ' + id, REPO).then(function () { return info; });
    }).then(function (info) {
      bt.disabled = false; window.__aviso('Referência guardada. Eu uso nas próximas peças.');
      if (salvas) salvas.unshift(info);
      limpar(); desenharSalvas();
    }, function (e) { bt.disabled = false; st.textContent = ''; if (e && e.message !== 'cancelado') window.__aviso('Não guardou: ' + e.message, true); });
  }

  /* ---------- salvas ---------- */
  function carregar() {
    $('#rf-lista').innerHTML = '<p class="pl-vazio">Carregando…</p>';
    return E.pedirSenha().then(function () { return E.listar(PASTA, REPO); }).then(function (l) {
      var pastas = (l || []).filter(function (x) { return x.type === 'dir'; }).sort(function (a, b) { return a.name < b.name ? 1 : -1; }).slice(0, 40);
      return Promise.all(pastas.map(function (x) { return E.lerJSON(PASTA + '/' + x.name + '/info.json', REPO).catch(function () { return null; }); }));
    }).then(function (l) { salvas = l.filter(Boolean); desenharSalvas(); }, function (e) {
      $('#rf-lista').innerHTML = e && e.message === 'cancelado' ? '<p class="pl-vazio">Abra com a senha para ver as referências guardadas.</p>' : '<p class="pl-vazio">Não carregou: ' + esc(e.message) + '</p>';
    });
  }
  function gravarInfo(info, msg) { // info.json já existe: precisa do sha
    var c = PASTA + '/' + info.id + '/info.json';
    return E.gh('/contents/' + c + '?ref=main', { repo: REPO }).then(function (r) {
      return E.gh('/contents/' + c, { method: 'PUT', repo: REPO, body: { message: msg, content: E.b64DeTexto(JSON.stringify(info, null, 1) + '\n'), sha: r.sha, branch: 'main' } });
    });
  }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function quando(iso) { var p = window.__partes ? window.__partes(iso) : null; return p ? p.day + '/' + p.month : ''; }
  function desenharSalvas() {
    if (!salvas) return;
    var n = { todas: salvas.length, fav: 0, post: 0, carrossel: 0, video: 0, capa: 0 };
    salvas.forEach(function (r) { n[r.formato] = (n[r.formato] || 0) + 1; if (r.favorita) n.fav++; });
    $('#rf-n').textContent = salvas.length || '';
    $('#rf-filtros').innerHTML = [['todas', 'Todas'], ['fav', 'Favoritas'], ['post', 'Post'], ['carrossel', 'Carrossel'], ['video', 'Vídeo'], ['capa', 'Capa']].map(function (x) {
      return '<button type="button" data-f="' + x[0] + '" class="' + (filtro === x[0] ? 'sel' : '') + '">' + x[1] + '<i>' + (n[x[0]] || 0) + '</i></button>';
    }).join('');
    Array.prototype.forEach.call($('#rf-filtros').querySelectorAll('button'), function (b) { b.onclick = function () { filtro = b.dataset.f; desenharSalvas(); }; });
    var el = $('#rf-lista'); el.innerHTML = '';
    var l = salvas.filter(function (r) { return filtro === 'todas' || (filtro === 'fav' ? r.favorita : r.formato === filtro); });
    if (!l.length) el.innerHTML = '<p class="pl-vazio">' + (salvas.length ? 'Nada neste filtro.' : 'Nenhuma referência guardada ainda. Cole um link ou escolha prints acima.') + '</p>';
    l.forEach(function (r) {
      var c = document.createElement('div'); c.className = 'cartao rf-it';
      var img = (r.arquivos || []).filter(function (a) { return /\.jpg$/.test(a); })[0];
      c.innerHTML = '<div class="rf-th">' + (img ? '<img alt="">' : '<span>' + esc(r.link ? host(r.link) : 'PDF') + '</span>') + ((r.arquivos || []).length > 1 ? '<i>' + r.arquivos.length + ' páginas</i>' : '') + '</div>' +
        '<div class="rf-tx"><div class="rf-l1"><span>' + esc(FMT[r.formato] || 'Post') + (r.link ? ' · ' + esc(host(r.link)) : '') + ' · ' + esc(quando(r.criadaEm)) + '</span>' +
        '<button type="button" class="md-fav' + (r.favorita ? ' on' : '') + '" aria-label="Favoritar"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></div>' +
        (r.nota ? '<b>' + esc(r.nota) + '</b>' : '<b class="fraco">Sem observação</b>') +
        ((r.atencao || []).length ? '<div class="rf-tags">' + r.atencao.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="rf-ac">' + (r.link ? '<a href="' + esc(r.link) + '" target="_blank" rel="noopener noreferrer">Abrir o original</a>' : '') +
        '<button type="button" class="rf-pedir">' + (r.pedido ? 'Pedido: post assim' : 'Pedir um post assim') + '</button><button type="button" class="rf-apagar">Apagar</button></div></div>';
      if (img) {
        var im = c.querySelector('img'), k = r.id + '/' + img;
        if (urls[k]) im.src = urls[k];
        else E.lerArquivo(PASTA + '/' + r.id + '/' + img, REPO).then(function (b) { urls[k] = URL.createObjectURL(b); im.src = urls[k]; }, function () {});
      }
      c.querySelector('.md-fav').onclick = function () { r.favorita = !r.favorita; desenharSalvas(); gravarInfo(r, 'Referência ' + r.id + (r.favorita ? ': favorita' : ': sem favorito')).catch(function (e) { window.__aviso('Não guardou: ' + e.message, true); }); };
      c.querySelector('.rf-pedir').onclick = function () {
        if (r.pedido) return window.__aviso('Já está pedido. Eu monto no próximo lote da semana.');
        r.pedido = { em: new Date().toISOString() }; desenharSalvas();
        gravarInfo(r, 'Referência ' + r.id + ': pedido de post').then(function () { window.__aviso('Pedido guardado. Eu monto um post neste estilo no próximo lote.'); }, function (e) { r.pedido = null; desenharSalvas(); window.__aviso('Não guardou: ' + e.message, true); });
      };
      c.querySelector('.rf-apagar').onclick = function () {
        if (!confirm('Apagar esta referência e as páginas guardadas?')) return;
        window.__apagarPasta(PASTA + '/' + r.id, 'Referência ' + r.id + ': apagada').then(function () {
          salvas = salvas.filter(function (x) { return x !== r; }); desenharSalvas(); window.__aviso('Referência apagada.');
        }, function (e) { window.__aviso('Não apagou: ' + e.message, true); });
      };
      el.appendChild(c);
    });
  }

  /* ---------- ligar ---------- */
  $('#rf-arq').addEventListener('change', function (e) { adicionar(e.target.files); e.target.value = ''; });
  var z = $('#rf-soltar');
  ['dragenter', 'dragover'].forEach(function (t) { z.addEventListener(t, function (e) { e.preventDefault(); z.classList.add('sobre'); }); });
  ['dragleave', 'drop'].forEach(function (t) { z.addEventListener(t, function (e) { e.preventDefault(); z.classList.remove('sobre'); }); });
  z.addEventListener('drop', function (e) { adicionar(e.dataTransfer.files); });
  $('#rf-salvar').onclick = salvar;
  $('#rf-limpar').onclick = limpar;
  chips(); seg();
  function abrir() {
    if (salvas) return desenharSalvas();
    var ler = window.SpotSessao ? window.SpotSessao.ler() : Promise.resolve(true);
    ler.then(function (t) {
      if (t) return carregar();
      $('#rf-lista').innerHTML = '<p class="pl-vazio">As referências guardadas aparecem depois de abrir com a senha. <button type="button" class="mini-bt" id="rf-abrir">Abrir</button></p>';
      $('#rf-abrir').onclick = carregar;
    });
  }
  window.MesaReferencias = { abrir: abrir, recarregar: carregar };
})();
