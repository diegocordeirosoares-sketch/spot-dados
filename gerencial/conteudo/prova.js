/* Prova do Feed e Prova do Reel (10/12, especificação do GPT, telas 21 e 22): revisar o arquivo final antes de sair.
   Regras: a aba de prévia nunca muda o destino; aprovar não cria pedido de envio; agendar e publicar agora
   pedem confirmação própria, com conta, canal, versão e horário escritos por extenso. */
(function () {
  'use strict';
  var M = window.MesaSlides, E = window.MesaEdicao, esc = E.esc;
  var $ = function (s) { return document.querySelector(s); };
  var CONTA = '@diegocordeirosoares', LIMITE = 2200;
  var NOMES = { feed: 'Feed', reels: 'Reels', stories: 'Stories' };
  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var st = null; // estado da prova aberta

  var sec = document.createElement('section'); sec.id = 'prova'; sec.hidden = true; sec.setAttribute('aria-label', 'Revisar publicação');
  sec.innerHTML =
    '<div class="pv-topo"><div><p class="pl-olho">Revisão e publicação</p><h1 class="pv-h1">Revisar publicação</h1><p class="nota" id="pv-sub">Arquivo, capa, legenda, destino e horário na mesma revisão.</p></div>' +
    '<button type="button" class="mini-bt" id="pv-voltar">‹ Voltar à edição</button></div>' +
    '<div class="pv-corpo"><div class="pv-palco"><div class="seg pv-abas" id="pv-abas2"></div><div class="pv-vista" id="pv-vista"></div><p class="nota pv-nota" id="pv-nota2"></p></div>' +
    '<aside class="cartao pv-lado">' +
      '<div class="pv-l1"><b>Onde vai sair</b><span class="pl-qt" id="pv-versao"></span></div>' +
      '<div class="pv-conta"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></svg><span>Instagram<small>' + CONTA + '</small></span></div>' +
      '<div class="pv-dest" id="pv-dest"></div><p class="pv-resumo" id="pv-resumo"></p>' +
      '<label class="pv-lab" for="pv-leg">Legenda do post <small id="pv-n"></small></label><textarea id="pv-leg" rows="6"></textarea>' +
      '<div class="pv-hora"><div><label class="pv-lab" for="pv-dia">Data</label><input type="date" id="pv-dia"></div><div><label class="pv-lab" for="pv-hh">Horário</label><input type="time" id="pv-hh" step="300"></div></div>' +
      '<p class="nota pv-fuso">Horário de Brasília</p>' +
      '<ul class="pv-checa" id="pv-checa"></ul>' +
      '<div class="pv-aprov" id="pv-aprov"></div>' +
      '<div class="pv-bts"><button type="button" class="bt-az" id="pv-agendar"></button><div class="pv-bts2"><button type="button" class="mini-bt" id="pv-agora">Publicar agora</button><button type="button" class="mini-bt" id="pv-baixar">Baixar</button></div></div>' +
      '<p class="nota" id="pv-prog"></p>' +
    '</aside></div>';
  document.body.appendChild(sec);

  /* ---------- horário ---------- */
  function partesBR(iso) { return window.__partes(iso); }
  function quandoEscolhido() { var d = $('#pv-dia').value, h = $('#pv-hh').value; return d && h ? d + 'T' + h + ':00-03:00' : ''; }
  function porExtenso(iso) {
    var p = partesBR(iso), d = new Date(p.dia + 'T12:00:00-03:00');
    var hoje = window.__hojeBR(), amanha = partesBR(new Date(Date.now() + 864e5).toISOString()).dia;
    var dia = p.dia === hoje ? 'hoje' : p.dia === amanha ? 'amanhã' : DIAS[d.getUTCDay()] + ', ' + p.day + '/' + p.month;
    return dia + ', ' + window.__horaTxt(iso);
  }

  /* ---------- vistas ---------- */
  function canvas(post, i, formato) {
    var p = post; if (formato && formato !== (post.cfg.formato || '4:5')) { p = JSON.parse(JSON.stringify(post)); p.cfg.formato = formato; }
    var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(p); M.desenhar(c, p, i); return c;
  }
  function cabIG(foto) { return '<div class="pv-igh"><img src="' + esc(foto) + '" alt=""><b>' + esc(CONTA.slice(1)) + '</b></div>'; }
  function legendaIG(t, aberta) {
    t = String(t || ''); var curta = t.split('\n')[0]; if (curta.length > 110) curta = curta.slice(0, 105).replace(/\s+\S*$/, '') + '…';
    return '<div class="pv-igleg' + (aberta ? ' aberta' : '') + '"><b>' + esc(CONTA.slice(1)) + '</b> ' + (aberta ? esc(t) : esc(curta) + ' <button type="button" class="pv-mais">mais</button>') + '</div>';
  }
  function vistaFeed(el) {
    var post = st.post, n = post.slides.length, k = st.slide;
    if ((post.cfg.formato || '4:5') === '9:16') { el.innerHTML = '<p class="nota">Este post está em tela cheia, então só sai no Stories.</p>'; return; }
    var f = document.createElement('div'); f.className = 'pv-fone';
    f.innerHTML = cabIG(post.cfg.foto) + '<div class="pv-img"></div>' + (n > 1 ? '<div class="pv-dots">' + post.slides.map(function (s, i) { return '<i' + (i === k ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' : '') + legendaIG($('#pv-leg').value, st.legAberta);
    var im = f.querySelector('.pv-img'); im.appendChild(canvas(post, k));
    if (n > 1) {
      im.insertAdjacentHTML('beforeend', '<button type="button" class="pv-seta e" aria-label="Imagem anterior"' + (k ? '' : ' hidden') + '>‹</button><button type="button" class="pv-seta d" aria-label="Próxima imagem"' + (k < n - 1 ? '' : ' hidden') + '>›</button><span class="pv-cont">' + (k + 1) + '/' + n + '</span>');
      im.querySelector('.e').onclick = function () { st.slide--; mostrar(); };
      im.querySelector('.d').onclick = function () { st.slide++; mostrar(); };
    }
    var mb = f.querySelector('.pv-mais'); if (mb) mb.onclick = function () { st.legAberta = true; mostrar(); };
    el.appendChild(f);
    $('#pv-nota2').textContent = n > 1 ? 'Passe pelas ' + n + ' imagens com as setas. "mais" abre a legenda com as quebras de linha reais.' : '"mais" abre a legenda com as quebras de linha reais.';
  }
  function vistaPerfil(el, capaCanvas, sub) {
    var g = document.createElement('div'); g.className = 'pv-grade';
    var outros = (window.__semanaPosts || []).filter(function (x) { return x.cfg && x.cfg.formato !== '9:16'; }).slice(0, 8);
    for (var i = 0; i < 9; i++) {
      var c = document.createElement('div'); c.className = 'pv-cel' + (i === 0 ? ' alvo' : '');
      if (i === 0) c.appendChild(capaCanvas);
      else if (outros[i - 1]) { var o = JSON.parse(JSON.stringify(outros[i - 1])); o.cfg = Object.assign({}, window.__CFG || {}, o.cfg); c.appendChild(canvas(o, 0)); }
      g.appendChild(c);
    }
    el.appendChild(g);
    $('#pv-nota2').textContent = sub;
  }
  function vistaStory(el, conteudo, vai) {
    var s = document.createElement('div'); s.className = 'pv-story';
    s.appendChild(conteudo);
    s.insertAdjacentHTML('beforeend', '<div class="pv-z t">Nome e barras do Stories</div><div class="pv-z b">Caixa de resposta</div>');
    el.appendChild(s);
    $('#pv-nota2').textContent = (vai ? '' : 'Só uma simulação: o Stories não está marcado em "Onde vai sair", e olhar esta aba não muda isso. ') + 'Nada importante deve ficar nas faixas.';
  }
  function vistaReel(el) {
    var f = document.createElement('div'); f.className = 'pv-reel';
    var v = document.createElement('video'); v.controls = true; v.playsInline = true; v.preload = 'metadata'; if (st.url) v.src = st.url;
    f.appendChild(v);
    f.insertAdjacentHTML('beforeend', '<div class="pv-lat" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="pv-rleg">' + legendaIG($('#pv-leg').value, false) + '</div>');
    el.appendChild(f);
    var caps = document.createElement('div'); caps.className = 'pv-capas';
    caps.innerHTML = '<figure><div class="pv-capa" id="pv-capa"></div><figcaption>Capa</figcaption></figure><figure><div class="pv-capa" id="pv-q1"></div><figcaption>Primeiro quadro</figcaption></figure>';
    el.appendChild(caps);
    var capa = capaDoVideo(st.v.id);
    if (capa) { var im = new Image(); im.src = capa; $('#pv-capa').appendChild(im); }
    else $('#pv-capa').innerHTML = '<a href="#capas" class="pv-sem">Sem capa escolhida.<br>Escolher em Capas de Reel</a>';
    if (st.url) { var q = document.createElement('video'); q.muted = true; q.preload = 'auto'; q.src = st.url + '#t=0.1'; $('#pv-q1').appendChild(q); }
    $('#pv-nota2').textContent = 'Toque para ver e ouvir o vídeo final. Os botões da direita e a legenda simulam o Reels.';
  }
  function capaDoVideo(id) { try { return localStorage.getItem('mesa-capa-' + id) || ''; } catch (e) { return ''; } }
  window.__capaDoVideo = capaDoVideo;

  function abas() {
    var l = st.tipo === 'video' ? [['reel', 'Reel'], ['perfil', 'Perfil'], ['story', 'Story']] : [['feed', 'Feed'], ['perfil', 'Perfil'], ['story', 'Story']];
    $('#pv-abas2').innerHTML = l.map(function (a) { return '<button type="button" data-a="' + a[0] + '" class="' + (st.aba === a[0] ? 'sel' : '') + '">' + a[1] + '</button>'; }).join('');
    Array.prototype.forEach.call($('#pv-abas2').querySelectorAll('button'), function (b) { b.onclick = function () { st.aba = b.dataset.a; mostrar(); }; });
  }
  function mostrar() {
    abas();
    var el = $('#pv-vista'); el.innerHTML = ''; $('#pv-nota2').textContent = '';
    if (st.tipo === 'post') {
      if (st.aba === 'feed') vistaFeed(el);
      else if (st.aba === 'perfil') { var c = canvas(st.post, 0); c.className = 'corta34'; vistaPerfil(el, c, 'Seu post em destaque, ao lado dos outros da semana. A grade mostra a capa em 3:4: as laterais somem.'); }
      else vistaStory(el, canvas(st.post, Math.min(st.slide, st.post.slides.length - 1), '9:16'), st.destinos.indexOf('stories') >= 0);
    } else {
      if (st.aba === 'reel') vistaReel(el);
      else if (st.aba === 'perfil') {
        var capa = capaDoVideo(st.v.id), alvo;
        if (capa) { alvo = new Image(); alvo.src = capa; } else { alvo = document.createElement('video'); alvo.muted = true; if (st.url) alvo.src = st.url + '#t=0.1'; }
        alvo.className = 'corta34'; vistaPerfil(el, alvo, 'Na grade do perfil o Reels aparece em 3:4: o topo e a base da capa somem.');
      } else { var vv = document.createElement('video'); vv.muted = true; vv.controls = true; vv.playsInline = true; if (st.url) vv.src = st.url; vistaStory(el, vv, st.destinos.indexOf('stories') >= 0); }
    }
    painel();
  }

  /* ---------- painel: destino, legenda, horário, conferência ---------- */
  function opcoes() {
    if (st.tipo === 'video') return [['reels', 'Reels', 'Vídeo ' + (st.v.formato || '9:16')], ['feed', 'Mostrar também no Feed', 'O Reels aparece na grade do perfil'], ['stories', 'Criar versão para Stories', 'Vídeo de até 60 segundos']];
    var n = st.post.slides.length, f = st.post.cfg.formato || '4:5';
    return [['feed', n > 1 ? 'Feed, carrossel de ' + n : 'Feed, post único', f === '9:16' ? 'Tela cheia não vai ao Feed' : 'Formato ' + f], ['stories', 'Criar versão para Stories', 'Versão 9:16 própria, um story por imagem']];
  }
  function desenharDestinos() {
    $('#pv-dest').innerHTML = opcoes().map(function (o) {
      var on = st.tipo === 'video' ? (o[0] === 'feed' ? st.noFeed : st.destinos.indexOf(o[0]) >= 0) : st.destinos.indexOf(o[0]) >= 0;
      var off = st.tipo === 'video' && o[0] === 'feed' && st.destinos.indexOf('reels') < 0;
      return '<label class="pv-op' + (off ? ' off' : '') + '"><input type="checkbox" data-d="' + o[0] + '"' + (on ? ' checked' : '') + (off ? ' disabled' : '') + '><span>' + esc(o[1]) + '<small>' + esc(o[2]) + '</small></span></label>';
    }).join('');
    Array.prototype.forEach.call($('#pv-dest').querySelectorAll('input'), function (c) {
      c.onchange = function () {
        var d = c.dataset.d;
        if (st.tipo === 'video' && d === 'feed') st.noFeed = c.checked;
        else { var i = st.destinos.indexOf(d); if (c.checked && i < 0) st.destinos.push(d); if (!c.checked && i >= 0) st.destinos.splice(i, 1); }
        if (st.tipo === 'post') sincronizarEditor();
        desenharDestinos(); painel();
      };
    });
  }
  function sincronizarEditor() { // o destino do post é um só: o da edição
    var d = ['feed', 'stories'].filter(function (x) { return st.destinos.indexOf(x) >= 0; }).join(',');
    var b = d && document.querySelector('#f-destino button[data-d="' + d + '"]');
    if (b) b.click();
  }
  function tipoNome() { return st.tipo === 'video' ? 'Reel' : st.post.slides.length > 1 ? 'carrossel' : 'post'; }
  function resumoDestinos() {
    var d = st.destinos.map(function (x) { return NOMES[x]; });
    if (st.tipo === 'video' && st.destinos.indexOf('reels') >= 0) return 'Reels' + (st.noFeed ? ' com presença no Feed' : ' sem aparecer no Feed') + (st.destinos.indexOf('stories') >= 0 ? ' e Stories.' : '. Stories não selecionado.');
    if (!d.length) return 'Nenhum destino escolhido.';
    return (st.tipo === 'post' ? (st.post.slides.length > 1 ? 'Carrossel' : 'Post') + ' no ' : '') + d.join(' e ') + '.' + (st.destinos.indexOf('stories') < 0 ? ' Stories não selecionado.' : '');
  }
  /* O que não pode sair: número vazio ou de exemplo no desenho Resultado, número sem fonte */
  var EXEMPLO_NUM = /^\s*0,00\s*%?\s*$|0,00%/;
  function conferirSlides(post) {
    var l = [];
    (post.slides || []).forEach(function (sl, i) {
      var pg = post.slides.length > 1 ? 'Página ' + (i + 1) + ': ' : '';
      if (sl.layout === 'resultado') {
        if (!String(sl.numero || '').trim()) l.push(pg + 'falta o número em destaque');
        else if (EXEMPLO_NUM.test(sl.numero)) l.push(pg + 'o número ainda é o do exemplo (0,00%)');
        if (sl.antes && EXEMPLO_NUM.test(sl.antes)) l.push(pg + 'a comparação ainda é a do exemplo (0,00%)');
        if (String(sl.numero || '').trim() && !String(sl.fonte || '').trim()) l.push(pg + 'o número está sem fonte');
      }
    });
    return l.map(function (t) { return t.charAt(0).toUpperCase() + t.slice(1); });
  }
  window.__conferirSlides = conferirSlides;
  function aprovado() {
    var F = window.MesaFila; if (!st.it || !F || !F.aprovado) return null;
    var a = F.aprovado(st.it.id); return a && a.versao === window.__versaoDe(st.it) ? a : null;
  }
  function painel() {
    var leg = $('#pv-leg').value, q = quandoEscolhido(), ok = [];
    $('#pv-n').textContent = leg.length + ' / ' + LIMITE; $('#pv-n').classList.toggle('erro', leg.length > LIMITE);
    $('#pv-resumo').textContent = resumoDestinos();
    var soStories = st.destinos.length === 1 && st.destinos[0] === 'stories';
    ok.push([!!st.destinos.length, st.destinos.length ? 'Destino escolhido: ' + st.destinos.map(function (x) { return NOMES[x]; }).join(' e ') : 'Escolha onde vai sair']);
    ok.push([soStories || leg.length <= LIMITE, soStories ? 'Stories não leva legenda' : leg.length > LIMITE ? 'A legenda passou de ' + LIMITE + ' caracteres' : 'Legenda dentro do limite']);
    ok.push([!!q && new Date(q) > new Date(), !q ? 'Escolha a data e o horário para agendar' : new Date(q) < new Date() ? 'Esse horário já passou' : 'Horário: ' + porExtenso(q)]);
    if (st.tipo === 'video') ok.push([!!capaDoVideo(st.v.id), capaDoVideo(st.v.id) ? 'Capa escolhida em Capas de Reel' : 'Sem capa: o Instagram usa um quadro do vídeo']);
    var trava = st.tipo === 'video' ? [] : conferirSlides(st.post);
    trava.forEach(function (t) { ok.push([false, t]); });
    $('#pv-checa').innerHTML = ok.map(function (o) { return '<li class="' + (o[0] ? 'ok' : 'falta') + '">' + esc(o[1]) + '</li>'; }).join('');
    var a = aprovado();
    $('#pv-versao').textContent = st.it ? (a ? 'Versão aprovada' : 'Versão para revisar') : 'Rascunho';
    $('#pv-aprov').innerHTML = st.it ? '<p>' + (a ? 'Você aprovou esta versão. Se a peça mudar, volta para revisão.' : 'A aprovação pertence a esta versão. Aprovar não agenda nem publica.') + '</p><button type="button" class="mini-bt" id="pv-aprovar">' + (a ? 'Desfazer aprovação' : 'Aprovar esta versão') + '</button>' : '<p>Rascunho deste aparelho: não entra na revisão da semana.</p>';
    if (st.it) $('#pv-aprovar').onclick = aprovar;
    var pode = st.destinos.length && (soStories || leg.length <= LIMITE) && !trava.length;
    var bt = $('#pv-agendar');
    bt.textContent = q && new Date(q) > new Date() ? 'Agendar ' + tipoNome() + ' para ' + porExtenso(q) : 'Escolha o horário para agendar';
    bt.disabled = !pode || !q || new Date(q) < new Date();
    $('#pv-agora').disabled = !pode;
  }
  function aprovar() {
    var a = aprovado(), b = $('#pv-aprovar'); b.disabled = true;
    window.MesaFila.aprovar([{ id: st.it.id, versao: window.__versaoDe(st.it) }], !a).then(function () {
      window.__aviso(!a ? 'Versão aprovada. Nada foi agendado.' : 'Aprovação desfeita.'); painel();
      if (st.tipo === 'post' && window.__botaoAprovar) window.__botaoAprovar(st.it);
    }, function (e) { b.disabled = false; if (e && e.message !== 'cancelado') window.__aviso('Não aprovou: ' + e.message, true); });
  }

  /* ---------- enviar ---------- */
  function confirmar(agora) {
    var q = agora ? '' : quandoEscolhido();
    var o = st.tipo === 'video' ? 'Reel' + (st.noFeed && st.destinos.indexOf('reels') >= 0 ? ' (aparece também no Feed)' : '') : st.post.slides.length > 1 ? 'Carrossel de ' + st.post.slides.length + ' imagens' : 'Post único';
    var txt = (agora ? 'Publicar AGORA?\n\n' : 'Agendar?\n\n') + o + '\nConta: ' + CONTA + '\nOnde: ' + st.destinos.map(function (x) { return NOMES[x]; }).join(' e ') + (agora ? '\nQuando: assim que o GitHub rodar (poucos minutos)' : '\nQuando: ' + porExtenso(q) + ' (Brasília)') + '\nVersão: ' + (aprovado() ? 'aprovada' : 'sem aprovação marcada');
    if (!confirm(txt)) return;
    var bts = [$('#pv-agendar'), $('#pv-agora')]; bts.forEach(function (b) { b.disabled = true; });
    var prog = function (m) { $('#pv-prog').textContent = m; };
    var escolha = { destinos: st.destinos.slice(), legenda: $('#pv-leg').value, quando: q };
    if (st.tipo === 'video') {
      if (!st.noFeed) escolha.feed = false;
      var capa = capaDoVideo(st.v.id);
      var cad = capa ? fetch(capa).then(function (r) { return r.blob(); }).then(function (b) { escolha.capa = b; }) : Promise.resolve();
      var fl = $('#fv-legenda'); if (fl) fl.value = escolha.legenda;
      cad.then(function () { return st.blob(); }).then(function (o) {
        var arq = new File([o.blob], 'video.mp4', { type: 'video/mp4' });
        return window.MesaInstagram.enviarConferido([arq], escolha, null, prog);
      }).then(fim, erro);
    } else {
      st.setLeg(escolha.legenda);
      window.__gerarArquivos().then(function (arqs) {
        var extra = (st.post.cfg.formato || '4:5') === '9:16' ? null : function () { return window.__gerarArquivos('9:16'); };
        return window.MesaInstagram.enviarConferido(arqs, escolha, extra, prog);
      }).then(fim, erro);
    }
    function fim() { $('#pv-prog').textContent = ''; fechar(); if (window.__desenharSemana) window.__desenharSemana(); }
    function erro(e) { $('#pv-prog').textContent = ''; painel(); if (e && e.message !== 'cancelado') window.__aviso('Não enviou: ' + e.message, true); }
  }
  function baixar() {
    function salvar(blob, nome) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }
    if (st.tipo === 'video') return st.blob().then(function (o) { salvar(o.blob, st.v.id + '.mp4'); });
    window.__gerarArquivos().then(function (arqs) { arqs.forEach(function (f) { salvar(f, f.name); }); });
  }

  /* ---------- abrir e fechar ---------- */
  function abrir(o) {
    st = o; st.slide = 0; st.legAberta = false;
    $('#pv-leg').value = o.legenda || '';
    var q = o.quando && new Date(o.quando) > new Date() ? o.quando : '';
    if (q) { var p = partesBR(q); $('#pv-dia').value = p.dia; $('#pv-hh').value = p.hour + ':' + p.minute; } else { $('#pv-dia').value = ''; $('#pv-hh').value = ''; }
    $('#pv-sub').textContent = (o.titulo ? o.titulo + '. ' : '') + 'Arquivo, ' + (o.tipo === 'video' ? 'capa, ' : '') + 'legenda, destino e horário na mesma revisão.';
    document.body.classList.add('v-prova'); sec.hidden = false; window.scrollTo(0, 0);
    desenharDestinos(); mostrar();
  }
  function fechar() { sec.hidden = true; document.body.classList.remove('v-prova'); if (st && st.tipo === 'video' && st.url) { var v = sec.querySelector('video'); if (v) v.pause(); } st = null; }
  $('#pv-voltar').onclick = fechar;
  $('#pv-leg').addEventListener('input', function () { if (st && st.aba === 'feed') { var l = sec.querySelector('.pv-igleg'); if (l) l.outerHTML = legendaIG(this.value, st.legAberta); var mb = sec.querySelector('.pv-mais'); if (mb) mb.onclick = function () { st.legAberta = true; mostrar(); }; } painel(); });
  $('#pv-dia').addEventListener('input', painel); $('#pv-hh').addEventListener('input', painel);
  $('#pv-agendar').onclick = function () { confirmar(false); };
  $('#pv-agora').onclick = function () { confirmar(true); };
  $('#pv-baixar').onclick = baixar;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sec.hidden && !document.querySelector('.dlg:not([hidden])')) fechar(); });

  window.MesaProva = {
    abrirPost: function () {
      var post = window.__post(), sug = window.__sugestao || {};
      var it = sug.id && window.__itens ? (window.__itens().filter(function (x) { return x.id === sug.id && x.p; })[0] || {}).p : null;
      abrir({ tipo: 'post', post: post, it: it || null, titulo: sug.titulo || '', destinos: (window.__destinos ? window.__destinos() : ['feed']).slice(), quando: sug.quando || '', aba: 'feed',
        legenda: post.legenda || '', setLeg: function (t) { var f = $('#f-legenda'); if (f && f.value !== t) { f.value = t; f.dispatchEvent(new Event('input', { bubbles: true })); } } });
      if (st.destinos.indexOf('feed') < 0) { st.aba = 'story'; mostrar(); }
    },
    abrirVideo: function (v, blob, lerLeg) {
      var ds = (v.sugestao && v.sugestao.destinos) || ['reels'];
      abrir({ tipo: 'video', v: v, it: v, blob: blob, titulo: v.titulo ? v.titulo.replace(/^Vídeo [^:]*: /, '') : '', destinos: ds.filter(function (d) { return d !== 'feed'; }).length ? ds.filter(function (d) { return d !== 'feed'; }) : ['reels'], noFeed: true, quando: v.sugestao && v.sugestao.quando, aba: 'reel', legenda: lerLeg ? lerLeg() : '' });
      if (window.__buscarCapa) window.__buscarCapa(v.id).then(function (u) { if (u && st && st.v === v) mostrar(); });
      blob().then(function (o) { if (st && st.v === v) { st.url = o.url; mostrar(); } }, function (e) { $('#pv-nota2').textContent = 'Não carregou o vídeo: ' + e.message; });
    },
    fechar: fechar
  };
})();
