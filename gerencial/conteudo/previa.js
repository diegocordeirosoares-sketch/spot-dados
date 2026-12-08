/* Ver como fica no Instagram: Feed (com as setas do carrossel), Perfil (grade 3:4, mostra o corte)
   e Stories (tela cheia, com as faixas que ficam embaixo do nome e da caixa de resposta). */
(function () {
  'use strict';
  var M = window.MesaSlides;
  var $ = function (s) { return document.querySelector(s); };
  var aba = 'feed';
  function esc(t) { return String(t || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tela(post, i, formato) {
    var p = post;
    if (formato && formato !== (post.cfg.formato || '4:5')) { p = JSON.parse(JSON.stringify(post)); p.cfg.formato = formato; }
    var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(p); M.desenhar(c, p, i);
    return c;
  }
  function cabecalho(post) {
    return '<div class="ig-h"><img src="' + esc(post.cfg.foto) + '" alt="">' + esc((post.cfg.arroba || '').replace('@', '')) + '</div>';
  }
  function feed(post, corpo) {
    var formato = post.cfg.formato || '4:5';
    if (formato === '9:16') { corpo.innerHTML = '<p class="nota">Este post está em tela cheia, então sai só no Stories. Para ir ao Feed, escolha Feed em "Onde vai sair".</p>'; return; }
    var f = document.createElement('div'); f.className = 'fone';
    f.innerHTML = cabecalho(post) + '<div class="ig-img"></div>' +
      (post.slides.length > 1 ? '<div class="ig-dots">' + post.slides.map(function () { return '<i></i>'; }).join('') + '</div>' : '') +
      '<div class="ig-leg"><b>' + esc((post.cfg.arroba || '').replace('@', '')) + '</b> ' + esc((post.legenda || '').split('\n')[0].slice(0, 110)) + ' <span>mais</span></div>';
    var im = f.querySelector('.ig-img');
    post.slides.forEach(function (s, i) { im.appendChild(tela(post, i)); });
    im.addEventListener('scroll', function () {
      var k = Math.round(im.scrollLeft / im.clientWidth);
      Array.prototype.forEach.call(f.querySelectorAll('.ig-dots i'), function (d, j) { d.style.background = j === k ? '#3897f0' : '#555'; });
    });
    corpo.appendChild(f);
    $('#pv-nota').textContent = post.slides.length > 1 ? 'Arraste para o lado para passar os slides, como no Instagram.' : '';
  }
  function perfil(post, corpo) {
    var formato = post.cfg.formato || '4:5';
    if (formato === '9:16') { corpo.innerHTML = '<p class="nota">Stories não aparece na grade do perfil.</p>'; return; }
    var g = document.createElement('div'); g.className = 'perfil';
    for (var k = 0; k < 9; k++) {
      var cel = document.createElement('div');
      var outros = (window.__semanaPosts || []).filter(function (x) { return x.cfg.formato !== '9:16' && x.slides[0].titulo !== post.slides[0].titulo; });
      if (k === 0) { cel.className = 'alvo'; cel.appendChild(tela(post, 0)); }
      else if (outros[k - 1]) { var o = JSON.parse(JSON.stringify(outros[k - 1])); o.cfg = Object.assign({}, post.cfg, o.cfg); cel.appendChild(tela(o, 0)); cel.style.opacity = '.55'; }
      g.appendChild(cel);
    }
    corpo.appendChild(g);
    // o corte: a grade do perfil é 3:4, então as laterais da capa somem
    var vis = 0.75 / (M.W / M.altura(post)), lado = ((1 - vis) / 2 * 100).toFixed(2) + '%';
    var co = document.createElement('div'); co.className = 'corte';
    co.appendChild(tela(post, 0));
    co.insertAdjacentHTML('beforeend', '<div class="faixa" style="top:0;bottom:0;left:0;width:' + lado + '"></div><div class="faixa" style="top:0;bottom:0;right:0;width:' + lado + '"></div>');
    corpo.appendChild(co);
    $('#pv-nota').textContent = 'Seu post aparece em destaque, os outros são os da semana. Na grade a capa fica em 3:4: as faixas vermelhas abaixo somem lá.';
  }
  function stories(post, corpo) {
    var vai = (window.__destinos ? window.__destinos() : ['feed']).indexOf('stories') >= 0;
    var st = document.createElement('div'); st.className = 'st';
    st.appendChild(tela(post, 0, '9:16'));
    // faixas de segurança: topo (nome e barras) e base (caixa de resposta)
    st.insertAdjacentHTML('beforeend', '<div class="z" style="top:0;height:' + (250 / 19.2) + '%">Nome e barras do Stories</div>' +
      '<div class="z" style="bottom:0;height:' + (340 / 19.2) + '%">Caixa de resposta</div>');
    corpo.appendChild(st);
    $('#pv-nota').textContent = (vai ? '' : 'Este post não está marcado para o Stories. ') +
      'No Stories sai uma versão em tela cheia' + (post.slides.length > 1 ? ', um slide por vez' : '') + '. Nada importante deve ficar nas faixas azuis.';
  }
  function mostrar() {
    var post = window.__post(), corpo = $('#pv-corpo'); corpo.innerHTML = ''; $('#pv-nota').textContent = '';
    Array.prototype.forEach.call(document.querySelectorAll('#pv-abas button'), function (b) { b.classList.toggle('sel', b.dataset.v === aba); });
    ({ feed: feed, perfil: perfil, stories: stories })[aba](post, corpo);
  }
  function abrir() {
    var d = window.__destinos ? window.__destinos() : ['feed'];
    aba = d.indexOf('feed') >= 0 ? 'feed' : 'stories';
    $('#pv-dlg').hidden = false; mostrar();
  }
  $('#bt-previa').addEventListener('click', abrir);
  $('#pv-fechar').addEventListener('click', function () { $('#pv-dlg').hidden = true; });
  Array.prototype.forEach.call(document.querySelectorAll('#pv-abas button'), function (b) {
    b.addEventListener('click', function () { aba = b.dataset.v; mostrar(); });
  });
  window.MesaPrevia = { abrir: abrir };

  /* prévia ao lado da edição (computador): o slide em foco como aparece no feed */
  var ultimo = null;
  function legendaCurta(t) { t = String(t || '').trim(); var l = t.split('\n')[0]; return l.length > 125 ? l.slice(0, 120).replace(/\s+\S*$/, '') + '...' : l; }
  window.__aoDesenhar = function (post, atual) {
    ultimo = post;
    var g = $('#grande'), c = $('#lv-c'); if (!g || !c || !g.width) return;
    var w = 680; c.width = w; c.height = Math.round(g.height * w / g.width);
    c.getContext('2d').drawImage(g, 0, 0, c.width, c.height);
    var nome = (post.cfg.arroba || '').replace('@', '');
    if ($('#lv-foto').getAttribute('src') !== post.cfg.foto) $('#lv-foto').src = post.cfg.foto || '';
    $('#lv-nome').textContent = nome;
    var n = post.tipo === 'C' ? 1 : post.slides.length;
    $('#lv-dots').innerHTML = n > 1 ? post.slides.map(function (s, i) { return '<i' + (i === atual ? ' class="on"' : '') + '></i>'; }).join('') : '';
    var leg = legendaCurta(post.legenda);
    $('#lv-leg').innerHTML = leg ? '<b>' + esc(nome) + '</b> ' + esc(leg) + ' <span>mais</span>' : '<span>Sem legenda ainda</span>';
    var so9 = (post.cfg.formato || '4:5') === '9:16';
    $('#lv-nota').textContent = so9 ? 'Tela cheia: sai só nos Stories' : 'Como vai aparecer no feed';
  };
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'f-legenda' && ultimo) window.__aoDesenhar(ultimo, Math.max(0, Array.prototype.indexOf.call(document.querySelectorAll('#tira .mini'), document.querySelector('#tira .mini.sel')))); });
})();
