/* Plataforma: menu lateral (computador) e barra de baixo (celular), uma tela por endereço (#inicio, #posts/<id>...).
   Usa o que prontos.js, acervo.js e instagram.js já fazem; aqui só se escolhe o que aparece. */
(function () {
  'use strict';
  window.__plataforma = true;
  var E = window.MesaEdicao, M = window.MesaSlides;
  var $ = function (s) { return document.querySelector(s); };
  var esc = E.esc;

  var IC = {
    inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    agenda: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    posts: '<rect x="3" y="3" width="8" height="10" rx="1.5"/><rect x="13" y="3" width="8" height="6" rx="1.5"/><rect x="13" y="11" width="8" height="10" rx="1.5"/><rect x="3" y="15" width="8" height="6" rx="1.5"/>',
    videos: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    fotos: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    acont: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="3.5"/>',
    spot: '<path d="M12 3a6 6 0 0 1 6 6v3l2 3H4l2-3V9a6 6 0 0 1 6-6zM9.5 19a2.5 2.5 0 0 0 5 0"/>',
    pub: '<path d="M4 12.5 9 17.5 20 6.5"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    mais: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; }
  var MENU = [['inicio', 'Início'], ['agenda', 'Agenda'], ['posts', 'Posts'], ['videos', 'Vídeos'], ['fotos', 'Fotos'], ['acont', 'Acontecimentos'], '-', ['spot', '$pot'], ['pub', 'Agendados'], ['ajustes', 'Ajustes']];
  var BAIXO = [['inicio', 'Início'], ['agenda', 'Agenda'], ['posts', 'Posts'], ['videos', 'Vídeos'], ['mais', 'Mais']];
  var NOME = { inicio: 'Início', agenda: 'Agenda', posts: 'Posts', videos: 'Vídeos', fotos: 'Fotos', acont: 'Acontecimentos', spot: '$pot', pub: 'Agendados', ajustes: 'Ajustes', mais: 'Mais' };
  var SUB = {
    agenda: '',
    posts: 'Carrosséis, posts únicos e Stories. Abra um para revisar, pedir ajuste ou agendar.',
    videos: 'Vídeos para gravar, vídeos prontos e as suas gravações. Eu corto os melhores trechos e monto os vídeos curtos.',
    fotos: 'Fotos suas para os posts. Eu escolho a que combina com cada post e não repito.',
    acont: 'Conte o que aconteceu e eu monto os posts.',
    spot: 'Áudio do dia, caixa de entrada e o que está no ar no $pot.',
    pub: 'Tudo o que está na fila do Instagram, de qualquer aparelho: agendado, no ar e cancelado.',
    ajustes: 'Senha deste aparelho, ajuste automático e as chaves com data de vencimento.',
    mais: 'As outras partes do gerencial.'
  };

  /* ---------- dados e contas ---------- */
  function dados() { return window.__dadosSemana && window.__dadosSemana(); }
  function agora() { return new Date(); }
  function itens() { return window.__itens ? window.__itens() : []; }
  function estado(x) { return window.__estadoDe(x.p || x.v); }
  function paraAprovar(x) { return x.p && !estado(x) && new Date(x.q) > agora(); }
  function semDias(n) { return new Date(agora().getTime() + n * 864e5); }
  function contas() {
    var c = { posts: 0, videos: 0, ajustes: 0 }, d = dados();
    if (window.MesaFila && window.MesaFila.pronto()) c.pub = window.MesaFila.agendados().length;
    if (!d) return c;
    itens().forEach(function (x) {
      if (paraAprovar(x) && new Date(x.q) < semDias(7)) c.posts++;
      if (x.v && !x.v.arquivo && new Date(x.q) > agora() && new Date(x.q) < semDias(8)) c.videos++;
      var it = x.p || x.v; if (it.ajuste && it.ajuste.estado === 'sem-claude') c.ajustes++;
    });
    return c;
  }

  /* ---------- menu ---------- */
  function desenharMenu(raiz) {
    var c = contas();
    $('#pl-menu').innerHTML = MENU.map(function (m) {
      if (m === '-') return '<div class="pl-sep"></div>';
      var n = c[m[0]];
      return '<a href="#' + m[0] + '" class="' + (raiz === m[0] ? 'sel' : '') + '">' + ic(m[0]) + m[1] + (n ? '<span class="pl-n' + (m[0] === 'ajustes' ? ' alerta' : '') + '">' + n + '</span>' : '') + '</a>';
    }).join('');
    $('#pl-baixo').innerHTML = BAIXO.map(function (m) {
      var n = c[m[0]], sel = raiz === m[0] || (m[0] === 'mais' && ['fotos', 'acont', 'spot', 'pub', 'ajustes', 'mais'].indexOf(raiz) >= 0);
      return '<a href="#' + m[0] + '" class="' + (sel ? 'sel' : '') + '">' + ic(m[0]) + m[1] + (n ? '<span class="pl-n">' + n + '</span>' : '') + '</a>';
    }).join('');
  }

  /* ---------- miniaturas ---------- */
  function miniatura(p) {
    var post = window.__postDaSemana(p), c = document.createElement('canvas');
    c.width = M.W; c.height = M.altura(post); M.desenhar(c, post, 0); return c;
  }
  function ir(r) { if (location.hash.slice(1) === r) rota(); else location.hash = r; }
  window.__ir = ir;

  /* ---------- Início ---------- */
  function saudacao() {
    var h = Number(window.__partes(agora().toISOString()).hour);
    return h < 12 ? 'Bom dia, Diego.' : h < 18 ? 'Boa tarde, Diego.' : 'Boa noite, Diego.';
  }
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function hojeTexto() {
    var d = new Date(window.__hojeBR() + 'T12:00:00-03:00');
    var t = DIAS[d.getUTCDay()] + ', ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + '.';
    var j = dados(); if (!j) return t.charAt(0).toUpperCase() + t.slice(1);
    var hoje = window.__hojeBR(), evs = (j.eventos || []).filter(function (e) { return window.__partes(e.quando).dia === hoje; });
    if (evs.length) t += ' Hoje tem ' + evs.map(function (e) { return e.titulo.replace(/ \(.*\)$/, '') + (/T00:00/.test(e.quando) ? '' : ' às ' + window.__horaTxt(e.quando)); }).join(' e ') + '.';
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function pedido(tipo, rot, titulo, texto, bt, alvo) {
    return '<div class="cartao pl-ped ' + tipo + '"><div class="rot"><i></i>' + esc(rot) + '</div><b>' + esc(titulo) + '</b><p>' + esc(texto) + '</p>' +
      (bt ? '<a class="mini-bt" href="#' + alvo + '">' + esc(bt) + '</a>' : '') + '</div>';
  }
  function telaInicio() {
    $('#pl-h1').textContent = saudacao(); $('#pl-sub').textContent = hojeTexto();
    desenharFilaInicio();
    var ped = $('#in-pedidos'), sem = $('#in-semana');
    var j = dados();
    if (!j) {
      ped.innerHTML = '<div class="cartao pl-ped"><div class="rot"><i></i>Semana</div><b>Abra a semana para ver o que precisa de você</b><p>Os posts e vídeos ficam no seu GitHub privado. A senha fica lembrada neste aparelho.</p><button type="button" class="mini-bt" id="in-abrir">Abrir a semana</button></div>';
      $('#in-abrir').onclick = function () { window.__recarregarSemana(); };
      sem.innerHTML = ''; $('#in-sem-t').textContent = ''; return;
    }
    var l = itens(), c = contas(), html = '';
    var prox = l.filter(paraAprovar)[0];
    if (c.posts) html += pedido('', 'Posts', c.posts + (c.posts > 1 ? ' posts esperando a sua aprovação' : ' post esperando a sua aprovação'), 'O primeiro sai ' + window.__quandoTxt(prox.q) + '.', 'Revisar o primeiro', 'posts/' + prox.id);
    else html += pedido('ok', 'Posts', 'Nada esperando aprovação nos próximos 7 dias', 'Os próximos posts aparecem aqui quando eu montar.', 'Ver todos os posts', 'posts');
    var grav = l.filter(function (x) { return x.v && !x.v.arquivo && new Date(x.q) > agora(); });
    if (c.videos) {
      var g0 = grav[0], falado = grav.filter(function (x) { return /^Fala \(1 min/.test(x.v.roteiro || ''); }).length;
      html += pedido('', 'Vídeos', c.videos + (c.videos > 1 ? ' vídeos precisam de gravação' : ' vídeo precisa de gravação'), 'O primeiro até ' + window.__quandoTxt(g0.v.gravarAte || g0.q) + '. ' + (falado ? 'Os de 1 minuto são falados; os curtos podem ser você trabalhando, sem falar.' : 'Pode ser você trabalhando, sem falar. Eu corto e monto.'), 'Ver os roteiros', 'videos');
    }
    if (c.ajustes) html += pedido('alerta', 'Ajuste automático', 'Falta ligar o Claude no GitHub', c.ajustes + (c.ajustes > 1 ? ' pedidos de ajuste estão guardados.' : ' pedido de ajuste está guardado.') + ' Até lá eu faço por aqui na conversa.', 'Ver o que falta', 'ajustes');
    ped.innerHTML = html;
    // semana
    var base = new Date(j.semana + 'T12:00:00-03:00'), hoje = window.__hojeBR();
    var k = Math.max(0, Math.floor((new Date(hoje + 'T12:00:00-03:00') - base) / (7 * 864e5)));
    var ini = new Date(base.getTime() + k * 7 * 864e5), dias = [];
    for (var i = 0; i < 7; i++) dias.push(window.__partes(new Date(ini.getTime() + i * 864e5).toISOString()).dia);
    var p0 = window.__partes(dias[0] + 'T12:00:00-03:00'), p6 = window.__partes(dias[6] + 'T12:00:00-03:00');
    $('#in-sem-t').textContent = p0.day + '/' + p0.month + ' a ' + p6.day + '/' + p6.month;
    sem.innerHTML = '';
    dias.forEach(function (dia) {
      var d = new Date(dia + 'T12:00:00-03:00'), box = document.createElement('div');
      box.className = 'cartao pl-dia' + (dia === hoje ? ' hoje' : '');
      box.innerHTML = '<h3>' + (dia === hoje ? 'hoje' : DIAS[d.getUTCDay()].slice(0, 3)) + ' <span>' + d.getUTCDate() + '</span></h3>';
      (j.eventos || []).filter(function (e) { return window.__partes(e.quando).dia === dia; }).forEach(function (e) {
        box.insertAdjacentHTML('beforeend', '<div class="pl-ev">' + esc((/T00:00/.test(e.quando) ? '' : window.__horaTxt(e.quando) + ' ') + e.titulo.replace(/ \(.*\)$/, '')) + '</div>');
      });
      var doDia = l.filter(function (x) { return window.__partes(x.q).dia === dia; });
      doDia.forEach(function (x) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'pl-mini';
        var st = estado(x);
        if (st && st[0] === 'ag') b.classList.add('agendado'); else if (st && st[0] === 'ok') b.classList.add('noar');
        if (x.p) { b.appendChild(miniatura(x.p)); }
        else b.insertAdjacentHTML('beforeend', '<span class="pl-vid' + (x.v.arquivo ? '' : ' gravar') + '">' + (x.v.arquivo ? '▶' : 'gravar') + '</span>');
        var sit = st ? st[1].toLowerCase() : x.v ? (x.v.arquivo ? 'pronto' : 'falta gravar') : (new Date(x.q) < agora() ? 'não agendado' : 'para aprovar');
        b.insertAdjacentHTML('beforeend', '<span>' + esc((x.p ? x.p.titulo : x.v.titulo.replace(/^Vídeo [^:]*: /, ''))) + '<small>' + esc(window.__horaTxt(x.q) + ' · ' + sit) + '</small></span>');
        b.onclick = function () { ir((x.v ? 'videos/' : 'posts/') + x.id); };
        box.appendChild(b);
      });
      if (!doDia.length) box.insertAdjacentHTML('beforeend', '<span class="pl-nada">Nada marcado</span>');
      sem.appendChild(box);
    });
  }


  /* ---------- fila do Instagram (servidor) ---------- */
  function F() { return window.MesaFila; }
  function desenharFilaInicio() {
    var ag = $('#in-agendados'), pb = $('#in-pubs'); if (!ag || !F()) return;
    if (!F().pronto()) { ag.innerHTML = '<p class="pl-vazio">Abrindo a fila do Instagram…</p>'; pb.innerHTML = ''; return; }
    var l = F().agendados();
    $('#in-ag-t').textContent = l.length ? l.length + (l.length > 1 ? ' na fila' : ' na fila') : '';
    ag.innerHTML = l.length ? '' : '<p class="pl-vazio">Nada agendado. Abra um post e use "Publicar ou agendar".</p>';
    l.forEach(function (it) { ag.appendChild(F().linha(it)); });
    var lim = semDias(-4), saiu = F().itens().filter(function (it) { return it.sit === 'publicado' && new Date(it.hora) > lim; }).reverse().slice(0, 4);
    pb.innerHTML = saiu.length ? '' : '<p class="pl-vazio">Nada saiu nos últimos dias.</p>';
    saiu.forEach(function (it) { pb.appendChild(F().linha(it)); });
  }
  function telaPub() {
    var el = $('#pub-fila'); if (!F()) return;
    if (!F().pronto()) { el.innerHTML = '<p class="pl-vazio">Abrindo a fila do Instagram…</p>'; return; }
    var t = F().itens(), grupos = [
      ['Agendados', t.filter(function (x) { return x.sit === 'agendado' || x.sit === 'publicando'; })],
      ['Não publicaram', t.filter(function (x) { return x.sit === 'erro'; })],
      ['No ar', t.filter(function (x) { return x.sit === 'publicado'; }).reverse()],
      ['Cancelados', t.filter(function (x) { return x.sit === 'cancelado'; })]
    ];
    el.innerHTML = '';
    grupos.forEach(function (g) {
      if (!g[1].length && g[0] !== 'Agendados') return;
      el.insertAdjacentHTML('beforeend', '<h3 class="fl-sub">' + g[0] + ' (' + g[1].length + ')</h3>');
      var box = document.createElement('div'); box.className = 'fl-lista';
      if (!g[1].length) box.innerHTML = '<p class="pl-vazio">Nada agendado.</p>';
      g[1].forEach(function (it) { box.appendChild(F().linha(it)); });
      el.appendChild(box);
    });
  }
  function abrirFila(forcar) { if (F() && window.SpotSessao) window.SpotSessao.ler().then(function (t) { if (t || forcar) F().carregar(forcar).catch(function () {}); }); }
  document.addEventListener('mesa-fila', function () {
    var r = document.body.dataset.r;
    if (document.body.classList.contains('v-aberto')) return;
    desenharMenu(r);
    if (r === 'inicio') telaInicio(); else if (r === 'pub') telaPub(); else if (r === 'posts') telaPosts(); else if (r === 'agenda' && window.__desenharSemana) window.__desenharSemana();
  });

  /* ---------- Posts ---------- */
  var filtro = null;
  var FILTROS = [['semana', 'Próximos 7 dias'], ['aprovar', 'Todos para aprovar'], ['agendado', 'Agendados'], ['noar', 'No ar'], ['todos', 'Todos']];
  function classe(x) {
    var st = estado(x);
    if (st && st[0] === 'ok') return 'noar';
    if (st && (st[0] === 'ag' || /Agendado/.test(st[1]))) return 'agendado';
    if (!st && new Date(x.q) > agora()) return 'aprovar';
    return 'outro';
  }
  function cartaoPeca(x) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cartao pl-peca';
    var im = document.createElement('div'); im.className = 'img';
    if (x.p) im.appendChild(miniatura(x.p));
    else { b.classList.add('vid'); if (!x.v.arquivo) b.classList.add('gravar'); im.innerHTML = '<span class="pl-play">' + (x.v.arquivo ? '▶ Vídeo pronto' : /^Fala \(1 min/.test(x.v.roteiro || '') ? 'Falado, 1 minuto' : 'Sem fala, 10 s') + '</span>'; }
    b.appendChild(im);
    var st = estado(x) || (x.v ? (x.v.arquivo ? ['esp', 'Para aprovar'] : ['esp', 'Gravar até ' + window.__quandoTxt(x.v.gravarAte || x.q)]) : new Date(x.q) > agora() ? (window.__temEdicao && window.__temEdicao(x.id) ? ['', 'Com mudanças suas'] : ['esp', 'Para aprovar']) : ['', 'Não foi agendado']);
    if (st[0] === 'ag') b.classList.add('agendado'); else if (st[0] === 'ok') b.classList.add('noar');
    var it = x.p || x.v;
    var rot = x.v && !x.v.arquivo && x.v.roteiro ? '<span class="rot">' + esc(x.v.roteiro.replace(/\*/g, '').replace(/^Fala \(1 min[^)]*\):?\s*/, '')) + '</span>' : '';
    b.insertAdjacentHTML('beforeend', '<div class="txt"><b>' + esc(it.titulo) + '</b><small>' + esc((it.tipo || 'Vídeo') + ' · ' + window.__quandoTxt(x.q)) + '</small>' + rot + '<span class="chip ' + st[0] + '">' + esc(st[1]) + '</span></div>');
    b.onclick = function () { ir((x.v ? 'videos/' : 'posts/') + x.id); };
    return b;
  }
  function telaPosts() {
    var g = $('#ps-grade'), f = $('#ps-filtros');
    if (!dados()) { f.innerHTML = ''; g.innerHTML = '<p class="pl-vazio">Abra a semana para ver os posts. <button type="button" class="mini-bt">Abrir</button></p>'; g.querySelector('button').onclick = function () { window.__recarregarSemana(); }; return; }
    var l = itens().filter(function (x) { return x.p; }), n = {};
    var naSemana = function (x) { return classe(x) === 'aprovar' && new Date(x.q) < semDias(7); };
    l.forEach(function (x) { var k = classe(x); n[k] = (n[k] || 0) + 1; if (naSemana(x)) n.semana = (n.semana || 0) + 1; });
    n.todos = l.length;
    if (!filtro) filtro = n.semana ? 'semana' : n.aprovar ? 'aprovar' : 'todos';
    f.innerHTML = FILTROS.map(function (x) { return '<button type="button" data-f="' + x[0] + '" class="' + (filtro === x[0] ? 'sel' : '') + '">' + x[1] + '<i>' + (n[x[0]] || 0) + '</i></button>'; }).join('');
    Array.prototype.forEach.call(f.querySelectorAll('button'), function (b) { b.onclick = function () { filtro = b.dataset.f; telaPosts(); }; });
    var mostrar = l.filter(function (x) { return filtro === 'todos' || (filtro === 'semana' ? naSemana(x) : classe(x) === filtro); });
    if (filtro === 'todos') mostrar.sort(function (a, b) { return new Date(b.q) - new Date(a.q); });
    g.innerHTML = '';
    if (!mostrar.length) g.innerHTML = '<p class="pl-vazio">' + (filtro === 'agendado' ? 'Nenhum post agendado ainda. Abra um post e use "Publicar ou agendar".' : filtro === 'noar' ? 'Nenhum post publicado pelo gerencial ainda.' : 'Nada aqui.') + '</p>';
    mostrar.forEach(function (x) { g.appendChild(cartaoPeca(x)); });
  }

  /* ---------- Vídeos ---------- */
  function telaVideos() {
    var el = $('#pl-vsem'); el.innerHTML = '';
    if (!dados()) { el.innerHTML = '<p class="pl-vazio">Abra a semana para ver os vídeos para gravar e os prontos. <button type="button" class="mini-bt">Abrir</button></p>'; el.querySelector('button').onclick = function () { window.__recarregarSemana(); }; }
    else {
      var vs = itens().filter(function (x) { return x.v && new Date(x.q) > semDias(-1); });
      var gravar = vs.filter(function (x) { return !x.v.arquivo; }), prontos = vs.filter(function (x) { return x.v.arquivo; });
      if (prontos.length) {
        el.insertAdjacentHTML('beforeend', '<h2 class="pl-h2">Prontos para aprovar</h2>');
        var g1 = document.createElement('div'); g1.className = 'pl-grade'; prontos.forEach(function (x) { g1.appendChild(cartaoPeca(x)); }); el.appendChild(g1);
      }
      if (gravar.length) {
        el.insertAdjacentHTML('beforeend', '<h2 class="pl-h2">Para gravar <small>roteiro pronto em cada um</small></h2>');
        var g2 = document.createElement('div'); g2.className = 'pl-grade'; gravar.forEach(function (x) { g2.appendChild(cartaoPeca(x)); }); el.appendChild(g2);
      }
    }
    el.insertAdjacentHTML('beforeend', '<h2 class="pl-h2">Suas gravações</h2>');
    if (window.SpotSessao) window.SpotSessao.ler().then(function (t) { if (t) window.__listarVideos(); });
  }

  /* ---------- Publicados, Ajustes, Mais ---------- */
  function telaAjustes() {
    var c = contas();
    var linhas = [
      ['Ajuste automático dos posts', c.ajustes ? c.ajustes + (c.ajustes > 1 ? ' pedidos guardados' : ' pedido guardado') + ' esperando a chave do Claude no GitHub. Até lá eu faço os ajustes por aqui na conversa.' : 'O botão "Pedir ajuste ao Claude" grava o pedido no GitHub. O ajuste sozinho precisa da chave do Claude no GitHub (passo a passo com o Work).', c.ajustes ? ['esp', 'Falta ligar'] : ['', 'Ver com o Work']],
      ['Senha deste aparelho', 'Fica lembrada por 30 dias. Saia se o aparelho não for só seu.', null, '<button type="button" class="mini-bt" id="aj-sair">Sair deste aparelho</button>'],
      ['Chave do gerencial no GitHub', 'Vence em 04/03/2027. Renovar antes.', ['', '04/03/2027']],
      ['Relógio do Instagram (Cloudflare)', 'Publica os agendados na hora. A chave vence em 08/12/2027.', ['', '08/12/2027']],
      ['Avisos do $pot no celular', 'A chave dos avisos vence em 05/03/2027.', ['', '05/03/2027']],
      ['Mais ajustes do $pot', 'Publicar direto, áudio e caixa de entrada.', null, '<a class="mini-bt" href="../?spot#ajustes">Abrir</a>']
    ];
    $('#aj-cartoes').innerHTML = '<div class="cartao" style="max-width:760px">' + linhas.map(function (l) {
      return '<div class="aj-linha"><div><b>' + esc(l[0]) + '</b><small>' + esc(l[1]) + '</small></div>' + (l[2] ? '<span class="chip ' + l[2][0] + '">' + esc(l[2][1]) + '</span>' : '') + (l[3] || '') + '</div>';
    }).join('') + '</div>';
    $('#aj-sair').onclick = function () {
      if (!confirm('Sair deste aparelho? Na próxima vez o gerencial pede a senha de novo.')) return;
      window.SpotSessao.sair().then(function () { location.reload(); });
    };
  }
  function telaMais() {
    var s = $('#sec-mais');
    if (!s) { s = document.createElement('section'); s.id = 'sec-mais'; s.className = 'pl-sec'; $('#sec-inicio').parentNode.insertBefore(s, $('#sec-inicio')); }
    var c = contas();
    s.innerHTML = '<div class="cartao" style="max-width:760px">' + [['fotos', 'Fotos'], ['acont', 'Acontecimentos'], ['spot', '$pot'], ['pub', 'Agendados'], ['ajustes', 'Ajustes']].map(function (m) {
      return '<a class="aj-linha" style="text-decoration:none;color:inherit;align-items:center" href="#' + m[0] + '"><span style="display:flex;gap:12px;align-items:center">' + ic(m[0]).replace('<svg', '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"') + '<b>' + m[1] + '</b></span>' + (c[m[0]] ? '<span class="pl-n alerta">' + c[m[0]] + '</span>' : '<span style="color:var(--fraco)">›</span>') + '</a>';
    }).join('') + '</div>';
    s.style.display = 'block';
  }

  /* ---------- rotas ---------- */
  var origem = 'posts', passos = 0, ultima = null;
  function rota() {
    var r = (location.hash || '#inicio').slice(1) || 'inicio', p = r.split('/'), raiz = p[0];
    if (!NOME[raiz]) { raiz = 'inicio'; p = ['inicio']; }
    var sm = $('#sec-mais'); if (sm) sm.style.display = 'none';
    var aberto = p.length > 1 && (raiz === 'posts' || raiz === 'videos');
    document.body.dataset.r = raiz;
    document.body.classList.toggle('v-videos', raiz === 'videos' && !aberto);
    document.body.classList.toggle('v-fotos', raiz === 'fotos');
    desenharMenu(raiz);
    if (aberto) {
      if (ultima && ultima.split('/').length === 1) origem = ultima;
      else if (!ultima || ultima === r) origem = raiz;
      var lab = document.querySelector('#ab-voltar'); lab.lastChild.textContent = NOME[origem] || 'Voltar';
      lab.setAttribute('aria-label', 'Voltar para ' + (NOME[origem] || 'a tela anterior'));
      var id = p.slice(1).join('/');
      if (raiz === 'videos' && id === 'novo') id = 'video';
      else if (id === 'novo') { id = window.__novo ? 'novo' : 'rascunho'; window.__novo = false; }
      var precisa = ['novo', 'rascunho', 'video'].indexOf(id) < 0;
      if (precisa && !dados()) { // abre sozinho quando a semana carregar; até lá, a tela da lista com o botão de abrir
        $('#pl-h1').textContent = NOME[raiz]; $('#pl-sub').textContent = SUB[raiz] || '';
        if (raiz === 'posts') telaPosts(); else telaVideos();
        ultima = r; return;
      }
      window.__focar(id);
      document.title = 'Gerencial da Mesa';
      ultima = r; return;
    }
    if (document.body.classList.contains('v-aberto')) window.__mostrarSemana();
    $('#pl-h1').textContent = NOME[raiz]; $('#pl-sub').textContent = SUB[raiz] || '';
    document.title = NOME[raiz] + ' · Gerencial da Mesa';
    if (raiz === 'inicio') telaInicio();
    else if (raiz === 'agenda') { $('#pl-h1').textContent = 'Agenda'; if (window.__desenharSemana) window.__desenharSemana(); }
    else if (raiz === 'posts') telaPosts();
    else if (raiz === 'videos') telaVideos();
    else if (raiz === 'fotos') { if (window.SpotSessao) window.SpotSessao.ler().then(function (t) { if (t) window.__listarFotos(); }); }
    else if (raiz === 'ajustes') telaAjustes();
    else if (raiz === 'mais') telaMais();
    else if (raiz === 'pub') { telaPub(); abrirFila(true); }
    window.scrollTo(0, 0);
    ultima = r;
  }
  window.addEventListener('hashchange', function () { passos++; rota(); });
  window.__voltar = function () {
    if (passos > 0) { passos -= 2; history.back(); } else location.hash = origem;
  };
  window.__aba = function (q) { ir(q === 'semana' ? 'agenda' : q); };
  window.__aoCarregar = function () { rota(); abrirFila(); };

  // peças que mudam de lugar
  var igl = $('#ig-lista'); if (igl) $('#pub-lista').appendChild(igl);
  var pubd = document.querySelector('details.publicadas'); if (pubd) pubd.hidden = true;
  $('#pub-atualizar').onclick = function () { abrirFila(true); };
  $('#ac-abrir').onclick = function () { $('#sm-acont').click(); };
  $('#pl-atualizar').onclick = function () { window.__recarregarSemana(); };
  var sub = document.querySelector('#sec-videos .av-topo h2'); if (sub) sub.hidden = true;
  var subf = document.querySelector('#sec-fotos .av-topo h2'); if (subf) subf.hidden = true;

  rota();
  abrirFila();
})();
