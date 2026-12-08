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

  var post = carregar() || clonar(EXEMPLO_A);
  var atual = 0;
  var $ = function (s) { return document.querySelector(s); };

  function carregar() { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { return null; } }
  function salvar(silencioso) {
    try { localStorage.setItem(CHAVE, JSON.stringify(post)); if (!silencioso) aviso('Rascunho salvo neste aparelho'); }
    catch (e) { aviso('Não coube no aparelho. Use fotos menores.', true); }
  }
  var tAviso;
  function aviso(txt, erro) {
    var el = $('#msg'); el.textContent = txt; el.className = 'msg' + (erro ? ' erro' : ''); el.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(function () { el.hidden = true; }, 2600);
  }

  /* ---------- tira de slides ---------- */
  function montarTira() {
    var tira = $('#tira'); tira.innerHTML = '';
    post.slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.className = 'mini' + (i === atual ? ' sel' : ''); b.type = 'button';
      b.setAttribute('aria-label', 'Slide ' + (i + 1));
      var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(post);
      b.appendChild(c);
      if (post.tipo !== 'C') { var n = document.createElement('i'); n.textContent = i + 1; b.appendChild(n); }
      b.addEventListener('click', function () { atual = i; montarTira(); montarCampos(); });
      tira.appendChild(b);
      M.desenhar(c, post, i);
    });
    if (post.tipo !== 'C' && post.slides.length < M.MAX_SLIDES) {
      var mais = document.createElement('button'); mais.type = 'button'; mais.className = 'mini novo';
      mais.innerHTML = '<span>+</span><small>Slide</small>';
      mais.addEventListener('click', function () {
        post.slides.push({ titulo: 'Novo slide', texto: '' }); atual = post.slides.length - 1; mudou(true);
      });
      tira.appendChild(mais);
    }
    desenharGrande(); montarLayouts();
    $('#contagem').textContent = post.tipo === 'C' ? 'Post único' : post.slides.length + ' slides' + (post.slides.length > 7 ? ' (acima do padrão de 7)' : '');
  }
  function desenharGrande() { var g = $('#grande'); g.width = M.W; g.height = M.altura(post); return M.desenhar(g, post, atual); }
  function redesenharAtual() {
    desenharGrande();
    var c = $('#tira').children[atual]; if (c) M.desenhar(c.querySelector('canvas'), post, atual);
    if (post.tipo !== 'C') { // a régua e a numeração dependem do total
      Array.prototype.forEach.call($('#tira').querySelectorAll('canvas'), function (cv, i) { if (i !== atual) M.desenhar(cv, post, i); });
    }
  }

  /* ---------- campos ---------- */
  function comImagem() { return M.layout(post, atual) !== 'texto' || !!post.slides[atual].imagem; }
  function montarCampos() {
    var s = post.slides[atual];
    $('#n-slide').textContent = post.tipo === 'C' ? 'Post' : 'Slide ' + (atual + 1) + ' de ' + post.slides.length;
    $('#f-titulo').value = s.titulo || '';
    $('#f-texto').value = s.texto || '';
    $('#f-fonte').value = s.fonte || '';
    $('#f-rotulos').value = s.rotulos || '';
    $('#f-credito').value = s.credito || '';
    $('#f-foco').value = Math.round((s.foco == null ? 0.5 : s.foco) * 100);
    $('#f-zoom').value = Math.round((s.zoom || 1) * 100);
    marcarDestino();
    document.body.classList.toggle('com-imagem', comImagem());
    document.body.classList.toggle('tipo-c', post.tipo === 'C');
    $('#bt-esq').disabled = atual === 0; $('#bt-dir').disabled = atual === post.slides.length - 1;
    $('#bt-remover').disabled = post.slides.length < 2;
    $('#f-legenda').value = post.legenda || ''; contarLegenda();
    $('#f-fundo').value = post.cfg.fundo || 'mesa';
    $('#f-formato').value = post.cfg.formato || '4:5';
    Array.prototype.forEach.call(document.querySelectorAll('.tipos button'), function (b) { b.classList.toggle('sel', b.dataset.tipo === post.tipo); });
  }
  function contarLegenda() {
    var n = ($('#f-legenda').value || '').length;
    var el = $('#n-legenda'); el.textContent = n + ' / ' + M.LIMITE_LEGENDA; el.classList.toggle('erro', n > M.LIMITE_LEGENDA);
  }
  var tRedes;
  function mudou(tudo) {
    salvar(true);
    if (tudo) { montarTira(); montarCampos(); return; }
    clearTimeout(tRedes); tRedes = setTimeout(redesenharAtual, 120);
  }
  function ligar(id, campo, conv) {
    $(id).addEventListener('input', function (e) { post.slides[atual][campo] = conv ? conv(e.target.value) : e.target.value; mudou(); });
  }
  ligar('#f-titulo', 'titulo'); ligar('#f-texto', 'texto'); ligar('#f-fonte', 'fonte');
  ligar('#f-rotulos', 'rotulos'); ligar('#f-credito', 'credito');
  ligar('#f-foco', 'foco', function (v) { return Number(v) / 100; });
  ligar('#f-zoom', 'zoom', function (v) { return Number(v) / 100; });

  /* ---------- arrastar a foto no slide grande ---------- */
  (function () {
    var g = $('#grande'), ini = null;
    g.addEventListener('pointerdown', function (e) {
      var s = post.slides[atual]; if (!s.imagem || M.layout(post, atual) === 'texto') return;
      ini = { x: e.clientX, y: e.clientY, fx: s.focoX == null ? 0.5 : s.focoX, fy: s.foco == null ? 0.5 : s.foco };
      g.setPointerCapture(e.pointerId); $('#mao').hidden = true;
    });
    g.addEventListener('pointermove', function (e) {
      if (!ini) return;
      var s = post.slides[atual], r = g.getBoundingClientRect(), k = 1.6 / Math.max(1, s.zoom || 1);
      // arrastar para a direita mostra mais da esquerda da foto
      s.focoX = Math.min(1, Math.max(0, ini.fx - (e.clientX - ini.x) / r.width * k));
      s.foco = Math.min(1, Math.max(0, ini.fy - (e.clientY - ini.y) / r.height * k));
      clearTimeout(tRedes); tRedes = setTimeout(desenharGrande, 16);
    });
    function soltar() { if (!ini) return; ini = null; mudou(); }
    g.addEventListener('pointerup', soltar); g.addEventListener('pointercancel', soltar);
  })();

  /* ---------- desenho de cada slide ---------- */
  var LAYS = [['texto', 'Só texto'], ['foto', 'Foto com título'], ['caixa', 'Frase na caixa sobre a foto']];
  function montarLayouts() {
    var el = $('#lays'); el.innerHTML = '';
    var atualL = M.layout(post, atual);
    LAYS.forEach(function (l) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'lay' + (l[0] === atualL ? ' sel' : '');
      var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(post); b.appendChild(c);
      b.appendChild(document.createTextNode(l[1]));
      var cp = clonar(post); cp.slides[atual].layout = l[0];
      if (l[0] !== 'texto' && !cp.slides[atual].imagem) cp.slides[atual].imagem = EXEMPLO_C.slides[0].imagem;
      M.desenhar(c, cp, atual);
      b.addEventListener('click', function () {
        var s = post.slides[atual]; s.layout = l[0];
        if (l[0] !== 'texto' && !s.imagem) aviso('Escolha uma foto para este slide logo abaixo');
        mudou(true);
      });
      el.appendChild(b);
    });
  }

  /* ---------- onde vai sair ---------- */
  function destinos() { return post.destinos || (post.cfg.formato === '9:16' ? ['stories'] : ['feed']); }
  function marcarDestino() {
    var d = destinos().join(',');
    Array.prototype.forEach.call(document.querySelectorAll('#f-destino button'), function (b) { b.classList.toggle('sel', b.dataset.d === d); });
  }
  Array.prototype.forEach.call(document.querySelectorAll('#f-destino button'), function (b) {
    b.addEventListener('click', function () {
      post.destinos = b.dataset.d.split(',');
      // só Stories: o desenho vira tela cheia; com Feed, volta ao retrato se estava em tela cheia
      if (b.dataset.d === 'stories') post.cfg.formato = '9:16';
      else if (post.cfg.formato === '9:16') post.cfg.formato = '4:5';
      mudou(true);
    });
  });
  window.__destinos = destinos;

  $('#f-legenda').addEventListener('input', function (e) { post.legenda = e.target.value; contarLegenda(); salvar(true); });
  $('#f-fundo').addEventListener('change', function (e) { post.cfg.fundo = e.target.value; mudou(true); });
  $('#f-formato').addEventListener('change', function (e) {
    post.cfg.formato = e.target.value;
    if (e.target.value === '9:16') post.destinos = ['stories'];
    else if (destinos().join() === 'stories') post.destinos = ['feed'];
    mudou(true);
  });

  $('#f-foto').addEventListener('change', function (e) {
    var arq = e.target.files && e.target.files[0]; if (!arq) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      var im = new Image();
      im.onload = function () { // reduz para caber no aparelho
        var max = 1800, s = Math.min(1, max / Math.max(im.width, im.height));
        var c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        post.slides[atual].imagem = c.toDataURL('image/jpeg', 0.86); post.slides[atual].credito = '';
        mudou(true);
      };
      im.src = leitor.result;
    };
    leitor.readAsDataURL(arq); e.target.value = '';
  });

  $('#bt-esq').addEventListener('click', function () { mover(-1); });
  $('#bt-dir').addEventListener('click', function () { mover(1); });
  function mover(d) {
    var j = atual + d; if (j < 0 || j >= post.slides.length) return;
    var t = post.slides[atual]; post.slides[atual] = post.slides[j]; post.slides[j] = t; atual = j; mudou(true);
  }
  $('#bt-remover').addEventListener('click', function () {
    if (post.slides.length < 2 || !confirm('Remover o slide ' + (atual + 1) + '?')) return;
    post.slides.splice(atual, 1); atual = Math.max(0, atual - 1); mudou(true);
  });

  var MODO = 'mesa-conteudo-modo';
  function modoVideo(sim) {
    document.body.classList.toggle('modo-v', sim);
    $('#modo-video').hidden = !sim; $('#modo-post').hidden = sim;
    try { localStorage.setItem(MODO, sim ? 'V' : 'P'); } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll('.tipos button'), function (b) {
      b.classList.toggle('sel', sim ? b.dataset.tipo === 'V' : b.dataset.tipo === post.tipo);
    });
    if (sim) window.MesaVideo.quadro();
    var sel = document.querySelector('.tipos .sel'); if (sel && sel.scrollIntoView) sel.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  window.__aviso = aviso;
  Array.prototype.forEach.call(document.querySelectorAll('.tipos button'), function (b) {
    b.addEventListener('click', function () {
      var tipo = b.dataset.tipo; if (b.disabled) return;
      if (tipo === 'V') { modoVideo(true); return; }
      if (document.body.classList.contains('modo-v')) { modoVideo(false); if (tipo === post.tipo) return; }
      if (tipo === post.tipo) return;
      if (tipo === 'C') { var c = clonar(EXEMPLO_C); c.cfg = post.cfg; post = c; }
      else if (post.tipo === 'C') { var a = clonar(EXEMPLO_A); a.tipo = tipo; a.cfg = post.cfg; post = a; }
      else post.tipo = tipo;
      if (tipo === 'B' && !post.slides[0].imagem) { post.slides[0].imagem = EXEMPLO_C.slides[0].imagem; post.slides[0].credito = EXEMPLO_C.slides[0].credito; }
      atual = 0; mudou(true);
    });
  });
  $('#bt-exemplo').addEventListener('click', function () {
    if (!confirm('Trocar o rascunho atual pelo exemplo?')) return;
    var ex = clonar(post.tipo === 'C' ? EXEMPLO_C : EXEMPLO_A); ex.tipo = post.tipo;
    if (post.tipo === 'B') { ex.slides[0].imagem = EXEMPLO_C.slides[0].imagem; ex.slides[0].credito = EXEMPLO_C.slides[0].credito; }
    post = ex; atual = 0; mudou(true);
  });

  $('#bt-copiar').addEventListener('click', function () {
    var t = post.legenda || '';
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso('Legenda copiada'); }, function () {
      $('#f-legenda').select(); document.execCommand('copy'); aviso('Legenda copiada');
    });
  });
  $('#bt-salvar').addEventListener('click', function () { salvar(false); });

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
  // abre um post pronto (da semana) no editor
  window.__abrirPost = function (p) {
    post = clonar(p); post.cfg = Object.assign({}, CFG, p.cfg || {}); atual = 0;
    if (window.__sugestao && window.__sugestao.destinos) post.destinos = window.__sugestao.destinos.slice();
    if (window.__abas) window.__abas('criar');
    if (document.body.classList.contains('modo-v')) modoVideo(false);
    mudou(true); window.scrollTo({ top: 0 });
  };

  function comecar() {
    var q = (location.search.match(/tipo=([ABCV])/) || [])[1];
    var m; try { m = localStorage.getItem(MODO); } catch (e) {}
    window.MesaVideo.iniciar();
    if (q && q !== 'V' && q !== post.tipo) {
      var btn = document.querySelector('.tipos [data-tipo="' + q + '"]'); montarTira(); montarCampos(); btn.click();
    } else { montarTira(); montarCampos(); }
    modoVideo(q ? q === 'V' : m === 'V');
    document.body.classList.add('pronto');
  }
  M.carregarFontes().then(comecar,
    function () { aviso('Não carregou as letras. Recarregue a página.', true); montarTira(); montarCampos(); });
})();
