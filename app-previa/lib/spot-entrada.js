// Entrada nova do app (desenho aprovado em 19-20/12/2026, montada em 21/12 a pedido do Diego): um lado e um objetivo só.
// Vale na primeira abertura e ao trocar o lado:
//   1. abertura com o $pot (só na primeira vez)
//   2. "O que você faz com o dólar?": para mim e para a empresa na mesma tela. O lado escolhido já diz se é pessoa ou empresa
//   3. "Quanto e quando?"
//   4. alerta de taxa e avisos do celular (os dois dá para deixar para depois)
// Quem troca de objetivo lê antes que o app para de acompanhar o anterior, que vai para o histórico. O nome e o @ ficam no Perfil.
(function (raiz) {
  'use strict';
  // conta: paga | recebe | acompanha · volta: também existe no sentido contrário (os dois nomes aparecem no passo 3)
  var LADOS = [
    { k: 'viagem', id: 'viagem', quem: 'pessoa', t: 'Vou viajar', s: 'passagem, hotel, cartão', conta: 'paga', v: [1e3, 3e3, 5e3, 1e4, 2e4], o: 'quanto a sua viagem custa' },
    { k: 'paga-p', id: 'paga', quem: 'pessoa', t: 'Pago contas lá fora', s: 'cursos, compras', conta: 'paga', v: [1e3, 3e3, 5e3, 1e4, 2e4], o: 'quanto o seu pagamento custa' },
    { k: 'recebe-p', id: 'recebe', quem: 'pessoa', t: 'Recebo de fora', s: 'salário, serviços', conta: 'recebe', v: [1e3, 3e3, 5e3, 1e4, 2e4], o: 'quanto o seu recebimento vale' },
    { k: 'familia', id: 'familia', quem: 'pessoa', t: 'Mando para a família', s: 'todo mês', conta: 'paga', v: [500, 1e3, 2e3, 3e3, 5e3], o: 'quanto a sua remessa custa', nome: 'Família' },
    { k: 'mudanca', id: 'mudanca', quem: 'pessoa', t: 'Vou morar fora', s: 'mudança', conta: 'paga', v: [1e4, 2e4, 5e4, 1e5, 2e5], o: 'quanto a sua mudança custa', nome: 'Mudança' },
    { k: 'imovel', id: 'imovel', quem: 'pessoa', t: 'Imóvel lá fora', s: 'compra ou venda', conta: 'paga', v: [1e5, 2e5, 3e5, 5e5, 1e6], o: 'quanto o imóvel custa', oV: 'quanto a venda do imóvel vale', volta: ['Compra', 'Venda'], nome: 'Imóvel' },
    { k: 'estudo', id: 'estudo', quem: 'pessoa', t: 'Estudo fora', s: 'intercâmbio, faculdade', conta: 'paga', v: [3e3, 5e3, 1e4, 2e4, 5e4], o: 'quanto o seu estudo custa', nome: 'Estudo' },
    { k: 'investe', id: 'investe', quem: 'pessoa', t: 'Invisto lá fora', s: 'patrimônio em dólar', conta: 'paga', v: [5e3, 1e4, 5e4, 1e5, 2e5], o: 'quanto o seu envio custa', oV: 'quanto a sua retirada vale', volta: ['Envio', 'Trago de volta'], nome: 'Investimento' },
    { k: 'paga-e', id: 'paga', quem: 'empresa', t: 'Importo', conta: 'paga', v: [1e4, 5e4, 1e5, 2e5, 5e5], o: 'quanto o seu pagamento custa' },
    { k: 'recebe-e', id: 'recebe', quem: 'empresa', t: 'Exporto', conta: 'recebe', v: [1e4, 5e4, 1e5, 2e5, 5e5], o: 'quanto o seu recebimento vale' },
    { k: 'empresa', id: 'empresa', quem: 'empresa', t: 'Capital lá fora', conta: 'paga', v: [5e4, 1e5, 2e5, 5e5, 1e6], o: 'quanto a sua remessa custa', oV: 'quanto a sua remessa vale', volta: ['Envio', 'Trago de volta'], nome: 'Capital lá fora' },
    { k: 'acompanha', id: 'acompanha', quem: '', t: 'Só acompanho', conta: 'acompanha', v: [] }
  ];
  var MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'], DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var SERIF = '"Plex Serif","IBM Plex Serif",Georgia,serif', UI = 'Manrope,system-ui,sans-serif';
  var CSS = [
    '.sent{position:fixed;inset:0;z-index:2000;background:#0E0F11;color:#E9EDF2;font:400 15px/1.45 ' + UI + ';-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;transition:opacity .3s}',
    '.sent.sai{opacity:0}',
    '.sent-in{position:absolute;inset:0;max-width:440px;margin:0 auto;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 14px) 20px calc(env(safe-area-inset-bottom,0px) + 14px);box-sizing:border-box;animation:sent-in .28s ease-out}',
    '@keyframes sent-in{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}',
    '.sent button{font:inherit;color:inherit;cursor:pointer}',
    '.sent-marca{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#A5AAB0}.sent-marca img{height:28px;width:auto}',
    '.sent-cena{position:relative;flex:1 1 0;min-height:170px;max-height:470px;margin:0 -20px}',
    '.sent-cena>svg{position:absolute;left:0;bottom:24px;width:100%;height:130px;overflow:visible}',
    '.sent-cena .sent-spot{position:absolute;width:116px;left:calc(80% - 58px)}',
    '.sent-spot svg{width:100%;height:auto;display:block;overflow:visible}',
    '.sent h1{font:300 32px/1.14 ' + SERIF + ';letter-spacing:-.4px;margin:0;color:#F2F3F4;text-wrap:balance}',
    '.sent-sub{margin:8px 0 0;color:#A5AAB0;font-size:15px}',
    '.sent-barras{display:flex;gap:5px;flex:none}.sent-barras i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.16)}.sent-barras i.ok{background:#3DDC97}',
    '.sent-topo{display:flex;align-items:flex-end;gap:12px;margin:14px 0 10px;flex:none}.sent-topo .sent-spot{width:58px;flex:none}',
    '.sent-topo span{flex:1;font-size:13px;color:#A5AAB0;padding-bottom:4px}',
    '.sent-ic{width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.08);display:grid;place-items:center;padding:0;flex:none}',
    '.sent-ic svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sent-meio{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;margin:0 -20px;padding:0 20px 14px;scrollbar-width:none}.sent-meio::-webkit-scrollbar{display:none}',
    '.sent-g{margin:16px 0 8px;font:500 13px/1.2 ' + UI + ';color:#A5AAB0}',
    '.sent-t{display:grid;gap:8px}.sent-t2{grid-template-columns:1fr 1fr}.sent-t3{grid-template-columns:repeat(3,1fr)}.sent-t4{grid-template-columns:repeat(4,1fr)}',
    '.sent-t button,.sent-data{position:relative;min-width:0;min-height:48px;padding:7px 12px;border:0;border-radius:12px;background:#17191C;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);text-align:left;font:500 14.5px/1.2 ' + UI + ';color:#E9EDF2;transition:background .15s,color .15s}',
    '.sent-t3 button,.sent-t4 button,.sent-cheio,.sent-data{text-align:center!important}.sent-t3 button{padding:7px 4px}',
    '.sent-cheio{grid-column:1/-1}',
    '.sent-t small{display:block;margin-top:2px;font:400 12px/1.2 ' + UI + ';color:#969CA3}',
    '.sent-t .on,.sent-dias .on{background:#F2F3F4!important;color:#0D0E0F!important;box-shadow:none!important}.sent-t .on small,.sent-dias .on small{color:#55585C!important}',
    '.sent-espaco{margin-top:8px}',
    '.sent-data{display:grid;place-items:center;overflow:hidden}.sent-data input{position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;margin:0;padding:0;font-size:16px;-webkit-appearance:none;appearance:none}',
    '.sent-data input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;cursor:pointer}',
    '.sent-seg{display:inline-flex;margin:14px 0 0;padding:3px;border-radius:999px;background:#17191C;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}',
    '.sent-seg button{border:0;background:none;border-radius:999px;min-height:38px;padding:0 18px;font:500 14px ' + UI + ';color:#A5AAB0}.sent-seg button.on{background:#F2F3F4;color:#0D0E0F}',
    '.sent-outro{display:flex;align-items:center;gap:10px;margin-top:8px;height:52px;padding:0 14px 0 5px;border-radius:12px;background:#17191C;box-shadow:inset 0 0 0 1.5px #F2F3F4}.sent-outro[hidden],.sent-dia[hidden]{display:none}',
    '.sent-outro .sent-seg{margin:0;background:none;box-shadow:none;padding:0}.sent-outro .sent-seg button{padding:0 12px}',
    '.sent-outro input{flex:1;min-width:0;border:0;outline:0;background:none;color:#F2F3F4;font:500 18px ' + UI + ';user-select:text;-webkit-user-select:text}.sent-outro input::placeholder{color:#7A8087}',
    '.sent-nota{margin:8px 0 0;font-size:13.5px;color:#A5AAB0;min-height:19px}.sent-nota:empty{display:none}.sent-nota b{font-weight:500;color:#F2F3F4}',
    '.sent-dias{display:flex;gap:6px;overflow-x:auto;margin:0 -20px;padding:0 20px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.sent-dias::-webkit-scrollbar{display:none}',
    '.sent-dias button{flex:0 0 46px;min-height:50px;border:0;border-radius:12px;background:#17191C;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);font:500 15px/1.15 ' + UI + ';padding:0}.sent-dias small{display:block;font:400 12px/1.2 ' + UI + ';color:#969CA3}',
    '.sent-pe{flex:none;padding-top:10px}.sent-btn{display:block;width:100%;height:52px;border:0;border-radius:999px;background:#2FA866;color:#fff!important;font:600 16px ' + UI + '!important}.sent-btn:active{transform:scale(.985)}',
    '.sent-btn:disabled{background:#1E3A2B;color:#8FA99A!important;cursor:default}',
    '.sent-leve{display:block;margin:4px auto 0;min-height:40px;padding:0 14px;border:0;background:none;color:#A5AAB0!important;font:500 14px ' + UI + '!important;text-decoration:underline;text-underline-offset:3px}',
    '.sent-lista{list-style:none;margin:24px 0 0;padding:0;display:grid;gap:18px}.sent-lista b{display:block;font-weight:600;color:#F2F3F4;font-size:16px}.sent-lista span{color:#A5AAB0;font-size:14.5px}',
    '.sent-alto{flex:1;display:flex;flex-direction:column;justify-content:center}.sent-alto .sent-spot{width:112px;margin:0 0 26px}',
    '.sent-res{margin:22px 0 0;padding:16px 18px;border-radius:16px;background:#17191C;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}.sent-res b{display:block;font:300 26px/1.2 ' + SERIF + ';color:#F2F3F4}.sent-res span{display:block;margin-top:4px;color:#A5AAB0}',
    '.sent-guardou{margin:16px 0 0;color:#C9CDD2}.sent-guardou b{font-weight:600;color:#F2F3F4}',
    '.sent-para{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px;color:#C9CDD2}.sent-para li{display:flex;gap:10px}.sent-para li:before{content:"";flex:none;width:12px;height:1.5px;margin-top:10px;background:#7A8087}',
    '.sent-ats{margin-top:22px}.sent-ats button{min-height:76px;font-size:17px}.sent-ats button small{margin:3px 0}.sent-al .sent-outro{box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);padding-left:14px}.sent-al .sent-outro:focus-within{box-shadow:inset 0 0 0 1.5px #F2F3F4}.sent-rs{color:#A5AAB0}',
    '.sent-teclado .sent-in{padding-bottom:calc(var(--teclado,0px) + 8px)}.sent-teclado .sent-leve{display:none}',
    '@media (max-height:700px){.sent h1{font-size:27px}.sent-topo{margin:8px 0 6px}.sent-topo .sent-spot{width:48px}.sent-g{margin:12px 0 6px}.sent-t button,.sent-data{min-height:44px;padding-top:5px;padding-bottom:5px}.sent-lista{gap:12px;margin-top:16px}.sent-alto .sent-spot{width:84px;margin-bottom:16px}}',
    '@media (min-height:960px){.sent-in{max-height:860px;margin:auto}}', // iPad: o botão fica perto das opções
    '@media (prefers-reduced-motion:reduce){.sent-in{animation:none}}'
  ].join('\n');
  var posto = false;
  function css() { if (posto) return; posto = true; var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function curto(v) {
    var f = function (n, c) { return n.toLocaleString('pt-BR', { maximumFractionDigits: c }); };
    if (Math.round(v / 1e4) >= 100) return f(v / 1e6, 1) + (v >= 2e6 ? ' milhões' : ' milhão');
    return v >= 1000 ? f(v / 1000, v < 1e4 ? 1 : 0) + ' mil' : f(v, 0);
  }
  function hojeISO() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
  function dois(n) { return ('0' + n).slice(-2); }
  var I_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>', I_VOLTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';

  // o lado que corresponde ao perfil guardado (perfil antigo sem pessoa ou empresa: não adivinha entre os dois "pago")
  function ladoDoPerfil(p) {
    if (!p) return null;
    var l = LADOS.filter(function (x) { return x.id === p.objetivo; });
    if (l.length > 1) l = l.filter(function (x) { return x.quem === p.quem; });
    return l[0] || null;
  }

  var n = 0;
  // op: direto (trocar o lado), atual {objetivo, quem, lado, valor, moeda, data, nome}, taxa, sentido, cotacao, limite, serie [números],
  //     antigo {nome, data, alertas}, figura(svg, pre, id), avisos {ligar, ajustes}, alerta() -> {frase, ats, ler, validar, salvar}, salvar(p) -> {guardou, titulo, resumo}, aoTerminar(p), aoEvento(nome)
  function inicio(op) {
    css(); op = op || {};
    var ev = function (x) { if (op.aoEvento) op.aoEvento('entrada/' + x); };
    var A = op.atual || {}, lado = ladoDoPerfil(A), sentido = null, valor = null, moeda = 'USD', outro = false, mes = null, data = '', semData = false;
    var o = document.createElement('div'); o.className = 'sent'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', op.direto ? 'Trocar o meu objetivo' : 'Boas-vindas do $pot');
    document.body.appendChild(o);
    var fechado = false;
    function $(s) { return o.querySelector(s); }
    function cada(s, f) { [].forEach.call(o.querySelectorAll(s), f); }
    function por(html) { o.innerHTML = '<div class="sent-in">' + html + '</div>'; }
    function spot(olhos, fig, comTaxa) {
      var cx = $('.sent-spot'), pre = 'sent' + (++n) + '-'; if (!cx) return;
      cx.innerHTML = SpotDesenho.svg(pre); var svg = cx.querySelector('svg');
      SpotDesenho.aplicar(svg, pre, { olhos: olhos || 'neutral', etiqueta: null, legenda: '' });
      var b = svg.querySelector('#' + pre + 'badge'); if (b) b.style.display = 'none';
      if (comTaxa && op.taxa) SpotDesenho.antena(svg, pre, op.taxa, op.sentido || 'eq', false);
      else if (fig && op.figura) try { op.figura(svg, pre, fig); } catch (e) {}
    }
    function barras(q) { return '<div class="sent-barras" aria-hidden="true"><i class="ok"></i><i' + (q > 1 ? ' class="ok"' : '') + '></i></div>'; }
    function fechar() { if (fechado) return; fechado = true; soltar(); o.classList.add('sai'); setTimeout(function () { o.remove(); }, 300); }
    function sair(p) { fechar(); setTimeout(function () { if (op.aoTerminar) op.aoTerminar(p || null); }, 300); }

    // ---------- 1. abertura ----------
    function abertura() {
      var hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'America/Sao_Paulo' }).replace(/\.|,/g, '').replace(/ de /g, ' ');
      por('<div class="sent-marca"><img src="imagens/marca-mesa.png" alt="Mesa de Câmbio"><span>' + esc(hoje) + '</span></div><div class="sent-cena"><div class="sent-spot"></div></div>' +
        '<h1>Quanto vale um dólar?</h1><p class="sent-sub">Depende do que você vai fazer com ele, e de quando. Eu sou o $pot: acompanho o dólar o dia todo e te conto, em poucas palavras, o que mexeu com ele.</p>' +
        '<div class="sent-pe" style="padding-top:28px"><button type="button" class="sent-btn" data-comecar>Começar</button><button type="button" class="sent-leve" data-acomp>Só quero acompanhar</button></div>');
      spot('wink', null, true);
      // a linha é o dólar de verdade (o dia ou os últimos fechamentos), e o $pot fica sobre o último ponto
      var s = (op.serie || []).filter(function (v) { return v > 0; }), cena = $('.sent-cena'), sp = $('.sent-spot'), y = 65;
      if (s.length > 5) {
        var passo = Math.max(1, Math.floor(s.length / 24)), ult = s[s.length - 1]; s = s.filter(function (v, i) { return i % passo === 0; }); s[s.length - 1] = ult;
        var lo = Math.min.apply(null, s), hi = Math.max.apply(null, s), W = cena.clientWidth || 393, Y = function (v) { return 122 - 114 * (v - lo) / ((hi - lo) || 1); };
        y = Y(ult);
        cena.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 ' + W + ' 130" preserveAspectRatio="none" aria-hidden="true"><path d="' + s.map(function (v, i) { return (i ? 'L' : 'M') + (W * .8 * i / (s.length - 1)).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('') + '" fill="none" stroke="' + (op.sentido === 'up' ? '#FF6B6B' : '#3DDC97') + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>');
      }
      sp.style.bottom = (24 + 130 - y - 12) + 'px';
      $('[data-comecar]').onclick = function () { ev('comecar'); passoLado(); };
      $('[data-acomp]').onclick = function () { lado = LADOS[LADOS.length - 1]; ev('so-acompanhar'); concluir(); };
    }

    // ---------- 2. o lado ----------
    function passoLado() {
      var bt = function (l) { return '<button type="button" role="radio" data-lado="' + l.k + '" aria-checked="' + (l === lado) + '" class="' + (l === lado ? 'on' : '') + (l.id === 'acompanha' ? ' sent-cheio' : '') + '">' + esc(l.t) + (l.s ? '<small>' + esc(l.s) + '</small>' : '') + '</button>'; };
      var de = function (q) { return LADOS.filter(function (l) { return l.quem === q; }).map(bt).join(''); };
      por(barras(1) + '<div class="sent-topo"><div class="sent-spot"></div><span>1 de 2</span>' + (op.direto ? '<button type="button" class="sent-ic" data-x aria-label="Fechar sem mudar">' + I_X + '</button>' : '') + '</div>' +
        '<div class="sent-meio" role="radiogroup" aria-label="O que você faz com o dólar?"><h1>O que você faz com o dólar?</h1><p class="sent-sub">Escolha um. Dá para trocar depois.</p>' +
        '<p class="sent-g">Para mim</p><div class="sent-t sent-t2">' + de('pessoa') + '</div><p class="sent-g">Para a empresa</p><div class="sent-t sent-t3">' + de('empresa') + '</div><div class="sent-t sent-espaco">' + de('') + '</div></div>' +
        '<div class="sent-pe"><button type="button" class="sent-btn" data-seguir' + (lado ? '' : ' disabled') + '>Continuar</button></div>');
      spot('focus', lado && lado.id !== 'acompanha' ? lado.id : null);
      cada('[data-lado]', function (b) { b.onclick = function () {
        lado = LADOS.filter(function (l) { return l.k === b.dataset.lado; })[0];
        cada('[data-lado]', function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
        $('[data-seguir]').disabled = false; spot('wink', lado.id !== 'acompanha' ? lado.id : null);
      }; });
      $('[data-seguir]').onclick = function () { ev('lado/' + lado.k); if (op.direto && op.antigo && !mesmoObjetivo()) return passoTroca(); seguir(); };
      if ($('[data-x]')) $('[data-x]').onclick = function () { ev('fechou'); sair(null); };
    }

    function seguir() { if (lado.id === 'acompanha') return concluir(); preparar(); passoQuanto(); }
    // mudar de lado encerra o objetivo atual: a pessoa lê o que para antes de trocar
    function mesmoObjetivo() { return A.objetivo === lado.id && (!A.quem || !lado.quem || A.quem === lado.quem); }
    function passoTroca() {
      var q = op.antigo, para = (q.data ? ['Aviso do vencimento', 'Checklist até o dia'] : []).concat(q.alertas.length ? [(q.alertas.length > 1 ? 'Alertas de taxa em ' : 'Alerta de taxa em ') + q.alertas.join(' e ')] : []);
      por('<div class="sent-alto"><div class="sent-spot"></div><h1>Trocar de objetivo?</h1><p class="sent-sub">Eu acompanho um por vez. Este vai para o seu histórico:</p><div class="sent-res"><b>' + esc(q.nome) + '</b></div>' +
        (para.length ? '<p class="sent-guardou">E eu paro de acompanhar:</p><ul class="sent-para">' + para.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
        '<div class="sent-pe"><button type="button" class="sent-btn" data-trocar-sim>Trocar</button><button type="button" class="sent-leve" data-trocar-nao>Ficar com o atual</button></div>');
      spot('think', lado.id === 'acompanha' ? null : lado.id);
      $('[data-trocar-sim]').onclick = function () { ev('trocar/sim'); seguir(); };
      $('[data-trocar-nao]').onclick = function () { ev('trocar/nao'); sair(null); };
    }

    // ---------- 3. quanto e quando ----------
    var preparado = null;
    function mesmoLado() { return !!(op.direto && ladoDoPerfil(A) === lado); }
    function preparar() {
      if (preparado === lado) return; preparado = lado; // voltou e seguiu com o mesmo lado: o que já preencheu continua
      var m = mesmoLado() && A.valor > 0;
      sentido = mesmoLado() && (A.lado === 'recebe' || A.lado === 'paga') ? A.lado : lado.conta;
      moeda = m && A.moeda === 'BRL' ? 'BRL' : 'USD'; valor = m ? A.valor : null;
      outro = m && (moeda === 'BRL' || lado.v.indexOf(valor) < 0);
      data = m && A.data && A.data >= hojeISO() ? A.data : ''; semData = m && !data; mes = null;
      if (data && mesesAFrente().some(function (x) { return x.k === data.slice(0, 7); })) mes = data.slice(0, 7);
    }
    function mesesAFrente() { var h = hojeISO(), a = +h.slice(0, 4), m = +h.slice(5, 7) - 1, r = []; for (var i = 0; i < 4; i++) { var y = a + Math.floor((m + i) / 12), q = (m + i) % 12; r.push({ k: y + '-' + dois(q + 1), t: MESES[q], a: y }); } return r; }
    function passoQuanto() {
      var teto = op.limite || 1e6, volta = lado.volta || (sentido !== lado.conta ? ['Envio', 'Recebo'] : null);
      var fr = volta && sentido === 'recebe' ? lado.oV || lado.o.replace('custa', 'vale') : lado.o;
      por(barras(2) + '<div class="sent-topo"><div class="sent-spot"></div><span>2 de 2 · ' + esc(lado.t.toLowerCase()) + '</span><button type="button" class="sent-ic" data-volta aria-label="Voltar para o lado">' + I_VOLTA + '</button></div>' +
        '<div class="sent-meio"><h1>Quanto e quando?</h1><p class="sent-sub" data-frase>' + (mesmoLado() && A.nome ? 'Você está mudando a conta ' + esc(A.nome) + '.' : 'Com isso eu mostro ' + esc(fr) + ' hoje em reais.') + '</p>' +
        (volta ? '<div class="sent-seg" role="group" aria-label="Sentido"><button type="button" data-sentido="paga">' + volta[0] + '</button><button type="button" data-sentido="recebe">' + volta[1] + '</button></div>' : '') +
        '<p class="sent-g">Quanto, em dólar</p><div class="sent-t sent-t3">' + lado.v.map(function (v) { v = Math.min(v, teto); return '<button type="button" data-v="' + v + '">US$ ' + curto(v) + (op.cotacao ? '<small>R$ ' + curto(v * op.cotacao) + '</small>' : '') + '</button>'; }).join('') +
        '<button type="button" data-outro>Outro<small>digitar</small></button></div>' +
        '<label class="sent-outro" hidden><span class="sent-seg" role="group" aria-label="Moeda do valor"><button type="button" data-m="USD">US$</button><button type="button" data-m="BRL">R$</button></span><input type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="Digite o valor" aria-label="Valor" data-dig></label><p class="sent-nota" data-nota role="status"></p>' +
        '<p class="sent-g">Quando</p><div class="sent-t sent-t4">' + mesesAFrente().map(function (m) { return '<button type="button" data-mes="' + m.k + '">' + m.t + '<small>' + m.a + '</small></button>'; }).join('') + '</div>' +
        '<div class="sent-dia" hidden><p class="sent-g">Que dia?</p><div class="sent-dias"></div></div>' +
        '<div class="sent-t sent-t2 sent-espaco"><label class="sent-data"><span data-outra-t>Outra data</span><input type="date" aria-label="Escolher outra data" data-outra></label><button type="button" class="sent-c" style="text-align:center" data-sem>Ainda não sei</button></div></div>' +
        '<div class="sent-pe"><button type="button" class="sent-btn" data-ver disabled>' + (op.direto ? 'Salvar' : 'Ver o meu dólar') + '</button><button type="button" class="sent-leve" data-pular>Pular por enquanto</button></div>');
      spot('up', lado.id);
      var dig = $('[data-dig]'), outra = $('[data-outra]');
      outra.min = hojeISO();
      if (outro && valor) dig.value = valor.toLocaleString('pt-BR');
      function lim() { return moeda === 'BRL' ? 1e7 : teto; }
      function pintar() {
        cada('[data-sentido]', function (b) { b.classList.toggle('on', b.dataset.sentido === sentido); b.setAttribute('aria-pressed', b.dataset.sentido === sentido); });
        cada('[data-v]', function (b) { var on = !outro && +b.dataset.v === valor; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        $('[data-outro]').classList.toggle('on', outro); $('.sent-outro').hidden = !outro;
        cada('[data-m]', function (b) { b.classList.toggle('on', b.dataset.m === moeda); b.setAttribute('aria-pressed', b.dataset.m === moeda); });
        var c = op.cotacao, nt = '';
        if (outro && valor && c) nt = moeda === 'BRL' ? 'Hoje ' + (sentido === 'recebe' ? 'vale' : 'compra') + ' <b>US$ ' + Math.round(valor / c).toLocaleString('pt-BR') + '</b>' : 'Hoje ' + (sentido === 'recebe' ? 'vale' : 'custa') + ' <b>R$ ' + Math.round(valor * c).toLocaleString('pt-BR') + '</b>';
        if (outro && valor && valor >= lim()) nt = 'O limite do app é o equivalente a R$ 10 milhões.';
        $('[data-nota]').innerHTML = nt;
        cada('[data-mes]', function (b) { b.classList.toggle('on', b.dataset.mes === mes); b.setAttribute('aria-pressed', b.dataset.mes === mes); });
        cada('[data-dia]', function (b) { b.classList.toggle('on', b.dataset.dia === data); b.setAttribute('aria-pressed', b.dataset.dia === data); });
        var fora = !mes && !!data; $('.sent-data').classList.toggle('on', fora); $('[data-outra-t]').textContent = fora ? data.split('-').reverse().join('/') : 'Outra data';
        $('[data-sem]').classList.toggle('on', semData); $('[data-sem]').setAttribute('aria-pressed', semData);
        $('[data-ver]').disabled = !(valor >= 100 && (data || semData));
      }
      function dias() {
        var cx = $('.sent-dia'); cx.hidden = !mes; if (!mes) return;
        var a = +mes.slice(0, 4), m = +mes.slice(5, 7), tot = new Date(Date.UTC(a, m, 0)).getUTCDate(), h = hojeISO(), r = '';
        for (var i = 1; i <= tot; i++) { var iso = mes + '-' + dois(i); if (iso >= h) r += '<button type="button" data-dia="' + iso + '"><small>' + DIAS[new Date(Date.UTC(a, m - 1, i)).getUTCDay()] + '</small>' + i + '</button>'; }
        var f = $('.sent-dias'); f.innerHTML = r; f.scrollLeft = 0;
        cada('[data-dia]', function (b) { b.onclick = function () { data = b.dataset.dia; semData = false; pintar(); }; });
        var s = f.querySelector('[data-dia="' + data + '"]'); if (s) f.scrollLeft = s.offsetLeft - f.clientWidth / 2;
      }
      dias(); pintar();
      cada('[data-sentido]', function (b) { b.onclick = function () { sentido = b.dataset.sentido; if (!(mesmoLado() && A.nome)) $('[data-frase]').textContent = 'Com isso eu mostro ' + (sentido === 'recebe' ? lado.oV || lado.o.replace('custa', 'vale') : lado.o) + ' hoje em reais.'; pintar(); }; });
      cada('[data-v]', function (b) { b.onclick = function () { outro = false; moeda = 'USD'; valor = +b.dataset.v; pintar(); }; });
      $('[data-outro]').onclick = function () { if (!outro) { outro = true; valor = null; dig.value = ''; } pintar(); dig.focus(); };
      cada('[data-m]', function (b) { b.onclick = function (e) { e.preventDefault(); if (moeda !== b.dataset.m) { moeda = b.dataset.m; valor = null; dig.value = ''; } pintar(); dig.focus(); }; });
      dig.oninput = function () { var x = Math.min(+dig.value.replace(/\D/g, '').slice(0, 9), lim()); dig.value = x ? x.toLocaleString('pt-BR') : ''; valor = x >= 100 ? x : null; pintar(); };
      dig.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); dig.blur(); } };
      dig.onfocus = function () { setTimeout(function () { try { dig.scrollIntoView({ block: 'center' }); } catch (e) {} }, 250); };
      cada('[data-mes]', function (b) { b.onclick = function () { mes = b.dataset.mes; data = ''; semData = false; outra.value = ''; dias(); pintar(); try { $('.sent-dia').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }; });
      outra.onchange = function () { var v = outra.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < hojeISO()) { outra.value = ''; if (!mes) data = ''; } else { data = v; mes = null; semData = false; dias(); } pintar(); }; // o iPhone ignora o min do campo
      $('[data-sem]').onclick = function () { semData = true; data = ''; mes = null; outra.value = ''; dias(); pintar(); };
      $('[data-volta]').onclick = function () { passoLado(); };
      $('[data-ver]').onclick = function () { ev('entrou/' + lado.k + (data ? '/com-data' : '')); concluir(true); };
      $('[data-pular]').onclick = function () { ev('pulou-valor/' + lado.k); concluir(); };
    }
    // teclado do iPhone: a tela perde a altura dele, e o campo e o botão continuam à vista
    function teclado() { var vv = window.visualViewport, k = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)); o.style.setProperty('--teclado', k + 'px'); o.classList.toggle('sent-teclado', k > 120); }
    function soltar() { if (window.visualViewport) { visualViewport.removeEventListener('resize', teclado); visualViewport.removeEventListener('scroll', teclado); } }
    if (window.visualViewport) { visualViewport.addEventListener('resize', teclado); visualViewport.addEventListener('scroll', teclado); }

    // ---------- fim ----------
    var concluiu = false;
    function concluir(comValor) {
      if (concluiu) return; concluiu = true;
      var ac = lado.id === 'acompanha', p = { quem: lado.quem || A.quem || undefined, lado: ac ? 'acompanha' : sentido || lado.conta, objetivo: lado.id, valor: comValor ? valor : 0, moeda: comValor && moeda === 'BRL' ? 'BRL' : undefined, data: comValor ? data : '', nome: lado.nome || '' };
      var r = op.salvar ? op.salvar(p) || {} : {};
      if (r.guardou) return trocado(p, r);
      passoAlerta(p);
    }
    function trocado(p, r) {
      var quer = !!(op.alerta && op.alerta());
      por('<div class="sent-alto"><div class="sent-spot"></div><h1>Pronto, está trocado</h1><div class="sent-res"><b>' + esc(r.titulo) + '</b>' + (r.resumo ? '<span>' + esc(r.resumo) + '</span>' : '') + '</div>' +
        '<p class="sent-guardou"><b>' + esc(r.guardou) + '</b> foi para o histórico, na aba Objetivo.</p></div>' +
        '<div class="sent-pe"><button type="button" class="sent-btn" data-pronto>' + (quer ? 'Anotar um alerta de taxa' : 'Ver o meu dólar') + '</button>' + (quer ? '<button type="button" class="sent-leve" data-sem-alerta>Agora não</button>' : '') + '</div>');
      spot('wink', lado.id === 'acompanha' ? null : lado.id);
      $('[data-pronto]').onclick = function () { if (quer) passoAlerta(p); else sair(p); };
      if (quer) $('[data-sem-alerta]').onclick = function () { sair(p); };
    }
    // o alerta vem antes dos avisos: quem marca uma taxa já entende por que o celular vai pedir permissão
    function passoAlerta(p) {
      var a = op.alerta && op.alerta(), v = null; if (!a) return op.direto ? sair(p) : passoAvisos(p);
      por('<div class="sent-alto sent-al"><div class="sent-spot"></div><h1>Quer um alerta de taxa?</h1><p class="sent-sub">' + esc(a.frase) + ' Escolha uma taxa e eu aviso quando o dólar chegar nela.</p>' +
        '<div class="sent-t sent-t3 sent-ats">' + a.ats.map(function (x) { return '<button type="button" data-al="' + x.v + '"><small>' + esc(x.q) + '</small>' + esc(x.t) + (x.r ? '<small>' + esc(x.r) + '</small>' : '') + '</button>'; }).join('') + '</div>' +
        '<label class="sent-outro"><span class="sent-rs">R$</span><input type="text" inputmode="decimal" data-taxa="3" data-int="' + a.casas + '" maxlength="9" autocomplete="off" enterkeyhint="done" placeholder="Outra taxa" aria-label="Outra taxa" data-al-dig></label><p class="sent-nota" data-nota role="status"></p></div>' +
        '<div class="sent-pe"><button type="button" class="sent-btn" data-al-ok disabled>Anotar alerta</button><button type="button" class="sent-leve" data-al-nao>Agora não</button></div>');
      spot('focus', lado.id === 'acompanha' ? null : lado.id);
      var dig = $('[data-al-dig]'), bt = $('[data-al-ok]');
      function pintar() { cada('[data-al]', function (b) { b.classList.toggle('on', +b.dataset.al === v); b.setAttribute('aria-pressed', +b.dataset.al === v); }); bt.disabled = !(v > 0); bt.textContent = v > 0 ? 'Anotar alerta em R$ ' + a.taxa(v, 3) : 'Anotar alerta'; $('[data-nota]').textContent = ''; }
      cada('[data-al]', function (b) { b.onclick = function () { v = +b.dataset.al; dig.value = ''; pintar(); }; });
      dig.addEventListener('input', function () { setTimeout(function () { v = a.ler(dig.value) || null; pintar(); }, 0); }); // a vírgula entra sozinha antes desta leitura
      dig.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); dig.blur(); } };
      bt.onclick = function () { var er = a.validar(v); if (er) { $('[data-nota]').textContent = er; return; } a.salvar(v); ev('alerta/anotou'); passoAvisos(p, a.taxa(Math.round(v * 1000) / 1000, 3)); };
      $('[data-al-nao]').onclick = function () { ev('alerta/agora-nao'); if (op.direto) sair(p); else passoAvisos(p); };
    }
    function passoAvisos(p, taxa) {
      if (!op.avisos) return sair(p);
      por('<div class="sent-alto"><div class="sent-spot"></div><h1>' + (taxa ? 'Falta ligar os avisos' : 'Posso te avisar?') + '</h1><p class="sent-sub">' + (taxa ? 'Sem eles, o alerta de R$ ' + esc(taxa) + ' só aparece com o app aberto.' : 'Mando uma mensagem no celular, mesmo com o app fechado.') + '</p>' +
        '<ul class="sent-lista"><li><b>Seu alerta de taxa</b><span>quando o dólar chegar ao preço que você marcar</span></li><li><b>Expectativa e fechamento</b><span>a leitura da manhã e como o dólar fechou</span></li><li><b>Áudios e vídeos do Diego</b><span>quando sair um novo</span></li></ul></div>' +
        '<div class="sent-pe"><button type="button" class="sent-btn" data-av-sim>Ativar avisos</button><button type="button" class="sent-leve" data-av-nao>Agora não</button></div>');
      spot('wide');
      var sim = $('[data-av-sim]');
      sim.onclick = function () { // o pedido do celular precisa sair deste toque
        sim.disabled = true; sim.textContent = 'Ligando…'; ev('avisos/ligar');
        Promise.resolve(op.avisos.ligar()).then(function () { sair(p); }, function (er) { if (er && er.message === 'negado' && op.avisos.ajustes) negado(p); else sair(p); });
      };
      $('[data-av-nao]').onclick = function () { ev('avisos/agora-nao'); sair(p); };
    }
    // o iPhone só pergunta uma vez: quem disse não precisa ligar pelos Ajustes
    function negado(p) {
      por('<div class="sent-alto"><div class="sent-spot"></div><h1>Os avisos ficaram desligados</h1><p class="sent-sub">O iPhone só pergunta uma vez. Para ligar, abra os Ajustes, toque em Notificações e ative.</p></div>' +
        '<div class="sent-pe"><button type="button" class="sent-btn" data-aj>Abrir Ajustes</button><button type="button" class="sent-leve" data-aj-nao>Seguir sem avisos</button></div>');
      spot('neutral');
      $('[data-aj]').onclick = function () { ev('avisos/ajustes'); op.avisos.ajustes(); sair(p); };
      $('[data-aj-nao]').onclick = function () { sair(p); };
    }

    if (op.direto) {
      // "Trocar para Recebimento" e afins já abrem com o lado marcado
      if (op.alvo) lado = LADOS.filter(function (l) { return l.id === op.alvo && (!A.quem || l.quem === A.quem); })[0] || lado;
      passoLado();
    } else abertura();
    return { fechar: function () { sair(null); } };
  }
  raiz.SpotEntrada = { inicio: inicio, LADOS: LADOS };
})(window);
