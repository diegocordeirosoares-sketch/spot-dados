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
    mais: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    modelos: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    refs: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    criar: '<path d="M12 5v14M5 12h14"/>',
    capas: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M9 15h6M9 18h4"/>',
    editor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M3 20h18M7 17v3M12 17v3M17 17v3"/>',
    carrossel: '<rect x="6" y="4" width="12" height="16" rx="1.5"/><path d="M3 7v10M21 7v10"/>',
    acervo: '<path d="M3 7.5h18v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M5 4.5h14M8 12h8"/>',
    radar: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 18 6"/>',
    resultados: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    contatos: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>'
  };
  IC.posts = '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9.5" cy="9.5" r="1.8"/><path d="m20 15-4.5-4.5L6 20"/>';
  function ic(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; }
  var MENU = [['inicio', 'Hoje'], ['agenda', 'Planejamento'], ['modelos', 'Modelos'], ['refs', 'Referências'], '-', ['carrossel', 'Carrossel'], ['posts', 'Post'], ['videos', 'Vídeo'], ['editor', 'Editor de vídeo'], ['capas', 'Capas de Reel'], ['acervo', 'Acervo'], '-', ['radar', 'Radar'], ['resultados', 'Resultados'], ['spot', 'App $pot'], ['contatos', 'Contatos'], '-', ['pub', 'Agendados'], ['acont', 'Acontecimentos']];
  var AREAS = MENU.filter(function (m) { return m !== '-'; }).concat([['ajustes', 'Ajustes']]);
  var BAIXO = [['inicio', 'Hoje'], ['agenda', 'Semana'], ['criar', 'Criar'], ['spot', '$pot'], ['mais', 'Mais']];
  var NOME = { inicio: 'Hoje', agenda: 'Planejamento', carrossel: 'Carrossel', posts: 'Post', videos: 'Vídeo', editor: 'Editor de vídeo', modelos: 'Modelos', refs: 'Referências', capas: 'Capas de Reel', acervo: 'Acervo', radar: 'Radar', resultados: 'Resultados', acont: 'Acontecimentos', spot: '$pot', pub: 'Agendados', contatos: 'Contatos', ajustes: 'Ajustes', mais: 'Todas as áreas' };
  var OLHO = { agenda: 'Planejamento', carrossel: 'Produção', posts: 'Produção', videos: 'Produção', editor: 'Estúdio / Vídeo', modelos: 'Identidade visual', refs: 'Estúdio', capas: 'Estúdio / Instagram', acervo: 'Seu material', radar: 'Pauta', resultados: 'Instagram', acont: 'Pauta', spot: 'App $pot', contatos: 'App $pot', pub: 'Distribuição', ajustes: 'Sua mesa', mais: 'Sua mesa' };
  var H1 = { contatos: 'Quem topou conversar', agenda: 'Uma ideia. Uma semana.', modelos: 'Modelos da Mesa', acervo: 'Suas fotos e gravações', radar: 'Radar editorial', spot: '$pot' };
  var SUB = {
    agenda: '',
    carrossel: 'Só os carrosséis. Abra um para revisar página por página, pedir ajuste ou agendar.',
    posts: 'Posts de uma imagem só e Stories. Abra um para revisar, pedir ajuste ou agendar.',
    videos: 'Vídeos prontos para aprovar e vídeos para gravar. As suas gravações e os trechos ficam no Acervo.',
    editor: 'Cada frase da sua fala ganha o que entra na tela: cartões, número, gráfico, frase digitando, zoom. Veja ao vivo, mude o que quiser ou peça por escrito ou falando.',
    acervo: 'Tudo o que você subiu. Apague o que não quer, marque os trechos bons e descarte os ruins: eu só uso o que você deixou.',
    radar: 'Ideias para as próximas semanas, cada uma com o motivo e como saber se deu certo.',
    resultados: 'Como cada post foi no Instagram.',
    acont: 'Conte o que aconteceu e eu monto os posts.',
    spot: 'Áudio do dia, caixa de entrada e o que está no ar no $pot.',
    contatos: 'Quem deu o telefone no Perfil do app e marcou que aceita ser procurado por você para falar da experiência. A lista só aparece aqui, para você, e nunca fica no GitHub.',
    pub: 'Tudo o que está na fila do Instagram, de qualquer aparelho: agendado, no ar e cancelado.',
    ajustes: 'Senha deste aparelho, ajuste automático e as chaves com data de vencimento.',
    mais: 'Escolha onde continuar.',
    modelos: 'Escolha uma estrutura, guarde as preferidas ou comece do zero.',
    capas: 'Compare a capa inteira e o recorte no perfil e no Feed. A abertura do vídeo é uma escolha separada.',
    refs: 'Guarde uma ideia que viu na internet e diga o que chamou a sua atenção. Eu uso nas próximas peças.'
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
    var aj = $('#pl-ajustes'); if (aj) { aj.className = 'pl-ajustes' + (raiz === 'ajustes' ? ' sel' : ''); aj.innerHTML = ic('ajustes') + 'Ajustes' + (c.ajustes ? '<span class="pl-n alerta">' + c.ajustes + '</span>' : ''); }
    var noMais = c.posts + c.videos + (c.ajustes || 0);
    $('#pl-baixo').innerHTML = BAIXO.map(function (m) {
      var n = m[0] === 'mais' ? noMais : m[0] === 'criar' ? 0 : c[m[0]], sel = raiz === m[0] || (m[0] === 'mais' && ['carrossel', 'posts', 'videos', 'editor', 'capas', 'modelos', 'refs', 'acervo', 'radar', 'resultados', 'contatos', 'acont', 'pub', 'ajustes', 'mais'].indexOf(raiz) >= 0);
      return '<a href="#' + m[0] + '" class="' + (sel ? 'sel' : '') + (m[0] === 'criar' ? ' pl-criar' : '') + '">' + ic(m[0]) + m[1] + (n ? '<span class="pl-n">' + n + '</span>' : '') + '</a>';
    }).join('');
    var cr = $('#pl-baixo .pl-criar'); if (cr) cr.onclick = function (e) { e.preventDefault(); abrirCriar(); };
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
  function saudacaoCurta() { return saudacao().replace(/\.$/, ''); }
  function linhaPed(o) { // uma decisão: miniatura, o que fazer, quando, botão
    var d = document.createElement('div'); d.className = 'hj-ped' + (o.cls ? ' ' + o.cls : '');
    var th = document.createElement('div'); th.className = 'hj-th';
    if (o.canvas) th.appendChild(o.canvas); else th.innerHTML = o.th || '';
    d.appendChild(th);
    d.insertAdjacentHTML('beforeend', '<div class="hj-pt"><b>' + esc(o.t) + '</b><small>' + esc(o.s) + '</small></div>');
    if (o.bt) { var a = document.createElement('a'); a.className = 'mini-bt'; a.href = '#' + o.alvo; a.textContent = o.bt; d.appendChild(a); }
    return d;
  }
  var SVG_V = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  function tipoTxt(p) { var post = window.__postDaSemana(p); return post.slides.length > 1 ? 'carrossel de ' + post.slides.length : 'post único'; }
  function semanaAtual() {
    var j = dados(); if (!j) return null;
    var base = new Date(j.semana + 'T12:00:00-03:00'), hoje = window.__hojeBR();
    var k = Math.max(0, Math.floor((new Date(hoje + 'T12:00:00-03:00') - base) / (7 * 864e5)));
    var ini = new Date(base.getTime() + k * 7 * 864e5), dias = [];
    for (var i = 0; i < 7; i++) dias.push(window.__partes(new Date(ini.getTime() + i * 864e5).toISOString()).dia);
    return { dias: dias, tema: (j.temas && j.temas[dias[0]]) || (k ? '' : j.tema) || '' };
  }
  function contadores() {
    var el = $('#hj-cont'), l = itens(), c = contas(), sete = semDias(7);
    var prox = l.filter(function (x) { return new Date(x.q) > agora() && new Date(x.q) < sete; });
    var rev = prox.filter(function (x) { return (x.p && paraAprovar(x)) || (x.v && x.v.arquivo && !estado(x)); }).length;
    var feitos = prox.filter(function (x) { var st = estado(x); return st && (st[0] === 'apr' || st[0] === 'ag' || st[0] === 'ok'); }).length;
    var grav = l.filter(function (x) { return x.v && !x.v.arquivo && new Date(x.q) > agora() && new Date(x.q) < semDias(8); }).length;
    var aj = l.filter(function (x) { var it = x.p || x.v; return it.ajuste && it.ajuste.estado !== 'feito' && new Date(x.q) > agora(); }).length;
    var ag = F() && F().pronto() ? F().agendados() : null, a0 = ag && ag[0];
    var pct = prox.length ? Math.round(feitos / prox.length * 100) : 0;
    el.innerHTML =
      '<a class="hj-c escuro" href="#posts"><span class="hj-cr"><i>Para revisar</i><i>Próximos 7 dias</i></span><span class="hj-n">' + rev + '<small>/ ' + prox.length + '</small></span><span class="hj-cl">' + (rev ? 'Peças prontas para a sua aprovação' : 'Nada esperando a sua aprovação') + '</span><span class="hj-barra"><i style="width:' + pct + '%"></i></span></a>' +
      '<a class="hj-c amarelo" href="#videos"><span class="hj-cr"><i>Em preparação</i><i>' + (grav + aj) + (grav + aj === 1 ? ' trabalho' : ' trabalhos') + '</i></span><span class="hj-n">' + (grav + aj) + '</span><span class="hj-cl">' + (grav ? grav + (grav > 1 ? ' vídeos para gravar' : ' vídeo para gravar') : 'Nenhum vídeo para gravar') + (aj ? ', ' + aj + (aj > 1 ? ' ajustes em andamento' : ' ajuste em andamento') : '') + '</span></a>' +
      '<a class="hj-c claro" href="#pub"><span class="hj-cr"><i class="hj-pt-verde">Agendado</i></span><span class="hj-n">' + (ag ? ag.length : '·') + '<small>' + (ag && ag.length === 1 ? 'conteúdo' : 'conteúdos') + '</small></span><span class="hj-cl">' + (a0 ? esc(window.__quandoTxt(a0.quando)) + ' · ' + esc((a0.destinos || []).map(function (d) { return d === 'feed' ? 'Feed' : d === 'stories' ? 'Stories' : 'Reels'; }).join(' e ')) : ag ? 'Nada agendado ainda' : 'Abrindo a fila do Instagram…') + '</span></a>';
    void c;
  }
  function temaCartao() {
    var el = $('#hj-tema'), sa = semanaAtual();
    if (!sa) { el.innerHTML = '<span class="hj-olho">Tema da semana</span><h3 class="hj-tt">Abra a semana para ver o tema</h3><p class="nota">Os posts ficam no seu GitHub privado.</p>'; return; }
    var l = itens().filter(function (x) { return sa.dias.indexOf(window.__partes(x.q).dia) >= 0; });
    var n = { c: 0, p: 0, v: 0 }; l.forEach(function (x) { if (x.v) n.v++; else if (window.__postDaSemana(x.p).slides.length > 1) n.c++; else n.p++; });
    var partes = []; if (n.c) partes.push(n.c + (n.c > 1 ? ' carrosséis' : ' carrossel')); if (n.p) partes.push(n.p + (n.p > 1 ? ' posts únicos' : ' post único')); if (n.v) partes.push(n.v + (n.v > 1 ? ' vídeos' : ' vídeo'));
    el.innerHTML = '<div class="hj-tx"><span class="hj-olho">Tema da semana</span><h3 class="hj-tt">' + esc(sa.tema || 'Semana sem tema definido') + '</h3><p class="nota">' + esc(l.length + (l.length === 1 ? ' peça' : ' peças') + (partes.length ? ': ' + partes.join(', ') : '')) + '.</p><button type="button" class="bt-az" id="hj-lote">Revisar a semana</button></div><img class="hj-foto" src="../../app/imagens/diego.jpg" alt="">';
    $('#hj-lote').onclick = function () { abrirLote(sa.dias); };
  }
  function telaInicio() {
    $('#pl-olho').textContent = saudacaoCurta(); $('#pl-h1').textContent = 'Sua semana, em ordem.'; $('#pl-sub').textContent = hojeTexto();
    desenharFilaInicio(); contadores(); temaCartao();
    var ped = $('#in-pedidos'), sem = $('#in-semana');
    var j = dados();
    if (!j) {
      ped.innerHTML = '<div class="hj-ped"><div class="hj-th"></div><div class="hj-pt"><b>Abra a semana para ver o que precisa de você</b><small>A senha fica lembrada neste aparelho.</small></div><button type="button" class="mini-bt" id="in-abrir">Abrir a semana</button></div>';
      $('#in-abrir').onclick = function () { window.__recarregarSemana(); };
      $('#in-ped-n').textContent = ''; sem.innerHTML = ''; $('#in-sem-t').textContent = ''; return;
    }
    var l = itens(), rows = [];
    var aprovar = l.filter(paraAprovar).filter(function (x) { return new Date(x.q) < semDias(7); });
    aprovar.slice(0, 3).forEach(function (x) { rows.push(linhaPed({ canvas: miniatura(x.p), t: 'Revisar: ' + x.p.titulo, s: 'Sai ' + window.__quandoTxt(x.q) + ' · ' + tipoTxt(x.p), bt: 'Revisar', alvo: 'posts/' + x.id })); });
    l.filter(function (x) { return x.v && x.v.arquivo && !estado(x) && new Date(x.q) > agora() && new Date(x.q) < semDias(7); }).slice(0, 2).forEach(function (x) {
      rows.push(linhaPed({ th: '<span class="hj-vid">' + SVG_V + '</span>', t: 'Assistir e aprovar: ' + x.v.titulo.replace(/^Vídeo [^:]*: /, ''), s: 'Sai ' + window.__quandoTxt(x.q) + ' · Reels', bt: 'Assistir', alvo: 'videos/' + x.id }));
    });
    l.filter(function (x) { return x.v && !x.v.arquivo && new Date(x.q) > agora() && new Date(x.q) < semDias(8); }).slice(0, 2).forEach(function (x) {
      rows.push(linhaPed({ th: '<span class="hj-vid gravar">' + SVG_V + '</span>', t: 'Gravar: ' + x.v.titulo.replace(/^Vídeo [^:]*: /, ''), s: 'Até ' + window.__quandoTxt(x.v.gravarAte || x.q) + (/^Fala \(1 min/.test(x.v.roteiro || '') ? ' · falado, 1 minuto' : ' · sem fala, você trabalhando'), bt: 'Roteiro', alvo: 'videos/' + x.id, cls: 'amarelo' }));
    });
    if (F() && F().pronto()) F().itens().filter(function (it) { return it.sit === 'erro' || (it.repetido && it.sit === 'agendado'); }).slice(0, 2).forEach(function (it) {
      rows.push(linhaPed({ th: '<span class="hj-alerta">!</span>', t: (it.sit === 'erro' ? 'Não publicou: ' : 'Pode estar repetido: ') + it.titulo, s: it.sit === 'erro' ? 'Veja o erro em Agendados' : it.repetido, bt: 'Ver', alvo: 'pub', cls: 'alerta' }));
    });
    var c = contas();
    if (c.ajustes) rows.push(linhaPed({ th: '<span class="hj-alerta">!</span>', t: 'Falta ligar o ajuste automático', s: c.ajustes + (c.ajustes > 1 ? ' pedidos guardados' : ' pedido guardado') + '. Até lá eu faço por aqui na conversa.', bt: 'Ver', alvo: 'ajustes', cls: 'alerta' }));
    var total = rows.length;
    if (rows.length > 5) { var resto = rows.length - 4; rows = rows.slice(0, 4); rows.push(linhaPed({ th: '<span class="hj-mais">+' + resto + '</span>', t: 'Mais ' + resto + (resto > 1 ? ' decisões' : ' decisão'), s: 'Posts para revisar e vídeos para gravar', bt: 'Ver posts', alvo: 'posts' })); }
    ped.innerHTML = '';
    if (!rows.length) ped.innerHTML = '<p class="pl-vazio">Nada esperando você agora. Os próximos posts aparecem aqui quando eu montar.</p>';
    rows.forEach(function (r) { ped.appendChild(r); });
    $('#in-ped-n').textContent = total ? total + (total > 1 ? ' decisões' : ' decisão') : '';
    // semana
    var dias = semanaAtual().dias, hoje = window.__hojeBR();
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
  document.addEventListener('mesa-recusados', function () {
    var r = document.body.dataset.r;
    if (document.body.classList.contains('v-aberto')) return;
    if (r === 'posts' || r === 'carrossel' || r === 'videos' || r === 'inicio') rota();
    else if (r === 'agenda' && window.__desenharSemana) window.__desenharSemana();
  });
  function abrirFila(forcar) { if (F() && window.SpotSessao) window.SpotSessao.ler().then(function (t) { if (t || forcar) F().carregar(forcar).catch(function () {}); }); }
  document.addEventListener('mesa-fila', function () {
    var r = document.body.dataset.r;
    if (document.body.classList.contains('v-aberto')) return;
    desenharMenu(r);
    if (r === 'agenda') extrasAgenda();
    if (r === 'inicio') telaInicio(); else if (r === 'pub') telaPub(); else if (r === 'posts') telaPosts(); else if (r === 'carrossel') telaPosts(true); else if (r === 'agenda' && window.__desenharSemana) window.__desenharSemana();
  });

  /* ---------- Posts ---------- */
  var filtros = {};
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
  function eCarrossel(x) { return x.p && window.__postDaSemana(x.p).slides.length > 1; }
  function recusado(x) { return window.__recusado && window.__recusado(x.id); }
  function telaPosts(carr) {
    var g = $('#ps-grade'), f = $('#ps-filtros');
    if (!dados()) { f.innerHTML = ''; g.innerHTML = '<p class="pl-vazio">Abra a semana para ver os ' + (carr ? 'carrosséis' : 'posts') + '. <button type="button" class="mini-bt">Abrir</button></p>'; g.querySelector('button').onclick = function () { window.__recarregarSemana(); }; return; }
    var todos = (window.__itensTodos ? window.__itensTodos() : itens()).filter(function (x) { return x.p && !!eCarrossel(x) === !!carr; });
    var l = todos.filter(function (x) { return !recusado(x); }), rec = todos.filter(recusado), n = {};
    var naSemana = function (x) { return classe(x) === 'aprovar' && new Date(x.q) < semDias(7); };
    l.forEach(function (x) { var k = classe(x); n[k] = (n[k] || 0) + 1; if (naSemana(x)) n.semana = (n.semana || 0) + 1; });
    n.todos = l.length;
    var k = carr ? 'c' : 'p', filtro = filtros[k];
    if (!filtro) filtro = filtros[k] = n.semana ? 'semana' : n.aprovar ? 'aprovar' : 'todos';
    f.innerHTML = FILTROS.map(function (x) { return '<button type="button" data-f="' + x[0] + '" class="' + (filtro === x[0] ? 'sel' : '') + '">' + x[1] + '<i>' + (n[x[0]] || 0) + '</i></button>'; }).join('');
    Array.prototype.forEach.call(f.querySelectorAll('button'), function (b) { b.onclick = function () { filtros[k] = b.dataset.f; telaPosts(carr); }; });
    var mostrar = l.filter(function (x) { return filtro === 'todos' || (filtro === 'semana' ? naSemana(x) : classe(x) === filtro); });
    if (filtro === 'todos') mostrar.sort(function (a, b) { return new Date(b.q) - new Date(a.q); });
    g.innerHTML = '';
    if (!mostrar.length) g.innerHTML = '<p class="pl-vazio">' + (filtro === 'agendado' ? 'Nenhum post agendado ainda. Abra um post e use "Publicar ou agendar".' : filtro === 'noar' ? 'Nenhum post publicado pelo gerencial ainda.' : 'Nada aqui.') + '</p>';
    mostrar.forEach(function (x) { g.appendChild(cartaoPeca(x)); });
    if (rec.length) {
      var d = document.createElement('details'); d.className = 'pl-recusados';
      d.innerHTML = '<summary>Versões recusadas <i>' + rec.length + '</i></summary><div class="pl-grade"></div>';
      rec.forEach(function (x) {
        var c = cartaoPeca(x); c.classList.add('recusado');
        var w = document.createElement('div'); w.className = 'pl-rec'; w.appendChild(c);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mini-bt'; b.textContent = 'Desfazer';
        b.onclick = function () { window.__recusar(x, false).then(function () { telaPosts(carr); }); };
        w.appendChild(b); d.querySelector('.pl-grade').appendChild(w);
      });
      g.appendChild(d);
    }
  }

  /* ---------- Vídeos ---------- */
  function telaVideos() {
    var el = $('#pl-vsem'); el.innerHTML = '';
    if (!dados()) { el.innerHTML = '<p class="pl-vazio">Abra a semana para ver os vídeos para gravar e os prontos. <button type="button" class="mini-bt">Abrir</button></p>'; el.querySelector('button').onclick = function () { window.__recarregarSemana(); }; }
    else {
      var vs = itens().filter(function (x) { return x.v && new Date(x.q) > semDias(-1) && !recusado(x); });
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
    el.insertAdjacentHTML('afterbegin', '<div class="cartao pl-ir-acervo ev-chamada"><div><b>Editor de vídeo com motion pela fala</b><small>Cada frase vira cartão, número, gráfico ou frase digitando, no ritmo da sua fala. Você vê ao vivo e corrige por escrito ou falando.</small></div><a class="bt-az" href="#editor">Abrir o editor</a></div>');
    el.insertAdjacentHTML('beforeend', '<div class="cartao pl-ir-acervo"><div><b>Suas gravações e trechos estão no Acervo</b><small>Suba vídeos novos, marque os trechos bons e descarte os que não gostou. Eu alterno as cenas para não repetir a mesma imagem.</small></div><a class="bt-az" href="#acervo/videos">Abrir o Acervo</a></div>');
  }

  /* ---------- Acervo: fotos e gravações ---------- */
  var acAba = 'fotos';
  function telaAcervo(qual) {
    if (qual) acAba = qual;
    var ab = $('#ac-abas');
    if (!ab) { ab = document.createElement('div'); ab.id = 'ac-abas'; ab.className = 'pl-filtros'; $('#sec-videos').parentNode.insertBefore(ab, $('#sec-videos')); }
    ab.innerHTML = [['fotos', 'Fotos'], ['videos', 'Gravações e trechos']].map(function (a) { return '<button type="button" data-a="' + a[0] + '" class="' + (acAba === a[0] ? 'sel' : '') + '">' + a[1] + '</button>'; }).join('');
    Array.prototype.forEach.call(ab.querySelectorAll('button'), function (b) { b.onclick = function () { ir('acervo/' + b.dataset.a); }; });
    document.body.classList.toggle('v-videos', acAba === 'videos');
    document.body.classList.toggle('v-fotos', acAba === 'fotos');
    if (window.SpotSessao) window.SpotSessao.ler().then(function (t) { if (t) { if (acAba === 'videos') window.__listarVideos(); else window.__listarFotos(); } });
  }

  /* ---------- Radar e Resultados ---------- */
  function telaRadar() {
    var s = secao('radar');
    s.innerHTML = '<p class="pl-vazio">Carregando as ideias…</p>';
    var mostrar = function (r) {
      var l = (r && r.ideias) || [];
      if (!l.length) { s.innerHTML = '<div class="cartao pl-breve"><b>O Radar começa na próxima semana.</b><p class="nota">Toda quarta eu deixo aqui de 5 a 8 ideias para a semana seguinte: o fato, o porquê, o formato sugerido e o teste que vai mostrar se deu certo. Você aceita, descarta ou pede outra.</p></div>'; return; }
      s.innerHTML = '<div class="pl-grade">' + l.map(function (i) {
        return '<div class="cartao rd-ideia"><span class="chip">' + esc(i.formato || 'Ideia') + '</span><b class="pl-serif">' + esc(i.titulo) + '</b><p class="nota">' + esc(i.porque || '') + '</p>' + (i.teste ? '<small>Como saber se deu certo: ' + esc(i.teste) + '</small>' : '') + '</div>';
      }).join('') + '</div>';
    };
    if (window.SpotSessao) window.SpotSessao.ler().then(function (t) {
      if (!t) return mostrar(null);
      E.lerJSON('semana/radar.json', 'spot-edicao').then(mostrar, function () { mostrar(null); });
    });
  }
  function telaResultados() {
    var s = secao('resultados');
    s.innerHTML = '<div class="cartao pl-breve"><b>Os números ainda não chegam.</b><p class="nota">A chave do Instagram que o gerencial usa publica, mas não lê métricas. Assim que o Work trocar a chave (o passo a passo já está com ele), esta tela mostra alcance, salvamentos, compartilhamentos e quanto do Reels as pessoas assistem. Número que o Instagram não entregar aparece como Indisponível, nunca como zero.</p></div>';
  }
  function secao(id) {
    var s = $('#sec-' + id);
    if (!s) { s = document.createElement('section'); s.id = 'sec-' + id; s.className = 'pl-sec'; $('#sec-inicio').parentNode.insertBefore(s, $('#sec-inicio')); }
    return s;
  }

  /* ---------- Contatos (15/12): quem autorizou o Diego a procurar, lido na hora do servidor do $pot ----------
     A chave do GitHub do Diego prova ao servidor que é ele. Nada fica salvo no aparelho nem no repositório. */
  var CONTATOS_URL = 'https://spot-avisos.mesadecambio.workers.dev/admin/contatos';
  function telefoneBonito(t) {
    var d = String(t || '').replace(/\D/g, ''); if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
    if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 3) + ' ' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return t;
  }
  function whatsDe(t, apelido) {
    var d = String(t || '').replace(/\D/g, ''); if (d.length <= 11) d = '55' + d;
    var msg = 'Olá' + (apelido ? ', ' + apelido : '') + '! Aqui é o Diego, da Mesa de Câmbio. Você topou conversar sobre o app do $pot: posso te fazer umas perguntas rápidas sobre a sua experiência?';
    return 'https://wa.me/' + d + '?text=' + encodeURIComponent(msg);
  }
  function dataBr(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' }); }
  function telaContatos() {
    var s = secao('contatos');
    var aviso = function (t, bt) { s.innerHTML = '<div class="cartao pl-breve"><p class="nota">' + t + '</p>' + (bt ? '<p><button type="button" class="mini-bt" id="ct-de-novo">Tentar de novo</button></p>' : '') + '</div>'; var b = $('#ct-de-novo'); if (b) b.onclick = telaContatos; };
    aviso('Buscando no servidor do $pot…');
    E.pedirSenha().then(function () {
      return fetch(CONTATOS_URL, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gh: E.token() }) })
        .then(function (r) { return r.json().then(function (j) { return [r.status, j]; }); });
    }).then(function (rj) {
      if (location.hash.slice(1) !== 'contatos') return;
      var st = rj[0], j = rj[1];
      if (st === 401) return aviso('O servidor não reconheceu a chave do GitHub deste aparelho. Troque a chave em Ajustes e abra de novo.', true);
      if (st === 429) return aviso('Muitas tentativas seguidas. Espere uma hora e abra de novo.', true);
      if (st !== 200 || !j || !Array.isArray(j.contatos)) return aviso('O servidor do $pot não respondeu agora.', true);
      var cs = j.contatos;
      var topo = '<div class="ct-topo"><div class="ct-num"><b>' + cs.length + '</b><span>' + (cs.length === 1 ? 'autorizou' : 'autorizaram') + '</span></div>' +
        '<div class="ct-num"><b>' + (j.contas || 0) + '</b><span>' + ((j.contas || 0) === 1 ? 'perfil no app' : 'perfis no app') + '</span></div>' +
        '<button type="button" class="mini-bt" id="ct-atualizar">Atualizar</button></div>';
      var lista = cs.length ? cs.map(function (c) {
        return '<div class="ct-linha"><div class="ct-quem"><b>' + (c.apelido ? '@' + esc(c.apelido) : 'Sem apelido') + '</b>' +
          '<span class="ct-tel">' + esc(telefoneBonito(c.telefone)) + '</span>' +
          '<small>' + esc(c.email) + (c.autorizouEm ? ' · autorizou em ' + dataBr(c.autorizouEm) : '') + '</small></div>' +
          '<div class="ct-acoes"><a class="mini-bt ct-wa" href="' + esc(whatsDe(c.telefone, c.apelido)) + '" target="_blank" rel="noopener">WhatsApp</a>' +
          '<a class="mini-bt" href="tel:' + esc(String(c.telefone).replace(/[^\d+]/g, '')) + '">Ligar</a></div></div>';
      }).join('') : '<p class="nota" style="padding:18px">Ninguém marcou ainda. Quem der o telefone no Perfil do app e marcar a caixa aparece aqui.</p>';
      s.innerHTML = '<div class="cartao ct-cartao">' + topo + lista + '</div>' +
        '<p class="nota ct-pe">Quem desmarcar a caixa, tirar o telefone ou apagar o perfil some da lista sozinho. O WhatsApp abre com uma mensagem pronta, que você pode mudar antes de enviar.</p>';
      $('#ct-atualizar').onclick = telaContatos;
    }).catch(function (e) {
      if (e && e.message === 'cancelado') return aviso('Para ver os contatos, abra com a senha do gerencial.', true);
      aviso('Não deu para buscar agora. Confira a internet e tente de novo.', true);
    });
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
  /* ---------- Todas as áreas (celular) ---------- */
  function telaMais() {
    var s = $('#sec-mais');
    if (!s) { s = document.createElement('section'); s.id = 'sec-mais'; s.className = 'pl-sec'; $('#sec-inicio').parentNode.insertBefore(s, $('#sec-inicio')); }
    var c = contas();
    s.innerHTML = '<div class="mais-grade">' + AREAS.map(function (m) {
      return '<a href="#' + m[0] + '">' + ic(m[0]) + '<b>' + m[1] + '</b>' + (c[m[0]] ? '<span class="pl-n' + (m[0] === 'ajustes' ? ' alerta' : '') + '">' + c[m[0]] + '</span>' : '') + '</a>';
    }).join('') + '</div>';
    s.style.display = 'block';
  }

  /* ---------- Criar ---------- */
  function abrirCriar() { $('#criar-dlg').hidden = false; }
  $('#criar-fechar').onclick = function () { $('#criar-dlg').hidden = true; };
  $('#criar-dlg').addEventListener('click', function (e) { if (e.target.id === 'criar-dlg') $('#criar-dlg').hidden = true; });
  Array.prototype.forEach.call(document.querySelectorAll('#criar-dlg [data-c]'), function (b) {
    b.onclick = function () {
      $('#criar-dlg').hidden = true; var c = b.dataset.c;
      if (c === 'post') $('#nv-post').click(); else if (c === 'video') $('#nv-video').click(); else if (c === 'acont') $('#sm-acont').click();
      else if (c === 'gravacao') ir('videos'); else ir(c);
    };
  });
  $('#hj-acont').onclick = function () { $('#sm-acont').click(); };

  /* ---------- Revisar a semana em lote: aprovar não agenda ---------- */
  var loteSel = {};
  function prontasDe(dias) {
    return itens().filter(function (x) {
      if (dias && dias.indexOf(window.__partes(x.q).dia) < 0) return false;
      if (new Date(x.q) < agora() || estado(x)) return false;
      return x.p || (x.v && x.v.arquivo);
    });
  }
  function abrirLote(dias) {
    var l = prontasDe(dias), el = $('#lote-lista'); loteSel = {};
    el.innerHTML = l.length ? '' : '<p class="pl-vazio">Nenhuma peça esperando revisão nesta semana.</p>';
    l.forEach(function (x) {
      var r = document.createElement('label'); r.className = 'lote-it';
      r.innerHTML = '<input type="checkbox">';
      var th = document.createElement('span'); th.className = 'hj-th';
      if (x.p) th.appendChild(miniatura(x.p)); else th.innerHTML = '<span class="hj-vid">' + SVG_V + '</span>';
      r.appendChild(th);
      var it = x.p || x.v;
      r.insertAdjacentHTML('beforeend', '<span class="hj-pt"><b>' + esc(x.p ? it.titulo : it.titulo.replace(/^Vídeo [^:]*: /, '')) + '</b><small>' + esc(window.__quandoTxt(x.q) + ' · ' + (x.p ? tipoTxt(x.p) : 'vídeo') + ' · ' + (it.sugestao.destinos || []).map(function (d) { return d === 'feed' ? 'Feed' : d === 'stories' ? 'Stories' : 'Reels'; }).join(' e ')) + '</small></span><a class="mini-bt" href="#' + (x.v ? 'videos/' : 'posts/') + x.id + '">Abrir</a>');
      r.querySelector('input').onchange = function (e) { if (e.target.checked) loteSel[x.id] = x; else delete loteSel[x.id]; somaLote(); };
      r.querySelector('a').onclick = function () { $('#lote-dlg').hidden = true; };
      el.appendChild(r);
    });
    $('#lote-todas').hidden = !l.length;
    $('#lote-todas').onclick = function () { Array.prototype.forEach.call(el.querySelectorAll('input'), function (c, i) { c.checked = true; loteSel[l[i].id] = l[i]; }); somaLote(); };
    somaLote(); $('#lote-dlg').hidden = false;
  }
  function somaLote() {
    var l = Object.keys(loteSel).map(function (k) { return loteSel[k]; }), n = l.length;
    var c = l.filter(function (x) { return x.p && window.__postDaSemana(x.p).slides.length > 1; }).length, v = l.filter(function (x) { return x.v; }).length, p = n - c - v;
    var partes = []; if (c) partes.push(c + (c > 1 ? ' carrosséis' : ' carrossel')); if (p) partes.push(p + (p > 1 ? ' posts únicos' : ' post único')); if (v) partes.push(v + (v > 1 ? ' vídeos' : ' vídeo'));
    $('#lote-soma').textContent = n ? n + (n > 1 ? ' selecionadas: ' : ' selecionada: ') + partes.join(', ') : 'Nenhuma selecionada';
    var b = $('#lote-ok'); b.disabled = !n; b.textContent = 'Aprovar ' + n + (n === 1 ? ' versão' : ' versões');
  }
  $('#lote-ok').onclick = function () {
    var l = Object.keys(loteSel).map(function (k) { var x = loteSel[k]; return { id: x.id, versao: window.__versaoDe(x.p || x.v) }; });
    if (!l.length || !F()) return;
    var b = $('#lote-ok'); b.disabled = true; $('#lote-nota').textContent = 'Gravando…';
    F().aprovar(l, true).then(function () {
      $('#lote-nota').textContent = ''; $('#lote-dlg').hidden = true;
      window.__aviso(l.length + (l.length > 1 ? ' versões aprovadas.' : ' versão aprovada.') + ' Para sair no Instagram, abra cada uma e use Publicar ou agendar.');
    }, function (e) { b.disabled = false; $('#lote-nota').textContent = ''; if (e && e.message !== 'cancelado') window.__aviso('Não aprovou: ' + e.message, true); });
  };
  $('#lote-fechar').onclick = function () { $('#lote-dlg').hidden = true; };
  window.__abrirLote = abrirLote;

  /* ---------- Planejamento: tema, Semana | Lista, filtros, soma por formato ---------- */
  var pj = { modo: 'semana', dest: '', sit: '' };
  function montarPlanejamento() {
    if ($('#pj-topo')) return;
    var sem = $('#semana'), topo = document.createElement('div'); topo.id = 'pj-topo';
    topo.innerHTML = '<div class="cartao pj-tema" id="pj-tema"></div><div class="pj-barra"><div class="pj-nav" id="pj-nav"></div><div class="pj-ctrl">' +
      '<div class="seg pj-modo" id="pj-modo"><button type="button" data-m="semana" class="sel">Semana</button><button type="button" data-m="lista">Lista</button></div>' +
      '<select id="pj-dest" aria-label="Destino"><option value="">Todos os destinos</option><option value="feed">Feed</option><option value="stories">Stories</option><option value="reels">Reels</option></select>' +
      '<select id="pj-sit" aria-label="Situação"><option value="">Todas as situações</option><option value="revisar">Para revisar</option><option value="aprovado">Aprovados</option><option value="agendado">Agendados</option><option value="noar">No ar</option><option value="gravar">Para gravar</option></select></div></div>';
    sem.insertBefore(topo, sem.firstChild);
    $('#pj-nav').appendChild($('.topo-sem'));
    var rs = document.createElement('div'); rs.id = 'pj-resumo'; rs.className = 'pj-resumo';
    sem.insertBefore(rs, $('#sm-gravar'));
    Array.prototype.forEach.call($('#pj-modo').querySelectorAll('button'), function (b) {
      b.onclick = function () { pj.modo = b.dataset.m; Array.prototype.forEach.call($('#pj-modo').querySelectorAll('button'), function (x) { x.classList.toggle('sel', x === b); }); document.body.classList.toggle('pj-lista', pj.modo === 'lista'); };
    });
    $('#pj-dest').onchange = function () { pj.dest = this.value; filtrarAgenda(); };
    $('#pj-sit').onchange = function () { pj.sit = this.value; filtrarAgenda(); };
    new MutationObserver(function () { filtrarAgenda(); extrasAgenda(); }).observe($('#pr-lista'), { childList: true });
    var bl = document.createElement('button'); bl.type = 'button'; bl.className = 'mini-bt pj-so'; bl.id = 'pj-lote-bt'; bl.textContent = 'Revisar lote';
    bl.onclick = function () { abrirLote(diasVisiveis()); };
    $('#topo-acoes').insertBefore(bl, $('#nv-post'));
  }
  function diasVisiveis() { return Array.prototype.map.call(document.querySelectorAll('#pr-lista .dia'), function (d) { return d.dataset.dia; }); }
  function filtrarAgenda() {
    Array.prototype.forEach.call(document.querySelectorAll('#pr-lista .it'), function (b) {
      var ok = (!pj.dest || (' ' + b.dataset.dest + ' ').indexOf(' ' + pj.dest + ' ') >= 0) && (!pj.sit || b.dataset.sit === pj.sit);
      b.hidden = !ok;
    });
  }
  var tExtras;
  function extrasAgenda() {
    clearTimeout(tExtras); tExtras = setTimeout(function () {
      var j = dados(), dias = diasVisiveis(); if (!j || !dias.length || !$('#pj-tema')) return;
      var tm = (j.temas && j.temas[dias[0]]) || j.tema || '';
      var l = itens().filter(function (x) { return dias.indexOf(window.__partes(x.q).dia) >= 0; });
      $('#pj-tema').innerHTML = '<span class="pj-ic">T</span><div><span class="hj-olho">Tema da semana</span><h3 class="hj-tt">' + esc(tm || 'Semana sem tema definido') + '</h3></div><span class="pl-qt">' + l.length + (l.length === 1 ? ' conteúdo' : ' conteúdos') + '</span>';
      var n = { foto: 0, carrossel: 0, curto: 0, longo: 0 };
      l.forEach(function (x) { if (x.v) n[/^Fala \(1 min/.test(x.v.roteiro || '') ? 'longo' : 'curto']++; else n[window.__postDaSemana(x.p).slides.length > 1 ? 'carrossel' : 'foto']++; });
      var partes = []; if (n.foto) partes.push(n.foto + (n.foto > 1 ? ' posts únicos' : ' post único')); if (n.carrossel) partes.push(n.carrossel + (n.carrossel > 1 ? ' carrosséis' : ' carrossel')); if (n.curto) partes.push(n.curto + (n.curto > 1 ? ' vídeos curtos' : ' vídeo curto')); if (n.longo) partes.push(n.longo + (n.longo > 1 ? ' vídeos de 1 minuto' : ' vídeo de 1 minuto'));
      var pr = prontasDe(dias).length;
      $('#pj-resumo').innerHTML = '<span class="pj-soma">' + esc(partes.join(' · ') || 'Nada marcado nesta semana') + '</span>' + (pr ? '<button type="button" class="bt-az" id="pj-revisar">Revisar ' + pr + (pr > 1 ? ' peças prontas' : ' peça pronta') + '</button>' : '<span class="nota">Nada esperando revisão</span>');
      if (pr) $('#pj-revisar').onclick = function () { abrirLote(dias); };
    }, 30);
  }

  /* ---------- hora da última leitura e sem conexão ---------- */
  var lidoEm = null;
  function mostrarLido() {
    var el = $('#pl-lido'); if (!el) return;
    var off = navigator.onLine === false;
    if (!lidoEm && !off) { el.hidden = true; return; }
    el.hidden = false; el.classList.toggle('off', off);
    el.textContent = (off ? 'Sem conexão · ' : '') + (lidoEm ? 'lido às ' + window.__horaTxt(lidoEm.toISOString()) : 'ainda não lido');
  }
  window.addEventListener('online', mostrarLido); window.addEventListener('offline', mostrarLido);

  /* ---------- rotas ---------- */
  var origem = 'posts', passos = 0, ultima = null;
  function rota() {
    var r = (location.hash || '#inicio').slice(1) || 'inicio';
    if (r === 'fotos') { location.replace('#acervo/fotos'); return; }
    var p = r.split('/'), raiz = p[0];
    if (!NOME[raiz]) { raiz = 'inicio'; p = ['inicio']; }
    var sm = $('#sec-mais'); if (sm) sm.style.display = 'none';
    if (raiz === 'carrossel' && p.length > 1) { location.replace('#posts/' + p.slice(1).join('/')); return; }
    var aberto = p.length > 1 && (raiz === 'posts' || raiz === 'videos');
    document.body.dataset.r = raiz;
    document.body.classList.toggle('v-videos', false);
    document.body.classList.toggle('v-fotos', false);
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
    $('#pl-olho').textContent = OLHO[raiz] || ''; $('#pl-trilha').textContent = NOME[raiz];
    $('#pl-h1').textContent = H1[raiz] || NOME[raiz]; $('#pl-sub').textContent = SUB[raiz] || '';
    document.title = NOME[raiz] + ' · Gerencial da Mesa';
    if (raiz === 'inicio') telaInicio();
    else if (raiz === 'agenda') { montarPlanejamento(); if (window.__desenharSemana) window.__desenharSemana(); extrasAgenda(); }
    else if (raiz === 'modelos') window.MesaModelos.desenhar();
    else if (raiz === 'refs') window.MesaReferencias.abrir();
    else if (raiz === 'capas') window.MesaCapas.abrir();
    else if (raiz === 'carrossel') telaPosts(true);
    else if (raiz === 'posts') telaPosts();
    else if (raiz === 'videos') telaVideos();
    else if (raiz === 'acervo') telaAcervo(p[1] === 'videos' || p[1] === 'fotos' ? p[1] : null);
    else if (raiz === 'editor') window.MesaEditorVideo.abrir(p[1] ? decodeURIComponent(p.slice(1).join('/')) : null);
    else if (raiz === 'radar') telaRadar();
    else if (raiz === 'resultados') telaResultados();
    else if (raiz === 'contatos') telaContatos();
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
  window.__aoCarregar = function () { lidoEm = new Date(); mostrarLido(); rota(); abrirFila(); };

  // peças que mudam de lugar
  var igl = $('#ig-lista'); if (igl) $('#pub-lista').appendChild(igl);
  var pubd = document.querySelector('details.publicadas'); if (pubd) pubd.hidden = true;
  $('#pub-atualizar').onclick = function () { abrirFila(true); };
  $('#ac-abrir').onclick = function () { $('#sm-acont').click(); };
  $('#pl-atualizar').onclick = function () { window.__recarregarSemana(); };
  var vsem = secao('vsem'); vsem.appendChild($('#pl-vsem'));
  var sub = document.querySelector('#sec-videos .av-topo h2'); if (sub) sub.hidden = true;
  var subf = document.querySelector('#sec-fotos .av-topo h2'); if (subf) subf.hidden = true;

  rota();
  abrirFila();
})();
