/* Editor de vídeo pela fala (11/12): cada frase da fala vira uma linha com o motion que entra junto.
   Prévia ao vivo no canvas (motion.js, o mesmo código do vídeo final). O Diego troca o tipo, mexe no texto
   ou pede ao Claude por escrito ou falando. O plano fica em spot-edicao/semana/planos/<id>.json. */
(function () {
  'use strict';
  var E = window.MesaEdicao, MM = window.MesaMotion, esc = E.esc, REPO = 'spot-edicao';
  var $ = function (s) { return document.querySelector(s); };
  var st = { id: null, plano: null, video: null, t: 0, tocando: false, ultimo: 0, sel: 0, mudou: false };

  /* exemplo de fala: o Diego ainda não mandou um vídeo falando; serve para ver a tela funcionando */
  function exemplo() {
    return { versao: 1, exemplo: true, legenda: true, fala: [
      { inicio: 0, fim: 3.4, texto: 'Você tem 50 mil dólares para pagar em janeiro.', motion: { tipo: 'cartoes', itens: [['Pagamento ao fornecedor', 'US$ 50 mil, dia 15/01'], ['Dólar de hoje', 'R$ 5,37'], ['Custo em reais hoje', 'R$ 268.500']] } },
      { inicio: 3.4, fim: 6.4, texto: 'E se o dólar subir 5% até lá?', motion: { tipo: 'digitando', texto: 'E se o dólar', destaque: 'subir 5%?' } },
      { inicio: 6.4, fim: 9.6, texto: 'Nas últimas semanas ele já andou assim.', motion: { tipo: 'grafico', rotulo: 'Dólar, últimas 6 semanas', pontos: '5,21 5,28 5,25 5,33 5,30 5,37', ultimo: 'R$ 5,37', fonte: 'Valores de exemplo' } },
      { inicio: 9.6, fim: 12.8, texto: 'São mais 13 mil reais saindo do seu caixa.', motion: { tipo: 'numero', rotulo: 'A mais, se subir 5%', numero: 'R$ 13.425', fonte: 'Conta: US$ 50 mil × R$ 5,37 × 5%' } },
      { inicio: 12.8, fim: 16, texto: 'Travar uma parte agora tira esse susto.', motion: { tipo: 'comparar', antesRotulo: 'Esperar o dia', antes: 'Risco inteiro', depoisRotulo: 'Travar metade hoje', depois: 'Risco pela metade' } },
      { inicio: 16, fim: 19, texto: 'Me chama no direct que eu te mostro a conta.', motion: { tipo: 'zoom' } }
    ] };
  }
  function pontos(m) { return String(m.pontos || '').split(/[\s;]+/).map(function (x) { return parseFloat(x.replace(',', '.')); }).filter(function (x) { return !isNaN(x); }); }
  function planoDesenho(p) { // o motion.js recebe os pontos já como números
    return { legenda: p.legenda, esconder: p.esconder, letra: p.letra, estilo: p.estilo, apoios: p.apoios, fala: p.fala.map(function (f) { var m = Object.assign({}, f.motion || {}); if (m.tipo === 'grafico') m.pontos = pontos(m); return Object.assign({}, f, { motion: m }); }) };
  }
  function duracao() { var l = st.plano.fala; return l.length ? l[l.length - 1].fim : 10; }
  function mmss(t) { t = Math.max(0, t); return Math.floor(t / 60) + ':' + ('0' + Math.floor(t % 60)).slice(-2); }

  /* ---------- tela ---------- */
  function montar() {
    if ($('#sec-editor')) return;
    var s = document.createElement('section'); s.id = 'sec-editor'; s.className = 'pl-sec'; s.setAttribute('aria-label', 'Editor de vídeo');
    s.innerHTML =
      '<div class="ev-barra"><select id="ev-video" aria-label="Vídeo"></select><span class="chip" id="ev-st"></span><span class="esp"></span>' +
        '<button type="button" class="mini-bt" id="ev-desfazer">Voltar ao plano salvo</button><button type="button" class="bt-az" id="ev-salvar">Salvar e gerar o vídeo</button></div>' +
      '<div class="ev-trilha cartao"><div class="ev-ctrl"><button type="button" class="ev-play" id="ev-play" aria-label="Tocar">' + svgPlay() + '</button><span id="ev-tempo">0:00</span><input type="range" id="ev-scrub" min="0" max="100" step="0.05" value="0" aria-label="Posição"></div>' +
        '<div class="ev-linha" id="ev-linha"></div></div>' +
      '<div class="ev-estilos" id="ev-estilos" role="radiogroup" aria-label="Estilo do vídeo"></div>' +
      '<div class="ev-corpo">' +
        '<div class="ev-palco"><div class="ev-tela"><canvas id="ev-c" width="1080" height="1920"></canvas></div>' +
          '<label class="ev-leg"><input type="checkbox" id="ev-legenda" checked> Legenda com a palavra da vez</label>' +
          '<label class="ev-letra">Letra do vídeo<select id="ev-letra">' + Object.keys(MM.LETRAS || {}).map(function (k) { return '<option value="' + k + '">' + MM.LETRAS[k].nome + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="ev-lado"><div class="ev-pedir cartao"><b>Pedir ao Claude</b><p class="nota">Escreva ou fale o que quer mudar: "no número, use o valor de hoje", "troque o gráfico por cartões", "corte a última frase". Eu refaço o plano e o vídeo.</p>' +
          '<div class="ev-pbts"><button type="button" class="bt-az" id="ev-escrever">Escrever pedido</button><button type="button" class="mini-bt" id="ev-falar">' + svgMic() + 'Falar pedido</button></div><p class="nota" id="ev-ped"></p></div>' +
          '<h3 class="ev-h3">Frases da fala <small>toque numa frase para ir até ela</small></h3><div id="ev-frases"></div></div>' +
      '</div>';
    $('#sec-modelos').parentNode.insertBefore(s, $('#sec-modelos'));
    $('#ev-play').onclick = function () { tocar(!st.tocando); };
    $('#ev-scrub').oninput = function () { ir(Number(this.value)); };
    $('#ev-linha').addEventListener('click', function (e) { if (e.target.closest('.ev-bl')) return; var r = this.querySelector('.ev-faixa').getBoundingClientRect(); ir((e.clientX - r.left) / r.width * duracao()); });
    $('#ev-legenda').onchange = function () { st.plano.legenda = this.checked; mudou(); desenhar(); };
    $('#ev-estilos').innerHTML = '<b class="ev-est-t">Estilo do vídeo</b>' + Object.keys(MM.ESTILOS || {}).map(function (k) { var e = MM.ESTILOS[k]; return '<button type="button" role="radio" class="ev-est e-' + k + '" data-e="' + k + '"><i></i><b>' + e.nome + '</b><small>' + e.desc + '</small></button>'; }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('.ev-est'), function (b) { b.onclick = function () { aplicarEstilo(b.dataset.e); }; });
    $('#ev-letra').onchange = function () { st.plano.letra = this.value; mudou(); carregarLetra().then(desenhar); };
    $('#ev-video').onchange = function () { location.hash = 'editor/' + this.value; };
    $('#ev-salvar').onclick = salvar;
    $('#ev-desfazer').onclick = function () { abrir(st.id, true); };
    $('#ev-escrever').onclick = function () { pedir(false); };
    $('#ev-falar').onclick = function () { pedir(true); };
    document.addEventListener('keydown', function (e) { if (document.body.dataset.r === 'editor' && e.code === 'Space' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); tocar(!st.tocando); } });
  }
  function svgPlay() { return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; }
  function svgPausa() { return '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'; }
  function svgMic() { return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>'; }

  /* ---------- estilos e gravações por cima (apoios) ---------- */
  var PEDE_APOIO = { cortes: 1, boomerang: 1, colagem: 1, stopmotion: 1 };
  function marcarEstilo() { var e = st.plano.estilo || 'comercial'; Array.prototype.forEach.call(document.querySelectorAll('.ev-est'), function (b) { var on = b.dataset.e === e; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }); }
  function buscarApoios() { // os melhores trechos do Acervo: os marcados como Bom primeiro, nunca os descartados
    return E.pedirSenha().then(function () { return E.listar('acervo/videos', REPO); }).then(function (l) {
      var ds = (l || []).filter(function (x) { return x.type === 'dir'; }).sort(function (a, b) { return a.name < b.name ? 1 : -1; }).slice(0, 6);
      return Promise.all(ds.map(function (d) {
        return Promise.all([E.lerJSON('acervo/videos/' + d.name + '/trechos.json', REPO).catch(function () { return null; }), E.lerJSON('acervo/videos/' + d.name + '/escolhas.json', REPO).catch(function () { return null; })]).then(function (r) {
          var es = r[1] || {}, des = es.descartados || [], fav = es.favoritos || [];
          return ((r[0] && r[0].trechos) || []).filter(function (x) { return des.indexOf(x.id) < 0 && x.video; }).map(function (x) { return { arquivo: x.video, foto: x.foto, nota: (x.nota || 0) + (fav.indexOf(x.id) >= 0 ? 10 : 0) }; });
        });
      }));
    }).then(function (ls) { return [].concat.apply([], ls).sort(function (a, b) { return b.nota - a.nota; }).slice(0, 4).map(function (x) { return { arquivo: x.arquivo, foto: x.foto }; }); }).catch(function () { return []; });
  }
  function aplicarEstilo(k) {
    st.plano.estilo = k === 'comercial' ? undefined : k; marcarEstilo(); mudou();
    var precisa = PEDE_APOIO[k] && !(st.plano.apoios || []).length ? buscarApoios().then(function (a) { st.plano.apoios = a; }) : Promise.resolve();
    precisa.then(function () {
      if (PEDE_APOIO[k] && (st.plano.apoios || []).length) { var n = 0; st.plano.fala.forEach(function (f) { if (f.motion && f.motion.tipo === 'zoom') { f.motion = { tipo: 'apoio', n: n++ }; } }); }
      frases(); linha(); return carregarApoios();
    }).then(function () { ir(st.t); });
  }
  var CACHE_AP = {};
  function carregarApoios() {
    var l = (st.plano && st.plano.apoios) || [];
    return Promise.all(l.map(function (a) {
      if (CACHE_AP[a.arquivo]) return CACHE_AP[a.arquivo];
      CACHE_AP[a.arquivo] = E.pedirSenha().then(function () { return E.lerArquivo(a.arquivo, REPO, 'main'); }).then(function (b) {
        var v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' }));
        return new Promise(function (ok) { v.onloadeddata = function () { ok(v); }; v.onerror = function () { ok(null); }; });
      }).catch(function () { return null; });
      return CACHE_AP[a.arquivo];
    })).then(function (vs) { st.apoios = vs; return vs; });
  }
  function carregarLetra() { // a letra escolhida precisa estar carregada antes de desenhar no canvas
    var L = (MM.LETRAS || {})[(st.plano && st.plano.letra) || 'manrope'] || null; if (!L || !document.fonts) return Promise.resolve();
    return Promise.all([document.fonts.load('500 40px ' + L.t), document.fonts.load('700 40px ' + L.t), document.fonts.load(L.pn + ' 40px ' + L.n)]).catch(function () {});
  }
  /* ---------- vídeos que dá para editar ---------- */
  function videos() { return (window.__itens ? window.__itens() : []).filter(function (x) { return x.v && x.v.arquivo; }).map(function (x) { return x.v; }); }
  function opcoes() {
    var l = videos();
    var fl = (st.falas || []).map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.titulo) + '</option>'; }).join('');
    $('#ev-video').innerHTML = (fl ? '<optgroup label="Suas falas gravadas">' + fl + '</optgroup>' : '') +
      '<optgroup label="Vídeos da semana">' + l.map(function (v) { return '<option value="' + esc(v.id) + '">' + esc(v.titulo.replace(/^Vídeo [^:]*: /, '').replace(/\*/g, '')) + '</option>'; }).join('') + '</optgroup>' +
      '<option value="exemplo">Exemplo de fala (demonstração)</option>';
    $('#ev-video').value = st.id;
  }
  /* para o exemplo: um trecho cru do acervo (sem texto na tela); se não houver, o primeiro vídeo da semana */
  function trechoCru() {
    return E.pedirSenha().then(function () { return E.listar('acervo/videos', REPO); }).then(function (l) {
      var ds = (l || []).filter(function (x) { return x.type === 'dir'; }).sort(function (a, b) { return a.name < b.name ? 1 : -1; });
      var tenta = function (k) {
        if (k >= ds.length) return null;
        return E.lerJSON('acervo/videos/' + ds[k].name + '/trechos.json', REPO).catch(function () { return null; }).then(function (t) {
          var x = t && t.trechos && t.trechos[0]; return x ? { arquivo: x.video } : tenta(k + 1);
        });
      };
      return tenta(0);
    }).catch(function () { return null; });
  }
  function carregarVideo(v) {
    var el = document.createElement('video'); el.muted = true; el.playsInline = true; el.loop = true; el.preload = 'auto';
    var url = v ? E.pedirSenha().then(function () { return E.lerArquivo(v.arquivo, REPO, 'main'); }).then(function (b) { return URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); })
      : Promise.resolve(null);
    return url.then(function (u) {
      if (!u) return null; el.src = u;
      return new Promise(function (ok) { el.onloadeddata = function () { ok(el); }; el.onerror = function () { ok(null); }; });
    }).catch(function () { return null; });
  }

  /* falas gravadas (semana/falas/<id>.mp4): o Whisper marca o tempo de cada palavra e o plano fica em semana/planos/<id>.json */
  function falas() {
    if (st.falas) return Promise.resolve(st.falas);
    return E.pedirSenha().then(function () { return E.listar('semana/falas', REPO); }).then(function (l) {
      st.falas = (l || []).filter(function (x) { return /\.mp4$/.test(x.name); }).map(function (x) {
        var id = x.name.replace(/\.mp4$/, ''), d = id.match(/^(\d{4})(\d{2})(\d{2})/);
        return { id: id, arquivo: 'semana/falas/' + x.name, titulo: 'Fala gravada' + (d ? ' em ' + d[3] + '/' + d[2] : ''), fala: true };
      }).sort(function (a, b) { return a.id < b.id ? 1 : -1; });
      return st.falas;
    }).catch(function () { st.falas = []; return st.falas; });
  }
  function abrir(id, recarregar) {
    montar(); tocar(false);
    if (!st.falas) { falas().then(function () { abrir(id, recarregar); }); return; }
    var lista = videos().concat(st.falas); id = id || st.id || (st.falas[0] && st.falas[0].id) || (lista[0] && lista[0].id) || 'exemplo';
    st.id = id; opcoes();
    var v = lista.filter(function (x) { return x.id === id; })[0] || null;
    if (id !== 'exemplo' && !v) { st.id = id = 'exemplo'; $('#ev-video').value = 'exemplo'; }
    var plano = id === 'exemplo' ? Promise.resolve(null) : E.pedirSenha().then(function () { return E.lerJSON('semana/planos/' + id + '.json', REPO).catch(function () { return null; }); });
    $('#ev-frases').innerHTML = '<p class="nota">Abrindo…</p>';
    Promise.all([plano, (!recarregar || !st.video) ? (v ? carregarVideo(v) : trechoCru().then(function (t) { return carregarVideo(t || lista[0] || null); })) : Promise.resolve(st.video)]).then(function (r) {
      st.plano = r[0] || automatico(v); st.video = r[1]; st.t = 0; st.sel = 0; st.mudou = false;
      var ex = st.plano.exemplo || !r[0];
      $('#ev-st').className = 'chip' + (ex ? ' esp' : ''); $('#ev-st').textContent = st.plano.exemplo ? 'Fala de exemplo' : r[0] ? 'Plano salvo' : 'Plano montado do roteiro';
      if (r[0] && r[0].gerar) { $('#ev-st').textContent = 'Gerando o vídeo final…'; }
      else if (r[0] && r[0].erro) { $('#ev-st').className = 'chip alerta'; $('#ev-st').textContent = 'Não gerou: ' + r[0].erro; }
      else if (r[0] && r[0].gerado) { $('#ev-st').className = 'chip ok'; $('#ev-st').textContent = 'Vídeo final pronto'; }
      var bf = $('#ev-final'); if (bf) bf.remove();
      if (r[0] && r[0].gerado && !r[0].gerar) {
        bf = document.createElement('button'); bf.type = 'button'; bf.className = 'mini-bt'; bf.id = 'ev-final'; bf.textContent = 'Baixar o vídeo final';
        bf.onclick = function () { E.lerArquivo(r[0].gerado, REPO, 'main').then(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); a.download = st.id + '-motion.mp4'; document.body.appendChild(a); a.click(); a.remove(); }); };
        $('#ev-desfazer').parentNode.insertBefore(bf, $('#ev-desfazer'));
      }
      $('#ev-legenda').checked = st.plano.legenda !== false;
      $('#ev-letra').value = st.plano.letra || 'manrope'; carregarLetra().then(desenhar);
      marcarEstilo(); carregarApoios().then(desenhar);
      $('#ev-scrub').max = duracao();
      frases(); linha(); desenhar();
      if (MM.pronto) MM.pronto(st.plano).then(desenhar);
    });
  }
  /* sem plano salvo: monta um a partir do texto na tela e do roteiro do vídeo */
  function automatico(v) {
    if (!v) return exemplo();
    var topo = (v.tela && v.tela.topo) || v.titulo.replace(/^Vídeo [^:]*: /, ''), cta = (v.tela && v.tela.cta) || 'Leia a legenda';
    topo = topo.replace(/\*/g, '');
    var p = topo.split(/\s+/), chave = p.slice(-2).join(' '), antes = p.slice(0, -2).join(' ');
    var dur = 7, fala = [
      { inicio: 0, fim: dur * 0.62, texto: topo, motion: { tipo: 'digitando', texto: antes, destaque: chave } },
      { inicio: dur * 0.62, fim: dur, texto: cta, motion: { tipo: 'zoom' } }
    ];
    return { versao: 1, legenda: false, fala: fala };
  }

  /* ---------- frases ---------- */
  var CAMPOS = {
    digitando: [['texto', 'Texto que digita'], ['destaque', 'Palavra em destaque']],
    cartoes: [['itens', 'Cartões, um por linha: rótulo | valor', 'area']],
    numero: [['rotulo', 'Acima do número'], ['numero', 'Número'], ['fonte', 'Fonte ou conta']],
    grafico: [['rotulo', 'Título do gráfico'], ['pontos', 'Valores separados por espaço'], ['ultimo', 'Etiqueta do último ponto'], ['fonte', 'Fonte']],
    comparar: [['antesRotulo', 'Rótulo de antes'], ['antes', 'Antes'], ['depoisRotulo', 'Rótulo de depois'], ['depois', 'Depois']],
    fonte: [['texto', 'Texto do selo']],
    celular: [['tela', 'Tela do app'], ['tela2', 'Depois troca para'], ['itens', 'O que sai do vidro, um por linha: rótulo | valor', 'area']],
    trajeto: [['rotulo', 'Título do gráfico'], ['pontos', 'Valores separados por espaço'], ['prefixo', 'Antes do valor (ex.: R$ )'], ['fonte', 'Fonte']],
    marca: [['texto', 'Marca'], ['apoio', 'Linha de baixo']],
    apoio: [['n', 'Qual gravação'], ['modo', 'Movimento']],
    zoom: [], nada: []
  };
  var NOMES_TELA = { 'agora-dia': 'Agora, gráfico do dia', 'agora-semana': 'Agora, gráfico da semana' };
  var CURTO = { apoio: 'Gravação', nada: 'Vídeo', celular: 'Celular', trajeto: 'Trajeto', numero: 'Número', cartoes: 'Cartões', digitando: 'Texto', comparar: 'Antes e depois', grafico: 'Gráfico', zoom: 'Zoom', fonte: 'Fonte', marca: 'Marca' };
  function frases() {
    var el = $('#ev-frases'); el.innerHTML = '';
    st.plano.fala.forEach(function (f, i) {
      var d = document.createElement('div'); d.className = 'ev-fr' + (i === st.sel ? ' sel' : ''); d.dataset.i = i;
      var m = f.motion || { tipo: 'nada' };
      d.innerHTML = '<div class="ev-fr1"><span class="ev-t">' + mmss(f.inicio) + '</span><textarea rows="2" class="ev-txt" aria-label="Frase">' + esc(f.texto) + '</textarea></div>' +
        '<div class="ev-fr2"><select class="ev-tipo" aria-label="O que entra nesta frase">' + MM.TIPOS.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === m.tipo ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="ev-campos"></div>';
      el.appendChild(d);
      campos(d, f);
      d.addEventListener('focusin', function () { selecionar(i, true); });
      d.addEventListener('click', function (e) { if (e.target === d || e.target.classList.contains('ev-t')) selecionar(i, true); });
      d.querySelector('.ev-txt').oninput = function () { f.texto = this.value; f.palavras = null; mudou(); desenhar(); };
      d.querySelector('.ev-tipo').onchange = function () { f.motion = padrao(this.value, f); campos(d, f); mudou(); linha(); ir(f.inicio + 0.05); if (MM.pronto) MM.pronto(st.plano).then(desenhar); carregarApoios().then(desenhar); };
    });
  }
  function padrao(tipo, f) {
    var m = { tipo: tipo };
    if (tipo === 'digitando') { var p = f.texto.split(/\s+/); m.texto = p.slice(0, -2).join(' '); m.destaque = p.slice(-2).join(' '); }
    if (tipo === 'cartoes') m.itens = [['Rótulo', 'Valor']];
    if (tipo === 'numero') { var n = (f.texto.match(/[\d.,]+%?/) || [''])[0]; m.numero = n; m.rotulo = ''; }
    if (tipo === 'grafico') { m.rotulo = 'Dólar'; m.pontos = ''; }
    if (tipo === 'fonte') m.texto = 'Fonte: ';
    if (tipo === 'celular') { m.tela = 'agora-dia'; m.itens = [['Dólar agora', 'R$ 5,65']]; }
    if (tipo === 'trajeto') { var nn = f.texto.match(/\d+,\d+/g) || []; m.rotulo = 'Dólar'; m.pontos = nn.join(' '); m.prefixo = 'R$ '; m.marca = false; }
    if (tipo === 'apoio') { m.n = 0; if (!(st.plano.apoios || []).length) buscarApoios().then(function (a) { st.plano.apoios = a; frases(); carregarApoios().then(desenhar); }); }
    if (tipo === 'marca') { m.texto = 'Mesa de Câmbio'; m.apoio = 'Diego Cordeiro'; }
    return m;
  }
  function campos(d, f) {
    var box = d.querySelector('.ev-campos'), m = f.motion || { tipo: 'nada' };
    box.innerHTML = (CAMPOS[m.tipo] || []).map(function (c) {
      var v = c[0] === 'itens' ? (m.itens || []).map(function (x) { return x.slice(0, 2).join(' | '); }).join('\n') : (m[c[0]] || '');
      if (m.tipo === 'apoio' && c[0] === 'n') return '<label>' + esc(c[1]) + '<select data-k="n">' + ((st.plano.apoios || []).length ? st.plano.apoios.map(function (a, i) { return '<option value="' + i + '"' + (Number(m.n || 0) === i ? ' selected' : '') + '>Gravação ' + (i + 1) + '</option>'; }).join('') : '<option value="0">Nenhuma ainda: escolha um estilo com gravações</option>') + '</select></label>';
      if (m.tipo === 'apoio' && c[0] === 'modo') return '<label>' + esc(c[1]) + '<select data-k="modo">' + [['', 'O do estilo'], ['normal', 'Normal'], ['boomerang', 'Vai e volta (boomerang)']].map(function (o) { return '<option value="' + o[0] + '"' + ((m.modo || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
      if (c[0] === 'tela' || c[0] === 'tela2') return '<label>' + esc(c[1]) + '<select data-k="' + c[0] + '">' + (c[0] === 'tela2' ? '<option value="">Sem troca</option>' : '') +
        Object.keys(NOMES_TELA).map(function (k) { return '<option value="' + k + '"' + (v === k ? ' selected' : '') + '>' + NOMES_TELA[k] + '</option>'; }).join('') + '</select></label>';
      return '<label>' + esc(c[1]) + (c[2] === 'area' ? '<textarea rows="3" data-k="' + c[0] + '">' + esc(v) + '</textarea>' : '<input type="text" data-k="' + c[0] + '" value="' + esc(v) + '">') + '</label>';
    }).join('') + ((MM.PALCO || []).indexOf(m.tipo) >= 0 ?
      '<label>Tamanho <b class="ev-val">' + (m.escala || 100) + '%</b><input type="range" min="60" max="140" step="5" data-k="escala" value="' + (m.escala || 100) + '"></label>' +
      '<label>Altura <b class="ev-val">' + (Number(m.y) || 0) + '</b><input type="range" min="-300" max="300" step="10" data-k="y" value="' + (Number(m.y) || 0) + '"></label>' : '');
    Array.prototype.forEach.call(box.querySelectorAll('[data-k]'), function (inp) {
      inp.oninput = inp.onchange = function () {
        var k = inp.dataset.k;
        if (k === 'itens') { var ant = m.itens || []; m.itens = inp.value.split('\n').filter(function (l) { return l.trim(); }).map(function (l, i) { var x = l.split('|').map(function (y) { return y.trim(); }).slice(0, 2); if (ant[i] && ant[i][2] != null) x[2] = ant[i][2]; return x; }); }
        else if (k === 'n') m.n = Number(inp.value);
        else if (k === 'escala' || k === 'y') { m[k] = Number(inp.value); var bv = inp.parentNode.querySelector('.ev-val'); if (bv) bv.textContent = inp.value + (k === 'escala' ? '%' : ''); }
        else m[k] = inp.value;
        mudou(); desenhar(); if (MM.pronto) MM.pronto(st.plano).then(desenhar);
      };
    });
  }
  function selecionar(i, levar) {
    st.sel = i;
    Array.prototype.forEach.call(document.querySelectorAll('.ev-fr'), function (d) { d.classList.toggle('sel', Number(d.dataset.i) === i); });
    Array.prototype.forEach.call(document.querySelectorAll('.ev-bl'), function (d) { d.classList.toggle('sel', Number(d.dataset.i) === i); });
    if (levar && !st.tocando) { var f = st.plano.fala[i]; ir(f.inicio + Math.min(1.2, (f.fim - f.inicio) * 0.6)); }
  }
  function linha() {
    var el = $('#ev-linha'), D = duracao();
    el.innerHTML = st.plano.fala.map(function (f, i) {
      var t = (f.motion && f.motion.tipo) || 'nada', nome = CURTO[t] || t;
      return '<button type="button" class="ev-bl t-' + t + (i === st.sel ? ' sel' : '') + '" data-i="' + i + '" style="left:' + (f.inicio / D * 100) + '%;width:' + ((f.fim - f.inicio) / D * 100) + '%"><span>' + esc(nome) + '</span></button>';
    }).join('') + '<i class="ev-cab" id="ev-cab"></i>';
    el.innerHTML = '<div class="ev-faixa" style="--seg:' + D.toFixed(2) + '">' + el.innerHTML + '</div>';
    Array.prototype.forEach.call(el.querySelectorAll('.ev-bl'), function (b) {
      b.onclick = function () { var i = Number(b.dataset.i); selecionar(i, true); var fr = document.querySelector('.ev-fr[data-i="' + i + '"]'); if (fr) fr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    });
  }

  /* ---------- tocar e desenhar ---------- */
  function desenhar() {
    if (!st.plano) return;
    var c = $('#ev-c'), ctx = c.getContext('2d');
    if (st.video && !st.tocando) { var d = st.video.duration || 1, alvo = st.t % d; if (Math.abs(st.video.currentTime - alvo) > 0.08) { st.video.currentTime = alvo; st.video.onseeked = function () { st.video.onseeked = null; MM.quadro(ctx, st.video, planoDesenho(st.plano), st.t, st.apoios); }; } }
    var pd = planoDesenho(st.plano), ap = MM.apoioEm ? MM.apoioEm(pd, st.t) : null, va = ap && st.apoios ? st.apoios[ap.n % Math.max(1, st.apoios.length)] : null;
    if (va && Math.abs(va.currentTime - ap.tl) > 0.05) { va.currentTime = Math.min(ap.tl, (va.duration || ap.tl) - 0.05); va.onseeked = function () { va.onseeked = null; MM.quadro(ctx, st.video, planoDesenho(st.plano), st.t, st.apoios); }; }
    MM.quadro(ctx, st.video, pd, st.t, st.apoios);
    $('#ev-tempo').textContent = mmss(st.t) + ' / ' + mmss(duracao());
    $('#ev-scrub').value = st.t;
    var cab = $('#ev-cab'); if (cab) { cab.style.left = (st.t / duracao() * 100) + '%';
      var ln = $('#ev-linha'); if (ln && ln.scrollWidth > ln.clientWidth + 2) { var x = cab.offsetLeft; if (x < ln.scrollLeft + 30 || x > ln.scrollLeft + ln.clientWidth - 30) ln.scrollLeft = Math.max(0, x - ln.clientWidth * 0.35); } } // no celular a linha do tempo rola junto
    var i = st.plano.fala.indexOf(MM.fraseEm(st.plano, st.t)); if (i >= 0 && i !== st.sel && st.tocando) selecionar(i, false);
  }
  function ir(t) { st.t = Math.max(0, Math.min(duracao() - 0.01, t)); desenhar(); }
  function tocar(sim) {
    st.tocando = !!sim && !!st.plano; var b = $('#ev-play'); if (b) { b.innerHTML = st.tocando ? svgPausa() : svgPlay(); b.setAttribute('aria-label', st.tocando ? 'Pausar' : 'Tocar'); }
    if (!st.tocando) { if (st.video) st.video.pause(); return; }
    if (st.t >= duracao() - 0.05) st.t = 0;
    if (st.video) { st.video.currentTime = st.t % (st.video.duration || 1); st.video.play().catch(function () {}); }
    st.ultimo = performance.now();
    (function passo(agora) {
      if (!st.tocando || document.body.dataset.r !== 'editor') { tocar(false); return; }
      st.t += (agora - st.ultimo) / 1000; st.ultimo = agora;
      if (st.t >= duracao()) { st.t = duracao() - 0.01; desenhar(); tocar(false); return; }
      desenhar(); requestAnimationFrame(passo);
    })(performance.now());
  }

  /* ---------- salvar e pedir ---------- */
  function mudou() { st.mudou = true; $('#ev-st').className = 'chip esp'; $('#ev-st').textContent = 'Mudanças não salvas'; }
  function salvar() {
    if (st.id === 'exemplo') { window.__aviso('Este é o exemplo. Escolha um vídeo seu no topo para salvar e gerar.', true); return; }
    var b = $('#ev-salvar'); b.disabled = true;
    var p = Object.assign({}, st.plano, { exemplo: undefined, video: st.id, atualizadoEm: new Date().toISOString(), gerar: true });
    E.pedirSenha().then(function () {
      return E.gh('/contents/semana/planos/' + st.id + '.json?ref=main&t=' + Date.now(), { repo: REPO, pode404: true });
    }).then(function (r) {
      var body = { message: 'Plano de motion: ' + st.id, content: E.b64DeTexto(JSON.stringify(p, null, 1) + '\n'), branch: 'main' }; if (r && r.sha) body.sha = r.sha;
      return E.gh('/contents/semana/planos/' + st.id + '.json', { method: 'PUT', repo: REPO, body: body });
    }).then(function () {
      b.disabled = false; st.mudou = false; $('#ev-st').className = 'chip'; $('#ev-st').textContent = 'Plano salvo';
      $('#ev-st').className = 'chip esp'; $('#ev-st').textContent = 'Gerando o vídeo final…';
      window.__aviso('Plano salvo. O vídeo final com o motion fica pronto em uns 5 minutos; abra esta tela de novo para baixar.');
    }, function (e) { b.disabled = false; if (e && e.message !== 'cancelado') window.__aviso('Não salvou: ' + e.message, true); });
  }
  function pedir(falando) {
    var v = videos().concat(st.falas || []).filter(function (x) { return x.id === st.id; })[0];
    var it = v || { id: 'exemplo', titulo: 'Exemplo de fala' };
    if (!window.__pedirAjuste) return;
    window.__pedirAjuste(it, { extra: { tipo: 'motion', plano: 'semana/planos/' + it.id + '.json', frase: st.sel }, depois: function (a) { $('#ev-ped').textContent = 'Pedido enviado: "' + a.pedido + '". Eu refaço o plano e aviso aqui.'; } });
    $('#aj-titulo').textContent = 'Motion do vídeo: ' + it.titulo.replace(/^Vídeo [^:]*: /, '').replace(/\*/g, '') + ' (frase ' + (st.sel + 1) + ' selecionada)';
    if (falando && window.MesaFala) window.MesaFala.abrirFalando();
  }

  window.MesaEditorVideo = { abrir: abrir, estado: function () { return st; } };
})();
