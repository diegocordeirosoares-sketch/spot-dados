/* Modelos da Mesa (10/12, especificação do GPT, tela 04): pontos de partida para a mesma decisão em vários formatos.
   Usar um modelo abre um rascunho novo (o anterior fica guardado). Favoritos ficam neste aparelho. */
(function () {
  'use strict';
  var M = window.MesaSlides, E = window.MesaEdicao;
  var $ = function (s) { return document.querySelector(s); };
  var esc = E.esc;
  var FOTO = '../../fotos/mesa-2026-12-04.jpg', CRED = 'Foto: Valter Campanato/Agência Brasil';
  var LEG = 'Escreva aqui a legenda do post, com outra perspectiva: a história da mesa, em primeira pessoa. Termine com um convite para conversar no direct.';

  var MODELOS = [
    { id: 'conta-venda', nome: 'A conta da venda', fmt: 'carrossel', rot: 'Carrossel, 5 páginas', desc: 'Capa com foto e quatro páginas de texto.',
      post: { tipo: 'B', slides: [
        { layout: 'foto', imagem: FOTO, credito: CRED, titulo: 'A que taxa a sua *margem zera?*' },
        { titulo: 'Comece pela *venda em reais.*', texto: 'Valor da venda e prazo de recebimento. Cada número explicado aqui mesmo, sem conta solta.' },
        { titulo: 'Depois, os *custos em dólar.*', texto: 'Fatura, frete e os impostos de importação, que sobem junto com o dólar.' },
        { titulo: 'A taxa em que *a margem zera.*', texto: 'A conta passo a passo: venda, custos e o que sobra em cada taxa.' },
        { titulo: 'Proteção *se faz antes.*', texto: 'Quando a taxa estiver boa para a sua conta, é hora de travar.' }
      ], legenda: LEG } },
    { id: 'tres-cenas', nome: 'Caso em três cenas', fmt: 'carrossel', rot: 'Carrossel, 3 páginas', desc: 'Uma decisão, duas parcelas e o que ficou em aberto.',
      post: { tipo: 'A', cfg: { fundo: 'escuro' }, slides: [
        { titulo: 'Você travou metade. *E a outra metade?*', texto: 'Conte a situação do cliente em duas linhas.' },
        { titulo: 'Duas parcelas, *duas taxas.*', texto: 'O que foi protegido e o que ficou exposto.' },
        { titulo: 'O que ficou *em aberto.*', texto: 'A decisão que ainda cabe tomar, do ponto de vista de quem importa.' }
      ], legenda: LEG } },
    { id: 'na-mesa', nome: 'Na mesa', fmt: 'post', rot: 'Post, foto e legenda', desc: 'Uma foto sua com a história na legenda.',
      post: { tipo: 'C', slides: [{ layout: 'foto', imagem: FOTO, credito: CRED, titulo: 'O preço da venda *já estava fechado.*' }], legenda: LEG } },
    { id: 'regra-mesa', nome: 'Regra da mesa', fmt: 'post', rot: 'Post, só texto', desc: 'Uma frase em destaque e um exemplo na legenda.',
      post: { tipo: 'A', slides: [{ layout: 'texto', fundo: 'azul', titulo: 'O preço da venda pode *esperar pelo dólar?*', texto: 'Uma lei curta da mesa, em uma ou duas linhas.' }], legenda: LEG } },
    { id: 'checklist', nome: 'Checklist da remessa', fmt: 'carrossel', rot: 'Carrossel, 3 páginas', desc: 'A data de chegada orienta três páginas.',
      post: { tipo: 'A', slides: [
        { fundo: 'azul', titulo: 'O dinheiro precisa *chegar dia 5.*', texto: 'Para quem manda remessa para a família todo mês.' },
        { fundo: 'claro', titulo: 'Antes de enviar, *confira.*', caixa: 'Dados de quem recebe\nPrazo do banco de lá\nFeriados nos dois países\nTaxa total, não só a cotação' },
        { titulo: 'Tranquilidade *tem data marcada.*', texto: 'Planejar a remessa vale mais do que acertar a cotação do dia.' }
      ], legenda: LEG } },
    { id: 'fechamento', nome: 'Fechamento da semana', fmt: 'post', rot: 'Post, resultado', desc: 'Um número decisivo, com fonte e data.',
      post: { tipo: 'A', slides: [{ layout: 'resultado', fundo: 'azul', rotulo: 'Fechamento da semana', titulo: 'O que mexeu com o dólar', numeroRotulo: 'Variação na semana', numero: '0,00%', antes: 'Semana anterior: 0,00%', apoio: 'Uma frase de contexto, sem exagero.', fonte: 'Fonte: Banco Central, PTAX de sexta' }], legenda: LEG } },
    { id: 'grafico', nome: 'O gráfico na hora certa', fmt: 'video', rot: 'Reels, até 3 minutos', desc: 'Fala, dado com fonte e volta para a câmera.', video: true,
      dica: 'Grave a fala e envie em Seus vídeos. Eu ponho o gráfico com fonte e data no momento do número.' },
    { id: 'ideia-tela', nome: 'Uma ideia na tela', fmt: 'video', rot: 'Reels, 10 segundos', desc: 'Cena curta, uma pergunta e a conta na legenda.', video: true,
      dica: 'Escolha um vídeo seu trabalhando, sem falar. A frase vai na tela e a conta na legenda.' }
  ];

  var FAV = 'mesa-modelos-fav', filtro = 'todos';
  function favs() { try { return JSON.parse(localStorage.getItem(FAV)) || []; } catch (e) { return []; } }
  function favoritar(id) { var f = favs(), i = f.indexOf(id); if (i < 0) f.push(id); else f.splice(i, 1); try { localStorage.setItem(FAV, JSON.stringify(f)); } catch (e) {} }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  function postDe(m) { var p = clonar(m.post); p.cfg = Object.assign({}, window.__CFG || {}, p.cfg || {}); return p; }

  function usar(m) {
    if (m.video) { window.__aviso(m.dica); return window.__ir('videos'); }
    window.__modeloNovo = postDe(m); window.__novo = true; window.__ir('posts/novo');
  }
  function capa(m) {
    var box = document.createElement('div'); box.className = 'md-capa';
    if (m.video) { box.innerHTML = '<span class="md-play"><svg viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg>' + esc(m.rot) + '</span>'; return box; }
    var p = postDe(m), n = Math.min(p.slides.length, 3);
    for (var i = n - 1; i >= 0; i--) {
      var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(p); c.style.setProperty('--k', i);
      M.desenhar(c, p, i); box.appendChild(c);
    }
    return box;
  }
  function desenhar() {
    var f = favs(), n = { todos: MODELOS.length, post: 0, carrossel: 0, video: 0, fav: 0 };
    MODELOS.forEach(function (m) { n[m.fmt]++; if (f.indexOf(m.id) >= 0) n.fav++; });
    $('#md-filtros').innerHTML = [['todos', 'Todos'], ['post', 'Post'], ['carrossel', 'Carrossel'], ['video', 'Vídeo'], ['fav', 'Favoritos']].map(function (x) {
      return '<button type="button" data-f="' + x[0] + '" class="' + (filtro === x[0] ? 'sel' : '') + '">' + x[1] + '<i>' + n[x[0]] + '</i></button>';
    }).join('');
    Array.prototype.forEach.call($('#md-filtros').querySelectorAll('button'), function (b) { b.onclick = function () { filtro = b.dataset.f; desenhar(); }; });
    $('#md-anterior').hidden = !temAnterior();
    var g = $('#md-grade'); g.innerHTML = '';
    var l = MODELOS.filter(function (m) { return filtro === 'todos' || (filtro === 'fav' ? f.indexOf(m.id) >= 0 : m.fmt === filtro); });
    if (!l.length) g.innerHTML = '<p class="pl-vazio">Nenhum favorito ainda. Toque no coração de um modelo para guardar aqui.</p>';
    l.forEach(function (m) {
      var el = document.createElement('div'); el.className = 'cartao md-it'; el.dataset.id = m.id;
      var fav = f.indexOf(m.id) >= 0;
      el.innerHTML = '<div class="md-topo"><span>' + esc(m.rot) + '</span><button type="button" class="md-fav' + (fav ? ' on' : '') + '" aria-label="' + (fav ? 'Tirar dos favoritos' : 'Favoritar') + '" aria-pressed="' + fav + '"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></div>';
      el.appendChild(capa(m));
      el.insertAdjacentHTML('beforeend', '<b>' + esc(m.nome) + '</b><small>' + esc(m.desc) + '</small><button type="button" class="md-usar">Usar modelo <i>›</i></button>');
      el.querySelector('.md-fav').onclick = function () { favoritar(m.id); desenhar(); };
      el.querySelector('.md-usar').onclick = function () { usar(m); };
      g.appendChild(el);
    });
  }
  function temAnterior() { try { return !!localStorage.getItem('mesa-conteudo-rascunho-anterior'); } catch (e) { return false; } }
  $('#md-anterior').onclick = function () {
    try { // troca: o anterior volta a ser o rascunho, o atual fica guardado como anterior
      var a = localStorage.getItem('mesa-conteudo-rascunho-anterior'), r = localStorage.getItem('mesa-conteudo-rascunho-v1');
      localStorage.setItem('mesa-conteudo-rascunho-v1', a); if (r) localStorage.setItem('mesa-conteudo-rascunho-anterior', r);
    } catch (e) {}
    window.__ir('posts/rascunho');
  };
  $('#md-branco').onclick = function () { window.__novo = true; window.__ir('posts/novo'); };
  window.MesaModelos = { desenhar: desenhar, lista: MODELOS };
})();
