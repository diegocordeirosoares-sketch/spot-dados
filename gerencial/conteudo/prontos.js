/* Prontos para você: posts que o Claude monta na semana (spot-edicao/semana/prontos.json, privado).
   Cada um vem com horário e destino sugeridos; o Diego abre, confere, publica ou agenda. */
(function () {
  'use strict';
  var E = window.MesaEdicao, M = window.MesaSlides;
  var $ = function (s) { return document.querySelector(s); };
  var DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var NOMES = { feed: 'Feed', stories: 'Stories', reels: 'Reels' };
  window.__sugestao = null;
  function quando(iso) {
    var d = new Date(iso), p = {};
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return p.weekday.replace('.', '') + ' ' + p.day + '/' + p.month + ', ' + p.hour + 'h' + (p.minute !== '00' ? p.minute : '');
  }
  function videos(lista) {
    var el = $('#pr-videos'); el.innerHTML = '';
    if (!lista.length) return;
    el.insertAdjacentHTML('beforeend', '<div class="lab" style="margin:14px 0 6px">Vídeos para você gravar</div>');
    lista.forEach(function (v) {
      var d = document.createElement('details'); d.className = 'pr-item pr-video';
      d.innerHTML = '<summary><div class="pr-info"><b>' + E.esc(v.titulo) + '</b><span class="pr-hora">Gravar até ' + quando(v.gravarAte) + '</span>' +
        '<span class="nota">Sai ' + quando(v.sugestao.quando) + ' no ' + v.sugestao.destinos.map(function (x) { return NOMES[x]; }).join(' e ') + '. Toque para ver o roteiro.</span></div></summary>' +
        '<p class="pr-roteiro">' + E.esc(v.roteiro).replace(/\*/g, '').replace(/\n/g, '<br>') + '</p><button type="button" class="mini-bt">Copiar roteiro</button>';
      d.querySelector('button').onclick = function () { navigator.clipboard.writeText(v.roteiro.replace(/\*/g, '')); window.__aviso && window.__aviso('Roteiro copiado'); };
      el.appendChild(d);
    });
  }
  function desenhar(lista) {
    var el = $('#pr-lista'); el.innerHTML = '';
    if (!lista.length) { el.innerHTML = '<p class="nota">Nada pronto agora.</p>'; return; }
    lista.forEach(function (it) {
      var d = document.createElement('div'); d.className = 'pr-item';
      var c = document.createElement('canvas'); c.width = M.W; c.height = M.altura(it.post); M.desenhar(c, it.post, 0);
      d.appendChild(c);
      d.insertAdjacentHTML('beforeend', '<div class="pr-info"><b>' + E.esc(it.titulo) + '</b><span class="nota">' + E.esc(it.tipo) + ' · ' +
        it.sugestao.destinos.map(function (x) { return NOMES[x]; }).join(' e ') + '</span><span class="pr-hora">Sugestão: ' + quando(it.sugestao.quando) + '</span>' +
        (it.porque ? '<span class="nota">' + E.esc(it.porque) + '</span>' : '') + '</div>');
      d.addEventListener('click', function () {
        window.__sugestao = it.sugestao; window.__abrirPost(it.post);
        window.__aviso && window.__aviso('Aberto no editor. Confira e toque em Publicar no Instagram.');
      });
      el.appendChild(d);
    });
  }
  function carregar() {
    return E.pedirSenha().then(function () { return E.lerJSON('semana/prontos.json', 'spot-edicao', 'main'); })
      .then(function (j) { $('#pr-abrir').hidden = true; desenhar((j && j.posts) || []); videos((j && j.videos) || []); return M.carregarFontes(); })
      .catch(function (e) { if (e && e.message !== 'cancelado') window.__aviso('Não abriu os prontos: ' + e.message, true); });
  }
  $('#pr-abrir').addEventListener('click', carregar);
})();
