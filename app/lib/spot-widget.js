// O $pot pequeno com o balão acima dele. Usado nos sites (dentro de shadow DOM) e no painel lateral.
// Depende de SpotLogica, SpotDesenho e SpotDados.
(function (raiz) {
  'use strict';
  var L = raiz.SpotLogica, D = raiz.SpotDesenho, Dd = raiz.SpotDados;

  var CSS =
    '.sw{position:fixed;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;font:400 14px/1.4 SpotInter,Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#F7F8F8;-webkit-font-smoothing:antialiased}' +
    '.sw *{box-sizing:border-box}' +
    '.sw.br{right:16px;bottom:16px}.sw.bl{left:16px;bottom:16px;align-items:flex-start}' +
    '.sw.tr{right:16px;top:16px;flex-direction:column-reverse}.sw.tl{left:16px;top:16px;flex-direction:column-reverse;align-items:flex-start}' +
    '.sw.dock{position:static}' +
    '.sw-botao{pointer-events:auto;width:var(--sw-tam,76px);padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;animation:sw-flutua 4.2s ease-in-out infinite}' +
    '.sw-botao svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 6px 10px rgba(0,0,0,.28))}' +
    '.sw-botao:focus-visible{outline:2px solid #83B8F2;outline-offset:4px;border-radius:14px}' +
    '@keyframes sw-flutua{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-4px) rotate(-1.5deg)}50%{transform:translateY(-7px) rotate(0)}75%{transform:translateY(-4px) rotate(1.5deg)}}' +
    // vida do $pot: respira, pisca, a etiqueta balança de leve, e pula quando chega novidade
    '.sw-botao .spot-casco{transform-box:fill-box;transform-origin:50% 100%;animation:sw-respira 3.2s ease-in-out infinite}' +
    '@keyframes sw-respira{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,.985)}}' +
    '.sw-botao .spot-olhos{transform-box:fill-box;transform-origin:50% 50%;animation:sw-pisca 4.6s ease-in-out infinite}' +
    '@keyframes sw-pisca{0%,90%,100%{transform:scaleY(1)}93%{transform:scaleY(.12)}96%{transform:scaleY(1)}}' +
    '.sw-botao .spot-etiqueta{transform-box:fill-box;transform-origin:30% 80%;animation:sw-balanca 3.6s ease-in-out infinite}' +
    '@keyframes sw-balanca{0%,100%{transform:rotate(0)}20%{transform:rotate(-7deg)}40%{transform:rotate(5deg)}55%{transform:rotate(0)}}' +
    '.sw-botao .spot-etiqueta.pula{animation:sw-pula .9s cubic-bezier(.3,1.6,.5,1) 1}' +
    '@keyframes sw-pula{0%{transform:scale(1)}35%{transform:scale(1.3) rotate(-8deg)}100%{transform:scale(1)}}' +
    '.sw-botao:hover .spot-etiqueta{animation:sw-pula .7s cubic-bezier(.3,1.6,.5,1) 1}' +
    '.sw-balao{pointer-events:auto;position:relative;width:286px;max-width:calc(100vw - 32px);background:#171A1D;border:1px solid #34383C;border-radius:16px;padding:12px 14px 12px;box-shadow:0 14px 34px rgba(0,0,0,.38);transition:opacity .22s,transform .22s;transform-origin:bottom right}' +
    '.sw-balao:after{content:"";position:absolute;right:calc(var(--sw-tam,76px) / 2 - 7px);bottom:-7px;width:12px;height:12px;background:#171A1D;border-right:1px solid #34383C;border-bottom:1px solid #34383C;transform:rotate(45deg)}' +
    '.sw.bl .sw-balao:after{right:auto;left:calc(var(--sw-tam,76px) / 2 - 7px)}' +
    '.sw.tr .sw-balao:after,.sw.tl .sw-balao:after{bottom:auto;top:-7px;transform:rotate(225deg)}' +
    '.sw-balao[hidden]{display:block;opacity:0;transform:translateY(6px) scale(.98);pointer-events:none;visibility:hidden}' +
    '.sw-rot{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:600;letter-spacing:.01em;color:#A0A6AC;margin-bottom:5px}' +
    '.sw-rot i{width:7px;height:7px;border-radius:50%;background:#2F6BFF;flex:none}' +
    '.sw-rot.novo i{background:#2F6BFF;box-shadow:0 0 0 0 rgba(47,107,255,.6);animation:sw-novo 1.6s ease-out infinite}' +
    '@keyframes sw-novo{0%{box-shadow:0 0 0 0 rgba(47,107,255,.6)}100%{box-shadow:0 0 0 7px rgba(47,107,255,0)}}' +
    '.sw-msg{margin:0;font-size:15px;line-height:1.42;letter-spacing:-.008em;color:#E3E5E7}' +
    '.sw-msg strong{color:#FFFFFF;font-weight:700;font-size:16.5px;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.sw-msg strong.up{color:#FF8A8E}.sw-msg strong.dn{color:#5EE0A0}' +
    '.sw-meta{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:11.5px;color:#A0A6AC}' +
    '.sw-meta svg{flex:none}' +
    '.sw-msg[hidden]{display:none}.sw-balao.enxuto{width:262px}.sw-balao.enxuto .sw-acoes{display:grid;grid-template-columns:1fr 1fr;gap:6px}.sw-balao.enxuto .sw-acoes button{padding:6px 4px;text-align:center;white-space:nowrap}.sw-balao.enxuto .sw-acoes button[hidden]{display:none}.sw-acoes button:last-child:nth-child(odd){grid-column:1/-1}.sw-balao.enxuto .sw-rot{margin-bottom:2px}.sw-balao.enxuto .sw-meta{margin-top:2px}' +
    '.sw-aviso{margin-top:6px;font-size:11px;color:#788088}' +
    '.sw-acoes{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}' +
    '.sw-acoes button{font:600 11px SpotInter,Inter,system-ui,sans-serif;letter-spacing:.01em;padding:5px 9px;border-radius:6px;border:1px solid transparent;background:#F1F2F0;color:#101215;cursor:pointer;transition:transform .15s ease,background-color .15s ease,color .15s ease,border-color .15s ease}' +
    '.sw-acoes button.leve{background:#202427;color:#C9CED2;border-color:#2E3337}' +
    '.sw-acoes button:hover{transform:translateY(-1px);background:#FFFFFF}' +
    '.sw-acoes button.leve:hover{background:#2A2F33;color:#fff;border-color:#454B50}' +
    '.sw-acoes button:active{transform:scale(.96)}' +
    '@media (prefers-reduced-motion:reduce){.sw-botao,.sw-botao .spot-casco,.sw-botao .spot-olhos,.sw-botao .spot-etiqueta,.sw-botao .spot-etiqueta.pula{animation:none}.sw-balao{transition:none}}';

  var RELOGIO = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  var cont = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function msgHTML(m, dec) {
    return m.map(function (p) {
      if (p.t != null) return esc(p.t);
      var cls = '';
      if (/%$/.test(p.n) && (dec.faixa === 'altaf' || dec.faixa === 'quedaf') && dec.estado.indexOf('f') === dec.estado.length - 1) cls = dec.faixa === 'altaf' ? 'up' : 'dn';
      return '<strong' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(p.n) + '</strong>';
    }).join('');
  }

  // opcoes: { raiz: Document|ShadowRoot, alvo: elemento onde entra, canto: 'br', tamanho: 76,
  //           acoes: [{rotulo, fn, leve}], aoClicar(estadoBalaoAberto) }
  function montar(op) {
    var pre = 'sw' + (++cont) + '-';
    var el = document.createElement('div');
    el.className = 'sw ' + (op.canto || 'br') + (op.dock ? ' dock' : '');
    el.style.setProperty('--sw-tam', (op.tamanho || 76) + 'px');
    el.innerHTML =
      '<div class="sw-balao" hidden role="status" aria-live="polite">' +
        '<div class="sw-rot"><i></i><span class="sw-leg"></span></div>' +
        '<button class="sw-voce" type="button" hidden></button>' +
        '<p class="sw-msg"></p>' +
        '<div class="sw-perg" hidden></div>' +
        '<div class="sw-meta"></div>' +
        '<div class="sw-aviso" hidden></div>' +
        '<div class="sw-acoes"></div>' +
      '</div>' +
      '<button class="sw-botao" type="button" aria-label="$pot. Toque para ver a mensagem">' + D.svg(pre) + '</button>';
    if (!op.semCSS) {
      var st = document.createElement('style'); st.textContent = CSS;
      (op.raizCSS || op.alvo).appendChild(st);
    }
    op.alvo.appendChild(el);
    var $ = function (s) { return el.querySelector(s); };
    var svg = $('svg'), balao = $('.sw-balao'), timer = null, ultimoDec = null, pendente = null;
    (op.acoes || []).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = a.rotulo; if (a.leve) b.className = 'leve'; if (a.chave) b.dataset.chave = a.chave;
      if (a.icone) { b.className = 'com-ic' + (a.classe ? ' ' + a.classe : ''); b.innerHTML = '<span class="ac-i" aria-hidden="true">' + a.icone + '</span><span class="ac-t">' + esc(a.rotulo) + '</span>'; }
      else if (a.classe) b.className += ' ' + a.classe;
      b.addEventListener('click', function (e) { e.stopPropagation(); a.fn(); });
      $('.sw-acoes').appendChild(b);
    });
    if (!(op.acoes || []).length) $('.sw-acoes').remove();

    function abrir(segundos) {
      balao.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(fechar, (segundos || 8) * 1000);
    }
    // Com o balão aberto o texto e os botões não mudam de lugar: a atualização espera ele fechar.
    function fechar() {
      balao.hidden = true; clearTimeout(timer); $('.sw-rot').classList.remove('novo');
      if (pendente && pendente.d) { var p = pendente; pendente = null; textos(p.d, p.dec); } else { pendente = null; if (respondendo && ultimoD && ultimoDec) textos(ultimoD, ultimoDec); }
    }
    balao.addEventListener('mouseenter', function () { clearTimeout(timer); });
    balao.addEventListener('mouseleave', function () { if (!balao.hidden) abrir(5); });
    $('.sw-botao').addEventListener('click', function (e) {
      e.stopPropagation();
      if (op.aoClicar && op.aoClicar(!balao.hidden)) return;
      if (balao.hidden) abrir(); else fechar();
    });

    function atualizar(d) {
      var dec = L.decidir(d);
      ultimoDec = dec;
      D.aplicar(svg, pre, dec);
      $('.sw-botao').setAttribute('aria-label', '$pot, ' + dec.legenda + '. ' + L.textoMensagem(dec.mensagem));
      if (!balao.hidden) { pendente = { d: d, dec: dec }; return dec; }
      pendente = null;
      textos(d, dec);
      return novidades(d, dec);
    }
    // linha "para você" (app): a conta do cliente em reais, acima da mensagem do dia
    function voce(d) {
      var v = op.paraVoce ? op.paraVoce(d) : null, b = $('.sw-voce');
      b.hidden = !v; b.innerHTML = v ? v.html : ''; b.classList.toggle('pergunta', !!(v && v.pergunta));
    }
    if (op.aoVoce) $('.sw-voce').addEventListener('click', function (e) { e.stopPropagation(); fechar(); op.aoVoce(); });
    // perguntas prontas (app): a resposta entra no lugar da mensagem; ao fechar o balão, volta a mensagem do dia
    var ultimoD = null, respondendo = false;
    if (op.perguntas && op.perguntas.length) {
      var pg = $('.sw-perg'); pg.hidden = false;
      op.perguntas.forEach(function (q) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = q.rotulo; b.dataset.perg = q.id;
        b.addEventListener('click', function (e) {
          e.stopPropagation(); if (!ultimoD) return;
          var r = q.fn(ultimoD); respondendo = true;
          pg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
          $('.sw-msg').innerHTML = r.html + (r.botao ? ' <span class="sw-ir" role="button" tabindex="0">' + esc(r.botao) + '</span>' : '');
          $('.sw-msg').hidden = false; balao.classList.remove('enxuto'); $('.sw-meta').innerHTML = ''; $('.sw-aviso').hidden = true;
          var ir = $('.sw-msg .sw-ir'); if (ir && r.ir) ir.addEventListener('click', function (ev) { ev.stopPropagation(); fechar(); r.ir(); });
          if (op.aoPerguntar) op.aoPerguntar(q.id);
          abrir(20);
        });
        pg.appendChild(b);
      });
    }
    function textos(d, dec) {
      ultimoD = d;
      if (respondendo) { respondendo = false; $('.sw-perg').querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); }); }
      voce(d);
      $('.sw-leg').textContent = dec.legenda;
      $('.sw-msg').innerHTML = msgHTML(dec.mensagem, dec);
      // Nos sites a cotação já está na antena e a variação nos olhos: a frase da cotação sai do balão; notícias continuam.
      var semFrase = !!op.semFraseDeCotacao && dec.etiqueta === 'note-us';
      // App e painel (04/12): a cotação já está na plaquinha; no lugar da frase vai o que vem pela frente
      var troca = op.trocaFrase && dec.etiqueta === 'note-us' ? op.trocaFrase(d, dec) : null;
      if (op.trocaFrase && dec.etiqueta === 'note-us') { semFrase = !troca; if (troca) $('.sw-msg').innerHTML = troca.html; }
      $('.sw-msg').hidden = semFrase; balao.classList.toggle('enxuto', semFrase);
      var meta = [];
      if (troca) { $('.sw-meta').innerHTML = troca.meta ? RELOGIO + '<span>' + esc(troca.meta) + '</span>' : ''; var av0 = Dd.aviso(d); $('.sw-aviso').hidden = !av0; $('.sw-aviso').textContent = av0 || ''; return; }
      if (dec.fonte && !op.semFonte) meta.push(esc(dec.fonte));
      if (dec.hora) meta.push(esc(dec.hora) + ' de Brasília');
      else if (dec.agendadoPara) meta.push('agendado para ' + esc(dec.agendadoPara) + ' de Brasília');
      $('.sw-meta').innerHTML = meta.length ? RELOGIO + '<span>' + meta.join(' · ') + '</span>' : '';
      var av = Dd.aviso(d);
      $('.sw-aviso').hidden = !av; $('.sw-aviso').textContent = av || '';
    }
    function novidades(d, dec) {
      // Uma novidade por vez: só abre o balão e pulsa o cifrão quando é algo que ainda não foi mostrado.
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return dec;
      Dd.lerMemoria(function (mem) {
        mem.vistos = mem.vistos || {};
        // Novidade do Diego (áudio ou texto do gerencial) vem antes: o balão fala dela e a de mercado espera a próxima volta.
        var dgs = Dd.itensDiego ? Dd.itensDiego(d).filter(function (x) { return !mem.vistos[x.chave]; }) : [];
        if (dgs.length) {
          dgs.forEach(function (x) { mem.vistos[x.chave] = true; });
          Dd.gravarMemoria(mem);
          if (op.dock) return;   // no painel o cartão do Diego já está à vista
          mostrarDiego(dgs[0], dgs.length);
          return;
        }
        var nov = L.novidade(dec, mem);
        var mudou = mem.ultimaFaixa !== dec.faixa;
        if (nov) {
          mem.vistos = mem.vistos || {};
          mem.vistos[nov] = true;
          var ks = Object.keys(mem.vistos); if (ks.length > 200) ks.slice(0, ks.length - 200).forEach(function (k) { delete mem.vistos[k]; });
          $('.sw-rot').classList.add('novo');
          if (!op.semBalao) abrir(10);
          D.pulsar(svg, pre);
        }
        if (nov || mudou) { mem.ultimaFaixa = dec.faixa; Dd.gravarMemoria(mem); }
      });
      return dec;
    }

    // Balão do Diego: mesmos botões fixos de sempre; "Abrir o painel" leva ao áudio ou ao texto.
    function mostrarDiego(x, n) {
      var h = L.fmt.hora(x.em);
      $('.sw-leg').textContent = 'Do Diego · ' + h;
      var frase = (x.tipo === 'audio' ? 'Áudio novo do Diego: <strong>' + esc(x.titulo) + '</strong>' + (x.duracaoSeg ? ', ' + Math.floor(x.duracaoSeg / 60) + ':' + String(x.duracaoSeg % 60).padStart(2, '0') : '') + '.'
        : 'Texto novo do Diego: <strong>' + esc(x.titulo) + '</strong>.') +
        (x.resumo ? ' ' + esc(x.resumo) + (/[.!?]$/.test(x.resumo) ? '' : '.') : '') +
        (n > 1 ? ' Mais ' + (n - 1) + (n === 2 ? ' novidade' : ' novidades') + ' no painel.' : '') +
        ' Abra o painel para ' + (x.tipo === 'audio' ? 'ouvir.' : 'ler.');
      $('.sw-msg').innerHTML = frase; $('.sw-msg').hidden = false; balao.classList.remove('enxuto'); $('.sw-voce').hidden = true;
      $('.sw-meta').innerHTML = RELOGIO + '<span>Mesa de Câmbio · ' + esc(h) + ' de Brasília</span>';
      $('.sw-aviso').hidden = true;
      $('.sw-rot').classList.add('novo');
      if (!op.semBalao) abrir(14);
      D.pulsar(svg, pre);
    }

    // recado avulso no balão (ex.: alerta de preço do usuário)
    function avisar(titulo, texto) {
      // 05/12: no app do celular o balão antigo não aparece mais; o recado vai para quem montou o $pot
      if (op.semBalao) { if (op.aoAvisar) op.aoAvisar(titulo, texto); D.pulsar(svg, pre); return; }
      $('.sw-leg').textContent = titulo; $('.sw-msg').textContent = texto; $('.sw-msg').hidden = false; balao.classList.remove('enxuto'); $('.sw-voce').hidden = true;
      $('.sw-meta').innerHTML = ''; $('.sw-aviso').hidden = true; $('.sw-rot').classList.add('novo');
      if (ultimoDec) pendente = pendente || { d: null, dec: ultimoDec };
      abrir(14); D.pulsar(svg, pre);
    }
    return { el: el, prefixo: pre, atualizar: atualizar, avisar: avisar, abrir: abrir, fechar: fechar, aberto: function () { return !balao.hidden; }, decisao: function () { return ultimoDec; } };
  }

  raiz.SpotWidget = { montar: montar, CSS: CSS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
