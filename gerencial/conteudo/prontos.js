/* Semana: lista à esquerda com os posts e vídeos que o Claude monta (spot-edicao/semana/prontos.json, privado).
   Tocar num item coloca o post em foco à direita; a edição fica embaixo. */
(function () {
  'use strict';
  var E = window.MesaEdicao, M = window.MesaSlides;
  var $ = function (s) { return document.querySelector(s); };
  var NOMES = { feed: 'Feed', stories: 'Stories', reels: 'Reels' };
  var SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  window.__sugestao = null;

  /* ---------- datas em horário de Brasília ---------- */
  function partes(iso) {
    var p = {};
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
    p.dia = p.year + '-' + p.month + '-' + p.day; p.sem = p.weekday.replace('.', '');
    return p;
  }
  function hora(iso) { var p = partes(iso); return p.hour + 'h' + (p.minute !== '00' ? p.minute : ''); }
  function quando(iso) { var p = partes(iso); return p.sem + ' ' + p.day + '/' + p.month + ', ' + hora(iso); }
  function hojeBR() { return partes(new Date().toISOString()).dia; }
  function onde(l) { return l.map(function (x) { return NOMES[x] || x; }).join(' e '); }
  function marca(t) { var h = 5381; for (var i = 0; i < t.length; i += 7) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return t.length + '-' + h; }

  function estadoDe(it) {
    var F = window.MesaFila;
    if (F && F.pronto()) { // o que está no servidor vale para qualquer aparelho
      var f = F.doPost(it.id);
      if (f && f.sit === 'publicado') return ['ok', 'No ar'];
      if (F.manual(it.id)) return ['ok', 'Publicado por você'];
      if (f && f.sit === 'agendado') { var fq = partes(f.quando), mesmoDia = it.sugestao && partes(it.sugestao.quando).dia === fq.dia; return ['ag', 'Agendado ' + (mesmoDia ? '' : fq.sem + ' ' + fq.day + '/' + fq.month + ' ') + hora(f.quando)]; }
      if (f && f.sit === 'publicando') return ['az', 'Publicando'];
      if (f && f.sit === 'erro') return ['esp', 'Não publicou'];
      var ap = F.aprovado && F.aprovado(it.id);
      if (ap && !f && ap.versao === versaoDe(it)) return ['apr', 'Aprovado'];
    }
    var I = window.MesaInstagram; if (!I) return null;
    var pub = I.lista().filter(function (x) { return x.postId === it.id; })[0];
    if (!pub) return null;
    var e = I.estado(pub.id);
    if (e === 'publicado') return ['ok', 'No ar'];
    if (e === 'erro') return ['esp', 'Não publicou'];
    if (pub.quando && new Date(pub.quando) > new Date()) { var pq = partes(pub.quando); return ['ag', 'Agendado ' + pq.sem + ' ' + pq.day + '/' + pq.month + ' ' + hora(pub.quando)]; }
    return ['az', 'Publicando'];
  }

  // marca da versão: aprovar vale só para esta versão (post com as mudanças deste aparelho, ou o arquivo do vídeo)
  function versaoDe(it) { return it.post ? marca(JSON.stringify(postDaSemana(it))) : String(it.arquivo || ''); }
  window.__versaoDe = versaoDe;
  /* ---------- semana em agenda ---------- */
  var dados = null, selecionado = 'rascunho', mexeu = false, diaSel = null;
  function recusado(id) { // recusado nesta versão
    var F = window.MesaFila, r = F && F.recusado && F.recusado(id); if (!r) return false;
    var it = (dados.posts || []).concat(dados.videos || []).filter(function (x) { return x.id === id; })[0];
    return !!it && r.versao === versaoDe(it);
  }
  window.__recusado = function (id) { return !!dados && recusado(id); };
  function itens(todos) {
    if (!dados) return [];
    if (!todos) return itens(true).filter(function (x) { return !recusado(x.id); });
    return (dados.posts || []).map(function (p) { return { id: p.id, p: p, q: p.sugestao.quando }; })
      .concat((dados.videos || []).map(function (v) { return { id: v.id, v: v, q: v.sugestao.quando }; }))
      .sort(function (a, b) { return new Date(a.q) - new Date(b.q); });
  }
  function temRascunho() { try { var r = JSON.parse(localStorage.getItem('mesa-conteudo-rascunho-v1')); return !!(r && r.slides); } catch (e) { return false; } }
  // várias semanas no mesmo prontos.json: setas trocam a semana (semOff), começando pela semana de hoje
  var semOff = null;
  function inicioSemana() {
    var base = new Date(dados.semana + 'T12:00:00-03:00');
    if (semOff === null) { var d = Math.floor((new Date(hojeBR() + 'T12:00:00-03:00') - base) / (7 * 864e5)); semOff = Math.max(0, d); }
    return new Date(base.getTime() + semOff * 7 * 864e5);
  }
  function temMaisAdiante(dias) {
    var ult = dias[6]; return itens().some(function (x) { return partes(x.q).dia > ult; });
  }
  function diasDaSemana() {
    var ini = inicioSemana(), l = [];
    for (var i = 0; i < 7; i++) l.push(partes(new Date(ini.getTime() + i * 864e5).toISOString()).dia);
    return l;
  }
  $('#sm-ant').addEventListener('click', function () { semOff = Math.max(0, semOff - 1); diaSel = null; desenhar(); });
  $('#sm-prox').addEventListener('click', function () { semOff++; diaSel = null; desenhar(); });
  function desenhar() {
    $('#sm-rascunho').hidden = !temRascunho();
    var el = $('#pr-lista'), gr = $('#sm-gravar'), cd = $('#sm-dias');
    el.innerHTML = ''; gr.innerHTML = ''; cd.innerHTML = '';
    if (!dados) return;
    var j = dados;
    $('#sm-vazio').hidden = true; $('#sm-atualizar').hidden = false;
    var dias = diasDaSemana(), p0 = partes(dias[0] + 'T12:00:00-03:00'), p6 = partes(dias[6] + 'T12:00:00-03:00');
    $('#sm-titulo').textContent = 'Semana de ' + p0.day + '/' + p0.month + ' a ' + p6.day + '/' + p6.month;
    var tm = (j.temas && j.temas[dias[0]]) || (semOff ? '' : j.tema);
    $('#sm-tema').textContent = tm ? 'Tema: ' + tm : '';
    $('#sm-ant').hidden = !semOff; $('#sm-prox').hidden = !temMaisAdiante(dias);
    var evs = j.eventos || [], hoje = hojeBR(), lista = itens();
    var cheios = dias.filter(function (d) { return lista.some(function (x) { return partes(x.q).dia === d; }); });
    if (!diaSel || dias.indexOf(diaSel) < 0) diaSel = dias.indexOf(hoje) >= 0 ? hoje : (cheios[0] || dias[0]);
    dias.forEach(function (dia) {
      var p = partes(dia + 'T12:00:00-03:00'), nome = SEMANA[new Date(dia + 'T12:00:00-03:00').getUTCDay()];
      var doDia = lista.filter(function (x) { return partes(x.q).dia === dia; }), evDia = evs.filter(function (e) { return partes(e.quando).dia === dia; });
      // chip do dia (celular)
      var c = document.createElement('button'); c.type = 'button'; c.className = 'sm-dia' + (dia === diaSel ? ' sel' : '') + (dia === hoje ? ' hoje' : '');
      c.innerHTML = nome.slice(0, 3) + '<b>' + Number(p.day) + '</b><s' + (doDia.length ? '' : ' class="v"') + '></s>';
      c.addEventListener('click', function () { diaSel = dia; desenhar(); });
      cd.appendChild(c);
      // coluna do dia
      var col = document.createElement('div'); col.className = 'dia' + (dia === hoje ? ' hoje' : '') + (dia === diaSel ? ' sel-m' : ''); col.dataset.dia = dia;
      col.innerHTML = '<div class="dia-t"><span>' + (dia === hoje ? 'Hoje, ' + nome.toLowerCase() : nome) + '</span><small>' + p.day + '/' + p.month + '</small></div>';
      evDia.forEach(function (e) { col.insertAdjacentHTML('beforeend', '<div class="dia-ev">' + E.esc(hora(e.quando) + ' ' + e.titulo) + '</div>'); });
      doDia.forEach(function (x) { col.appendChild(cartao(x)); });
      if (!doDia.length) col.insertAdjacentHTML('beforeend', '<div class="dia-nada">Nada marcado</div>');
      el.appendChild(col);
    });
    // celular: vídeos para gravar da semana
    var gravar = lista.filter(function (x) { return x.v && !x.v.arquivo; });
    if (gravar.length) {
      gr.innerHTML = '<div class="lab">Para gravar esta semana</div>';
      gravar.forEach(function (x) { gr.appendChild(cartao(x)); });
    }
  }
  function tipoDe(post) { return post.tipo === 'C' || post.slides.length === 1 ? 'post único' : 'carrossel de ' + post.slides.length; }
  function postDaSemana(p) { // com as mudanças feitas neste aparelho, se houver
    var g = null; try { g = JSON.parse(localStorage.getItem('mesa-edit-' + p.id)); } catch (e) {}
    return g && g.base === marca(JSON.stringify(p.post)) && g.post ? g.post : p.post;
  }
  function cartao(x) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'it'; b.dataset.id = x.id;
    var titulo, sub, chip;
    if (x.v) {
      b.insertAdjacentHTML('beforeend', '<div class="vid-th" aria-label="Vídeo"><svg viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg></div>');
      titulo = x.v.titulo; sub = hora(x.q) + ', ' + onde(x.v.sugestao.destinos);
      if (x.v.arquivo) chip = estadoDe(x.v) || ['esp', 'Para aprovar'];
      else { b.classList.add('gravar'); chip = ['esp', 'Gravar até ' + partes(x.v.gravarAte).sem + ' ' + hora(x.v.gravarAte)]; }
    } else {
      var post = postDaSemana(x.p);
      var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(post); M.desenhar(c, post, 0); b.appendChild(c);
      titulo = x.p.titulo; sub = hora(x.q) + ', ' + tipoDe(post) + ', ' + onde(x.p.sugestao.destinos).toLowerCase();
      chip = estadoDe(x.p) || (window.__temEdicao(x.id) ? ['', 'Com mudanças suas'] : ['esp', 'Para aprovar']);
    }
    if (chip[0] === 'ag') b.classList.add('agendado'); else if (chip[0] === 'ok') b.classList.add('noar');
    b.dataset.sit = chip[0] === 'ag' ? 'agendado' : chip[0] === 'ok' ? 'noar' : chip[0] === 'apr' ? 'aprovado' : x.v && !x.v.arquivo ? 'gravar' : chip[0] === 'esp' || chip[0] === '' ? 'revisar' : 'outro';
    b.dataset.dest = (x.v ? 'reels ' : '') + ((x.p || x.v).sugestao.destinos || []).join(' ');
    b.dataset.fmt = x.v ? (/^Fala \(1 min/.test(x.v.roteiro || '') ? 'longo' : 'curto') : (postDaSemana(x.p).slides.length > 1 ? 'carrossel' : 'post');
    b.insertAdjacentHTML('beforeend', '<span class="it-t"><b>' + E.esc(titulo) + '</b><small>' + E.esc(sub) + '</small><span class="chip ' + chip[0] + '">' + E.esc(chip[1]) + '</span></span>');
    b.addEventListener('click', function () { mexeu = true; if (window.__ir) window.__ir((x.v ? 'videos/' : 'posts/') + x.id); else focar(x.id); });
    return b;
  }
  window.__editado = function () {};

  /* ---------- trocar entre a semana e o post aberto ---------- */
  var empilhou = false;
  function mostrarAberto() {
    if (!document.body.classList.contains('v-aberto')) {
      document.body.classList.add('v-aberto');
      if (!window.__plataforma) { try { history.pushState({ aberto: 1 }, ''); empilhou = true; } catch (e) {} }
    }
    window.scrollTo(0, 0);
  }
  function mostrarSemana() {
    document.body.classList.remove('v-aberto', 'so-video', 'so-roteiro');
    var v = $('#fv-video'); if (v && !v.paused) v.pause();
    desenhar(); window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', function () { if (window.__plataforma) return; empilhou = false; mostrarSemana(); });
  $('#ab-voltar').addEventListener('click', function () { if (window.__voltar) return window.__voltar(); if (empilhou) history.back(); else mostrarSemana(); });
  window.__mostrarSemana = mostrarSemana;
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !document.body.classList.contains('v-aberto')) return;
    if (Array.prototype.some.call(document.querySelectorAll('.dlg'), function (d) { return !d.hidden; })) return;
    $('#ab-voltar').click();
  });

  /* ---------- foco ---------- */
  function cabecalho(titulo, sub, chip) {
    $('#fc-titulo').textContent = titulo; $('#fc-sub').textContent = sub || '';
    var c = $('#fc-estado'); c.hidden = !chip; if (chip) { c.className = 'chip ' + chip[0]; c.textContent = chip[1]; }
  }
  function focar(id, rolar) {
    selecionado = id === 'novo' ? 'rascunho' : id;
    Array.prototype.forEach.call(document.querySelectorAll('.it'), function (b) { b.classList.toggle('sel', b.dataset.id === selecionado); });
    $('#foco-roteiro').hidden = true; $('#foco-video').hidden = true; document.body.classList.remove('so-video');
    $('#bt-ajuste').hidden = true; if ($('#bt-manual')) $('#bt-manual').hidden = true; if ($('#bt-aprovar')) $('#bt-aprovar').hidden = true; if ($('#bt-recusar')) $('#bt-recusar').hidden = true; $('#fc-ajuste').hidden = true;
    if (id === 'rascunho' || id === 'novo') {
      window.__abrirRascunho(id === 'novo');
      cabecalho('Seu rascunho', 'Guardado neste aparelho. Escolha onde vai sair, confira e publique ou agende.', null);
      $('#rd-quando').textContent = '';
    } else if (id === 'video') {
      window.__sugestao = null; window.__modoVideo(true);
      cabecalho('Vídeo', 'Escolha o vídeo gravado, escreva o texto na tela e mande editar ou publicar.', null);
    } else {
      var x = itens(true).filter(function (y) { return y.id === id; })[0]; if (!x) return;
      if (x.v && x.v.arquivo) return focarVideoPronto(x, rolar);
      if (x.v) {
        window.__modoVideo(false); $('#modo-post').hidden = true; $('#foco-roteiro').hidden = false;
        document.body.classList.add('so-roteiro');
        cabecalho(x.v.titulo, 'Vai ao ar ' + quando(x.q) + ' no ' + onde(x.v.sugestao.destinos) + '.', ['esp', 'Gravar até ' + quando(x.v.gravarAte)]);
        $('#rt-meta').innerHTML = '<span class="chip">' + E.esc(x.v.tipo || 'Vídeo') + '</span>';
        $('#rt-texto').innerHTML = E.esc(x.v.roteiro).replace(/\*/g, '').replace(/\n/g, '<br>');
        var falado = /^Fala \(1 min/.test(x.v.roteiro || '');
        $('#rt-leg').hidden = !x.v.legenda; $('#rt-leg-t').textContent = x.v.legenda || '';
        $('#rt-como').textContent = falado
          ? 'Este é falado: grave olhando para a câmera e use "Já gravei" para montar com o texto na tela.'
          : 'Não precisa gravar só para este vídeo. Suba qualquer gravação sua em Seus vídeos: eu corto os melhores trechos e este vídeo sai montado sozinho, com o texto na tela e a legenda.';
        $('#rt-acervo').hidden = falado;
        $('#rt-acervo').onclick = function () { if (window.__ir) return window.__ir('acervo/videos'); mostrarSemana(); window.__aba('videos'); };
        $('#rt-copiar').onclick = function () { navigator.clipboard.writeText(x.v.roteiro.replace(/\*/g, '')).then(function () { window.__aviso('Roteiro copiado'); }); };
        $('#rt-gravei').onclick = function () {
          document.body.classList.remove('so-roteiro');
          window.__sugestao = Object.assign({ id: x.id, titulo: x.v.titulo }, x.v.sugestao); window.__modoVideo(true); $('#foco-roteiro').hidden = false;
          document.getElementById('col-edicao').scrollIntoView({ behavior: 'smooth' });
        };
        return rolarFoco(rolar);
      }
      var it = x.p;
      window.__sugestao = Object.assign({ id: it.id, titulo: it.titulo }, it.sugestao);
      window.__abrirPost(it.post, { id: it.id, base: marca(JSON.stringify(it.post)) });
      cabecalho(it.titulo, 'Sugestão: ' + quando(it.sugestao.quando) + ' no ' + onde(it.sugestao.destinos) + '. ' + (it.porque || ''), estadoDe(it) || ['', 'Para aprovar']);
      $('#bt-ajuste').hidden = false; $('#bt-ajuste').onclick = function () { pedirAjuste(it); };
      botaoManual(it); botaoAprovar(it); botaoRecusar(it);
      $('#rd-quando').textContent = 'Sugestão: ' + quando(it.sugestao.quando);
      mostrarAjuste(it);
    }
    document.body.classList.remove('so-roteiro');
    rolarFoco(rolar);
  }
  /* Aprovar esta versão: separado de agendar (a aprovação pertence à versão; se mudar, volta para revisão) */
  function botaoAprovar(it) {
    var b = $('#bt-aprovar'), F = window.MesaFila; if (!b || !F || !F.aprovado) return;
    var ap = F.aprovado(it.id), vale = !!ap && ap.versao === versaoDe(it), f = F.doPost(it.id);
    b.hidden = !!f || !!F.manual(it.id); b.classList.toggle('marcado', vale);
    b.querySelector('.so-pc').textContent = vale ? 'Desfazer aprovação' : 'Aprovar esta versão';
    b.querySelector('.so-fone').textContent = vale ? 'Desaprovar' : 'Aprovar';
    b.onclick = function () {
      b.disabled = true;
      F.aprovar([{ id: it.id, versao: versaoDe(it) }], !vale).then(function () {
        b.disabled = false;
        window.__aviso(!vale ? 'Versão aprovada. Para sair no Instagram, use Publicar ou agendar.' : 'Aprovação desfeita.');
        if (selecionado === it.id) { botaoAprovar(it); var st = estadoDe(it) || ['', 'Para aprovar']; var c = $('#fc-estado'); c.hidden = false; c.className = 'chip ' + st[0]; c.textContent = st[1]; }
      }, function (e) { b.disabled = false; if (e && e.message !== 'cancelado') window.__aviso('Não aprovou: ' + e.message, true); });
    };
  }
  window.__botaoAprovar = botaoAprovar;
  /* Recusar esta versão: some das listas (dá para desfazer em "Versões recusadas") */
  function recusar(it, sim) {
    var F = window.MesaFila, motivo = '';
    if (sim) {
      motivo = prompt('Recusar "' + it.titulo.replace(/\*/g, '') + '"? Ela sai das listas e não vai para o Instagram. Se quiser, diga o que não gostou: eu uso para fazer outra.', '');
      if (motivo === null) return Promise.reject(new Error('cancelado'));
    }
    return F.recusar([{ id: it.id, versao: versaoDe(it) }], sim, motivo).then(function () {
      window.__aviso(sim ? 'Versão recusada. Está em "Versões recusadas" se quiser desfazer.' : 'Recusa desfeita. A peça voltou para a lista.');
    }, function (e) { if (e && e.message !== 'cancelado') window.__aviso('Não recusou: ' + e.message, true); throw e; });
  }
  window.__recusar = function (x, sim) { return recusar(x.p || x.v || x, sim).catch(function () {}); };
  function botaoRecusar(it) {
    var b = $('#bt-recusar'), F = window.MesaFila; if (!b || !F || !F.recusar) return;
    var f = F.doPost && F.doPost(it.id), rec = recusado(it.id);
    b.hidden = !!f || !!F.manual(it.id);
    b.querySelector('.so-pc').textContent = rec ? 'Desfazer recusa' : 'Recusar esta versão';
    b.querySelector('.so-fone').textContent = rec ? 'Desfazer' : 'Recusar';
    b.onclick = function () {
      b.disabled = true;
      recusar(it, !rec).then(function () { b.disabled = false; if (!rec && window.__voltar) window.__voltar(); else botaoRecusar(it); }, function () { b.disabled = false; });
    };
  }
  /* "Já publiquei por fora": marca à mão, vale em qualquer aparelho */
  function botaoManual(it) {
    var b = $('#bt-manual'), F = window.MesaFila; if (!b || !F) return;
    var marcado = !!F.manual(it.id);
    b.hidden = false; b.classList.toggle('marcado', marcado);
    b.querySelector('.so-pc').textContent = marcado ? 'Desmarcar "publicado por mim"' : 'Já publiquei por fora';
    b.querySelector('.so-fone').textContent = marcado ? 'Desmarcar' : 'Publiquei';
    b.onclick = function () {
      b.disabled = true;
      F.marcarManual(it.id, !marcado).then(function () {
        b.disabled = false;
        window.__aviso(!marcado ? 'Marcado como publicado por você.' : 'Desmarcado.');
        if (selecionado === it.id) { botaoManual(it); var st = estadoDe(it); var c = $('#fc-estado'); if (st) { c.hidden = false; c.className = 'chip ' + st[0]; c.textContent = st[1]; } else c.hidden = true; }
      }, function (e) { b.disabled = false; if (e && e.message !== 'cancelado') window.__aviso('Não marcou: ' + e.message, true); });
    };
  }
  function mostrarAjuste(it) {
    if (!it.ajuste) return;
    $('#fc-ajuste').hidden = false;
    var a = it.ajuste, el = $('#fc-ajuste');
    el.className = 'nota pr-aj' + (a.estado === 'sem-claude' ? ' alerta' : '');
    el.textContent = a.estado === 'feito' ? 'Ajustado: ' + (a.resposta || 'pronto.')
      : a.estado === 'sem-claude' ? 'Seu pedido ("' + a.pedido + '") está guardado, mas o ajuste automático ainda não foi ligado no GitHub. Eu faço por aqui na conversa até ele ser ligado.'
      : 'Ajuste pedido: "' + a.pedido + '". Fica pronto em alguns minutos; toque em Atualizar.';
  }
  // vídeo já editado (fica no GitHub privado): assistir, ajustar a legenda e publicar ou agendar
  var urlsVideo = {};
  function focarVideoPronto(x, rolar) {
    var v = x.v;
    window.__modoVideo(false); $('#modo-post').hidden = true; $('#foco-video').hidden = false; document.body.classList.add('so-video');
    window.__sugestao = Object.assign({ id: v.id, titulo: v.titulo }, v.sugestao);
    cabecalho(v.titulo, 'Sugestão: ' + quando(x.q) + ' no ' + onde(v.sugestao.destinos) + '. ' + (v.porque || ''), estadoDe(v) || ['', 'Pronto para aprovar']);
    $('#fv-legenda').value = v.legenda || '';
    var tela = v.tela || {}, temAcervo = !!v.trecho;
    $('#fv-tela').hidden = !temAcervo && !v.tela;
    $('#fv-topo').value = tela.topo || ''; $('#fv-cta').value = tela.cta || '';
    $('#fv-trecho').hidden = false;
    $('#fv-trecho').onclick = function () { window.__trocarTrecho(v); };
    $('#fv-montar').onclick = function () {
      var t = $('#fv-topo').value.trim(); if (!t) return window.__aviso('Escreva o texto da tela', true);
      window.__mudarTela(v, t, $('#fv-cta').value.trim());
    };
    $('#fv-montando').hidden = !v.montando;
    $('#bt-ajuste').hidden = false; $('#bt-ajuste').onclick = function () { pedirAjuste(v); }; mostrarAjuste(v); botaoAprovar(v); botaoRecusar(v);
    botaoManual(v);
    var rot = $('#fv-rot'); rot.hidden = !v.roteiro; if (v.roteiro) rot.innerHTML = '<b>O que está no vídeo</b>' + E.esc(v.roteiro).replace(/\*/g, '').replace(/\n/g, '<br>');
    var el = $('#fv-video'), nota = $('#fv-nota');
    function blob() {
      if (urlsVideo[v.id]) return Promise.resolve(urlsVideo[v.id]);
      nota.textContent = 'Carregando o vídeo...';
      return E.pedirSenha().then(function () { return E.lerArquivo(v.arquivo, 'spot-edicao', 'main'); }).then(function (b) {
        var bb = new Blob([b], { type: 'video/mp4' }); urlsVideo[v.id] = { blob: bb, url: URL.createObjectURL(bb) }; nota.textContent = ''; return urlsVideo[v.id];
      });
    }
    el.removeAttribute('src');
    blob().then(function (o) { if (selecionado === v.id) el.src = o.url; }, function (e) { nota.textContent = 'Não carregou o vídeo: ' + e.message; });
    window.__videoAberto = { v: v, blob: blob };
    $('#fv-publicar').onclick = function () {
      if (window.MesaProva) return window.MesaProva.abrirVideo(v, blob, function () { return $('#fv-legenda').value; }, function (t) { $('#fv-legenda').value = t; });
      blob().then(function (o) { return window.MesaInstagram.publicarVideo(o.blob, v.formato || '9:16', $('#fv-legenda').value); })
        .then(function () { desenhar(); });
    };
    $('#fv-salvar').onclick = function () {
      blob().then(function (o) {
        var f = new File([o.blob], v.id + '.mp4', { type: 'video/mp4' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function () {});
        var a = document.createElement('a'); a.href = o.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      });
    };
    rolarFoco(rolar);
  }
  window.__dadosSemana = function () { return dados; };
  window.__pedirAjuste = pedirAjuste; window.__focar = focar; window.__itens = function () { return itens(); }; window.__itensTodos = function () { return itens(true); }; window.__cartao = cartao; window.__estadoDe = estadoDe;
  window.__partes = partes; window.__quandoTxt = quando; window.__horaTxt = hora; window.__postDaSemana = postDaSemana; window.__hojeBR = hojeBR;
  window.__desenharSemana = function () { desenhar(); };
  window.__mostrarMontando = function (v) { if (selecionado === v.id) $('#fv-montando').hidden = false; };
  function rolarFoco(rolar) { if (rolar !== false) mostrarAberto(); }

  $('#nv-post').addEventListener('click', function () {
    if (temRascunho() && !confirm('Começar um post novo? O seu rascunho atual dá lugar a um modelo.')) return;
    mexeu = true; if (window.__ir) { window.__novo = true; return window.__ir('posts/novo'); } focar('novo');
  });
  $('#nv-video').addEventListener('click', function () { mexeu = true; if (window.__ir) return window.__ir('videos/novo'); focar('video'); });
  $('#sm-rascunho').addEventListener('click', function () { mexeu = true; if (window.__ir) return window.__ir('posts/rascunho'); focar('rascunho'); });

  /* ---------- pedir ajuste: vai para spot-edicao/semana/pedidos/ e o Claude refaz ---------- */
  function pedirAjuste(it, op) {
    op = op || {};
    var d = $('#aj-dlg'), FL = window.MesaFala; $('#aj-titulo').textContent = it.titulo; $('#aj-texto').value = ''; d.hidden = false;
    if (FL) FL.limpar();
    setTimeout(function () { if (!(FL && FL.gravando())) $('#aj-texto').focus(); }, 50);
    $('#aj-cancelar').onclick = function () { d.hidden = true; };
    $('#aj-ok').onclick = function () {
      (FL ? FL.parar() : Promise.resolve()).then(function () {
      var txt = $('#aj-texto').value.trim(), au = FL && FL.audio(); if (!txt && !au) return;
      d.hidden = true;
      var id = E.carimbo(), ped = Object.assign({ versao: 1, post: it.id, pedido: txt, criadoEm: new Date().toISOString() }, op.extra || {});
      E.pedirSenha().then(function () {
        if (!au) return;
        // fala gravada: o áudio vai antes do pedido (o workflow dispara pelo pedido e precisa achar o áudio)
        var ext = /mp4|m4a|aac/.test(au.type) ? 'm4a' : 'webm', cam = 'semana/pedidos/audio/' + id + '-' + it.id + '.' + ext;
        ped.audio = cam; if (!txt) ped.transcrever = true;
        return E.b64DeBlob(au).then(function (b64) { return E.gravar(cam, b64, 'Fala do pedido: ' + it.titulo, 'spot-edicao', 'main'); });
      }).then(function () {
        return E.gravar('semana/pedidos/' + id + '-' + it.id + '.json', E.b64DeTexto(JSON.stringify(ped, null, 1)), 'Ajuste pedido: ' + it.titulo, 'spot-edicao', 'main');
      }).then(function () {
        if (FL) FL.limpar();
        it.ajuste = { pedido: txt || 'Pedido falado (transcrevendo o áudio)', estado: 'pedido' }; if (op.depois) op.depois(it.ajuste); else focar(it.id);
        window.__aviso('Pedido enviado. Toque em Atualizar daqui a alguns minutos.');
      }, function (e) { if (e && e.message !== 'cancelado') window.__aviso('Não enviou: ' + e.message, true); });
      });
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
    var bt = $('#pr-abrir'); bt.disabled = true; bt.textContent = 'Abrindo...';
    return E.pedirSenha().then(function () { return E.lerJSON('semana/prontos.json', 'spot-edicao', 'main'); })
      .then(function (j) {
        dados = j || { semana: hojeBR(), posts: [] };
        window.__semanaPosts = (dados.posts || []).map(function (x) { return x.post; });
        desenhar();
        if (document.body.classList.contains('v-aberto') && selecionado !== 'rascunho' && selecionado !== 'video') focar(selecionado);
        if (window.__aoCarregar) window.__aoCarregar();
        var I = window.MesaInstagram; if (I && I.lista().length) I.atualizar().then(desenhar);
      })
      .catch(function (e) { if (e && e.message !== 'cancelado') window.__aviso('Não abriu a semana: ' + e.message, true); })
      .then(function () { bt.disabled = false; bt.textContent = 'Abrir a semana'; });
  }
  window.__recarregarSemana = carregar;
  $('#pr-abrir').addEventListener('click', carregar);
  $('#sm-atualizar').addEventListener('click', carregar);
  // quando o editor fica pronto: lista com o rascunho e, se a senha está lembrada neste aparelho, a semana abre sozinha
  window.__aoComecar = function () {
    desenhar(); focar('rascunho', false);
    var q = (location.search.match(/tipo=([ABCV])/) || [])[1];
    if (q === 'V') { mexeu = true; focar('video'); }
    if (window.SpotSessao) window.SpotSessao.ler().then(function (t) { if (t) carregar(); });
  };
})();
