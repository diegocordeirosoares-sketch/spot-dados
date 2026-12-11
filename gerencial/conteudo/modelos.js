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
      post: { tipo: 'A', slides: [{ layout: 'resultado', fundo: 'azul', rotulo: 'Fechamento da semana', titulo: 'O que mexeu com o dólar', numeroRotulo: 'Variação na semana', numero: '', antes: '', apoio: 'Uma frase de contexto, sem exagero.', fonte: 'Fonte: Banco Central, PTAX de sexta' }], legenda: LEG } },
    // Fase B (11/12): bases realmente diferentes, cada uma com os desenhos de página de paginas.js
    { id: 'revista', nome: 'Capa de revista', fmt: 'carrossel', rot: 'Carrossel, 5 páginas', desc: 'Foto sangrada com cabeçalho de revista, tese, número, passos e chamada.',
      post: { tipo: 'B', slides: [
        { layout: 'revista', imagem: FOTO, credito: CRED, rotulo: 'Para quem importa', titulo: 'O dólar não avisa. *A sua margem, sim.*', texto: 'Como saber a taxa em que a conta deixa de fechar.' },
        { layout: 'tese', titulo: 'Proteção não é aposta. *É data marcada.*', texto: 'Quem trava escolhe a taxa. Quem espera aceita a do dia.' },
        { layout: 'numero', rotulo: 'Exemplo', titulo: 'Taxa em que a margem zera', numero: '', numeroRotulo: 'Escreva a taxa da sua conta', fonte: 'Conta da Mesa com os seus números' },
        { layout: 'passos', titulo: 'Como achar a *sua taxa.*', texto: 'Venda em reais | Valor e prazo de recebimento\nCustos em dólar | Fatura, frete e impostos de importação\nA taxa que zera | Onde a venda paga os custos\nTrave antes | Quando a taxa for boa para a conta' },
        { layout: 'resumo', titulo: 'Para levar *para a mesa.*', texto: 'Faça a conta antes de precisar\nImposto de importação sobe com o dólar\nTravar é escolher a taxa' }
      ], legenda: LEG } },
    { id: 'jornal', nome: 'Página de jornal', fmt: 'carrossel', rot: 'Carrossel, 4 páginas', desc: 'Manchete com régua dupla, foto como prova, certo e errado e pergunta.',
      post: { tipo: 'A', slides: [
        { layout: 'jornal', rotulo: 'Quinta, 11 de dezembro', titulo: 'O que o dólar desta semana *ensina a quem importa*', texto: 'Escreva aqui a notícia com as suas palavras: o que aconteceu, por que importa para quem paga em dólar e o que muda na decisão desta semana. O texto corre em duas colunas, como numa página de jornal, e cada número leva a fonte e a data. Termine com a pergunta que o cliente vai fazer na mesa, e responda na página seguinte.' },
        { layout: 'prova', imagem: FOTO, credito: CRED, titulo: 'A decisão saiu *e o mercado já esperava.*', texto: 'Legenda da foto: quem, onde e quando. Nunca nomeie quem não tem certeza.' },
        { layout: 'certoerrado', titulo: 'O que fazer *com a notícia.*', texto: '- Correr para fechar tudo no mesmo dia\n- Esperar a cotação perfeita\n+ Rever a conta com a taxa nova\n+ Travar a parte que já tem data' },
        { layout: 'pergunta', titulo: 'Você já sabe *a sua taxa?*', texto: 'Me conta nos comentários ou no direct.' }
      ], legenda: LEG } },
    { id: 'numeros', nome: 'A conta em números', fmt: 'carrossel', rot: 'Carrossel, 4 páginas', desc: 'Capa dividida, torre de números, barras a partir do zero e resumo.',
      post: { tipo: 'B', slides: [
        { layout: 'dividida', imagem: FOTO, credito: CRED, rotulo: 'Exemplo de importação', titulo: 'Três números que *decidem o câmbio.*', texto: 'Cada número explicado na própria página.' },
        { layout: 'torre', titulo: 'A conta *passo a passo.*', texto: 'R$ 350 mil | Venda em reais, recebida em 60 dias\nUS$ 50 mil | Fatura do fornecedor\nR$ ? | Escreva a taxa em que a margem zera', fonte: 'Exemplo da Mesa. Troque pelos números do cliente.' },
        { layout: 'barras', rotulo: 'Exemplo', titulo: 'Quanto sobra *em cada taxa.*', texto: 'R$ 5,40 | ?\nR$ 5,60 | ?\nR$ 5,80 | ?', fonte: 'Escreva o que sobra em cada taxa, com a conta na legenda.' },
        { layout: 'resumo', titulo: 'O que essa conta *mostra.*', texto: 'A taxa de equilíbrio vem antes da cotação do dia\nCusto em dólar inclui os impostos\nProteger é escolher onde parar' }
      ], legenda: LEG } },
    { id: 'erro-comum', nome: 'Erro comum', fmt: 'carrossel', rot: 'Carrossel, 5 páginas', desc: 'Tese escura, antes e depois, certo e errado, três cartões e pergunta.',
      post: { tipo: 'A', slides: [
        { layout: 'tese', fundo: 'escuro', titulo: 'O erro não é o dólar subir. *É não ter a conta.*' },
        { layout: 'antesdepois', titulo: 'O que muda', texto: 'Antes | Fechar o câmbio no dia do pagamento, com a taxa que vier.\nDepois | Saber a taxa da conta e travar quando ela aparecer.' },
        { layout: 'certoerrado', titulo: 'Na prática.', texto: '- Olhar só a cotação do dia\n- Deixar tudo para a véspera\n+ Conferir prazo e custo total\n+ Dividir o pagamento em datas' },
        { layout: 'cartoes', titulo: 'Três perguntas *antes de fechar.*', texto: 'Quando eu pago? | A data manda mais que a cotação\nQuanto custa de verdade? | Taxa total, não só o dólar\nQual taxa fecha a conta? | O seu ponto de equilíbrio' },
        { layout: 'pergunta', titulo: 'Qual dessas você *já viveu?*', texto: 'Me conta no direct.' }
      ], legenda: LEG } },
    { id: 'remessa-passos', nome: 'Passo a passo da remessa', fmt: 'carrossel', rot: 'Carrossel, 3 páginas', desc: 'Capa dividida, degraus numerados e chamada final.',
      post: { tipo: 'B', slides: [
        { layout: 'dividida', imagem: FOTO, credito: CRED, rotulo: 'Remessa para a família', titulo: 'O dinheiro precisa *chegar dia 5.*' },
        { layout: 'passos', titulo: 'Do pedido *à conta de lá.*', texto: 'Dados de quem recebe | Nome, banco e código do banco\nPrazo do banco de lá | Quantos dias úteis leva\nFeriados nos dois países | Eles atrasam a chegada\nEnvie com folga | A data manda mais que a cotação' },
        { layout: 'resumo', titulo: 'Tranquilidade *tem data marcada.*', texto: 'Planeje a remessa do mês\nCompare a taxa total\nGuarde o comprovante', rotulo: 'Me chama no direct' }
      ], legenda: LEG } },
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
