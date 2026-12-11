(function () {
  'use strict';
  var M = window.MesaSlides;
  var CHAVE = 'mesa-conteudo-rascunho-v1';
  var CFG = { nome: 'Diego Cordeiro', arroba: '@diegocordeirosoares', empresa: 'Golden Invest XP', serie: 'Quanto vale um dólar', fundo: 'mesa', foto: '../../app/imagens/diego.jpg' };

  var EXEMPLO_A = {
    tipo: 'A', cfg: CFG,
    slides: [
      { titulo: 'Ninguém quer saber se o dólar vai subir. *Quer saber se decidiu bem.*', texto: 'Uma conversa de mesa sobre a taxa que você fecha e a taxa que você imagina.' },
      { titulo: 'Olhando para trás, *todo mundo acerta.*', texto: 'Depois que a taxa anda, fica fácil calcular quanto custaram 10 ou 20 centavos numa fatura.\n\nEsse cálculo tem nome: viés retrospectivo. Ele mostra o passado com uma clareza que ninguém tinha na hora de fechar.' },
      { titulo: 'Antes de fechar, a tela só mostra *duas setas.*', texto: 'Pode subir, pode cair. Ninguém sabe quanto, nem por quanto tempo cada cenário vai durar.\n\nQuem espera a certeza para decidir costuma decidir pressionado pelo prazo.' },
      { titulo: 'A taxa de mercado *não tem data marcada.*', texto: 'Ela muda a cada negócio, o dia inteiro. A sua taxa funciona diferente: quando você trava, ela ganha data, hora e valor.\n\nPor isso a trava é a única previsão certa do câmbio, a previsão da sua taxa.' },
      { titulo: 'A conta que importa é *onde a sua margem zera.*', texto: 'Com ela feita, você sabe até que taxa o negócio fica de pé. Antes desse ponto há folga, depois dele começa o prejuízo.\n\nEsse número vale mais do que qualquer palpite sobre o dólar.' },
      { titulo: 'Acompanhe o mercado *como a previsão do tempo.*', texto: 'Ninguém controla a chuva, mas ninguém marca a mudança para o dia do temporal.\n\nCom o dólar acontece o mesmo: dia de Copom, Payroll ou decisão do Fed pede mais cuidado antes de fechar uma operação grande.' },
      { titulo: 'Proteção *se faz antes.*', texto: 'Quando a taxa estiver boa para a sua conta, é hora de travar. Quando não estiver, é hora de ajustar custo e preço para suportar a taxa que vier.\n\nNa mesa, a conversa começa pela sua margem e só depois vai para a tela.' }
    ],
    legenda: 'Toda semana alguém me mostra a conta de quanto teria economizado se tivesse fechado o câmbio uns dias antes. Olhando para trás, essa conta é fácil. Na hora de decidir, a tela só mostra que o dólar pode subir ou cair.\n\nO que muda o resultado é saber onde a sua margem zera e travar quando a taxa estiver boa para a sua conta. A trava é a única taxa com data e hora marcada.\n\nSe você importa ou exporta e quer fazer essa conta comigo, me chama no direct.'
  };
  var EXEMPLO_C = {
    tipo: 'C', cfg: CFG,
    slides: [{ titulo: 'O dólar mexe todo dia. *A sua margem decide.*', rotulos: 'Quanto vale um dólar   Importação', imagem: '../../fotos/mesa-2026-12-04.jpg', credito: 'Foto: Valter Campanato/Agência Brasil', foco: 0.5 }],
    legenda: 'A cotação muda a cada minuto, e ninguém acerta para onde ela vai. O que dá para saber hoje é até que taxa a sua operação fica de pé.\n\nCom esse número na mão, a decisão de travar deixa de ser palpite. Quer fazer essa conta comigo? Me chama no direct.'
  };
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  var $ = function (s) { return document.querySelector(s); };
  var todos = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* O post em foco: o rascunho deste aparelho ou um post da semana (contexto = id do post).
     Mudanças num post da semana ficam guardadas neste aparelho até ele ser publicado. */
  var original = null;
  var contexto = null; // { id, base } quando é post da semana
  var post = carregar(CHAVE) || clonar(EXEMPLO_A);
  var atual = 0;

  function carregar(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function chaveAtual() { return contexto ? 'mesa-edit-' + contexto.id : CHAVE; }
  var tSalvo;
  function salvar() {
    try {
      var v = contexto ? { base: contexto.base, post: post } : post;
      localStorage.setItem(chaveAtual(), JSON.stringify(v));
      clearTimeout(tSalvo); tSalvo = setTimeout(function () { $('#salvo-em').textContent = 'Mudanças guardadas neste aparelho.'; }, 300);
    } catch (e) { $('#salvo-em').textContent = 'Não coube no aparelho; as mudanças valem até fechar a página.'; }
    if (contexto && window.__editado) window.__editado(contexto.id);
  }
  var tAviso;
  function aviso(txt, erro) {
    var el = $('#msg'); el.textContent = txt; el.className = 'msg' + (erro ? ' erro' : ''); el.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(function () { el.hidden = true; }, 3200);
  }
  window.__aviso = aviso;

  /* ---------- visor: slide grande com setas ---------- */
  function desenharGrande() {
    var g = $('#grande'); g.width = M.W; g.height = M.altura(post);
    var r = M.desenhar(g, post, atual);
    Promise.resolve(r).then(function () { if (window.__aoDesenhar) window.__aoDesenhar(post, atual); });
    return r;
  }
  function irPara(i) {
    atual = Math.max(0, Math.min(post.slides.length - 1, i));
    montarTira(); montarCampos();
  }
  $('#g-ant').addEventListener('click', function () { irPara(atual - 1); });
  $('#g-prox').addEventListener('click', function () { irPara(atual + 1); });
  document.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || document.querySelector('.dlg:not([hidden])')) return;
    if (e.key === 'ArrowLeft') irPara(atual - 1); else if (e.key === 'ArrowRight') irPara(atual + 1);
  });

  /* ---------- tira de miniaturas ---------- */
  function montarTira() {
    var tira = $('#tira'); tira.innerHTML = '';
    var varios = post.tipo !== 'C';
    post.slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.className = 'mini' + (i === atual ? ' sel' : ''); b.type = 'button';
      b.setAttribute('aria-label', 'Slide ' + (i + 1));
      var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(post);
      b.appendChild(c);
      if (varios) { var n = document.createElement('i'); n.textContent = i + 1; b.appendChild(n); }
      b.addEventListener('click', function () { irPara(i); });
      tira.appendChild(b);
      M.desenhar(c, post, i);
    });
    if (varios && post.slides.length < M.MAX_SLIDES) {
      var mais = document.createElement('button'); mais.type = 'button'; mais.className = 'mini novo';
      mais.innerHTML = '<span>+</span><small>Slide</small>'; mais.setAttribute('aria-label', 'Novo slide');
      mais.addEventListener('click', function () {
        post.slides.splice(atual + 1, 0, { titulo: 'Novo slide', texto: '' }); atual = atual + 1; mudou(true);
      });
      tira.appendChild(mais);
    }
    tira.hidden = !varios;
    var sel = tira.children[atual]; if (sel && sel.scrollIntoView && tira.scrollWidth > tira.clientWidth) tira.scrollLeft = sel.offsetLeft - tira.clientWidth / 2 + 32;
    $('#g-ant').disabled = atual === 0; $('#g-prox').disabled = atual >= post.slides.length - 1;
    $('#g-ant').hidden = $('#g-prox').hidden = !varios;
    $('#g-n').textContent = varios ? 'Slide ' + (atual + 1) + ' de ' + post.slides.length : 'Post único';
    $('#contagem').textContent = varios ? post.slides.length + ' slides' + (post.slides.length > 7 ? ' (acima do padrão de 7)' : '') : '';
    desenharGrande(); montarLayouts();
  }
  function redesenharAtual() {
    desenharGrande();
    var c = $('#tira').children[atual]; if (c && c.querySelector('canvas')) M.desenhar(c.querySelector('canvas'), post, atual);
  }

  /* ---------- campos ---------- */
  function comImagem() { var l = M.layout(post, atual); if (M.PAGINAS && M.PAGINAS[l]) return !!(M.PAGINA_COM_FOTO || {})[l]; return l === 'resultado' ? !!post.slides[atual].imagem : (l !== 'texto' || !!post.slides[atual].imagem); }
  function montarCampos() {
    var s = post.slides[atual];
    $('#n-slide').textContent = post.tipo === 'C' ? 'Este post' : 'Slide ' + (atual + 1);
    $('#f-titulo').value = s.titulo || '';
    $('#f-texto').value = s.texto || '';
    $('#f-fonte').value = s.fonte || '';
    $('#f-rotulos').value = s.rotulos || '';
    $('#f-credito').value = s.credito || '';
    var lAt = M.layout(post, atual), pag = !!(M.PAGINAS && M.PAGINAS[lAt]);
    document.body.classList.toggle('lay-res', lAt === 'resultado' || pag);
    var dica = document.getElementById('dica-pagina'); if (dica) { dica.textContent = pag ? (DICAS[lAt] || '') : ''; dica.hidden = !pag || !DICAS[lAt]; }
    var o = original && original.slides[atual];
    $('#bt-foto-original').style.display = (o && o.imagem && o.imagem !== post.slides[atual].imagem) ? '' : 'none';
    ['rotulo', 'numeroRotulo', 'numero', 'antes'].forEach(function (k) { $('#f-' + k).value = s[k] || ''; });
    $('#f-foco').value = Math.round((s.foco == null ? 0.5 : s.foco) * 100);
    $('#f-zoom').value = Math.round((s.zoom || 1) * 100);
    document.body.classList.toggle('com-imagem', comImagem());
    document.body.classList.toggle('tipo-c', post.tipo === 'C');
    $('#bt-esq').disabled = atual === 0; $('#bt-dir').disabled = atual === post.slides.length - 1;
    $('#bt-remover').disabled = post.slides.length < 2;
    $('#f-legenda').value = post.legenda || ''; contarLegenda();
    $('#f-fundo').value = post.cfg.fundo || 'mesa';
    $('#f-formato').value = post.cfg.formato || '4:5';
    todos('.tipos button').forEach(function (b) { b.classList.toggle('sel', b.dataset.tipo === post.tipo); });
    marcarDestino();
  }
  function contarLegenda() {
    var n = ($('#f-legenda').value || '').length;
    var el = $('#n-legenda'); el.textContent = n + ' / ' + M.LIMITE_LEGENDA; el.classList.toggle('erro', n > M.LIMITE_LEGENDA);
  }
  var tRedes;
  function mudou(tudo) {
    salvar();
    if (tudo) { montarTira(); montarCampos(); return; }
    clearTimeout(tRedes); tRedes = setTimeout(redesenharAtual, 120);
  }
  function ligar(id, campo, conv) {
    $(id).addEventListener('input', function (e) { post.slides[atual][campo] = conv ? conv(e.target.value) : e.target.value; mudou(); });
  }
  ligar('#f-titulo', 'titulo'); ligar('#f-texto', 'texto'); ligar('#f-fonte', 'fonte');
  ligar('#f-rotulos', 'rotulos'); ligar('#f-credito', 'credito');
  ['rotulo', 'numeroRotulo', 'numero', 'antes'].forEach(function (k) { ligar('#f-' + k, k); });
  ligar('#f-foco', 'foco', function (v) { return Number(v) / 100; });
  ligar('#f-zoom', 'zoom', function (v) { return Number(v) / 100; });
  $('#f-legenda').addEventListener('input', function (e) { post.legenda = e.target.value; contarLegenda(); salvar(); });
  $('#f-fundo').addEventListener('change', function (e) { post.cfg.fundo = e.target.value; mudou(true); });
  $('#f-formato').addEventListener('change', function (e) {
    post.cfg.formato = e.target.value;
    if (e.target.value === '9:16') post.destinos = ['stories'];
    else if (destinos().join() === 'stories') post.destinos = ['feed'];
    mudou(true);
  });

  /* ---------- arrastar a foto no slide grande (ou passar o slide, quando não há foto) ---------- */
  (function () {
    var g = $('#grande'), ini = null;
    g.addEventListener('pointerdown', function (e) {
      var s = post.slides[atual], foto = !!s.imagem && M.layout(post, atual) !== 'texto';
      ini = { x: e.clientX, y: e.clientY, foto: foto, fx: s.focoX == null ? 0.5 : s.focoX, fy: s.foco == null ? 0.5 : s.foco };
      if (foto) { g.setPointerCapture(e.pointerId); $('#mao').hidden = true; }
    });
    g.addEventListener('pointermove', function (e) {
      if (!ini || !ini.foto) return;
      var s = post.slides[atual], r = g.getBoundingClientRect(), k = 1.6 / Math.max(1, s.zoom || 1);
      // arrastar para a direita mostra mais da esquerda da foto
      s.focoX = Math.min(1, Math.max(0, ini.fx - (e.clientX - ini.x) / r.width * k));
      s.foco = Math.min(1, Math.max(0, ini.fy - (e.clientY - ini.y) / r.height * k));
      clearTimeout(tRedes); tRedes = setTimeout(desenharGrande, 16);
    });
    function soltar(e) {
      if (!ini) return;
      var i = ini; ini = null;
      if (i.foto) { mudou(); return; }
      var dx = e.clientX - i.x; // slide de texto: deslizar passa o slide, como no Instagram
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - i.y)) irPara(atual + (dx < 0 ? 1 : -1));
    }
    g.addEventListener('pointerup', soltar); g.addEventListener('pointercancel', function () { ini = null; });
  })();

  /* ---------- desenho de cada slide ---------- */
  var LAYS = [['texto', 'Só texto'], ['foto', 'Foto com título'], ['caixa', 'Frase na caixa'], ['resultado', 'Resultado']].concat(Object.keys(M.NOMES_PAGINA || {}).map(function (k) { return [k, M.NOMES_PAGINA[k]]; }));
  var DICAS = {
    revista: 'Quem e quando vira a chamada em amarelo acima do título. Texto: uma linha de apoio.',
    dividida: 'Quem e quando vira a chamada acima do título. Texto: uma ou duas linhas.',
    tese: 'Só o título, grande. Texto opcional embaixo.',
    numero: 'Use Número principal, o que ele mede (Acima do número) e a Fonte do dado.',
    torre: 'Texto: até 3 linhas no formato  número | o que é. A última é a decisiva.',
    barras: 'Texto: uma linha por barra no formato  rótulo | valor. As barras começam do zero.',
    antesdepois: 'Texto: duas linhas no formato  Antes | frase  e  Depois | frase.',
    certoerrado: 'Texto: linhas com - (em vez de) e linhas com + (faça assim).',
    passos: 'Texto: até 5 linhas no formato  passo | explicação. O último fica em destaque.',
    cartoes: 'Texto: até 3 linhas no formato  título do cartão | explicação.',
    prova: 'Foto de ponta a ponta, título e a legenda da foto no Texto. Coloque o crédito.',
    jornal: 'Quem e quando vira a linha da data. Texto corre em duas colunas.',
    resumo: 'Texto: até 5 linhas, uma por ideia. Quem e quando vira o botão (padrão: Me chama no direct).',
    pergunta: 'Título com a pergunta. Texto opcional embaixo.'
  };
  function montarLayouts() {
    var el = $('#lays'); el.innerHTML = '';
    var atualL = M.layout(post, atual);
    LAYS.forEach(function (l) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'lay' + (l[0] === atualL ? ' sel' : '');
      var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(post); b.appendChild(c);
      b.appendChild(document.createTextNode(l[1]));
      var cp = clonar(post); cp.slides[atual].layout = l[0];
      if (l[0] !== 'texto' && l[0] !== 'resultado' && !(M.PAGINAS[l[0]] && !M.PAGINA_COM_FOTO[l[0]]) && !cp.slides[atual].imagem) cp.slides[atual].imagem = EXEMPLO_C.slides[0].imagem;
      M.desenhar(c, cp, atual);
      b.addEventListener('click', function () {
        var s = post.slides[atual]; s.layout = l[0];
        if (l[0] !== 'texto' && l[0] !== 'resultado' && !(M.PAGINAS[l[0]] && !M.PAGINA_COM_FOTO[l[0]]) && !s.imagem) aviso('Escolha uma foto para este slide em "Trocar foto"');
        mudou(true);
      });
      el.appendChild(b);
    });
  }

  /* ---------- onde vai sair ---------- */
  function destinos() { return post.destinos || (post.cfg.formato === '9:16' ? ['stories'] : ['feed']); }
  function marcarDestino() {
    var d = destinos().join(',');
    todos('#f-destino button').forEach(function (b) { b.classList.toggle('sel', b.dataset.d === d); });
  }
  todos('#f-destino button').forEach(function (b) {
    b.addEventListener('click', function () {
      post.destinos = b.dataset.d.split(',');
      // só Stories: o desenho vira tela cheia; com Feed, volta ao retrato se estava em tela cheia
      if (b.dataset.d === 'stories') post.cfg.formato = '9:16';
      else if (post.cfg.formato === '9:16') post.cfg.formato = '4:5';
      mudou(true);
    });
  });
  window.__destinos = destinos;

  /* ---------- foto, ordem, modelo ---------- */
  $('#f-foto').addEventListener('change', function (e) {
    var arq = e.target.files && e.target.files[0]; if (!arq) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      var im = new Image();
      im.onload = function () { // reduz para caber no aparelho
        var max = 1800, s = Math.min(1, max / Math.max(im.width, im.height));
        var c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        var sl = post.slides[atual];
        sl.imagem = c.toDataURL('image/jpeg', 0.86); sl.credito = ''; sl.foco = 0.5; sl.focoX = 0.5; sl.zoom = 1;
        if (window.__guardarFoto) window.__guardarFoto(sl.imagem, arq.name); // fica em Suas fotos para usar de novo
        if (M.layout(post, atual) === 'texto') sl.layout = 'foto';
        mudou(true);
      };
      im.src = leitor.result;
    };
    leitor.readAsDataURL(arq); e.target.value = '';
  });
  // foto escolhida em "Suas fotos" (acervo.js)
  window.__usarFoto = function (dataUrl) {
    var sl = post.slides[atual];
    sl.imagem = dataUrl; sl.credito = ''; sl.foco = 0.5; sl.focoX = 0.5; sl.zoom = 1;
    if (M.layout(post, atual) === 'texto') sl.layout = 'foto';
    mudou(true);
  };
  $('#bt-foto-original').addEventListener('click', function () {
    var o = original && original.slides[atual]; if (!o) return;
    var sl = post.slides[atual];
    ['imagem', 'credito', 'foco', 'focoX', 'zoom', 'layout'].forEach(function (k) { if (o[k] == null) delete sl[k]; else sl[k] = o[k]; });
    aviso('Imagem original de volta');
    mudou(true);
  });
  $('#bt-sem-foto').addEventListener('click', function () {
    var sl = post.slides[atual]; sl.imagem = ''; sl.credito = '';
    if (M.layout(post, atual) === 'foto' || M.layout(post, atual) === 'caixa') sl.layout = 'texto';
    mudou(true);
  });
  $('#bt-esq').addEventListener('click', function () { mover(-1); });
  $('#bt-dir').addEventListener('click', function () { mover(1); });
  function mover(d) {
    var j = atual + d; if (j < 0 || j >= post.slides.length) return;
    var t = post.slides[atual]; post.slides[atual] = post.slides[j]; post.slides[j] = t; atual = j; mudou(true);
  }
  $('#bt-remover').addEventListener('click', function () {
    if (post.slides.length < 2 || !confirm('Remover o slide ' + (atual + 1) + '?')) return;
    post.slides.splice(atual, 1); atual = Math.min(atual, post.slides.length - 1); mudou(true);
  });
  todos('.tipos button').forEach(function (b) {
    b.addEventListener('click', function () {
      var tipo = b.dataset.tipo; if (tipo === post.tipo) return;
      if (tipo === 'C') { if (!confirm('Post único usa só o primeiro slide. Continuar?')) return; post.slides = post.slides.slice(0, 1); }
      post.tipo = tipo;
      if (tipo !== 'A' && !post.slides[0].imagem) { post.slides[0].imagem = EXEMPLO_C.slides[0].imagem; post.slides[0].credito = EXEMPLO_C.slides[0].credito; }
      if (tipo !== 'A' && !post.slides[0].layout) post.slides[0].layout = 'foto';
      atual = 0; mudou(true);
    });
  });
  $('#bt-exemplo').addEventListener('click', function () {
    if (!confirm('Trocar este post pelo exemplo?')) return;
    var ex = clonar(post.tipo === 'C' ? EXEMPLO_C : EXEMPLO_A); ex.tipo = post.tipo; ex.cfg = post.cfg;
    if (post.tipo === 'B') { ex.slides[0].imagem = EXEMPLO_C.slides[0].imagem; ex.slides[0].credito = EXEMPLO_C.slides[0].credito; }
    post = ex; atual = 0; mudou(true);
  });
  $('#bt-copiar').addEventListener('click', function () {
    var t = post.legenda || '';
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso('Legenda copiada'); }, function () {
      $('#f-legenda').select(); document.execCommand('copy'); aviso('Legenda copiada');
    });
  });

  /* ---------- exportar ---------- */
  function gerarArquivos(formato) {
    var post = window.__post();
    if (formato && formato !== post.cfg.formato) { post = clonar(post); post.cfg.formato = formato; } // ex.: versão 9:16 para o Stories
    var total = post.slides.length, arquivos = [], cadeia = Promise.resolve();
    var data = new Date().toISOString().slice(0, 10);
    post.slides.forEach(function (s, i) {
      cadeia = cadeia.then(function () {
        var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(post);
        return M.desenhar(c, post, i).then(function () {
          return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/jpeg', 0.92); });
        }).then(function (b) {
          arquivos.push(new File([b], 'mesa-' + data + '-' + String(i + 1).padStart(2, '0') + '-de-' + total + '.jpg', { type: 'image/jpeg' }));
        });
      });
    });
    return cadeia.then(function () { return arquivos; });
  }
  $('#bt-baixar').addEventListener('click', function () {
    gerarArquivos().then(function (arqs) {
      if (navigator.canShare && navigator.canShare({ files: arqs })) {
        return navigator.share({ files: arqs }).catch(function () {});
      }
      arqs.forEach(function (a, i) {
        setTimeout(function () {
          var u = URL.createObjectURL(a), l = document.createElement('a'); l.href = u; l.download = a.name;
          document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        }, i * 350);
      });
      aviso(arqs.length + (arqs.length > 1 ? ' imagens prontas' : ' imagem pronta'));
    });
  });
  window.__gerarArquivos = gerarArquivos; // usado nos testes e na publicação
  window.__post = function () { return post; };
  window.__slideAtual = function () { return atual; };

  /* ---------- modo vídeo ---------- */
  function modoVideo(sim) {
    document.body.classList.toggle('modo-v', sim);
    $('#modo-video').hidden = !sim; $('#modo-post').hidden = sim;
    if (sim) window.MesaVideo.quadro();
  }
  window.__modoVideo = modoVideo;

  /* ---------- abrir no foco ---------- */
  // p = post; ctx = { id, base } para posts da semana, null para o rascunho
  window.__abrirPost = function (p, ctx) {
    contexto = ctx || null;
    original = ctx ? clonar(p) : null; // versão que veio do sistema, para "Voltar à imagem original"
    var guardado = contexto ? carregar(chaveAtual()) : null;
    if (guardado && guardado.base === contexto.base && guardado.post) post = guardado.post; // mudanças feitas neste aparelho
    else { post = clonar(p); if (contexto) try { localStorage.removeItem(chaveAtual()); } catch (e) {} }
    post.cfg = Object.assign({}, CFG, post.cfg || {});
    if (!post.destinos && window.__sugestao && window.__sugestao.destinos) post.destinos = window.__sugestao.destinos.slice();
    atual = 0; $('#salvo-em').textContent = '';
    modoVideo(false); montarTira(); montarCampos();
  };
  window.__abrirRascunho = function (novo) {
    contexto = null; window.__sugestao = null;
    if (novo) { // modelo escolhido em Modelos, ou o exemplo; o rascunho anterior fica guardado
      try { var ant = localStorage.getItem(CHAVE); if (ant) localStorage.setItem('mesa-conteudo-rascunho-anterior', ant); } catch (e) {}
      post = window.__modeloNovo ? clonar(window.__modeloNovo) : clonar(EXEMPLO_A); window.__modeloNovo = null;
      post.cfg = Object.assign(clonar(CFG), post.cfg || {}); salvar();
    }
    else post = carregar(CHAVE) || clonar(EXEMPLO_A);
    atual = 0; modoVideo(false); montarTira(); montarCampos();
  };
  window.__rascunhoAnterior = function () {
    var a = carregar('mesa-conteudo-rascunho-anterior'); if (!a || !a.slides) return false;
    try { localStorage.setItem('mesa-conteudo-rascunho-anterior', JSON.stringify(post)); } catch (e) {}
    post = a; salvar(); atual = 0; montarTira(); montarCampos(); return true;
  };
  window.__CFG = CFG;
  window.__temEdicao = function (id) { return !!carregar('mesa-edit-' + id); };
  window.__descartarEdicao = function (id) { try { localStorage.removeItem('mesa-edit-' + id); } catch (e) {} };

  function comecar() {
    window.MesaVideo.iniciar();
    montarTira(); montarCampos(); modoVideo(false);
    document.body.classList.add('pronto');
    if (window.__aoComecar) window.__aoComecar();
  }
  M.carregarFontes().then(comecar,
    function () { aviso('Não carregou as letras. Recarregue a página.', true); comecar(); });
})();
