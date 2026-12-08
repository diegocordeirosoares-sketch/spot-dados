/* Semana: posts e vídeos que o Claude monta (spot-edicao/semana/prontos.json, privado), dia a dia.
   Cada um vem com horário e destino sugeridos; o Diego abre, confere, publica ou agenda. */
(function () {
  'use strict';
  var E = window.MesaEdicao, M = window.MesaSlides;
  var $ = function (s) { return document.querySelector(s); };
  var NOMES = { feed: 'Feed', stories: 'Stories', reels: 'Reels' };
  var SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  window.__sugestao = null;

  /* ---------- abas ---------- */
  function abas(qual) {
    Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) { b.classList.toggle('sel', b.dataset.aba === qual); });
    $('#tela-semana').hidden = qual !== 'semana'; $('#tela-criar').hidden = qual !== 'criar';
    try { localStorage.setItem('mesa-aba', qual); } catch (e) {}
    if (qual === 'semana' && dados) desenhar();
  }
  window.__abas = abas;
  Array.prototype.forEach.call(document.querySelectorAll('.abas button'), function (b) {
    b.addEventListener('click', function () { abas(b.dataset.aba); window.scrollTo({ top: 0 }); });
  });

  /* ---------- datas em horário de Brasília ---------- */
  function partes(iso) {
    var p = {};
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
    p.dia = p.year + '-' + p.month + '-' + p.day;
    return p;
  }
  function hora(iso) { var p = partes(iso); return p.hour + 'h' + (p.minute !== '00' ? p.minute : ''); }
  function quando(iso) { var p = partes(iso); return p.weekday.replace('.', '') + ' ' + p.day + '/' + p.month + ', ' + hora(iso); }
  function hojeBR() { return partes(new Date().toISOString()).dia; }

  function estadoDe(it) {
    var I = window.MesaInstagram; if (!I) return null;
    var pub = I.lista().filter(function (x) { return x.postId === it.id; })[0];
    if (!pub) return null;
    var e = I.estado(pub.id);
    if (e === 'publicado') return ['ok', 'No ar'];
    if (e === 'erro') return ['esp', 'Não publicou'];
    if (pub.quando && new Date(pub.quando) > new Date()) return ['az', 'Agendado ' + hora(pub.quando)];
    return ['az', 'Publicando'];
  }

  /* ---------- tela ---------- */
  var dados = null;
  function desenhar() {
    var j = dados, posts = j.posts || [], vids = j.videos || [], evs = j.eventos || [];
    window.__semanaPosts = posts.map(function (x) { return x.post; });
    $('#sm-vazio').hidden = true; $('#sm-conteudo').hidden = false;
    var ini = new Date(j.semana + 'T12:00:00-03:00');
    var dias = [];
    for (var k = 0; k < 7; k++) dias.push(partes(new Date(ini.getTime() + k * 864e5).toISOString()));
    $('#sm-titulo').textContent = 'Semana de ' + dias[0].day + ' a ' + dias[6].day + '/' + dias[6].month;
    $('#sm-tema').textContent = j.tema ? 'Tema: ' + j.tema : '';
    var itens = posts.map(function (p) { return { p: p, q: p.sugestao.quando }; })
      .concat(vids.map(function (v) { return { v: v, q: v.sugestao.quando }; }))
      .sort(function (a, b) { return new Date(a.q) - new Date(b.q); });
    var hoje = hojeBR();
    // tira de dias
    var tira = $('#sm-dias'); tira.innerHTML = '';
    dias.forEach(function (d) {
      var tem = itens.some(function (x) { return partes(x.q).dia === d.dia; });
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sm-dia' + (d.dia === hoje ? ' hoje' : '');
      b.innerHTML = d.weekday.replace('.', '') + '<b>' + Number(d.day) + '</b>' + (tem ? '<s></s>' : '');
      b.addEventListener('click', function () { var alvo = document.getElementById('dia-' + d.dia); if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      tira.appendChild(b);
    });
    // eventos da semana (Copom, Fed, Payroll, acontecimentos)
    var ev = $('#sm-eventos'); ev.innerHTML = '';
    evs.forEach(function (e) {
      ev.insertAdjacentHTML('beforeend', '<div class="sm-ev"><b>' + E.esc(quando(e.quando)) + '</b> ' + E.esc(e.titulo) + '</div>');
    });
    // lista por dia
    var el = $('#pr-lista'); el.innerHTML = '';
    dias.forEach(function (d, k) {
      var doDia = itens.filter(function (x) { return partes(x.q).dia === d.dia; });
      if (!doDia.length) return;
      var t = document.createElement('div'); t.className = 'sm-diat'; t.id = 'dia-' + d.dia;
      t.innerHTML = '<span>' + (d.dia === hoje ? 'Hoje, ' : '') + SEMANA[new Date(ini.getTime() + k * 864e5).getUTCDay()] + ' ' + d.day + '/' + d.month + '</span>';
      el.appendChild(t);
      doDia.forEach(function (x) { el.appendChild(x.p ? cartaoPost(x.p) : cartaoVideo(x.v)); });
    });
    if (!itens.length) el.innerHTML = '<p class="nota">Nada pronto agora.</p>';
  }
  function cartaoPost(it) {
    var d = document.createElement('div'); d.className = 'pr-item';
    var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(it.post); M.desenhar(c, it.post, 0);
    d.appendChild(c);
    var est = estadoDe(it) || ['', 'Para aprovar'];
    var onde = it.sugestao.destinos.map(function (x) { return NOMES[x]; }).join(' e ');
    d.insertAdjacentHTML('beforeend', '<div class="pr-info"><b>' + E.esc(it.titulo) + '</b>' +
      '<div class="pr-meta"><span class="chip">' + hora(it.sugestao.quando) + '</span><span class="chip">' + onde + '</span><span class="chip ' + est[0] + '">' + est[1] + '</span></div>' +
      '<span class="nota">' + E.esc(it.tipo) + (it.porque ? '. ' + E.esc(it.porque) : '') + '</span>' +
      (it.ajuste ? '<span class="nota pr-aj">' + (it.ajuste.estado === 'feito' ? 'Ajustado: ' + E.esc(it.ajuste.resposta || '') : 'Ajuste pedido: "' + E.esc(it.ajuste.pedido) + '". Fica pronto em alguns minutos.') + '</span>' : '') +
      '<div class="pr-meta"><button type="button" class="mini-bt pr-bt-ab">Abrir e publicar</button><button type="button" class="mini-bt pr-bt-aj">Pedir ajuste</button></div></div>');
    d.querySelector('.pr-bt-aj').addEventListener('click', function (ev) { ev.stopPropagation(); pedirAjuste(it); });
    d.addEventListener('click', function () {
      window.__sugestao = Object.assign({ id: it.id }, it.sugestao); window.__abrirPost(it.post);
      window.__aviso && window.__aviso('Aberto para conferir. Quando estiver bom, toque em Publicar no Instagram.');
    });
    return d;
  }
  function cartaoVideo(v) {
    var d = document.createElement('details'); d.className = 'pr-item pr-video';
    var onde = v.sugestao.destinos.map(function (x) { return NOMES[x]; }).join(' e ');
    d.innerHTML = '<summary><div class="vid-th">Vídeo</div><div class="pr-info"><b>' + E.esc(v.titulo) + '</b>' +
      '<div class="pr-meta"><span class="chip">' + hora(v.sugestao.quando) + '</span><span class="chip">' + onde + '</span><span class="chip esp">Gravar até ' + quando(v.gravarAte) + '</span></div>' +
      '<span class="nota">' + E.esc(v.tipo || '') + '. Toque para ver o roteiro.</span></div></summary>' +
      '<p class="pr-roteiro">' + E.esc(v.roteiro).replace(/\*/g, '').replace(/\n/g, '<br>') + '</p><button type="button" class="mini-bt">Copiar roteiro</button>';
    d.querySelector('p + button').onclick = function () { navigator.clipboard.writeText(v.roteiro.replace(/\*/g, '')); window.__aviso && window.__aviso('Roteiro copiado'); };
    return d;
  }

  /* ---------- pedir ajuste: vai para spot-edicao/semana/pedidos/ e o Claude refaz ---------- */
  function pedirAjuste(it) {
    var d = $('#aj-dlg'); $('#aj-titulo').textContent = it.titulo; $('#aj-texto').value = ''; d.hidden = false;
    setTimeout(function () { $('#aj-texto').focus(); }, 50);
    $('#aj-cancelar').onclick = function () { d.hidden = true; };
    $('#aj-ok').onclick = function () {
      var txt = $('#aj-texto').value.trim(); if (!txt) return;
      d.hidden = true;
      var id = E.carimbo(), ped = { versao: 1, post: it.id, pedido: txt, criadoEm: new Date().toISOString() };
      E.gravar('semana/pedidos/' + id + '-' + it.id + '.json', E.b64DeTexto(JSON.stringify(ped, null, 1)), 'Ajuste pedido: ' + it.titulo, 'spot-edicao', 'main')
        .then(function () {
          it.ajuste = { pedido: txt, estado: 'pedido' }; desenhar();
          window.__aviso('Pedido enviado. Toque em Atualizar daqui a alguns minutos.');
        }, function (e) { window.__aviso('Não enviou: ' + e.message, true); });
    };
  }

  /* ---------- contar um acontecimento ---------- */
  function reduzir(arq) { // foto até 1600 px, JPEG
    return new Promise(function (ok, falha) {
      var im = new Image(), u = URL.createObjectURL(arq);
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(ok, 'image/jpeg', 0.88);
      };
      im.onerror = function () { falha(new Error('foto não abriu')); }; im.src = u;
    });
  }
  $('#ac-fotos').addEventListener('change', function (e) { var n = e.target.files.length; $('#ac-n').textContent = n ? n + (n > 1 ? ' fotos escolhidas' : ' foto escolhida') : ''; });
  $('#sm-acont').addEventListener('click', function () {
    $('#ac-texto').value = ''; $('#ac-fotos').value = ''; $('#ac-n').textContent = ''; $('#ac-dlg').hidden = false;
  });
  $('#ac-cancelar').addEventListener('click', function () { $('#ac-dlg').hidden = true; });
  $('#ac-ok').addEventListener('click', function () {
    var txt = $('#ac-texto').value.trim(), fotos = Array.prototype.slice.call($('#ac-fotos').files || []);
    if (!txt) { $('#ac-texto').focus(); return; }
    var b = $('#ac-ok'); b.disabled = true;
    var id = E.carimbo(), pasta = 'semana/acontecimentos/' + id + '/', nomes = [];
    E.pedirSenha().then(function () {
      var cadeia = Promise.resolve();
      fotos.forEach(function (f, i) {
        cadeia = cadeia.then(function () {
          b.textContent = 'Enviando foto ' + (i + 1) + ' de ' + fotos.length;
          return reduzir(f).then(E.b64DeBlob).then(function (b64) {
            var nome = 'foto-' + String(i + 1).padStart(2, '0') + '.jpg'; nomes.push(nome);
            return E.tentar(function () { return E.gravar(pasta + nome, b64, 'Acontecimento: foto', 'spot-edicao', 'main'); });
          });
        });
      });
      return cadeia.then(function () {
        var ped = { versao: 1, texto: txt, fotos: nomes, criadoEm: new Date().toISOString() };
        return E.gravar(pasta + 'pedido.json', E.b64DeTexto(JSON.stringify(ped, null, 1)), 'Acontecimento: ' + txt.slice(0, 50), 'spot-edicao', 'main');
      });
    }).then(function () {
      $('#ac-dlg').hidden = true; window.__aviso('Recebido. Os dois posts aparecem aqui na semana.');
    }, function (e) { if (e && e.message !== 'cancelado') window.__aviso('Não enviou: ' + e.message, true); })
      .then(function () { b.disabled = false; b.textContent = 'Enviar'; });
  });

  /* ---------- carregar ---------- */
  function carregar() {
    return E.pedirSenha().then(function () { return E.lerJSON('semana/prontos.json', 'spot-edicao', 'main'); })
      .then(function (j) { dados = j || { semana: hojeBR(), posts: [] }; return M.carregarFontes(); })
      .then(function () {
        desenhar();
        var I = window.MesaInstagram; if (I && I.lista().length) I.atualizar().then(desenhar);
      })
      .catch(function (e) { if (e && e.message !== 'cancelado') window.__aviso('Não abriu a semana: ' + e.message, true); });
  }
  $('#pr-abrir').addEventListener('click', carregar);
  $('#sm-atualizar').addEventListener('click', carregar);
  var q = /tipo=/.test(location.search), a; try { a = localStorage.getItem('mesa-aba'); } catch (e) {}
  abas(q ? 'criar' : (a || 'semana'));
})();
