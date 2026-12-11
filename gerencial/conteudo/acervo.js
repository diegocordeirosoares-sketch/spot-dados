/* Seus vídeos e Suas fotos: o acervo do Diego no GitHub privado (spot-edicao/acervo/).
   Vídeos: a gravação sobe em partes; o GitHub corta em trechos de 7 s e monta sozinho os vídeos curtos
   da semana (ferramentas/acervo.py). Fotos: sobem reduzidas e ficam à mão para os posts. */
(function () {
  'use strict';
  var E = window.MesaEdicao, REPO = 'spot-edicao';
  var $ = function (s) { return document.querySelector(s); };
  var PARTE = 7 * 1048576, MAX_MB = 300;
  var cacheUrl = {};

  function api(caminho) { // lista de pasta (JSON)
    return E.pedirSenha().then(function () { return E.lerJSON(caminho, REPO); }).catch(function () { return null; });
  }
  function pasta(caminho) {
    return E.pedirSenha().then(function () { return E.listar(caminho, REPO); });
  }
  function blobUrl(caminho, tipo) {
    if (cacheUrl[caminho]) return Promise.resolve(cacheUrl[caminho]);
    return E.lerArquivo(caminho, REPO, 'main').then(function (b) { var u = URL.createObjectURL(new Blob([b], { type: tipo })); cacheUrl[caminho] = u; return u; });
  }
  function dataQuando(id) { var m = String(id).match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/); return m ? m[3] + '/' + m[2] + ' às ' + m[4] + 'h' + m[5] : id; }

  /* ---------- abas: Semana, Seus vídeos, Suas fotos ---------- */
  function aba(qual) {
    if (document.body.classList.contains('v-aberto') && window.__mostrarSemana) window.__mostrarSemana();
    document.body.classList.toggle('v-videos', qual === 'videos');
    document.body.classList.toggle('v-fotos', qual === 'fotos');
    document.querySelectorAll('#c-abas button').forEach(function (b) { b.classList.toggle('sel', b.dataset.aba === qual); });
    if (qual === 'videos') listarVideos();
    if (qual === 'fotos') listarFotos();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('#c-abas button').forEach(function (b) { b.addEventListener('click', function () { aba(b.dataset.aba); }); });
  window.__aba = aba; window.__listarVideos = listarVideos; window.__listarFotos = listarFotos;

  /* ---------- Seus vídeos ---------- */
  function subirVideos(arqs) {
    arqs = Array.from(arqs || []);
    if (!arqs.length) return;
    var grande = arqs.filter(function (a) { return a.size > MAX_MB * 1048576; });
    if (grande.length) { window.__aviso('Vídeo grande demais (até ' + MAX_MB + ' MB). Grave mais curto ou mande em partes.', true); return; }
    var st = $('#av-status'), parar = $('#av-parar'), parado = false, atual = null;
    var cadeia = E.pedirSenha().then(jaEnviados).then(function (ja) {
      // o mesmo arquivo (nome e tamanho) duas vezes na escolha ou já enviado antes
      var vistos = {};
      arqs = arqs.filter(function (a) {
        var k = a.name + '|' + a.size, antes = ja[k];
        if (vistos[k]) return false; vistos[k] = 1;
        if (antes && !confirm('Você já enviou "' + a.name + '" em ' + dataQuando(antes) + '. Enviar de novo?')) return false;
        return true;
      });
      if (!arqs.length) throw new Error('cancelado');
      parar.hidden = false;
      parar.onclick = function () { parado = true; parar.disabled = true; parar.textContent = 'Parando…'; };
    });
    arqs.forEach(function (arq0, k) {
      cadeia = cadeia.then(function () {
        var arq = arqs[k]; if (!arq) return;
        var id = E.carimbo() + (arqs.length > 1 ? '-' + (k + 1) : ''), base = 'acervo/videos/' + id + '/'; atual = base;
        var ext = (arq.name.match(/\.(\w+)$/) || [, 'mp4'])[1].toLowerCase(), n = Math.max(1, Math.ceil(arq.size / PARTE));
        var c2 = Promise.resolve();
        for (var i = 0; i < n; i++) (function (i) {
          c2 = c2.then(function () {
            if (parado) throw new Error('parado');
            st.textContent = 'Enviando ' + (arqs.length > 1 ? 'o vídeo ' + (k + 1) + ' de ' + arqs.length + ', ' : '') + Math.round(i / n * 100) + '%';
            return E.b64DeBlob(arq.slice(i * PARTE, (i + 1) * PARTE)).then(function (b) {
              return E.tentar(function () { return E.gravar(base + (n === 1 ? 'entrada.' + ext : 'entrada.p' + (i + 1) + '.' + ext), b, 'Acervo: vídeo ' + id, REPO, 'main'); });
            });
          });
        })(i);
        return c2.then(function () {
          var info = { versao: 1, id: id, nome: arq.name, tamanho: arq.size, criadoEm: new Date().toISOString() };
          return E.gravar(base + 'info.json', E.b64DeTexto(JSON.stringify(info, null, 1)), 'Acervo: vídeo ' + id + ' (info)', REPO, 'main');
        });
      });
    });
    function fim() { parar.hidden = true; parar.disabled = false; parar.textContent = 'Cancelar envio'; }
    cadeia.then(function () {
      fim();
      st.textContent = 'Enviado. Em uns 3 minutos os trechos aparecem aqui e os vídeos da semana que estão esperando gravação saem montados.';
      listarVideos();
    }, function (e) {
      fim();
      if (e && e.message === 'parado') {
        st.textContent = 'Envio cancelado. Limpando o que já tinha subido…';
        return apagarPasta(atual, 'Acervo: envio cancelado').then(function () { st.textContent = 'Envio cancelado. Nada ficou guardado.'; listarVideos(); }, function () { st.textContent = 'Envio cancelado. Uma parte ficou guardada; apague a gravação na lista.'; listarVideos(); });
      }
      if (e && e.message !== 'cancelado') { st.textContent = ''; window.__aviso('Não enviou: ' + e.message, true); }
    });
  }
  function jaEnviados() { // nome|tamanho -> id da gravação
    return pasta('acervo/videos').then(function (itens) {
      itens = (itens || []).filter(function (x) { return x.type === 'dir'; });
      return Promise.all(itens.map(function (it) { return api('acervo/videos/' + it.name + '/info.json').then(function (i) { return i ? [i.nome + '|' + i.tamanho, it.name] : null; }); }));
    }).then(function (l) { var m = {}; l.forEach(function (x) { if (x) m[x[0]] = x[1]; }); return m; }, function () { return {}; });
  }
  /* apaga uma pasta inteira num commit só (árvore do git), com nova tentativa se alguém gravou no meio */
  function arquivosDe(caminho) {
    return E.listar(caminho, REPO).then(function (l) {
      return Promise.all((l || []).map(function (x) { return x.type === 'dir' ? arquivosDe(x.path) : [x.path]; }));
    }).then(function (ls) { return [].concat.apply([], ls); });
  }
  function apagarPasta(caminho, msg) {
    caminho = caminho.replace(/\/$/, '');
    return apagarLista(function () { return arquivosDe(caminho); }, msg);
  }
  function apagarLista(quais, msg, t) {
    t = t || 1;
    return E.pedirSenha().then(quais).then(function (arqs) {
      if (!arqs.length) return;
      return E.gh('/git/ref/heads/main', { repo: REPO }).then(function (ref) {
        var pai = ref.object.sha;
        return E.gh('/git/commits/' + pai, { repo: REPO }).then(function (c) {
          return E.gh('/git/trees', { method: 'POST', repo: REPO, body: { base_tree: c.tree.sha, tree: arqs.map(function (p) { return { path: p, mode: '100644', type: 'blob', sha: null }; }) } });
        }).then(function (tr) {
          return E.gh('/git/commits', { method: 'POST', repo: REPO, body: { message: msg, tree: tr.sha, parents: [pai] } });
        }).then(function (nc) {
          return E.gh('/git/refs/heads/main', { method: 'PATCH', repo: REPO, body: { sha: nc.sha } });
        });
      });
    }).catch(function (e) { if (t < 4 && (e.status === 422 || e.status === 409)) return new Promise(function (r) { setTimeout(r, 1500 * t); }).then(function () { return apagarLista(quais, msg, t + 1); }); throw e; });
  }
  function escreverJSON(caminho, obj, msg) {
    return E.gh('/contents/' + caminho + '?ref=main&t=' + Date.now(), { repo: REPO, pode404: true }).then(function (r) {
      var body = { message: msg, content: E.b64DeTexto(JSON.stringify(obj, null, 1) + '\n'), branch: 'main' }; if (r && r.sha) body.sha = r.sha;
      return E.gh('/contents/' + caminho, { method: 'PUT', repo: REPO, body: body });
    });
  }
  window.__apagarPasta = apagarPasta;
  $('#av-arquivo').addEventListener('change', function (e) { subirVideos(e.target.files); e.target.value = ''; });
  soltar($('#av-soltar'), subirVideos);

  function titulosVideos() {
    var d = window.__dadosSemana ? window.__dadosSemana() : null, m = {};
    (d && d.videos || []).forEach(function (v) { m[v.id] = v; });
    return m;
  }
  function listarVideos() {
    var el = $('#av-lista'); el.innerHTML = '<p class="nota">Carregando…</p>';
    pasta('acervo/videos').then(function (itens) {
      itens = (itens || []).filter(function (x) { return x.type === 'dir'; }).sort(function (a, b) { return a.name < b.name ? 1 : -1; });
      if (!itens.length) { el.innerHTML = '<p class="nota">Nenhuma gravação ainda. Suba a primeira acima.</p>'; return; }
      el.innerHTML = '';
      var vids = titulosVideos();
      itens.forEach(function (it) {
        var card = document.createElement('div'); card.className = 'av-grav';
        card.innerHTML = '<div class="av-cab"><b>Gravação de ' + dataQuando(it.name) + '</b><span class="nota" data-st>Preparando os trechos…</span><button type="button" class="mini-bt av-apagar">Apagar gravação</button></div><div class="av-trechos"></div>';
        el.appendChild(card);
        var info = null; api('acervo/videos/' + it.name + '/info.json').then(function (i) { info = i; if (i && i.nome) card.querySelector('b').insertAdjacentHTML('afterend', '<small class="nota av-nome">' + E.esc(i.nome) + (i.tamanho ? ', ' + (i.tamanho / 1048576).toFixed(1).replace('.', ',') + ' MB' : '') + '</small>'); marcarRepetida(); });
        var bt = card.querySelector('.av-apagar');
        bt.onclick = function () {
          var emUso = card.querySelectorAll('.av-t.usado').length;
          if (!confirm('Apagar a gravação de ' + dataQuando(it.name) + '?' + (emUso ? ' ' + emUso + (emUso > 1 ? ' trechos dela estão' : ' trecho dela está') + ' em vídeos prontos: esses vídeos continuam como estão.' : '') + ' Não dá para desfazer.')) return;
          bt.disabled = true; bt.textContent = 'Apagando…';
          apagarPasta('acervo/videos/' + it.name, 'Acervo: apaga a gravação ' + it.name).then(function () {
            card.remove(); window.__aviso('Gravação apagada.');
          }, function (e) { bt.disabled = false; bt.textContent = 'Apagar gravação'; window.__aviso('Não apagou: ' + e.message, true); });
        };
        card.dataset.id = it.name;
        api('acervo/videos/' + it.name + '/trechos.json').then(function (t) {
          var st = card.querySelector('[data-st]'), box = card.querySelector('.av-trechos');
          if (!t) { st.textContent = 'Preparando os trechos. Toque em Atualizar em alguns minutos.'; return; }
          if (t.erro) { st.textContent = 'Não consegui cortar este vídeo: ' + t.erro; return; }
          api('acervo/videos/' + it.name + '/escolhas.json').then(function (esc0) {
            var esc = { descartados: (esc0 && esc0.descartados) || [], favoritos: (esc0 && esc0.favoritos) || [] };
            function resumo() {
              var usados = t.trechos.filter(function (x) { return x.usadoEm; }).length, d = esc.descartados.length;
              st.textContent = t.trechos.length + ' trechos de 7 s, ' + usados + ' em uso' + (d ? ', ' + d + (d > 1 ? ' descartados' : ' descartado') : '');
              var rep = card.querySelector('.av-mesma');
              if (usados >= 3 && !rep) card.querySelector('.av-cab').insertAdjacentHTML('afterend', '<p class="av-mesma">' + usados + ' vídeos usam cenas desta mesma gravação. Para não repetir a imagem, suba gravações de lugares diferentes: eu alterno as cenas entre os vídeos.</p>');
              else if (rep && usados < 3) rep.remove();
            }
            resumo();
            box.insertAdjacentHTML('beforebegin', '<p class="av-dica">Toque em Bom nos trechos que você gostou: eu uso esses primeiro. Descarte os que não quer ver nos vídeos.</p>');
            t.trechos.forEach(function (x) {
              var f = document.createElement('figure');
              var pintar = function () {
                var des = esc.descartados.indexOf(x.id) >= 0, fav = esc.favoritos.indexOf(x.id) >= 0, v = vids[x.usadoEm];
                f.className = 'av-t' + (x.usadoEm ? ' usado' : '') + (des ? ' descartado' : '') + (fav ? ' favorito' : '');
                f.querySelector('figcaption').textContent = des ? 'Descartado: não entra nos vídeos' : x.usadoEm ? 'Em uso: ' + (v ? v.titulo.replace(/^Vídeo [^:]+: /, '').replace(/\*/g, '') : x.usadoEm) : fav ? 'Bom: entra primeiro' : 'Livre';
                f.querySelector('.av-bom').textContent = 'Bom'; f.querySelector('.av-bom').setAttribute('aria-pressed', fav ? 'true' : 'false');
                f.querySelector('.av-bom').hidden = des;
                f.querySelector('.av-desc').textContent = des ? 'Voltar a usar' : 'Descartar';
              };
              f.innerHTML = '<div class="av-midia"><img alt=""><button type="button" class="av-play" aria-label="Ver o trecho"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button><span class="av-dur">7 s</span></div><figcaption></figcaption><div class="av-esc"><button type="button" class="av-bom"></button><button type="button" class="av-desc"></button></div>';
              box.appendChild(f); pintar();
              blobUrl(x.foto, 'image/jpeg').then(function (u) { f.querySelector('img').src = u; });
              tocavel(f, x);
              var salvar = function (msg) {
                f.classList.add('salvando');
                return E.pedirSenha().then(function () { return escreverJSON('acervo/videos/' + it.name + '/escolhas.json', { versao: 1, descartados: esc.descartados, favoritos: esc.favoritos, atualizadoEm: new Date().toISOString() }, msg); })
                  .then(function () { f.classList.remove('salvando'); pintar(); resumo(); }, function (e) { f.classList.remove('salvando'); window.__aviso('Não guardou: ' + e.message, true); });
              };
              var tirar = function (l, id) { var i = l.indexOf(id); if (i >= 0) l.splice(i, 1); };
              f.querySelector('.av-bom').onclick = function () {
                if (esc.favoritos.indexOf(x.id) >= 0) tirar(esc.favoritos, x.id); else esc.favoritos.push(x.id);
                salvar('Acervo: trecho bom ' + it.name + '/' + x.id);
              };
              f.querySelector('.av-desc').onclick = function () {
                var des = esc.descartados.indexOf(x.id) >= 0;
                if (des) { tirar(esc.descartados, x.id); return salvar('Acervo: trecho volta ' + it.name + '/' + x.id); }
                var v = vids[x.usadoEm], noAr = v && window.__estadoDe && (window.__estadoDe(v) || [])[0] === 'ok';
                if (v && !noAr && !confirm('Este trecho está no vídeo "' + v.titulo.replace(/^Vídeo [^:]+: /, '').replace(/\*/g, '') + '". Descartar e montar esse vídeo de novo com outra cena?')) return;
                esc.descartados.push(x.id); tirar(esc.favoritos, x.id);
                salvar('Acervo: descarta trecho ' + it.name + '/' + x.id).then(function () {
                  if (v && !noAr) pedidoVideo(v, { trecho: 'auto', trocar: true, motivo: 'trecho descartado no Acervo' });
                });
              };
            });
          });
        });
      });
    }, function (e) { el.innerHTML = '<p class="nota">Não abriu: ' + E.esc(e.message || '') + '</p>'; });
  }
  function marcarRepetida() {
    var vistos = {};
    Array.prototype.slice.call(document.querySelectorAll('#av-lista .av-grav')).reverse().forEach(function (c) {
      var n = c.querySelector('.av-nome'); if (!n) return;
      var k = n.textContent, velho = vistos[k];
      var aviso = c.querySelector('.av-rep');
      if (velho && !aviso) c.querySelector('.av-cab').insertAdjacentHTML('afterend', '<p class="av-rep">Enviado duas vezes: é o mesmo arquivo da gravação de ' + dataQuando(velho) + ' logo abaixo. Pode apagar este.</p>');
      if (!velho) vistos[k] = c.dataset.id;
    });
  }
  $('#av-atualizar').addEventListener('click', listarVideos);

  /* prévia do trecho: toca ali mesmo, com som, antes de marcar Bom ou Descartar; só um toca por vez */
  function tocavel(f, x) {
    var m = f.querySelector('.av-midia'), bt = m.querySelector('.av-play');
    if (!x.video) { bt.hidden = true; return; }
    var abrir = function () {
      var v = m.querySelector('video');
      if (v) { if (v.paused) { pararOutros(v); v.play(); } else v.pause(); return; }
      m.classList.add('carregando');
      blobUrl(x.video, 'video/mp4').then(function (u) {
        m.classList.remove('carregando');
        v = document.createElement('video'); v.src = u; v.playsInline = true; v.loop = true; v.controls = true; v.preload = 'auto';
        v.setAttribute('playsinline', ''); m.insertBefore(v, m.firstChild); m.classList.add('tocando');
        v.onplay = function () { m.classList.add('tocando'); }; v.onpause = function () { m.classList.remove('tocando'); };
        pararOutros(v); v.play().catch(function () { v.muted = true; v.play(); });
      }, function () { m.classList.remove('carregando'); window.__aviso('Não abriu o trecho.', true); });
    };
    bt.onclick = abrir; m.querySelector('img').onclick = abrir;
  }
  function pararOutros(atual) { Array.prototype.forEach.call(document.querySelectorAll('.av-midia video'), function (v) { if (v !== atual) v.pause(); }); }

  /* ---------- trocar trecho e texto da tela de um vídeo pronto ---------- */
  function livres() {
    return pasta('acervo/videos').then(function (itens) {
      itens = (itens || []).filter(function (x) { return x.type === 'dir'; });
      return Promise.all(itens.map(function (it) { return api('acervo/videos/' + it.name + '/trechos.json').then(function (t) { return t && t.trechos ? t.trechos.map(function (x) { x.ref = it.name + '/' + x.id; return x; }) : []; }); }));
    }).then(function (ls) { return [].concat.apply([], ls); });
  }
  function pedidoVideo(v, extra) {
    var id = E.carimbo(), ped = Object.assign({ versao: 1, video: v.id, criadoEm: new Date().toISOString() }, extra);
    return E.pedirSenha().then(function () {
      return E.gravar('semana/pedidos-video/' + id + '-' + v.id + '.json', E.b64DeTexto(JSON.stringify(ped, null, 1)), 'Vídeo: ' + v.titulo, REPO, 'main');
    }).then(function () {
      v.montando = true;
      window.__aviso('Pedido enviado. O vídeo novo fica pronto em uns 3 minutos; toque em Atualizar.');
      if (window.__mostrarMontando) window.__mostrarMontando(v);
    }, function (e) { if (e && e.message !== 'cancelado') window.__aviso('Não enviou: ' + e.message, true); });
  }
  window.__trocarTrecho = function (v) {
    var d = $('#tr-dlg'), g = $('#tr-grade'); g.innerHTML = '<p class="nota">Carregando os trechos…</p>'; d.hidden = false;
    $('#tr-fechar').onclick = function () { d.hidden = true; };
    livres().then(function (ts) {
      if (!ts.length) { g.innerHTML = '<p class="nota">Ainda não há trechos. Suba uma gravação em Seus vídeos.</p>'; return; }
      g.innerHTML = '';
      ts.forEach(function (x) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'av-t' + (x.usadoEm ? ' usado' : '') + (x.ref === v.trecho ? ' atual' : '');
        b.innerHTML = '<img alt=""><span>' + (x.ref === v.trecho ? 'Este vídeo' : x.usadoEm ? 'Em outro vídeo' : 'Livre') + '</span>';
        blobUrl(x.foto, 'image/jpeg').then(function (u) { b.querySelector('img').src = u; });
        b.onclick = function () { d.hidden = true; if (x.ref !== v.trecho) pedidoVideo(v, { trecho: x.ref }); };
        g.appendChild(b);
      });
    });
  };
  window.__mudarTela = function (v, topo, cta) { return pedidoVideo(v, { tela: { topo: topo, cta: cta } }); };

  /* ---------- Suas fotos ---------- */
  function reduzir(arq) {
    return new Promise(function (ok, falha) {
      var im = new Image(), u = URL.createObjectURL(arq);
      im.onload = function () {
        var k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(ok, 'image/jpeg', 0.88);
      };
      im.onerror = function () { falha(new Error('Não abriu a foto ' + arq.name + '. No iPhone, prefira "Mais compatível" nas configurações da câmera.')); };
      im.src = u;
    });
  }
  function subirFotos(arqs) {
    arqs = Array.from(arqs || []).filter(function (a) { return /^image\//.test(a.type) || /\.(jpe?g|png|heic|webp)$/i.test(a.name); });
    if (!arqs.length) return;
    var st = $('#af-status'), nota = $('#af-nota-nova').value.trim(), cadeia = E.pedirSenha();
    arqs.forEach(function (arq, k) {
      cadeia = cadeia.then(function () {
        st.textContent = 'Enviando ' + (k + 1) + ' de ' + arqs.length + '…';
        var id = E.carimbo() + '-' + (k + 1);
        return reduzir(arq).then(E.b64DeBlob).then(function (b) {
          return E.tentar(function () { return E.gravar('acervo/fotos/' + id + '.jpg', b, 'Acervo: foto ' + id, REPO, 'main'); });
        }).then(function () {
          var info = { versao: 1, id: id, nome: arq.name, nota: nota, criadoEm: new Date().toISOString() };
          return E.gravar('acervo/fotos/' + id + '.json', E.b64DeTexto(JSON.stringify(info, null, 1)), 'Acervo: foto ' + id + ' (nota)', REPO, 'main');
        });
      });
    });
    cadeia.then(function () { st.textContent = arqs.length + (arqs.length > 1 ? ' fotos guardadas.' : ' foto guardada.') + ' Eu uso nos próximos posts, sem repetir.'; $('#af-nota-nova').value = ''; listarFotos(); },
      function (e) { if (e && e.message !== 'cancelado') { st.textContent = ''; window.__aviso('Não enviou: ' + e.message, true); } });
  }
  $('#af-arquivo').addEventListener('change', function (e) { subirFotos(e.target.files); e.target.value = ''; });
  soltar($('#af-soltar'), subirFotos);

  function fotos() {
    return pasta('acervo/fotos').then(function (itens) {
      itens = itens || [];
      var jpg = itens.filter(function (x) { return /\.jpg$/.test(x.name); }).sort(function (a, b) { return a.name < b.name ? 1 : -1; });
      return Promise.all(jpg.map(function (x) {
        var id = x.name.replace(/\.jpg$/, '');
        return api('acervo/fotos/' + id + '.json').then(function (i) { return { id: id, caminho: x.path, info: i || {} }; });
      }));
    });
  }
  function grade(el, lista, aoTocar) {
    el.innerHTML = '';
    if (!lista.length) { el.innerHTML = '<p class="nota">Nenhuma foto ainda.</p>'; return; }
    lista.forEach(function (f) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'af-f' + (f.info.usadaEm ? ' usado' : '');
      b.innerHTML = '<img alt=""><span>' + E.esc(f.info.usadaEm ? 'Usada em ' + f.info.usadaEm : (f.info.nota || 'Livre')) + '</span>';
      blobUrl(f.caminho, 'image/jpeg').then(function (u) { b.querySelector('img').src = u; });
      b.onclick = function () { aoTocar(f, b); };
      el.appendChild(b);
    });
  }
  function listarFotos() {
    var el = $('#af-lista'); el.innerHTML = '<p class="nota">Carregando…</p>';
    fotos().then(function (l) {
      var conta = function () { var n = el.querySelectorAll('.af-f').length; $('#af-n').textContent = n ? n + (n > 1 ? ' fotos' : ' foto') : ''; };
      grade(el, l, function () {});
      Array.prototype.forEach.call(el.querySelectorAll('.af-f'), function (b, i) {
        var f = l[i], w = document.createElement('div'); w.className = 'af-item';
        b.parentNode.insertBefore(w, b); w.appendChild(b);
        var quando = f.info.usadaEm ? 'Usada em ' + f.info.usadaEm + (f.info.usadaQuando ? ', ' + f.info.usadaQuando : '') : 'Ainda não usada';
        b.querySelector('span').textContent = f.info.nota && f.info.nota !== 'Usada num slide' ? f.info.nota : quando;
        if (f.info.nota && f.info.nota !== 'Usada num slide') b.insertAdjacentHTML('beforeend', '<span class="af-uso">' + E.esc(quando) + '</span>');
        var ap = document.createElement('button'); ap.type = 'button'; ap.className = 'af-apagar'; ap.textContent = 'Apagar'; ap.setAttribute('aria-label', 'Apagar esta foto');
        ap.onclick = function () {
          if (!confirm('Apagar esta foto do acervo?' + (f.info.usadaEm ? ' Ela está em ' + f.info.usadaEm + ': o post continua como está.' : '') + ' Não dá para desfazer.')) return;
          ap.disabled = true; ap.textContent = 'Apagando…';
          apagarLista(function () { return E.listar('acervo/fotos', REPO).then(function (l) { return (l || []).filter(function (x) { return x.name.indexOf(f.id + '.') === 0; }).map(function (x) { return x.path; }); }); }, 'Acervo: apaga a foto ' + f.id).then(function () {
            w.remove(); conta(); window.__aviso('Foto apagada.');
          }, function (e) { ap.disabled = false; ap.textContent = 'Apagar'; window.__aviso('Não apagou: ' + e.message, true); });
        };
        w.appendChild(ap);
      });
      conta();
    },
      function (e) { el.innerHTML = '<p class="nota">Não abriu: ' + E.esc(e.message || '') + '</p>'; });
  }
  $('#af-atualizar').addEventListener('click', listarFotos);

  // foto que entrou num slide pelo aparelho: guarda em Suas fotos para não sumir
  window.__guardarFoto = function (dataUrl, nome) {
    var id = E.carimbo() + '-s', b = String(dataUrl).split(',')[1];
    return E.pedirSenha().then(function () {
      return E.tentar(function () { return E.gravar('acervo/fotos/' + id + '.jpg', b, 'Acervo: foto do slide ' + id, REPO, 'main'); });
    }).then(function () {
      var info = { versao: 1, id: id, nome: nome || '', nota: 'Usada num slide', criadoEm: new Date().toISOString() };
      return E.gravar('acervo/fotos/' + id + '.json', E.b64DeTexto(JSON.stringify(info, null, 1)), 'Acervo: foto ' + id + ' (nota)', REPO, 'main');
    }).then(function () { window.__aviso('Foto guardada em Suas fotos'); }, function (e) { if (e && e.message !== 'cancelado') window.__aviso('A foto ficou no slide, mas não foi guardada em Suas fotos: ' + e.message, true); });
  };
  // no post aberto: escolher uma das suas fotos para o slide
  $('#bt-acervo-foto').addEventListener('click', function () {
    var d = $('#fo-dlg'), g = $('#fo-grade'); g.innerHTML = '<p class="nota">Carregando…</p>'; d.hidden = false;
    $('#fo-fechar').onclick = function () { d.hidden = true; };
    fotos().then(function (l) {
      grade(g, l, function (f) {
        d.hidden = true;
        E.lerArquivo(f.caminho, REPO, 'main').then(function (b) {
          var r = new FileReader(); r.onload = function () { window.__usarFoto(r.result); window.__aviso('Foto no slide. Arraste para posicionar.'); };
          r.readAsDataURL(new Blob([b], { type: 'image/jpeg' }));
        });
      });
      if (!l.length) g.innerHTML = '<p class="nota">Você ainda não subiu fotos. Use Suas fotos, no topo.</p>';
    });
  });

  /* ---------- arrastar e soltar ---------- */
  function soltar(el, fn) {
    if (!el) return;
    ['dragenter', 'dragover'].forEach(function (t) { el.addEventListener(t, function (e) { e.preventDefault(); el.classList.add('sobre'); }); });
    ['dragleave', 'drop'].forEach(function (t) { el.addEventListener(t, function (e) { e.preventDefault(); el.classList.remove('sobre'); }); });
    el.addEventListener('drop', function (e) { fn(e.dataTransfer.files); });
  }
})();
