// Painel do $pot: quatro abas (Agora, O que mexeu, Vem aí, Consulta).
// Só desenha. Os números chegam pela camada de dados (SpotDados) e a tela se refaz sozinha quando mudam.
(function () {
  'use strict';
  var L = SpotLogica, F = L.fmt;
  var params = new URLSearchParams(location.search);
  var EM_JANELA = params.get('modo') === 'janela';
  var EM_WEB = window.SPOT_WEB === true;   // versão do celular: o $pot fica ao lado da cotação
  // 15/12 (Diego, layout do GPT): Agora nova. Taxa grande com o $pot pequeno ao lado, Selic e Fed à direita do "Atualizado",
  // legenda embaixo do gráfico, "Entenda o movimento" com título fixo, cartões Meu dólar e Vem aí lado a lado,
  // data no topo ao lado da marca e doca Agora, Mesa, Agenda e Meu dólar. window.SPOT_AGORA = 'antigo' volta a de antes.
  var AG2 = EM_WEB && window.SPOT_AGORA !== 'antigo';
  // 20/12 (Diego aprovou a proposta "caminho B"): Agora nova em grafite. Taxa no alto, as falas do $pot que traduzem o dia
  // logo abaixo, gráfico grande com o $pot no último preço, só "ontem", + e Enviar embaixo do gráfico, e um cartão largo do
  // Meu objetivo. Dia/Semana/Mês/Ano, Selic e Fed ficam no +. localStorage spot-agora = 'v2' volta à Agora anterior.
  var AG3 = AG2 && (function () { try { return localStorage.getItem('spot-agora') !== 'v2'; } catch (e) { return true; } })();
  if (EM_WEB) {
    document.body.classList.add('em-web', 'relevo-' + (window.SPOT_RELEVO || 'forte'));
    if (AG2) document.body.classList.add('ag2');
    if (AG3) document.body.classList.add('ag3');
    // 16/12 (Diego aprovou): tela larga deitada (iPad, iPhone Duo aberto, janela larga) usa a largura toda:
    // dólar e gráfico à esquerda e cartões à direita na Agora, Seu dólar ao lado do Alerta e da Checklist,
    // dois cartões da Mesa por vez. Em pé e no celular comum nada muda. CSS em body.largo (painel.css).
    if (AG2) { var largo = function () { document.body.classList.toggle('largo', innerWidth >= 860 && innerWidth > innerHeight); }; largo(); addEventListener('resize', largo); }
    if (typeof chrome !== 'undefined' && chrome.storage) document.body.classList.add('em-ext');
    var tw = document.querySelector('.tabs-wrap'), pop = document.querySelector('.popup');
    if (tw && pop) {
      pop.appendChild(tw); tw.classList.add('doca');
      var IC = {
        // 14/12 (Diego escolheu a opção B): gráfico de área verde com o ponto de agora (barrinhas pareciam sinal de celular)
        agora: '<path d="M3 18.5 7.5 13l3.5 2.6 4.5-6.1 3.5 2.5 1.5-1.5V20.5H3z" fill="currentColor" stroke="none" opacity=".28"/><path d="M3 18.5 7.5 13l3.5 2.6 4.5-6.1 3.5 2.5L21 9" stroke-width="2.2"/><circle cx="21" cy="9" r="1.9" fill="currentColor" stroke="none"/>',
        mexeu: '<path d="M13.5 2.8 6 13.2h5.2l-1.2 8 7.7-10.6h-5.3z" />',
        vem: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M12 13.2v2.6l1.8 1.1"/>',
        consulta: '<path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
        mesa: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M7.5 13h3M12.5 13h4M7.5 16h3M12.5 16h4"/>',
        check: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="m7.5 8.6 1.4 1.4 2.4-2.6M7.5 14.6l1.4 1.4 2.4-2.6M13.5 9h3.5M13.5 15h3.5"/>',
        alertas: '<path d="M8 3.5v3M8 16v4.5"/><rect x="5.5" y="6.5" width="5" height="9.5" rx="1.2"/><path d="M16 7v3.5M16 17.5v3"/><rect x="13.5" y="10.5" width="5" height="7" rx="1.2" fill="currentColor"/>',
        meu: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="7.5" width="16.5" height="12" rx="2.5"/><path d="M20.5 11.5h-4a2 2 0 0 0 0 4h4"/><circle cx="16.6" cy="13.5" r=".6" fill="currentColor"/>'
      };
      if (nomeMeu()) IC.meu = nomeMeu().ic;
      // 15/12 (Diego): a doca nova tem Agora, Mesa, Agenda (o Vem aí volta como aba) e Meu dólar
      if (AG2) {
        var tv = document.getElementById('t-vem'); if (tv) tv.textContent = 'Agenda';
        // 15/12 (Diego): Meu dólar vira aba de verdade (antes abria a folha)
        if (!document.getElementById('t-meu')) { var tm = document.createElement('button'); tm.className = 'tab'; tm.type = 'button'; tm.id = 't-meu'; tm.setAttribute('role', 'tab'); tm.setAttribute('aria-controls', 'p-meu'); tm.setAttribute('aria-selected', 'false'); tm.tabIndex = -1; tm.textContent = nomeMeu() ? nomeMeu().aba : 'Meu dólar'; tw.querySelector('.tabbar').appendChild(tm); }
        var pc = document.getElementById('p-consulta'); if (pc && !document.getElementById('p-meu')) { var pm = document.createElement('section'); pm.className = 'pane'; pm.id = 'p-meu'; pm.setAttribute('role', 'tabpanel'); pm.setAttribute('aria-labelledby', 't-meu'); pm.hidden = true; pc.parentNode.insertBefore(pm, pc.nextSibling); }
      }
      // 08/12 (Diego): a doca fica com Agora, Mesa e Alertas. Mexeu saiu (a Mesa já tem tudo); Vem aí e Consulta
      // foram para dentro do menu do $pot. Alertas é um botão (não aba) e mostra o nome sempre, porque avisar é a ideia do app.
      ['agora', 'mexeu', 'mesa', 'check', 'vem', 'consulta', 'alertas', 'meu'].forEach(function (a) {
        var b = document.getElementById('t-' + a); if (!b) return;
        b.innerHTML = '<svg class="doca-ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[a] + '</svg><span class="doca-txt">' + b.textContent + '</span>' + (a === 'alertas' ? '<b class="cab-n" id="avisos-n" hidden></b>' : '');
      });
      var ind = document.createElement('span'); ind.className = 'doca-ind'; ind.setAttribute('aria-hidden', 'true');
      // 08/12 (Diego): a haste com o cifrão solto ficou sem refino; agora é uma moedinha verde com o $ e uma haste curta
      ind.innerHTML = '<svg class="doca-antena" viewBox="0 0 22 26" width="18" height="21"><path d="M11 19v6" stroke="#3FAF6C" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="10" r="9" fill="#2FA866"/><circle cx="11" cy="10" r="9" fill="none" stroke="#7ED29C" stroke-width="1.2" opacity=".7"/><text x="11" y="14.2" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="SpotInter,Inter,system-ui,sans-serif">$</text></svg>';
      tw.querySelector('.tabbar').appendChild(ind);
    }
    // 06/12 (proposta): topo com botões redondos. Candle = avisos de taxa (sai de dentro do $pot), ? = tour do app.
    var cab = document.querySelector('.popup-header'), comp = cab && cab.querySelector('.cab-comp'), ta = cab && cab.querySelector('.titulo-app'), da = cab && cab.querySelector('.data-app');
    if (cab && comp) {
      if (ta && da) { var sub = ta.querySelector('span'); if (sub) sub.remove(); ta.appendChild(da); }
      // 06/12 (Diego): a marca oficial da Mesa no lugar do nome escrito
      var nome = ta && ta.querySelector('b'); if (nome) nome.outerHTML = '<button type="button" class="marca-bt" data-painel aria-label="Mesa de Câmbio: seu lado, avisos, vencimentos e mais"><img class="marca-mesa" src="imagens/marca-mesa.png" alt="Mesa de Câmbio" width="98" height="34"><svg class="marca-seta" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.6l3 3 3-3"/></svg></button>';
      var mc = cab.querySelector('.marca'); if (mc) mc.style.display = 'none';
      var grupo = document.createElement('div'); grupo.className = 'cab-bts';
      // 08/12: o candle dos avisos desceu para a doca (botão Alertas); no topo ficam o tour e o compartilhar
      // 20/12 (Agora nova): no alto ficam o ? (tour) e a pílula Falar com a Mesa com a foto do Diego
      // 20/12 tarde (Diego): a tela simples para leigos sai da Agora nova ("mais uma tela vai complicar o usuário");
      // ela só continua na Agora anterior (spot-agora = 'v2')
      if (AG3) grupo.innerHTML = '<div class="spot-slot ag3-slot" id="spot-slot"></div><span class="cab-dia"></span><button type="button" class="cab-bt cab-ajuda" data-tour aria-label="Conhecer o app"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4.1"/><circle cx="12" cy="17.6" r=".6" fill="currentColor"/></svg></button><button type="button" class="cab-falar" data-quem aria-label="Falar com a Mesa"><img src="imagens/diego.jpg" alt="" width="34" height="34"></button><button type="button" class="cab-eu" data-eu aria-label="Meu perfil"></button>';
      else grupo.innerHTML = (AG2 ? '<button type="button" class="cab-tela" data-trocar-tela><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="7" height="16" rx="2"/><rect x="13.5" y="4" width="7" height="16" rx="2"/></svg><span>Tela simples</span></button>' : '') + '<button type="button" class="cab-bt" data-tour aria-label="Conhecer o app"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4.1"/><circle cx="12" cy="17.6" r=".6" fill="currentColor"/></svg></button>';
      cab.insertBefore(grupo, comp); grupo.appendChild(comp); comp.classList.add('cab-bt');
      if (AG2) setTimeout(marcarTela, 0);
    }
  }
  function moverIndicador() {
    var ind = document.querySelector('.doca-ind'), at = document.querySelector('.tab[aria-selected="true"]');
    if (ind) ind.style.opacity = at ? '' : '0'; // Vem aí e Consulta (abertas pelo $pot) não têm botão na doca
    if (!ind || !at) return;
    var tb = at.parentNode; tb.classList.add('medindo'); void tb.offsetWidth;
    ind.style.width = at.offsetWidth + 'px'; ind.style.transform = 'translateX(' + at.offsetLeft + 'px)';
    tb.classList.remove('medindo');
    ind.classList.remove('pula'); void ind.offsetWidth; ind.classList.add('pula');
    // 06/12: o nome da aba aberta cresce ao lado do ícone; mede de novo quando ele termina de abrir
    clearTimeout(moverIndicador.t); moverIndicador.t = setTimeout(function () { ind.style.width = at.offsetWidth + 'px'; ind.style.transform = 'translateX(' + at.offsetLeft + 'px)'; }, 380);
  }
  if (EM_WEB) { addEventListener('resize', moverIndicador); setTimeout(moverIndicador, 50); }
  // 06/12 (Diego): a barra flutuante não pode esconder informação. Rolando para baixo ela desce e some;
  // ao parar de rolar, rolar para cima ou chegar ao fim da página, ela volta.
  if (EM_WEB) (function () {
    var r = document.getElementById('rolagem'), ant = 0, t = null; if (!r) return;
    r.addEventListener('scroll', function () {
      var y = r.scrollTop, fim = y + r.clientHeight >= r.scrollHeight - 4;
      if (y - ant > 6 && y > 60 && !fim) document.body.classList.add('doca-some');
      else if (ant - y > 6 || fim) document.body.classList.remove('doca-some');
      ant = y; clearTimeout(t); t = setTimeout(function () { document.body.classList.remove('doca-some'); }, 1200);
    }, { passive: true });
  })();
  var VERSAO_DIEGO = params.get('versao') === 'diego' || window.SPOT_VERSAO_DIEGO === true;
  var temChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync;
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var MESES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var PAIS = { BR: 'Brasil', US: 'Estados Unidos', EU: 'Zona do euro', DE: 'Alemanha', CN: 'China' };

  var estado = { dados: null, sel: null, selEvento: null, selFato: null, aba: 'agora', novos: {}, viuMexeu: false };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  if (EM_JANELA) document.body.classList.add('em-janela');

  // ---------- ícones (SVG lineares, traço 1.9) ----------
  // 08/12 (Diego): ícones próprios ao lado de cada opção (menu do $pot e painel da marca), o mesmo ícone para a mesma função
  var ICONES = {
    novidades: '<path d="M4 7.5h10M4 12h8M4 16.5h11"/><circle cx="18.6" cy="7.2" r="2.4" fill="currentColor" stroke="none"/>',
    mexeu: '<path d="M3.5 17l5-5 3.5 3 5.5-6.5 3 2.5"/><path d="M17.5 8.5h-3.6M17.5 8.5v3.6"/>',
    mim: '<rect x="3.5" y="7" width="17" height="12" rx="2.6"/><path d="M3.5 10.5h17"/><circle cx="16.3" cy="14.7" r="1.25" fill="currentColor" stroke="none"/><path d="M6.5 7l8.5-3 1.2 3"/>',
    vem: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M12 13.2v2.6l1.8 1.1"/>',
    consulta: '<path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
    diego: '<path d="M6.5 3.5h8l3.5 3.5v13.5H6.5z"/><path d="M14.5 3.5V7H18"/><path d="M9.3 11.5h5.4M9.3 15h5.4"/>',
    vencs: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M9 15.2l2 2 4-4"/>',
    alertas: '<path d="M8 3.5v3M8 16v4.5"/><rect x="5.5" y="6.5" width="5" height="9.5" rx="1.2"/><path d="M16 7v3.5M16 17.5v3"/><rect x="13.5" y="10.5" width="5" height="7" rx="1.2" fill="currentColor"/>',
    conta: '<rect x="5" y="3" width="14" height="18" rx="2.6"/><path d="M8.2 7h7.6"/><path d="M8.6 11.4h.01M12 11.4h.01M15.4 11.4h.01M8.6 14.8h.01M12 14.8h.01M8.6 18.1h.01M12 18.1h.01M15.4 14.8v3.3"/>',
    falar: '<path d="M4 5h16v10.5H10.5L6 19.5v-4H4z"/><path d="M8 9.2h8M8 12.2h5"/>',
    perfil: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.9-3.6 3.6-5.6 7-5.6s6.1 2 7 5.6"/>',
    lado: '<path d="M4 8.5h14.5L15 5M20 15.5H5.5L9 19"/>'
  };
  function ic(d, t) { return '<svg viewBox="0 0 24 24" width="' + (t || 16) + '" height="' + (t || 16) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var I = {
    relogio: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 14),
    sobe: ic('<path d="M7 17 17 7M8 7h9v9"/>', 13),
    desce: ic('<path d="M7 7l10 10M17 8v9H8"/>', 13),
    igual: ic('<path d="M5 12h14"/>', 13),
    doc: ic('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', 16),
    externo: ic('<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>', 13),
    grafico: ic('<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>', 13),
    info: ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', 14),
    fechar: ic('<path d="M6 6l12 12M18 6 6 18"/>', 16),
    fone: ic('<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>', 13)
  };
  var PLAY = '<svg class="i-play" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6.5 4.2 15.8 10l-9.3 5.8Z" fill="currentColor"/></svg><svg class="i-pause" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="5" y="4" width="3.4" height="12" rx="1" fill="currentColor"/><rect x="11.6" y="4" width="3.4" height="12" rx="1" fill="currentColor"/></svg>';
  var ILU_MIC = '<svg class="ilu" viewBox="0 0 90 120" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="27" y="8" width="36" height="62" rx="18"/><path d="M33 22h24M33 32h24M33 42h24M33 52h24" stroke-width="1.4"/><path d="M17 50c0 17 12 30 28 30s28-13 28-30M45 80v24M30 108h30"/></svg>';
  var ILU_NOTA = '<svg class="ilu" viewBox="0 0 90 120" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="22" width="80" height="48" rx="5" transform="rotate(-12 48 46)"/><circle cx="48" cy="46" r="11" transform="rotate(-12 48 46)"/><path d="M52 40c-2-3-8-3-8 1 0 4 9 3 9 7 0 4-7 4-9 1M48 34v24" stroke-width="1.6"/><rect x="14" y="58" width="80" height="48" rx="5" transform="rotate(-12 54 82)" stroke-width="1.4"/></svg>';

  // ---------- bandeiras em SVG (3:2) ----------
  function bandeira(cod, w) {
    w = w || 22; var h = Math.round(w * 2 / 3);
    var a = '<svg class="flag" viewBox="0 0 30 20" width="' + w + '" height="' + h + '" aria-hidden="true"><clipPath id="cf' + cod + w + '"><rect width="30" height="20" rx="2.5"/></clipPath><g clip-path="url(#cf' + cod + w + ')">';
    var z = '</g></svg>';
    if (cod === 'US') {
      var s = '<rect width="30" height="20" fill="#fff"/>';
      for (var i = 0; i < 13; i += 2) s += '<rect y="' + (i * 20 / 13) + '" width="30" height="' + (20 / 13) + '" fill="#B22234"/>';
      s += '<rect width="13" height="' + (7 * 20 / 13) + '" fill="#3C3B6E"/>';
      for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) s += '<circle cx="' + (1.5 + c * 2.5 + (r % 2) * 1.2) + '" cy="' + (1.4 + r * 2.4) + '" r=".45" fill="#fff"/>';
      return a + s + z;
    }
    if (cod === 'BR') return a + '<rect width="30" height="20" fill="#009C3B"/><path d="M15 2.6 27 10 15 17.4 3 10Z" fill="#FFDF00"/><circle cx="15" cy="10" r="4.6" fill="#002776"/><path d="M10.6 9.1q4.6-1.2 8.8 2" fill="none" stroke="#fff" stroke-width=".9"/>' + z;
    if (cod === 'EU') {
      var e = '<rect width="30" height="20" fill="#003399"/>';
      for (var k = 0; k < 12; k++) { var ang = k * Math.PI / 6; e += '<circle cx="' + (15 + Math.cos(ang) * 6) + '" cy="' + (10 + Math.sin(ang) * 6) + '" r=".85" fill="#FFCC00"/>'; }
      return a + e + z;
    }
    if (cod === 'DE') return a + '<rect width="30" height="7" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#DD0000"/><rect y="13.33" width="30" height="6.67" fill="#FFCE00"/>' + z;
    if (cod === 'MUNDO') return '<svg class="flag" viewBox="0 0 30 20" width="' + w + '" height="' + h + '" aria-hidden="true"><rect width="30" height="20" rx="2.5" fill="#262A2E"/><g fill="none" stroke="#A0A6AC" stroke-width="1.1"><circle cx="15" cy="10" r="6.5"/><ellipse cx="15" cy="10" rx="2.8" ry="6.5"/><path d="M8.5 10h13M9.6 6.6h10.8M9.6 13.4h10.8"/></g></svg>';
    if (cod === 'OIL') return '<svg class="flag" viewBox="0 0 30 20" width="' + w + '" height="' + h + '" aria-hidden="true"><rect width="30" height="20" rx="2.5" fill="#262A2E"/><path d="M15 3.5c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9Z" fill="none" stroke="#A0A6AC" stroke-width="1.3"/></svg>';
    return '<svg class="flag" viewBox="0 0 30 20" width="' + w + '" height="' + h + '" aria-hidden="true"><rect width="30" height="20" rx="2.5" fill="#262A2E"/></svg>';
  }
  function parBandeiras(w) {
    return '<span class="bandeiras">' + bandeira('US', w || 26).replace('class="flag"', 'class="flag b1"') + bandeira('BR', w ? Math.round(w * .77) : 20).replace('class="flag"', 'class="flag b2"') + '</span>';
  }
  function iconePais(cod) { return cod === 'USBR' ? parBandeiras(22) : bandeira(cod, 26); }

  // ---------- utilidades ----------
  // cotação com a precisão que a fonte deu (3 ou 4 casas), sem arredondar o dado
  function cv(v) { var c = (String(v).split('.')[1] || '').length; return F.num(v, Math.min(4, Math.max(3, c))); }
  function sinal(v) { return v == null ? 'eq' : v > 0.0049 ? 'up' : v < -0.0049 ? 'dn' : 'eq'; }
  function chipVar(v) {
    var s = sinal(v);
    return '<span class="chip ' + s + '">' + (s === 'up' ? I.sobe : s === 'dn' ? I.desce : I.igual) + F.pct(v, true) + '</span>';
  }
  function horaDe(iso) { return F.hora(iso); }
  function horaNum(iso) { var p = F.partesBR(iso); return +p.hour + +p.minute / 60; }
  function dataCurta(isoData) { var p = isoData.split('-'); return p[2] + ' ' + MESES[+p[1] - 1]; }
  // 07/12 (Diego): na segunda a comparação é com sexta, não com "ontem". Vale também depois de feriado:
  // o dia de referência é o do último fechamento (fechamento.data); se for o dia anterior, é "ontem".
  var NOME_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function refDia(d) {
    d = d || estado.dados; if (!d) return refDia.padrao;
    var hoje = d._dataHoje || (d.edicao && d.edicao.data), ref = d.fechamento && d.fechamento.data;
    if (!hoje) return refDia.padrao;
    // 13/12 (auditoria): com a edição de um dia anterior ainda no ar (segunda antes da edição sair), a taxa de hoje
    // é comparada com o fechamento da própria edição (sexta), não com o fechamento que veio antes dela (quinta)
    if (d._dataHoje && d.edicao && d._dataHoje !== d.edicao.data) ref = d.edicao.data;
    var meio = function (x) { return new Date(x + 'T12:00:00-03:00'); };
    if (!ref || ref >= hoje) { var t = meio(hoje); do { t = new Date(t.getTime() - 86400000); } while (t.getUTCDay() === 0 || t.getUTCDay() === 6); ref = t.toISOString().slice(0, 10); }
    // "ontem" só quando o dia mostrado é hoje e o fechamento é do dia anterior; num dia passado (sábado mostrando sexta, card da Mesa) vai o nome do dia
    var agora = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
    if (hoje === agora && Math.round((meio(hoje) - meio(ref)) / 86400000) <= 1) return refDia.padrao;
    var nome = NOME_DIA[meio(ref).getUTCDay()];
    return { nome: nome, Nome: nome.charAt(0).toUpperCase() + nome.slice(1), sobre: 'sobre ' + nome, perto: 'perto de ' + nome, que: 'que ' + (nome === 'sábado' || nome === 'domingo' ? 'no ' : 'na ') + nome, fech: 'Fechamento de ' + nome };
  }
  refDia.padrao = { nome: 'ontem', Nome: 'Ontem', sobre: 'sobre ontem', perto: 'perto de ontem', que: 'que ontem', fech: 'Fechamento de ontem' };
  function agoraRef(d) {
    // Numa foto histórica, o "agora" é o horário da foto. Assim nada passado aparece com contagem positiva.
    return d.edicao.status === 'historical' ? new Date(d.atualizadoEm) : new Date();
  }
  function cabecalho(d) {
    var data = d._dataHoje || d.edicao.data;
    var p = data.split('-');
    var dt = new Date(data + 'T12:00:00-03:00');
    var dia = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'America/Sao_Paulo' }).format(dt);
    $('#data-curta').textContent = p[2] + ' ' + MESES[+p[1] - 1] + ' ' + p[0];
    // 15/12 (Diego): na Agora nova a data fica numa linha só ao lado da marca ("Ter, 15 dez 2026")
    $('#data-dia').textContent = AG2 ? dia.charAt(0).toUpperCase() + dia.slice(1, 3) : dia.charAt(0).toUpperCase() + dia.slice(1);
    return { dia: dia, p: p };
  }
  function blocoAviso(d) {
    var av = SpotDados.aviso(d);
    if (!av) return '';
    var erro = d._fonte && d._fonte.ok === false;
    return '<p class="aviso' + (erro ? ' erro' : '') + '">' + I.info + '<span>' + esc(av) + '</span></p>';
  }
  var QUEM_RODAPE = '<button type="button" class="quem-rodape" data-quem><img src="imagens/diego.jpg" alt="" width="34" height="34"><span>Feito por <b>Diego Cordeiro</b><small><i class="qr-m">Mesa de Câmbio · </i>falar com a Mesa</small></span></button>';
  var RODAPE = (EM_WEB ? QUEM_RODAPE : '') +
    '<p class="rodape">Conteúdo informativo. Não constitui recomendação de investimento.</p>';
  // no app a foto do Diego fica só na Consulta e no Falar com a Mesa (pedido de 04/12); 22/12: volta também ao pé do Meu objetivo
  var RODAPE_TXT = '<p class="rodape">Conteúdo informativo. Não constitui recomendação de investimento.</p>';
  var RODAPE_ABA = EM_WEB ? RODAPE_TXT : RODAPE;

  // ---------- Agora ----------
  // No app: o gráfico vira a Fita (Dia, Semana, Mês), sem os atalhos de Leitura e Dados e sem a foto no rodapé
  function legendaHTML(d) { return '<span class="leg-vista"><i></i>À vista</span><span class="leg-ontem"><i class="ontem"></i>' + refDia(d).Nome + '</span>' + (alertas().length ? '<span class="leg-aviso"><i></i>' + (alertas().length > 1 ? 'Seus avisos' : 'Seu aviso') + '</span>' : ''); }
  // 21/12 (Diego aprovou) e 22/12 (o rótulo compara com a média): "Acima da média ›" (sem "do ano", que não cabe no iPhone) ao lado de "ontem 5,659"; o toque abre o cartão pronto para enviar.
  // Usa a PTAX do último dia (EXTRA.ano), a mesma do cartão, para a tela e a imagem nunca se contradizerem.
  function leituraCaro(dia) {
    var r = window.SpotCaro && EXTRA.ano ? SpotCaro.ler(EXTRA.ano.pontos, dia, !dia) : null;
    // PTAX parada há mais de uma semana: melhor não dizer nada
    return r && (dia || Date.parse(hojeBR() + 'T12:00:00Z') - Date.parse(r.d + 'T12:00:00Z') <= 7 * 864e5) ? r : null;
  }
  function caroHTML() { var t = window.SpotCaro ? SpotCaro.rotulo(leituraCaro()) : ''; return t ? '<button type="button" data-caro aria-label="O dólar está caro ou barato? ' + t + '. Abrir em tela cheia">' + t.replace(' do ano', '') + '<em aria-hidden="true">›</em></button>' : ''; }
  function pintarCaro() { var e = $('#p-agora .ag3-caro'); if (e) e.innerHTML = caroHTML(); }
  function infoCaro(r) {
    var tit = r.recorde ? 'O ' + r.recorde + ' dólar em 3 meses' : 'O dólar está caro ou barato?', p = r.d.split('-').map(Number);
    var ap = r.recorde ? 'PTAX de ' + new Date(Date.UTC(p[0], p[1] - 1, p[2], 12)).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' }).replace('-feira', '') + ', ' + dataBR(r.d) : SpotCaro.apoio(r);
    return { data: r.d, manchete: tit, titulo: tit, numero: SpotCaro.rotulo(r), apoio: ap, leitura: r, hoje: hojeBR(),
      texto: (r.recorde ? tit + ': R$ ' + F.num(r.v, 3) + ' (PTAX de ' + dataBR(r.d) + ').' : 'O dólar está caro ou barato? ' + SpotCaro.rotulo(r) + '. ' + SpotCaro.numeros(r, hojeBR()).map(function (q) { return q[0] + ': R$ ' + F.num(q[1], 3); }).join(' · ') + ' (PTAX).') + '\n\nAcompanhe o dólar no app do $pot.' + LINKS_APP };
  }
  // 21/12 (Diego: "fica muito pequeno para ele ler ali"): o toque e o aviso abrem um Story de tela cheia, com o mesmo
  // conteúdo do cartão; a prévia de encaminhamento só aparece no "Enviar"
  function abrirCaro(dia) {
    var r = leituraCaro(dia); if (!r || !(r.recorde || r.nivel)) return false;
    conta('toque/caro-' + (r.recorde || r.nivel));
    abrirStoriesAg3(0, { caro: infoCaro(r) });
    return true;
  }
  function slideCaroAg3(info) {
    var r = info.leitura, o = r.max.d === r.d ? r.min : r.max, mil = function (v) { return 'R$ ' + F.num(Math.round(v * 1000), 0); };
    return '<div class="st-mesa st-caro' + (r.recorde ? '' : ' st-media') + '"><p class="st-eti">' + (r.recorde ? '<b>Últimos 3 meses</b>' : '<b>Dólar em reais</b> · PTAX de ' + dataBR(r.d)) + '</p><h3>' + esc(info.titulo) + '</h3>' +
      '<p class="st-caro-n">' + (r.recorde ? '<small>R$</small>' + F.num(r.v, 3) : esc(info.numero)) + '</p><p class="st-caro-a">' + esc(info.apoio) + '</p><div class="st-caro-g"></div>' +
      (!r.recorde ? '<div class="st-nums">' + SpotCaro.numeros(r, info.hoje).map(function (q) { return '<span><small>' + q[0] + '</small><b>' + F.num(q[1], 3) + '</b></span>'; }).join('') + '</div>' :
      '<div class="st-nums"><span><small>US$ 1.000 ' + (r.d === info.hoje ? 'hoje' : 'em ' + dataBR(r.d)) + '</small><b>' + mil(r.v) + '</b></span><span><small>' + (o === r.max ? 'no pico, em ' : 'no menor valor, em ') + dataBR(o.d) + '</small><b>' + mil(o.v) + '</b></span></div>') +
      '<p class="st-fonte">PTAX, Banco Central. Conteúdo informativo. Não constitui recomendação de investimento.</p></div>';
  }
  // o gráfico ocupa a altura que sobra na tela; desenhado em pontos de verdade, para a letra não encolher
  function graficoCaroAg3(r) {
    var g = document.querySelector('#ag3-st .st-caro-g'); if (!g) return;
    var w = g.clientWidth, h = g.clientHeight, s = r.serie, mn = r.min.v, mx = r.max.v, cor = r.recorde === 'menor' ? '#3DDC97' : r.recorde === 'maior' ? '#FF6B6B' : '#E9EDF2';
    var X = function (k) { return 7 + k / (s.length - 1) * (w - 18); }, Y = function (v) { return h - 30 - (v - mn) / ((mx - mn) || 1) * (h - 60); }, n1 = function (v) { return v.toFixed(1); };
    var pts = [[r.max, -13], [r.min, 25]].filter(function (q) { return q[0].d !== r.d; }).map(function (q) {
      var px = X(s.indexOf(q[0])), py = Y(q[0].v), t = F.num(q[0].v, 3) + ' em ' + dataBR(q[0].d), m = 58;
      return '<circle cx="' + n1(px) + '" cy="' + n1(py) + '" r="4.5" fill="#0E0F11" stroke="' + cor + '" stroke-width="2"/><text x="' + n1(Math.max(m, Math.min(px, w - m))) + '" y="' + n1(py + q[1]) + '" text-anchor="middle">' + t + '</text>';
    }).join('');
    // a média tracejada: é dela que o rótulo fala
    var med = '';
    if (!r.recorde) {
      var yM = Y(r.media), cx = [[r.max, -13], [r.min, 25]].map(function (q) { var m = Math.max(58, Math.min(X(s.indexOf(q[0])), w - 58)), b = Y(q[0].v) + q[1]; return [m - 58, b - 13, m + 58, b + 4]; });
      var lg = SpotCaro.lugarMedia(s.map(function (p, k) { return [X(k), Y(p.v)]; }), yM, 44, 16, cx, 4, w - 14);
      med = '<line class="st-med" x1="4" x2="' + n1(w - 8) + '" y1="' + n1(yM) + '" y2="' + n1(yM) + '" stroke="#A3A9B0" stroke-width="1.5" stroke-dasharray="4 5"/><text class="st-med-t" x="' + n1(lg.x) + '" y="' + n1(lg.y) + '">média</text>';
    }
    g.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Linha do dólar: maior ' + F.num(mx, 3) + ' em ' + dataBR(r.max.d) + ', menor ' + F.num(mn, 3) + ' em ' + dataBR(r.min.d) + (r.recorde ? '' : ', média ' + F.num(r.media, 3)) + '">' + med + '<polyline fill="none" stroke="' + cor + '" stroke-width="2.2" stroke-linejoin="round" points="' + s.map(function (p, k) { return n1(X(k)) + ',' + n1(Y(p.v)); }).join(' ') + '"/>' + pts +
      '<circle cx="' + n1(X(s.length - 1)) + '" cy="' + n1(Y(r.v)) + '" r="6.5" fill="#4F86FF"/></svg>';
  }
  // 21/12: o robô que grava historico/ano.json atrasa horas (às 19h44 a tela ainda dizia sexta). Em dia útil, depois das
  // 13h, se falta a PTAX de hoje, ela vem do Banco Central pelo servidor (/consulta), só a final, e entra na mesma lista
  var ptaxT = 0, PTAX_BC = [];
  function juntarPtax() { var a = EXTRA.ano; if (a && window.SpotCaro) a.pontos = SpotCaro.juntar(a.pontos, PTAX_BC); }
  function buscarPtax() {
    juntarPtax();
    var p = (EXTRA.ano || {}).pontos || [], hj = hojeBR(), b = new Date(Date.now() - 3 * 3600e3), sem = b.getUTCDay();
    if (!AG3 || !window.SpotCaro || !p.length || p[p.length - 1].d >= hj || !sem || sem === 6 || b.getUTCHours() < 13 || Date.now() - ptaxT < 5 * 60e3) return;
    ptaxT = Date.now();
    fetch(URL_CONSULTA, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      var n = SpotCaro.daConsulta(c); if (!n.length) return;
      PTAX_BC = n; juntarPtax(); if (estado.dados) { pintarCaro(); caroDoAviso(); }
    }, function () {});
  }
  setInterval(function () { if (document.visibilityState !== 'hidden') buscarPtax(); }, 60e3);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'hidden') buscarPtax(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-caro]')) abrirCaro(); });
  // toque no aviso do celular (?caro=AAAA-MM-DD): abre o cartão daquele dia assim que a PTAX dele chegar
  var caroPedido = /^\d{4}-\d{2}-\d{2}$/.test(params.get('caro') || '') ? params.get('caro') : null;
  function caroDoAviso() {
    if (!caroPedido || !AG3 || !estado.dados || !abrirCaro(caroPedido)) return;
    caroPedido = null; try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  function fitaHTML(d, vMin, vMax, ab) {
    var c = d.cotacao;
    // 15/12 (Diego): na Agora nova a legenda (À vista, Ontem, Seu aviso) fica embaixo do gráfico, ao lado dos botões;
    // a faixa de cima do gráfico fica só para a leitura de quando a pessoa passa o dedo
    var faixaTxt = '<span>Faixa do dia</span><b>' + (vMin != null && vMax != null ? 'R$ ' + F.num(vMin, 3) + ' a ' + F.num(vMax, 3) : 'sem dados') + '</b>';
    return '<div class="fita" data-modo="' + estado.fita + '">' +
      '<div class="fita-graf"><div class="fita-leg leg">' + (AG2 ? '' : legendaHTML(d)) + '</div><div class="fig" id="fig"><svg role="group" aria-label="Gráfico do dólar à vista. Use as setas para ir de um fato a outro."></svg></div><div class="fita-midia" id="fita-midia"></div></div>' +
      (EM_WEB ? '<div class="fita-semana' + (AG2 && estado.perAberto ? ' per-aberto' : '') + '"><span>Faixa da semana</span><b></b>' + (AG3 ? '<button type="button" class="ag4-dia" data-fita="dia">Voltar ao dia</button>' : botaoAlerta() + '<button type="button" class="graf-env" data-graf-env aria-label="Enviar o gráfico da semana">' + I_ENVIAR + '</button>') +
        // 17/12 (Diego no TestFlight: "você sumiu com o +"): Semana, Mês e Ano têm o mesmo + do Dia, que abre a faixa do período
        (AG2 && !AG3 ? '<button type="button" class="stats-dobra per-dobra" data-dobra-per aria-expanded="' + !!estado.perAberto + '" aria-label="Faixa do período: início, mínima, máxima e variação"><i aria-hidden="true"></i></button>' : '') + '</div>' +
        (AG2 ? '<div class="per-stats' + (estado.perAberto ? '' : ' recolhido') + '"></div>' : '') : '') +
      (AG3 ? '<div class="fita-faixa ag2-faixa"><div class="ag2-leg leg ag3-leg">' + (c.fechamentoAnterior ? '<span class="leg-ontem"><i class="ontem"></i>' + esc(refDia(d).nome) + ' ' + F.num(c.fechamentoAnterior, 3) + '</span>' : '') + '<span class="ag3-caro">' + caroHTML() + '</span></div></div>' + acoesAg4(c) + '<div class="ag2-stats">' :
      AG2 ? '<div class="fita-faixa ag2-faixa"><div class="ag2-leg leg">' + legendaHTML(d) + '</div><div class="ag2-bts">' + botaoAlerta() + '<button type="button" class="graf-env" data-graf-env aria-label="Enviar o gráfico do dia">' + I_ENVIAR + '</button><button type="button" class="stats-dobra" data-dobra aria-expanded="' + !!estado.statsAberto + '" aria-label="Faixa do dia, abertura, mínima e máxima"><span class="sr">' + faixaTxt + '</span><i aria-hidden="true"></i></button></div></div><div class="ag2-stats">' :
      '<div class="fita-faixa">' + (EM_WEB ? botaoAlerta() + '<button type="button" class="graf-env" data-graf-env aria-label="Enviar o gráfico do dia">' + I_ENVIAR + '</button>' : '') + '<button type="button" class="stats-dobra" data-dobra aria-expanded="' + !!estado.statsAberto + '">' + faixaTxt + '<i aria-hidden="true"></i></button>') +
      '<div class="stats' + (!estado.statsAberto ? ' recolhido' : '') + '">' +
        '<div><span>' + (ab ? horaDe(ab.em) : 'Abertura') + '</span><b>' + (ab ? F.num(ab.valor, ab.casas || 3) : '—') + '</b></div>' +
        '<div><span>Mínima</span><b>' + (vMin != null ? F.num(vMin, 4) : '—') + '</b></div>' +
        '<div><span>Máxima</span><b>' + (vMax != null ? F.num(vMax, 4) : '—') + '</b></div>' +
        '<div><span>' + refDia(d).Nome + '</span><b>' + (c.fechamentoAnterior ? F.num(c.fechamentoAnterior, 4) : '—') + '</b></div>' +
        // 10/12 (Diego): o atraso não precisa ficar à vista o tempo todo; aparece aqui, ao abrir o +
        (EM_WEB && d._viva && c.atrasoMin ? '<p class="stats-nota">Taxa com até ' + c.atrasoMin + ' min de atraso</p>' : '') +
      '</div></div>' +
      // 10/12 (Diego): no app o gráfico é a estrela e sobe para o bloco azul do topo, com Dia/Semana/Mês/Ano embaixo dele;
      // a lista e o "Feito por" ficam abaixo do bloco (renderAgora monta)
      (EM_WEB ? segFita() + '</div>' : '<div class="fita-lista" id="fita-lista"></div></div>' + RODAPE);
  }
  // 09/12 (Diego): dizer de quando é a taxa e com quanto atraso. AwesomeAPI = até 1 min (cache do serviço gratuito);
  // servidor do $pot = ponto de 5 em 5 min; sem nenhum dos dois, é o fechamento do último pregão (e não "Atualizado").
  // 10/12 (Diego): Alertas saiu da doca e fica ao lado do compartilhar, na linha da Faixa (cria o alerta olhando a taxa)
  // 22/12 (Diego, modelo dele): no pé do gráfico, o alerta escrito numa pílula amarela e, no canto, um botão só com o + e o
  // enviar. Vale para Dia, Semana, Mês e Ano. Com mais de um alerta, aparece o mais perto da taxa de agora.
  function alertaPertoAg4(cot) { var l = alertas(), k = -1; l.forEach(function (a, i) { if (k < 0 || cot && Math.abs(a.valor - cot) < Math.abs(l[k].valor - cot)) k = i; }); return k; }
  function pilulaAg4(cot) {
    var l = alertas(), k = alertaPertoAg4(cot), n = batidosHoje().length;
    return '<button type="button" class="graf-alerta ag4-al' + (l.length ? '' : ' ag4-novo') + '" data-avisos' + (k >= 0 ? ' data-al-i="' + k + '"' : '') + '><span class="ag4-ic">' + CANDLE_AG3 + '<b class="graf-n"' + (n ? '' : ' hidden') + '>' + n + '</b></span><span class="ag4-al-t">' +
      (l.length ? 'Alerta R$ ' + F.num(l[k].valor, 3) + (l.length > 1 ? '<em>+' + (l.length - 1) + '</em>' : '') : 'Anotar alerta') + '</span>' + SETA_D + '</button>';
  }
  // 22/12 (Diego, na foto): o alerta fica sozinho e centralizado; o + e o enviar foram para dentro do "?" do alto, que abre
  // uma escolha: período do gráfico, mínima e máxima com os juros, enviar o gráfico e como usar a tela.
  function acoesAg4(c) { return '<div class="ag4-acoes">' + pilulaAg4(c && c.valor) + '</div>'; }
  function maisAg4() {
    var ab = estado.statsAberto = estado.perAberto = !estado.statsAberto, st = $('#p-agora .ag2-stats .stats'), ps = $('.per-stats');
    if (st) st.classList.toggle('recolhido', !ab); if (ps) ps.classList.toggle('recolhido', !ab);
    document.body.classList.toggle('ag3-mais', ab); desenharGrafico(); colocarSpot();
  }
  var qAg4 = null;
  function fecharQAg4(volta) { if (!qAg4) return; qAg4.remove(); qAg4 = null; var b = $('.popup-header .cab-ajuda'); if (b) { b.setAttribute('aria-expanded', 'false'); if (volta) b.focus({ preventScroll: true }); } }
  function abrirQAg4(bt) {
    if (qAg4) return fecharQAg4(true); conta('toque/ag4-escolha');
    var r = bt.getBoundingClientRect(), lin = function (k, svg, t, x) { return '<button type="button" class="q4-l" ' + k + '>' + ic(svg, 20) + '<span><b>' + t + '</b>' + (x ? '<small>' + x + '</small>' : '') + '</span></button>'; };
    qAg4 = document.createElement('div'); qAg4.className = 'q4-fundo';
    // 22/12 (Diego): os períodos soltos no alto da escolha, com "Dia" marcado, não diziam que eram do gráfico. Agora cada ação
    // pergunta o período no passo seguinte, sem nada marcado
    var inicio = '<p>O que você quer ver?</p>' +
      lin('data-q4="enviar"', '<path d="M20.5 3.5L10 14M20.5 3.5L14 20.5l-4-6.5-6.5-4z"/>', 'Enviar o gráfico', 'Do dia, da semana, do mês ou do ano') +
      lin('data-q4="ver"', '<path d="M4 16.5l5-5.5 4 3.5 7-8"/><path d="M4 20.5h16"/>', 'Ver o gráfico de outro período', 'Semana, mês ou ano, aqui na tela') +
      lin('data-q4="mais"', '<path d="M5 19V9M12 19V5M19 19v-7"/>', estado.statsAberto ? 'Esconder mínima, máxima e juros' : 'Mínima, máxima e juros', estado.statsAberto ? '' : 'Abertura do dia, Selic e Fed') +
      lin('data-q4="tour"', '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.8a2.4 2.4 0 0 1 4.6.9c0 1.6-2.3 2-2.3 3.4"/><path d="M12 17v.1"/>', 'Como usar esta tela', '');
    var passo = function (env) {
      return '<div class="q4-cab"><button type="button" class="q4-volta" data-q4="volta" aria-label="Voltar">' + ic('<path d="M14.5 5.5L8 12l6.5 6.5"/>', 20) + '</button><p>' + (env ? 'Qual gráfico você quer enviar?' : 'Qual período você quer ver?') + '</p></div>' +
        [['dia', 'Hoje', 'O dia, hora a hora'], ['semana', 'Semana', 'De segunda até hoje'], ['mes', 'Mês', 'Os últimos 22 pregões'], ['ano', 'Ano', 'Os últimos 12 meses']].filter(function (o) { return env || o[0] !== estado.fita; }).map(function (o) {
          return '<button type="button" class="q4-l q4-p" ' + (env ? 'data-graf-env data-per' : 'data-fita') + '="' + o[0] + '"><span><b>' + o[1] + '</b><small>' + o[2] + '</small></span>' + SETA_D + '</button>'; }).join('');
    };
    qAg4.innerHTML = '<div class="q4" role="dialog" aria-label="O que você quer ver?">' + inicio + '</div>';
    document.body.appendChild(qAg4); bt.setAttribute('aria-expanded', 'true');
    var cx = qAg4.firstChild, w = cx.offsetWidth, x = Math.max(12, Math.min(innerWidth - 12 - w, r.right - w + 40));
    cx.style.left = x + 'px'; cx.style.top = (r.bottom + 10) + 'px'; cx.style.setProperty('--q4-bico', (r.left + r.width / 2 - x) + 'px');
    var trocar = function (h) { cx.innerHTML = h; cx.querySelector('button').focus({ preventScroll: true }); };
    qAg4.addEventListener('click', function (e) {
      var b = e.target.closest('[data-q4]'), k = b && b.dataset.q4, dentro = e.target.closest('.q4');
      if (k === 'enviar' || k === 'ver') return trocar(passo(k === 'enviar'));
      if (k === 'volta') return trocar(inicio);
      if (dentro && !k && !e.target.closest('[data-graf-env],[data-fita]')) return;
      var env = e.target.closest('[data-graf-env]');
      if (env) { perEnvio = env.dataset.per; if (!infoDoGrafico()) { // sem linha para desenhar (antes das 9h) ou sem os dados do ano
        e.stopPropagation(); env.disabled = true; env.querySelector('small').textContent = perEnvio === 'dia' ? 'Começa às 9h, com o primeiro preço' : 'Ainda não carregou. Tente de novo em instantes'; return; } }
      // o período e o enviar seguem para os toques de sempre do gráfico; a escolha fecha depois deles
      setTimeout(function () { fecharQAg4(k !== 'tour'); if (k === 'mais') { conta('toque/ag4-mais'); maisAg4(); } else if (k === 'tour') tour(); }, 0);
    });
    cx.querySelector('button').focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) { if (qAg4 && e.key === 'Escape') fecharQAg4(true); });
  // 22/12 (Diego): "pedimos o nome da pessoa e nunca usamos". No alto da Agora fica a foto que ela pôs no Perfil; sem foto,
  // nenhuma bolinha vazia: "Olá, Diego". A foto fica só neste aparelho (spot-foto), não vai para o servidor.
  function fotoEu() { try { var f = localStorage.getItem('spot-foto') || ''; return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f) ? f : ''; } catch (e) { return ''; } }
  function pintarEu() {
    var b = document.querySelector('.cab-eu'); if (!b) return; var n = nomeDaPessoa();
    if (document.body.classList.contains('ag5')) { b.className = b.className.replace(/ ?(com-foto|duas)/g, ''); b.textContent = n ? 'Olá, ' + nomeEu() : ''; b.setAttribute('aria-label', b.textContent); b.tabIndex = -1; return; }
    var f = fotoEu();
    b.classList.toggle('com-foto', !!f); b.classList.remove('duas');
    b.innerHTML = f ? '<img src="' + f + '" alt="">' : '<span>' + (n ? 'Olá, <b>' + esc(n) + '</b>' : 'Olá!') + '</span>';
    b.setAttribute('aria-label', (n ? 'Olá, ' + n + '. ' : '') + 'Abrir o seu perfil');
    // nome comprido: "Olá," em cima e o nome embaixo; passando disso, reticências
    var sp = b.firstChild; if (!f && sp.scrollWidth > b.clientWidth + 1) b.classList.add('duas');
  }
  document.addEventListener('click', function (e) {
    if (!AG3 || !e.target.closest) return;
    if (e.target.closest('[data-eu]')) { conta('toque/ag4-perfil'); folhaConta(); }
  });
  function botaoAlerta() { var n = batidosHoje().length; return '<button type="button" class="graf-env graf-alerta" data-avisos aria-label="Alertas do $pot">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.5v3M8 16v4.5"/><rect x="5.5" y="6.5" width="5" height="9.5" rx="1.2"/><path d="M16 7v3.5M16 17.5v3"/><rect x="13.5" y="10.5" width="5" height="7" rx="1.2" fill="currentColor"/></svg>' + '<b class="graf-n"' + (n ? '' : ' hidden') + '>' + n + '</b></button>'; }
  // 10/12 (Diego): "Atualizado" pequeno, colado embaixo de "Dólar à vista" e da largura do nome, para o gráfico ganhar espaço
  function ajustarAtualizado() {
    var inf = document.querySelector('#p-agora .ag-info'), at = inf && inf.querySelector('.atualizado'), nm = inf && inf.querySelector('.par b');
    if (!at || !nm || !nm.offsetWidth) return;
    var ri = inf.getBoundingClientRect(), rn = nm.getBoundingClientRect();
    at.style.marginLeft = Math.round(rn.left - ri.left) + 'px'; at.style.maxWidth = Math.round(Math.max(rn.width, 150)) + 'px';
  }
  // taxa ao vivo de hoje, no meio do pregão, sem renovar (sem conexão). 26/12 (revisão): eram 20 min com a internet caída e o
  // app ainda dizendo "Atualizado". Agora, se nenhuma fonte respondeu na última conferência (atrasoMin vazio, ver web.js),
  // bastam 2 min; se a fonte responde mas o preço não anda (mercado parado), seguem os 20 min
  function taxaParada(d) {
    var c = d && d.cotacao; if (!d || !d._viva || !c || !c.observadoEm) return false;
    var idade = Date.now() - new Date(c.observadoEm).getTime(), agoraH = horaNum(new Date().toISOString());
    // 14/12 (Diego, print das 8h41): antes das 9h a taxa quase não muda; isso não é falta de conexão
    return idade > (c.atrasoMin ? 20 : 2) * 60000 && agoraH >= 9 && agoraH < 17.5 && horaNum(c.observadoEm) < 17 && String(c.observadoEm).slice(0, 10) === new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
  }
  // "ao vivo" só com taxa de até 3 min (a fonte renova a cada minuto, mais ou menos)
  function taxaFresca(d) {
    var c = d && d.cotacao;
    return !!(d && d._viva && c && c.observadoEm && Date.now() - new Date(c.observadoEm).getTime() <= 3 * 60000);
  }
  function linhaAtualizado(d, c) {
    // 21/12 (Diego, TestFlight às 7h41: "Fechou às 17h00de 18/12, sem a de hoje" quebrava e empurrava o número):
    // na Agora nova, antes do 1º preço do dia fica curto: "Fechou sexta · 17h"
    if (AG3) { var hj0 = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10), dt0 = String(c.observadoEm || '').slice(0, 10);
      if (dt0 && dt0 !== hj0) { var nd0 = Math.round((new Date(hj0 + 'T12:00:00-03:00') - new Date(dt0 + 'T12:00:00-03:00')) / 864e5);
        // 22/12 (Diego): a data saiu do alto da tela e veio para cá, onde ela explica de quando é o preço
        return 'Fechou ' + (nd0 === 1 ? 'ontem, ' : nd0 < 7 ? NOME_DIA[new Date(dt0 + 'T12:00:00-03:00').getUTCDay()] + ', ' : '') + dt0.slice(8, 10) + '/' + dt0.slice(5, 7) + ' · ' + horaDe(c.observadoEm).replace(/h00$/, 'h'); } }
    var hjBR = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10), dtC = String(c.observadoEm || '').slice(0, 10);
    // revisão 13/12: no fim de semana (e de madrugada) a taxa ao vivo é a do fechamento do último dia útil
    if (d._viva && dtC && dtC !== hjBR) {
      var fds = [0, 6].indexOf(new Date(hjBR + 'T12:00:00-03:00').getUTCDay()) >= 0;
      return 'Fechou às ' + horaDe(c.observadoEm) + '<span class="sr">, </span><small class="atraso">de ' + (fds ? NOME_DIA[new Date(dtC + 'T12:00:00-03:00').getUTCDay()] + ', ' : '') + dtC.slice(8, 10) + '/' + dtC.slice(5, 7) + '</small>';
    }
    if (!d._viva) {
      var dt = String(c.observadoEm || '').slice(0, 10), hj = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
      // 13/12 (auditoria): no meio do pregão (hoje, antes das 17h) a taxa da edição não é fechamento
      var meioDoDia = dt === hj && horaNum(c.observadoEm) < 17, antesDas9 = horaNum(new Date().toISOString()) < 9;
      return (meioDoDia ? 'Última taxa às ' : 'Fechou às ') + horaDe(c.observadoEm) + '<span class="sr">, </span><small class="atraso">' + (dt && dt !== hj ? 'de ' + dt.slice(8, 10) + '/' + dt.slice(5, 7) + ([0, 6].indexOf(new Date(hj + 'T12:00:00-03:00').getUTCDay()) >= 0 ? '' : ', sem a de hoje') : meioDoDia ? (antesDas9 ? 'antes da abertura' : 'sem conexão') : 'última taxa recebida') + '</small>';
    }
    // 13/12 (auditoria): sem conexão no meio do pregão, a última taxa ao vivo fica, mas não como "Atualizado"
    if (taxaParada(d))
      return 'Última taxa às ' + horaDe(c.observadoEm) + '<span class="sr">, </span><small class="atraso">sem conexão</small>';
    // 14/12: antes das 9h, taxa sem renovar há mais de 20 min é normal (pré-abertura)
    if (horaNum(new Date().toISOString()) < 9 && Date.now() - new Date(c.observadoEm).getTime() > 20 * 60000)
      return 'Última taxa às ' + horaDe(c.observadoEm) + '<span class="sr">, </span><small class="atraso">antes da abertura</small>';
    return 'Atualizado às ' + horaDe(c.observadoEm) + (c.atrasoMin ? '<span class="sr">, até ' + c.atrasoMin + ' min de atraso</span>' : '');
  }
  // ---------- Agora nova (15/12, layout do GPT ajustado pelo Diego) ----------
  var SETA_D = '<svg class="ag2-seta" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg>';
  var SETA_E = '<svg class="seta-e" viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5L4 6l3.5 3.5"/></svg>';
  function maiuscula(t) { t = String(t || '').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }
  // Vem aí: o próximo evento da agenda do dia; passado o último, o primeiro do próximo dia útil,
  // tirado da linha "Quarta (16/12): ..." do texto de Fechamento do câmbio (mesma fonte que a Mesa publica)
  // Próximo dia útil tirado da linha "*Quarta (16/12):* vendas no varejo dos EUA (10h30) e fluxo cambial (14h30)." do Fechamento de hoje
  function proximoDia(d) {
    var agora = agoraRef(d), hojeISO = F.dataISO(agora.toISOString());
    var dg = d.diego && d.diego.textos || [], fe = dg.filter(function (t) { return t.tipo === 'fechamento' && (!t.publicadoEm || new Date(t.publicadoEm) <= agora) && F.dataISO(t.publicadoEm || t.criadoEm || agora.toISOString()) === hojeISO; }).slice(-1)[0];
    var m = fe && /(?:^|\n)\s*\*?\s*(segunda|terça|terca|quarta|quinta|sexta|sábado|sabado|domingo)[^(\n]*\((\d{1,2})\/(\d{1,2})\)\s*:?\*?\s*:?\s*([^\n]+)/i.exec(fe.texto || '');
    if (!m) return null;
    var ano = +hojeISO.slice(0, 4), mes = +m[3], data = (mes < +hojeISO.slice(5, 7) ? ano + 1 : ano) + '-' + ('0' + mes).slice(-2) + '-' + ('0' + m[2]).slice(-2);
    var nd = Math.round((new Date(data + 'T12:00:00-03:00') - new Date(hojeISO + 'T12:00:00-03:00')) / 864e5);
    if (nd < 1) return null;
    var itens = m[4].replace(/[*_]/g, '').replace(/\.\s*$/, '').split(/\s*;\s*|,\s+|\s+e\s+(?=[^()]*\()/).filter(Boolean).map(function (it) {
      var hr = /\((\d{1,2})h(\d{2})?\)/.exec(it);
      return { hora: hr ? hr[1] + 'h' + (hr[2] || '00') : '', nome: maiuscula(it.replace(/\s*\([^)]*\)\s*/g, ' ').trim()) };
    }).filter(function (x) { return x.nome; });
    var dia = maiuscula(m[1].toLowerCase());
    return { quando: nd === 1 ? 'Amanhã' : dia, dia: dia, data: data, itens: itens };
  }
  function vemAi(d) {
    var agora = agoraRef(d), hojeISO = F.dataISO(agora.toISOString());
    var ag = (d.agenda || []).slice().sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    var px = ag.filter(function (e) { return !e.resultado && new Date(e.em) > agora; })[0];
    if (px) {
      var nd = Math.round((new Date(F.dataISO(px.em) + 'T12:00:00-03:00') - new Date(hojeISO + 'T12:00:00-03:00')) / 864e5), pp = F.partesBR(px.em);
      var mais = ag.filter(function (e) { return e !== px && !e.resultado && F.dataISO(e.em) === F.dataISO(px.em) && new Date(e.em) > agora; }).length;
      return { quando: nd === 0 ? 'Hoje' : nd === 1 ? 'Amanhã' : maiuscula(pp.weekday.replace('-feira', '')), hora: horaDe(px.em), nome: semEmoji(px.nomeCurto || px.titulo), mais: mais, pais: px.pais, data: F.dataISO(px.em) };
    }
    var pr = proximoDia(d);
    if (pr && pr.itens.length) return { quando: pr.quando, hora: pr.itens[0].hora, nome: pr.itens[0].nome, mais: pr.itens.length - 1, data: pr.data };
    return null;
  }
  // 16/12 Ideia 3 (referência Strava Progresso): número grande e unidade pequena ("US$ 250 mil" → US$ e mil menores),
  // para o olho ler o número primeiro. Recebe texto puro; devolve HTML já escapado
  // 22/12 (base visual): "R$" nunca fica numa linha e o número na outra. Só mexe no texto, nunca dentro de uma etiqueta
  function semQuebra(h) { return String(h).replace(/(<[^>]*>)|((?:US|R)\$ [\d.,]*\d)/g, function (m, tag, v) { return tag || '<span class="nq">' + v + '</span>'; }); }
  function numUn(txt) {
    var m = /^([+−-]?\s?)(US\$|R\$|€|£)?\s?([\d.,]+)\s?(mil|mi|bi|%|p\.p\.)?(.*)$/.exec(String(txt || ''));
    if (!m || m[5]) return esc(txt);
    return esc(m[1]) + (m[2] ? '<span class="un un-a">' + esc(m[2]) + ' </span>' : '') + esc(m[3]) + (m[4] ? '<span class="un un-d">' + (m[4] === '%' ? '' : ' ') + esc(m[4]) + '</span>' : '');
  }
  function cartaoMeu(d) {
    var p = contaDoTopo(), c = d && d.cotacao, cot = c && c.valor != null ? c.valor : null;
    if (!p || !p.valor || cot == null)
      return '<button type="button" class="ag2-card ag2-meu" data-meu><span class="ag2-rot">' + rotMeu() + SETA_D + '</span><b class="ag2-val ag2-conv">Anotar valor</b><small>' + (nomeDaPessoa() ? esc(nomeDaPessoa()) + ', veja' : 'Veja') + ' quanto custa hoje</small></button>';
    var cc = contaDe(p, cot), df = p.cotAnotada ? difDe(p, cot, p.cotAnotada) : null;
    // variação num selo colorido (cor do bolso) e o "desde" apagado ao lado, como o selo do Strava
    var dif = df && Math.abs(df.v) >= 1 && p.em ? '<small class="ag2-dif"><i class="selo-var c-' + df.cls + '">' + (df.v > 0 ? '▲ ' : '▼ ') + df.txt.replace(/ a (mais|menos)$/, '') + '</i><span class="ag2-desde">desde ' + quandoAnotou(p.em) + '</span></small>' : '<small>' + esc(valorTxt(p)) + ' ' + cc.verbo + ' hoje</small>';
    var de = p.venc ? ' de ' + p.venc.slice(8, 10) + '/' + p.venc.slice(5, 7) : '';
    return '<button type="button" class="ag2-card ag2-meu" data-meu aria-label="' + esc(titMeu()) + ': ' + esc((nomeDaPessoa() ? nomeDaPessoa() + ', seus ' : 'Seus ') + valorTxt(p) + de + ' ' + cc.verbo + ' hoje ' + cc.txt) + (df ? ', ' + esc(df.txt) + ' desde ' + esc(quandoAnotou(p.em)) : '') + '"><span class="ag2-rot">' + icRot('meu') + 'Meu dólar' + SETA_D + '</span><b class="ag2-val">' + numUn(valorTxt(p)) + '</b><small class="ag2-hoje">' + cc.txt + ' hoje</small>' + (df && Math.abs(df.v) >= 1 && p.em ? dif : '') + '</button>';
    // 16/12 (Diego): o valor da conta (em dólar) é o que a pessoa reconhece: vem grande; o valor em reais e a diferença embaixo
  }
  // 16/12 (Diego, referência Strava Eventos): folhinha de data (mês, dia, dia da semana) como âncora do olho.
  // Aparece uma vez por dia, nunca em cada item (regra de não repetir a data)
  var MES_CURTO = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  var SEM_CURTO = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  // Hoje a folhinha não repete a data do alto: diz HOJE e a hora
  function folhaData(iso, cls, horaHoje) {
    var dt = new Date(iso + 'T12:00:00-03:00');
    if (horaHoje) return '<span class="fdata fdata-hoje' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><small>HOJE</small><b>' + esc(horaHoje) + '</b></span>';
    return '<span class="fdata' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><small>' + MES_CURTO[+iso.slice(5, 7) - 1] + '</small><b>' + (+iso.slice(8, 10)) + '</b><small>' + SEM_CURTO[dt.getUTCDay()] + '</small></span>';
  }
  function cartaoVem(d) {
    var v = vemAi(d);
    if (!v) return '<button type="button" class="ag2-card ag2-vem" data-vem-ir><span class="ag2-rot">' + icRot('vem') + 'Vem aí' + SETA_D + '</span><b class="ag2-val ag2-conv">Ver agenda</b><small>A do próximo dia sai cedo</small></button>';
    return '<button type="button" class="ag2-card ag2-vem" data-vem-ir aria-label="Vem aí: ' + esc(v.quando + (v.hora ? ', ' + v.hora : '') + ', ' + v.nome) + '"><span class="ag2-rot">' + icRot('vem') + 'Vem aí' + SETA_D + '</span><span class="ag2-vem-c">' + (v.data ? folhaData(v.data, 'fdata-p', v.quando === 'Hoje' && v.hora) : '') + '<span class="ag2-vem-t">' + (v.quando === 'Hoje' || !v.hora ? '' : '<b class="ag2-val ag2-vem-h">' + esc(v.hora) + '</b>') + '<small class="ag2-nome">' + esc(v.nome) + (v.mais ? '<i> +' + v.mais + '</i>' : '') + '</small></span></span></button>';
  }
  function jurosHTML() { var JR = jurosAtuais(); return '<span class="ag2-juros" title="' + esc(JR.titulo) + '"><span><small>Selic</small><b>' + JR.selic + '</b></span><span><small>Fed</small><b>' + JR.fed + '</b></span></span>'; }
  // 15/12 (Diego): com o mercado fechado a Agora não fica atualizando sozinha a cada abertura. O $pot fica parado no topo e o
  // "Entenda o movimento" oferece o resumo do último pregão; só ao tocar a conversa roda, os fatos acendem no gráfico um a um
  // e o $pot volta a descer até a fala, como no pregão.
  function mercadoParado(d) { return AG2 && /^(depois|fimdesemana|feriado)$/.test(momentoDoDia(d)); }
  function pregaoParado(d) { return mercadoParado(d) && !estado.verPregao; }
  function entendaParado(d) {
    var fds = momentoDoDia(d) !== 'depois', c = d.cotacao || {}, v = L.variacao(c);
    var quando = fds ? 'Último pregão · ' + diaLongo(hojeData(d)) : 'Fechamento do câmbio';
    return '<button type="button" class="ag2-pregao" data-ver-pregao><span><small>' + esc(quando) + '</small><b>Veja o resumo do último pregão</b>' +
      (c.valor != null && v != null ? '<em>Dólar fechou ' + (v > 0.005 ? 'em alta de ' + F.pct(v) : v < -0.005 ? 'em queda de ' + F.pct(-v) : 'estável') + ', a R$ ' + F.num(c.valor, d._viva ? 4 : (c.casas || 3)) + '</em>' : '') + '</span>' + SETA_D + '</button>';
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-ver-pregao]')) return;
    e.stopPropagation(); conta('toque/ver-pregao');
    // revê o dia do começo: a conversa esquece o que já disse e os fatos acendem conforme o $pot fala
    estado.verPregao = true; estado.acesos = {};
    try { localStorage.removeItem('spot-conversa'); } catch (x) {}
    if (conversa) { conversa.pausar(true); conversa = null; }
    document.body.classList.add('ag2-revendo');
    ultimaChave = null; if (estado.dados) render(estado.dados);
  }, true);
  // 16/12 (Diego): "o título parece parte do texto". Técnica: rótulo de seção (eyebrow) em caixa alta pequena,
  // espaçada, com o ícone da aba em verde. O conteúdo fica grande embaixo; o rótulo nunca compete com ele.
  var ROT_IC = {
    entenda: '<path d="M3 18.5 7.5 13l3.5 2.6 4.5-6.1 3.5 2.5L21 9"/><circle cx="21" cy="9" r="1.6" fill="currentColor" stroke="none"/>',
    meu: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="7.5" width="16.5" height="12" rx="2.5"/><path d="M20.5 11.5h-4a2 2 0 0 0 0 4h4"/>',
    vem: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
  };
  function icRot(k) { return '<svg class="ag2-ric" viewBox="0 0 24 24" aria-hidden="true">' + ROT_IC[k] + '</svg>'; }
  // 18/12 (Diego, desenho do GPT): "Tela simples" para quem é leigo. Três cartões: quanto está o dólar, quanto vale o MEU
  // dólar (com o alerta de preço) e por que mexeu, com o áudio do Diego. Sem gráfico, sem Selic/Fed. O botão do topo troca
  // entre a tela simples e a completa; a escolha fica guardada no aparelho (spot-tela)
  // 18/12 (Diego): "Meu dólar" com carteira e um valor grande em reais pode parecer saldo. Prévia com dois nomes para ele
  // escolher: Meu objetivo (aba Objetivo, ícone de alvo; padrão) ou Minha simulação (aba Simular, calculadora).
  // spot-nome-meu = objetivo | simulacao | dolar (volta ao nome antigo)
  function nomeMeu() {
    var k; try { k = localStorage.getItem('spot-nome-meu'); } catch (e) {}
    if (k === 'dolar') return null;
    if (k === 'simulacao') return { aba: 'Simular', tit: 'Minha simulação', ic: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><rect x="8" y="6" width="8" height="3.5" rx=".8"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>' };
    return { aba: 'Objetivo', tit: 'Meu objetivo', ic: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>' };
  }
  function telaSimples() { try { return AG2 && !AG3 && localStorage.getItem('spot-tela') === 'simples'; } catch (e) { return false; } }
  var IC_LAPIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';
  var IC_ALVO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.5v3M8 16v4.5"/><rect x="5.5" y="6.5" width="5" height="9.5" rx="1.2"/><path d="M16 7v3.5M16 17.5v3"/><rect x="13.5" y="10.5" width="5" height="7" rx="1.2" fill="currentColor"/></svg>'; // 18/12 (Diego): o candle amarelo dos alertas, como no resto do app // sino: o alvo ficou para o Objetivo
  var IC_INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none"/></svg>';
  var IC_TIPO = {
    viagem: '<path d="M10.5 13.5 4 11l1.5-1.5 7 1L16.8 6c.9-.9 2.4-1.1 3.1-.4.7.7.5 2.2-.4 3.1L15 13l1 7-1.5 1.5-2.5-6.5-3.5 3.3V21l-1.5-1.5L6 16.5l-3-1.5L4.5 13.5H7z"/>',
    pagar: '<path d="M12 19V5M6 11l6-6 6 6"/>', receber: '<path d="M12 5v14M6 13l6 6 6-6"/>'
  };
  // 18/12 (Diego, TestFlight): o título da aba e da lista de contas segue o nome escolhido (Meu objetivo)
  function titMeu() { var n = nomeMeu(); return n ? n.tit : 'Meu dólar'; }
  function rotMeu() { var n = nomeMeu(); return n ? '<svg class="ag2-ric" viewBox="0 0 24 24" aria-hidden="true">' + n.ic + '</svg>' + n.tit : icRot('meu') + 'Meu dólar'; }
  // a conta vencida mais recente, até 30 dias depois do vencimento
  function contaVencida() { var hoje = hojeBR(); return vencs().filter(function (v) { return v && v.valor && v.data && v.data < hoje && diasAte(v.data) >= -30; }).pop() || null; }
  function cartaoMeuSimples(d) {
    var p = contaDoTopo(), c = d.cotacao, cot = c && c.valor != null ? c.valor : null;
    // 19/12 (Diego): conta que venceu (sem outra pela frente) não volta calada para "Anotar valor": o quadro diz que venceu
    var venc = (!p || !p.valor) && cot != null ? contaVencida() : null;
    if (venc)
      return '<section class="as-card as-meu as-vazio as-venceu"><div class="as-rot">' + rotMeu() + '</div>' +
        '<p class="as-perg">Sua conta venceu em ' + esc(dataBR(venc.data)) + '</p><p class="as-venc-q">' + esc(nomeFluxo(venc)) + ' · ' + esc(valorTxt(venc)) + '</p><p class="as-leve">Ela continua salva no seu objetivo.</p>' +
        '<button type="button" class="as-bt as-bt-verde" data-meu>Anotar a próxima conta</button></section>';
    if (!p || !p.valor || cot == null)
      return '<section class="as-card as-meu as-vazio"><div class="as-rot">' + rotMeu() + '</div>' +
        '<p class="as-perg">Quanto vai custar o seu dólar?</p><p class="as-leve">Anote o valor da viagem, do pagamento ou do recebimento e veja a conta todo dia.</p>' +
        '<button type="button" class="as-bt as-bt-verde" data-meu>Anotar valor</button></section>';
    var v0 = p.origem === 'venc' ? vencs().filter(function (x) { return x.id === p.id; })[0] : null;
    var tipo = v0 ? tipoFluxo(v0) : p.lado === 'recebe' ? 'receber' : 'pagar';
    var cc = contaDe(p, cot), df = p.cotAnotada ? difDe(p, cot, p.cotAnotada) : null;
    var total = emBRL(p) ? 'US$ ' + F.num(cc.total, cc.total < 1e5 ? 2 : 0) : 'R$ ' + F.num(cc.total, cc.total < 1e5 ? 2 : 0);
    var origem = (emBRL(p) ? 'R$ ' : 'US$ ') + F.num(p.valor, 0);
    var al = alertas()[0];
    var alLinha = al ? '<span class="as-al-v"><small>' + (al.dir === 'abaixo' ? 'Abaixo de' : 'Acima de') + '</small>' + esc('R$ ' + F.num(al.valor != null ? al.valor : al.taxa, 2)) + '</span><span class="as-al-a">Ver' + SETA_D + '</span>' : '<span class="as-al-a">Criar' + SETA_D + '</span>';
    // 18/12 (Diego): reais grande no alto, o dólar anotado no meio e, embaixo, quanto mudou em reais (mais barato/mais caro)
    var difTxt = '';
    // 19/12 (Diego: "você sumiu com a variação do desde"): a linha fica sempre. Anotada há pouco (ou com o mercado
    // fechado), a diferença é zero e a linha diz isso, em vez de sumir
    if (df && Math.abs(df.v) < 1 && p.em) {
      difTxt = '<div class="as-dif"><i class="selo-var c-neutro">' + F.pct(Math.abs((cot / p.cotAnotada - 1) * 100)) + '</i><span><b>' + (emBRL(p) ? 'US$' : 'R$') + ' 0</b> sem mudança desde ' + esc(quandoAnotou(p.em)) + '</span>' +
        '<button type="button" class="as-anot-i" data-as-anot="' + esc(F.num(p.cotAnotada, 3)) + '" data-as-anot-q="' + esc(quandoAnotou(p.em)) + '" aria-label="Ver a taxa de quando você anotou">' + IC_INFO + '</button></div>';
    } else if (df && p.em) {
      var quanto = df.txt.replace(/ a (mais|menos)$/, ''), rec = p.lado === 'recebe';
      var palavra = emBRL(p) ? (df.v > 0 ? 'a mais' : 'a menos') : rec ? (df.v > 0 ? 'a mais' : 'a menos') : (df.v > 0 ? 'mais caro' : 'mais barato');
      // 18/12 (Diego): o selo mostra a variação do dólar em % desde que a pessoa anotou, na cor do bolso dela
      // (quem compra: alta vermelha, queda verde; quem recebe, o contrário), e ao lado quanto isso dá em reais
      var pct = (cot / p.cotAnotada - 1) * 100, cl = corBolso(p, cot - p.cotAnotada) === 'bom' ? 'dn' : 'up';
      difTxt = '<div class="as-dif"><i class="selo-var c-' + cl + '">' + (pct > 0 ? '▲ ' : '▼ ') + F.pct(Math.abs(pct)) + '</i><span><b class="c-' + cl + '">' + esc(quanto) + '</b> ' + palavra + ' desde ' + esc(quandoAnotou(p.em)) + '</span>' +
        // 18/12 noite (Diego): ⓘ sem texto ao lado da data; ao tocar, mostra a taxa do dia em que a pessoa anotou
        '<button type="button" class="as-anot-i" data-as-anot="' + esc(F.num(p.cotAnotada, 3)) + '" data-as-anot-q="' + esc(quandoAnotou(p.em)) + '" aria-label="Ver a taxa de quando você anotou">' + IC_INFO + '</button></div>';
    }
    // 18/12 (Diego): o contorno do cartão segue o bolso: vermelho quando o dólar anda contra a pessoa, verde a favor
    var bolso = p.cotAnotada && cot !== p.cotAnotada ? (corBolso(p, cot - p.cotAnotada) === 'bom' ? ' bolso-bom' : ' bolso-ruim') : '';
    // 18/12 noite (desenho do GPT, Diego): finalidade escolhida embaixo do título; dólar anotado à esquerda e a estimativa em reais à direita
    return '<section class="as-card as-meu as-meu2' + bolso + '"><div class="as-meu2-h"><div class="as-rot">' + rotMeu() + '</div>' + finalidadeHTML(tipo, p.id) + '</div>' +
      '<div class="as-meio2"><span class="as-origem">' + esc(origem) + '</span>' +
      '<div class="as-est"><b class="as-total">' + esc(total) + '</b><button type="button" class="as-est-i" data-as-info>Valor estimado' + IC_INFO + '</button></div></div>' + difTxt +
      '<button type="button" class="as-alerta" data-mu-alerta><span class="as-al-ic">' + IC_ALVO + '</span><span class="as-al-t">Alerta de preço</span>' + alLinha + '</button></section>';
  }
  // 18/12 (Diego): o Entenda leva as frases do último "Por que o dólar subiu/caiu" do dia (Lá fora / Aqui), para o leigo
  // ler o motivo sem abrir nada. Sem esse texto, fica só a frase da variação
  function motivosDoDia(d) {
    var t = textosDoDia(hojeData(d)).filter(function (x) { return /POR QUE O D[ÓO]LAR/i.test(x.texto || ''); }).pop();
    if (!t) return [];
    var out = []; out.texto = t;
    String(t.texto).split('\n').forEach(function (l) {
      var m = /^\s*[•\-]\s*\*([^*:]+):\*\s*(.+)$/.exec(l); if (!m || out.length >= 2) return;
      var r = m[1].trim(), rot = /exterior/i.test(r) ? 'Lá fora' : /brasil/i.test(r) ? 'Aqui' : r;
      var tx = m[2].replace(/\*/g, '').trim(); out.push({ rot: rot, txt: tx.charAt(0).toUpperCase() + tx.slice(1) });
    });
    return out;
  }
  // 18/12 noite (Diego, TestFlight): o Entenda da tela simples passa o MESMO texto que o $pot fala na tela do gráfico
  // (mesmo roteiro: último dado, como foi o dia, o que espera, próximo dado). Os motivos do dia (Lá fora/Aqui) vêm depois.
  function falasEntenda(d) {
    if (!CONVERSA) return [];
    var r = []; try { r = CONVERSA.roteiro(ctxConversa(d, {})) || []; } catch (e) { return []; }
    var ordem = [/^ult:/, /^resumo$/, /^pend:/, /^prox:/, /^abre$/], out = [];
    ordem.forEach(function (re) { r.forEach(function (f) { if (re.test(f.id) && out.indexOf(f) < 0) out.push(f); }); });
    return out.slice(0, 1); // 18/12 noite (desenho do GPT, Diego): uma notícia resumida
  }
  function motivosHTML(d) {
    var fs = falasEntenda(d), ms = fs.length ? [] : motivosDoDia(d); if (!fs.length && !ms.length) return '';
    return '<ul class="as-motivos">' + fs.map(function (f) { return '<li class="as-fala"><b class="as-m-r">' + esc(f.rot) + '</b>' + f.html + '</li>'; }).join('') +
      ms.map(function (m) { return '<li><b>' + esc(m.rot) + '</b>' + esc(m.txt) + '</li>'; }).join('') + '</ul>';
  }
  // 18/12 (Diego): "Dólar em queda" com o triângulo verde para baixo; em alta, vermelho para cima; de lado, um traço
  function triTit(sg) {
    var d = sg === 'up' ? 'M10 3.5 17.5 16h-15z' : sg === 'dn' ? 'M2.5 4h15L10 16.5z' : '';
    return '<svg class="as-tri c-' + sg + '" viewBox="0 0 20 20" aria-hidden="true">' + (d ? '<path d="' + d + '"/>' : '<rect x="3" y="8.5" width="14" height="3" rx="1.5"/>') + '</svg>';
  }
  // 18/12 (Diego): "o mascote continua se movimentando para o quadro Entenda assim que sai uma notícia". Com um "Por que"
  // que a pessoa ainda não viu, o $pot desce do cartão do dólar para o Entenda (e o cartão sobe em relevo). Ao tocar no
  // Entenda, em Por que mexeu ou no áudio, fica visto e ele volta para o alto.
  function idMotivo(d) { var t = motivosDoDia(d).texto; return t ? String(t.id || t.publicadoEm || t.criadoEm || t.titulo) : ''; }
  function motivoNovo(d) { var id = idMotivo(d); if (!id) return false; try { return localStorage.getItem('spot-simples-visto') !== id; } catch (e) { return false; } }
  document.addEventListener('click', function (e) {
    if (!telaSimples() || !estado.dados || !e.target.closest || !e.target.closest('.as-entenda')) return;
    var id = idMotivo(estado.dados); if (!id || !motivoNovo(estado.dados)) return;
    try { localStorage.setItem('spot-simples-visto', id); } catch (x) {}
    setTimeout(function () { if (telaSimples() && estado.aba === 'agora') { ultimaChave = null; render(estado.dados); } }, 350);
  }, true);
  function cartaoEntendaSimples(d) {
    var c = d.cotacao || {}, v = L.variacao(c), sg = sinal(v), fechado = mercadoParado(d);
    var lado = v == null || Math.abs(v) < 0.30;
    var tit = v == null ? 'Dólar sem negócio agora.' : lado ? 'Dólar de lado.' : sg === 'up' ? 'Dólar em alta.' : 'Dólar em queda.';
    var mx = v == null ? '' : F.pct(Math.abs(v)) + (sg === 'up' ? ' mais caro ' : ' mais barato ') + refDia(d).que + '.';
    var sub = v == null ? '' : lado ? (fechado ? 'Fechou quase igual a ' : 'Quase igual a ') + refDia(d).nome + '.' : (fechado ? 'Fechou ' : '') + mx;
    var au = midiaDoDia(hojeData(d)).filter(function (m) { return m.tipo === 'audio'; }).pop();
    var btAudio = au ? '<button type="button" class="as-bt as-audio" data-midia="' + esc(au.id) + '"><span class="as-au-fundo" aria-hidden="true"></span><span class="as-au-play" aria-hidden="true"><i class="ma-play"></i></span><span class="as-au-t"><b>Áudio</b><small>' + esc(au.dur || 'Áudio') + '</small></span></button>' : '';
    var ms = motivosDoDia(d), tx = ms.texto, em = tx && (tx.publicadoEm || tx.criadoEm || tx.em);
    var quando = em ? dataCurta(F.dataISO(em)) + ' · ' + horaDe(em) : (c.observadoEm ? dataCurta(F.dataISO(c.observadoEm)) + ' · ' + horaDe(c.observadoEm) : '');
    var novo = motivoNovo(d);
    return '<section class="as-card as-entenda' + (novo ? ' as-novo' : '') + '"><div class="as-ent-txt"><div class="as-rot">' + icRot('entenda') + 'Entenda o movimento</div>' +
      (quando ? '<small class="as-quando">Atualizado ' + esc(quando) + '</small>' : '') + (novo ? '<div class="spot-slot as-spot" id="spot-slot"></div>' : '') +
      '<p class="as-tit">' + triTit(v == null || lado ? 'eq' : sg) + esc(tit) + '</p>' + (sub ? '<p class="as-leve">' + esc(sub) + '</p>' : '') + motivosHTML(d) + '</div>' +
      '<div class="as-bts' + (au ? '' : ' so-um') + '"><button type="button" class="as-bt as-pq" data-fatos-ir>Por que mexeu?' + SETA_D + '</button>' + btAudio + '</div></section>';
  }
  // 18/12 noite (desenho do GPT aprovado pelo Diego): o selo diz de quando é a variação ("no dia" = sobre o fechamento de ontem)
  function periodoVar(d) { var r = refDia(d); return r.nome === 'ontem' ? 'no dia' : 'desde ' + r.nome; }
  // o que a pessoa escolheu (Pagamento, Recebimento, Viagem); a seta abre a outra opção, que leva ao caminho de trocar o lado
  function outrasContas(id) { var hoje = hojeBR(); return vencs().filter(function (x) { return x && x.valor && x.id !== id && (!x.data || x.data >= hoje); }); }
  function finalidadeHTML(tipo, id) {
    var f = TIPOS_FLUXO[tipo] || TIPOS_FLUXO.pagar;
    return '<button type="button" class="as-fin" data-as-fin="' + esc(tipo) + '" data-as-conta="' + esc(id || '') + '" aria-haspopup="true" aria-label="Finalidade: ' + esc(f.nome) + '. Trocar">' + esc(f.nome) +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg></button>';
  }
  function renderAgoraSimples(d) {
    var c = d.cotacao, v = L.variacao(c), sg = sinal(v), tem = c && c.valor != null;
    document.body.classList.remove('ag2-parado', 'ag2-revendo');
    var seta = sg === 'up' ? '<path class="tri" d="M10 4.5 16.5 15h-13z"/>' : sg === 'dn' ? '<path class="tri" d="M3.5 5h13L10 15.5z"/>' : '<path d="M4 10h12"/>';
    var dolar = '<section class="as-card as-dolar">' + (motivoNovo(d) ? '' : '<div class="spot-slot as-spot" id="spot-slot"></div>') + '<div class="par">' + parBandeiras(20) + '<b>' + esc(c.nome || 'Dólar à vista') + '</b></div>' +
      (tem ? '<div class="ag2-preco as-preco' + ((d._viva ? 4 : (c.casas || 3)) > 3 ? ' c4' : '') + '"><span class="rs">R$</span><b>' + F.num(c.valor, d._viva ? 4 : (c.casas || 3)) + '</b>' + (v != null ? '<span class="ag2-var selo-var as-var2 c-' + sg + '"><span class="as-var-n"><svg viewBox="0 0 20 20">' + seta + '</svg>' + (sg === 'eq' ? F.pct(v, true) : F.pct(Math.abs(v))) + '</span><small>' + esc(periodoVar(d)) + '</small></span>' : '') + '</div>' +
        '' : '<div class="ag2-preco indisp">Dado indisponível</div>') + (tem ? '<div class="atualizado' + (d._viva ? '' : ' parado') + '"><i aria-hidden="true"></i>' + linhaAtualizado(d, c) + '</div>' : '') + fotoEuHTML() + '</section>';
    $('#p-agora').innerHTML = blocoAviso(d) + '<div class="as-tela">' + dolar + cartaoMeuSimples(d) + cartaoEntendaSimples(d) +
      '<button type="button" class="as-card as-quem" data-quem><img src="imagens/diego.jpg" alt="" width="40" height="40"><span class="as-quem-t"><b>Diego Cordeiro</b><small>Assessor de câmbio da Mesa</small></span><span class="as-quem-bt">Falar' + SETA_D + '</span></button>' +
      RODAPE_TXT + '</div>';
    if (conversa) { conversa.pausar(true); conversa = null; }
    try { figuraMeu(true); } catch (e) {}
    caberSimples(); setTimeout(caberSimples, 400); if (document.fonts && document.fonts.ready) document.fonts.ready.then(caberSimples);
    vigiarSimples();
    estado.relogioBase = Date.now(); colocarSpot(); tictac();
    if (spot) try { antenaWeb(d, spot.decisao()); } catch (e) {}
  }
  // 18/12 (Diego): a pessoa pode pôr a foto dela, pequena, só na tela simples. Fica só no aparelho (localStorage spot-foto).
  function fotoEu() { try { return localStorage.getItem('spot-foto') || ''; } catch (e) { return ''; } }
  // 18/12 (Diego): o nome embaixo da foto. Primeiro nome do cadastro (spot-nome); sem ele, o apelido do perfil
  function nomeEu() {
    var n = ''; try { n = (localStorage.getItem('spot-nome') || '').trim().split(/\s+/)[0] || ''; } catch (e) {}
    if (n) return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
    try { return nomeDaPessoa(); } catch (e) { return ''; }
  }
  function fotoEuHTML() {
    var f = fotoEu();
    return '<button type="button" class="as-eu' + (f ? ' tem' : '') + '" data-as-foto aria-label="' + (f ? 'Trocar a sua foto' : 'Colocar a sua foto') + '">' +
      '<span class="as-eu-f">' + (f ? '<img src="' + esc(f) + '" alt="">' : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="3.6"/><path d="M5.5 19.2c1.3-3.2 3.7-4.8 6.5-4.8s5.2 1.6 6.5 4.8"/></svg><i>+</i>') + '</span>' +
      (nomeEu() ? '<span class="as-eu-n">' + esc(nomeEu()) + '</span>' : '') + '</button>';
  }
  function escolherFotoEu() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var arq = inp.files && inp.files[0]; if (!arq) return;
      var img = new Image(), url = URL.createObjectURL(arq);
      img.onload = function () {
        var t = 160, cv = document.createElement('canvas'); cv.width = cv.height = t;
        var lado = Math.min(img.width, img.height), sx = (img.width - lado) / 2, sy = (img.height - lado) / 2;
        cv.getContext('2d').drawImage(img, sx, sy, lado, lado, 0, 0, t, t); URL.revokeObjectURL(url);
        try { localStorage.setItem('spot-foto', cv.toDataURL('image/jpeg', .85)); } catch (e) {}
        conta('toque/foto-eu'); ultimaChave = null; if (estado.dados) render(estado.dados);
      };
      img.src = url;
    };
    inp.click();
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-as-foto]')) { e.stopPropagation(); escolherFotoEu(); } }, true);
  // 18/12 (Diego): "tudo cabe na mesma tela, sem rolar". Se não couber entre o topo e a barra de baixo, sai primeiro a frase
  // da variação (o número já está no alto), depois a frase de "Aqui", depois a de "Lá fora". O resto encolhe pelo CSS (.aperta)
  // 18/12 noite (Diego): "Evite incluir textos muito longos. Mas também não muito curtos. Priorizar manter tudo na mesma tela".
  // A fala do $pot entra em frases inteiras (sem "…" no meio), no máximo FALA_MAX letras; se não couber, perde frases do fim,
  // mas fica com pelo menos a primeira. Antes era -webkit-line-clamp, que o Safari do iPhone ignora com o rótulo em bloco.
  var CORTES = ['sem-sub', 'sem-m2', 'aperta', 'vazio1', 'curta', 'curta2', 'aperta2', 'sem-m1', 'aperta3', 'vazio2'], FALA_MAX = 170;
  function frasesDe(txt) { return (String(txt).replace(/\s+/g, ' ').trim().match(/[^.!?]+(?:[.!?]+|$)(?:\s+|$)/g) || []).map(function (x) { return x.trim(); }).filter(Boolean); }
  function falaEm(li, n) { // deixa só as n primeiras frases (n = null: a fala inteira, até FALA_MAX)
    if (li.dataset.orig == null) li.dataset.orig = li.innerHTML;
    li.innerHTML = li.dataset.orig;
    var rot = li.querySelector('.as-m-r'), txt = li.textContent.slice(rot ? rot.textContent.length : 0), fr = frasesDe(txt);
    var max = fr.length, tam = 0;
    for (var i = 0; i < fr.length; i++) { tam += fr[i].length + 1; if (tam > FALA_MAX && i > 0) { max = i; break; } }
    if (n == null || n > max) n = max;
    if (n >= fr.length) return fr.length;
    var corpo = fr.slice(0, Math.max(1, n)).join(' ');
    if (corpo.length > FALA_MAX + 40) corpo = corpo.slice(0, FALA_MAX).replace(/\s+\S*$/, '') + '…';
    li.innerHTML = (rot ? rot.outerHTML : '') + esc(corpo);
    return Math.max(1, n);
  }
  // 18/12 noite: o cálculo rodava antes de a página assentar (foto, taxa ao vivo, $pot) e cortava a fala à toa.
  // Agora refaz quando muda a altura de qualquer bloco que não seja o Entenda (o Entenda é quem estica).
  var roSimples = null, altSimples = '';
  function vigiarSimples() {
    if (roSimples) roSimples.disconnect();
    var t = document.querySelector('.as-tela'); if (!t || typeof ResizeObserver === 'undefined') return;
    var outros = [].slice.call(t.children).filter(function (e) { return !e.classList.contains('as-entenda'); });
    var alt = function () { return outros.map(function (e) { return e.offsetHeight; }).join(','); };
    altSimples = alt();
    roSimples = new ResizeObserver(function () { var a = alt(); if (a !== altSimples) { altSimples = a; requestAnimationFrame(caberSimples); } });
    outros.forEach(function (e) { roSimples.observe(e); });
  }
  function caberSimples() {
    if (!telaSimples()) return;
    var t = document.querySelector('.as-tela'), rol = $('#rolagem'); if (!t || !rol) return;
    CORTES.forEach(function (k) { t.classList.remove(k); });
    var doca = document.querySelector('.tabs-wrap.doca .tabbar') || document.querySelector('.tabs-wrap.doca');
    var limite = function () { return (doca ? doca.getBoundingClientRect().top : rol.getBoundingClientRect().bottom) - 20; }; // o pino do $ da doca sobe uns 18 px
    var fim = function () { return (t.lastElementChild || t).getBoundingClientRect().bottom; };
    t.style.minHeight = '';
    var falas = [].slice.call(t.querySelectorAll('.as-motivos li.as-fala')), li = falas[0];
    falas.forEach(function (f) { f.style.removeProperty('display'); falaEm(f, null); });
    for (var i = 0; i < CORTES.length && fim() > limite(); i++) {
      t.classList.add(CORTES[i]);
      // "curta": a 1ª fala perde frases do fim até caber (fica com a 1ª frase); "curta2": só a 1ª frase
      if (CORTES[i] === 'curta' && li) { var n = falaEm(li, null); while (n > 1 && fim() > limite()) n = falaEm(li, n - 1); }
      if (CORTES[i] === 'curta2' && li) falaEm(li, 1);
    }
    // "nem muito curto": se sobrou lugar depois de tirar a 2ª fala, ela volta com as frases inteiras que couberem
    var f2 = falas[1];
    if (f2) {
      if (t.classList.contains('sem-m2') && !t.classList.contains('sem-m1') && fim() < limite()) {
        f2.style.setProperty('display', 'list-item', 'important');
        var n2 = falaEm(f2, null); while (n2 > 1 && fim() > limite()) n2 = falaEm(f2, n2 - 1);
        if (fim() > limite()) { f2.style.removeProperty('display'); falaEm(f2, null); }
      } }
    // 18/12 (Diego): sem sobra entre o rodapé e a barra de baixo. O Entenda fica de um tamanho só e cresce até preencher
    var sobra = limite() - fim(); if (sobra > 2) t.style.minHeight = (t.offsetHeight + sobra - 2) + 'px';
    // 18/12 noite (Diego, TestFlight): se nem com os cortes coube (texto grande), a tela rola até o rodapé sair de trás da barra
    var pane = $('#p-agora'); if (pane) pane.classList.toggle('as-rola', fim() > limite() + 1);
  }
  addEventListener('resize', function () { if (telaSimples() && estado.aba === 'agora') caberSimples(); });
  document.addEventListener('click', function (e) {
    var fin = e.target.closest('[data-as-fin]'), op = e.target.closest('[data-as-fin-op]'), aberto = document.querySelector('.as-fin-menu');
    if (e.target.closest('[data-as-outras]')) { e.stopPropagation(); if (aberto) aberto.remove(); conta('toque/outras-contas'); escolherContaTela(null, null); return; }
    if (op) { e.stopPropagation(); if (aberto) aberto.remove(); conta('toque/simples-finalidade'); try { telaInicial(true, { pagar: 'paga', receber: 'recebe', viagem: 'viagem' }[op.getAttribute('data-as-fin-op')]); } catch (x) {} return; }
    if (aberto && !e.target.closest('.as-fin-menu')) { aberto.remove(); if (fin) { e.stopPropagation(); return; } }
    if (fin) { e.stopPropagation();
      var atual = fin.getAttribute('data-as-fin'), m = document.createElement('div'); m.className = 'as-fin-menu'; m.setAttribute('role', 'menu');
      m.innerHTML = [(TIPOS_FLUXO[atual] || TIPOS_FLUXO.pagar).lado === 'recebe' ? 'pagar' : 'receber']
        .map(function (k) { return '<button type="button" role="menuitem" data-as-fin-op="' + k + '">Trocar para ' + esc(TIPOS_FLUXO[k].nome) + '<small>Muda o seu lado e anota o valor</small></button>'; }).join('') +
        // 19/12 (Diego): com outras contas anotadas, a seta também deixa escolher qual aparece aqui
        (fin.getAttribute('data-as-conta') ? '<button type="button" role="menuitem" data-as-editar="' + esc(fin.getAttribute('data-as-conta')) + '">Editar esta conta<small>Valor e data</small></button>' : '') +
        (outrasContas(fin.getAttribute('data-as-conta')).length ? '<button type="button" role="menuitem" data-as-outras>Escolher outra conta<small>' + (outrasContas(fin.getAttribute('data-as-conta')).length + 1) + ' contas no seu objetivo</small></button>' : '');
      // o cartão corta o que passa da borda: o menu fica solto na página, preso embaixo da seta
      var rb = fin.getBoundingClientRect(); m.style.position = 'fixed'; m.style.top = Math.round(rb.bottom + 6) + 'px'; m.style.right = Math.round(innerWidth - rb.right) + 'px';
      document.body.appendChild(m); return; }
    // 19/12 (Diego): a caneta edita a conta que está na tela, e não leva para a lista do Meu objetivo
    var ed = e.target.closest('[data-as-editar]');
    if (ed) { e.stopPropagation(); if (aberto) aberto.remove(); var idc = ed.getAttribute('data-as-editar'); conta('toque/simples-editar');
      meuDolar.form = null; meuDolar.abrir = idc === 'perfil' ? null : idc; meuDolar.soProx = idc; meuDolar.depois = function (id) { escolherContaTela(null, id); }; meuDolar.depoisId = idc; folhaMeuDolar('venc', idc); return; }
    var an = e.target.closest('[data-as-anot]');
    if (an) { e.stopPropagation(); if (spot && spot.avisar) spot.avisar('Taxa quando você anotou', 'Em ' + an.getAttribute('data-as-anot-q') + ', quando você anotou, o dólar estava a R$ ' + an.getAttribute('data-as-anot') + '. A diferença é contada a partir dessa taxa.'); return; }
    if (e.target.closest('[data-as-info]')) { e.stopPropagation(); if (spot && spot.avisar) spot.avisar('Valor estimado', 'Simulação baseada na cotação de referência, sem custos e impostos da operação. O app não mantém saldo nem realiza operações de câmbio.'); return; }
    var tt = e.target.closest('[data-trocar-tela]'); if (!tt) return;
    e.stopPropagation();
    var simples = !telaSimples();
    try { localStorage.setItem('spot-tela', simples ? 'simples' : 'completa'); } catch (x) {}
    conta('toque/tela-' + (simples ? 'simples' : 'completa'));
    marcarTela(); if (!simples) try { figuraMeu(false); } catch (x) {}
    ultimaChave = null; if (estado.dados) render(estado.dados);
    var rol = $('#rolagem'); if (rol) rol.scrollTop = 0;
  }, true);
  function marcarTela() {
    var s = telaSimples(); document.body.classList.toggle('tela-simples', s);
    var b = document.querySelector('[data-trocar-tela]');
    if (b) { b.setAttribute('aria-label', s ? 'Ver gráfico (tela completa)' : 'Ver a tela simples'); var t = b.querySelector('span'); if (t) t.textContent = s ? 'Ver gráfico' : 'Tela simples'; }
  }
  function renderAgora2(d) {
    if (telaSimples()) return renderAgoraSimples(d);
    if (AG3) return renderAgora3(d);
    var c = d.cotacao, v = L.variacao(c), s = d.serie || [], ext = L.extremos({ serie: s, cotacao: {} }), ab = s[0];
    if (!mercadoParado(d)) { estado.verPregao = false; document.body.classList.remove('ag2-revendo'); }
    var parado = pregaoParado(d);
    document.body.classList.toggle('ag2-parado', parado);
    var vMin = d._viva && c.minima != null ? c.minima : (ext ? ext.min : null), vMax = d._viva && c.maxima != null ? c.maxima : (ext ? ext.max : null);
    var tem = c && c.valor != null, sg = sinal(v);
    // 17/12 (Diego, TestFlight): alta e queda sempre com triângulo, como no resto do app (antes era seta diagonal)
    var seta = sg === 'up' ? '<path class="tri" d="M10 4.5 16.5 15h-13z"/>' : sg === 'dn' ? '<path class="tri" d="M3.5 5h13L10 15.5z"/>' : '<path d="M4 10h12"/>';
    var preco = tem ? '<div class="ag2-preco"><span class="sr">R$ ' + F.num(c.valor, d._viva ? 4 : (c.casas || 3)) + (v != null ? ', ' + (v > 0 ? 'alta' : v < 0 ? 'queda' : 'estável') + ' de ' + F.pct(Math.abs(v)) + ' ' + refDia(d).sobre : '') + '</span><span aria-hidden="true" class="rs">R$</span><b aria-hidden="true">' + F.num(c.valor, d._viva ? 4 : (c.casas || 3)) + '</b>' +
        (v != null ? '<span aria-hidden="true" class="ag2-var selo-var c-' + sg + '"><svg viewBox="0 0 20 20">' + seta + '</svg>' + (sg === 'up' || sg === 'dn' ? F.pct(Math.abs(v)) : F.pct(v, true)) + '</span>' : '') + '</div>'
      : '<div class="ag2-preco indisp">Dado indisponível</div>';
    var atual = tem ? '<div class="atualizado' + (d._viva ? '' : ' parado') + '"><i aria-hidden="true"></i>' + linhaAtualizado(d, c) + '</div>' : '';
    var html = blocoAviso(d) +
      '<div class="agora-grid ag2"><div class="agora-topo"><div class="ag-bloco">' +
        '<div class="ag-hero ag2-hero"><div class="ag-info"><div class="par">' + parBandeiras(20) + '<b>' + esc(c.nome || 'Dólar à vista') + '</b><small>USD/BRL</small></div>' + preco + '</div><div class="spot-slot" id="spot-slot"></div></div>' +
        '<div class="ag2-linha">' + atual + jurosHTML() + '</div>' +
        fitaHTML(d, vMin, vMax, ab) + '</div>' +
        // 16/12 (Diego): Meu dólar e Agenda sobem para cima do Entenda; "Todos os fatos" virou "Por que mexeu"
        '<div class="ag2-cards">' + cartaoMeu(d) + cartaoVem(d) + '</div>' +
        '<section class="ag2-entenda" aria-label="Entenda o movimento"><div class="ag2-ent-h"><h2>' + icRot('entenda') + 'Entenda o movimento</h2><button type="button" class="ag2-link" data-fatos-ir>Por que mexeu' + SETA_D + '</button></div>' +
        (parado ? entendaParado(d) : CONVERSA ? '<div class="conversa" id="conversa" aria-live="polite"></div>' : '<p class="resumo" id="news">' + newsHTML(d) + '</p>') + '</section>' +
      '</div><div><div class="fita-lista" id="fita-lista"></div>' + RODAPE + '</div></div>';
    $('#p-agora').innerHTML = html;
    desenharGrafico();
    renderFitaLista();
    estado.relogioBase = Date.now(); colocarSpot(); tictac();
    if (parado) { if (conversa) conversa.pausar(true); guiaAgora = false; return; }
    if (CONVERSA) ligarConversa(d);
  }
  // ---------- Agora nova em grafite (20/12, aprovada pelo Diego na proposta) ----------
  // As falas são as mesmas do $pot (spot-conversa.js): o que o dólar faz agora e o último dado (ou o que se espera / o próximo)
  function falasAg3(d) {
    if (!CONVERSA) return [];
    var r = []; try { r = CONVERSA.roteiro(ctxConversa(d, {})) || []; } catch (e) { return []; }
    var pega = function (re) { for (var i = 0; i < r.length; i++) if (re.test(r[i].id)) return r[i]; return null; };
    var a = pega(/^abre$/), b = pega(/^ult:/) || pega(/^pend:/) || pega(/^resumo$/) || pega(/^prox:/);
    return [a, b].filter(Boolean);
  }
  function idUltAg3(d) { var f = falasAg3(d).filter(function (x) { return /^ult:/.test(x.id); })[0]; return f ? f.id : ''; }
  function ultNovoAg3(d) { var id = idUltAg3(d); if (!id) return false; try { return localStorage.getItem('spot-ag3-visto') !== id; } catch (e) { return false; } }
  function cartaoObjetivo(d) {
    var p = contaDoTopo(), c = d && d.cotacao, cot = c && c.valor != null ? c.valor : null;
    var tit = titMeu().toUpperCase();
    if (!p || !p.valor || cot == null)
      return '<button type="button" class="ag3-obj ag3-obj-vazio" data-meu><span class="ag3-obj-r"><span>' + esc(tit) + '</span></span><span class="ag3-obj-b"><span class="ag3-obj-l"><b class="ag3-obj-conv">Anotar meu objetivo</b><small>' + (nomeDaPessoa() ? esc(nomeDaPessoa()) + ', veja' : 'Veja') + ' quanto custa hoje em reais</small></span><span class="ag3-obj-seta" aria-hidden="true">›</span></span></button>';
    var orig = p.id ? vencs().filter(function (x) { return x && x.id === p.id; })[0] : null;
    var cc = contaDe(p, cot), df = p.cotAnotada && !semPrecoNovo(p) ? difDe(p, cot, p.cotAnotada) : null, tp = TIPOS_FLUXO[tipoFluxo(orig || p)] || null;
    var vTxt = emBRL(p) ? 'R$ ' + F.num(p.valor, 0) : 'US$ ' + F.num(p.valor, 0);
    var de = p.venc ? p.venc.slice(8, 10) + '/' + p.venc.slice(5, 7) : (p.data ? p.data.slice(8, 10) + '/' + p.data.slice(5, 7) : '');
    var fin = (tp ? tp.nome.toUpperCase() : '') + (de ? (tp ? ' · ' : '') + de : '');
    var dif = df && p.em ? '<span class="ag3-obj-dif"><b class="c-' + df.cls + '">' + (Math.abs(df.v) < 1 ? 'R$ 0' : (df.v > 0 ? '▲ ' : '▼ ') + esc(df.txt.replace(/ a (mais|menos)$/, ''))) + '</b><small>desde ' + esc(quandoAnotou(p.em)) + '</small></span>' : p.cotAnotada && p.em && semPrecoNovo(p) ? '<span class="ag3-obj-dif"><b class="c-eq">R$ 0</b><small>sem preço novo</small></span>' : '';
    return '<button type="button" class="ag3-obj" data-meu aria-label="' + esc(titMeu() + ': ' + valorTxt(p) + ' ' + cc.verbo + ' hoje ' + cc.txt.replace(/<[^>]+>/g, '') + (df && p.em ? ', ' + df.txt + ' desde ' + quandoAnotou(p.em) : '')) + '">' +
      '<span class="ag3-obj-r"><span>' + esc(tit) + '</span>' + (fin ? '<span class="ag3-obj-fin">' + esc(fin) + '</span>' : '') + '</span>' +
      '<span class="ag3-obj-b"><span class="ag3-obj-l"><b class="ag3-obj-v">' + numUn(vTxt) + '</b><small>Valor estimado ' + cc.txt + '</small></span>' + dif +
      '<span class="ag3-obj-seta" aria-hidden="true">›</span></span></button>';
  }
  // 20/12 tarde (Diego aprovou a prévia v3 "agora-mista", escuro): no alto, "Por que mexeu?" com a MESMA conversa do
  // Entenda (a dinâmica que já funciona) e o $pot menor ao lado; tocar abre a sequência do dia (Mesa e depois Agenda).
  // A taxa fica menor, com a % e "ao vivo" à direita; a taxa do momento é a etiqueta no eixo do gráfico.
  var DIAS_AG3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MESES_AG3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function dataAg3() {
    var a = new Date(), iso = F.dataISO(a.toISOString()), w = new Date(iso + 'T12:00:00-03:00').getUTCDay();
    var el = document.querySelector('.cab-dia'); if (el) el.innerHTML = '<i aria-hidden="true"></i>' + DIAS_AG3[w] + ' ' + (+iso.slice(8, 10)) + ' ' + MESES_AG3[+iso.slice(5, 7) - 1] + ' · ' + horaDe(a.toISOString());
  }
  // 21/12 noite (Diego): o bloco responde "Por que mexeu?" com motivo, dado e interpretação (lib/analise-dia.js). A análise mais
  // nova aparece com a hora dela; sem análise, ou se o dólar virou depois, ficam os motivos publicados ou como o dólar está.
  function analisesDoDia(d, dia) { var a = agoraRef(d); return window.SpotAnaliseDia ? SpotAnaliseDia.validas(d.analises, a, function (em) { return F.dataISO(em) === (dia || hojeData(d)); }) : []; }
  function analiseAg3(d) {
    if (F.dataISO(agoraRef(d).toISOString()) !== hojeData(d)) return {}; // no dia seguinte ela já não responde por hoje
    var l = analisesDoDia(d), c = d.cotacao || {}, s = d.serie || [], t = motivosDoDia(d).texto; if (!l.length) return {};
    var r = SpotAnaliseDia.atual({ analises: l, agora: agoraRef(d), valor: c.valor, base: c.fechamentoAnterior, valorEm: function (em) { return s.length ? valorEm(s, em) : null; }, fechou: mercadoParado(d) || horaNum(agoraRef(d).toISOString()) >= 17 });
    // um "Por que o dólar..." mais novo que a análise passa na frente dela
    return r.a && !r.a.fechamento && t && new Date(t.publicadoEm || t.criadoEm) > new Date(r.a.em) ? {} : r;
  }
  // 22/12 (Diego): "observações", nunca "análise": ele é assessor, não analista. Vale para todo texto que a pessoa lê
  function horaAnalise(a) { return a.fechamento ? 'observações do fechamento' : 'observações das ' + horaDe(a.em).replace(/h00$/, 'h'); }
  // 22/12 (Diego: "nosso gráfico não ficou no tamanho que caberia mais textos embaixo"): com resposta curta o gráfico
  // esticava e ocupava o lugar do texto. Agora ele fica na proporção aprovada, e o espaço vira texto: o que já saiu hoje e
  // o que ainda vem. São fatos publicados, com hora, sem dizer que foram a causa. encaixarFig esconde os que não couberem
  // 22/12: o fato do mais completo ao mais curto, cortando só em fim de frase ou em ponto e vírgula; o último é o nome sozinho
  function versoesFato(titulo, frase) {
    var nome = String(titulo).replace(/\.\s*$/, '') + '.', f = String(frase || '').trim(), l = [];
    // 22/12 (Diego): a frase que já diz o nome do dado vem sozinha
    var ini = window.SpotConversa && SpotConversa.repeteNome && SpotConversa.repeteNome(titulo, f) ? '' : nome + ' ';
    if (f) {
      l.push(ini + f.replace(/([^.!?…])$/, '$1.'));
      var partes = f.replace(/([.!?…])\s+/g, '$1\u0001').replace(/;\s+/g, '\u0001').split('\u0001');
      for (var n = partes.length - 1; n > 0; n--) { var fim = 0; for (var i = 0; i < n; i++) fim = f.indexOf(partes[i], fim) + partes[i].length; l.push(ini + f.slice(0, fim).replace(/([^.!?…])$/, '$1.')); }
    }
    l.push(nome); return l;
  }
  function fatosAg4(d) {
    var saiu = fatosDoDia(d).filter(function (f) { return !f.alerta; }), px = ctxConversa(d, {}).proximo, li = [];
    saiu = saiu.filter(function (f) { return f.frase; }).pop() || saiu.pop();
    if (saiu) {
      var t4 = versoesFato(saiu.titulo, saiu.frase);
      li.push('<li data-fato="ult:' + esc(saiu.id) + '" data-todo="' + esc(t4[0]) + '" data-curtos="' + esc(JSON.stringify(t4.slice(1))) + '"><b>Saiu às ' + horaDe(saiu.em).replace(/h00$/, 'h') + '</b><span> ' + esc(t4[0]) + '</span></li>');
    }
    if (px) li.push('<li data-fato="prox:' + esc(px.id) + '"><b>' + (px.hoje ? 'Vem às ' : 'Vem ' + esc(px.dia) + ', ') + horaDe(px.em).replace(/h00$/, 'h') + '</b> ' + esc(px.nome) + '.</li>');
    return li.length ? '<ul class="ag4-fatos">' + semQuebra(li.join('')) + '</ul>' : '';
  }
  function fatosNaTela() { return [].map.call(document.querySelectorAll('#p-agora .ag4-fatos li:not([hidden])'), function (l) { return l.dataset.fato; }); }
  function semEstadoAg5(t) {
    var s = t.replace(/^\s*<b>Dólar (de lado|em alta|em queda|fechou em alta|fechou em queda)\.<\/b>\s*/, '').replace(/^\s*(O )?dólar (está |segue |opera |fechou )?(de lado|em alta|em baixa|em queda)[.:]\s+/i, '');
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : t;
  }
  function porQueAg3(d) {
    var an = analiseAg3(d); if (an.a) return '<p class="ag3-mot-f ag3-an" data-ag3-analise="' + esc(an.a.em) + '">' + esc(an.a.texto) + '</p>';
    var nota = an.virou ? '<p class="ag3-an-nota">O dólar mudou depois das ' + esc(horaAnalise(an.virou)) + '.</p>' : '';
    var ms = motivosDoDia(d);
    if (ms.length) return '<ul class="ag3-mot">' + ms.map(function (m) { return '<li><b>' + esc(m.rot) + '</b> ' + esc(m.txt) + '</li>'; }).join('') + '</ul>';
    var c = d.cotacao || {}, v = L.variacao(c), sg = sinal(v), fechado = mercadoParado(d), lado = v == null || Math.abs(v) < 0.30;
    if (v == null) return '<p class="ag3-mot-f">Dólar sem negócio agora.</p>';
    // 27/12 (Diego): com o Fechamento publicado, a resposta é a frase dele (na loja ela está no cartão); "Fechou quase igual a ontem" não dizia o motivo
    if (AG5 && fechado && !c.varDe) { var fz = fraseFechamento(textoAg5(hojeData(d), 'fechamento')); if (fz) return '<p class="ag3-mot-f">' + esc(fz) + '</p>'; }
    // antes da abertura a variação é a do pregão anterior: o texto diz de que dia ela é
    if (c.varDe) { var q = refDia(d).nome; q = q.charAt(0).toUpperCase() + q.slice(1); return '<p class="ag3-mot-f"><b>' + (lado ? 'Dólar de lado.' : sg === 'up' ? 'Dólar fechou em alta.' : 'Dólar fechou em queda.') + '</b> ' + esc(q + (v ? (v > 0 ? ' subiu ' : ' caiu ') + F.pct(Math.abs(v)) : ' terminou estável') + '.') + '</p>'; }
    var tit = lado ? 'Dólar de lado.' : sg === 'up' ? 'Dólar em alta.' : 'Dólar em queda.';
    var sub = lado ? (fechado ? 'Fechou quase igual a ' : 'Quase igual a ') + refDia(d).nome + '.' : (fechado ? 'Fechou ' : '') + F.pct(Math.abs(v)) + (sg === 'up' ? ' mais caro ' : ' mais barato ') + refDia(d).que + '.';
    return '<p class="ag3-mot-f"><b>' + esc(tit) + '</b> ' + esc(sub) + '</p>' + nota;
  }
  function renderAgora3(d) {
    var c = d.cotacao, v = L.variacao(c), s = d.serie || [], ext = L.extremos({ serie: s, cotacao: {} }), ab = s[0];
    if (!mercadoParado(d)) { estado.verPregao = false; document.body.classList.remove('ag2-revendo'); }
    var parado = pregaoParado(d);
    document.body.classList.toggle('ag2-parado', parado);
    var vMin = d._viva && c.minima != null ? c.minima : (ext ? ext.min : null), vMax = d._viva && c.maxima != null ? c.maxima : (ext ? ext.max : null);
    var tem = c && c.valor != null, sg = sinal(v), casas = c.casas || 3;
    var la = tem ? linhaAtualizado(d, c) : '', vivo = tem && taxaFresca(d) && !taxaParada(d) && /^Atualizado/.test(la);
    la = la.replace('<span class="sr">, </span>', ' · '); // aqui os dois textos ficam na mesma linha: sem isto saía "17h00última taxa recebida"
    var hjA = F.dataISO(new Date().toISOString()), quando = vivo ? 'Hoje, ' + hjA.slice(8, 10) + '/' + hjA.slice(5, 7) + ' · ' + horaDe(c.observadoEm) + ' · <span class="ag3-vivo">ao vivo</span>' : /^Fechou /.test(la) ? la : 'Hoje, ' + hjA.slice(8, 10) + '/' + hjA.slice(5, 7) + ' · ' + la.charAt(0).toLowerCase() + la.slice(1);
    var taxa = tem ? '<div class="ag3-taxa"><span class="sr">R$ ' + F.num(c.valor, casas) + (v != null ? ', ' + (v > 0 ? 'alta' : v < 0 ? 'queda' : 'estável') + ' de ' + F.pct(Math.abs(v)) + ' ' + (c.varDe ? 'no último pregão' : refDia(d).sobre) : '') + '</span>' +
        '<div class="ag4-l0"><b role="heading" aria-level="1">' + esc(c.nome || 'Dólar à vista') + '</b></div>' +
        '<div class="ag4-l1" aria-hidden="true"><div class="ag3-n"><small>R$</small>' + F.num(c.valor, 3) + '</div>' + (v != null ? '<div class="ag3-v"><b class="c-' + sg + '">' + (sg === 'up' ? '▲ ' : sg === 'dn' ? '▼ ' : '') + (sg === 'up' || sg === 'dn' ? F.pct(Math.abs(v)) : F.pct(v, true)) + '</b></div>' : '') + '</div>' +
        '<div class="ag4-quando">' + quando + '</div></div>'
      : '<div class="ag2-preco indisp">Dado indisponível</div>';
    // 20/12 tarde (Diego): no alto o texto do "Por que mexeu?", sem seta (os motivos do dia: Lá fora / Aqui; sem eles,
    // como o dólar está). Embaixo, o Entenda de sempre (conversa do $pot; parado, "Veja o resumo"), sem o título, com a
    // seta que leva aos Stories da Mesa (a aba Mesa, um cartão por vez). A tela de item solto do "ver o dia" saiu.
    var pqTxt = semQuebra(porQueAg3(d)), an = analiseAg3(d).a;
    var pq = '<section class="ag2-entenda ag3-pq ag3-bloco' + (an ? ' ag3-larga' : '') + '" aria-label="Por que mexeu?"><div class="ag3-pq-h"><b role="heading" aria-level="2">' + icRot('entenda') + 'Por que mexeu?</b>' + (an ? '<span>' + esc(horaAnalise(an)) + '</span>' : '') + '<button type="button" class="ag4-ir" data-ag3-mesa aria-label="Ver as notícias do dia na Mesa, em Stories">' + SETA_D + '</button></div>' +
      '<div class="ag3-pq-c"><div class="ag3-pq-t">' + pqTxt + '</div></div>' + fatosAg4(d) +
      '<div class="ag3-ent"><div class="ag3-ent-t">' + (parado ? entendaParado(d).replace(SETA_D, '') : CONVERSA ? '<div class="conversa" id="conversa" aria-live="polite"></div>' : '<p class="resumo" id="news">' + newsHTML(d) + '</p>') + '</div></div></section>';
    var novo = ultNovoAg3(d);
    if (novo) estado.falaFato = idUltAg3(d).replace(/^ult:/, '');
    var html = blocoAviso(d) +
      '<div class="agora-grid ag2 ag3-grid"><div class="agora-topo"><div class="ag-bloco">' +
        // 21/12 (Diego: "as pessoas veem as coisas em blocos"): três blocos de vidro (por que mexeu, o dólar com o gráfico, meu objetivo)
        '<section class="ag3-bloco ag3-b-dolar" aria-label="Dólar agora">' + taxa + fitaHTML(d, vMin, vMax, ab) +
        '<div class="ag3-juros">' + jurosHTML() + '</div></section></div>' + pq +
        cartaoObjetivo(d) +
      '</div><div><div class="fita-lista" id="fita-lista"></div>' + RODAPE + '</div></div>';
    document.body.classList.toggle('ag3-mais', !!estado.statsAberto);
    $('#p-agora').innerHTML = html;
    dataAg3(); pintarEu(); setTimeout(caroDoAviso, 0);
    var gf = $('#p-agora .fita-graf'); if (gf) gf.insertAdjacentHTML('beforeend', (tem ? '<span class="ag3-tag" aria-hidden="true">' + F.num(c.valor, 4) + '</span>' : ''));
    desenharGrafico();
    renderFitaLista();
    estado.relogioBase = Date.now(); colocarSpot(); tictac();
    if (parado) { if (conversa) conversa.pausar(true); guiaAgora = false; return; }
    if (CONVERSA) ligarConversa(d);
    if (novo) guiarAg3();
  }
  document.addEventListener('click', function (e) { if (AG3 && e.target.closest && e.target.closest('[data-ag3-mesa]')) { e.stopPropagation(); conta('toque/ag3-stories'); vistoAg3(); abrirStoriesAg3(); } }, true);
  // tocar na resposta abre o Story dela, com o complemento e as fontes
  document.addEventListener('click', function (e) { var a = AG3 && e.target.closest && e.target.closest('[data-ag3-analise]'); if (a) { conta('toque/ag3-analise'); vistoAg3(); abrirStoriesAg3('an:' + a.getAttribute('data-ag3-analise')); } });
  // 20/12 tarde (Diego): a seta do Entenda abre a sequência de Stories do dia (proposta aprovada): primeiro os itens da
  // Mesa, do mais novo ao mais cedo (Diego, 21/12), depois a Agenda. Tracinhos no alto; tocar à direita passa, à esquerda volta; o X fecha.
  // O conteúdo de cada item é o mesmo do cartão aberto da Mesa (abrirItemMesaUm), mostrado aqui no escuro e em tela cheia.
  var ST_AG3 = null;
  function emDaChaveAg3(k) {
    try { var pz = k.split(':'), id = pz.slice(2).join(':');
      if (pz[0] === 'tx') { var t = textosDoDia(pz[1]).filter(function (y) { return String(y.id) === id; })[0]; return t ? (t.publicadoEm || t.criadoEm) : null; }
      var x = diaDaChave(pz[1]), f = x && fatosDoDia(x.d).filter(function (y) { return y.id === id; })[0]; return f ? f.em : null; } catch (e) { return null; }
  }
  function slidesMesaAg3(dia) {
    var d = estado.dados; if (!d) return [];
    dia = dia || diasDaMesaAg3(d, true).dia;
    var x = diaDaChave(dia), sl = [];
    // 29/12 (Diego): um dado por linha. A expectativa e o resultado são um item só, o dado que não saiu fica na Agenda e o texto
    // "Agenda do câmbio" vira o enviar daquela aba (a regra está em lib/ordem-dia.js)
    if (AG5) {
      var od = ordemN(dia), dito = {};
      od.textos.forEach(function (t) { var e0 = t.tipo === 'dado' ? od.liga(t) : null; if (e0) dito[e0.id] = 1; sl.push({ tipo: 'mesa', chave: 'tx:' + dia + ':' + t.id, em: t.publicadoEm || t.criadoEm, ev: e0 }); });
      if (x && x.d) fatosDoDia(x.d).forEach(function (f) { if (f.textoId || dito[f.id]) return; var ev = f.agenda ? (x.d.agenda || []).filter(function (e) { return e.id === f.id; })[0] : null; if (f.agenda && !(ev && ev.resultado)) return; sl.push({ tipo: 'mesa', chave: 'ft:' + dia + ':' + f.id, em: f.em, ev: ev }); });
    } else {
      textosDoDia(dia).forEach(function (t) { sl.push({ tipo: 'mesa', chave: 'tx:' + dia + ':' + t.id, em: t.publicadoEm || t.criadoEm }); });
      if (x && x.d) fatosDoDia(x.d).forEach(function (f) { if (!f.textoId) sl.push({ tipo: 'mesa', chave: 'ft:' + dia + ':' + f.id, em: f.em }); });
    }
    // 20/12 (Diego): o áudio da manhã também entra na sequência, na hora dele
    // 27/12 (Diego): e o vídeo dele também, como no app da loja
    midiaDoDia(dia).forEach(function (m) { sl.push({ tipo: 'mesa', midia: m, em: m.em }); });
    if (dia === hojeData(d)) analisesDoDia(d).slice(AG5 ? -1 : 0).forEach(function (a) { sl.push({ tipo: 'mesa', analise: a, k: 'an:' + a.em, em: a.em }); });
    return sl.map(function (y, i) { y.ord = i; return y; }).sort(function (a, b) { var ta = a.em ? new Date(a.em).getTime() : 0, tb = b.em ? new Date(b.em).getTime() : 0; return (ta && tb && ta !== tb) ? tb - ta : a.ord - b.ord; });
  }
  // "Expectativa · IPCA-15" tem uma palavra só em comum com "IPCA-15 de dezembro": vale quando só um dado do dia serve
  function soUmN(t, ag) {
    if (!/^(dado|expectativa-dado)$/.test(t.tipo)) return null; var pt = paisDoTexto(t.titulo), w = palavrasDoDado(String(t.titulo).replace(/expectativa|\d{2}\/\d{2}/gi, ''));
    var l = w.length ? ag.filter(function (e) { var v = palavrasDoDado(e.titulo), pe = paisDoEvento(e); return !(pt && pe && pt !== pe) && w.every(function (q) { return v.indexOf(q) >= 0; }); }) : []; return l.length === 1 ? l[0] : null;
  }
  // os textos do dia arrumados (SpotOrdem.linhas) e a ligação de cada texto com o seu evento da agenda
  function ordemN(dia) {
    var x = diaDaChave(dia), ag = (x && x.d.agenda) || [], por = {};
    if (x && x.d) fatosDoDia(x.d).forEach(function (f) { if (f.agenda && f.textoId) por[f.textoId] = f.id; });
    var liga = function (t) { var id = por['dg-' + t.id]; return (id && ag.filter(function (e) { return e.id === id; })[0]) || eventoDoTexto(t, ag) || soUmN(t, ag); }, r = SpotOrdem.linhas(textosDoDia(dia), liga);
    r.liga = liga; return r;
  }
  // a agenda de hoje, com o dado que a Mesa já contou marcado como divulgado mesmo que o número ainda não tenha chegado ao arquivo
  function agendaN(d) {
    var od = ordemN(hojeData(d)), saiu = {}; od.textos.forEach(function (t) { var e = t.tipo === 'dado' && od.liga(t); if (e) saiu[e.id] = 1; });
    return (d.agenda || []).map(function (e) { return !e.resultado && saiu[e.id] ? Object.assign({}, e, { resultado: {} }) : e; });
  }
  // o trecho da expectativa que fala deste dado ("Expectativa · Desemprego" traz também as contas do governo)
  function esperaN(t, ev) {
    if (!t) return null; var w = palavrasDoDado(ev.titulo), partes = [], u = null, m;
    String(t.texto || '').split('\n').forEach(function (l) { l = l.trim(); if ((m = /^\*([^*:]+)\*$/.exec(l))) { if (!/^expectativa/i.test(m[1])) partes.push(u = { n: palavrasDoDado(m[1]).filter(function (q) { return w.indexOf(q) >= 0; }).length, l: {} }); } else if (u && (m = /^[•\-]\s*\*([^*:]+):?\*:?\s*(.+)$/.exec(l))) u.l[m[1].toLowerCase()] = semEmoji(m[2].replace(/[*_]/g, '')); });
    var p = partes.sort(function (a, b) { return b.n - a.n; })[0]; if (!p || (!p.n && partes.length > 1)) return null;
    return { projecao: p.l['projeção'] || p.l.projecao || p.l.esperado || '', ler: p.l['como ler'] || '' };
  }
  // tudo = 1 traz também o que passou da hora e não saiu (a aba Agenda); a Agora usa só o que ainda vem
  function slidesAgendaAg3(d, n, tudo) {
    var agora = agoraRef(d), hojeS = F.dataISO(agora.toISOString()), ag = (tudo ? agendaN(d) : d.agenda || []).filter(function (e) { return !e.resultado && (new Date(e.em) > agora || (tudo && F.dataISO(e.em) === hojeS)); }).sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    var hj = F.dataISO(agora.toISOString()), h = +F.partesBR(agora.toISOString()).hour, dds = new Date(hj + 'T12:00:00-03:00').getUTCDay();
    var lista = ag.map(function (e) { var ef = ''; try { ef = efeitoAg3(e); } catch (z) {} return { id: e.id, em: e.em, tit: semEmoji(e.titulo), desc: e.descricao || '', pais: e.pais, ef: ef, atrasado: new Date(e.em) <= agora }; });
    if (dds > 0 && dds < 6 && !feriadoBR(hj) && h < 17 && !lista.some(function (x) { return /fechamento/i.test(x.tit) && F.dataISO(x.em) === hj; }))
      lista.unshift({ id: 'fecha-' + hj, em: hj + 'T17:00:00-03:00', tit: 'Fechamento do dólar', desc: 'Às 17h sai a taxa de fechamento. O $pot conta como foi o dia e quanto o seu objetivo mudou.', fecha: true });
    lista.sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    return lista.slice(0, n || 3).map(function (x, i) { return { tipo: 'agenda', k: 'ev:' + x.id, ev: x, depois: lista.slice(i + 1, i + 3) }; });
  }
  // aviso, ponto do gráfico e lista podem trazer a chave antiga: a da expectativa abre o resultado do mesmo dado e a do dado que não saiu abre a Agenda
  function chaveStoryN(k, dia) {
    var pz = k.split(':'), id = pz.slice(2).join(':'); if (!/^(tx|ft)$/.test(pz[0])) return k;
    dia = dia || pz[1]; var sl = slidesMesaAg3(dia); if (sl.some(function (s) { return s.chave === k; })) return k;
    var od = ordemN(pz[1]), t = pz[0] === 'tx' ? textosDoDia(pz[1]).filter(function (y) { return String(y.id) === id; })[0] : null, evId = pz[0] === 'ft' ? id : '';
    if (t && t.tipo === 'agenda') { var a = slidesAgendaAg3(estado.dados, 1, 1)[0]; return a ? a.k : k; }
    if (t) { Object.keys(od.par).forEach(function (r) { if (od.par[r] === t) { if (/^ev:/.test(r)) evId = r.slice(3); else k = 'tx:' + pz[1] + ':' + r; } }); Object.keys(od.espera).forEach(function (e) { if (od.espera[e] === t) evId = e; }); }
    if (!evId) return k; var s = sl.filter(function (y) { return y.ev && y.ev.id === evId; })[0]; return s ? s.chave : 'ev:' + evId;
  }
  function abrirStoriesAg3(i0, op) {
    var d = estado.dados; if (!d) return; op = op || {};
    // 21/12 (Diego, 12h30): a Mesa vai do mais recente ao mais antigo. Da Agenda, a sequência abre no evento tocado e,
    // voltando, mostra a Mesa completa (igual aos já divulgados); op.agenda leva a Agenda inteira depois da Mesa
    if (AG5 && typeof i0 === 'string' && !op.caro) { i0 = chaveStoryN(i0, op.dia); if (/^ev:/.test(i0)) op.agenda = true; }
    var sl = op.caro ? [{ tipo: 'caro', caro: op.caro }] : op.agenda ? slidesMesaAg3(op.dia).concat(slidesAgendaAg3(d, 40, AG5 ? 1 : 0)) : slidesMesaAg3(op.dia).concat(slidesAgendaAg3(d));
    if (typeof i0 === 'string') { var k0 = i0; i0 = 0; sl.some(function (s, j) { if (s.chave === k0 || s.k === k0 || (s.midia && chaveAudioAg3(s.midia) === k0)) { i0 = j; return true; } return false; }); }
    if (!sl.length) { var tv = document.getElementById('t-vem'); if (tv) tv.click(); return; }
    var el = document.getElementById('ag3-st'); if (!el) { el = document.createElement('div'); el.id = 'ag3-st'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'O dia em sequência'); document.body.appendChild(el); }
    // 27/12 (Diego, no computador: "não ficou legal"): em tela larga o Story fica do tamanho de um celular, no meio, com a foto
    // desfocada atrás e setas dos lados. No iPhone esta camada não aparece.
    if (!document.getElementById('ag3-fundo')) { var fu = document.createElement('div'); fu.id = 'ag3-fundo'; fu.innerHTML = '<i></i><button type="button" data-st-ir="-1" aria-label="Voltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-st-ir="1" aria-label="Próximo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>'; document.body.insertBefore(fu, el); }
    ST_AG3 = { sl: sl, i: Math.max(0, Math.min(sl.length - 1, i0 || 0)), pg: 0, np: 1, el: el };
    document.body.classList.add('ag3-st-on');
    mostrarStoryAg3();
    // as telas são medidas com a letra do post; se ela ainda estava chegando, mede de novo quando chegar
    var st0 = ST_AG3; if (!letraStory()) FT_AG3.then(function () { if (ST_AG3 === st0 && !AU_AG3) mostrarStoryAg3(); });
  }
  var LETRAS_ST = ['400 16px "Plex Sans"', '500 16px "Plex Sans"', '600 16px "Plex Sans"', '300 30px "Plex Serif"'];
  function letraStory() { return !document.fonts || !document.fonts.check || LETRAS_ST.every(function (f) { return document.fonts.check(f); }); }
  var FT_AG3 = document.fonts && document.fonts.load ? Promise.all(LETRAS_ST.map(function (f) { return document.fonts.load(f); })).catch(function () {}) : Promise.resolve();
  function enviarAudioAg3(m) {
    var a = { url: m.a.url, titulo: m.titulo, em: m.em, dur: m.a.duracaoSeg }, quando = a.em ? diaLongo(F.dataISO(a.em)).toLowerCase() + ' · ' + horaDe(a.em) : '';
    var sv = null; try { sv = new DOMParser().parseFromString(SpotDesenho.svg('ou-'), 'image/svg+xml').documentElement; } catch (x) {}
    enviarCartao({ data: F.dataISO(a.em || new Date().toISOString()), titulo: tituloAudio(a), quando: 'Áudio do Diego' + (quando ? ' · ' + quando : ''), dataTxt: quando, video: urlVideoAudio(a), dur: a.dur ? mmss(a.dur) : '', onda: ondaAudio(a.url).d, svg: sv ? spotComTaxa(sv, 'ou-') : null, quadro: AG3 ? infoVideoAudio(a) : null }, 'audio');
  }
  // 21/12 (Diego): o play do Story do áudio toca dentro do app, sem abrir outra tela; passar ou fechar o Story para o som
  var AU_AG3 = null;
  function pararAudioAg3() { if (AU_AG3) { try { AU_AG3.pause(); } catch (x) {} AU_AG3 = null; } }
  function tocarAudioAg3(m, bt) {
    if (AU_AG3 && AU_AG3.dataset && AU_AG3.dataset.id === m.id) { if (AU_AG3.paused) AU_AG3.play().catch(function () {}); else AU_AG3.pause(); return; }
    pararAudioAg3(); conta('toque/ag3-story-tocar');
    var au = new Audio(m.a.url); au.dataset.id = m.id; AU_AG3 = au;
    verNovidade('diego:audio:' + (m.a.id || m.a.url), 'diego:audio:' + (m.a.id || m.a.url));
    var marca = function (ev) { var b = document.querySelector('#ag3-st [data-st-tocar]'); if (!b) return; if (ev && ev.type === 'play') b.classList.add('tocando'); else if (ev && (ev.type === 'pause' || ev.type === 'ended')) b.classList.remove('tocando'); var sm = b.querySelector('small'); if (sm) sm.textContent = 'Diego Cordeiro · ' + (au.paused && !au.currentTime ? (m.dur || 'áudio') : mmss(Math.floor(au.currentTime)) + (au.duration ? ' de ' + mmss(Math.floor(au.duration)) : '')); };
    ['play', 'pause', 'timeupdate', 'ended'].forEach(function (ev) { au.addEventListener(ev, marca); });
    au.play().catch(function () {});
  }
  function fecharStoriesAg3() { pararAudioAg3(); var el = document.getElementById('ag3-st'), fu = document.getElementById('ag3-fundo'); if (el) el.remove(); if (fu) fu.remove(); ST_AG3 = null; document.body.classList.remove('ag3-st-on');
    // o que foi visto perde a bolinha, e o $pot passa à próxima notícia ainda não vista
    try { if (estado.dados && estado.aba === 'mesa') renderMesa3(estado.dados); else if (estado.dados && estado.aba === 'vem') renderVem3(estado.dados); } catch (e) {}
    try { colocarSpot(); } catch (e) {} }

  // 20/12 tarde (Diego: "a proposta é outra"): cada item segue o modelo aprovado: rótulo (hora · tipo · país), título em
  // serifa, números lado a lado (saiu / esperado / dólar), o texto do efeito e o quadro Meu objetivo com o resumo da
  // pessoa. Sem o quadro "Na sua mesa" com Criar aviso e Falar com a Mesa.
  function efeitoAg3(item) {
    var ef = efeito(item), sen = ef ? null : sentidoDoTexto(item), pf = quemSou() === 'pessoa', tx = ef || (sen && (pf ? NSM_PESSOA : NSM)[sen]); if (!tx) return '';
    var sl = ladosDaPessoa(); return (sl.recebe && !sl.paga ? tx.recebe : tx.paga) || '';
  }
  // 20/12 (Diego): os Stories com a imagem de fundo, a mesma do cartão da Mesa (banco por tipo; no "Por que o dólar
  // subiu/caiu", a faixa do Franklin), no alto, escurecendo até o grafite antes do texto
  // 22/12: a foto do Story é a mesma do post (no "Por que o dólar", a faixa do Franklin)
  function fotoStoryAg3(k) {
    try { var info = infoDaLinha(k); info = info && prepararCartao(info); return (info && info.foto) || fotoDaChave(k); } catch (e) { return null; }
  }
  function slideAudioAg3(m) {
    var d = estado.dados, cot = d && d.cotacao && d.cotacao.valor, x = diaDaChave(F.dataISO(m.em)), vEm = x ? precoNaHora(x.d.serie, m.em) : null;
    var nums = []; if (vEm != null) nums.push({ r: 'dólar às ' + horaDe(m.em), v: F.num(vEm, 3) }); if (cot != null) nums.push({ r: 'dólar agora', v: F.num(cot, 3) });
    return '<div class="st-mesa st-audio">' + etiAg3(null, m.em, 'Áudio do Diego') + '<h3>' + esc(m.titulo && !/^áudio do diego$/i.test(m.titulo) ? m.titulo : 'Leitura do Diego') + '</h3>' +
      '<button type="button" class="st-play" data-st-tocar aria-label="Ouvir a leitura aqui"><img src="imagens/diego.jpg" alt="" width="52" height="52"><span><b>Ouvir a leitura</b><small>Diego Cordeiro · ' + esc(m.dur || 'áudio') + '</small></span><i class="st-play-bt" aria-hidden="true"></i></button>' +
      (nums.length ? '<div class="st-nums">' + nums.map(function (n) { return '<span><small>' + esc(n.r) + '</small><b>' + esc(n.v) + '</b></span>'; }).join('') + '</div>' : '') +
      (d ? cartaoObjetivo(d) : '') + '</div>';
  }
  // 27/12: o Story do vídeo: a capa é o botão, e o vídeo toca na mesma folha do app da loja
  function slideVideoAg3(m) {
    return '<div class="st-mesa st-audio st-video">' + etiAg3(null, m.em, 'Vídeo do Diego') + '<h3>' + esc(m.titulo) + '</h3>' +
      '<button type="button" class="st-capa" data-st-video aria-label="Ver o vídeo: ' + esc(m.titulo) + '"' + (m.capa ? ' style="background-image:url(&quot;' + esc(m.capa) + '&quot;)"' : '') + '><i class="st-play-bt" aria-hidden="true"></i>' + (m.dur ? '<small>' + esc(m.dur) + '</small>' : '') + '</button></div>';
  }
  function videoEnviavel(v) { return EM_WEB && !!(arqVideo(v) || partesVideo(v).length) && /^[\w-]+$/.test(v.id || ''); }
  // 21/12 noite: o Story da resposta do "Por que mexeu?": a mesma frase, o complemento, o dólar na hora e agora e de onde saiu
  // 28/12 (Diego: "Resposta e Complemento precisam se fundir", "ficou mal estruturado a postagem"): com título, segue a ordem dos outros
  // posts da Mesa: título, a variação grande com o preço da hora e um texto só, que começa pela frase da Agora e continua
  function postAnaliseAg3(a) {
    var d = estado.dados, c = d.cotacao || {}, val = a.fechamento ? c.valor : precoNaHora(d.serie, a.em), base = c.fechamentoAnterior; if (val != null) val = +val.toFixed(3); // a % sai do preço escrito ao lado
    var v = val != null && base ? (val / base - 1) * 100 : null;
    var cor = v == null || Math.abs(v) < 0.005 ? 'eq' : v > 0 ? 'up' : 'dn';
    return '<h3>' + esc(a.titulo) + '</h3>' + (v == null ? '' : numeroStory({ rot: 'Dólar a ' + F.num(val, 3) + (a.fechamento ? ' no fechamento' : ' às ' + horaAg5(a.em)), num: (v > 0 ? '+' : v < 0 ? '−' : '') + F.pct(Math.abs(v)), cor: cor })) +
      '<p class="st-lead">' + esc(a.texto) + '</p>' + (a.mais ? '<p class="st-lead">' + esc(a.mais) + '</p>' : '');
  }
  function slideAnaliseAg3(a) {
    var d = estado.dados, c = d.cotacao || {}, vEm = precoNaHora(d.serie, a.em), nums = [];
    if (vEm != null && !a.fechamento) nums.push(['dólar às ' + horaDe(a.em), F.num(vEm, 3)]); if (c.valor != null) nums.push([a.fechamento ? 'fechamento' : 'dólar agora', F.num(c.valor, 3)]);
    var fs = (Array.isArray(a.fontes) ? a.fontes : []).filter(function (f) { return f && f.nome; });
    return '<div class="st-mesa st-an' + (a.titulo ? ' st-an2' : '') + '"><p class="st-eti"><b>' + (a.fechamento ? 'Fechamento' : esc(horaDe(a.em))) + '</b> · Por que mexeu?</p>' + (a.titulo ? postAnaliseAg3(a) : '<h3>' + esc(a.texto) + '</h3>' + (a.mais ? '<p class="st-lead">' + esc(a.mais) + '</p>' : '') +
      (nums.length ? '<div class="st-nums">' + nums.map(function (n) { return '<span><small>' + esc(n[0]) + '</small><b>' + esc(n[1]) + '</b></span>'; }).join('') + '</div>' : '')) +
      (fs.length ? '<p class="st-fonte">Fonte: ' + fs.map(function (f) { var u = urlSegura(f.url); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(f.nome) + '</a>' : esc(f.nome); }).join(', ') + '</p>' : '') + '</div>';
  }
  // 21/12 (Diego: "o boletim Focus precisa ficar um pouco melhor organizado"): texto de projeções ("X (antes: Y)")
  // vira um quadro de números grandes lado a lado, um por projeção e ano, com o "antes" e a seta embaixo
  function projecoesAg3(txt) {
    var lim = function (x) { return semEmoji(String(x || '')).replace(/[*_▲▼]/g, '').replace(/\s+/g, ' ').trim(); };
    var num = function (x) { var m = /-?\d+(?:\.\d{3})*(?:,\d+)?/.exec(String(x || '')); return m ? parseFloat(m[0].replace(/\./g, '').replace(',', '.')) : NaN; };
    var cards = [], usadas = [];
    String(txt || '').replace(/\r/g, '').split('\n').forEach(function (l, i) {
      var m = /^\s*[•\-]\s*\*([^*:]{1,40}):?\*:?\s*(.+)$/.exec(l); if (!m) return;
      var k = lim(m[1]), v = lim(m[2]), achou = 0;
      // 28/12: "R$ 5,68 no fim de 2026 e R$ 5,55 no fim de 2027 (sem mudança)" tem dois valores num parêntese só, e o
      // segundo sumia do quadro. Só separa quando cada valor vem com o seu ano; "antes" que não dá para repartir fica em branco.
      var re = /([^()]*)\((antes:?\s*[^)]+|sem mudan[çc]a|est[áa]vel)\)/gi, q;
      while ((q = re.exec(v))) {
        var vals = [], rv = /((?:R\$|US\$)\s*)?(-?\d+(?:\.\d{3})*(?:,\d+)?\s*%?)/g, w;
        while ((w = rv.exec(q[1]))) { if (!w[1] && /^20\d{2}\s*$/.test(w[2])) continue; if (!vals.length || w[1] || /[,%]/.test(w[2])) vals.push({ m: w[1], n: w[2], i: w.index }); }
        if (!vals.length) continue;
        vals.forEach(function (x, z) { x.ano = (/\b(20\d{2})\b/.exec(q[1].slice(x.i + String(x.m || '').length + x.n.length, z + 1 < vals.length ? vals[z + 1].i : undefined)) || [])[1] || ''; });
        if (vals.length > 1 && !vals.every(function (x) { return x.ano; })) { vals.length = 1; vals[0].ano = (/\b(20\d{2})\b/.exec(q[1].slice(vals[0].i + vals[0].n.length)) || [])[1] || ''; }
        var igual = !/^antes/i.test(q[2]), ans = igual ? [] : [q[2].replace(/^antes:?\s*/i, '').trim()];
        if (vals.length > 1 && !igual) { ans = ans[0].split(/\s+e\s+|\s*;\s*/).map(function (x) { return x.replace(/\s*(?:no fim de|para|em)?\s*\b20\d{2}\b/, '').trim(); }); if (ans.length !== vals.length) ans = []; }
        vals.forEach(function (x, z) {
          var ano = x.ano || (/\b(20\d{2})\b/.exec(k) || [])[1] || '';
          var curto = (/\(([^)]+)\)/.exec(k) || [])[1] || k.replace(/\s*\b20\d{2}\b/, '');
          var vv = (x.m ? x.m.trim() + ' ' : '') + x.n.replace(/\s+/g, ''), an = ans[z] || '';
          var a = num(an), b = num(x.n), dir = an && !isNaN(a) && !isNaN(b) ? (b > a ? 1 : b < a ? -1 : 0) : 0;
          cards.push({ r: curto.trim() + (ano && curto.indexOf(ano) < 0 ? ' ' + ano : ''), v: vv, antes: an, igual: igual, dir: dir, dolar: /d[óo]lar/i.test(k), k: k, ano: ano, b: b, a: igual ? b : isNaN(a) ? null : a });
          achou++;
        });
      }
      if (achou) usadas.push(i);
    });
    if (cards.length < 2) return null;
    var resto = String(txt || '').replace(/\r/g, '').split('\n').filter(function (l, i) { return usadas.indexOf(i) < 0; }).join('\n');
    var html = '<div class="st-proj">' + cards.map(function (c) {
      var cor = c.dolar && c.dir ? (c.dir > 0 ? ' c-up' : ' c-dn') : '';
      return '<span><small>' + esc(c.r) + '</small><b class="' + cor.trim() + '">' + esc(c.v) + '</b><em class="' + cor.trim() + '">' +
        (c.antes ? (c.dir > 0 ? '▲ ' : c.dir < 0 ? '▼ ' : '') + 'antes ' + esc(c.antes) : c.igual ? 'sem mudança' : '') + '</em></span>';
    }).join('') + '</div>';
    return { html: html, resto: resto, n: cards.length, cards: cards };
  }
  // 28/12 (Diego: "o que foi postado hoje do boletim Focus não foi o que eu havia aprovado"): o robô do focus.json atrasou e o
  // cartão caía no modelo comum, sem avisar. Sem o arquivo da semana, o quadro aprovado sai com os números do próprio texto;
  // projeção que o texto não traz fica de fora (nunca completa com número velho).
  function focusDoTexto(pj) {
    if (!pj || !pj.cards) return null;
    var IND = [['IPCA', '%', /ipca/i], ['PIB', 'var. %', /\bpib\b/i], ['Câmbio', 'R$/US$', /d[óo]lar|c[âa]mbio/i], ['Selic', '% a.a.', /selic/i]], anos = [];
    var itens = IND.map(function (d) {
      var o = { k: d[0], u: d[1], anos: {} };
      pj.cards.forEach(function (c) { if (d[2].test(c.k) && c.ano && !isNaN(c.b) && !o.anos[c.ano]) { o.anos[c.ano] = { v: c.b, ant: c.a }; if (anos.indexOf(c.ano) < 0) anos.push(c.ano); } });
      return o;
    });
    if (anos.length > 2 || itens.some(function (o) { return !Object.keys(o.anos).length; })) return null; // o quadro só sai com os quatro indicadores
    return { anos: anos.sort(), itens: itens };
  }
  // 21/12 noite (Diego: "talvez valha deixar o Story como seria o post compartilhado, pois o post está melhor explicado"):
  // o Story da Mesa sai do MESMO conteúdo da imagem de Enviar (infoDaLinha + prepararCartao): número grande, esperado e
  // antes, tabela, leitura e "O que é...? / Por que é importante saber?". O que não cabe continua em outro Story do mesmo
  // assunto. Cada pedaço é uma unidade { h, nova, tit, g }: "nova" abre tela própria, "tit" anda com o que vem depois e
  // as do mesmo grupo "g" ficam juntas quando cabem numa tela.
  function frStory(x) { return glossar(esc(semEmoji(String(x || '')))); }
  function partesStory(b) { return setasStory(b.partes && b.partes.length ? b.partes.map(function (q) { var t = esc(String(q.t || '')); return q.b ? '<b>' + t + '</b>' : t; }).join(' ').replace(/\s+([.,;:])/g, '$1') : frStory(b.x)); }
  function setasStory(h) { return h.replace(/▲/g, '<span class="c-up">▲</span>').replace(/▼/g, '<span class="c-dn">▼</span>'); }
  function numeroStory(o) {
    var duas = (o.duas || []).filter(function (q) { return q && q[1]; });
    return '<div class="st-num"><small>' + esc(o.rot || '') + '</small><div class="st-num-l"><strong class="' + (o.cor && o.cor !== 'eq' ? 'c-' + o.cor : '') + (String(o.num).length > 12 ? ' st-num-m st-num-p' : String(o.num).length > 9 ? ' st-num-m' : '') + '">' + esc(o.num) + '</strong>' + (o.selo ? '<i class="st-selo' + (o.cor && o.cor !== 'eq' ? ' c-' + o.cor : '') + '">' + esc(o.selo) + '</i>' : '') + '</div></div>' +
      (duas.length ? '<div class="st-nums">' + duas.map(function (q) { return '<span><small>' + esc(q[0]) + '</small><b>' + esc(q[1]) + '</b></span>'; }).join('') + '</div>' : '');
  }
  function unidadesStory(info) {
    var u = [], gi = 0, up = function (x) { x = String(x || '').trim(); return x.charAt(0).toUpperCase() + x.slice(1); };
    var ASS = /^\s*(mesa de c[âa]mbio|informa[çc][ãa]o para decis[õo]es financeiras)\.?\s*$/i, HORA = /^(\d{1,2}[:h]\d{2}|\d{1,2}h|sem hora|hoje)$/i, fontes = [];
    var p = function (h, o) { u.push(Object.assign({ h: h }, o || {})); };
    var linha = function (k, v) { return '<p class="st-tl"><span>' + esc(up(String(k).trim())) + '</span><b>' + v + '</b></p>'; };
    (info.capaDestaque || []).forEach(function (c) { p('<div class="st-cd"><small>' + esc(c.rot) + '</small><b>' + esc(c.t) + '</b>' + (c.num ? '<strong>' + esc(c.num) + '</strong>' : '') + (c.sub ? '<em>' + esc(c.sub) + '</em>' : '') + (c.x ? '<p>' + esc(c.x) + '</p>' : '') + '</div>', { g: 'cd' }); });
    if (info.tipo === 'dado') p(numeroStory({ rot: info.rotAtual || 'Resultado', num: info.atual, cor: info.cor, selo: info.selo, duas: [['Esperado', info.projecao], ['Antes', info.anterior]] }));
    if (info.tipo === 'motivo') p(numeroStory({ rot: info.rotNum || 'Dólar agora', num: info.num, cor: info.cor, selo: info.selo, duas: [[info.rotCot || 'Cotação', info.cotacao], ['Fechamento de ontem', info.ontem]] }));
    if (info.tipo === 'dado' && info.texto) p('<p class="st-p">' + frStory(info.texto) + '</p>');
    (info.blocos || []).forEach(function (b) {
      var tx = b.x || (b.partes || []).map(function (q) { return q.t; }).join(''); if (tx && ASS.test(tx)) return;
      var g = 'g' + (++gi);
      if ((b.k && /^\s*(fonte|refer[êe]ncias?)\s*:?\s*$/i.test(b.k)) || (!b.k && /^\s*(fonte|refer[êe]ncias?)\s*:/i.test(tx) && tx.length < 200)) { fontes.push(tx.replace(/^\s*(fonte|refer[êe]ncias?)\s*:\s*/i, '')); return; }
      if (b.t === 'titulo') { var pal = function (x) { return semEmoji(x).toLowerCase().split(/[^0-9a-zà-ú]+/).filter(Boolean); }, tP = pal(info.manchete); if (!/^\s*hoje\s*:?\s*$/i.test(b.x) && pal(b.x).every(function (w) { return tP.indexOf(w) >= 0; })) return; // não repete o título do Story
        p('<h4 class="st-h4">' + esc(/[a-zà-ú]/.test(b.x) ? up(b.x) : up(String(b.x).toLowerCase())) + '</h4>', { tit: true }); return; }
      if (b.t === 'linhas') {
        if (b.itens.length <= 3 && b.itens.every(function (it) { return /^esperad[oa]:?\s+/i.test(it.v); })) {
          p('<div class="st-num"><small>Esperado</small></div><div class="st-nums">' + b.itens.map(function (it) { return '<span><small>' + esc(it.k) + '</small><b>' + esc(it.v.replace(/^esperad[oa]:?\s+/i, '')) + '</b>' + (it.ant ? '<small class="st-ant">antes ' + esc(it.ant) + '</small>' : '') + '</span>'; }).join('') + '</div>'); return; }
        // 22/12 (Diego): a tabela tem as mesmas setas e cores do post
        b.itens.forEach(function (it) { var sg = it.sg === 'up' ? '▲ ' : it.sg === 'dn' ? '▼ ' : ''; var cl = /^(up|dn)$/.test(it.sg || '') ? 'c-' + it.sg : ''; p(linha(it.k, it.so ? '<i class="' + cl + '">' + sg + esc(it.v) + '</i>' : esc(it.v) + (it.pct && String(it.v).indexOf(it.pct) < 0 ? ' <i class="' + cl + '">' + sg + esc(it.pct) + '</i>' : '')), { g: g }); }); return; }
      if (b.t === 'destaque') { p(numeroStory({ rot: b.rot, num: b.num }) + (b.apoio ? '<p class="st-apoio">' + esc(b.apoio) + '</p>' : '') + (b.resto ? '<p class="st-p">' + frStory(b.resto) + '</p>' : '')); if (b.fonte) fontes.push(b.fonte); return; }
      if (b.t === 'vies') { p('<div class="st-num"><small>' + esc(b.rot || 'Na abertura') + '</small><strong class="st-num-t' + (b.sg && b.sg !== 'eq' ? ' c-' + b.sg : '') + '">' + esc(b.x) + (b.sg === 'up' ? ' ▲' : b.sg === 'dn' ? ' ▼' : '') + '</strong></div>'); return; }
      if (b.t === 'lista') {
        var hs = b.itens.every(function (it) { return it.k && HORA.test(it.k.trim()); }) && (b.itens.length > 1 || b.agenda);
        b.itens.forEach(function (it) {
          var c = up(String(it.x || '').replace(/^\s*[-–•]\s*/, ''));
          p(hs ? '<p class="st-hl"><span>' + esc(up(it.k)) + '</span><span>' + frStory(c) + '</span></p>' : it.k ? '<div class="st-it"><b>' + esc(up(it.k)) + '</b><p>' + frStory(c) + '</p></div>' : '<p class="st-li">' + frStory(c) + '</p>', { g: g }); });
        return; }
      if (b.t === 'frase') { p('<blockquote class="st-q">' + frStory(b.x) + '</blockquote>'); return; }
      p('<p class="st-p">' + partesStory(b) + '</p>');
    });
    if (info.fonte) fontes.push(info.fonte);
    if (fontes.length) p('<p class="st-fonte">Fonte: ' + esc(fontes.filter(function (f, i, l) { return l.indexOf(f) === i; }).join('; ').replace(/\.$/, '')) + '</p>', { pe: true });
    if (info.aviso) p('<p class="st-fonte">' + esc(info.aviso) + '</p>', { pe: true });
    if (info.saber) p('<div class="st-saber"><h3>' + esc(info.saber.q) + '</h3><p>' + esc(info.saber.o) + '</p><i aria-hidden="true"></i><h4>Por que é importante saber?</h4><p>' + esc(info.saber.p) + '</p></div>', { nova: true, saber: true });
    [].concat(info.orientacao || []).forEach(function (o) { p('<div class="st-saber"><h3>' + esc(o.titulo) + '</h3>' + o.pars.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + (o.fecho ? '<p><b>' + esc(o.fecho) + '</b></p>' : '') + (o.pe ? '<p class="st-fonte">' + esc(o.pe) + '</p>' : '') + '</div>', { nova: true }); });
    return u;
  }
  // o que é só do app (não vai na imagem): o dólar na hora do fato e agora, e o Meu objetivo
  // 22/12 (Diego: "o lilás não orna com as cores do post"): a linha de cima do Story é a mesma do post: dia e hora em branco, o resto em cinza
  function etiAg3(info, em, resto) {
    var k = info && info.rotulo && window.SpotCartaoImagem && SpotCartaoImagem.rotulo ? SpotCartaoImagem.rotulo(info) : null;
    if (!k) k = { forte: diaLongo(F.dataISO(em)) + ' · ' + horaDe(em), resto: resto || '' };
    return '<p class="st-eti"><b>' + esc(k.forte) + '</b>' + (k.resto ? ' · ' + esc(k.resto) : '') + '</p>';
  }
  // "Dado · EUA": o país do próprio dado, igual no Story e na imagem
  function comPais(rot, pais) { var n = pais && (pais === 'US' ? 'EUA' : PAIS[pais]); return n ? rot + '  ·  ' + n : rot; }
  function historiaMesaAg3(k) {
    var pz = k.split(':'), ehTx = pz[0] === 'tx', data = pz[1], id = pz.slice(2).join(':'), x = diaDaChave(data), d = estado.dados;
    var t = ehTx ? textosDoDia(data).filter(function (y) { return String(y.id) === id; })[0] : null, f = !ehTx && x ? fatosDoDia(x.d).filter(function (y) { return y.id === id; })[0] : null; if (!t && !f) return null;
    var info = infoDaLinha(k); if (!info) return null; info = prepararCartao(info);
    var em = t ? (t.publicadoEm || t.criadoEm) : f.em, evs = x ? (x.d.agenda || []) : [];
    var ev = t ? (t.tipo === 'dado' ? eventoDoTexto(t, evs, true) : null) : evs.concat(x.d.linhaDoTempo || []).filter(function (e) { return e.id === f.id; })[0];
    var eti = etiAg3(info, em);
    // Boletim Focus: o quadro de projeções aprovado em 21/12, com a leitura em cima
    var pj = t && t.tipo === 'dado' ? projecoesAg3(t.texto) : null, u;
    if (pj) {
      var lei = /\*?Leitura:\*?\s*(.+)/i.exec(String(t.texto || '')), lt = lei ? textoPlano(lei[1]) : '';
      u = unidadesStory(Object.assign({}, info, { blocos: blocosDoTexto(pj.resto.split('\n').filter(function (l) { return !/^\s*\*?Leitura:/i.test(l); }).join('\n')) }));
      u.unshift({ h: pj.html }); if (lt) u.unshift({ h: '<p class="st-lead">' + esc(lt.charAt(0).toUpperCase() + lt.slice(1)) + '</p>' });
    } else u = unidadesStory(info);
    if (t) verNovidade('diego:texto:' + id, 'dg-' + id);
    // 29/12: a expectativa do mesmo dado entra aqui, sem repetir a projeção que já está ao lado do resultado
    if (AG5 && ev && !pj) { var od = ordemN(data), xp = od.par[t ? t.id : 'ev:' + ev.id], q = xp && esperaN(xp, ev);
      if (xp) verNovidade('diego:texto:' + xp.id, 'dg-' + xp.id);
      if (q && q.ler) { var iS = 0; while (iS < u.length && !u[iS].nova && !u[iS].pe) iS++; u.splice(iS, 0, { h: '<div class="st-it"><b>Como ler este dado</b><p>' + esc(maiuscula(q.ler)) + '</p></div>' }); } }
    var extra = [], ehDado = !!(ev && !pj && (f || t.tipo === 'dado')) || !!f;
    if (ehDado) {
      var serie = (x && x.d.serie) || [], vEm = precoNaHora(serie, em), cot = d && d.cotacao && d.cotacao.valor, ns = [];
      if (vEm != null) ns.push(['dólar às ' + horaDe(em), F.num(vEm, 3)]); if (cot != null && data === hojeData(d)) ns.push(['dólar agora', F.num(cot, 3)]);
      if (ns.length) extra.push({ h: '<div class="st-nums st-dol">' + ns.map(function (n) { return '<span><small>' + esc(n[0]) + '</small><b>' + esc(n[1]) + '</b></span>'; }).join('') + '</div>' });
      if (f && !f.agenda) { var ef = efeitoAg3(ev && ev.tipo ? ev : { titulo: f.titulo, texto: f.frase }); if (ef) extra.push({ h: '<p class="st-efe">' + esc(ef) + '</p>' }); }
      if (f && d) extra.push({ h: '<div class="st-obj">' + cartaoObjetivo(d) + '</div>', obj: true }); // texto do Diego não leva o Meu objetivo (regra dele, 21/12)
    }
    return { eti: eti, tit: info.manchete, u: u, extra: extra, texto: !!t };
  }
  // distribui as unidades em telas pela altura de verdade do celular; med(html) devolve a altura
  // cap1 = capa, cap = telas que continuam (com a seta no pé), capU = última tela do assunto (sem seta, cabe um pouco mais)
  function paginarStory(u, cap1, cap, med, capU) {
    var pg = [[]], uso = [0]; u.forEach(function (q) { q.a = med(q.h); });
    var abre = function () { pg.push([]); uso.push(0); };
    // tudo o que falta, com os fios que separam as explicações: se cabe inteiro na tela, ela é a última
    var resto = function (i) { return u.slice(i).reduce(function (n, q, z) { return n + q.a + (q.nova && z ? 34 : 0); }, 0); };
    for (var i = 0; i < u.length;) {
      var bl = [u[i]], j = i + 1; // título com o que vem depois, e grupo inteiro
      while (bl[bl.length - 1].tit && j < u.length && !u[j].nova) bl.push(u[j++]);
      var g = bl[bl.length - 1].g; if (g) while (j < u.length && u[j].g === g) bl.push(u[j++]);
      var n = pg.length - 1, alt = bl.reduce(function (n, q) { return n + q.a; }, 0) + (bl[0].nova && pg[n].length ? 34 : 0), // 34 = o fio que separa a explicação do texto de cima
         lim = function () { return pg.length === 1 ? cap1 : cap; };
      // a explicação abre tela própria depois da capa; nas outras, aproveita a tela se couber inteira
      if ((bl[0].nova && pg[n].length && (n === 0 || uso[n] + alt > cap)) || (!bl[0].pe && alt <= cap && uso[n] + alt > lim() && (pg[n].length || n === 0))) abre();
      var ut = pg.length - 1, falta = resto(i) + (u[i].nova && pg[ut].length ? 34 : 0);
      if (ut > 0 && uso[ut] + falta <= capU) { pg[ut] = pg[ut].concat(u.slice(i)); uso[ut] += falta; break; }
      if (alt > cap) { // não cabe nem numa tela vazia: parte entre os itens, com pelo menos dois juntos
        bl.forEach(function (q, z) { var m = pg.length - 1, junto = q.a + ((q.tit || (z === 0 && bl[1])) && bl[z + 1] ? bl[z + 1].a : 0); if (uso[m] + junto > lim() && (pg[m].length || m === 0)) { abre(); m++; } pg[m].push(q); uso[m] += q.a; });
      } else bl.forEach(function (q) { var m = pg.length - 1; if (q.nova && pg[m].length) uso[m] += 34; pg[m].push(q); uso[m] += q.a; });
      i = j;
    }
    // nenhuma tela com uma frase solta (a mesma regra das imagens): a tela quase vazia pega o último pedaço da anterior
    pg.forEach(function (l, k) {
      if (!k || !l.length || l[0].nova || uso[k] > cap * .3 || pg[k - 1].length < 2) return;
      var an = pg[k - 1], z = an.length - 1; while (z > 0 && ((an[z].g && an[z - 1].g === an[z].g) || an[z - 1].tit)) z--;
      if (z < 1 || an[z].nova) return; var mv = an.slice(z), h = mv.reduce(function (n, q) { return n + q.a; }, 0);
      if (uso[k] + h <= (k === pg.length - 1 ? capU : cap) && uso[k - 1] - h > uso[k]) { pg[k - 1] = an.slice(0, z); pg[k] = mv.concat(l); uso[k - 1] -= h; uso[k] += h; }
    });
    return { pg: pg, uso: uso };
  }
  function paginasMesaAg3(k, el, foto, seta, comObj) { // seta = altura da linha da seta nas telas que continuam (0 = assunto de uma tela só)
    seta = seta || 0;
    var h = historiaMesaAg3(k); if (!h) return ['<div class="st-mesa"></div>'];
    // comObj: o Meu objetivo não coube na folga de nenhuma tela; entra na conta das telas, antes da explicação (o Story de dado nunca fica sem ele)
    if (comObj) { var iE = 0; while (iE < h.u.length && !h.u[iE].nova && !h.u[iE].pe) iE++; h.extra = h.extra.filter(function (e) { if (e.obj) h.u.splice(iE, 0, e); return !e.obj; }); }
    var cab = h.eti + '<h3>' + esc(h.tit) + '</h3>', cont = '<p class="st-eti">2 de 3</p>';
    // mede no próprio Story, com a mesma largura e letra. Testa a letra normal e a um pouco mais junta (st-justo), e a foto
    // maior ou menor: fica com a que dá menos telas e, no empate, com a mais folgada
    var c = el.querySelector('.st-c'), m = document.createElement('div'); c.appendChild(m);
    var med = function (x) { m.innerHTML = '<div class="st-u">' + x + '</div>'; return m.firstChild.getBoundingClientRect().height; };
    var alt = c.clientHeight - 30, B = null, pads = foto === 'faixa' ? [126, 112, 36] : foto ? [Math.min(150, Math.max(84, innerHeight * .16)), 84, 56, 36] : [0], PMIN = foto === 'faixa' ? 112 : 36;
    ['', ' st-justo'].forEach(function (cl) {
      m.className = 'st-mesa st-mede' + cl; var hCab = med(cab), cap = alt - med(cont) - 6;
      pads.forEach(function (pd) { if (foto === 'faixa' && pd < PMIN && B && !B.passa) return; /* a faixa inteira só sai se nem com mais telas o texto couber */ var q = paginarStory(h.u.slice(), alt - pd - hCab - seta, cap - seta, med, cap), so = !q.pg[0].length, l1 = alt - pd - hCab - seta,
          // quanto passa da tela (o aviso do pé não pode empurrar nada para fora); até 5 px cabem na folga da medida
          passa = q.uso.reduce(function (n, x, i) { var p = x - (i ? cap - (i < q.pg.length - 1 ? seta : 0) : l1 + (pd - pads[pads.length - 1])); return Math.max(n, p > 5 ? Math.round(p) : 0); }, 0);
        if (!B || passa < B.passa || (B.passa === passa && (q.pg.length < B.r.pg.length || (q.pg.length === B.r.pg.length && B.so && !so)))) B = { passa: passa, r: q, pad: pd, cl: cl, hCab: hCab, cap: cap, so: so }; });
    });
    m.className = 'st-mesa st-mede' + B.cl;
    // dólar na hora e Meu objetivo: na última tela, se couberem; senão na primeira (nunca abrem tela nova)
    var r = B.r, pad = B.pad, livre = r.pg.map(function (l, i) { return (i ? B.cap : alt - pad - B.hCab) - (i < r.pg.length - 1 ? seta : 0) - r.uso[i]; }), z = r.pg.length - 1, folga = foto ? Math.max(0, pad - PMIN) : 0;
    h.extra.slice().sort(function (a, b) { return (b.obj ? 1 : 0) - (a.obj ? 1 : 0); }).forEach(function (e) { e.a = med(e.h); e.em = livre[z] + (z ? 0 : folga) >= e.a ? z : livre[0] + folga >= e.a ? 0 : -1; if (e.em >= 0) livre[e.em] -= e.a; });
    if (livre[0] < 0) pad = Math.max(36, pad + livre[0]);
    c.removeChild(m);
    if (!comObj && h.extra.some(function (e) { return e.obj && e.em < 0; })) return paginasMesaAg3(k, el, foto, seta, true);
    var nt = r.pg.length;
    return r.pg.map(function (l, i) {
      var ex = h.extra.filter(function (e) { return e.em === i; }), un = function (q, z) { return '<div class="st-u' + (q.nova && z ? ' st-fio' : '') + '">' + q.h + '</div>'; }, pe = l.filter(function (q) { return q.pe; });
      var dentro = l.filter(function (q) { return !q.pe; }).concat(ex, pe).map(un).join('');
      return { saber: l.some(function (q) { return q.saber; }), pad: i ? 0 : pad, h: '<div class="st-mesa' + B.cl + (h.texto ? ' st-texto' : '') + (i ? ' st-cont' : '') + '">' + (i ? '<p class="st-eti"><span>' + esc(h.tit) + '</span><span>' + (i + 1) + ' de ' + nt + '</span></p><div class="st-meio">' + dentro + '</div>' : cab + dentro) + '</div>' };
    });
  }
  // a mesma seta fina das imagens do Enviar: "este assunto continua". A última tela do assunto não tem
  var SETA_ST = '<div class="st-segue" role="img" aria-label="Este assunto continua na próxima tela"><svg viewBox="0 0 56 18" width="56" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 9h53M46 1.5 54 9l-8 7.5"/></svg></div>';
  // a fala mais comprida do $pot nos Stories: as telas são medidas com ela, para nenhuma fala tomar o lugar do texto
  var FALA_MAIOR = 'Toque à direita para continuar. Para pular o assunto, deslize para o lado.';
  function mostrarStoryAg3() {
    var st = ST_AG3; if (!st) return;
    var sl = st.sl, s = sl[st.i], nm = sl.filter(function (x) { return x.tipo === 'mesa'; }).length, ehC = s.tipo === 'caro', na = ehC ? 0 : sl.length - nm, ehM = s.tipo === 'mesa';
    var rotM = ehC ? 'Dólar no ano' : nm ? 'Notícias · ' + (ehM ? (st.i + 1) + ' de ' + nm : 'vista') : '', rotA = na ? 'Agenda' + (ehM ? '' : ' · ' + (st.i - nm + 1) + ' de ' + na) : '';
    var corpo = '', fala = '', bts = '', foto = null, pgs = null, np = 1, pg = 0;
    if (ehM && !s.midia && !s.analise) {
      // as telas do assunto são medidas dentro do Story, com o pé do mesmo tamanho; st.pg = -1 é "a última" (voltando do seguinte)
      foto = fotoStoryAg3(s.chave); st.el.innerHTML = '<div class="st-topo"><div class="st-barras"><i></i></div><div class="st-rot"><span>Notícias</span></div></div><div class="st-c"></div><div class="st-pe"><div class="st-fala"><span class="st-spot"></span><p>' + FALA_MAIOR + '</p></div><div class="st-bts"><button type="button" class="st-bt">Enviar</button></div></div>';
      pgs = paginasMesaAg3(s.chave, st.el, foto && foto.url ? (foto.faixa ? 'faixa' : true) : false);
      // 21/12 (Diego): seta nas telas que continuam. Ela ocupa 28 px no pé, e só a última tela, sem seta, usa a altura toda
      if (pgs.length > 1) pgs = paginasMesaAg3(s.chave, st.el, foto && foto.url ? (foto.faixa ? 'faixa' : true) : false, 28);
      np = pgs.length; if (st.pg < 0 || st.pg >= np) st.pg = np - 1; pg = st.pg;
    } else st.pg = 0;
    st.np = np;
    // um tracinho por assunto; o do assunto aberto é mais largo e vai enchendo a cada tela dele
    var barras = sl.map(function (x, j) { var a = j === st.i, dentro = a && np > 1 ? '<u style="width:' + Math.round((pg + 1) / np * 100) + '%" data-parte="' + (pg + 1) + '/' + np + '"></u>' : ''; return '<i class="' + (j < st.i ? 'vis' : a ? 'at' : '') + (dentro ? ' partes' : '') + (j === nm && nm ? ' sep' : '') + '"' + '' + '>' + dentro + '</i>'; }).join('');
    if (ehM) {
      if (s.analise) { corpo = slideAnaliseAg3(s.analise); var dv = s.analise.fechamento || precoNaHora(estado.dados.serie, s.em) == null ? L.variacao(estado.dados.cotacao || {}) : (valorEm(estado.dados.serie, s.em) / estado.dados.cotacao.fechamentoAnterior - 1) * 100; foto = fotoFaixa(null, Math.abs(dv || 0) < 0.3 ? 'eq' : sinal(dv)); }
      else if (s.midia && s.midia.v) { corpo = slideVideoAg3(s.midia); marcarAberto('md:' + s.midia.id); }
      else if (s.midia) { corpo = slideAudioAg3(s.midia); marcarAberto('md:' + s.midia.id); foto = { url: 'imagens/atalho-microfone.jpg' }; }
      else { corpo = pgs[pg].h; marcarAberto(s.chave); if (pg) foto = null; }
      fala = s.midia && s.midia.v ? 'Toque na capa para ver o vídeo. Para sair, toque no X ou deslize para baixo.' : s.midia ? 'Toque no play para ouvir aqui. Para sair, toque no X ou deslize para baixo.' : st.i === 0 ? 'Toque do lado para passar.' + (na ? ' Depois da Mesa vem a Agenda.' : '') : st.i === nm - 1 && na ? 'Depois deste, a Agenda do dia.' : 'Toque à direita para o próximo, à esquerda para voltar.';
      if (np > 1 && pg < np - 1) fala = pgs[pg + 1].saber ? 'Toque à direita e eu explico o que é e por que importa.' : FALA_MAIOR;
      // 21/12 (Diego: "sobre o envio do áudio, sim"): o Story do áudio também tem o Enviar (imagem e vídeo do áudio)
    // 21/12 (Diego, prévia anotada): o play do cartão toca o áudio aqui mesmo; embaixo, "Ver no gráfico" e "Enviar"
    bts = s.analise ? '<button type="button" class="st-bt st-claro" data-st-fechar>Voltar à Agora</button>' : s.midia && s.midia.v ? '<button type="button" class="st-bt st-claro" data-st-video>Ver o vídeo</button>' + (videoEnviavel(s.midia.v) ? '<button type="button" class="st-bt" data-st-enviar>Enviar</button>' : '') : s.midia ? '<button type="button" class="st-bt st-claro" data-st-grafico>Ver no gráfico</button>' + (EM_WEB && window.SpotCartaoImagem ? '<button type="button" class="st-bt" data-st-enviar>Enviar</button>' : '') :
        (/^ft:/.test(s.chave) ? '<button type="button" class="st-bt st-claro" data-st-grafico>Ver no gráfico</button>' : '<button type="button" class="st-bt st-claro" data-st-fechar>Voltar à Agora</button>') +
        (EM_WEB && window.SpotCartaoImagem ? '<button type="button" class="st-bt" data-st-enviar>Enviar</button>' : '');
    } else if (ehC) {
      corpo = slideCaroAg3(s.caro); fala = 'Comparo só com o que já aconteceu. Não é previsão.';
      bts = '<button type="button" class="st-bt st-claro" data-st-fechar>Voltar à Agora</button>' + (EM_WEB && window.SpotCartaoImagem ? '<button type="button" class="st-bt" data-st-enviar>Enviar</button>' : '');
    } else {
      var e = s.ev, hj = F.dataISO(agoraRef(estado.dados).toISOString()), ehHoje = F.dataISO(e.em) === hj;
      var xe = AG5 ? ordemN(hojeData(estado.dados)).espera[e.id] : null, qe = xe && esperaN(xe, { titulo: e.tit }); if (xe) verNovidade('diego:texto:' + xe.id, 'dg-' + xe.id);
      corpo = '<div class="st-ag"><p class="st-eti"><b>Agenda</b> · ' + (e.atrasado ? 'Aguardando o resultado' : 'Vem aí') + '</p><div class="st-ag-h"><span class="st-fd"><b>' + (ehHoje ? 'Hoje' : esc(diaCurto(F.dataISO(e.em)))) + '</b><span>' + esc(horaDe(e.em).replace(/h00$/, 'h')) + '</span></span><h3>' + esc(e.tit) + '</h3></div>' +
        (e.desc ? '<p class="st-ag-d">' + esc(e.desc) + '</p>' : '') + (qe && qe.ler ? '<p class="st-ag-d">' + esc(maiuscula(qe.ler)) + '</p>' : '') + (e.ef ? '<p class="st-efe">' + esc(e.ef) + '</p>' : '') +
        (s.depois.length ? '<p class="st-dep">Depois</p><ul class="st-dep-l">' + s.depois.map(function (x) { return '<li><span>' + (F.dataISO(x.em) === hj ? 'Hoje' : esc(diaCurto(F.dataISO(x.em)))) + '<br>' + esc(horaDe(x.em)) + '</span><b>' + esc(x.tit) + '</b></li>'; }).join('') + '</ul>' : '') + '</div>';
      fala = e.atrasado ? 'Passou da hora e o resultado ainda não chegou. Quando chegar, eu conto em Notícias.' : e.fecha ? 'Às 17h eu conto como foi o dia.' : 'É isso que vem por aí.';
      bts = '<button type="button" class="st-bt st-claro" data-st-agenda>Ver a Agenda</button><button type="button" class="st-bt" data-st-fechar>Fechar</button>';
    }
    corpo = telaUSD(corpo);
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) fala = fala.replace('toque no X ou deslize para baixo', 'clique no X ou fora do cartão').replace(' Para pular o assunto, deslize para o lado.', '').replace(/\bToque\b/g, 'Clique');
    var fu = document.getElementById('ag3-fundo'); if (fu) { if (foto && foto.url) fu.firstChild.style.backgroundImage = 'url("' + foto.url + '")'; else if (!pg) fu.firstChild.style.backgroundImage = ''; fu.children[1].disabled = !st.i && !st.pg; }
    var fundoFx = !!(foto && foto.faixa) && (pgs ? pgs[pg].pad < 100 : innerHeight < 700);
    st.el.classList.toggle('st-com-faixa', !!(foto && foto.faixa) && !fundoFx);
    st.el.classList.toggle('st-com-foto', foto && foto.url ? (foto.faixa ? 'faixa' : true) : false);
    st.el.innerHTML = (foto && foto.url ? '<div class="st-foto' + (foto.faixa ? ' st-faixa' + (fundoFx ? ' st-faixa-fundo' : '') : '') + '" aria-hidden="true" style="background-image:url(&quot;' + esc(foto.url) + '&quot;)"></div>' : '') + '<div class="st-topo"><div class="st-barras">' + barras + '</div><div class="st-rot"><span>' + esc(rotM) + '</span><span>' + esc(rotA) + '</span></div>' +
      '<button type="button" class="st-x" data-st-fechar aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="st-c">' + corpo + '</div><div class="st-pe">' + (pg < np - 1 ? SETA_ST : '') + '<div class="st-fala"><span class="st-spot" aria-hidden="true"></span><p>' + esc(fala) + '</p></div><div class="st-bts">' + bts + '</div></div>';
    try { var sp = st.el.querySelector('.st-spot'); sp.innerHTML = SpotDesenho.svg('st-'); var sv = sp.querySelector('svg'); SpotDesenho.aplicar(sv, 'st-', { olhos: 'neutral', etiqueta: null, legenda: '' }); } catch (x) {}
        st.el.scrollTop = 0;
    st.el.classList.toggle('st-sem-foto', !!pgs && pg > 0);
    if (ehC) graficoCaroAg3(s.caro.leitura);
    if (pgs && foto) st.el.querySelector('.st-c').style.paddingTop = 20 + pgs[pg].pad + 'px';
  }
  // "Ver no gráfico" (Diego): fecha os Stories e mostra o ponto do item no gráfico da Agora
  function piscarPontoAg3(id, midia) {
    if (!id) return; var q = window.CSS && CSS.escape ? CSS.escape(id) : id;
    var els = document.querySelectorAll(midia ? '#p-agora [data-midia="' + q + '"]' : '#fig .fato[data-id="' + q + '"]'); if (!els.length) return;
    els.forEach(function (el) { el.classList.remove('ag3-pisca'); void el.getBoundingClientRect(); el.classList.add('ag3-pisca'); setTimeout(function () { el.classList.remove('ag3-pisca'); }, 2600); });
  }
  // tocar passa de tela em tela; deslizar (assunto = true) vai direto ao próximo assunto, como nos Stories do Instagram
  function passarStoryAg3(dir, assunto) {
    var st = ST_AG3; if (!st) return;
    if (!assunto && st.pg + dir >= 0 && st.pg + dir < (st.np || 1)) { st.pg += dir; conta('toque/ag3-story-parte'); mostrarStoryAg3(); return; }
    if (assunto && dir < 0 && st.i === 0) { st.pg = 0; mostrarStoryAg3(); return; }
    var j = st.i + dir; if (j < 0) return; if (j >= st.sl.length) { fecharStoriesAg3(); return; }
    st.i = j; st.pg = dir < 0 && !assunto ? -1 : 0; conta('toque/ag3-story'); pararAudioAg3(); mostrarStoryAg3();
  }
  document.addEventListener('click', function (e) {
    if (!ST_AG3 || !e.target.closest || !e.target.closest('#ag3-st')) return;
    var st = ST_AG3, s = st.sl[st.i];
    if (e.target.closest('[data-st-fechar]')) { fecharStoriesAg3(); return; }
    if (e.target.closest('[data-st-agenda]')) { fecharStoriesAg3(); var tv = document.getElementById('t-vem'); if (tv) tv.click(); return; }
    if (e.target.closest('[data-st-ouvir]')) { if (s && s.midia) { var m = s.midia; verNovidade('diego:audio:' + (m.a.id || m.a.url), 'diego:audio:' + (m.a.id || m.a.url)); ouvirAudio({ url: m.a.url, titulo: m.titulo, em: m.em, dur: m.a.duracaoSeg }); } return; }
    if (e.target.closest('[data-st-grafico]') && s && s.midia) { var idM = s.midia.id; fecharStoriesAg3(); if (estado.aba !== 'agora') irPara('agora'); setTimeout(function () { piscarPontoAg3(idM, true); }, 120); return; }
    if (e.target.closest('[data-st-grafico]')) { var idF = s && s.chave ? s.chave.split(':').slice(2).join(':') : ''; fecharStoriesAg3(); if (estado.aba !== 'agora') irPara('agora'); setTimeout(function () { piscarPontoAg3(idF); }, 120); return; }
    if (e.target.closest('[data-st-tocar]')) { if (s && s.midia) tocarAudioAg3(s.midia, e.target.closest('[data-st-tocar]')); return; }
    if (e.target.closest('[data-st-enviar]') && s && s.caro) { conta('toque/caro-enviar'); enviarCartao(s.caro, 'caro'); return; }
    if (e.target.closest('[data-st-video]') && s && s.midia) { conta('toque/ag3-story-video'); abrirMidia(s.midia.id); return; }
    if (e.target.closest('[data-st-enviar]') && s && s.midia && s.midia.v) { conta('toque/ag3-story-enviar-video'); enviarVideo(s.midia.v.id); return; }
    if (e.target.closest('[data-st-enviar]') && s && s.midia) { conta('toque/ag3-story-enviar-audio'); enviarAudioAg3(s.midia); return; }
    if (e.target.closest('[data-st-enviar]')) { if (s && s.chave) { conta('toque/ag3-story-enviar'); enviarCartao(infoDaLinha(s.chave)); } return; }
    if (e.target.closest('button, a, input, label, select, [role="button"], [data-ct]')) return;
    var cx = st.el.getBoundingClientRect(); passarStoryAg3(e.clientX - cx.left < cx.width * 0.3 ? -1 : 1);
  });
  document.addEventListener('click', function (e) { // em volta do cartão, em tela larga: as setas passam, o resto fecha
    if (!ST_AG3 || !e.target.closest || !e.target.closest('#ag3-fundo')) return;
    var ir = e.target.closest('[data-st-ir]'); if (ir) passarStoryAg3(+ir.dataset.stIr); else fecharStoriesAg3();
  });
  // a janela mudou de tamanho: as telas do Story são medidas de novo (menos com o áudio tocando)
  (function () { var t = 0, l = innerWidth; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { if (ST_AG3 && !AU_AG3 && (innerWidth !== l || innerWidth >= 600)) mostrarStoryAg3(); l = innerWidth; }, 180); }); })();
  document.addEventListener('click', function (e) { if (ST_AG3 && e.target.closest && e.target.closest('#ag3-st .ag3-obj')) fecharStoriesAg3(); }, true);
  // 21/12 (Diego: "o usuário não pode se sentir preso"): deslizar para baixo fecha os Stories; para os lados, passa
  (function () { var x0 = null, y0 = null;
    document.addEventListener('touchstart', function (e) { if (!ST_AG3 || !e.target.closest || !e.target.closest('#ag3-st')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    document.addEventListener('touchend', function (e) { if (!ST_AG3 || x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = y0 = null;
      if (dy > 90 && dy > Math.abs(dx) * 1.3 && (document.getElementById('ag3-st') || {}).scrollTop <= 0) fecharStoriesAg3();
      else if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.3) passarStoryAg3(dx < 0 ? 1 : -1, true); }, { passive: true });
  })();
  document.addEventListener('keydown', function (e) { if (!ST_AG3) return; if (e.key === 'Escape') fecharStoriesAg3(); else if (e.key === 'ArrowRight') passarStoryAg3(1); else if (e.key === 'ArrowLeft') passarStoryAg3(-1); });
  // 20/12 (Diego): quando sai um dado, o $pot pequeno vai para o lado do ponto do dado no gráfico, depois para o texto do
  // último dado, e volta ao último preço. Faz isso enquanto a pessoa não tocou no texto ou no ponto (convite para tocar).
  var CANDLE_AG3 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.5v3M8 16v4.5"/><rect x="5.5" y="6.5" width="5" height="9.5" rx="1.2"/><path d="M16 7v3.5M16 17.5v3"/><rect x="13.5" y="10.5" width="5" height="7" rx="1.2" fill="currentColor"/></svg>';
  // 21/12 (Diego): ele desce até perto do ponto e DIZ o que saiu, num balão pequeno, sem cobrir a linha nem os números.
  // Uma visita por dado a cada abertura do app (a tela se refaz a cada cotação e ele não pode repetir sem parar).
  var tGuiaAg3 = [], visitouAg3 = {}, falaPt = null;
  function pontoDoFato(id) { return document.querySelector('#p-agora #fig .fato[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] .center'); }
  function semVezAg3() { return estado.aba !== 'agora' || !AG3 || telaSimples() || ocupado() || !!ST_AG3 || !!document.querySelector('.rc-fundo, .sroda, .tour, #p-agora .fita-graf.arrastando'); }
  function falaDoDadoAg3(id) {
    var f = fatosDoDia(estado.dados).filter(function (x) { return String(x.id) === String(id); })[0]; if (!f) return null;
    var fr = semEmoji(String(f.frase || '')).split(/\s*;\s*|\s+\(|\.\s+/)[0].replace(/[.\s]+$/, '');
    return { id: String(id), rot: 'Saiu às ' + horaDe(f.em).replace(/h00$/, 'h'), t: semEmoji(f.titulo || ''), s: fr && fr.length <= 72 ? fr : '' };
  }
  function guiarAg3() {
    var idU = idUltAg3(estado.dados || {}).replace(/^ult:/, ''); if (!idU || visitouAg3[idU]) return;
    tGuiaAg3.forEach(clearTimeout); tGuiaAg3 = [];
    var depois = function (f, ms) { tGuiaAg3.push(setTimeout(f, ms)); };
    var texto = function () { web.alvoAg3 = 'texto'; fecharBalaoAg3(); depois(function () { web.alvoAg3 = null; colocarSpot(); }, 3600); };
    var ir = function (n) {
      if (visitouAg3[idU]) return;
      if (semVezAg3()) { if (n < 60) depois(function () { ir(n + 1); }, 3000); return; } // espera a vez: outro balão, folha ou o dedo no gráfico
      visitouAg3[idU] = 1;
      var fala = pontoDoFato(idU) && falaDoDadoAg3(idU); if (!fala) return texto();
      falarNoPonto(fala); depois(texto, 7000);
    };
    depois(function () { ir(0); }, 1200);
  }
  function falarNoPonto(fala) { falaPt = fala; web.alvoAg3 = 'ponto'; if (conversa) conversa.pausar(true); colocarSpot(); piscarPontoAg3(fala.id); }
  function fecharBalaoAg3() {
    var b = document.querySelector('.ag3-balao'); if (b) b.remove();
    if (!falaPt) return; falaPt = null; if (web.alvoAg3 === 'ponto') web.alvoAg3 = null;
    if (conversa) conversa.pausar(estado.aba !== 'agora' || pregaoParado(estado.dados)); colocarSpot();
  }
  // lugar do $pot pequeno e do balão dentro do gráfico: o mais perto do ponto em que nada fica coberto. Se o balão inteiro
  // não cabe, vai só o nome do dado; se nem isso cabe, vai só o $pot (a fala do alto já conta o dado)
  function lugarNoGrafAg3(r, v) {
    var gf = document.querySelector('#p-agora .fita-graf'), fig = gf && gf.querySelector('#fig'), e = estado.escAg3; if (!fig || !e) return null;
    var cx = caixasGrafAg3(gf, '.ag3-tag, .ag3-mic, .ag3-anotar'), rf = fig.getBoundingClientRect(), px = r.left + r.width / 2, py = r.top + r.height / 2;
    var x0 = rf.left + 4, x1 = rf.left + e.W - 4, y0 = rf.top - 10, y1 = rf.top + e.H - e.pb + 2, vagas = [];
    for (var y = y0; y <= y1 - v.h; y += 4) for (var x = x0; x <= x1 - v.w; x += 4) {
      var dist = Math.hypot(Math.max(x - px, 0, px - x - v.w), Math.max(y - py, 0, py - y - v.h));
      if (dist <= 110 && !bateAg3(cx, x, y, v.w, v.h)) vagas.push({ x: x, y: y, d: dist });
    }
    vagas.sort(function (a, b) { return a.d - b.d; });
    var b = falaPt && document.querySelector('.ag3-balao'); if (!b) return vagas[0] || null;
    // perto do ponto, com o resultado do dado e sem passar por cima da linha do alerta; se não cabe, só o nome do dado
    var cxA = cx.slice(); gf.querySelectorAll('#fig .aviso-lin').forEach(function (l) { var q = l.getBoundingClientRect(); cxA.push([q.left, q.top - 2, q.right, q.bottom + 2]); });
    var cheio = [[230, ''], [206, ''], [176, ''], [150, '']], curto = [[215, 'curto'], [176, 'curto'], [140, 'curto']], achou = null;
    [[34, cxA, cheio], [70, cxA, cheio], [34, cxA, curto], [110, cxA, curto], [70, cx, cheio], [110, cx, curto]].some(function (t) { return t[2].some(function (j) {
      b.className = 'ag3-balao ' + j[1]; b.style.width = 'max-content'; b.style.maxWidth = j[0] + 'px';
      var w = Math.ceil(b.offsetWidth), h = b.offsetHeight;
      for (var k = 0; k < vagas.length && vagas[k].d <= t[0]; k++) {
        var g = vagas[k], dx = g.x + v.w + 5, ex = g.x - w - 5, meio = g.y + v.h / 2 - h / 2, cima = g.y - h - 3,
          ps = [[dx, meio], [dx, g.y + v.h - h], [dx, g.y], [ex, meio], [ex, g.y + v.h - h], [ex, g.y], [g.x + v.w / 2 - w / 2, cima], [g.x + v.w - w, cima], [x1 - w, cima], [g.x, cima]];
        for (var i = 0; i < ps.length; i++) { var bx = ps[i][0], by = ps[i][1];
          if (by === cima && (bx > g.x + v.w - 12 || bx + w < g.x + 12)) continue; // em cima, o balão precisa ficar sobre ele
          if (bx >= x0 && bx + w <= x1 && by >= y0 && by + h <= y1 && !bateAg3(t[1], bx, by, w, h)) { achou = { x: g.x, y: g.y, bx: bx, by: by }; return true; } }
      }
      return false;
    }); });
    if (!achou) { b.classList.add('sem-lugar'); return vagas[0] || null; }
    b.style.left = achou.bx.toFixed(1) + 'px'; b.style.top = achou.by.toFixed(1) + 'px'; return achou;
  }
  function balaoAg3() {
    var b = document.querySelector('.ag3-balao'); if (!falaPt) { if (b) b.remove(); return; }
    if (b && b.dataset.id === falaPt.id) return;
    if (b) b.remove();
    b = document.createElement('button'); b.type = 'button'; b.className = 'ag3-balao'; b.dataset.id = falaPt.id; b.setAttribute('aria-live', 'polite');
    b.innerHTML = (falaPt.rot ? '<small>' + esc(falaPt.rot) + '</small>' : '') + '<b>' + esc(falaPt.t) + '</b>' + (falaPt.s ? '<span>' + esc(falaPt.s) + '</span>' : '');
    document.body.appendChild(b);
  }
  document.addEventListener('click', function (e) { if (falaPt && e.target.closest && e.target.closest('.ag3-balao')) { e.stopPropagation(); abrirPontoAg3(falaPt.id); } }, true);
  // qualquer outro toque dispensa o balão (menos no ponto, que abre o Story, e no próprio $pot)
  document.addEventListener('pointerdown', function (e) { if (falaPt && e.target.closest && !e.target.closest('.ag3-balao, .sw, #fig .fato')) fecharBalaoAg3(); }, true);
  function vistoAg3() {
    var d = estado.dados; if (!d || !AG3) return; var id = idUltAg3(d); if (!id || !ultNovoAg3(d)) return;
    try { localStorage.setItem('spot-ag3-visto', id); } catch (x) {}
    tGuiaAg3.forEach(clearTimeout); tGuiaAg3 = []; fecharBalaoAg3(); web.alvoAg3 = null;
    document.querySelectorAll('.ag3-novo').forEach(function (el) { el.classList.remove('ag3-novo'); }); colocarSpot();
  }
  document.addEventListener('click', function (e) { if (AG3 && e.target.closest && e.target.closest('.ag3-pq, #fig .fato')) vistoAg3(); }, true);
  // o $pot do gráfico fica no último preço do Dia (círculo .agora-pt); nos outros períodos ele procura um lugar livre
  // 21/12 (Diego: "as linhas retas que avisam os acontecimentos complicam a cabeça do usuário"): saíram os marcos do alto,
  // com hora, nome e fio. Ficam os pontos em cima da linha do dólar, a linha do alerta e o microfone pequeno do áudio.
  // caixas do que não pode ser coberto no gráfico (na tela): letras, pontos, etiquetas e a linha, amostrada de 4 em 4 px
  function caixasGrafAg3(gf, mais) {
    var cx = [], sv = gf.querySelector('#fig svg'), por = function (e, f) { var r = e.getBoundingClientRect(); if ((r.width || r.height) && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none') cx.push([r.left - f, r.top - f, r.right + f, r.bottom + f]); };
    if (!sv) return cx;
    sv.querySelectorAll('text:not(.num-fato), .aviso-tag rect, .tag-valor rect, .market-point .center, .agora-pt, .ano-ext').forEach(function (e) { por(e, 2); });
    var m = sv.getScreenCTM();
    sv.querySelectorAll('path.linha, path.linha-espera').forEach(function (ln) {
      var tot = 0; try { tot = ln.getTotalLength(); } catch (e) {} if (!tot || !m) return;
      for (var d = 0; d <= tot; d += 4) { var q = ln.getPointAtLength(d), x = m.a * q.x + m.c * q.y + m.e, y = m.b * q.x + m.d * q.y + m.f; cx.push([x - 3, y - 3, x + 3, y + 3]); }
    });
    gf.querySelectorAll(mais || '.ag3-tag').forEach(function (e) { por(e, 2); });
    return cx;
  }
  function bateAg3(cx, x, y, w, h) { return cx.some(function (c) { return x < c[2] && x + w > c[0] && y < c[3] && y + h > c[1]; }); }
  // o traço de (x1,y1) a (x2,y2) passa por cima de alguma caixa? (folga = quanto pular na saída do ponto)
  function cortaAg3(cx, x1, y1, x2, y2, folga) {
    var t = Math.hypot(x2 - x1, y2 - y1);
    for (var q = folga; q < t - 1; q += 2) if (bateAg3(cx, x1 + (x2 - x1) * q / t, y1 + (y2 - y1) * q / t, 1, 1)) return true;
    return false;
  }
  // o áudio do Diego: a capa do microfone, menor, encostada no ponto da hora dele (em cima, embaixo ou um pouco ao lado),
  // sem cobrir a linha, os pontos nem os números
  function microfoneAg3() {
    var gf = document.querySelector('#p-agora .fita-graf'), fig = gf && gf.querySelector('#fig'), e = estado.escAg3, d = estado.dados;
    var old = gf && gf.querySelector('.ag3-marcos'); if (old) old.remove();
    if (!gf || !fig || !e || !d || estado.fita !== 'dia' || !ARRASTE || !ARRASTE.pts.length) return;
    var rg = gf.getBoundingClientRect(), rf = fig.getBoundingClientRect(), pts = ARRASTE.pts, cx = caixasGrafAg3(gf), html = '';
    midiaDoDia(hojeData(d)).filter(function (m) { return m.tipo === 'audio'; }).forEach(function (m) {
      // 22/12 (Diego: "meu áudio de hoje não apareceu no gráfico"): ele saiu às 8h38 e o gráfico começa às 9h. O áudio de
      // antes da abertura fica no começo da linha, e o de depois do fechamento, no fim dela; o aria-label diz a hora certa
      var h = Math.max(e.h0, Math.min(e.h1, horaNum(m.em)));
      var x = Math.max(pts[0].x, Math.min(pts[pts.length - 1].x, e.pl + (h - e.h0) / (e.h1 - e.h0) * (e.W - e.pl - e.pr))), y = yNaLinha(pts, x);
      var X = rf.left + x, Y = rf.top + y, w = 20, a = 26, lugar = null;
      var base = rf.top + e.H - e.pb - a - 1, topo = rf.top + 2, dir = rf.left + e.W - e.pr - w;
      // 22/12 (Diego): na mão, a miniatura rente à borda parecia entrar no celular; ela começa na margem dos textos ("R$")
      var num = document.querySelector('#p-agora .ag3-n'), esq = Math.max(rf.left + 3, num ? num.getBoundingClientRect().left : 0);
      // o lugar livre mais perto do ponto, para o fio ficar curto (o desvio para o lado pesa mais que o para cima ou para baixo)
      var melhor = 1e9, menos = 1e9, aperto = null;
      for (var dist = -6; dist <= 84; dist += 2) for (var tx = Math.min(dir, Math.max(esq, X - w / 2 - 56)); tx <= Math.min(dir, Math.max(esq, X - w / 2) + 56); tx += 6) [Y + dist, Y - dist - a].forEach(function (ty) {
        var custo = (dist < 6 ? 24 - dist : dist) + 1.5 * Math.abs(tx + w / 2 - X);
        if (custo >= melhor || dist < 2 && (ty < Y - 6 || tx < X + 6) || ty < topo || ty > base + 18) return;
        // quanto ela cobriria ali: um pedaço da linha pesa 1; um ponto ou um número, 8
        var cobre = cx.reduce(function (n, c) { return n + (tx < c[2] && tx + w > c[0] && ty < c[3] && ty + a > c[1] ? (c[2] - c[0] > 6.5 ? 8 : 1) : 0); }, 0);
        if (cobre) { if (cobre * 10 + custo < menos) { menos = cobre * 10 + custo; aperto = { x: tx, y: ty, apagado: true }; } return; }
        // o fio também não corta a linha do dólar nem os números, se houver outro lugar
        if (cortaAg3(cx, X, Y, tx + w / 2, ty > Y ? ty : ty + a, 8)) custo += 160;
        if (custo >= melhor) return;
        melhor = custo; lugar = { x: tx, y: ty };
      });
      // 22/12 (Diego): sem lugar livre, ela fica onde cobre menos e apagada, para o gráfico aparecer por baixo; o toque acende
      if (!lugar) lugar = aperto || { x: Math.max(esq, Math.min(dir, X - w / 2)), y: Math.max(topo, Math.min(base, Y + 8)), apagado: true };
      // encostar só na folga de uma letra ou da linha não apaga: apaga quando cobre de verdade
      if (lugar.apagado) lugar.apagado = cx.some(function (c) { return lugar.x < c[2] - 2 && lugar.x + w > c[0] + 2 && lugar.y < c[3] - 2 && lugar.y + a > c[1] + 2; });
      var lx = lugar.x - rg.left, ly = lugar.y - rg.top, py = Y - rg.top, px = X - rg.left, cima = ly + a < py, y0 = cima ? ly + a : ly, x0 = lx + w / 2;
      html += '<svg class="ag3-mic-fio' + (lugar.apagado ? ' apagado' : '') + '" aria-hidden="true"><path d="M' + px.toFixed(1) + ' ' + py.toFixed(1) + 'L' + x0.toFixed(1) + ' ' + y0.toFixed(1) + '"/><circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="2.5"/></svg>' +
        '<button type="button" class="ag3-mic' + (lugar.apagado ? ' apagado' : '') + '" data-midia="' + esc(m.id) + '" style="left:' + lx.toFixed(1) + 'px;top:' + ly.toFixed(1) + 'px" aria-label="Áudio do Diego às ' + horaDe(m.em) + ': ' + esc(m.titulo) + '"><i aria-hidden="true"></i></button>';
    });
    if (html) gf.insertAdjacentHTML('beforeend', '<div class="ag3-marcos">' + html + '</div>');
  }
  function yNaLinha(pts, x) {
    if (x <= pts[0].x) return pts[0].y;
    for (var i = 1; i < pts.length; i++) if (x <= pts[i].x) { var a = pts[i - 1], b = pts[i]; return b.x === a.x ? b.y : a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); }
    return pts[pts.length - 1].y;
  }
  // "Anotar alerta" procura um canto livre: ele não fica em cima da linha nem de um ponto (o ponto precisa aceitar o toque)
  function lugarAnotarAg3(gf, an) {
    an.style.left = an.style.top = an.style.bottom = ''; var e = estado.escAg3, r = an.getBoundingClientRect(); if (!e || !r.width) return;
    var rf = gf.querySelector('#fig').getBoundingClientRect(), rg = gf.getBoundingClientRect(), cx = caixasGrafAg3(gf, '.ag3-tag, .ag3-mic'), x1 = rf.left + e.W - e.pr - r.width - 4;
    [rf.top + e.H - e.pb - r.height - 6, rf.top + 4].some(function (y) {
      for (var x = rf.left + 26; x <= x1; x += 8) if (!bateAg3(cx, x, y, r.width, r.height)) { an.style.left = (x - rg.left).toFixed(1) + 'px'; an.style.top = (y - rg.top).toFixed(1) + 'px'; an.style.bottom = 'auto'; return true; }
      return false;
    });
  }
  // Tocar no ponto (Diego: "ele conta o que aconteceu") abre o Story daquele dado. Com dois pontos vizinhos, ou o ponto ao
  // lado do microfone, vale o mais perto do dedo. Sem Story para o fato, fica a marca de antes (hora, taxa e variação).
  function chaveFatoAg3(id) {
    var d = estado.dados, dia = d && hojeData(d), f = d && fatosDoDia(d).filter(function (x) { return String(x.id) === String(id); })[0]; if (!f) return null;
    var ks = (f.textoId ? ['tx:' + dia + ':' + String(f.textoId).replace(/^dg-/, '')] : []).concat('ft:' + dia + ':' + f.id);
    if (AG5) return chaveStoryN(ks[0], dia);
    var sl = slidesMesaAg3(dia); return ks.filter(function (k) { return sl.some(function (s) { return s.chave === k; }); })[0] || null;
  }
  function abrirPontoAg3(id) {
    var k = chaveFatoAg3(id); if (!k) return false;
    conta('toque/ag3-ponto'); usou('ponto3'); fecharBalaoAg3(); vistoAg3(); abrirStoriesAg3(k, { dia: hojeData(estado.dados) }); return true;
  }
  function tocouPontoAg3(e) {
    if (!AG3 || estado.fita !== 'dia' || !e.target.closest) return false;
    var alvo = e.target.closest('#p-agora #fig .fato, #p-agora .ag3-mic'); if (!alvo) return false;
    if (e.clientX || e.clientY) { var m = 1e9; document.querySelectorAll('#p-agora #fig .fato .center, #p-agora .ag3-mic').forEach(function (c) {
      var r = c.getBoundingClientRect(), dd = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (dd < m) { m = dd; alvo = c.closest('.fato') || c; } }); }
    if (alvo.dataset.midia) { conta('toque/audio-grafico'); marcarAberto('md:' + alvo.dataset.midia); abrirMidia(alvo.dataset.midia); return true; }
    return abrirPontoAg3(alvo.dataset.id);
  }
  function posSpotAg3() {
    try { microfoneAg3(); } catch (x) {}
    var gf = document.querySelector('#p-agora .fita-graf'), pt = gf && gf.querySelector('#fig .agora-pt'), tg = gf && gf.querySelector('.ag3-tag'), an = gf && gf.querySelector('.ag3-anotar');
    if (an) { an.style.display = estado.fita === 'dia' ? '' : 'none'; if (estado.fita === 'dia') try { lugarAnotarAg3(gf, an); } catch (x) {} }
    if (!tg) return;
    var old = gf.querySelector('.ag3-guia'); if (old) old.remove();
    if (!pt || estado.fita !== 'dia') { tg.style.display = 'none'; return; }
    var rg = gf.getBoundingClientRect(), rp = pt.getBoundingClientRect(), y = rp.top + rp.height / 2 - rg.top, x = rp.left + rp.width / 2 - rg.left, e = estado.escAg3, xa = rg.width - (e ? e.pr : 50) + 3;
    // 21/12 (Diego, foto do TestFlight): com 4 casas (5,6865) a etiqueta passava da borda da tela. Ela fica presa pela
    // direita, alinhada ao fim das taxas do eixo e nunca além da tela; assim a letra que carrega depois não a empurra para fora
    var axR = 0; gf.querySelectorAll('#fig text.eixo-d').forEach(function (t) { var r = t.getBoundingClientRect(); if (r.width) axR = Math.max(axR, r.right - rg.left); });
    var lim = Math.min(axR ? axR + 2 : rg.width - 4, innerWidth - rg.left - 6, rg.width - 2);
    tg.style.display = ''; tg.style.left = 'auto'; tg.style.right = Math.max(0, rg.width - lim).toFixed(1) + 'px'; tg.style.top = Math.round(y - 9) + 'px';
    xa = Math.min(xa, lim - tg.offsetWidth);
    gf.insertAdjacentHTML('beforeend', '<i class="ag3-guia" style="left:' + (x + 8).toFixed(1) + 'px;width:' + Math.max(0, xa - x - 10).toFixed(1) + 'px;top:' + y.toFixed(1) + 'px"></i>');
    // a etiqueta toma o lugar da taxa da grade que ficaria embaixo dela
    gf.querySelectorAll('#fig text.eixo-d').forEach(function (t) { var r = t.getBoundingClientRect(); t.style.visibility = Math.abs(r.top + r.height / 2 - rg.top - y) < 17 ? 'hidden' : ''; });
  }
  function renderAgora(d) {
    var c = d.cotacao, v = L.variacao(c);
    if (AG2) return renderAgora2(d);
    var preco = c && c.valor != null
      ? '<div class="preco"><span class="rs">R$</span>' + F.num(c.valor, c.casas || 3) + '</div>'
      : '<div class="preco indisp">Dado indisponível</div>';
    var varLinha = EM_WEB && c && c.valor != null
      ? '<div class="atualizado' + (d._viva ? '' : ' parado') + '"><i aria-hidden="true"></i>' + linhaAtualizado(d, c) + (v != null ? '<span class="sr">, ' + (v > 0 ? 'alta' : v < 0 ? 'queda' : 'estável') + ' de ' + F.pct(Math.abs(v)) + ' ' + refDia(d).sobre + '</span>' : '') + '</div>'
      : c && c.valor != null
      ? '<div class="var-linha">' + (v != null ? chipVar(v) + '<span>' + refDia(d).sobre + '</span><span>·</span>' : '') + '<span>' + horaDe(c.observadoEm) + ' · ' + esc(c.fonte) + '</span></div>'
      : '<div class="var-linha"><span>Última leitura indisponível</span></div>';
    var s = d.serie || [], ext = L.extremos({ serie: s, cotacao: {} }), ab = s[0];
    var mesma = !d._edicaoAntiga;
    // Ao vivo, mínima e máxima do dia vêm da própria fonte (mais completas que os pontos registrados).
    var vMin = d._viva && c.minima != null ? c.minima : (ext ? ext.min : null), vMax = d._viva && c.maxima != null ? c.maxima : (ext ? ext.max : null);
    var html = blocoAviso(d) +
      '<div class="agora-grid"><div class="agora-topo">' +
      (EM_WEB
        // 04/12 (pedido do Diego): a cotação vai na antena do $pot, no lugar do número grande; bandeira e "Atualizado" ao lado
        ? '<div class="ag-bloco"><div class="ag-hero"><div class="ag-info"><div class="par">' + parBandeiras() + '<div><b>' + esc(c.nome || 'Dólar à vista') + '</b></div></div>' +
          (c && c.valor != null ? '<span class="sr">R$ ' + F.num(c.valor, c.casas || 3) + '</span><div class="preco ag-preco" aria-hidden="true"><span class="rs">R$</span>' + F.num(c.valor, c.casas || 3) + '</div>' : '<div class="preco indisp">Dado indisponível</div>') + varLinha + '</div><div class="spot-slot" id="spot-slot"></div></div>' + fitaHTML(d, vMin, vMax, ab) + '</div>'
        : '<div class="par">' + parBandeiras() + '<div><b>' + esc(c.nome || 'Dólar à vista') + '</b><small>USD / BRL</small></div></div>' + preco + varLinha) +
      (EM_WEB ? contaTopo(d) + '<div class="ag-par">' + (CONVERSA ? '' : faixaConta(d) + chipAlerta()) /* 12/12 (Diego): a checklist fica só no botão da doca, sem linha na Agora */ + '</div>' : '') +
      // 06/12 (proposta): no app, o $pot conversa no lugar da linha de news
      (CONVERSA ? '<div class="conversa" id="conversa" aria-live="polite"></div>' :
      '<p class="resumo" id="news"' + (newsHTML(d) ? '' : ' hidden') + '>' + newsHTML(d) + '</p>' + (newsHTML(d) || EM_WEB ? '' : '<div style="height:16px"></div>')) +
      (EM_WEB ? '' : blocoDiego(d)) +
      '</div><div>' + (EM_WEB ? '<div class="fita-lista" id="fita-lista"></div>' + RODAPE :
      '<div class="card grafico"><div class="g-h"><h3>Dólar no dia' + (mesma || d._dataHoje ? '' : ' · ' + dataCurta(d.edicao.data)) + '</h3><div class="leg"><span><i></i>À vista</span><span><i class="ontem"></i>' + refDia(d).Nome + '</span></div></div>' +
      '<div class="fig" id="fig"><svg role="group" aria-label="Gráfico do dólar à vista no dia. Use as setas para ir de um ponto a outro."></svg></div>' +
      '<div class="cap" id="cap"></div>' +
      (EM_WEB ? '<button type="button" class="stats-dobra" data-dobra aria-expanded="' + !!estado.statsAberto + '"><span>Faixa do dia</span><b>' + (vMin != null && vMax != null ? 'R$ ' + F.num(vMin, 3) + ' a ' + F.num(vMax, 3) : 'sem dados') + '</b><i aria-hidden="true"></i></button>' : '') +
      '<div class="stats' + (EM_WEB && !estado.statsAberto ? ' recolhido' : '') + '">' +
        '<div><span>' + (ab ? horaDe(ab.em) : 'Abertura') + '</span><b>' + (ab ? F.num(ab.valor, ab.casas || 3) : '—') + '</b></div>' +
        '<div><span>Mínima</span><b>' + (vMin != null ? F.num(vMin, 4) : '—') + '</b></div>' +
        '<div><span>Máxima</span><b>' + (vMax != null ? F.num(vMax, 4) : '—') + '</b></div>' +
        '<div><span>' + refDia(d).Nome + '</span><b>' + (c.fechamentoAnterior ? F.num(c.fechamentoAnterior, 4) : '—') + '</b></div>' +
        // 10/12 (Diego): o atraso não precisa ficar à vista o tempo todo; aparece aqui, ao abrir o +
        (EM_WEB && d._viva && c.atrasoMin ? '<p class="stats-nota">Taxa com até ' + c.atrasoMin + ' min de atraso</p>' : '') +
      '</div></div>' +

      '<div class="atalhos">' +
        '<button class="atalho" type="button" data-foto="microfone" data-ir="vem" data-ancora="leitura">' + ILU_MIC + '<svg class="onda" viewBox="0 0 64 22" fill="#4C8DFF" aria-hidden="true"><rect x="0" y="9.5" width="1.6" height="3.0" rx=".8"/><rect x="4" y="8.5" width="1.6" height="5.0" rx=".8"/><rect x="8" y="7.0" width="1.6" height="8.0" rx=".8"/><rect x="12" y="8.0" width="1.6" height="6.0" rx=".8"/><rect x="16" y="5.0" width="1.6" height="12.0" rx=".8"/><rect x="20" y="2.5" width="1.6" height="17.0" rx=".8"/><rect x="24" y="6.0" width="1.6" height="10.0" rx=".8"/><rect x="28" y="1.0" width="1.6" height="20.0" rx=".8"/><rect x="32" y="4.0" width="1.6" height="14.0" rx=".8"/><rect x="36" y="7.0" width="1.6" height="8.0" rx=".8"/><rect x="40" y="5.5" width="1.6" height="11.0" rx=".8"/><rect x="44" y="8.0" width="1.6" height="6.0" rx=".8"/><rect x="48" y="9.0" width="1.6" height="4.0" rx=".8"/><rect x="52" y="7.5" width="1.6" height="7.0" rx=".8"/><rect x="56" y="9.5" width="1.6" height="3.0" rx=".8"/><rect x="60" y="10.0" width="1.6" height="2.0" rx=".8"/></svg><span class="ic">' + PLAY.split('</svg>')[0] + '</svg></span><span><b>Leitura do Diego</b><small>' + (d.leitura && d.leitura.audioUrl ? 'Áudio da Mesa' : 'Texto da Mesa') + '</small></span></button>' +
        '<button class="atalho" type="button" data-foto="nota" data-ir="consulta">' + ILU_NOTA + '<span class="ic leve">' + I.doc + '</span><span><b>Dados para consulta</b><small>Fechamento, PTAX e No Radar</small></span></button>' +
      '</div>' + RODAPE) + '</div></div>';
    $('#p-agora').innerHTML = html;
    ligarPlayer($('#p-agora .player'));
    fotosAtalhos();
    desenharGrafico();
    if (EM_WEB) renderFitaLista();
    if (EM_WEB) { estado.relogioBase = Date.now(); colocarSpot(); tictac(); }
    if (CONVERSA) ligarConversa(d);
  }

  // ---------- Conversa do $pot (06/12, proposta) ----------
  // As falas saem de lib/spot-conversa.js; aqui o painel entrega os dados do momento e faz as ações dos botões.
  var CONVERSA = EM_WEB && window.SpotConversa ? window.SpotConversa : null, conversa = null;
  function momentoDoDia(d) {
    var a = agoraRef(d), p = F.partesBR(a.toISOString()), w = new Date(F.dataISO(a.toISOString()) + 'T12:00:00-03:00').getUTCDay(), h = +p.hour + +p.minute / 60;
    if (w === 0 || w === 6) return 'fimdesemana';
    if (d.feriado || d.mercadoFechado) return 'feriado';
    if (h < 9) return 'antes';
    if (h >= 17.5) return 'depois';
    return 'aberto';
  }
  // 11/12 (Diego: "amanhã é sábado"): a fala de fecho olha o próximo dia útil (fim de semana e feriados nacionais
  // em que o câmbio não abre: fixos, Carnaval, Sexta-feira Santa e Corpus Christi, pela data da Páscoa)
  function feriadoBR(iso) {
    var md = iso.slice(5), y = +iso.slice(0, 4);
    if (['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].indexOf(md) >= 0) return true;
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var pascoa = Date.UTC(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1), dia = Date.UTC(y, +iso.slice(5, 7) - 1, +iso.slice(8, 10));
    return [-48, -47, -2, 60].some(function (n) { return dia === pascoa + n * 864e5; });
  }
  function utilAntes(iso) { var t = Date.parse(iso + 'T12:00:00Z'), x, w; do { t -= 864e5; x = new Date(t).toISOString().slice(0, 10); w = new Date(t).getUTCDay(); } while (w === 0 || w === 6 || feriadoBR(x)); return x; }
  function proximoUtil(iso) {
    var t = Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)), n = 0, fds = false, fer = false, x, w;
    do { t += 864e5; n++; x = new Date(t).toISOString().slice(0, 10); w = new Date(t).getUTCDay(); if (w === 0 || w === 6) fds = true; else if (feriadoBR(x)) fer = true; } while ((w === 0 || w === 6 || feriadoBR(x)) && n < 10);
    var NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    return { amanha: n === 1, nome: NOMES[w], fds: fds, feriado: fer };
  }
  function ctxConversa(d, disse) {
    var c = d.cotacao || {}, agora = agoraRef(d), ag = (d.agenda || []).slice().sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    var hojeISO = F.dataISO(agora.toISOString()), mom = momentoDoDia(d);
    var px = ag.filter(function (e) { return !e.resultado && new Date(e.em) > agora; })[0], proximo = null;
    if (px) {
      var nd = Math.round((new Date(F.dataISO(px.em) + 'T12:00:00-03:00') - new Date(hojeISO + 'T12:00:00-03:00')) / 864e5), pp = F.partesBR(px.em);
      proximo = { id: px.id, em: px.em, tipo: px.tipo, cenarios: px.cenarios || null, nome: px.nomeCurto || px.titulo, hoje: nd === 0, min: Math.round((new Date(px.em) - agora) / 60000),
        dia: nd === 1 ? 'amanhã' : (nd < 7 ? pp.weekday.replace('-feira', '') + ', ' : '') + 'dia ' + (+pp.day) };
    }
    var pend = ag.filter(function (e) { var dt = agora - new Date(e.em); return !e.resultado && F.dataISO(e.em) === hojeISO && dt > 0 && dt < 3 * 3600000 && /^(payroll|inflacao|dados-eua|fed|copom|dado-br)$/.test(e.tipo); }).slice(-1)[0];
    var vs = vencs().filter(function (x) { return diasAte(x.data) >= 0; })[0];
    if (AG3) { var cAt = contaDoTopo(); vs = cAt && cAt.id && cAt.venc ? vencs().filter(function (x) { return x.id === cAt.id; })[0] : null; } // o $pot fala do objetivo escolhido
    var pd = F.partesBR(d.edicao.data + 'T12:00:00-03:00');
    return { F: F, momento: mom, variacao: L.variacao(c), cotacao: c.valor, ontem: c.fechamentoAnterior, ref: refDia(d), resumo: mom === 'depois' || mom === 'fimdesemana' ? d.resumo : null,
      diaEdicao: pd.weekday.replace('-feira', ''), perfil: perfilDaConta(), usdCurto: usdCurto, valorTxt: valorTxt, contaDe: contaDe, difDe: difDe, fatos: fatosDoDia(d),
      proximo: proximo, aguardando: pend ? { id: pend.id, em: pend.em, nome: pend.nomeCurto || pend.titulo } : null,
      vencimento: vs ? { valor: vs.valor, moeda: vs.moeda, lado: vs.lado, nome: nomeFluxo(vs), viagem: tipoFluxo(vs) === 'viagem', quando: tipoFluxo(vs) === 'viagem' ? quandoTxt(diasAte(vs.data)).replace('vence', 'é') : quandoTxt(diasAte(vs.data)) } : null, ambos: ambosLados(),
      proxUtil: proximoUtil(F.dataISO(agoraRef(d).toISOString())), temAlerta: alertas().length > 0, alertas: alertas(), movimento: movimentoDesde, fezTour: jaUsou('tour'), noticiasHoje: noticiasDeHoje(d, hojeISO, agora), depoisDas6: +F.partesBR(agora.toISOString()).hour >= 6, leitura: !!(d.leitura && d.leitura.texto && !d._edicaoAntiga && mom !== 'fimdesemana'), rever: !!estado.verPregao, jaDisse: disse || {} };
  }
  // 14/12 (Diego): a edição de hoje (ou um texto do dia no carrossel da Mesa) já saiu?
  function noticiasDeHoje(d, hojeISO, agora) {
    var e = d.edicao || {};
    if (e.data === hojeISO && (!e.publicadaEm || new Date(e.publicadaEm) <= agora)) return true;
    try { return textosDoCarrossel(hojeISO).length > 0; } catch (x) { return false; }
  }
  // dólar no momento do fato e agora, pela linha do dia (só se há ponto antes do fato e passaram 3 min)
  function movimentoDesde(f) {
    var d = estado.dados, s = d && d.serie || [], c = d && d.cotacao, t = new Date(f.em).getTime();
    if (!c || c.valor == null || !s.length || new Date(s[0].em).getTime() > t || new Date(c.observadoEm).getTime() - t < 3 * 60000) return null;
    return { de: valorEm(s, f.em), para: c.valor };
  }
  function ligarConversa(d) {
    var fatos = fatosDoDia(d);
    if (!conversa) {
      conversa = CONVERSA.criar({ F: F, movimento: movimentoDesde, alvo: function () { var c = estado.dados && estado.dados.cotacao, a = alertas()[0]; return c && c.valor && a ? { valor: a.valor, agora: c.valor } : null; }, hoje: function () { return hojeData(d); }, roteiro: function (disse) { var ja = AG3 ? fatosNaTela() : []; return CONVERSA.roteiro(ctxConversa(estado.dados, disse)).filter(function (f) { return ja.indexOf(f.id) < 0; }); }, // o que já está escrito no "Por que mexeu?" o $pot não repete
       
        aoFalar: function (f) { var g0 = guiaAgora; guiaAgora = !!(f.novo || !/^(conv:|dica:|fim$|tour)/.test(f.id) || (g0 && /:cont$/.test(f.id))); /* 12/12 (Diego, 2ª): desce em TODA mensagem de atualização na parte em relevo (também ao reabrir e repetir); sobe só nos convites, dicas e no fecho */ /* 12/12 (Diego): toda fala que informa (fechamento, como foi o dia, fatos, próximo dado) desce o $pot e põe a placa em relevo; convites não */ var cvEl = document.getElementById('conversa'); if (cvEl) cvEl.classList.toggle('cv-novo', guiaAgora); /* 11/12 (Diego): também no "último dado" */ if (g0 !== guiaAgora || guiaAgora) reposicionar(guiaAgora ? 120 : 600); if (spot) { var sv = spot.el.querySelector('.sw-botao svg'); if (sv) try { SpotDesenho.pulsar(sv, spot.prefixo); } catch (x) {} }; if (f.novo) conta('conversa/novo'); marcarFala(f); } });
      conversa.montar($('#conversa'));
      conversa.comecar(fatos);
      conversa.pausar(estado.aba !== 'agora');
      return;
    }
    conversa.montar($('#conversa'));
    var novo = conversa.checar(fatos);
    if (novo) { estado.selFato = novo.id; soltarSelDepois(novo.id); desenharGrafico(); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cv-ir]');
    if (b) {
      e.stopPropagation(); var ir = b.dataset.cvIr; conta('conversa/' + ir.split(':')[0]);
      if (conversa) conversa.visto();
      if (ir.indexOf('grafico:') === 0) { estado.selFato = ir.slice(8); desenharGrafico(); var fig = $('#fig'); if (fig) fig.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      else if (ir === 'vem') irPara('vem');
      else if (ir === 'leitura') irPara('vem', 'leitura');
      else if (ir === 'mexeu') irPara('mexeu');
      else if (ir === 'lado') folhaPerfil();
      else if (ir === 'calc') { usou('calc'); folhaCalc(); }
      else if (ir === 'alerta') { usou('alerta'); folhaAlerta(); }
      else if (ir === 'tour') tour();
      else if (ir === 'mesa') irPara('mesa');
      else if (ir === 'vencs' || ir === 'anotar') { usou('vencs'); meuDolar.aba = 'venc'; meuDolar.form = ir === 'anotar' ? 'venc' : null; folhaMeuDolar(); }
      return;
    }
    if (conversa && e.target.closest('#conversa')) conversa.visto();
  }, true);
  // 12/12 (Diego): ao abrir o app depois de atualizações, um aviso (alerta batido, vencimento, recado) ou uma folha cobria a tela
  // e a conversa seguia por trás: quando a pessoa fechava, as mensagens em relevo já tinham passado e o $pot estava no alto.
  // Agora a conversa espera enquanto há algo por cima; ao fechar, retoma e o $pot desce de novo se a fala for de atualização.
  var cobertaAntes = false;
  setInterval(function () {
    if (!conversa) return;
    var coberta = !!document.querySelector('.folha-fundo.aberta, .aviso-g.on, .ouvir.on, .rc-fundo, .tour-luz');
    if (coberta === cobertaAntes) return; cobertaAntes = coberta;
    conversa.pausar(coberta || document.visibilityState === 'hidden' || estado.aba !== 'agora');
    if (!coberta && guiaAgora) reposicionar(120);
  }, 400);
  document.addEventListener('visibilitychange', function () { if (conversa) conversa.pausar(document.visibilityState === 'hidden' || estado.aba !== 'agora' || cobertaAntes); if (document.visibilityState !== 'hidden' && guiaAgora) reposicionar(120); /* 12/12: ao voltar para o app com a fala em relevo, o $pot desce de novo */ });

  // ---------- Topo: avisos (candle) e tour ----------
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-avisos]')) { e.stopPropagation(); usou('alerta'); if (AG3) { var alI = e.target.closest('[data-avisos]').getAttribute('data-al-i'); folhaAlerta3(alertas().length ? +(alI || 0) : undefined); } else if (EM_WEB && alertas().length) caixaAlerta(); else folhaAlerta(); return; }
    var aj = e.target.closest('[data-tour]'); if (aj) { e.stopPropagation(); if (AG3 && estado.aba === 'agora') abrirQAg4(aj); else tour(); }
  }, true);
  function usou(k) { try { var u = JSON.parse(localStorage.getItem('spot-usou')) || {}; u[k] = Date.now(); localStorage.setItem('spot-usou', JSON.stringify(u)); } catch (x) {} }
  function jaUsou(k) { try { return !!(JSON.parse(localStorage.getItem('spot-usou')) || {})[k]; } catch (x) { return false; } }

  // Tour (06/12, proposta): holofote sobre cada parte do app e o $pot explicando em uma frase.
  // Mesma ideia do driver.js e do Shepherd (bibliotecas abertas de tour), feito aqui em poucas linhas para não pesar o app.
  var PASSOS0 = [
    { alvo: '#conversa', aba: 'agora', t: 'Aqui eu converso com você', x: 'Conto como está o dia, qual é o próximo dado e o que ele pode fazer com o seu lado. Quando sai algo novo, eu interrompo e aviso.' },
    { alvo: '#fig', aba: 'agora', t: 'O gráfico do dia', x: 'A linha anda o dia todo. Cada ponto numerado é um fato: toque e eu conto o que aconteceu naquela hora. A linha pontilhada azul é o seu aviso de taxa.' },
    { alvo: EM_WEB ? '.fita-faixa .graf-alerta' : '#t-alertas', t: 'Alertas', x: 'Ligue e eu te aviso o que está acontecendo, mesmo com o app fechado. Aqui também você escolhe um valor e eu aviso quando o dólar chegar lá.' },
    { alvo: '#spot-slot', aba: 'agora', t: 'Toque em mim', x: 'Abro tudo o que sei fazer: por que mexeu, vem aí, consultas, seus vencimentos, a conta em reais e o contato da Mesa.' },
    { alvo: '#p-mesa .mesa-cards', aba: 'mesa', t: 'A Mesa', x: 'Os vídeos do Diego, o fato que mais mexeu em cada dia e tudo o que passou no app. Em cada linha, a seta envia como imagem.' },
    { alvo: '#p-vem .ag.prox, #p-vem .ag', aba: 'vem', t: 'Vem aí', x: 'A agenda dos próximos dados, com a hora de Brasília e quanto falta. Fica no meu menu.' },
    { alvo: '#leitura', aba: 'vem', t: 'Leitura do Diego', x: 'O que o Diego vai acompanhar no dia, em texto e, quando tem, em áudio.' },
    { alvo: '#p-consulta :is(.sec-h, .n-sec)', aba: 'consulta', t: 'Consultas', x: 'Fechamento do dólar, PTAX, euro e Ibovespa. Toque na data para ver outros dias, inclusive a PTAX de hoje. Também fica no meu menu.' },
    { alvo: '#termometros', aba: 'consulta', t: 'No Radar', x: 'EWZ, DXY e o que mais mexe lá fora, atualizando ao longo do dia. Toque em cada um e eu explico.' },
    { alvo: '.pane:not([hidden]) .quem-rodape', aba: 'consulta', t: 'Falar com a Mesa', x: 'Aqui você fala com o Diego e a equipe pelo WhatsApp, para tirar dúvidas. Fale com a Mesa para assessorar você na sua operação.' },
    { alvo: '.marca-bt', aba: 'agora', t: 'Menu da Mesa', x: 'Toque na marca ou deslize a tela para a direita: abre seu perfil, os alertas, seu lado, os vencimentos e o contato da Mesa.' },
    { alvo: '.doca .tabbar', t: 'A barra de baixo', x: 'Agora e Mesa. O resto fica no meu menu: é só tocar em mim.' },
    { alvo: '[data-tour]', aba: 'agora', t: 'Quer rever?', x: 'É só tocar aqui. Bom proveito.' }
  ];
  // 21/12 (Diego): o (?) volta ao topo da Agora nova, com o tour das partes dela
  var PASSOS_AG3 = [
    { alvo: '.ag3-b-dolar', aba: 'agora', t: 'O dólar agora', x: 'A taxa e a linha do dia. Cada ponto é algo que aconteceu: toque nele e eu conto. A etiqueta clara à direita é o dólar de agora.' },
    { alvo: '.ag4-al', aba: 'agora', t: 'Seu alerta', x: 'Escolha um preço e eu te aviso quando o dólar chegar lá, mesmo com o app fechado.' },
    { alvo: '.ag3-pq', aba: 'agora', t: 'Por que mexeu?', x: 'Aqui eu conto, em poucas linhas, por que o dólar mexeu hoje. Toque na seta e eu mostro o dia como Stories.' },
    { alvo: '.ag3-obj', aba: 'agora', t: 'Meu objetivo', x: 'Sua conta em dólar: quanto dá em reais hoje e quanto mudou desde que você anotou.' },
    { alvo: '.cab-eu', aba: 'agora', t: 'Seu perfil', x: 'Aqui ficam o seu nome e a sua foto, se quiser colocar uma.' },
    { alvo: '.marca-bt', aba: 'agora', t: 'Mesa de Câmbio', x: 'Toque em Mesa, na barra de baixo: abre os alertas e o contato. Fale com a Mesa para assessorar você na sua operação.' },
    { alvo: '.tabbar', t: 'A barra de baixo', x: 'Agora, Notícias, Agenda e Objetivo.' },
    { alvo: '[data-tour]', aba: 'agora', t: 'O que você quer ver?', x: 'Aqui você envia o gráfico, vê a semana, o mês ou o ano e revê estas dicas.' }
  ];
  function tour() {
    var PASSOS = AG3 ? PASSOS_AG3 : PASSOS0;
    usou('tour'); conta('toque/tour');
    if (conversa) conversa.pausar(true);
    var fundo = document.createElement('div'); fundo.className = 'tour'; fundo.innerHTML = '<div class="tour-luz"></div><div class="tour-bal" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(fundo);
    var i = 0, luz = fundo.querySelector('.tour-luz'), bal = fundo.querySelector('.tour-bal');
    function fim() { fundo.remove(); if (conversa) conversa.pausar(estado.aba !== 'agora'); reposicionar(50); }
    function ir(n) {
      i = n; if (i >= PASSOS.length) return fim();
      var p = PASSOS[i]; if (p.aba && estado.aba !== p.aba) irPara(p.aba);
      var el = document.querySelector(p.alvo); if (!el || !el.offsetParent) return ir(i + 1);
      if (spot) spot.el.classList.add('cobrindo');
      var r0 = el.getBoundingClientRect();
      if (r0.top < 60 || r0.bottom > innerHeight - 110) el.scrollIntoView({ block: 'center' });
      setTimeout(function () {
        var r = el.getBoundingClientRect(), m = 6;
        luz.style.cssText = 'left:' + (r.left - m) + 'px;top:' + (r.top - m) + 'px;width:' + (r.width + 2 * m) + 'px;height:' + (r.height + 2 * m) + 'px';
        bal.innerHTML = '<span class="tour-n">' + (i + 1) + ' de ' + PASSOS.length + '</span><b>' + esc(p.t) + '</b><p>' + esc(p.x) + '</p><div class="tour-bts"><button type="button" data-tour-sair>Sair</button><button type="button" data-tour-seg>' + (i === PASSOS.length - 1 ? 'Terminar' : 'Próximo') + '</button></div>';
        var embaixo = r.bottom + 14 + 170 < innerHeight - 20;
        bal.style.top = (embaixo ? r.bottom + 14 : Math.max(16, r.top - 14 - bal.offsetHeight)) + 'px';
        bal.classList.remove('on'); void bal.offsetWidth; bal.classList.add('on');
      }, 260);
    }
    fundo.addEventListener('click', function (e) { e.stopPropagation(); if (e.target.closest('[data-tour-sair]')) return fim(); ir(i + 1); });
    ir(0);
  }

  // Dicas com o app parado (06/12, proposta): depois de 25 s sem toque, o $pot lembra uma função que o leitor ainda não usou.
  // Na Agora a dica entra na conversa (quando ela já terminou); nas outras abas aparece na linha fina sobre a doca.
  var DICAS = [
    { k: 'tour', x: 'Quer um tour rápido? Leva meio minuto.', ir: 'tour', t: 'Fazer o tour' },
    { k: 'alerta', x: 'Quer que eu te avise o que está acontecendo, mesmo com o app fechado? Os alertas ficam no botão ao lado da Faixa do dia e no menu da Mesa.', ir: 'alerta', t: 'Ligar alertas' },
    { k: 'menu', x: 'Toque em mim e eu abro o menu com tudo o que sei fazer.' },
    { k: 'ponto', x: 'Toque num ponto do gráfico e eu conto o que aconteceu naquela hora.', aba: 'agora' },
    { k: 'vencs', x: 'Anote seus vencimentos em dólar e eu acompanho quanto eles valem em reais até lá.', ir: 'anotar', t: 'Anotar' },
    { k: 'calc', x: 'Eu faço a conta em reais do que você precisa pagar ou receber.', ir: 'calc', t: 'Fazer a conta' },
    { k: 'mesa', x: 'Na aba Notícias ficam os vídeos do Diego e tudo o que passou no app.', ir: 'mesa', t: 'Abrir Notícias' }
  ];
  var parado = { t: null, n: 0, ultima: 0 };
  function proximaDica() { return DICAS.filter(function (x) { return !jaUsou(x.k) && !jaUsou('dica-' + x.k) && !(x.k === 'alerta' && avisosLigados()) && !(x.k === 'vencs' && vencs().length) && (!x.aba || x.aba === estado.aba); })[0]; }
  function armarDica() {
    clearTimeout(parado.t);
    if (!EM_WEB || parado.n >= 4) return;
    parado.t = setTimeout(function () {
      if (document.visibilityState === 'hidden' || document.querySelector('.tour, #folha:not([hidden]), .sroda')) return armarDica();
      if (estado.aba === 'agora' && conversa && !conversa.terminou()) return armarDica();
      var dc = proximaDica(); if (!dc) return;
      parado.n++; usou('dica-' + dc.k);
      if (estado.aba === 'agora' && conversa) conversa.dica({ id: 'dica:' + dc.k, rot: 'você sabia', html: esc(dc.x), acao: dc.ir ? { t: dc.t, ir: dc.ir } : null });
      else dicaNaDoca(dc);
      armarDica();
    }, 25000);
  }
  function dicaNaDoca(dc) {
    if (AG5) return; // a barra nova não tem o toque longo da antiga
    var r = document.getElementById('sroda-recado');
    if (!r) { r = document.createElement('div'); r.id = 'sroda-recado'; r.setAttribute('role', 'status'); document.body.appendChild(r); }
    r.innerHTML = '<b>você sabia</b><span>' + esc(dc.x) + (dc.ir ? ' <u data-cv-ir="' + dc.ir + '">' + esc(dc.t) + '</u>' : '') + '</span>';
    r.classList.remove('on'); void r.offsetWidth; r.classList.add('on');
    clearTimeout(dicaNaDoca.t); dicaNaDoca.t = setTimeout(function () { r.classList.remove('on'); }, 9000);
  }
  if (EM_WEB) { ['pointerdown', 'scroll', 'keydown'].forEach(function (ev) { document.addEventListener(ev, armarDica, { passive: true, capture: true }); }); armarDica(); }
  document.addEventListener('click', function (e) {
    if (e.target.closest('.spot-slot, .sw-botao')) usou('menu');
    if (e.target.closest('.market-point, [data-fato]')) usou('ponto');
    if (e.target.closest('#t-mesa')) usou('mesa');
  }, true);

  // ---------- Do Diego (gerencial): áudio e textos do dia ----------
  // Texto no formato do WhatsApp: *negrito*, _itálico_, quebras de linha. Sempre escapado antes.
  function zap(t) {
    return esc(t).replace(/^```|```$/gm, '').replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
      .replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,;:)!?]|$)/gm, '$1<i>$2</i>').replace(/\n/g, '<br>');
  }

  // Texto do Diego arrumado para leitura: placar, seções, filme do dia, frase, efeito no câmbio e próximo passo.
  // Lê o formato do WhatsApp que a rotina escreve; o que não reconhece vira parágrafo comum (sempre escapado).
  function negr(t) { return esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,;:)!?]|$)/g, '$1<i>$2</i>'); }
  function seta(v) { return /▲/.test(v) ? 'up' : /▼/.test(v) ? 'dn' : ''; }
  function valorRico(v) {
    var cls = seta(v); v = v.replace(/[▲▼]/g, '').replace(/\*/g, '').trim();
    var m = v.match(/^(.*?)\s*\(([+\-−]?\d[\d.,]*%)\)\s*(.*)$/);
    if (m) return '<span class="rv">' + esc(m[1]) + '</span><span class="rp ' + (cls || (/^[\-−]/.test(m[2]) ? 'dn' : 'up')) + '">' + (cls === 'dn' || /^[\-−]/.test(m[2]) ? '▼ ' : '▲ ') + esc(m[2].replace(/^[+\-−]/, '')) + '</span>' + (m[3] ? '<span class="rx">' + negr(m[3]) + '</span>' : '');
    return '<span class="rv">' + negr(v) + '</span>' + (cls ? '<span class="rp ' + cls + '">' + (cls === 'up' ? '▲' : '▼') + '</span>' : '');
  }
  var TEMPO = /^(\d{1,2}h(\d{2})?( e \d{1,2}h(\d{2})?)?|manhã|tarde|noite|fim do dia|abertura|fechamento|segunda|terça|quarta|quinta|sexta|sábado|domingo|amanhã|hoje)(,? \d{1,2}h(\d{2})?)?$/i;
  function textoRico(texto) {
    var linhas = String(texto || '').replace(/```/g, '').split('\n').map(function (l) { return l.trim(); });
    var out = [], lista = null, tipoLista = '', secao = '';
    function fecha() { if (lista) { out.push('<' + (tipoLista === 'filme' ? 'ol class="r-filme"' : tipoLista === 'placar' ? 'dl class="r-placar"' : 'ul class="r-lista"') + '>' + lista.join('') + '</' + (tipoLista === 'filme' ? 'ol' : tipoLista === 'placar' ? 'dl' : 'ul') + '>'); lista = null; } }
    function item(tipo, h) { if (tipoLista !== tipo) fecha(); if (!lista) { lista = []; tipoLista = tipo; } lista.push(h); }
    linhas.forEach(function (l, i) {
      if (!l) return;
      if (/^_?\s*(Mesa de Câmbio|Informação para decisões financeiras\.?)\s*_?$/i.test(l)) return;
      var tit = l.match(/^\*([^*]+)\*$/);
      if (tit && i === linhas.findIndex(function (x) { return x; }) && tit[1] === tit[1].toUpperCase()) return; // título em caixa alta: já está no cabeçalho
      if (tit) { fecha(); secao = tit[1].toLowerCase(); out.push('<h4 class="r-sec">' + esc(tit[1]) + '</h4>'); return; }
      var bul = l.match(/^[•\-·]\s*(.*)$/);
      var corpo = bul ? bul[1] : l;
      var rot = corpo.match(/^\*([^*]+?):?\*:?\s*(.*)$/);
      if (bul && rot) {
        var r = rot[1].replace(/:$/, ''), v = rot[2];
        if (TEMPO.test(r) || /filme/.test(secao)) return item('filme', '<li><span class="r-h">' + esc(r) + '</span><span>' + negr(v.replace(/[▲▼]/g, '')) + '</span></li>');
        if (!secao && /\d/.test(v) && v.length < 70) return item('placar', '<div class="r-lin"><dt>' + esc(r) + '</dt><dd>' + valorRico(v) + '</dd></div>');
        return item('lista', '<li><b>' + esc(r) + '</b> ' + negr(v.replace(/[▲▼]/g, '')) + '</li>');
      }
      if (bul) return item('lista', '<li>' + negr(corpo) + '</li>');
      fecha();
      if (rot) {
        var r2 = rot[1].replace(/:$/, '').toLowerCase(), v2 = rot[2];
        if (r2 === 'resultado') { out.push('<div class="r-dado"><span class="r-k">Resultado</span><strong>' + negr(v2) + '</strong></div>'); return; }
        if (r2 === 'em uma frase') { out.push('<blockquote class="r-frase">' + negr(v2) + '</blockquote>'); return; }
        if (/^(dólar|câmbio|no câmbio|efeito no câmbio)$/.test(r2)) { out.push('<div class="r-cambio"><span class="r-k">No câmbio</span><p>' + negr(v2.replace(/[▲▼]/g, '')) + '</p></div>'); return; }
        if (/^(amanhã|próximo|o que vem|fique de olho)$/.test(r2)) { out.push('<div class="r-prox"><span class="r-k">' + esc(rot[1].replace(/:$/, '')) + '</span><p>' + negr(v2) + '</p></div>'); return; }
        out.push('<p class="r-p"><b>' + esc(rot[1].replace(/:$/, '')) + ':</b> ' + negr(v2) + '</p>'); return;
      }
      var it = l.match(/^_(.+)_$/);
      if (it) {
        var pr = it[1].match(/^(Próximo|Amanhã|Sexta|Segunda|Hoje)[^:]*:\s*(.*)$/i) || it[1].match(/^(Amanhã|Sexta|Segunda)\s*,?\s*(.*)$/i);
        if (pr) { out.push('<div class="r-prox"><span class="r-k">' + esc(it[1].split(':')[0]) + '</span><p>' + esc(it[1].indexOf(':') > 0 ? it[1].slice(it[1].indexOf(':') + 1).trim() : pr[2]) + '</p></div>'); return; }
        out.push('<p class="r-nota">' + esc(it[1]) + '</p>'); return;
      }
      if (/^projeção|^anterior|\|/i.test(l) && out.length && /r-dado/.test(out[out.length - 1])) { out[out.length - 1] = out[out.length - 1].replace('</div>', '<small>' + negr(l).replace(/\s*\|\s*/g, ' · ') + '</small></div>'); return; }
      out.push('<p class="r-p">' + negr(l) + '</p>');
    });
    fecha();
    return '<div class="rico">' + out.join('') + '</div>';
  }
  function urlSegura(u) { u = String(u || ''); return /^https:\/\//i.test(u) || (/^http/.test(location.origin) && u.indexOf(location.origin + '/') === 0) ? u : ''; }
  function textoPlano(t) { return String(t || '').replace(/```/g, '').replace(/[*_]/g, '').replace(/\s+/g, ' ').trim(); }
  // No app (site), arquivos do proprio repositorio viram endereco relativo: funciona no github.io e em dominio proprio.
  var SITE_GH = 'https://diegocordeirosoares-sketch.github.io/spot-dados/';
  // o áudio pode vir com o endereço do app; aberto por outro endereço do mesmo site, a página só toca o que é dela
  function urlDoSite(u) {
    var b = window.SPOT_WEB && typeof u === 'string' && [SITE_GH, 'https://app.mesadecambio.com.br/'].filter(function (x) { return u.indexOf(x) === 0; })[0];
    return b ? new URL('../' + u.slice(b.length), location.href).href : u;
  }
  function playerHTML(url, titulo, dur, extra) {
    url = urlDoSite(url);
    return '<div class="player' + (extra ? ' ' + extra : '') + '"' + (dur ? ' data-dur="' + (+dur || 0) + '"' : '') + '>' + ILU_MIC +
      '<button class="play" type="button" aria-label="Tocar o áudio"' + (url ? '' : ' disabled') + '>' + PLAY + '</button>' +
      '<div class="who"><b>' + esc(titulo) + '</b><small>' + I.fone + '<span data-tempo>' + (url ? (dur ? 'Áudio da Mesa · ' + mmss(dur) : 'Carregando…') : 'Ainda não gravado nesta edição') + '</span>' + (urlSegura(url) ? '<button class="vel" type="button" data-vel aria-label="Velocidade do áudio">' + VEL_ROT[velAudio()] + '</button>' : '') + '</small>' +
      (url ? '<div class="barra"><i data-progresso></i></div>' : '') + '</div>' +
      (urlSegura(url) ? '<audio preload="metadata" src="' + esc(url) + '"></audio>' : '') + '</div>';
  }
  // Faixa fina do Diego: uma linha com o último texto; tocar leva a O que mexeu. O áudio, quando há, fica logo abaixo.
  function blocoDiego(d) {
    var dg = d.diego;
    if (!dg || (!dg.audio && !(dg.textos || []).length)) return '';
    var txs = (dg.textos || []).slice().sort(function (a, b) { return new Date(b.publicadoEm || b.criadoEm) - new Date(a.publicadoEm || a.criadoEm); });
    // O viés para a abertura sai do cartão depois das 9h30 de Brasília (pedido do Diego, 04/12); continua em O que mexeu
    var pa = F.partesBR(agoraRef(d).toISOString()), depois930 = +pa.hour * 60 + +pa.minute >= 9 * 60 + 30;
    if (depois930) txs = txs.filter(function (t) { return !/vi[eé]s\s+(para\s+)?(a\s+)?abertura/i.test(t.titulo || ''); });
    if (!txs.length && (!dg.audio || EM_WEB)) return '';
    var ult = txs[0], nn = qtosNovos();
    // no app, depois de lido sai da Agora (pedido do Diego, 04/12); volta quando chega texto novo
    if (EM_WEB && !nn) return '';
    var html = '<div class="dg-faixa">';
    if (ult) {
      var dir = nn ? '<b class="dg-n">' + nn + (nn === 1 ? ' novo' : ' novos') + '</b>' : '<span>' + horaDe(ult.publicadoEm || ult.criadoEm) + (txs.length > 1 ? ' · ' + txs.length + ' textos' : '') + '</span>';
      html += '<button class="dg-linha' + (nn ? ' tem-novo' : '') + '" type="button" data-ir="mexeu" data-sel-ev="dg-' + esc(ult.id) + '" aria-label="Do Diego: ' + esc(ult.titulo) + '. Abrir em O que mexeu">' +
        '<span class="dg-tag">Do Diego</span><span class="dg-tit">' + esc(ult.titulo) + '</span><span class="dg-dir">' + dir +
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span></button>';
    }
    // no app o áudio fica preso no gráfico da Fita (e na lista embaixo); sem o cartão do player aqui
    if (dg.audio && !EM_WEB) html += playerHTML(dg.audio.url, dg.audio.titulo || 'Áudio do Diego', dg.audio.duracaoSeg, 'compacto');
    return html + '</div>';
  }

  // Fotos dos cartões: entram sozinhas quando existirem imagens/atalho-microfone.jpg e imagens/atalho-nota.jpg.
  // Sem a foto, fica o desenho simples.
  var FOTOS = (typeof window !== 'undefined' && window.SPOT_FOTOS) || { microfone: 'imagens/atalho-microfone.jpg', nota: 'imagens/atalho-nota.jpg' };
  function fotosAtalhos() {
    document.querySelectorAll('.atalho[data-foto]').forEach(function (b) {
      var url = FOTOS[b.dataset.foto]; if (!url) return;
      var img = new Image();
      img.onload = function () { b.style.setProperty('--foto', 'url("' + url + '")'); b.classList.add('com-foto'); };
      img.src = url;
    });
  }

  (function () {
    var r = document.getElementById('rolagem'), pop = document.querySelector('.popup'), t;
    if (!r || !pop) return;
    r.addEventListener('scroll', function () { pop.classList.add('rolando'); clearTimeout(t); t = setTimeout(function () { pop.classList.remove('rolando'); }, 900); }, { passive: true });
  })();

  // ---------- gráfico ----------
  // ---------- Fatos do dia: cada dado da agenda, comunicado do BC ou texto de dado do Diego vira um ponto no gráfico ----------
  // O News, acima do gráfico, conta o fato do ponto escolhido (por padrão, o mais recente).
  var TIPOS_FATO = { macro: 1, central_bank: 1, policy: 1, leilao: 1 };
  function fatosDoDia(d) {
    var dataRef = d._dataHoje || d.edicao.data, agora = agoraRef(d).getTime();
    var hoje = function (iso) { return iso && F.dataISO(iso) === dataRef && new Date(iso).getTime() <= agora + 60000; };
    var fatos = [];
    (d.agenda || []).forEach(function (e) {
      if (!hoje(e.em)) return;
      var fr = e.resultado ? L.fraseEvento(e) : null;
      fatos.push({ agenda: true, id: e.id, em: (e.resultado && e.resultado.em) || e.em, titulo: e.nomeCurto || e.titulo, frase: fr ? L.textoMensagem(fr) : null, fonte: (e.resultado && e.resultado.fonte) || e.fonte || null });
    });
    (d.linhaDoTempo || []).forEach(function (e) {
      if (e.tipo === 'diego' || !(TIPOS_FATO[e.tipo] || e.decisivo) || !hoje(e.em)) return;
      // o mesmo evento pode vir na agenda e na linha do tempo: fica o da agenda
      if (fatos.some(function (f) { return f.agenda && Math.abs(new Date(f.em) - new Date(e.em)) < 20 * 60000 && parecidos(f.titulo, e.titulo); })) return;
      fatos.push({ id: e.id, em: e.em, titulo: semEmoji(e.titulo), frase: null, fonte: e.fonte || null });
    });
    var dg = (d.diego && d.diego.textos || []).slice().sort(function (a, b) { return new Date(a.publicadoEm || a.criadoEm) - new Date(b.publicadoEm || b.criadoEm); });
    dg.forEach(function (t) {
      if (!/^(dado|leilao|alerta|alerta-motivo)$/.test(t.tipo)) return;
      var em = t.publicadoEm || t.criadoEm; if (!hoje(em)) return;
      var frase = t.resumo || resumoDoTexto(t.texto);
      // 07/12: alerta da escada do dólar é um fato próprio (o $pot fala na hora); o motivo, que vem depois, vira a frase dele
      if (t.tipo === 'alerta') {
        // a rotina já pôs o mesmo alerta na linha do tempo: junta nele (o $pot não fala duas vezes)
        var ja = fatos.filter(function (f) { return !f.agenda && mesmoTitulo(f.titulo, t.titulo) && Math.abs(new Date(f.em) - new Date(em)) <= 30 * 60000; })[0];
        if (ja) { ja.frase = frase; ja.fonte = 'Mesa de Câmbio'; ja.textoId = 'dg-' + t.id; ja.alerta = true; return; }
        fatos.push({ id: 'dg-' + t.id, em: em, titulo: t.titulo, frase: frase, fonte: 'Mesa de Câmbio', textoId: 'dg-' + t.id, alerta: true }); return; }
      if (t.tipo === 'alerta-motivo') {
        var al = fatos.filter(function (f) { var dt = (new Date(em) - new Date(f.em)) / 60000; return f.alerta && dt >= 0 && dt <= 120; }).pop();
        if (al) { al.motivo = frase; al.motivoId = 'dg-' + t.id; al.frase = String(al.frase || '').replace(/\.\s*$/, '') + '. ' + frase; return; }
        fatos.push({ id: 'dg-' + t.id, em: em, titulo: t.titulo, frase: frase, fonte: 'Mesa de Câmbio', textoId: 'dg-' + t.id }); return;
      }
      // texto do Diego logo depois de um fato da agenda: vira a frase daquele fato
      // (o dado de que o texto fala; sem um claro, o primeiro da hora que não seja de outro país)
      var perto = fatos.filter(function (f) { var dt = (new Date(em) - new Date(f.em)) / 60000; return dt >= -40 && dt <= 90; }), evT = eventoDoTexto(t, d.agenda), pT = paisDoTexto(t.titulo);
      var par = perto.filter(function (f) { return evT && f.id === evT.id; })[0] || perto.filter(function (f) { var e = f.agenda && (d.agenda || []).filter(function (y) { return y.id === f.id; })[0], pe = e && paisDoEvento(e); return !pT || !pe || pT === pe; })[0];
      if (par) { par.frase = frase; par.fonte = 'Mesa de Câmbio'; par.textoId = 'dg-' + t.id; return; }
      fatos.push({ id: 'dg-' + t.id, em: em, titulo: t.titulo, frase: frase, fonte: 'Mesa de Câmbio', textoId: 'dg-' + t.id });
    });
    return fatos.sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
  }
  // 07/12: a rotina manda o alerta da escada com emoji (🔻/🔺); no app vira ▼/▲ e emoji nenhum aparece
  function semEmoji(x) { return String(x || '').replace(/\u{1F53B}|\u{1F4C9}/gu, '▼').replace(/\u{1F53A}|\u{1F4C8}/gu, '▲').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim(); }
  function mesmoTitulo(a, b) { var n = function (t) { return semEmoji(t).toLowerCase().replace(/[^a-z0-9%,]/g, ''); }; return n(a) && n(a) === n(b); }
  // o alerta também chega pela linha do tempo da rotina: fica um só
  function alertaRepetido(e, d) { return e.tipo !== 'diego' && (d.linhaDoTempo || []).some(function (x) { return x.tipo === 'diego' && mesmoTitulo(x.titulo, e.titulo) && Math.abs(new Date(x.em) - new Date(e.em)) <= 30 * 60000; }); }
  // dois títulos falam do mesmo assunto? (alguma palavra de 5 letras ou mais em comum)
  function parecidos(a, b) {
    var pal = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]{5,}/g) || []; };
    var pa = pal(a), pb = pal(b);
    return pa.some(function (w) { return pb.indexOf(w) >= 0; });
  }
  function resumoDoTexto(t) {
    var linhas = String(t || '').split('\n').map(function (l) { return l.replace(/[*_`]/g, '').trim(); }).filter(Boolean);
    var x = (linhas[1] || linhas[0] || '').replace(/^[•\-]\s*/, '');
    return x.length > 120 ? x.slice(0, 118) + '…' : x;
  }
  function fatoSel(d) {
    var fs = fatosDoDia(d);
    return fs.filter(function (f) { return f.id === estado.selFato; })[0] || fs[fs.length - 1] || null;
  }
  function fatoDe(id) { return estado.dados ? fatosDoDia(estado.dados).filter(function (f) { return f.id === id; })[0] : null; }
  function newsHTML(d) {
    var f = fatoSel(d);
    if (f) return '<span class="news">news</span><b class="nh">' + horaDe(f.em) + '</b> ' + esc(f.titulo) + (f.frase ? ': ' + esc(f.frase.replace(/\.$/, '')) + '.' : '.');
    if (d.resumo && !d._edicaoAntiga) return '<span class="news">news</span>' + esc(d.resumo);
    return '';
  }
  // 26/12 (revisão): notícia das 6h saía na Mesa com o preço das 9h, porque antes do 1º ponto a conta devolve o próprio 1º
  // ponto (serve para desenhar no gráfico, não para escrever). Onde o preço é ESCRITO, sem negócio ainda não há preço
  function precoNaHora(s, iso) {
    if (!s || !s.length || !iso || horaNum(iso) < 9 || new Date(s[0].em).getTime() - new Date(iso).getTime() > 10 * 60000) return null;
    return valorEm(s, iso);
  }
  // valor do dólar num horário, pela linha do dia (interpolado entre dois pontos)
  function valorEm(s, iso) {
    if (!s.length) return null;
    var t = new Date(iso).getTime();
    for (var i = 0; i < s.length; i++) {
      var ti = new Date(s[i].em).getTime();
      if (ti >= t) {
        if (!i) return s[0].valor;
        var t0 = new Date(s[i - 1].em).getTime();
        return s[i - 1].valor + (s[i].valor - s[i - 1].valor) * ((t - t0) / Math.max(1, ti - t0));
      }
    }
    return s[s.length - 1].valor;
  }

  // 06/12 (Diego): a linha do aviso aparece no Dia, na Semana e no Mês, até o dólar chegar lá ou o cliente tirar.
  // Rótulos à direita, um embaixo do outro quando há mais de um aviso perto (no máximo 4 avisos).
  // 17/12 (Diego no TestFlight: "o alerta não pode encobrir a linha azul do gráfico, ele deve procurar um espaço"):
  // quanto da caixa da etiqueta a linha do dólar atravessa. pts = [[x, y], ...] na ordem do tempo
  function linhaNaCaixa(pts, bx, by, bw, bh) {
    if (!pts || pts.length < 2) return 0;
    var n = 0, m = 3;
    for (var x = bx - m; x <= bx + bw + m; x += 2) {
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i]; if (x < a[0] || x > b[0]) continue;
        var y = b[0] === a[0] ? Math.min(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
        var y2 = b[0] === a[0] ? Math.max(a[1], b[1]) : y;
        if (y2 >= by - m && y <= by + bh + m) { n++; break; }
      }
    }
    return n;
  }
  function linhasDeAviso(avs, lo, hi, Y, x0, x1, topo, base, foraNaLegenda, evitarX, linhaPts) {
    // a linha pontilhada e o valor colado na borda esquerda, na altura da linha (a direita é do ponto de agora e do vídeo).
    // Linhas primeiro, etiquetas por cima; etiquetas muito perto descem para não se cobrir.
    var linhas = '', tags = '', usados = [], caixas = [];
    avs.slice().sort(function (a, b) { return b.valor - a.valor; }).forEach(function (a) {
      var dentro = a.valor >= lo && a.valor <= hi, ya = dentro ? Y(a.valor) : a.valor > hi ? topo + 8 : base - 8;
      // 10/12 (Diego): o nome é "Alerta"; no Dia, alerta fora da escala vai para a legenda (não cobre a linha)
      if (!dentro && foraNaLegenda === true) return;
      var txt = EM_WEB ? 'Alerta ' + F.num(a.valor, 3) : (dentro ? '' : a.valor > hi ? 'acima ' : 'abaixo ') + F.num(a.valor, 3);
      if (dentro) linhas += '<line class="aviso-lin" x1="' + x0 + '" x2="' + x1 + '" y1="' + ya.toFixed(1) + '" y2="' + ya.toFixed(1) + '"/>';
      var tw = txt.length * 6.1 + 10, tx = x0 + 2, ty = Math.max(topo - 4, Math.min(base - 16, ya - 8));
      // 10/12: no Dia, alerta fora da escala fica no alto à direita, acima da linha (não rouba altura dela)
      if (!dentro && typeof foraNaLegenda === 'number') {
        tx = x1 - tw - 2; ty = foraNaLegenda;
        // 10/12 (Diego): o tracejado amarelo aparece sempre; longe da taxa do dia ele corre no alto (ou embaixo), fora da linha
        var yf = a.valor > hi ? ty + 8 : base + 6;
        // 17/12 noite: abaixo da escala a etiqueta ficava em cima dos rótulos das horas (encostava no "12h"); agora fica logo
        // acima deles, no pé do gráfico, e anda para a esquerda se a linha do dólar passar ali
        if (a.valor < lo) {
          ty = base - 18; yf = base - 10;
          if (linhaPts && linhaPts.length > 1) while (tx > x0 + 8 && linhaNaCaixa(linhaPts, tx, ty, tw, 16)) tx -= 6;
        }
        linhas += '<line class="aviso-lin aviso-fora" x1="' + x0 + '" x2="' + (tx - 4).toFixed(1) + '" y1="' + yf.toFixed(1) + '" y2="' + yf.toFixed(1) + '"/>';
      }
      // e não fica embaixo da capa do áudio: passa para a direita dela
      else (evitarX || []).forEach(function (ex) { if (tx < ex + 20 && tx + tw > ex - 20) tx = ex + 22; });
      for (var k = 0; k < 6 && usados.some(function (u) { return Math.abs(u - ty) < 17; }); k++) ty += 17;
      // 17/12: se a linha do dólar passa por baixo da etiqueta, ela anda pela linha do alerta (ou fica logo acima ou abaixo dela)
      // até achar um trecho livre; a ponta direita fica para o ponto de agora
      if (dentro && linhaPts && linhaPts.length > 1 && linhaNaCaixa(linhaPts, tx, ty, tw, 16)) {
        var livre = function (x, y) { return y >= topo - 6 && y <= base - 16 && !usados.some(function (u) { return Math.abs(u - y) < 17; }) &&
          !(evitarX || []).some(function (ex) { return x < ex + 20 && x + tw > ex - 20; }); };
        var melhor = null, xs = [];
        for (var cx = x0 + 2; cx <= x1 - tw - 18; cx += 6) xs.push(cx);
        [ty, ya - 21, ya + 5].some(function (cy) {
          return xs.some(function (cx) {
            if (!livre(cx, cy)) return false;
            var nb = linhaNaCaixa(linhaPts, cx, cy, tw, 16);
            if (!melhor || nb < melhor.n) melhor = { x: cx, y: cy, n: nb };
            return nb === 0;
          });
        });
        if (melhor) { tx = melhor.x; ty = melhor.y; }
      }
      // 22/12 (Diego): "não vai aparecer mais o quadrinho dele no gráfico, só a linha amarela"; o valor está na pílula do pé.
      // Fora da escala, a linha corre no alto (ou no pé) com uma pontinha que diz para que lado o preço está
      if (AG3) {
        if (!dentro) { var yq = a.valor > hi ? topo - 14 : base - 4; linhas = linhas.replace(/<line class="aviso-lin aviso-fora"[^>]*>$/, '') + '<line class="aviso-lin aviso-fora" x1="' + x0 + '" x2="' + (x1 - 12) + '" y1="' + yq + '" y2="' + yq + '"/><path class="aviso-ponta" d="' + (a.valor > hi ? 'M' + (x1 - 8) + ' ' + (yq + 3) + 'l4 -6l4 6z' : 'M' + (x1 - 8) + ' ' + (yq - 3) + 'l4 6l4 -6z') + '"/>'; }
        return;
      }
      usados.push(ty); caixas.push({ x: tx, y: ty, w: tw, h: 16 });
      tags += '<g class="aviso-tag"><rect x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" width="' + tw.toFixed(1) + '" height="16" rx="4"/><text class="aviso-txt" x="' + (tx + 5).toFixed(1) + '" y="' + (ty + 11.5).toFixed(1) + '">' + txt + '</text></g>';
    });
    return { linhas: linhas, tags: tags, caixas: caixas };
  }
  // 07/12 (Diego): a Agora cabe numa tela só, sem rolar. O gráfico ocupa o que sobra entre a fala e o Feito por,
  // até o aviso legal ficar acima da barra flutuante (mín. 170 px; em telas maiores ele cresce até 320 px).
  // 07/12 (Diego, vídeo de outro app): arrastar o dedo na linha mostra hora e valor de cada ponto, com um tique leve.
  // O tique é Web Audio: no iPhone obedece à chave do silencioso; vibração só no Android (o Safari não tem).
  var ARRASTE = null, FIXAR_PONTO = function () { return false; };
  (function () {
    var ini = null, ativo = false, ult = -1, ultFato = null, ac = null, tT = 0, segurar = null, engolirClique = false, demorou = null;
    // 21/12 (Diego): o gráfico do Meu objetivo usa o mesmo tique ao passar o dedo
    window.spotTique = function () { tique(); };
    // 28/12: o iPhone só libera som depois de um toque completo; o primeiro toque na tela já deixa o tique pronto
    addEventListener('touchend', function abre() { removeEventListener('touchend', abre, true); try { var AC = window.AudioContext || window.webkitAudioContext; if (AC && !ac) ac = new AC(); if (ac && ac.state === 'suspended') ac.resume(); } catch (e) {} }, true);
    function tique() {
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!ac) ac = new AC(); if (ac.state === 'suspended') ac.resume();
        var n = Date.now(); if (n - tT < 30) return; tT = n;
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
        o.type = 'triangle'; o.frequency.value = 2200;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.03);
      } catch (e) {}
      try { if (navigator.vibrate) navigator.vibrate(3); } catch (e) {}
    }
    function mostrar(fig, cx) {
      var A = ARRASTE; if (!A || !A.pts.length) return;
      var r = fig.getBoundingClientRect(), x = cx - r.left, i = 0, dm = 1e9;
      A.pts.forEach(function (q, k) { if (q.v == null) return; var dd = Math.abs(q.x - x); if (dd < dm) { dm = dd; i = k; } });
      if (i === ult) return; ult = i;
      var q = A.pts[i], gl = fig.querySelector('.arr-guia');
      if (!gl) { fig.insertAdjacentHTML('beforeend', '<i class="arr-guia"></i><i class="arr-pt"></i>'); gl = fig.querySelector('.arr-guia'); }
      gl.style.left = q.x + 'px'; var pt = fig.querySelector('.arr-pt'); pt.style.left = q.x + 'px'; pt.style.top = q.y + 'px';
      // a bolinha do dedo não fica em cima do "máx" nem do "mín": a etiqueta cede enquanto ela passa
      fig.querySelectorAll('.ano-ext-t').forEach(function (e) { var b = e.getBBox(); e.classList.toggle('cede', q.x + 10 > b.x && q.x - 10 < b.x + b.width && q.y + 10 > b.y && q.y - 10 < b.y + b.height); });
      // 22/12 (Diego, "os dados estão se sobrepondo"): a leitura do dedo ficava solta no alto do gráfico, em cima do "máx" e da
      // linha do alerta. Agora ela ocupa, enquanto o dedo está ali, a linha da data, que fica fora do gráfico
      var gf = fig.closest('.fita-graf'), leg = document.querySelector('#p-agora .ag4-quando') || (gf && gf.querySelector('.fita-leg'));
      if (leg) {
        leg.classList.add('lendo');
        var inf = leg.querySelector('.arr-info'); if (!inf) { leg.insertAdjacentHTML('beforeend', '<span class="arr-info"></span>'); inf = leg.querySelector('.arr-info'); }
        var pct = A.ref ? (q.v / A.ref - 1) * 100 : null, sg = sinal(pct);
        inf.innerHTML = '<b>' + esc(q.rot || '') + '</b><strong>' + F.num(q.v, A.casas) + '</strong>' + (pct == null ? '' : '<em class="c-' + sg + '">' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(pct)) + '</em><small>' + esc(A.sobre) + '</small>');
      }
      var fz = (A.fatos || []).filter(function (m) { return Math.abs(m.x - q.x) <= 9; }).sort(function (a, b) { return Math.abs(a.x - q.x) - Math.abs(b.x - q.x); })[0];
      if (fz && fz.f.id !== ultFato) { ultFato = fz.f.id; mostrarFato(fz.f, fz.data); }
      tique();
    }
    function comecar(fig, cx) { ativo = true; ult = -1; ultFato = null; engolirClique = true; fig.classList.add('arrastando'); var gf = fig.closest('.fita-graf'); if (gf) gf.classList.add('arrastando'); mostrar(fig, cx); }
    // 09/12 (Diego): tocar no ponto de uma notícia não abre mais a folha; marca o ponto como no arraste (hora, valor, %)
    // por 7 segundos e volta sozinho à taxa de agora. A notícia aparece na fala do $pot, como ao passar o dedo.
    var fixT = null;
    FIXAR_PONTO = function (id) {
      var A = ARRASTE, fig = $('#fig'); if (!A || !fig || !A.fatos) return false;
      var m = A.fatos.filter(function (z) { return z.f.id === id; })[0]; if (!m) return false;
      clearTimeout(fixT); limpar(); ult = -1; ultFato = id;
      fig.classList.add('arrastando'); var gf = fig.closest('.fita-graf'); if (gf) gf.classList.add('arrastando');
      mostrar(fig, fig.getBoundingClientRect().left + m.x);
      fixT = setTimeout(limpar, 7000); return true;
    };
    function tirarLeitura() { document.querySelectorAll('#fig .ano-ext-t.cede').forEach(function (e) { e.classList.remove('cede'); }); document.querySelectorAll('#p-agora .arr-info').forEach(function (e) { e.remove(); }); document.querySelectorAll('#p-agora .ag4-quando.lendo').forEach(function (e) { e.classList.remove('lendo'); }); if (AG3) reencaixar(); }
    function limpar() {
      clearTimeout(fixT); fixT = null;
      var fig = $('#fig'); if (!fig) return;
      fig.classList.remove('arrastando'); fig.querySelectorAll('.arr-guia,.arr-pt').forEach(function (e) { e.remove(); });
      var gf = fig.closest('.fita-graf'); if (gf) { gf.classList.remove('arrastando'); tirarLeitura(); } soltarFatoSel(fig);
    }
    // 12/12 (Diego): ao soltar o dedo, a etiqueta do ponto que o arraste marcou some (ficavam duas taxas no gráfico parado)
    function soltarFatoSel(fig) { fig.querySelectorAll('.fita-fato-g.sel').forEach(function (g) { if (g.dataset.id !== estado.selFato) g.classList.remove('sel'); }); }
    function acabar() {
      clearTimeout(segurar); segurar = null;
      // 21/12: dedo que demora um pouco em cima do ponto, sem andar, ainda é toque (abre o Story), não arraste
      if (AG3 && ativo && ini && ini.pt && !ini.andou && Date.now() - ini.t < 800) demorou = Date.now();
      if (ativo) { var fig = $('#fig'); if (fig) { fig.classList.remove('arrastando'); fig.querySelectorAll('.arr-guia,.arr-pt').forEach(function (e) { e.remove(); }); var gf = fig.closest('.fita-graf'); if (gf) { gf.classList.remove('arrastando'); tirarLeitura(); } soltarFatoSel(fig); } }
      ativo = false; ini = null; setTimeout(function () { engolirClique = false; }, 400); /* 12/12: no iPhone o clique depois do arraste chega tarde e marcava o ponto */
    }
    document.addEventListener('pointerdown', function (e) {
      var fig = e.target.closest && e.target.closest('#fig'); if (!EM_WEB || !fig || !ARRASTE || e.target.closest('.pend')) return;
      if (fixT) limpar();
      ini = { x: e.clientX, y: e.clientY, fig: fig, t: Date.now(), pt: !!e.target.closest('.fato') }; demorou = null;
      // dedo parado por um instante também começa (como no app de referência)
      segurar = setTimeout(function () { if (ini && !ativo) comecar(ini.fig, ini.x); }, 260);
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (!ini) return;
      if (!ativo) {
        var dx = Math.abs(e.clientX - ini.x), dy = Math.abs(e.clientY - ini.y);
        if (dy > 8 && dy > dx) { clearTimeout(segurar); ini = null; return; } // rolagem da tela
        if (dx > 6 && dx > dy) { clearTimeout(segurar); comecar(ini.fig, e.clientX); }
        return;
      }
      if (Math.abs(e.clientX - ini.x) > 6) ini.andou = true;
      mostrar(ini.fig, e.clientX);
    }, true);
    ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function () { if (ini || ativo) acabar(); }, true); });
    document.addEventListener('click', function (e) { if (demorou && Date.now() - demorou < 400) { demorou = null; engolirClique = false; return; } if (engolirClique && e.target.closest && e.target.closest('#fig')) { e.stopPropagation(); e.preventDefault(); engolirClique = false; } }, true);
  })();
  // 17/12 tarde (Diego, build 186: "minha imagem está sumindo do rodapé"): o fim das telas fica acima da barra de baixo pela
  // altura REAL dela (no iPhone a área da barra muda com o aparelho), não por um número fixo
  function medirDoca() {
    var dk = document.querySelector('.tabs-wrap.doca .tabbar'); if (!dk || !dk.offsetHeight) return;
    // conta do pé da área que rola (no app do iPhone ela pode passar da altura da janela), não só da janela
    var rl = document.getElementById('rolagem'), pe = rl && rl.getBoundingClientRect().bottom > 0 ? Math.max(rl.getBoundingClientRect().bottom, window.innerHeight) : window.innerHeight;
    var h = Math.max(0, Math.round(pe - dk.getBoundingClientRect().top));
    if (h > 0 && h < 200) document.body.style.setProperty('--doca-h', h + 'px');
  }
  if (EM_WEB) { window.addEventListener('resize', medirDoca); window.addEventListener('load', medirDoca); setTimeout(medirDoca, 400); setTimeout(medirDoca, 1500); }
  function encaixarFig(fig) {
    // 10/12 (Diego): vale para Dia, Semana, Mês e Ano; nada sai da tela principal
    if (estado.aba !== 'agora') return;
    // 22/12: com o dedo no gráfico ele não muda de tamanho (uma notícia mais longa na fala encolhia a linha em até 9 px embaixo
    // do dedo); a medida é refeita quando o dedo sai
    if (AG3 && fig.classList.contains('arrastando')) return;
    var rol = $('#rolagem'), doca = document.querySelector('.tabs-wrap.doca'), fim = document.querySelector('#p-agora .rodape');
    if (!rol || !doca || !fim || !fig.offsetHeight) return;
    // 10/12 (Diego): o aviso legal fica acima da moedinha verde da barra, sem encostar
    var tb = doca.querySelector('.tabbar'), an = doca.querySelector('.doca-antena'), topoDoca = Math.min(tb ? tb.getBoundingClientRect().top : innerHeight - doca.offsetHeight, an && an.getBoundingClientRect().height ? an.getBoundingClientRect().top : 1e9);
    var limite = Math.min(innerHeight - doca.offsetHeight, topoDoca) - 8;
    var ag4 = AG3 && innerWidth < 600, pq4 = ag4 && document.querySelector('#p-agora .ag3-pq'), fatos = pq4 ? [].slice.call(pq4.querySelectorAll('.ag4-fatos li')) : [];
    // a conta dos fatos guarda lugar para três linhas de fala. Com "R$" junto do número algumas passavam para a quarta e o
    // fato encurtava na troca: essas falas vão um ponto menores (15 para 14)
    var cvF = ag4 && document.querySelector('#conversa'), lnF = cvF && cvF.querySelector('.cv-linha .cv-txt');
    if (lnF) { cvF.classList.remove('ag4-quatro'); if (pq4 && pq4.classList.contains('ag4-com') && cvF.querySelector('.cv-linha').offsetHeight > 66) cvF.classList.add('ag4-quatro'); }
    // a conta começa sempre do zero: um aperto de uma medida anterior (fala que já trocou) não pode ficar preso
    if (pq4) { pq4.classList.remove('ag3-aperta', 'ag3-aperta2', 'ag3-aperta3'); pq4.parentNode.style.setProperty('--ag4-ar', '0px'); 
      // o fato que uma fala comprida tirou não volta na fala curta seguinte: nada pisca na tela (vale até a tela mudar de tamanho)
      var medida = innerWidth + 'x' + innerHeight; if (!estado.foraAg4 || estado.foraAg4.m !== medida) estado.foraAg4 = { m: medida };
      fatos.forEach(function (l) { l.hidden = !!estado.foraAg4[l.dataset.fato]; if (l.dataset.todo) l.lastChild.innerHTML = ' ' + semQuebra(esc(l.dataset.todo)); }); pq4.classList.toggle('ag4-com', !!fatos.length && !fatos[0].hidden); limite -= 8; } // 8 = o respiro do pé da rolagem
    var sobra = limite - (fim.getBoundingClientRect().bottom + rol.scrollTop);
    // 17/12 (Diego, TestFlight: "os gráficos de semana e demais estão mal desenhados"): com os cartões mais altos, o
    // gráfico encolhia até 120 px, e nesses 120 cabiam também os dias, as datas e o mín/máx; a linha ficava espremida numa
    // faixa fina. Agora o gráfico tem um mínimo de verdade (a tela rola um pouco, se precisar); o fim da tela fica acima da barra
    // 22/12: sem as etiquetas do alto, 152 px dão à linha a mesma altura que 170 davam antes
    var min = AG3 && estado.fita === 'dia' ? (innerHeight < 700 ? 150 : 146) : AG2 ? (estado.fita === 'dia' ? (innerHeight < 820 ? 170 : 190) : (innerHeight < 820 ? 165 : 220)) : (estado.fita !== 'dia' ? 120 : innerHeight < 720 ? 150 : document.querySelector('#p-agora .ct-topo') ? 150 : 170);
    // 17/12 tarde (Diego, iPhone com ~777 px úteis): abaixo de 820 px o Dia desce a 170 e Semana/Mês/Ano a 165 (a linha de
    // PTAX/dias em cima já ocupa espaço), para o Entenda caber inteiro acima da foto fixa do rodapé
    // inteiro acima da foto fixa do rodapé
    var livre = fig.offsetHeight + sobra, h;
    if (pq4) {
      // a proporção da foto aprovada: 154 px de gráfico em 393 de largura (os outros períodos têm a linha dos dias em cima)
      var alvo = Math.max(min, Math.round(innerWidth * 154 / 393) + (estado.fita === 'dia' ? 0 : 16)), basta = estado.fita === 'dia' ? Math.max(min, alvo - 10) : alvo;
      var ganha = function (faz) { var a0 = fim.getBoundingClientRect().bottom; faz(); livre += a0 - fim.getBoundingClientRect().bottom; };
      // a decisão já conta com uma fala de três linhas: assim o fato não aparece na fala curta para sumir na comprida
      var cv4 = pq4.classList.contains('ag4-com') && pq4.querySelector('#conversa'); if (cv4) ganha(function () { cv4.style.minHeight = '62px'; });
      // antes de tirar o fato, os espaços do bloco apertam: no iPhone 16 Pro ele cabia por 1,6 px, e uma letra desenhada
      // 2 px mais alta (outro navegador) já o fazia sumir. Se nem assim couber, o aperto sai junto com o fato
      if (cv4 && livre < basta) ganha(function () { pq4.classList.add('ag3-aperta'); });
      // o "Saiu" ainda não coube: conta menos, sempre em frase inteira, antes de sumir (o texto volta inteiro na próxima medida)
      var curtos = fatos.length && !fatos[0].hidden && fatos[0].dataset.curtos ? JSON.parse(fatos[0].dataset.curtos) : [];
      for (var c4 = 0; c4 < curtos.length && livre < basta; c4++) ganha(function () { fatos[0].lastChild.innerHTML = ' ' + semQuebra(esc(curtos[c4])); });
      for (var k = fatos.length - 1; k >= 0 && livre < basta; k--) if (!fatos[k].hidden) ganha(function () { fatos[k].hidden = true; if (document.querySelector('#conversa .cv-txt')) estado.foraAg4[fatos[k].dataset.fato] = 1; });
      if (cv4) ganha(function () { cv4.style.minHeight = ''; });
      if (fatos.length && fatos[0].hidden) ganha(function () { pq4.classList.remove('ag4-com', 'ag3-aperta'); });
      // com o texto mais curto talvez já caiba sem o aperto: a tela folgada vem primeiro
      if (pq4.classList.contains('ag3-aperta')) { ganha(function () { pq4.classList.remove('ag3-aperta'); }); if (livre < basta) ganha(function () { pq4.classList.add('ag3-aperta'); }); }
      // o que ainda sobrar vira respiro entre os blocos; só o resto disso volta para o gráfico
      if (livre > alvo && !pq4.classList.contains('ag3-aperta')) { var ar = Math.min(20, Math.floor((livre - alvo) / 3)); pq4.parentNode.style.setProperty('--ag4-ar', ar + 'px'); livre -= ar * 3; }
    }
    h = Math.floor(Math.max(min, Math.min(360, livre)));
    if (Math.abs(h - fig.offsetHeight) > 2) fig.style.height = h + 'px';
    // 20/12 (Agora nova): a barra de vidro é mais alta; se ainda sobra rolagem de poucos pixels, o gráfico cede
    if (AG3 && estado.fita === 'dia') { var ex = rol.scrollHeight - rol.clientHeight; if (ex > 0 && ex < 60 && fig.offsetHeight - ex >= min) fig.style.height = (fig.offsetHeight - ex) + 'px'; }
    // 21/12 (GitHub, iPhone 16): com o porquê longo, o gráfico no mínimo ainda deixava a tela rolar alguns pixels. Antes de
    // encolher o gráfico (Diego não quer), o bloco do "Por que mexeu?" aperta os espaços e, se ainda faltar, cada motivo
    // fica em até 3 linhas. As classes ficam no próprio bloco, que é refeito a cada desenho (texto novo começa sem aperto)
    if (AG3 && estado.fita === 'dia') {
      var pq = document.querySelector('#p-agora .ag3-pq'), excede = function () { return Math.max(rol.scrollHeight - rol.clientHeight, fim.getBoundingClientRect().bottom - limite - .5); };
      if (pq && excede() > 0 && !pq.classList.contains('ag3-aperta')) pq.classList.add('ag3-aperta');
      if (pq && excede() > 0 && !pq.classList.contains('ag3-aperta2')) pq.classList.add('ag3-aperta2');
      if (pq && excede() > 0 && fig.offsetHeight <= min + 1 && innerHeight >= 700) pq.classList.add('ag3-aperta3'); // 22/12: por último, o cartão do objetivo fica mais baixo
      var falta = pq ? Math.ceil(excede()) : 0; // o que ainda sobra depois do aperto sai do gráfico, só até o mínimo dele
      if (falta > 0 && fig.offsetHeight > min) fig.style.height = Math.max(min, fig.offsetHeight - falta) + 'px';
      if (pq && excede() > 0 && innerHeight >= 700) pq.classList.add('ag3-aperta3'); // o gráfico só chegou ao mínimo agora (iPhone mini depois das 17h)
    }
    if (AG3) medirCartaoAg4(); // o cartão pode ter mudado de altura: sem isto sobrava um fio sem cor no pé dele
  }
  // 10/12 (Diego, TestFlight): algo que cresce depois de desenhar (fala, fonte, linha do servidor) empurrava o aviso
  // legal para baixo da barra e a tela abria rolada. Vigia a Agora e reencaixa o gráfico quando a altura muda.
  var vigiaAgora = null, tVigia = 0;
  function reencaixar() {
    clearTimeout(tVigia);
    tVigia = setTimeout(function () {
      var fig = $('#fig'), rol = $('#rolagem'); if (!fig || !rol || estado.aba !== 'agora' || !fig.offsetHeight) return;
      var h0 = fig.offsetHeight; encaixarFig(fig);
      if (Math.abs(fig.offsetHeight - h0) > 2) desenharGrafico();
      if (rol.scrollHeight <= rol.clientHeight + 1) rol.scrollTop = 0;
    }, 120);
  }
  function vigiarAgora() {
    if (vigiaAgora || !EM_WEB || !window.ResizeObserver) return;
    var pane = $('#p-agora'), rol = $('#rolagem'); if (!pane || !rol) return;
    vigiaAgora = new ResizeObserver(reencaixar);
    vigiaAgora.observe(pane); vigiaAgora.observe(rol);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { var fig = $('#fig'); if (fig && estado.aba === 'agora') { var h0 = fig.offsetHeight; encaixarFig(fig); if (Math.abs(fig.offsetHeight - h0) > 2) desenharGrafico(); } });
  }
  // 09/12 (Diego): parado no app, o alto do gráfico mostra sempre a taxa mais recente (hora, valor, % sobre ontem),
  // no mesmo formato de quando passa o dedo; a notícia só aparece ao tocar ou passar o dedo no ponto dela
  // 11/12: reserva para quando juros.json não chega (o normal é vir de lá, gravado pelo GitHub de fonte oficial)
  var JUROS = { selic: { v: '13,75%' }, fed: { v: '4,00–4,25%' }, em: '09/12' };
  function jurosAtuais() {
    var j = EXTRA.juros, pc = function (n) { return n.toFixed(2).replace('.', ','); }, dt = function (x) { return x ? x.slice(8, 10) + '/' + x.slice(5, 7) : ''; };
    if (j && j.selic && j.fed && typeof j.selic.v === 'number' && typeof j.fed.de === 'number' && typeof j.fed.ate === 'number') return { selic: pc(j.selic.v) + '%', fed: pc(j.fed.de) + '–' + pc(j.fed.ate) + '%', titulo: 'Selic desde ' + dt(j.selic.desde) + ' (Banco Central) · Fed desde ' + dt(j.fed.desde) + ' (Federal Reserve)' };
    return { selic: JUROS.selic.v, fed: JUROS.fed.v, titulo: 'Selic e Fed: decisões de ' + JUROS.em };
  }
  function taxaDeAgora(fig, d, c, s) {
    var gf = fig.closest('.fita-graf'), leg = gf && gf.querySelector('.fita-leg'); if (!leg) return;
    var inf = leg.querySelector('.agora-info'), u = s[s.length - 1], v = c.valor != null ? c.valor : u.valor, em = c.valor != null ? c.observadoEm : u.em;
    if (!inf) { leg.insertAdjacentHTML('afterbegin', '<span class="agora-info"></span>'); inf = leg.querySelector('.agora-info'); }
    var ref = c.fechamentoAnterior, pct = ref ? (v / ref - 1) * 100 : null, sg = sinal(pct);
    var topo = window.SPOT_TOPO || 'b';
    var JR = jurosAtuais();
    if (topo === 'b') inf.innerHTML = '<span class="ai-juro"><small>Selic</small><strong>' + JR.selic + '</strong></span><span class="ai-juro"><small>Fed</small><strong>' + JR.fed + '</strong></span>';
    if (topo === 'b') inf.title = JR.titulo;
    else if (topo === 'a') inf.innerHTML = pct == null ? '' : '<em class="ai-var c-' + sg + '">' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(pct)) + '</em><small>' + esc(refDia(d).sobre) + '</small>';
    else inf.innerHTML = '<strong>' + F.num(v, 3) + '</strong>' + (pct == null ? '' : '<em class="c-' + sg + '">' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(pct)) + '</em><small>' + esc(refDia(d).sobre) + '</small>');
    inf.classList.toggle('ai-b', topo === 'b'); inf.classList.toggle('ai-a', topo === 'a');
    gf.classList.add('com-agora');
  }
  function desenharGrafico() { var r = desenharGrafico0.apply(this, arguments); if (AG3) try { medirCartaoAg4(); posSpotAg3(); } catch (e) {} return r; }
  // 22/12: o cartão azul da Agora começa no alto (marca, $pot, foto) e segue até o pé do gráfico. São duas partes com o
  // mesmo degradê; a altura de cada uma faz a cor continuar sem emenda
  function medirCartaoAg4() {
    var cab = document.querySelector('.popup-header'), bl = document.querySelector('#p-agora .ag-bloco'); if (!cab || !bl || !bl.offsetHeight) return;
    var st = document.body.style, a = cab.offsetHeight; st.setProperty('--ag4-cab', a + 'px'); st.setProperty('--ag4-h', (a + bl.offsetHeight) + 'px');
  }
  function desenharGrafico0() {
    var gf0 = document.querySelector('.fita-graf.com-agora'); if (gf0 && estado.fita !== 'dia') { gf0.classList.remove('com-agora'); var ai = gf0.querySelector('.agora-info'); if (ai) ai.remove(); }
    ARRASTE = null;
    var d = estado.dados, fig = $('#fig');
    if (!fig) return;
    if (EM_WEB) { medirDoca(); ajustarAtualizado(); encaixarFig(fig); vigiarAgora(); }
    if (EM_WEB && estado.fita !== 'dia') { var h0 = fig.offsetHeight, r0 = desenharPeriodo(); encaixarFig(fig); return Math.abs(fig.offsetHeight - h0) > 2 ? desenharPeriodo() : r0; }
    var svg = fig.querySelector('svg'), s = d.serie || [], c = d.cotacao;
    var W = fig.clientWidth || 360, H = fig.clientHeight || 170;
    // 17/12 noite (Diego: "de manhã diz que a partir das 9h tem gráfico, mas às 7h você já começa com uma linha reta"):
    // a linha do Dia é a do pregão, que abre às 9h. Cotação de antes (madrugada, mercado de fora) não entra.
    // Até o 1º preço do pregão ficam a escala, a linha de ontem e os fatos da manhã sobre ela, com a nota da abertura.
    var preAb = null;
    if (EM_WEB) {
      var hAgD = F.dataISO(new Date().toISOString()) === hojeData(d) ? horaNum(new Date().toISOString()) : null;
      var s9 = s.filter(function (p) { return horaNum(p.em) >= 9; });
      var baseAb = c && (c.fechamentoAnterior || (s.length ? s[s.length - 1].valor : null));
      if (!s9.length && hAgD != null && hAgD < 18 && baseAb > 1) {
        preAb = hAgD < 9 ? 'A linha do dia começa às 9h, com o primeiro preço' : 'Esperando o 1º preço do pregão';
        s9 = [{ em: hojeData(d) + 'T09:00:00-03:00', valor: baseAb }];
      }
      s = s9;
    }
    // 10/12 (Diego: linha "achatada" perto da imagem de compartilhar): a linha começa logo abaixo da taxa de agora; a capa do áudio fica por cima
    // 20/12 (Agora nova, proposta aprovada): taxas na lateral DIREITA, com 3 casas; marcos com nome no alto
    var pl = AG3 ? 14 : 36, pr = AG3 ? 50 : 14, pt = AG3 ? 24 : AG2 ? 52 : EM_WEB ? 64 : 22, pb = 22;
    if (EM_WEB) { var cm = $('#fita-midia'); if (cm) cm.innerHTML = ''; }
    if (!s.length) {
      // 07/12 (Diego: app sem informação de manhã): sem preço do dia ainda, nada quebra; avisa quando a linha começa
      var hAg = horaNum(new Date().toISOString());
      svg.innerHTML = '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle">' + (EM_WEB && hAg < 9 ? 'A linha do dia começa às 9h, com o primeiro preço' : 'Sem cotações registradas hoje') + '</text>' +
        (EM_WEB ? '<text x="' + W / 2 + '" y="' + (H / 2 + 18) + '" text-anchor="middle" class="sem-sub">Toque em Semana para ver os últimos dias</text>' : '');
      var cap0 = $('#cap'); if (cap0) cap0.innerHTML = '';
      return;
    }
    var h0 = 9, hs = s.map(function (p) { return horaNum(p.em); });
    // o eixo vai até o último fato do dia, mesmo que a última cotação seja anterior
    var fUlt = fatosDoDia(d).map(function (f) { return horaNum(f.em); }).concat(hs[hs.length - 1]);
    // depois das 18h a cotação continua (mercado de fora): o eixo vai até 21h e nada passa da borda
    var h1 = Math.min(21, Math.max(13, Math.ceil(Math.max.apply(null, fUlt) + 0.2)));
    // 20/12 (Agora nova): no pregão o eixo vai até as 17h (o fechamento fica marcado à direita, como na proposta)
    if (AG3 && F.dataISO(new Date().toISOString()) === hojeData(d) && horaNum(new Date().toISOString()) < 17) h1 = Math.max(h1, 17);
    if (hs[hs.length - 1] > h1) { s = s.filter(function (p) { return horaNum(p.em) <= h1; }); hs = s.map(function (p) { return horaNum(p.em); }); }
    h0 = Math.min(h0, Math.floor(hs[0]));
    // 21/12 (Diego, TestFlight às 7h41: "vários pontos de manhã no gráfico sem sentido"): na Agora nova o eixo começa às 9h
    // e nada de antes da abertura vira ponto nem marco (o "Por que mexeu?" já diz que o mercado abre às 9h)
    if (preAb && !AG3) { var fh = fatosDoDia(d).map(function (f) { return horaNum(f.em); }).filter(function (h) { return h < 9; }); if (fh.length) h0 = Math.max(6, Math.floor(Math.min.apply(null, fh))); }
    // 10/12 (Diego: gráfico "deitado, tudo reto"): a escala vai da mínima à máxima do dia; o fechamento de ontem só entra se já estiver perto
    var vals = s.map(function (p) { return p.valor; }), lo0 = Math.min.apply(null, vals), hi0 = Math.max.apply(null, vals);
    // 17/12 (Diego, TestFlight às 8h: "na lateral esquerda não tem as taxas e no gráfico não está mostrando as linhas"):
    // de manhã a linha tem um ponto só (ou poucos, todos iguais) e a folga era 15% de uma faixa ZERO: o fechamento de ontem e
    // o aviso nunca entravam e a escala ficava tão estreita que nenhum rótulo de taxa cabia. A folga mínima é 0,15% do preço.
    var tolOntem = Math.max((hi0 - lo0) * .15, lo0 * 0.0015), tolAviso = Math.max((hi0 - lo0) * .3, lo0 * 0.0015);
    if (EM_WEB ? c.fechamentoAnterior && c.fechamentoAnterior >= lo0 - tolOntem && c.fechamentoAnterior <= hi0 + tolOntem : c.fechamentoAnterior) vals.push(c.fechamentoAnterior);
    // 06/12 (Diego): a taxa do aviso do cliente aparece no gráfico; se estiver perto (até 2%), a escala abre para ela caber
    var avs = EM_WEB ? alertas() : [], ref0 = c.valor || s[s.length - 1].valor;
    avs.forEach(function (a) { if (EM_WEB ? a.valor >= lo0 - tolAviso && a.valor <= hi0 + tolAviso : Math.abs(a.valor / ref0 - 1) <= 0.02) vals.push(a.valor); });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), rg = Math.max(hi - lo, EM_WEB ? 0.008 : 0.02);
    // faixa menor que o mínimo: abre igual para cima e para baixo (antes só ganhava 16% de folga e sobrava sem rótulo)
    if (hi - lo < rg) { var meio = (hi + lo) / 2; lo = meio - rg / 2; hi = meio + rg / 2; }
    if (EM_WEB) { lo -= rg * 0.09; hi += rg * 0.07; } else { lo -= rg * 0.25; hi += rg * 0.3; }
    // 10/12 (Diego): alerta longe da taxa do dia fica com a etiqueta no alto (ou embaixo), numa faixa livre, sem cobrir a linha
    var X = function (h) { return pl + (h - h0) / (h1 - h0) * (W - pl - pr); };
    var Y = function (v) { return pt + (hi - v) / (hi - lo) * (H - pt - pb); };
    // 20/12 (Agora nova): a linha do dia na cor do movimento (dólar caindo verde, subindo vermelho, como em todo o app)
    var corDia = AG3 ? (sinal(L.variacao(c)) === 'up' ? '#FF5C5C' : sinal(L.variacao(c)) === 'dn' ? '#5EE0A0' : '#83B8F2') : '#83B8F2';
    if (AG3) estado.escAg3 = { h0: h0, h1: h1, pl: pl, pr: pr, W: W, H: H, pt: pt, pb: pb };
    var g = '<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + corDia + '" stop-opacity="' + (AG3 ? '.2' : '.14') + '"/><stop offset="1" stop-color="' + corDia + '" stop-opacity="0"/></linearGradient></defs>';
    // grade horizontal com rótulos "bonitos"
    var passo = [0.005, 0.01, 0.02, 0.05, 0.1].filter(function (p) { return (hi - lo) / p <= 4; })[0] || 0.1;
    for (var t = Math.ceil(lo / passo) * passo; t <= hi; t += passo) {
      g += '<line class="grade" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(t) + '" y2="' + Y(t) + '"/>';
      g += AG3 ? '<text class="eixo-d" x="' + (W - pr + 8) + '" y="' + (Y(t) + 3.5) + '" text-anchor="start">' + F.num(t, 3) + '</text>' : '<text x="' + (pl - 6) + '" y="' + (Y(t) + 3.5) + '" text-anchor="end">' + F.num(t, passo < 0.01 ? 3 : 2) + '</text>';
    }
    for (var hx = h0, passoH = h1 - h0 > 9 ? 2 : 1; hx <= h1; hx += passoH) if (!EM_WEB || AG3 || hx < h1 - 0.01) g += '<text' + (AG3 ? ' class="eixo-h"' : '') + ' x="' + X(hx) + '" y="' + (H - 4) + '" text-anchor="' + (AG3 && hx === h0 ? 'start' : 'middle') + '">' + hx + 'h</text>';
    if (c.fechamentoAnterior && c.fechamentoAnterior >= lo && c.fechamentoAnterior <= hi) g += '<line class="ontem" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(c.fechamentoAnterior) + '" y2="' + Y(c.fechamentoAnterior) + '"/>';
    var xMidia = EM_WEB ? midiaDoDia(hojeData(d)).map(function (m) { return X(Math.max(hs[0], Math.min(hs[hs.length - 1], horaNum(m.em)))); }) : [];
    var pts = s.map(function (p, i) { return [X(hs[i]), Y(p.valor)]; });
    var lav = linhasDeAviso(avs, lo, hi, Y, pl, W - pr, pt, H - pb, EM_WEB ? pt - 20 : undefined, xMidia, preAb ? null : pts); g += lav.linhas;
    var linha = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    // 17/12 (Diego): com um ponto só (madrugada) não havia linha. Do último preço até agora a taxa é a mesma: a linha segue
    // reta e tracejada até a hora de agora (só até as 18h), e os fatos da manhã ficam em cima dela
    var hAgora = F.dataISO(new Date().toISOString()) === hojeData(d) ? horaNum(new Date().toISOString()) : null, espera = '';
    if (EM_WEB && !preAb && hAgora != null && hAgora < 18 && hAgora - hs[hs.length - 1] > 0.25) {
      var xe = X(Math.min(h1, hAgora)), pu = pts[pts.length - 1];
      espera = '<path class="linha-espera" d="M' + pu[0].toFixed(1) + ' ' + pu[1].toFixed(1) + ' L' + xe.toFixed(1) + ' ' + pu[1].toFixed(1) + '"/>';
    }
    if (preAb && !AG3) g += '<text class="pre-ab" x="' + ((pl + W - pr) / 2).toFixed(1) + '" y="' + (pt - 8) + '" text-anchor="middle">' + preAb + '</text>';
    else if (!preAb) {
      g += '<path d="' + linha + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (H - pb) + ' L' + pts[0][0].toFixed(1) + ' ' + (H - pb) + 'Z" fill="url(#area)"/>';
      g += espera + '<path class="linha"' + (AG3 ? ' style="stroke:' + corDia + '"' : '') + ' d="' + linha + '"/>';
    }
    var fatos = fatosDoDia(d), fsel = fatoSel(d);
    var tMin = preAb ? 0 : new Date(s[0].em).getTime() - 30 * 60000;
    if (AG3) tMin = Math.max(tMin, new Date(hojeData(d) + 'T09:00:00-03:00').getTime());
    var marcas = fatos.filter(function (f) { return new Date(f.em).getTime() >= tMin; }).map(function (f) {
      return { f: f, v: valorEm(s, f.em), x: X(Math.max(h0, Math.min(h1, horaNum(f.em)))) };
    });
    // fatos no mesmo horário ficam lado a lado, sem uma bolinha cobrir a outra
    marcas.forEach(function (m, i) { m.x0 = m.x; if (i && m.x - marcas[i - 1].x < 11) m.x = marcas[i - 1].x + 11; });
    // 21/12: sem os marcos do alto, o ponto precisa ficar EM CIMA da linha: o vizinho que andou não passa do último preço
    // (o par recua junto) e a altura é a da linha no lugar onde o ponto ficou
    if (AG3 && !preAb) { var pl2 = pts.map(function (q) { return { x: q[0], y: q[1] }; }), lx = pl2[pl2.length - 1].x;
      for (var im = marcas.length - 1; im >= 0; im--) { marcas[im].x = Math.min(marcas[im].x, Math.max(lx, marcas[im].x0)); if (im < marcas.length - 1) marcas[im].x = Math.min(marcas[im].x, marcas[im + 1].x - 11); }
      marcas.forEach(function (m) { m.y = yNaLinha(pl2, m.x); }); }
    var yM = function (m) { return m.y != null ? m.y : Y(m.v); };
    var ult = s[s.length - 1], xu = pts[pts.length - 1][0], yu = pts[pts.length - 1][1];
    function tag(x, y, txt) {
      var tw = txt.length * 6.2 + 12, tx = x + 10, ty = y - 9;
      if (tx + tw > W - 2) tx = x - 10 - tw;
      if (ty < 2) ty = y + 9;
      return '<g class="tag-valor" aria-hidden="true"><rect x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" width="' + tw.toFixed(1) + '" height="18" rx="5"/><text x="' + (tx + tw / 2).toFixed(1) + '" y="' + (ty + 12.5).toFixed(1) + '" text-anchor="middle">' + txt + '</text></g>';
    }
    // 07/12 (Diego): máx/mín também não encostam no ponto de agora nem na etiqueta dele
    function caixaTag(x, y, txt) { var tw = String(txt).length * 6.2 + 12; return { x: x + 10 + tw > W - 2 ? x - 10 - tw : x + 10, y: y - 9 < 2 ? y + 9 : y - 9, w: tw, h: 18 }; }
    var evitarDia = lav.caixas.concat(AG2 ? [] : [caixaTag(xu, yu, cv(ult.valor))], [{ x: xu - 8, y: yu - 8, w: 16, h: 16 }]);
    marcas.forEach(function (m) { var y = yM(m); evitarDia.push({ x: m.x - 7, y: y - 20, w: 14, h: 26 }); if (fsel && m.f.id === fsel.id) evitarDia.push(caixaTag(m.x, y, cv(Math.round(m.v * 1000) / 1000))); });
    if (!preAb) g += extremos(pts.map(function (q, i) { return [q[0], q[1], s[i].valor]; }), pl, W - pr, H - pb, 3, evitarDia);
    g += lav.tags;
    // ponto de agora, no fim da linha
    if (!preAb) g += '<circle class="agora-pt agora-dia" cx="' + xu.toFixed(1) + '" cy="' + yu.toFixed(1) + '" r="5"/>';
    // 11/12 (Diego): a taxa de agora aparece uma vez só, na ponta da linha
    // 15/12 (Diego): na Agora nova a taxa de agora já está grande no topo e na plaquinha do $pot; o quadrinho branco só aparece
    // quando a pessoa toca num ponto ou passa o dedo
    if (window.SPOT_TOPO !== 'antigo' && !AG2) g += tag(xu, yu, cv(ult.valor)).replace('class="tag-valor"', 'class="tag-valor tag-agora"');
    marcas.forEach(function (m, i) {
      var on = !!(estado.selFato && fsel && m.f.id === fsel.id), y = yM(m), fala = !on && estado.falaFato === m.f.id;
      var rot = horaDe(m.f.em) + ', ' + m.f.titulo + (m.f.frase ? ': ' + m.f.frase : '') + '. Dólar a ' + F.brl(m.v, 3);
      g += '<g class="market-point fato' + (on ? ' is-selected' : '') + (fala ? ' falando' : '') + (estado.acesos && estado.acesos[m.f.id] ? ' aceso' : '') + '" data-id="' + esc(m.f.id) + '" tabindex="' + (on ? 0 : -1) + '" role="button" aria-pressed="' + on + '" aria-label="' + esc(rot) + '" transform="translate(' + m.x.toFixed(1) + ' ' + y.toFixed(1) + ')">' +
        '<circle class="hit-zone" r="20"/>' + (fala ? '<circle class="halo-fala" r="10"/><circle class="ring-fala" r="7"/>' : '') +
        (on ? '<circle class="pulse-ring ring-green" r="8"/><circle class="pulse-ring ring-red" r="8"/><circle class="foco" r="11"/>' : '') +
        '<circle class="center" r="' + (on ? 4.5 : 4) + '"/><text class="num-fato" y="-9" text-anchor="middle">' + (i + 1) + '</text></g>';
      if (on) g += tag(m.x, y, cv(Math.round(m.v * 1000) / 1000));
    });
    if (!AG2 && (!fsel || !marcas.some(function (m) { return m.f.id === fsel.id; }))) g += tag(xu, yu, cv(ult.valor));
    ARRASTE = { pts: preAb ? [] : pts.map(function (q, i) { return { x: q[0], y: q[1], v: s[i].valor, rot: horaDe(s[i].em) }; }), ref: c.fechamentoAnterior, sobre: refDia(d).sobre, casas: 3, fatos: marcas.map(function (m) { return { x: m.x, f: m.f, data: hojeData(d) }; }) };
    svg.innerHTML = g;
    if (EM_WEB && !AG2) taxaDeAgora(fig, d, c, s);
    if (EM_WEB) pendurarMidia(midiaDoDia(hojeData(d)).map(function (m) { var depois = F.dataISO(m.em) > hojeData(d), h = depois ? hs[hs.length - 1] : Math.max(hs[0], Math.min(hs[hs.length - 1], horaNum(m.em))); return { m: m, x: X(h), y: Y(valorEm(s, m.em)) }; }), FAIXA_MIDIA);
    // a capa do áudio fica por cima da linha; se a linha passa embaixo dela, a capa fica apagada (o toque continua)
    // 11/12 (Diego: "o áudio está encobrindo número"): se a capa cobre ponto, número, etiqueta ou a linha, ela encolhe;
    // se ainda cobre, desce pequena para o pé do gráfico; se nem assim cabe, fica pequena e bem apagada (o toque continua)
    if (EM_WEB) ajustarFaixaMidia(fig, H - pb);
    if (!$('#cap')) return;
    // linha abaixo do gráfico: o movimento do dólar no horário do fato (ou o último registro)
    var cap;
    if (fsel && marcas.length) {
      var v = precoNaHora(s, fsel.em), ant = c.fechamentoAnterior;
      var pct = v != null && ant ? (v / ant - 1) * 100 : null;
      cap = '<span class="h">' + horaDe(fsel.em) + '</span><span class="t">' + (v == null ? 'Antes da abertura do dólar' : 'Dólar ' + (pct == null ? 'a ' : pct > 0.005 ? 'sobe ' + F.pct(pct) + ' e está a ' : pct < -0.005 ? 'cai ' + F.pct(Math.abs(pct)) + ' e está a ' : 'estável a ') + F.brl(Math.round(v * 1000) / 1000, 3)) + '</span>';
    } else {
      var evs = ult.evento && evento(ult.evento);
      cap = '<span class="h">' + horaDe(ult.em) + '</span><span class="t">' + esc(evs ? evs.titulo : 'Cotação registrada: ' + F.brl(ult.valor, ult.casas || 3)) + '</span>' +
        '<span class="f">' + esc(ult.fonte) + ' · ' + F.brl(ult.valor, ult.casas || 3) + '</span>';
    }
    var capEl = $('#cap'); if (capEl) capEl.innerHTML = cap;
  }
  function evento(id) { return (estado.dados.linhaDoTempo || []).filter(function (e) { return e.id === id; })[0]; }
  function pontoDoEvento(id) { return (estado.dados.serie || []).filter(function (p) { return p.evento === id; })[0]; }
  // 08/12 (Diego): o aviso sai do meio da Agora; tocar no fato novo do gráfico abre o aviso dele
  function abrirAvisoDoFato(id) {
    var f = fatoDe(id); if (!f) return;
    var dia = F.dataISO(f.em), ks = (f.textoId ? ['tx:' + dia + ':' + String(f.textoId).replace(/^dg-/, '')] : []).concat(['ft:' + dia + ':' + f.id]);
    var k = ks.filter(function (x) { return document.querySelector('#p-mesa [data-mesa-item="' + x + '"]'); })[0];
    if (k) { conta('toque/grafico-abre-aviso'); abrirItemMesa(k); }
  }
  // 09/12 (Diego): a notícia do ponto aparece no texto de cima do gráfico (Dia e Semana), ao passar o dedo ou tocar
  function mostrarFato(f, data) {
    if (!conversa || !f) return;
    var rot = data && estado.dados && data !== hojeData(estado.dados) ? diaCurto(data).charAt(0) + diaCurto(data).slice(1).toLowerCase() + ', ' + horaDe(f.em) : 'às ' + horaDe(f.em);
    conversa.agora(f, rot);
    document.querySelectorAll('#fig .fita-fato-g').forEach(function (g) { g.classList.toggle('sel', g.dataset.id === f.id); });
  }
  // 11/12 (Diego): enquanto a fala embaixo conta um dado, o ponto dele no gráfico fica marcado (anel azul que pulsa)
  function marcarFala(f) {
    if (f.fim && estado.verPregao) document.body.classList.remove('ag2-revendo');
    var m = /^(?:novo|ult|rev):(.+?)(?::com-frase)?(?::cont)?$/.exec(f.id || ''), id = m ? m[1] : (/:cont$/.test(f.id || '') ? estado.falaFato : null);
    if (id && !fatoDe(id)) id = null;
    if (id === estado.falaFato) return;
    estado.falaFato = id;
    if (id && estado.verPregao) { estado.acesos = estado.acesos || {}; estado.acesos[id] = 1; document.querySelectorAll('.market-point[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]').forEach(function (g) { g.classList.add('aceso'); }); }
    document.querySelectorAll('.market-point.falando').forEach(function (g) { g.classList.remove('falando'); g.querySelectorAll('.ring-fala,.halo-fala').forEach(function (r) { r.remove(); }); });
    if (!id) return;
    document.querySelectorAll('.market-point[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]').forEach(function (g) {
      if (g.classList.contains('is-selected')) return;
      g.classList.add('falando');
      [['halo-fala', 10], ['ring-fala', 7]].forEach(function (k) { var r = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); r.setAttribute('class', k[0]); r.setAttribute('r', k[1]); g.insertBefore(r, g.querySelector('.center')); });
    });
  }

  // 12/12 (Diego): a etiqueta do ponto tocado (ou da notícia que chegou) fica 7 s e some; com o gráfico parado, só a taxa de agora
  var tSel = null;
  function soltarSelDepois(id) { if (!EM_WEB) return; clearTimeout(tSel); tSel = setTimeout(function () { if (estado.selFato === id) { estado.selFato = null; desenharGrafico(); } }, 7000); }
  function selecionarPonto(id, foco) {
    estado.selFato = id; soltarSelDepois(id);
    var f = fatoDe(id);
    if (f) estado.selEvento = f.textoId || f.id;
    desenharGrafico();
    var n = $('#news'); if (n) { var h = newsHTML(estado.dados); n.innerHTML = h; n.hidden = !h; }
    if (conversa && f) mostrarFato(f);
    if (EM_WEB) renderFitaLista();
    renderMexeu(estado.dados);
    if (foco) { var el = document.querySelector('.market-point[data-id="' + id + '"]'); if (el) el.focus(); }
  }

  // ---------- O que mexeu ----------
  function renderMexeu(d) {
    var ref = agoraRef(d).getTime();
    var evs = (d.linhaDoTempo || []).filter(function (e) { return (e.tipo === 'diego' || new Date(e.em).getTime() <= ref) && !alertaRepetido(e, d); })
      .sort(function (a, b) { return new Date(b.em) - new Date(a.em); });
    if (!estado.selEvento && evs.length) estado.selEvento = evs[0].id;
    var cab = cabecalho(d);
    var titulo = cab.dia.charAt(0).toUpperCase() + cab.dia.slice(1) + ', ' + (+cab.p[2]) + ' de ' + MESES_LONGO[+cab.p[1] - 1];
    var html = blocoAviso(d) + '<h1 class="sec">O que mexeu</h1><p class="sub">' + esc(titulo) + '</p>' +
      '<div class="sec-h"><h2>Linha do tempo</h2><span>' + evs.length + (evs.length === 1 ? ' registro' : ' registros') + '</span></div><ul class="lista">';
    evs.forEach(function (e) {
      var on = e.id === estado.selEvento, pt = fatoDe(e.id) || (estado.dados && fatosDoDia(d).filter(function (f) { return f.textoId === e.id || f.motivoId === e.id; })[0]);
      var m = [];
      m.push(e.tipo === 'diego' ? '<span class="dg-tag">Do Diego</span>' + (estado.novos[e.id] ? '<span class="dg-novo">Novo</span>' : '') : '<span>' + esc(e.fonte) + '</span>');
      if (e.cotacao != null) m.push('<span class="dot"></span><span class="p">R$ ' + cv(e.cotacao) + '</span>');
      if (e.variacaoPct != null) m.push('<span class="v ' + sinal(e.variacaoPct) + '">' + F.pct(e.variacaoPct, true) + '</span>');
      var acoes = '';
      if (pt) acoes += '<span class="mini" data-grafico="' + pt.id + '" role="button" tabindex="0">' + I.grafico + 'Ver no gráfico</span>';
      if (urlSegura(e.url)) acoes += '<a class="mini" href="' + esc(e.url) + '" target="_blank" rel="noopener">' + I.externo + 'Abrir a fonte</a>';
      html += '<li><div class="ev-mexeu' + (on ? ' sel' : '') + (e.decisivo ? ' decisivo' : '') + '" role="button" tabindex="0" aria-pressed="' + on + '" data-ev="' + e.id + '">' +
        '<span class="h">' + horaDe(e.em) + '</span><div><b>' + esc(semEmoji(e.titulo)) + '</b><div class="m">' + m.join('') + '</div>' +
        (e.tipo === 'diego' && e.texto ? (on ? glossar(textoRico(e.texto)) : '<div class="zap curto">' + esc(e.resumo || textoPlano(e.texto)) + '</div>') : '') +
        (acoes ? '<div class="acoes">' + acoes + '</div>' : '') + (EM_WEB ? eEuHTML(e, 'ev-' + e.id) : '') + '</div>' +
        (EM_WEB && e.tipo === 'diego' && e.texto && window.SpotCartaoImagem ? '<span class="mc-env ev-env" role="button" tabindex="0" data-texto-enviar="' + esc(e.id) + '" aria-label="Enviar este texto como imagem">' + I_ENVIAR + '</span>' : '') + '</div></li>';
    });
    html += '</ul>' + (evs.length ? '' : '<p class="sub">Nada registrado ainda hoje.</p>') + RODAPE_ABA;
    $('#p-mexeu').innerHTML = html;
  }

  // ---------- Vem aí ----------
  function contagem(ms) {
    var min = Math.round(ms / 60000);
    if (min < 60) return 'Em ' + Math.max(1, min) + ' min';
    if (min < 24 * 60) return 'Em ' + Math.floor(min / 60) + 'h' + String(min % 60).padStart(2, '0');
    return null;
  }
  // 15/12 (Diego): "Agenda · Vem aí" conversa com o card Vem aí da Agora. O próximo evento vem primeiro, em destaque;
  // a data aparece uma vez só (não em cada item); cada item mostra a hora e a bandeira; depois os já divulgados.
  function renderVem2(d) {
    if (AG3) return renderVem3(d);
    var agora = agoraRef(d), ag = (d.agenda || []).slice().sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    var hojeISO = F.dataISO(agora.toISOString()), ph = F.partesBR(agora.toISOString());
    var deHoje = ag.filter(function (e) { return F.dataISO(e.em) === hojeISO; });
    var vindo = ag.filter(function (e) { return !e.resultado && new Date(e.em) > agora; });
    var prox = vindo[0], feitos = deHoje.filter(function (e) { return e.resultado || new Date(e.em) <= agora; }).reverse();
    var pr = proximoDia(d);
    function diaRot(iso) {
      var nd = Math.round((new Date(iso + 'T12:00:00-03:00') - new Date(hojeISO + 'T12:00:00-03:00')) / 864e5), pp = F.partesBR(iso + 'T12:00:00-03:00');
      var wd = maiuscula(pp.weekday.replace('-feira', ''));
      return (nd === 0 ? 'Hoje' : nd === 1 ? 'Amanhã · ' + wd : wd) + ', ' + (+pp.day) + '/' + pp.month;
    }
    // cabeçalho de cada dia com a folhinha de data e quantos eventos tem
    function secDia(iso, rot, n) {
      // a folhinha já diz o dia e a data: o título fica só com o nome do dia, e embaixo quantos eventos
      return '<div class="sec-h vm-sec vm-dia">' + folhaData(iso, 'fdata-m') + '<h2>' + esc(rot.split(/ · |, /)[0]) + '<small>' + n + (n === 1 ? ' evento' : ' eventos') + '</small></h2></div>';
    }
    function pais(e) { return '<span class="vm-pais">' + bandeira(e.pais, 16) + esc(PAIS[e.pais] || e.pais || '') + '</span>'; }
    function linha(e, feito) {
      var fr = e.resultado ? L.fraseEvento(e) : null, aguarda = !e.resultado && new Date(e.em) <= agora;
      return '<article class="vm-it' + (feito ? ' feito' : '') + '"><span class="vm-h">' + horaDe(e.em) + '</span><div class="vm-c">' + pais(e) +
        '<b>' + esc(semEmoji(e.titulo)) + '</b>' +
        (fr ? '<div class="res">' + fr.map(function (x) { return x.t != null ? esc(x.t) : '<strong>' + esc(x.n) + '</strong>'; }).join('') + '</div>' : '') +
        (aguarda ? '<small class="vm-esp">Aguardando o resultado</small>' : '') +
        (e.descricao ? '<p class="vm-desc" data-vm-abre tabindex="0">' + glossar(esc(e.descricao)) + '</p>' : '') +
        (e.resultado && e.fonte ? '<span class="vm-fonte">' + esc(e.fonte) + ' · Resultado</span>' : '') +
        (!feito ? eEuHTML(e, 'ag-' + e.id) : '') + '</div></article>';
    }
    var html = blocoAviso(d) + '<h1 class="sec vm-tit">' + (AG5 ? 'Agenda' : 'Agenda <i>·</i> Vem aí') + '</h1><p class="sub">Horário de Brasília' + (deHoje.length ? ' · ' + deHoje.length + (deHoje.length === 1 ? ' evento hoje' : ' eventos hoje') : '') + '</p>'; // 16/12 (Diego): a data já está no alto, não repete
    if (prox) {
      var t = new Date(prox.em), ehHoje = F.dataISO(prox.em) === hojeISO, cd = ehHoje ? contagem(t - agora) : diaRot(F.dataISO(prox.em));
      html += '<article class="vm-dest" id="vm-prox"><div class="vm-dest-h"><span>Próximo</span>' + pais(prox) + '<span class="cd">' + I.relogio + esc(cd || '') + '</span></div>' +
        '<div class="vm-dest-c">' + folhaData(F.dataISO(prox.em), '', ehHoje && horaDe(prox.em)) + '<span class="vm-dest-t">' + (ehHoje ? '' : '<b class="vm-hora">' + horaDe(prox.em) + '</b>') + '<b class="vm-nome">' + esc(semEmoji(prox.titulo)) + '</b></span></div>' +
        (prox.descricao ? '<p>' + glossar(esc(prox.descricao)) + '</p>' : '') + eEuHTML(prox, 'ag-' + prox.id) + '</article>';
    } else if (pr && pr.itens.length) {
      var i0 = pr.itens[0];
      html += '<article class="vm-dest" id="vm-prox"><div class="vm-dest-h"><span>Próximo</span><span class="cd">' + I.relogio + esc(diaRot(pr.data)) + '</span></div>' +
        '<div class="vm-dest-c">' + folhaData(pr.data) + '<span class="vm-dest-t">' + (i0.hora ? '<b class="vm-hora">' + esc(i0.hora) + '</b>' : '') + '<b class="vm-nome">' + esc(i0.nome) + '</b></span></div>' +
        '<p>Da agenda do Fechamento de hoje. A agenda completa do dia sai cedo, na página das 6h.</p></article>';
    } else {
      html += '<article class="vm-dest vazio"><div class="vm-dest-c"><b class="vm-nome">Nada mais na agenda por enquanto</b></div><p>A agenda do próximo dia sai cedo, na página das 6h.</p></article>';
    }
    var resto = vindo.slice(1), grupos = {};
    resto.forEach(function (e) { var k = F.dataISO(e.em); (grupos[k] = grupos[k] || []).push(e); });
    Object.keys(grupos).sort().forEach(function (k) {
      html += secDia(k, k === hojeISO ? 'Ainda hoje' : diaRot(k), grupos[k].length) + grupos[k].map(function (e) { return linha(e, false); }).join('');
    });
    if (!prox || !vindo.some(function (e) { return F.dataISO(e.em) > hojeISO; })) {
      var outros = pr && pr.itens.slice(prox ? 0 : 1);
      if (outros && outros.length) html += secDia(pr.data, diaRot(pr.data), outros.length) + outros.map(function (x) {
        return '<article class="vm-it"><span class="vm-h">' + esc(x.hora || '·') + '</span><div class="vm-c"><b>' + esc(x.nome) + '</b></div></article>';
      }).join('');
    }
    // 16/12 (referência Strava): a seção mostra os 2 mais recentes e "Ver todos" no canto do título abre o resto,
    // para a Leitura do Diego não ficar lá embaixo
    if (feitos.length) {
      var curto = feitos.length > 2 && !estado.vmTodos;
      html += '<div class="sec-h vm-sec"><h2>Já divulgados</h2>' + (curto ? '<button type="button" class="vm-todos" data-vm-todos>Ver todos (' + feitos.length + ')</button>' : '<span>' + feitos.length + (feitos.length === 1 ? ' resultado' : ' resultados') + '</span>') + '</div>' +
        (curto ? feitos.slice(0, 2) : feitos).map(function (e) { return linha(e, true); }).join('');
    }
    var le = d.leitura || {};
    html += '<div class="sec-h vm-sec" id="leitura"><h2>Leitura do Diego</h2></div>' +
      playerHTML(le.audioUrl, le.audioUrl ? (le.audioTitulo || 'Ouça a leitura do Diego') : 'Áudio da Mesa', le.audioDuracao) +
      '<p class="leitura-txt">' + glossar(esc(le.texto || 'A leitura do dia ainda não saiu.')) + '</p>' +
      '<button type="button" class="vm-link" data-ir-consulta>' + (I.info || '') + '<span><b>Dados para consulta</b><small>Fechamento, PTAX e No Radar</small></span>' + SETA_D + '</button>' + RODAPE_ABA;
    $('#p-vem').innerHTML = telaUSD(html);
    ligarPlayer($('#p-vem .player'));
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-vm-todos]')) return;
    e.stopPropagation(); estado.vmTodos = true; conta('agenda/ver-todos'); renderVem2(estado.dados);
  });
  function renderVem(d) {
    if (AG2) return renderVem2(d);
    var agora = agoraRef(d), ag = (d.agenda || []).slice().sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    var prox = ag.filter(function (e) { return new Date(e.em) > agora && !e.resultado; })[0];
    var hojeISO = F.dataISO(agora.toISOString());
    var faixa = '';
    if (ag.length) {
      var a = F.partesBR(ag[0].em), b = F.partesBR(ag[ag.length - 1].em);
      faixa = a.month === b.month ? 'Agenda de ' + (+a.day) + (a.day === b.day ? '' : ' a ' + (+b.day)) + ' de ' + MESES_LONGO[+a.month - 1]
        : 'Agenda de ' + (+a.day) + '/' + a.month + ' a ' + (+b.day) + '/' + b.month;
    }
    var html = blocoAviso(d) + '<h1 class="sec">Vem aí</h1><p class="sub">' + esc(faixa || 'Sem eventos na agenda') + '</p><div class="duas"><div>';
    ag.forEach(function (e) {
      var p = F.partesBR(e.em), t = new Date(e.em), passou = t <= agora;
      var dISO = F.dataISO(e.em);
      var dias = Math.round((new Date(dISO + 'T12:00:00-03:00') - new Date(hojeISO + 'T12:00:00-03:00')) / 864e5);
      var quando = dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : p.weekday.charAt(0).toUpperCase() + p.weekday.slice(1);
      var cd;
      if (e.resultado) cd = L.etapaEvento(e) === 'divulgado' || L.etapaEvento(e) === 'resultado' ? 'Divulgado' : 'Em andamento';
      else if (passou) cd = /^(payroll|inflacao|dados-eua|fed|copom|leilao)$/.test(e.tipo) ? 'Aguardando o resultado' : 'Já aconteceu';
      else cd = dias === 0 ? contagem(t - agora) : 'Em ' + dias + (dias === 1 ? ' dia' : ' dias');
      var fr = e.resultado ? L.fraseEvento(e) : null;
      html += '<article class="ag' + (prox && prox.id === e.id ? ' prox' : '') + (passou && !e.resultado ? ' passou' : '') + '">' +
        '<div class="ag-h">' + bandeira(e.pais, 22) + '<span>' + esc(PAIS[e.pais] || e.pais) + '</span><span class="cd">' + I.relogio + esc(cd) + '</span></div>' +
        '<div class="ag-c"><div class="dia"><b>' + p.day + '</b><span>' + MESES[+p.month - 1].toUpperCase() + '</span></div>' +
        '<div><small>' + quando + ' · ' + horaDe(e.em) + ' de Brasília</small><b>' + esc(e.titulo) + '</b></div></div>' +
        (fr ? '<div class="res">' + fr.map(function (x) { return x.t != null ? esc(x.t) : '<strong>' + esc(x.n) + '</strong>'; }).join('') + '</div>' : '') +
        '<p>' + glossar(esc(e.descricao || '')) + '</p>' + (EM_WEB ? eEuHTML(e, 'ag-' + e.id) : '') + '</article>';
    });
    var le = d.leitura || {};
    html += '</div><div><div class="sec-h" id="leitura"><h2>Leitura do Diego</h2></div>' +
      playerHTML(le.audioUrl, le.audioUrl ? (le.audioTitulo || 'Ouça a leitura do Diego') : 'Áudio da Mesa', le.audioDuracao) +
      '<p class="leitura-txt">' + glossar(esc(le.texto || 'A leitura do dia ainda não saiu.')) + '</p>' + RODAPE_ABA + '</div></div>';
    $('#p-vem').innerHTML = telaUSD(html);
    ligarPlayer($('#p-vem .player'));
  }
  function mmss(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  // 07/12 (Diego): velocidade como no WhatsApp (1x, 1,5x, 2x). Fica guardada para os próximos áudios.
  var VELS = [1, 1.5, 2], VEL_ROT = { 1: '1x', 1.5: '1,5x', 2: '2x' };
  function velAudio() { var v = 1; try { v = +localStorage.getItem('spot-vel') || 1; } catch (e) {} return VELS.indexOf(v) >= 0 ? v : 1; }
  // Um player por vez: tocar um pausa o outro (Agora e Vem aí usam o mesmo áudio).
  function ligarPlayer(pl) {
    if (!pl) return;
    var au = pl.querySelector('audio'); if (!au) return;
    var bv = pl.querySelector('[data-vel]');
    au.playbackRate = au.defaultPlaybackRate = velAudio();
    if (bv) bv.addEventListener('click', function (e) {
      e.stopPropagation();
      var v = VELS[(VELS.indexOf(velAudio()) + 1) % VELS.length];
      try { localStorage.setItem('spot-vel', v); } catch (x) {}
      au.playbackRate = au.defaultPlaybackRate = v; bv.textContent = VEL_ROT[v]; conta('toque/audio-vel-' + v);
    });
    var bt = pl.querySelector('.play'), tempo = pl.querySelector('[data-tempo]'), prog = pl.querySelector('[data-progresso]');
    // Áudio gravado no navegador às vezes não informa a duração: aí vale a que o gerencial mediu.
    au.addEventListener('loadedmetadata', function () { if (isFinite(au.duration)) tempo.textContent = 'Áudio da Mesa · ' + mmss(au.duration); });
    au.addEventListener('error', function () { tempo.textContent = 'Áudio indisponível'; bt.disabled = true; });
    au.addEventListener('timeupdate', function () {
      var dur = isFinite(au.duration) ? au.duration : 0;
      prog.style.width = (dur ? au.currentTime / dur * 100 : 0) + '%';
      tempo.textContent = mmss(au.currentTime) + (dur ? ' / ' + mmss(dur) : '');
    });
    au.addEventListener('ended', function () { pl.classList.remove('tocando'); bt.setAttribute('aria-label', 'Tocar o áudio'); });
    au.addEventListener('pause', function () { pl.classList.remove('tocando'); bt.setAttribute('aria-label', 'Tocar o áudio'); });
    au.addEventListener('play', function () {
      au.playbackRate = velAudio();
      document.querySelectorAll('.player audio').forEach(function (o) { if (o !== au && !o.paused) o.pause(); });
      pl.classList.add('tocando'); bt.setAttribute('aria-label', 'Pausar');
    });
    bt.addEventListener('click', function () {
      if (EM_WEB) { ouvirAudio({ url: au.getAttribute('src'), titulo: (pl.querySelector('.who b') || {}).textContent, em: pl.dataset.em, dur: +pl.dataset.dur || 0 }); return; }
      if (au.paused) { conta('toque/ouvir-audio'); au.play().catch(function () {}); } else au.pause();
    });
  }

  // 08/12 (Diego): o áudio tocava sozinho e a pessoa se perdia na tela. Agora o toque no áudio abre uma tela só dele,
  // com o $pot e a taxa sempre à vista; o áudio só toca nesta tela e para quando a pessoa pausa ou fecha.
  // linha que sobe e desce como o dólar num dia (sempre a mesma para o mesmo áudio)
  function ondaAudio(chave) {
    if (ondaAudio.c && ondaAudio.c.k === chave) return ondaAudio.c;
    var h = 0, str = String(chave || 'audio'); for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    var rnd = function () { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    var N = 64, v = 0, pts = [];
    for (var j = 0; j < N; j++) { v += (rnd() - .5) * 1.6 + (j % 9 === 4 ? (rnd() - .5) * 3 : 0); v *= .9; pts.push(v); }
    var lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts), Y = function (x) { return 6 + (1 - (x - lo) / ((hi - lo) || 1)) * 32; };
    var ys = pts.map(Y), d = ys.map(function (y, k) { return (k ? 'L' : 'M') + (k / (N - 1) * 300).toFixed(1) + ' ' + y.toFixed(1); }).join('');
    ondaAudio.c = { k: chave, d: d, y: function (fr) { var x = fr * (N - 1), k = Math.min(N - 2, Math.floor(x)), t = x - k; return ys[k] + (ys[k + 1] - ys[k]) * t; } };
    return ondaAudio.c;
  }
  // 08/12 (Diego): "Dólar · Áudio da manhã"
  // cópia do $pot sempre com a taxa na antena (a tela alterna taxa e "$")
  function spotComTaxa(svg, pre, taxa) {
    if (!svg) return null; var cl = svg.cloneNode(true), tx = taxaDoSpot() || {}; tx.taxa = taxa || (tx.cotacao != null ? F.num(tx.cotacao, 3) : tx.taxa);
    try { if (tx.taxa && window.SpotDesenho) { delete cl.dataset.vbOriginal; if (svg.dataset.vbOriginal) cl.dataset.vbOriginal = svg.dataset.vbOriginal; SpotDesenho.antena(cl, pre, tx.taxa, tx.sentido || 'eq', false); } } catch (e) {}
    return cl;
  }
  function tituloAudio(a) { var t = (a && a.titulo) || 'Áudio do Diego'; return /^d[óo]lar\b/i.test(t) ? t : 'Dólar · ' + t; }
  // 08/12 (Diego): o robô do GitHub usa isto para montar o vídeo do áudio (ferramentas/video_audio.js)
  function infoVideoAudio(a) {
    var svg = new DOMParser().parseFromString(SpotDesenho.svg('vq-'), 'image/svg+xml').documentElement;
    try { var d0 = spot && spot.decisao && spot.decisao(); SpotDesenho.aplicar(svg, 'vq-', { olhos: (d0 && d0.olhos) || 'neutral', etiqueta: null, legenda: '' }); } catch (e) {}
    var quando = a.em ? diaLongo(F.dataISO(a.em)).toLowerCase() + ' · ' + horaDe(a.em) : '';
    // taxa da hora do áudio (ponto da linha do dia mais perto), com 3 casas como na antena do app
    var dd = estado.dados || {}, t0 = a.em ? new Date(a.em).getTime() : Date.now(), melhor = null;
    (dd.serie || []).forEach(function (p) { if (p.valor == null) return; var dt = Math.abs(new Date(p.em).getTime() - t0); if (!melhor || dt < melhor.dt) melhor = { dt: dt, v: p.valor }; });
    var v = melhor && melhor.dt < 3 * 3600e3 ? melhor.v : dd.cotacao && dd.cotacao.valor;
    var sv1 = spotComTaxa(svg, 'vq-', v != null ? F.num(v, 3) : ''), sv2 = null;
    // 09/12 (Diego): no vídeo os olhos também alternam entre o humor e a variação do dia
    try { var dz = spot && spot.decisao && spot.decisao(); if (dz && dz.variacao != null && !isNaN(dz.variacao)) { sv2 = sv1.cloneNode(true); SpotDesenho.placar(sv2, 'vq-', dz, true); } } catch (e) { sv2 = null; }
    // 14/12 (Diego): a plaquinha alterna a cada 10 s entre a taxa e o "$" do próprio desenho; nos últimos 5 s volta o "$"
    // e aparece a nota com a bandeira dos EUA que é do $pot (a etiqueta note-us). Nada de arte nova, nada de seta na cabeça.
    var svCif = svg.cloneNode(true), svFim = null;
    try { svFim = svg.cloneNode(true); SpotDesenho.aplicar(svFim, 'vq-', { olhos: (d0 && d0.olhos) || 'neutral', etiqueta: 'note-us', legenda: '' }); } catch (e) { svFim = null; }
    return { svg: sv1, svg2: sv2, svgCif: svCif, svgFim: svFim, titulo: tituloAudio(a), dataTxt: quando, em: a.em || '', onda: ondaAudio(a.url).d, durSeg: a.dur || 0 };
  }
  if (EM_WEB) window.SpotInfoVideoAudio = infoVideoAudio;
  // 10/12 (Diego: demorava a aparecer o vídeo): o vídeo do áudio (7-8 MB) começa a baixar quando a tela do áudio abre
  // e fica guardado na memória; o compartilhar só espera o que falta.
  var VIDEOS = {};
  // 17/12 (Diego): no app de teste (/app-previa/) o vídeo é o do desenho novo, feito pelo robô em audios/<nome>.previa.mp4
  function urlVideoAudio(a) { var suf = /\/app-previa\//.test(location.pathname) ? '.previa.mp4' : '.mp4'; return /\/audios\/[^\/?#]+\.[a-z0-9]+(\?|#|$)/i.test(a && a.url || '') ? new URL('../audios/' + a.url.split(/[?#]/)[0].split('/').pop().replace(/\.[a-z0-9]+$/i, suf), location.href).href : ''; }
  function videoDoAudio(u) {
    if (!u) return Promise.resolve(null);
    if (!VIDEOS[u]) VIDEOS[u] = fetch(u).then(function (r) { return r.ok && /video|octet/.test(r.headers.get('content-type') || '') ? r.blob() : null; }).catch(function () { return null; })
      .then(function (b) { if (!b) delete VIDEOS[u]; return b; });
    return VIDEOS[u];
  }
  function humoresDoAudio(a) {
    var dia = a && a.em ? F.dataISO(a.em) : null, ex = dia ? textosDoDia(dia).filter(function (t) { return t.tipo === 'expectativa'; }).pop() : null;
    var t = ((a && (a.resumo || a.titulo)) || '') + ' ' + ((ex && ex.texto) || '');
    var up = (t.match(/\b(alta|sub(ir|indo|iu|a)|press[ãa]o|mais caro|avan[çc]o)\b/gi) || []).length, dn = (t.match(/\b(queda|ca(ir|indo|iu|i)|recu(o|ar|ou)|al[íi]vio|mais barato)\b/gi) || []).length;
    var dir = up > dn ? 1 : dn > up ? -1 : 0;
    if (!up && !dn) { var dc = spot && spot.decisao && spot.decisao(); if (dc && dc.variacao != null) dir = dc.variacao > 0.3 ? 1 : dc.variacao < -0.3 ? -1 : 0; }
    return dir > 0 ? ['strong-up', 'volatile', 'up'] : dir < 0 ? ['strong-down', 'volatile', 'down'] : ['flat', 'volatile', 'focus'];
  }
  function ouvirAudio(a) {
    if (EM_WEB) videoDoAudio(urlVideoAudio(a));
    if (!a || !urlSegura(urlDoSite(a.url))) return;
    document.querySelectorAll('.player audio').forEach(function (o) { if (!o.paused) o.pause(); });
    var velho = document.querySelector('.ouvir'); if (velho) velho.remove();
    conta('toque/ouvir-audio');
    var tx = taxaDoSpot(), c = estado.dados && estado.dados.cotacao, vd = c ? varDia(c) : null, sg = sinal(vd);
    var quando = a.em ? diaLongo(F.dataISO(a.em)).toLowerCase() + ' · ' + horaDe(a.em) : '';
    var o = document.createElement('div'); o.className = 'ouvir'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Áudio do Diego');
    // 29/12 (Diego): a foto do amanhecer no alto da folha, o título sem repetir, e as peças do áudio como estão no app
    var pad = noPadrao();
    o.innerHTML = '<div class="ou-fundo"></div><div class="ou-folha' + (pad ? ' cf' : '') + '">' + (pad ? '<div class="n-foto" style="background-image:url(imagens/agora/amanhecer.jpg)"></div><div class="n-cab"><h3 class="ou-tit">' + esc(tituloAudio(a).replace(/^D[óo]lar · /, '')) + '</h3><button type="button" class="ou-x fc-x" aria-label="Fechar o áudio">' + I_X + '</button></div><p class="n-ap so">' + esc(quando ? quando.charAt(0).toUpperCase() + quando.slice(1).replace(' · ', ', ') : '') + '</p>' :
      '<div class="ou-topo"><span>Áudio do Diego' + (quando ? ' · ' + esc(quando) : '') + '</span><span class="ou-acoes"><button type="button" class="ou-x ou-env" aria-label="Compartilhar o áudio">' + I_ENVIAR + '</button><button type="button" class="ou-x" aria-label="Fechar o áudio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></span></div>') +
      // 15/12 (Diego): no áudio vai a foto dele, ao lado do $pot; a barra com a nota (o gráfico do áudio) continua
      (AG2 ? '<div class="ou-duo"><img class="ou-foto" src="imagens/diego.jpg" alt="Diego Cordeiro"><div class="ou-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('ou-') : '') + '</div></div>' :
      '<div class="ou-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('ou-') : '') + '</div>') +
      // 08/12 (Diego): a taxa já está na antena do $pot, não repete em texto
      (pad ? '' : '<h2 class="ou-tit">' + esc(tituloAudio(a)) + '</h2>') +
      // 16/12 (Diego): sem a linha "Leitura do Diego · 2 min 08 s": o topo já diz que é o áudio dele e a duração está na barra

      // 08/12 (Diego): em vez da linha reta, a barra do áudio oscila como o dólar; a parte já ouvida fica escura
      '<div class="ou-onda"><svg viewBox="0 0 300 44" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="ou-clip"><rect x="0" y="0" width="0" height="44"/></clipPath></defs>' +
        '<path class="ou-l0" d="' + ondaAudio(a.url).d + '"/><path class="ou-l1" clip-path="url(#ou-clip)" d="' + ondaAudio(a.url).d + '"/></svg><i class="ou-ponto"></i>' +
        '<input class="ou-barra" type="range" min="0" max="1000" value="0" step="1" aria-label="Posição do áudio"></div>' +
      '<div class="ou-tempos"><span data-ou-t>0:00</span>' + (pad ? '<button type="button" class="ou-vel" aria-label="Velocidade do áudio">' + VEL_ROT[velAudio()] + '</button>' : '') + '<span data-ou-d>' + (a.dur ? mmss(a.dur) : '') + '</span></div>' +
      '<div class="ou-bts"><button type="button" class="ou-pulo" data-ou-pulo="-15" aria-label="Voltar 15 segundos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4v4h4"/></svg><small>15</small></button>' +
        '<button type="button" class="ou-play" aria-label="Pausar"><span class="ou-nota" aria-hidden="true"></span>' + PLAY + '</button>' +
        '<button type="button" class="ou-pulo" data-ou-pulo="15" aria-label="Avançar 15 segundos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4v4h-4"/></svg><small>15</small></button></div>' +
      (pad ? '<button type="button" class="n-bt ou-env">Enviar o áudio</button>' : '<button type="button" class="ou-vel" aria-label="Velocidade do áudio">' + VEL_ROT[velAudio()] + '</button>') +
      '<audio preload="auto" src="' + esc(urlDoSite(a.url)) + '"></audio></div>';
    document.body.appendChild(o);
    // 16/12 (Diego): no áudio os olhos mudam conforme o assunto: alta (vermelho), queda (verde), gráfico, "/ /"; e a antena
    // segue alternando a taxa e o $
    spotVivo(o.querySelector('.ou-spot svg'), 'ou-', AG2 ? { humores: humoresDoAudio(a) } : null);
    var au = o.querySelector('audio'), bt = o.querySelector('.ou-play'), barra = o.querySelector('.ou-barra'), tT = o.querySelector('[data-ou-t]'), tD = o.querySelector('[data-ou-d]'), bv = o.querySelector('.ou-vel'), arrastando = false;
    au.playbackRate = au.defaultPlaybackRate = velAudio();
    var dur = function () { return isFinite(au.duration) && au.duration > 0 ? au.duration : (a.dur || 0); };
    var estadoBt = function () { var t = !au.paused; o.classList.toggle('tocando', t); bt.setAttribute('aria-label', t ? 'Pausar' : 'Tocar o áudio'); };
    au.addEventListener('play', estadoBt); au.addEventListener('pause', estadoBt);
    // 16/12 (Diego): quando o áudio começa, o $pot recolhe as orelhas, entra no olho do botão de play e some;
    // o Diego vai para o centro do cartão (quem fala é ele)
    // 16/12 (Diego): só depois de uns 20 segundos de áudio (antes os dois ficam juntos, o $pot reagindo à fala)
    if (AG2) au.addEventListener('timeupdate', function entra() {
      if (au.currentTime < 20) return;
      au.removeEventListener('timeupdate', entra); entrar();
    });
    function entrar() {
      var sp = o.querySelector('.ou-duo .ou-spot'), ft = o.querySelector('.ou-foto'); if (!sp || !ft || o.classList.contains('ou-entrou')) return;
      var rs = sp.getBoundingClientRect(), rb = bt.getBoundingClientRect();
      sp.style.setProperty('--dx', (rb.left + rb.width / 2 - (rs.left + rs.width / 2)).toFixed(0) + 'px');
      sp.style.setProperty('--dy', (rb.top + rb.height / 2 - (rs.top + rs.height / 2)).toFixed(0) + 'px');
      o.classList.add('ou-entrou');
      var fim = function () {
        var x0 = ft.getBoundingClientRect().left; o.classList.add('ou-so-diego');
        var x1 = ft.getBoundingClientRect().left; ft.style.transition = 'none'; ft.style.transform = 'translateX(' + (x0 - x1).toFixed(0) + 'px)';
        void ft.offsetWidth; ft.style.transition = ''; ft.style.transform = '';
        bt.classList.add('ou-engoliu'); setTimeout(function () { bt.classList.remove('ou-engoliu'); }, 600);
      };
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) fim(); else setTimeout(fim, 1150);
    } au.addEventListener('ended', function () { estadoBt(); au.currentTime = 0; });
    au.addEventListener('loadedmetadata', function () { if (dur()) tD.textContent = mmss(dur()); });
    var onda = ondaAudio(a.url), clip = o.querySelector('#ou-clip rect'), ponto = o.querySelector('.ou-ponto');
    function marcar(fr) { fr = Math.max(0, Math.min(1, fr)); clip.setAttribute('width', (fr * 300).toFixed(1)); ponto.style.left = 'calc(19px + ' + (fr * 100) + '% - ' + (fr * 38).toFixed(2) + 'px)'; ponto.style.top = onda.y(fr).toFixed(1) + 'px'; }
    marcar(0);
    au.addEventListener('timeupdate', function () { if (arrastando) return; var d = dur(); tT.textContent = mmss(au.currentTime); if (d) { barra.value = Math.round(au.currentTime / d * 1000); marcar(au.currentTime / d); } });
    au.addEventListener('error', function () { tT.textContent = 'Áudio indisponível'; bt.disabled = true; });
    barra.addEventListener('input', function () { arrastando = true; var d = dur(); marcar(barra.value / 1000); if (d) tT.textContent = mmss(barra.value / 1000 * d); });
    barra.addEventListener('change', function () { arrastando = false; var d = dur(); if (d) au.currentTime = barra.value / 1000 * d; });
    bt.addEventListener('click', function () { if (au.paused) au.play().catch(function () {}); else au.pause(); });
    o.querySelectorAll('[data-ou-pulo]').forEach(function (b) { b.addEventListener('click', function () { au.currentTime = Math.max(0, Math.min(dur() || 1e9, au.currentTime + +b.dataset.ouPulo)); }); });
    bv.addEventListener('click', function () { var v = VELS[(VELS.indexOf(velAudio()) + 1) % VELS.length]; try { localStorage.setItem('spot-vel', v); } catch (x) {} au.playbackRate = au.defaultPlaybackRate = v; bv.textContent = VEL_ROT[v]; conta('toque/audio-vel-' + v); });
    function fechar() { au.pause(); o.classList.remove('on'); document.removeEventListener('keydown', esc1); setTimeout(function () { o.remove(); }, 300); }
    function esc1(e) { if (e.key === 'Escape') fechar(); }
    document.addEventListener('keydown', esc1);
    o.querySelector('.ou-x:not(.ou-env)').addEventListener('click', fechar);
    // 08/12 (Diego): compartilhar o áudio como imagem da própria tela do áudio, com o link do app
    o.querySelector('.ou-env').addEventListener('click', function () {
      conta('toque/audio-compartilhar');
      var dd = dur();
      enviarCartao({ data: F.dataISO(a.em || new Date().toISOString()), titulo: tituloAudio(a), quando: 'Áudio do Diego' + (quando ? ' · ' + quando : ''), dataTxt: quando, video: urlVideoAudio(a), dur: dd ? mmss(dd) : '', onda: ondaAudio(a.url).d, svg: spotComTaxa(o.querySelector('.ou-spot svg'), 'ou-'), quadro: AG3 ? infoVideoAudio({ url: a.url, titulo: a.titulo, em: a.em, dur: dd }) : null }, 'audio');
    });
    o.querySelector('.ou-fundo').addEventListener('click', fechar);
    requestAnimationFrame(function () { o.classList.add('on'); });
    au.play().catch(function () { estadoBt(); });
  }
  // ---------- Consulta ----------
  function valorItem(it) {
    if (it.valor == null) return null;
    return (it.aproximado ? '≈ ' : '') + (it.prefixo || '') + F.num(it.valor, it.casas == null ? 2 : it.casas) + (it.sufixo || '');
  }
  // 27/12 (Diego): vermelho subindo e verde caindo é regra do dólar. Bolsa (Ibovespa, EWZ, EEM, Nasdaq, S&P) sobe e cai sem cor
  function sinalItem(it) { return /^(ibov|ewz|eem|nqf?|esf?|spx?|ymf?)$/i.test(it.id || '') || /ibovespa|\bewz\b|\beem\b|nasdaq|s&p|dow jones/i.test(it.nome || '') ? 'eq' : sinal(it.variacaoPct); }
  function linha(it, top, tagDestaque) {
    var val = valorItem(it), falta = val == null && it.variacaoPct == null;
    var dir;
    if (falta && it.grupo === 'agenda') dir = '<b class="espera">' + (antesNY() ? 'Abre às ' + aberturaNY().txt : 'Sem número') + '</b>';
    else if (falta) dir = '<b>Não encontrado</b>';
    else if (val == null) dir = '<span class="v so ' + sinalItem(it) + '">' + F.pct(it.variacaoPct, true) + '</span>';
    else dir = '<b>' + esc(val) + '</b>' + (it.variacaoPct != null ? '<span class="v ' + sinalItem(it) + '">' + F.pct(it.variacaoPct, true) + '</span>' : '');
    var det = it.detalhe || '';
    var mm = it.minima != null && it.maxima != null ? '<small class="mm">Mín ' + F.num(it.minima, 3) + ' · Máx ' + F.num(it.maxima, 3) + '</small>' : '';
    return '<div class="lin' + (top ? ' top' : '') + (falta ? ' falta' : '') + '"><span class="fl">' + iconePais(it.pais) + '</span>' +
      '<div><b>' + esc(it.nome) + (tagDestaque ? '<span class="destaque-tag">Destaque</span>' : '') + '</b><small>' + esc(det) + '</small>' + mm + '</div>' +
      '<div class="val">' + dir + '</div></div>';
  }
  // EWZ, EEM e DXY (os da Agenda do Câmbio) aparecem sempre, mesmo antes de ter número
  function visivel(it) { return VERSAO_DIEGO || it.grupo === 'agenda' || it.valor != null || it.variacaoPct != null; }
  // 13/12 (auditoria): a bolsa de Nova York abre às 9h30 de lá, que é 11h30 de Brasília no inverno americano e
  // 10h30 no horário de verão de lá (março a novembro). Antes estava fixo em 11h30.
  function aberturaNY() {
    var agora = new Date(), hNY = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false }).format(agora) % 24;
    var hBR = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hour12: false }).format(agora) % 24;
    var dif = ((hBR - hNY) + 24) % 24; return { min: (9 * 60 + 30) + dif * 60, txt: (9 + dif) + 'h30' };
  }
  function antesNY() { var h = new Date(), m = h.getUTCHours() * 60 + h.getUTCMinutes() - 180; return m >= 0 && m < aberturaNY().min; }
  // 18/12 (Diego): a Consulta anda ao longo do dia. Título "Fechamento" com a data para trocar (dias guardados em
  // historico/), "PTAX de hoje" com as parciais do BC até a final (dólar e euro) e "No Radar" no lugar de
  // "Termômetros da manhã", com o preço do momento. Sem o bloco de fontes e horários e sem o rótulo "Agenda do Câmbio".
  // O servidor (/consulta) traz PTAX e radar; sem resposta, a tela fica com os números da manhã (hoje.json).
  var URL_CONSULTA = 'https://spot-avisos.mesadecambio.workers.dev/consulta';
  var CONSULTA_VIVA = null, consultaT = 0, lendoConsulta = false;
  estado.fechDia = null;
  function diaBR() { return new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); }
  function lerConsulta(forcar) {
    if (!EM_WEB || lendoConsulta || (!forcar && Date.now() - consultaT < 55000)) return;
    lendoConsulta = true;
    fetch(URL_CONSULTA, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
      lendoConsulta = false; consultaT = Date.now();
      if (!c || !c.ptax || !Array.isArray(c.radar)) return;
      CONSULTA_VIVA = c; if (estado.dados && estado.aba === 'consulta') renderConsulta(estado.dados);
    }, function () { lendoConsulta = false; });
  }
  if (EM_WEB) setInterval(function () { if (estado.aba === 'consulta' && document.visibilityState !== 'hidden') lerConsulta(); }, 60000);
  // fechamentos guardados: o de cada edição é o do dia útil anterior a ela
  function fechamentosGuardados(d) {
    var m = {};
    Object.keys(EXTRA.dias || {}).forEach(function (k) { var f = (EXTRA.dias[k] || {}).fechamento; if (f && f.data && (f.itens || []).length) m[f.data] = f; });
    if (d.fechamento && d.fechamento.data) m[d.fechamento.data] = d.fechamento;
    return m;
  }
  function seletorData(lista, atual, hj) {
    var rot = function (k) { return (k === hj ? 'Hoje, ' : '') + dataCurta(k); };
    if (lista.length < 2) return '<span>' + (atual ? rot(atual) : '') + '</span>';
    return '<label class="fech-data"><span>' + rot(atual) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
      '<select data-fech-dia aria-label="Escolher a data do fechamento">' + lista.map(function (k) { return '<option value="' + k + '"' + (k === atual ? ' selected' : '') + '>' + rot(k) + ' ' + k.slice(0, 4) + '</option>'; }).join('') + '</select></label>';
  }
  // 18/12 (Diego, 2ª rodada): a PTAX não ganha parte própria. A data de hoje entra no seletor do Fechamento:
  // com a PTAX final de hoje publicada pelo BC, mostra a de hoje; ainda em formação, mostra a anterior e avisa.
  // Dólar à vista e Ibovespa de hoje só entram depois do fechamento (no arquivo do dia seguinte).
  function fechamentoDeHoje(base, viva, hj) {
    var fin = function (p) { var b = (p && p.boletins) || [], u = b[b.length - 1]; return u && u.tipo === 'final' ? u : null; };
    var usd = fin(viva.ptax.USD), eur = fin(viva.ptax.EUR);
    var dm = hj.slice(8, 10) + '/' + hj.slice(5, 7);
    var itens = (base.itens || []).map(function (it) {
      var p = it.id === 'ptax' ? usd : it.id === 'ptaxeur' ? eur : null;
      if (!p) return it;
      var n = {}; Object.keys(it).forEach(function (k) { n[k] = it[k]; });
      n.valor = p.venda; n.detalhe = 'Venda · ' + dm;
      var a = (it.id === 'ptax' ? viva.ptax.USD : viva.ptax.EUR || {}).anterior;
      n.variacaoPct = a && a.venda ? Math.round((p.venda / a.venda - 1) * 10000) / 100 : null;
      return n;
    });
    var bd = base.data ? dataCurta(base.data) : 'antes';
    var aviso = usd ? 'Dólar à vista e Ibovespa de hoje entram depois do fechamento do mercado. Abaixo, os de ' + bd + '.'
      : 'A PTAX de hoje ainda está em formação e não atualizou. Abaixo, a última, de ' + bd + ', com dólar à vista e Ibovespa do mesmo dia.';
    return { data: hj, itens: itens, aviso: aviso, hoje: true };
  }
  var RADAR_NY = { ewz: true, eem: true };
  function radarVivo(it) {
    var v = CONSULTA_VIVA && CONSULTA_VIVA.dia === diaBR() ? (CONSULTA_VIVA.radar || []).filter(function (x) { return x.id === it.id; })[0] : null;
    if (!v || (v.estado !== 'aberto' && v.estado !== 'fechou')) return it;
    var n = {}; Object.keys(it).forEach(function (k) { n[k] = it[k]; });
    n.valor = v.valor; if (!(it.id === 'ust10' && v.variacaoPct == null)) n.variacaoPct = v.variacaoPct;
    n.detalhe = RADAR_NY[it.id] ? (v.estado === 'aberto' ? 'Pregão de hoje em Nova York' : 'Fechamento de hoje em Nova York') : 'Agora';
    return n;
  }
  function renderConsulta(d) {
    var pn = $('#p-consulta'), tinhaVolta = pn && pn.querySelector('.sub-volta');
    var guard = fechamentosGuardados(d), datas = Object.keys(guard).sort().reverse();
    // a data de hoje entra no seletor em dia útil, com a resposta do servidor
    var hj = diaBR(), sem = new Date(hj + 'T12:00:00Z').getUTCDay();
    if (CONSULTA_VIVA && CONSULTA_VIVA.dia === hj && sem !== 0 && sem !== 6 && !d.mercadoFechado && CONSULTA_VIVA.ptax && CONSULTA_VIVA.ptax.USD && !guard[hj] && datas.length) {
      guard[hj] = fechamentoDeHoje(guard[datas[0]], CONSULTA_VIVA, hj); datas.unshift(hj);
    }
    var fd = estado.fechDia && guard[estado.fechDia] ? estado.fechDia : datas[0];
    var fe = (fd && guard[fd]) || d.fechamento || { itens: [] }, te = d.termometros || { itens: [] };
    if (AG5 && !VERSAO_DIEGO) return renderCotacoesN(d, fe, te, datas, hj);
    var html = blocoAviso(d) + '<h1 class="sec">Consulta</h1><p class="sub">Cotações e indicadores de referência</p>' + '<div class="duas"><div>' +
      '<div class="sec-h"><h2>Fechamento</h2>' + seletorData(datas, fe.data, hj) + '</div>' + (fe.aviso ? '<p class="fech-aviso">' + esc(fe.aviso) + '</p>' : '') + '<div class="linhas">';
    fe.itens.filter(visivel).forEach(function (it, i) { html += linha(it, i === 0); });
    html += '</div>';
    if (fe.itens.some(function (it) { return it.minima != null; })) html += '<p class="nota">Mínima e máxima do dia vêm das cotações registradas com horário. Entre um ponto e outro o dólar pode ter ido mais longe.</p>';
    html += '</div><div>';
    // No Radar: os da Agenda do Câmbio (EWZ, EEM, DXY) primeiro, depois o resto de fora, numa lista só
    var vis = te.itens.filter(visivel).map(radarVivo);
    var dest = te.destaque;
    if (!dest) {
      var cand = vis.filter(function (x) { return x.variacaoPct != null; }).sort(function (a, b) { return Math.abs(b.variacaoPct) - Math.abs(a.variacaoPct); });
      dest = cand.length ? cand[0].id : null;
    }
    var ag = vis.filter(function (x) { return x.grupo === 'agenda'; }), fora = vis.filter(function (x) { return x.grupo !== 'agenda'; });
    html += '<div class="sec-h" id="termometros"><h2>No Radar</h2></div><div class="linhas">';
    ag.concat(fora).forEach(function (it) { html += linha(it, it.id === dest, it.id === dest); });
    html += '</div>';
    if (VERSAO_DIEGO) {
      var obs = (d.observacoes || []).slice();
      fe.itens.concat(te.itens).forEach(function (it) { if (it.falta) obs.push(it.nome + ': ' + it.falta); });
      html += '<div class="obs"><h3>Observações · só para o Diego</h3><ul>' + obs.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul></div>';
    }
    html += RODAPE + '</div></div>';
    pn.innerHTML = telaUSD(html);
    if (tinhaVolta) pn.insertAdjacentElement('afterbegin', tinhaVolta);
  }
  document.addEventListener('change', function (e) {
    var s = e.target && e.target.closest && e.target.closest('[data-fech-dia]');
    if (!s) return; estado.fechDia = s.value; if (estado.dados) renderConsulta(estado.dados);
  });


  // ---------- Fita do dólar (app, pedido do Diego em 04/12) ----------
  // A aba Agora ganha a cara da Fita: Dia, Semana e Mês no topo (sempre abre em Dia), vídeos e áudios do Diego
  // pendurados no ponto da linha em que foram gravados e uma lista compacta embaixo que acompanha o gráfico.
  // A aba Mesa junta o que passou pelo app nos últimos dias: vitrine de vídeos e o feed por dia, estilo boleta.
  var EXTRA = { videos: [], dias: {}, diegoDias: {}, ano: null };
  estado.fita = 'dia'; estado.mesaFiltro = 'tudo';
  var SEMANA_CURTA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  function diaCurto(data) { var dt = new Date(data + 'T12:00:00-03:00'); return SEMANA_CURTA[dt.getUTCDay()] + ' ' + data.slice(8, 10); }
  function diaLongo(data) { return (function (t) { return t.charAt(0).toUpperCase() + t.slice(1); })((diaCurto(data) + ' ' + MESES[+data.slice(5, 7) - 1]).toLowerCase()); }
  // 11/12 (Diego): em frase, dia por extenso ("quinta-feira, 10 de dezembro"), nunca "qui 10 dez"
  var SEMANA_LONGA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  var MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function diaExtenso(data) { var dt = new Date(data + 'T12:00:00-03:00'); return SEMANA_LONGA[dt.getUTCDay()] + ', ' + (+data.slice(8, 10)) + ' de ' + MESES_LONGOS[+data.slice(5, 7) - 1]; }
  function periodoExtenso(a, b) { var ma = +a.slice(5, 7), mb = +b.slice(5, 7); return (+a.slice(8, 10)) + (ma !== mb ? ' de ' + MESES_LONGOS[ma - 1] : '') + ' a ' + (+b.slice(8, 10)) + ' de ' + MESES_LONGOS[mb - 1]; }
  // telas novas escrevem USD (Diego); os textos compartilhados continuam com US$
  function telaUSD(h) { return AG5 ? String(h).replace(/US\$/g, 'USD') : h; }
  // o que o Diego publicou naquele dia. Em feriado o diego.json traz só o aviso do feriado: ele se soma ao último pregão, sem apagar
  function diegoDoDia(data) {
    var g = data === hojeData(estado.dados) ? estado.dados.diego : null, h = EXTRA.diegoDias[data] || null;
    if (!g || !h || !g.data || g.data === data) return g || h;
    return { data: data, audio: g.audio || h.audio, audios: SpotDados.audiosDe(g.audio ? g : h), textos: (h.textos || []).concat(g.textos || []) };
  }
  function hojeData(d) { return d._dataHoje || d.edicao.data; }
  function urlVideo(v) { return urlSegura(v && v.url); }
  // vídeo enviado pelo gerencial: arquivo no próprio site (toca aqui dentro); o link do Instagram/YouTube fica opcional
  function arqVideo(v) { var a = v && v.arquivo; return a && /^videos\/[\w.-]+\.(mp4|mov|m4v|webm)$/i.test(a) ? '../' + a : ''; }
  // vídeo grande vem em partes (o GitHub não aceita um envio grande de uma vez); o app junta antes de tocar
  function partesVideo(v) {
    var l = v && Array.isArray(v.partes) ? v.partes : [];
    return l.length && l.length < 40 && l.every(function (p) { return /^videos\/[\w.-]+\.p\d+\.(mp4|mov|m4v|webm)$/i.test(p); }) ? l.map(function (p) { return '../' + p; }) : [];
  }
  function temVideo(v) { return !!(v && v.em && (arqVideo(v) || partesVideo(v).length || urlVideo(v))); }
  var BLOB_VIDEO = {};
  // 08/12: vídeo novo já vem num arquivo só (ferramentas/juntar_videos.py). Se ainda estiver em partes, baixa todas ao mesmo tempo.
  function juntarPartes(v, progresso) {
    if (BLOB_VIDEO[v.id]) return Promise.resolve(BLOB_VIDEO[v.id]);
    var l = partesVideo(v), feitas = 0;
    var tipo = /\.webm$/i.test(l[0]) ? 'video/webm' : /\.mov$/i.test(l[0]) ? 'video/quicktime' : 'video/mp4';
    return Promise.all(l.map(function (u, i) {
      return fetch(u).then(function (r) { if (!r.ok) throw new Error('parte ' + (i + 1)); return r.blob(); }).then(function (b) { feitas++; progresso(Math.round(feitas / l.length * 100)); return b; });
    })).then(function (pedacos) { var u = URL.createObjectURL(new Blob(pedacos, { type: tipo })); BLOB_VIDEO[v.id] = u; return u; });
  }
  function plataforma(v) { return arqVideo(v) || partesVideo(v).length ? 'app' : /youtu\.?be/i.test(v.url || '') ? 'youtube' : 'instagram'; }
  function idYoutube(u) { var m = String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/); return m ? m[1] : null; }
  function capaVideo(v) {
    if (v.capa) return /^https:\/\//.test(v.capa) ? v.capa : '../' + String(v.capa).replace(/^\/+/, '');
    var y = plataforma(v) === 'youtube' && idYoutube(v.url); return y ? 'https://i.ytimg.com/vi/' + y + '/hqdefault.jpg' : '';
  }
  // Dias guardados (historico/) + hoje, do mais antigo ao mais novo, só os que têm cotação.
  function diasDaFita(d, n) {
    var hoje = hojeData(d), lista = Object.keys(EXTRA.dias).filter(function (k) { return k < hoje; }).sort();
    var dias = lista.map(function (k) { return { data: k, d: EXTRA.dias[k] }; });
    dias.push({ data: hoje, d: d });
    return dias.filter(function (x) { return (x.d.serie || []).length; }).slice(-n);
  }
  // 09/12 (Diego): a Semana começa sempre na segunda-feira (segunda a sexta da semana do dia mostrado).
  // Na segunda antes da abertura, sem nenhum dia ainda, mostra a semana anterior inteira.
  function diasDaSemana(d) {
    var todos = diasDaFita(d, 15), seg = function (iso) { var t = new Date(iso + 'T12:00:00Z'); return new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
    var s1 = seg(hojeData(d)), da = todos.filter(function (x) { return x.data >= s1; });
    if (!da.length) { var s0 = seg(new Date(new Date(s1 + 'T12:00:00Z').getTime() - 3 * 864e5).toISOString().slice(0, 10)); da = todos.filter(function (x) { return x.data >= s0 && x.data < s1; }); }
    return da;
  }
  // 09/12: antes das 9h o dia de hoje ainda não tem série e saía da fita; o fato da manhã não abria nem ia para imagem
  function diaDaChave(data) {
    var x = diasDaFita(estado.dados, 40).filter(function (y) { return y.data === data; })[0]; if (x) return x;
    if (estado.dados && data === hojeData(estado.dados)) return { data: data, d: estado.dados };
    return EXTRA.dias[data] ? { data: data, d: EXTRA.dias[data] } : null;
  }
  function fechamentoDia(x) {
    var s = x.d.serie || [], c = x.d.cotacao || {}, ult = s.length ? s[s.length - 1].valor : c.valor;
    var v = c.valor != null && x.d === estado.dados ? c.valor : ult, ant = c.fechamentoAnterior;
    return { valor: v, pct: v != null && ant ? (v / ant - 1) * 100 : null };
  }
  // vídeos e áudios de um dia
  function midiaDoDia(data) {
    // fim de semana e feriado: o app mostra o último pregão, então vídeo publicado depois dele fica pendurado nesse dia
    var ultimo = data === hojeData(estado.dados);
    var out = (EXTRA.videos || []).filter(function (v) { if (!temVideo(v)) return false; var dv = F.dataISO(v.em); return dv === data || (ultimo && dv > data); }).map(function (v) {
      return { tipo: 'video', id: 'vd-' + v.id, em: v.em, titulo: v.titulo || 'Vídeo do Diego', capa: capaVideo(v), dur: v.duracao || '', v: v };
    });
    SpotDados.audiosDe(diegoDoDia(data)).forEach(function (a) { if (a.em) out.push({ tipo: 'audio', id: 'au-' + (a.id || data), em: a.em, titulo: a.titulo || 'Áudio do Diego', dur: a.duracaoSeg ? mmss(a.duracaoSeg) : '', a: a }); });
    return out.sort(function (x, y) { return new Date(x.em) - new Date(y.em); });
  }
  function thumbMidia(m, cls) {
    var bg = m.tipo === 'video' ? m.capa : 'imagens/atalho-microfone.jpg';
    return '<span class="' + cls + ' md-' + m.tipo + (bg ? '' : ' sem-capa') + '"' + (bg ? ' style="background-image:url(&quot;' + esc(bg) + '&quot;)"' : '') + '>' +
      (bg ? '' : '<b>' + (plataforma(m.v) === 'youtube' ? 'YouTube' : plataforma(m.v) === 'app' ? 'Vídeo' : 'Reels') + '</b>') + '<i aria-hidden="true"></i>' + (m.tipo === 'audio' ? '<u>ÁUDIO</u>' : '') + (m.dur ? '<em>' + esc(m.dur) + '</em>' : '') + '</span>';
  }
  // camada dos vídeos e áudios por cima do gráfico: miniatura em pé, presa por uma linha ao ponto
  // 07/12 (Diego): no Dia a capa do vídeo/áudio fica numa faixa no alto do gráfico, abaixo da legenda, e não cobre
  // linha, eixo nem a etiqueta do aviso; um fio fino desce até o ponto da hora certa. Semana/Mês seguem pendurados.
  var FAIXA_MIDIA = { topo: AG2 ? 6 : 54, alt: 40, esq: 36 }; // 09/12: abaixo da linha da taxa de agora (10/12: e da legenda em cima dela)
  function pendurarMidia(itens, faixa) {
    var cam = $('#fita-midia'); if (!cam) return;
    var lw = cam.clientWidth || 390, fios = '';
    cam.innerHTML = itens.map(function (it) {
      var rot = (it.m.tipo === 'video' ? 'Vídeo' : 'Áudio') + ' do Diego às ' + horaDe(it.m.em) + ': ' + esc(it.m.titulo);
      if (faixa) {
        var meia = 16, x = Math.max(faixa.esq + meia + 2, Math.min(lw - meia - 4, it.x)), base = faixa.topo + faixa.alt + 2;
        fios += '<line class="fio-m" x1="' + it.x.toFixed(1) + '" x2="' + it.x.toFixed(1) + '" y1="' + base + '" y2="' + it.y.toFixed(1) + '"/>';
        return '<button type="button" class="pend pend-faixa" data-midia="' + esc(it.m.id) + '" style="left:' + x.toFixed(1) + 'px;top:' + faixa.topo + 'px" aria-label="' + rot + '">' + thumbMidia(it.m, 'pend-th') + '</button>';
      }
      it.x = Math.max(24, Math.min(lw - 24, it.x));
      var pq = EM_WEB && estado.fita === 'semana', alt = pq ? 30 : 48, top = Math.max(2, it.y - alt - (pq ? 10 : 14));
      return '<button type="button" class="pend" data-midia="' + esc(it.m.id) + '" style="left:' + it.x.toFixed(1) + 'px;top:' + top.toFixed(1) + 'px" aria-label="' + rot + '">' +
        thumbMidia(it.m, 'pend-th') + '<span class="pend-haste" style="height:' + Math.max(4, it.y - top - alt - 2).toFixed(1) + 'px"></span></button>';
    }).join('');
    if (!faixa) desviarPend(cam);
    // o fio vai dentro do gráfico, por baixo da linha e das etiquetas dos avisos
    var sv = $('#fig svg');
    if (sv) { sv.querySelectorAll('.fio-m').forEach(function (e) { e.remove(); }); if (fios) { var df = sv.querySelector('defs'); if (df) df.insertAdjacentHTML('afterend', fios); else sv.insertAdjacentHTML('afterbegin', fios); } }
  }
  // 09/12 (Diego): a capa do áudio no gráfico não pode cobrir informação (etiqueta do aviso, máx/mín, dia, pontos).
  // Se cobre: desce para baixo do ponto; se ainda cobre, encolhe (em cima ou embaixo); por último fica bem apagada.
  function ajustarFaixaMidia(fig, pe) {
    var cam = $('#fita-midia'), sv = fig.querySelector('svg'); if (!cam || !sv) return;
    var obst = [];
    sv.querySelectorAll('.market-point .center, .num-fato, .tag-valor rect, .aviso-tag, .agora-pt, .extremo, text').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width || r.height) obst.push(r); });
    var m = sv.getScreenCTM();
    sv.querySelectorAll('path.linha').forEach(function (ln) {
      var tot = 0; try { tot = ln.getTotalLength(); } catch (e) {} if (!tot || !m) return;
      for (var d = 0; d <= tot; d += 5) { var q = ln.getPointAtLength(d), x = m.a * q.x + m.c * q.y + m.e, y = m.b * q.x + m.d * q.y + m.f; obst.push({ left: x - 2, right: x + 2, top: y - 2, bottom: y + 2 }); }
    });
    var fios = sv.querySelectorAll('.fio-m');
    cam.querySelectorAll('.pend-faixa').forEach(function (b, i) {
      var th = b.querySelector('.pend-th'), fio = fios[i]; if (!th) return;
      var yPt = fio ? +fio.getAttribute('y2') : 0, cr = cam.getBoundingClientRect();
      var bate = function () { var r = th.getBoundingClientRect(); return obst.some(function (o) { return r.left < o.right + 3 && r.right > o.left - 3 && r.top < o.bottom + 3 && r.bottom > o.top - 3; }); };
      // 18/12 (Diego, iPhone de um amigo): com o ponto de agora no alto do gráfico e a linha descendo na mesma hora,
      // nenhuma das três posições ficava livre e a capa ficava apagada EM CIMA do ponto. Agora ela anda para o lado
      // (direita ou esquerda, até 110 px) e o fio sai inclinado da capa até o ponto. Apagada só se nada couber.
      var x0 = parseFloat(b.dataset.x0 || b.style.left) || 0, xPt = fio ? +fio.getAttribute('x2') : x0, lw = cam.clientWidth || 390;
      b.dataset.x0 = x0;
      var por = function (mini, baixo, dx) {
        b.classList.toggle('pend-mini', mini); b.classList.toggle('pend-baixo', baixo); b.classList.remove('pend-apagada');
        var h = th.offsetHeight || (mini ? 24 : 40), w = th.offsetWidth || (mini ? 18 : 30), top = baixo ? pe - h - 2 : FAIXA_MIDIA.topo;
        var x = Math.max(FAIXA_MIDIA.esq + w / 2 + 2, Math.min(lw - w / 2 - 4, x0 + (dx || 0)));
        if (dx && Math.abs(x - x0 - dx) > 1) return false; // sem espaço para esse lado
        b.style.top = top + 'px'; b.style.left = x.toFixed(1) + 'px';
        if (fio) { fio.setAttribute('x1', x.toFixed(1)); fio.setAttribute('y1', (baixo ? top - 2 : top + h + 2).toFixed(1)); }
        return !bate() && (!baixo || yPt < top - 6);
      };
      if (por(false, false, 0) || por(true, false, 0) || por(true, true, 0)) return;
      var lados = xPt > lw * 0.62 ? [-1, 1] : [1, -1], passos = [26, 40, 56, 72, 90, 110];
      // primeiro na faixa do alto (fio curto até o ponto), depois embaixo
      for (var bx = 0; bx < 2; bx++) for (var k = 0; k < passos.length; k++) for (var j = 0; j < 2; j++) { if (por(true, !!bx, lados[j] * passos[k])) return; }
      por(true, false, 0); b.classList.add('pend-apagada');
    });
  }
  function desviarPend(cam) {
    var fig = $('#fig'); if (!fig) return;
    var obst = [];
    fig.querySelectorAll('svg text, svg .tag-valor rect, svg .aviso-tag, svg .market-point .center, svg .fita-fato, svg .agora-pt').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width && r.height) obst.push(r); });
    document.querySelectorAll('#fita-midia .fita-dia, .fita .fita-dia').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width) obst.push(r); });
    var fr = fig.getBoundingClientRect();
    var bate = function (r) { return r.top < fr.top - 2 || r.bottom > fr.bottom + 2 || obst.some(function (o) { return r.left < o.right + 2 && r.right > o.left - 2 && r.top < o.bottom + 2 && r.bottom > o.top - 2; }); };
    cam.querySelectorAll('.pend:not(.pend-faixa)').forEach(function (b) {
      var th = b.querySelector('.pend-th'), ha = b.querySelector('.pend-haste'); if (!th) return;
      var yPt = +b.dataset.y; if (!yPt) { yPt = (parseFloat(b.style.top) || 0) + th.offsetHeight + (ha ? ha.offsetHeight : 0) + 2; b.dataset.y = yPt; } b.classList.remove('pend-apagada');
      var tenta = function (mini, embaixo) {
        b.classList.toggle('pend-mini', mini); b.classList.toggle('pend-baixo', embaixo);
        var h = th.offsetHeight, gap = mini ? 6 : 10;
        var top = embaixo ? yPt + 2 : Math.max(2, yPt - h - gap);
        b.style.top = top.toFixed(1) + 'px';
        if (ha) { ha.style.height = Math.max(3, embaixo ? gap : yPt - top - h - 2).toFixed(1) + 'px'; }
        return !bate(th.getBoundingClientRect());
      };
      if (tenta(false, false) || tenta(false, true) || tenta(true, false) || tenta(true, true)) return;
      tenta(true, false); b.classList.add('pend-apagada');
    });
  }
  function midiaPorId(id) {
    var hoje = hojeData(estado.dados), todas = [];
    diasDaFita(estado.dados, 40).forEach(function (x) { todas = todas.concat(midiaDoDia(x.data)); });
    if (!diasDaFita(estado.dados, 40).some(function (x) { return x.data === hoje; })) todas = todas.concat(midiaDoDia(hoje));
    (EXTRA.videos || []).forEach(function (v) { if (temVideo(v) && !todas.some(function (m) { return m.id === 'vd-' + v.id; })) todas.push({ tipo: 'video', id: 'vd-' + v.id, em: v.em, titulo: v.titulo || 'Vídeo do Diego', capa: capaVideo(v), dur: v.duracao || '', v: v }); });
    return todas.filter(function (m) { return m.id === id; })[0];
  }
  function abrirMidia(id) {
    var m = midiaPorId(id); if (!m) return;
    if (m.a) { var ka = 'diego:audio:' + (m.a.id || m.a.url); verNovidade(ka, ka); }
    if (m.tipo === 'audio' && EM_WEB) { ouvirAudio({ url: m.a.url, titulo: m.titulo, em: m.em, dur: m.a.duracaoSeg }); return; }
    if (m.tipo === 'audio') {
      var f = abrirFolha('<p class="folha-eti">áudio do Diego · ' + diaLongo(F.dataISO(m.em)).toLowerCase() + ' · ' + horaDe(m.em) + '</p>' + playerHTML(m.a.url, m.titulo, m.a.duracaoSeg) + '<button class="folha-leve" type="button" data-fechar>Fechar</button>', true);
      ligarPlayer(f.querySelector('.player')); return;
    }
    var v = m.v, u = urlVideo(v), arq = arqVideo(v), yt = /youtu\.?be/i.test(u), idy = yt && idYoutube(u), capa = capaVideo(v);
    // 14/12 (Diego): vídeo enviado como arquivo ganha o botão de enviar (o robô prepara o vídeo em pé com a marca da Mesa)
    var podeEnviar = EM_WEB && (arq || partesVideo(v).length) && /^[\w-]+$/.test(v.id || '');
    var eti = '<p class="folha-eti">vídeo do Diego · ' + diaLongo(F.dataISO(v.em)).toLowerCase() + ' · ' + horaDe(v.em) + '</p>' + (podeEnviar ? '<div class="vid-cab"><h3>' + esc(m.titulo) + '</h3><button type="button" class="vid-env" data-video-enviar="' + esc(v.id) + '" aria-label="Enviar o vídeo">' + I_ENVIAR + '</button></div>' : '<h3>' + esc(m.titulo) + '</h3>');
    var fora = u ? '<a class="folha-leve folha-link" href="' + esc(u) + '" target="_blank" rel="noopener">Abrir no ' + (yt ? 'YouTube' : 'Instagram') + '</a>' : '';
    var corpo;
    var partes = !arq && partesVideo(v).length;
    if (partes) {
      corpo = '<div class="video-quadro proprio"><video' + (capa ? ' poster="' + esc(capa) + '"' : '') + ' controls playsinline preload="auto"></video><p class="video-carregando">Carregando o vídeo… 0%</p></div>' + fora;
    } else if (arq) {
      // arquivo do próprio site: toca aqui dentro, sem cortar (proporção do vídeo)
      corpo = '<div class="video-quadro proprio"><video src="' + esc(arq) + '"' + (capa ? ' poster="' + esc(capa) + '"' : '') + ' controls playsinline preload="metadata"></video></div>' + fora;
    } else if (idy) {
      corpo = '<div class="video-quadro' + (/shorts\//.test(u) ? '' : ' deitado') + '"><iframe src="https://www.youtube-nocookie.com/embed/' + idy + '?playsinline=1&rel=0" title="' + esc(m.titulo) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' + fora;
    } else {
      // só o link do Instagram: o Instagram não deixa tocar dentro de outro app, então capa + botão
      corpo = '<a class="video-capa" href="' + esc(u) + '" target="_blank" rel="noopener"' + (capa ? ' style="background-image:url(&quot;' + esc(capa) + '&quot;)"' : '') + '><i aria-hidden="true"></i><span>Assistir no Instagram</span></a>';
    }
    var f = abrirFolha(eti + corpo + '<button class="folha-leve" type="button" data-fechar>Fechar</button>', true);
    var vd = f.querySelector('video');
    if (vd) {
      var parar = function () { try { vd.pause(); } catch (e) {} };
      f.addEventListener('click', function (e) { if (e.target === f || e.target.closest('[data-fechar]')) parar(); });
      if (partes) {
        var aviso = f.querySelector('.video-carregando');
        juntarPartes(v, function (pc) { if (aviso) aviso.textContent = 'Carregando o vídeo… ' + pc + '%'; }).then(function (u) {
          if (aviso) aviso.remove(); vd.src = u; vd.play().catch(function () {});
        }).catch(function () { if (aviso) aviso.textContent = 'Não consegui carregar o vídeo agora. Tente de novo.'; });
      } else vd.play().catch(function () {});
    }
  }
  // 14/12 (Diego escolheu o estilo B): o vídeo para compartilhar, feito pelo robô (ferramentas/video_compartilhar.js) em
  // videos/compartilhar/<id>.mp4 (sem o convite) e <id>.convite.mp4 (com o ícone e o selo da App Store). Ele escolhe na hora.
  // O iPhone só deixa compartilhar dentro do toque: o arquivo é baixado antes e o botão só acende quando está pronto.
  var VID_ENV = {};
  function baixarVideoEnvio(u, progresso) {
    if (VID_ENV[u]) return VID_ENV[u];
    VID_ENV[u] = fetch(u).then(function (r) {
      if (!r.ok || !/video|octet/.test(r.headers.get('content-type') || '')) return null;
      var total = +r.headers.get('content-length') || 0;
      if (!r.body || !r.body.getReader || !total) return r.blob();
      var rd = r.body.getReader(), pedacos = [], tem = 0;
      return (function ler() { return rd.read().then(function (x) { if (x.done) return new Blob(pedacos, { type: 'video/mp4' }); pedacos.push(x.value); tem += x.value.length; if (progresso) progresso(Math.min(99, Math.round(tem / total * 100))); return ler(); }); })();
    }).catch(function () { return null; }).then(function (b) { if (!b) delete VID_ENV[u]; return b; });
    return VID_ENV[u];
  }
  function enviarVideo(id) {
    var v = (EXTRA.videos || []).filter(function (x) { return x && x.id === id; })[0]; if (!v) return;
    var nav = '<div class="fc-nav"><span></span><button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div>';
    var convite = false; try { convite = localStorage.getItem('spot-video-convite') === '1'; } catch (e) {}
    var fc = abrirFolha(nav + '<div class="ilha ilha-form ilha-cartao ilha-video">' +
      '<div class="vid-prev"><video muted loop playsinline autoplay></video><p class="vid-nota vid-prep">Preparando o vídeo…</p></div>' +
      '<label class="vid-conv"><span><b>Convite do app</b><small>Ícone e selo da App Store no alto</small></span><input type="checkbox" role="switch" data-video-convite' + (convite ? ' checked' : '') + '></label>' +
      '<button class="folha-ok folha-env" type="button" data-video-ir disabled>' + I_ENVIAR + 'Enviar o vídeo</button>' +
      '<a class="folha-leve" data-video-salvar hidden>Salvar o vídeo</a>' +
      '<p class="vid-nota">Para Reels, Stories e grupos</p></div>', true, 'clara');
    var vd = fc.querySelector('.vid-prev video'), prep = fc.querySelector('.vid-prep'), ir = fc.querySelector('[data-video-ir]'), sv = fc.querySelector('[data-video-salvar]'), pronto = null, vez = 0;
    function carregar() {
      var minha = ++vez, nome = 'mesa-de-cambio-' + v.id + (convite ? '-convite' : '') + '.mp4';
      var u = new URL('../videos/compartilhar/' + v.id + (convite ? '.convite' : '') + '.mp4', location.href).href;
      pronto = null; ir.disabled = true; sv.hidden = true; prep.hidden = false; prep.textContent = 'Preparando o vídeo…';
      baixarVideoEnvio(u, function (pc) { if (minha === vez) prep.textContent = 'Preparando o vídeo… ' + pc + '%'; }).then(function (b) {
        if (minha !== vez || !document.contains(fc)) return;
        if (!b) { prep.textContent = 'O vídeo para enviar ainda está sendo preparado. Tente de novo em alguns minutos.'; return; }
        var f = new File([b], nome, { type: 'video/mp4' }), uv = URL.createObjectURL(b);
        pronto = f; prep.hidden = true; vd.src = uv; vd.play().catch(function () {});
        sv.href = uv; sv.download = nome; sv.hidden = false;
        // 15/12: no iPhone o link de baixar abria o vídeo por cima do app, sem voltar; onde dá, salvar usa a folha do iPhone
        sv.onclick = function (ev) { if (!window.SpotNativo && !(navigator.canShare && navigator.canShare({ files: [f] }))) return; ev.preventDefault(); salvarNasFotos([f]); };
        ir.disabled = !(navigator.canShare && navigator.canShare({ files: [f] })); ir.hidden = ir.disabled;
      });
    }
    fc.querySelector('[data-video-convite]').onchange = function () { convite = this.checked; try { localStorage.setItem('spot-video-convite', convite ? '1' : '0'); } catch (e) {} conta('toque/video-convite-' + (convite ? 'sim' : 'nao')); carregar(); };
    ir.onclick = function () { if (!pronto) return; conta('toque/video-enviado' + (convite ? '-convite' : '')); navigator.share({ files: [pronto], text: 'Veja o vídeo no app do $pot.' + LINKS_APP }).catch(function () {}); };
    carregar();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-video-enviar]'); if (!b) return;
    var vd = document.querySelector('.folha video'); if (vd) try { vd.pause(); } catch (x) {}
    conta('toque/video-enviar'); enviarVideo(b.dataset.videoEnviar);
  });
  function segFita() {
    return '<div class="fita-seg" role="group" aria-label="Período do gráfico">' + [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(function (o) {
      return '<button type="button" data-fita="' + o[0] + '" aria-pressed="' + (estado.fita === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  // Semana (5 dias úteis) e Mês (até 22): os dias guardados lado a lado, cada dia com a mesma largura
  // 07/12 (Diego): botão Ano. PTAX de venda de cada dia dos últimos 12 meses (Banco Central), com os meses embaixo,
  // máxima e mínima marcadas e a linha dos avisos. Quando os meses passam, a janela anda sozinha.
  // máxima e mínima marcadas na linha (Ano, Mês, Semana e Dia). pts = [[x, y, valor], ...]
  function extremos(pts, x0, x1, chao, casas, evitar) {
    if (pts.length < 4) return '';
    var iMax = 0, iMin = 0, g = '';
    pts.forEach(function (q, i) { if (q[2] > pts[iMax][2]) iMax = i; if (q[2] < pts[iMin][2]) iMin = i; });
    if (pts[iMax][2] === pts[iMin][2]) return '';
    [[iMax, 'máx', -8], [iMin, 'mín', 15]].forEach(function (m) {
      if (m[0] === pts.length - 1) return; // no último ponto já aparece o valor de agora
      var q = pts[m[0]], txt = m[1] + ' ' + F.num(q[2], casas), tw = txt.length * 6;
      var tx = Math.max(x0, Math.min(x1 - tw, q[0] - tw / 2)), ty = q[1] + m[2];
      if (ty > chao - 2) { tx = q[0] + 7 + tw > x1 ? q[0] - 7 - tw : q[0] + 7; ty = q[1] + 3.5; } // colada no chão: o texto vai para o lado
      // 07/12: não cobre a etiqueta de um aviso; tenta o outro lado do ponto, depois ao lado da etiqueta
      var bate = function (x, y) { return (evitar || []).some(function (r) { return x < r.x + r.w + 3 && x + tw > r.x - 3 && y - 10 < r.y + r.h + 2 && y + 2 > r.y - 2; }); };
      if (bate(tx, ty)) return; // o valor já aparece na Faixa do dia, embaixo do gráfico
      g += '<circle class="ano-ext" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2.6"/><text class="ano-ext-t" x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '">' + txt + '</text>';
    });
    return g;
  }
  function pontosDoAno() {
    var a = EXTRA.ano, p = a && Array.isArray(a.pontos) ? a.pontos : [];
    if (!p.length) return [];
    var ult = p[p.length - 1].d, ini = (+ult.slice(0, 4) - 1) + ult.slice(4);
    return p.filter(function (x) { return x.d > ini && x.v > 1; });
  }
  // 07/12 (Diego gostou do Ano): o Mês usa a mesma PTAX diária, os últimos 22 pregões, no mesmo desenho
  function faixaDoPeriodo(m) {
    var fs = $('.fita-semana'); if (!fs) return;
    fs.querySelector('span').textContent = m === 'mes' ? 'Faixa do mês' : m === 'ano' ? 'Faixa do ano' : 'Faixa da semana';
    var bt = fs.querySelector('[data-graf-env]'); if (bt) bt.setAttribute('aria-label', m === 'mes' ? 'Enviar o gráfico do mês' : m === 'ano' ? 'Enviar o gráfico do ano' : 'Enviar o gráfico da semana');
  }
  // 17/12: a faixa do período que o + abre (Semana, Mês e Ano). lista = [{ v: valor, rot: 'quando' }], na ordem do tempo
  function statsPeriodo(lista, casas) {
    var el = $('.per-stats'); if (!el) return;
    lista = (lista || []).filter(function (x) { return x && x.v > 1; });
    if (lista.length < 2) { el.innerHTML = ''; return; }
    var a = lista[0], u = lista[lista.length - 1], mn = a, mx = a;
    lista.forEach(function (x) { if (x.v < mn.v) mn = x; if (x.v > mx.v) mx = x; });
    var pct = (u.v / a.v - 1) * 100, sg = sinal(pct);
    var cel = function (t, v, q) { return '<div><span>' + t + '</span><b>' + v + '</b>' + (q ? '<small>' + esc(q) + '</small>' : '') + '</div>'; };
    el.innerHTML = cel('Início', F.num(a.v, casas), a.rot) + cel('Mínima', F.num(mn.v, casas), mn.rot) + cel('Máxima', F.num(mx.v, casas), mx.rot) +
      '<div><span>Variação</span><b class="c-' + sg + '">' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(pct)) + '</b></div>';
  }
  function desenharAno(mes) {
    var fig = $('#fig'), svg = fig.querySelector('svg'), W = fig.clientWidth || 360, H = fig.clientHeight || 230;
    var cam = $('#fita-midia'); if (cam) cam.innerHTML = '';
    var p = pontosDoAno(); if (mes) p = p.slice(-22);
    var fx = fig.closest('.fita'); if (fx) fx.classList.add('ptax');
    if (p.length < (mes ? 8 : 20)) { svg.innerHTML = '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle">Carregando os 12 meses…</text>'; return; }
    var pl = 14, pr = 14, pt = 92, pb = 22, k = p.length;
    var vals = p.map(function (x) { return x.v; }), ref = vals[k - 1];
    var avs = alertas(); avs.forEach(function (a) { if (Math.abs(a.valor / ref - 1) <= 0.06) vals.push(a.valor); });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), rg = Math.max(hi - lo, mes ? 0.02 : 0.05); lo -= rg * 0.1; hi += rg * 0.08;
    var X = function (i) { return pl + i / (k - 1) * (W - pl - pr); }, Y = function (v) { return pt + (hi - v) / (hi - lo) * (H - pt - pb); };
    var g = '<defs><linearGradient id="area-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#83B8F2" stop-opacity=".16"/><stop offset="1" stop-color="#83B8F2" stop-opacity="0"/></linearGradient></defs>';
    if (mes) {
      // Mês: linha fina em cada segunda-feira e a data embaixo
      p.forEach(function (x, i) {
        var w = new Date(x.d + 'T12:00:00-03:00').getUTCDay(), novo = !i || w < new Date(p[i - 1].d + 'T12:00:00-03:00').getUTCDay();
        if (!novo) return;
        if (i) g += '<line class="fita-sep" x1="' + X(i).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y1="' + (pt - 6) + '" y2="' + (H - pb) + '"/>';
        // o começo do mês numa quinta ou sexta: a data dele encostava na da segunda-feira seguinte ("19/1123/11")
        var colada = !i && p.some(function (y, j) { return j && X(j) - X(0) < 36 && new Date(y.d + 'T12:00:00-03:00').getUTCDay() === 1; });
        if (i < k - 2 && !colada) g += '<text class="ano-mes" x="' + (X(i) + 3).toFixed(1) + '" y="' + (H - 6) + '">' + x.d.slice(8, 10) + '/' + x.d.slice(5, 7) + '</text>';
      });
    } else {
      // meses: linha fina no primeiro dia de cada mês e o nome embaixo (um sim, um não se não couber)
      var meses = []; p.forEach(function (x, i) { if (!i || x.d.slice(5, 7) !== p[i - 1].d.slice(5, 7)) meses.push(i); });
      var passoM = (W - pl - pr) / Math.max(1, meses.length) < 26 ? 2 : 1;
      meses.forEach(function (i, n) {
        if (i) g += '<line class="fita-sep" x1="' + X(i).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y1="' + (pt - 6) + '" y2="' + (H - pb) + '"/>';
        if (n % passoM) return;
        var fim = n + 1 < meses.length ? meses[n + 1] : k - 1, xm = (X(i) + X(fim)) / 2;
        if (fim - i < 6) return; // mês que mal começou fica sem nome
        g += '<text class="ano-mes" x="' + xm.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + MESES[+p[i].d.slice(5, 7) - 1] + '</text>';
      });
    }
    var lav = linhasDeAviso(avs, lo, hi, Y, pl, W - pr, pt, H - pb, undefined, null, p.map(function (x, i) { return [X(i), Y(x.v)]; })); g += lav.linhas;
    var linha = p.map(function (x, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.v).toFixed(1); }).join(' ');
    g += '<path d="' + linha + ' L' + X(k - 1).toFixed(1) + ' ' + (H - pb) + ' L' + X(0).toFixed(1) + ' ' + (H - pb) + 'Z" fill="url(#area-a)"/>';
    g += '<path class="linha" d="' + linha + '"/>';
    // máxima e mínima do período
    g += extremos(p.map(function (x, i) { return [X(i), Y(x.v), x.v]; }), pl, W - pr, H - pb, 2, lav.caixas);
    g += lav.tags;
    g += '<circle class="agora-pt" cx="' + X(k - 1).toFixed(1) + '" cy="' + Y(p[k - 1].v).toFixed(1) + '" r="3.6"/>';
    svg.innerHTML = g;
    // 17/12 (revisão): o Ano também mostra a faixa embaixo (antes ficava a legenda do Dia, com "Ontem", que não vale no Ano)
    { faixaDoPeriodo(mes ? 'mes' : 'ano'); var fsm = $('.fita-semana b'); if (fsm) fsm.textContent = 'R$ ' + F.num(Math.min.apply(null, p.map(function (x) { return x.v; })), 3) + ' a ' + F.num(Math.max.apply(null, p.map(function (x) { return x.v; })), 3); }
    statsPeriodo(p.map(function (x) { return { v: x.v, rot: x.d.slice(8, 10) + '/' + x.d.slice(5, 7) + '/' + x.d.slice(2, 4) }; }), 4);
    ARRASTE = { pts: p.map(function (x, i) { return { x: X(i), y: Y(x.v), v: x.v, rot: x.d.slice(8, 10) + '/' + x.d.slice(5, 7) + '/' + x.d.slice(2, 4) + ' PTAX' }; }), ref: p[0].v, sobre: mes ? 'no mês' : 'em 12 meses', casas: 4 };
    // no alto: a PTAX mais recente e quanto andou em 12 meses
    var pct = (p[k - 1].v / p[0].v - 1) * 100, sg = sinal(pct);
    if (cam) cam.innerHTML = '<span class="fita-dia" style="left:' + pl + 'px"><small>PTAX DO BANCO CENTRAL ' + p[k - 1].d.slice(8, 10) + '/' + p[k - 1].d.slice(5, 7) + '</small><b>' + F.num(p[k - 1].v, 3) + '</b></span>' +
      '<span class="fita-dia" style="left:' + (pl + 196) + 'px"><small>' + (mes ? 'EM UM MÊS' : 'EM 12 MESES') + '</small><em class="c-' + sg + '">' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(pct)) + '</em></span>';
  }
  function desenharPeriodo() {
    ARRASTE = null;
    var fx0 = $('.fita'); if (fx0) fx0.classList.remove('ptax');
    if (estado.fita === 'ano') return desenharAno();
    if (estado.fita === 'mes' && pontosDoAno().length >= 8) return desenharAno(true);
    var d = estado.dados, fig = $('#fig'); if (!fig) return;
    var svg = fig.querySelector('svg'), W = fig.clientWidth || 360, H = fig.clientHeight || 230;
    var dias = (estado.fita === 'mes' ? diasDaFita(d, 22) : diasDaSemana(d)), k = dias.length;
    var pl = 14, pr = 14, pt = 92, pb = 14, slot = (W - pl - pr) / Math.max(1, k);
    var vals = []; dias.forEach(function (x) { (x.d.serie || []).forEach(function (p) { vals.push(p.valor); }); });
    if (dias[0] && dias[0].d.cotacao && dias[0].d.cotacao.fechamentoAnterior) vals.push(dias[0].d.cotacao.fechamentoAnterior);
    var avs = alertas(), ref0 = (d.cotacao && d.cotacao.valor) || vals[vals.length - 1] || 0;
    avs.forEach(function (a) { if (ref0 && Math.abs(a.valor / ref0 - 1) <= 0.03) vals.push(a.valor); });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), rg = Math.max(hi - lo, 0.02); lo -= rg * 0.12; hi += rg * 0.08;
    var Y = function (v) { return pt + (hi - v) / (hi - lo) * (H - pt - pb); };
    var Xd = function (i, iso) { var h = Math.max(9, Math.min(18, horaNum(iso))); return pl + slot * i + (h - 9) / 9 * slot; };
    var g = '<defs><linearGradient id="area-p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#83B8F2" stop-opacity=".16"/><stop offset="1" stop-color="#83B8F2" stop-opacity="0"/></linearGradient></defs>';
    var pts = [], fatos = [], pend = [], passoRot = k > 10 ? 5 : k > 5 ? 2 : 1;
    if (dias[0] && dias[0].d.cotacao && dias[0].d.cotacao.fechamentoAnterior) pts.push([pl, Y(dias[0].d.cotacao.fechamentoAnterior), dias[0].d.cotacao.fechamentoAnterior, 'fechamento anterior']);
    dias.forEach(function (x, i) {
      var s = x.d.serie || [];
      if (i) g += '<line class="fita-sep" x1="' + (pl + slot * i).toFixed(1) + '" x2="' + (pl + slot * i).toFixed(1) + '" y1="0" y2="' + H + '"/>';
      s.forEach(function (p) { pts.push([Xd(i, p.em), Y(p.valor), p.valor, diaCurto(x.data) + ', ' + horaDe(p.em)]); });
      var dx = x.d === d ? d : x.d;
      var t0 = s.length ? new Date(s[0].em).getTime() : 0, t1 = s.length ? new Date(s[s.length - 1].em).getTime() : 0;
      (fatosDoDia(dx) || []).forEach(function (f) { var t = new Date(f.em).getTime(); if (t >= t0 && t <= t1) fatos.push([Xd(i, f.em), Y(valorEm(s, f.em)), f, x.data]); });
      midiaDoDia(x.data).forEach(function (m) { if (!s.length) return; var t = Math.max(t0, Math.min(t1, new Date(m.em).getTime())), iso = new Date(t).toISOString(); pend.push({ m: m, x: Xd(i, iso), y: Y(valorEm(s, iso)) }); });
    });
    if (!pts.length) { svg.innerHTML = ''; return; }
    var linha = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var cor = (fechamentoDia(dias[k - 1]).valor || 0) >= ((dias[0].d.cotacao || {}).fechamentoAnterior || 0) ? 'sobe' : 'cai';
    g += '<path d="' + linha + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + H + ' L' + pts[0][0].toFixed(1) + ' ' + H + 'Z" fill="url(#area-p)"/>';
    g += '<path class="linha" d="' + linha + '"/>';
    var lav = linhasDeAviso(avs, lo, hi, Y, pl, W - pr, pt, H - pb, undefined, null, pts); g += lav.linhas;
    fatos.forEach(function (p, j) { g += '<g class="fita-fato-g" data-sem-fato="' + j + '" data-id="' + esc(p[2].id) + '" role="button" aria-label="' + esc(horaDe(p[2].em) + ', ' + p[2].titulo) + '"><circle class="hit-zone" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="14"/><circle class="fita-fato" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.6"/></g>'; });
    g += extremos(pts.map(function (q) { return [q[0], q[1], Math.round((hi - (q[1] - pt) / (H - pt - pb) * (hi - lo)) * 1000) / 1000]; }), pl, W - pr, H - pb, 3, lav.caixas);
    g += lav.tags;
    ARRASTE = { pts: pts.map(function (q) { return { x: q[0], y: q[1], v: q[2], rot: q[3] }; }), ref: pts[0][2], sobre: estado.fita === 'mes' ? 'no mês' : 'na semana', casas: 3, fatos: fatos.map(function (p) { return { x: p[0], f: p[2], data: p[3] }; }) };
    var u = pts[pts.length - 1]; g += '<circle class="agora-pt" cx="' + u[0].toFixed(1) + '" cy="' + u[1].toFixed(1) + '" r="3.6"/>';
    svg.innerHTML = g;
    // rótulo de cada dia (fechamento e variação), por cima do gráfico
    var rot = dias.map(function (x, i) {
      if ((k - 1 - i) % passoRot) return '';
      var fc = fechamentoDia(x), s = sinal(fc.pct);
      return '<span class="fita-dia" style="left:' + (pl + slot * i + 4).toFixed(1) + 'px;max-width:' + (slot * passoRot - 6).toFixed(1) + 'px"><small>' + diaCurto(x.data) + '</small>' +
        (fc.valor != null ? '<b>' + F.num(fc.valor, 3) + '</b>' + (fc.pct != null ? '<em class="c-' + s + '">' + (s === 'up' ? '▲' : s === 'dn' ? '▼' : '') + F.pct(Math.abs(fc.pct)) + '</em>' : '') : '') + '</span>';
    }).join('');
    var cam = $('#fita-midia'); if (cam) cam.innerHTML = '';
    pendurarMidia(estado.fita === 'semana' ? pend : []); // 09/12 (Diego): no Mês não aparece o áudio
    if (cam) { cam.insertAdjacentHTML('afterbegin', rot); desviarPend(cam); }
    faixaDoPeriodo('semana');
    var fs0 = $('.fita-semana b'), vv = pts.map(function (q) { return q[2]; });
    if (fs0 && vv.length) fs0.textContent = 'R$ ' + F.num(Math.min.apply(null, vv), 3) + ' a ' + F.num(Math.max.apply(null, vv), 3);
    statsPeriodo(pts.map(function (q) { return { v: q[2], rot: q[3] === 'fechamento anterior' ? 'Fech. anterior' : q[3] }; }), 3);
  }
  // lista embaixo do gráfico
  function renderFitaLista() {
    var el = $('#fita-lista'), d = estado.dados; if (!el || !d) return;
    var html = '';
    // 07/12 (Diego): no Dia a lista embaixo do gráfico saiu da Agora (os mesmos registros estão na Mesa); fica só o Feito por
    if (estado.fita === 'dia' && EM_WEB) { el.innerHTML = ''; return; }
    // 09/12 (Diego): Semana, Mês e Ano ficam como o Dia, sem a lista embaixo (só a fonte quando é PTAX)
    if (EM_WEB) { el.innerHTML = document.querySelector('.fita.ptax') ? '<p class="fl-fonte">Fonte: Banco Central do Brasil, PTAX de venda de cada dia útil.</p>' : ''; return; }
    if (estado.fita === 'dia') {
      var s = d.serie || [], ant = d.cotacao && d.cotacao.fechamentoAnterior, fsel = fatoSel(d);
      var itens = fatosDoDia(d).map(function (f) { return { f: f, em: f.em }; }).concat(midiaDoDia(hojeData(d)).map(function (m) { return { m: m, em: m.em }; }))
        .sort(function (a, b) { return new Date(b.em) - new Date(a.em); });
      html = '<div class="fl-cab"><span>Hoje · ' + itens.length + (itens.length === 1 ? ' registro' : ' registros') + '</span><span>dólar · % ' + refDia(d).sobre + '</span></div>';
      if (!itens.length) html += '<p class="fl-vazio">Os fatos do dia entram aqui conforme acontecem.</p>';
      html += itens.map(function (it) {
        var v = precoNaHora(s, it.em), pct = v != null && ant ? (v / ant - 1) * 100 : null, sg = sinal(pct);
        var dir = v != null ? '<span class="fl-v c-' + sg + '">' + F.num(Math.round(v * 1000) / 1000, 3) + (pct != null ? '<small>' + (pct > 0 ? '+' : pct < 0 ? '−' : '') + F.pct(Math.abs(pct)) + '</small>' : '') + '</span>' : '<span></span>';
        if (it.m) return '<button type="button" class="fl-lin fl-midia" data-midia="' + esc(it.m.id) + '">' + thumbMidia(it.m, 'fl-th') + '<span class="fl-t">' + esc(it.m.titulo) + '<small>' + (it.m.tipo === 'video' ? 'vídeo do Diego · ' + horaDe(it.em) : 'áudio do Diego · ' + horaDe(it.em)) + '</small></span>' + dir + '</button>';
        var on = fsel && it.f.id === fsel.id, tag = it.f.textoId ? 'do Diego' : it.f.agenda ? 'dado' : 'mercado';
        return '<button type="button" class="fl-lin' + (on ? ' on' : '') + '" data-fato="' + esc(it.f.id) + '" aria-pressed="' + !!on + '"><span class="fl-h">' + horaDe(it.em) + '</span><span class="fl-t">' + esc(it.f.titulo) + '<small>' + tag + (it.f.fonte ? ' · ' + esc(String(it.f.fonte)) : '') + '</small></span>' + dir + '</button>';
      }).join('');
    } else if (estado.fita === 'mes' && pontosDoAno().length >= 8) {
      var pm = pontosDoAno().slice(-23), linhas = [];
      for (var i = pm.length - 1; i >= 1 && linhas.length < 22; i--) linhas.push({ d: pm[i].d, v: pm[i].v, pc: (pm[i].v / pm[i - 1].v - 1) * 100 });
      html = '<div class="fl-cab"><span>' + diaLongo(linhas[linhas.length - 1].d).toLowerCase() + ' a ' + diaLongo(linhas[0].d).toLowerCase() + '</span><span>ptax · % sobre a véspera</span></div>';
      html += linhas.map(function (x) {
        var dx = EXTRA.dias[x.d] || (estado.dados && hojeData(estado.dados) === x.d ? estado.dados : null), fs = dx ? fatosDoDia(dx) : [], top = fs.filter(function (f) { return !f.agenda; }).pop() || fs[fs.length - 1], sg = sinal(x.pc);
        var dir = '<span class="fl-v c-' + sg + '">' + F.num(x.v, 3) + '<small>' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(x.pc)) + '</small></span>';
        if (dx) return '<button type="button" class="fl-lin fl-dia" data-ir="mesa" data-ancora="mesa-' + x.d + '"><span class="fl-h">' + diaCurto(x.d) + '</span><span class="fl-t">' + esc(top ? top.titulo : 'Sem fato marcado') + '<small>' + fs.length + (fs.length === 1 ? ' fato' : ' fatos') + '</small></span>' + dir + '</button>';
        return '<div class="fl-lin fl-mes"><span class="fl-h">' + diaCurto(x.d) + '</span><span class="fl-t"><small>' + MESES[+x.d.slice(5, 7) - 1] + ' ' + x.d.slice(0, 4) + '</small></span>' + dir + '</div>';
      }).join('');
      html += '<p class="fl-fonte">Gráfico e valores: Banco Central do Brasil, PTAX de venda de cada dia útil.</p>';
    } else if (estado.fita === 'ano') {
      var p = pontosDoAno(), grupos = [];
      p.forEach(function (x) { var m = x.d.slice(0, 7), gr = grupos[grupos.length - 1]; if (!gr || gr.m !== m) grupos.push(gr = { m: m, v: [] }); gr.v.push(x.v); });
      html = '<div class="fl-cab"><span>' + (grupos.length ? MESES[+grupos[0].m.slice(5) - 1] + ' ' + grupos[0].m.slice(2, 4) + ' a ' + MESES[+grupos[grupos.length - 1].m.slice(5) - 1] + ' ' + grupos[grupos.length - 1].m.slice(2, 4) : '') + '</span><span>ptax no fim do mês · % sobre o mês anterior</span></div>';
      html += grupos.map(function (gr, i) {
        var fim = gr.v[gr.v.length - 1], antes = i ? grupos[i - 1].v[grupos[i - 1].v.length - 1] : null, pc = antes ? (fim / antes - 1) * 100 : null, sg = sinal(pc);
        var atual = i === grupos.length - 1;
        return '<div class="fl-lin fl-mes"><span class="fl-h">' + MESES[+gr.m.slice(5) - 1] + ' ' + gr.m.slice(2, 4) + '</span><span class="fl-t">mín ' + F.num(Math.min.apply(null, gr.v), 3) + ' · máx ' + F.num(Math.max.apply(null, gr.v), 3) +
          '<small>' + gr.v.length + (gr.v.length === 1 ? ' pregão' : ' pregões') + (atual ? ' até agora' : '') + '</small></span>' +
          '<span class="fl-v c-' + sg + '">' + F.num(fim, 3) + (pc != null ? '<small>' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(pc)) + '</small>' : '') + '</span></div>';
      }).reverse().join('');
      html += '<p class="fl-fonte">Fonte: Banco Central do Brasil, PTAX de venda de cada dia útil.</p>';
    } else {
      var dias = (estado.fita === 'mes' ? diasDaFita(d, 22) : diasDaSemana(d)).slice().reverse();
      html = '<div class="fl-cab"><span>' + (dias.length > 1 ? diaLongo(dias[dias.length - 1].data).toLowerCase() + ' a ' + diaLongo(dias[0].data).toLowerCase() : 'só hoje por enquanto') + '</span><span>fechamento · % sobre a véspera</span></div>';
      html += dias.map(function (x) {
        var fs = fatosDoDia(x.d), dec = (x.d.linhaDoTempo || []).filter(function (e) { return e.decisivo && F.dataISO(e.em) === x.data; }).pop(), top = (dec && fs.filter(function (f) { return f.id === dec.id; })[0]) || fs.filter(function (f) { return !f.agenda; }).pop() || fs[fs.length - 1], fc = fechamentoDia(x), sg = sinal(fc.pct), md = midiaDoDia(x.data);
        return '<button type="button" class="fl-lin fl-dia" data-ir="mesa" data-ancora="mesa-' + x.data + '"><span class="fl-h">' + diaCurto(x.data) + '</span><span class="fl-t">' + esc(top ? top.titulo : 'Sem fato marcado') +
          '<small>' + fs.length + (fs.length === 1 ? ' fato' : ' fatos') + (md.length ? ' · ' + md.length + (md.length === 1 ? ' vídeo ou áudio' : ' vídeos e áudios') : '') + '</small></span>' +
          '<span class="fl-v c-' + sg + '">' + (fc.valor != null ? F.num(fc.valor, 3) : '—') + (fc.pct != null ? '<small>' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(fc.pct)) + '</small>' : '') + '</span></button>';
      }).join('');
      if (dias.length < 2) html += '<p class="fl-vazio">A semana vai se formando aqui: cada dia fica guardado no fim do pregão.</p>';
    }
    el.innerHTML = html;
  }
  function trocarFita(modo) {
    estado.fita = modo;
    document.querySelectorAll('[data-fita]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.fita === modo); });
    var fx = $('.fita'); if (fx) fx.dataset.modo = modo;
    desenharGrafico(); renderFitaLista();
  }

  // ---------- aba Mesa: vitrine de vídeos + feed por dia ----------
  function textosDoDia(data) {
    // 26/12: em feriado e fim de semana o diego.json já é de outro dia; os textos do último pregão vêm do histórico
    var dg = diegoDoDia(data);
    // dias anteriores chegam crus: o título de expectativa de dado ganha "· expectativa" aqui também (14/12)
    return (dg && dg.textos || []).filter(function (t) { return t && t.titulo; }).map(function (t) {
      var tc = window.SpotDados && SpotDados.tituloClaro ? SpotDados.tituloClaro(t) : t.titulo; if (tc === t.titulo) return t;
      var c = {}; for (var k in t) c[k] = t[k]; c.titulo = tc; return c;
    });
  }
  // 05/12 (Diego): Mesa = cartões grandes no alto (vídeos e o fato de cada dia) + linhas como no "O que mexeu" + foto no fim
  // 12/12 (Diego): dado técnico (sigla) ganha "Por que é importante saber?": o que é e por que mexe com o dólar.
  // Aparece no item aberto da Mesa e como a última tela da imagem de compartilhar. Sempre com "pode" e "tende a".
  var SABER = [
    { k: 'IPCA-15', re: /\bIPCA-15\b/i, o: 'É a prévia da inflação oficial do Brasil. O IBGE mede os preços da segunda metade do mês anterior até a primeira metade do mês atual.', p: 'Dá uma ideia de como vai vir o IPCA antes de ele sair. Se a prévia vem alta, o mercado pode esperar juros altos por mais tempo, o que costuma mexer com o real e com o dólar.' },
    { k: 'IPCA', re: /\bIPCA\b/i, o: 'É a inflação oficial do Brasil. O IBGE mede todo mês quanto subiram os preços que as famílias pagam.', p: 'É o número que o Banco Central usa para decidir a Selic. Inflação acima do esperado tende a manter os juros altos por mais tempo, o que costuma atrair dólar para o Brasil. Inflação abaixo abre espaço para cortes e pode tirar força do real.' },
    { k: 'IBC-Br', re: /\bIBC-?Br\b/i, o: 'É o índice de atividade econômica do Banco Central. Sai todo mês e funciona como uma prévia do PIB.', p: 'Mostra se a economia brasileira está acelerando ou perdendo força. Atividade forte pode pressionar a inflação e manter os juros altos; atividade fraca abre espaço para cortes. Os dois caminhos mexem com o real e, por isso, com o dólar.' },
    { k: 'PIB', re: /\bPIB\b/, o: 'É a soma de tudo o que o país produz. Mostra o tamanho e o ritmo da economia.', p: 'Economia crescendo tende a atrair investimento e fortalecer a moeda. Economia fraca pode afastar dinheiro de fora. No Brasil ou nos EUA, o PIB muda a expectativa de juros e, com ela, o dólar.' },
    { k: 'Payroll', re: /\bpayroll\b/i, o: 'É o relatório mensal de emprego dos EUA. Sai em geral na primeira sexta-feira do mês.', p: 'Emprego forte nos EUA pode adiar cortes de juros por lá. Juro alto nos EUA atrai dinheiro do mundo todo e tende a fortalecer o dólar, aqui também.' },
    { k: 'CPI', re: /\bCPI\b/, o: 'É a inflação ao consumidor dos EUA, divulgada todo mês.', p: 'Inflação alta nos EUA pode fazer o Fed segurar os juros altos por mais tempo. Isso tende a fortalecer o dólar no mundo todo.' },
    { k: 'PCE', re: /\bPCE\b/, o: 'É a medida de inflação dos EUA que o Fed mais acompanha. Olha os gastos das famílias americanas.', p: 'É a régua que o Fed usa para decidir os juros. Se vem alta, os cortes podem demorar, e o dólar tende a ganhar força.' },
    // 16/12 (Diego): o card aberto explica a sigla e por que o dado importa
    { k: 'PPI', re: /\bPPI\b|infla[çc][ãa]o ao produtor/i, o: 'É a inflação ao produtor dos EUA. Mede quanto sobem os preços na porta da fábrica e no atacado, antes de chegarem ao consumidor.', p: 'Costuma antecipar a inflação ao consumidor (CPI). Preço subindo na fábrica pode fazer o Fed segurar os juros altos por mais tempo, e juro alto lá fora tende a fortalecer o dólar no mundo.' },
    { k: 'IGP', re: /\bIGP(-10|-M|-DI)?\b/i, o: 'É a família de índices de inflação da FGV (IGP-10, IGP-M e IGP-DI). Mistura preços no atacado, ao consumidor e da construção. O IGP-M corrige muitos aluguéis.', p: 'Pesa muito o preço das matérias-primas e do próprio dólar. Mostra a pressão de custos que pode chegar ao consumidor e entra na conta do Banco Central sobre os juros.' },
    // 13/12 (Diego): explicar quem decide (Fomc lá, Copom aqui) e por que acompanhar
    { k: 'Copom', re: /\bCopom\b|\bSelic\b/i, o: 'O Copom é o Comitê de Política Monetária do Banco Central do Brasil. É ele que decide a Selic, a taxa básica de juros do país, em reuniões a cada 45 dias, mais ou menos.', p: 'A Selic mexe no custo do dinheiro e no dólar. Juro alto no Brasil atrai dinheiro de fora e tende a fortalecer o real. Corte de juros pode tirar esse atrativo, e o dólar pode subir. Para quem paga ou recebe em dólar, a decisão pode mudar o preço da próxima operação.' },
    { k: 'Fed', re: /\bFed\b|\bFOMC\b/, o: 'É o Banco Central dos EUA. Quem decide os juros lá é o FOMC, o comitê de política monetária do Fed, assim como o Copom decide a Selic no Brasil. Ele se reúne oito vezes por ano.', p: 'Os juros americanos são a referência para o mundo todo. Quando o Fed mexe neles, o dinheiro do mundo muda de lugar. Juro mais alto nos EUA tende a fortalecer o dólar; corte costuma aliviar. Por isso a decisão pode chegar ao seu câmbio aqui no Brasil no mesmo dia.' },
    { k: 'Juros EUA 10 anos', re: /\b(juros?|taxa|treasur\w*)\b[^.]{0,20}\b10 anos\b|\btreasur(y|ies)\b/i, o: 'É quanto o governo americano paga para pegar dinheiro emprestado por 10 anos. Serve de referência para investimentos no mundo todo.', p: 'Quando esse juro sobe, aplicar nos EUA fica mais atraente e o dinheiro tende a sair de países como o Brasil, então o dólar pode subir. Quando cai, a pressão costuma aliviar.' },
    { k: 'PMI', re: /\bPMI\b|\bISM\b/, o: 'É a pesquisa com gerentes de compras das empresas. Acima de 50 indica atividade crescendo; abaixo de 50, perdendo força.', p: 'É um dos primeiros sinais do mês sobre a economia. Atividade forte nos EUA pode adiar cortes de juros e fortalecer o dólar.' },
    { k: 'Focus', re: /\bFocus\b/, o: 'É a pesquisa semanal do Banco Central com as projeções de economistas para inflação, PIB, Selic e dólar.', p: 'Mostra para onde o mercado acha que a economia vai. Mudanças fortes nas projeções podem mexer com os juros e com o dólar.' },
    { k: 'CMN', re: /\bCMN\b|Conselho Monet[áa]rio/i, o: 'É o Conselho Monetário Nacional, formado pelo ministro da Fazenda, pelo ministro do Planejamento e pelo presidente do Banco Central.', p: 'Define regras do sistema financeiro, como a meta de inflação. Mudanças nessas regras podem mexer com a confiança no país e com o dólar.' },
    // 21/12 (Diego: "dados como esse da balança comercial e outros, o usuário vai se perguntar o que isso importa"):
    // os dados que já passaram pela agenda e não tinham explicação. Só o conceito e o mecanismo, sem número e sem previsão
    { k: 'Balança comercial dos EUA', re: /balan[çc]a comercial (dos|nos) eua/i, q: 'O que é a balança comercial dos EUA?', o: 'É a diferença entre o que os Estados Unidos vendem e o que compram de outros países. Quando compram mais do que vendem, o resultado é um déficit.', p: 'Um déficit maior quer dizer mais dólares saindo dos EUA para pagar compras lá fora, o que pode tirar força do dólar no mundo. Um déficit menor costuma ter o efeito contrário.' },
    { k: 'Balança comercial', re: /balan[çc]a comercial/i, q: 'O que é a balança comercial?', o: 'É a diferença entre o que o Brasil vende (exportação) e o que compra (importação) de outros países. Quando vende mais do que compra, o resultado é um superávit.', p: 'Quem exporta recebe em dólar e troca por real aqui. Superávit quer dizer mais dólares entrando no país, o que tende a fortalecer o real. Se o saldo encolhe, entra menos dólar, e a cotação pode sentir.' },
    { k: 'Fluxo cambial', re: /fluxo cambial/i, q: 'O que é o fluxo cambial?', o: 'É a conta do Banco Central de quantos dólares entraram e saíram do Brasil, somando comércio e investimentos.', p: 'Mais dólar entrando do que saindo aumenta a oferta da moeda e tende a aliviar a cotação. Quando sai mais do que entra, o dólar fica mais disputado e pode subir.' },
    { k: 'Contas externas', re: /contas externas/i, q: 'O que são as contas externas?', o: 'É a soma do que o Brasil paga e recebe do resto do mundo: comércio, serviços, viagens, juros e lucros.', p: 'Quando o país paga mais do que recebe, precisa de dólar vindo de investimento para fechar a conta. Se esse investimento cobre a diferença, a pressão sobre o dólar costuma ser menor.' },
    { k: 'Confiança na zona do euro', re: /zona do euro.*confian[çc]a|confian[çc]a.*zona do euro/i, q: 'O que é a confiança do consumidor?', o: 'É uma pesquisa que pergunta às famílias da Europa como elas veem a economia e o próprio bolso. Número abaixo de zero quer dizer que há mais gente pessimista do que otimista.', p: 'Consumidor mais confiante tende a gastar mais, e a economia ganha força. Isso pode fortalecer o euro diante do dólar. O efeito no real costuma ser indireto e pequeno.' },
    { k: 'Confiança do consumidor', re: /confian[çc]a do consumidor/i, q: 'O que é a confiança do consumidor?', o: 'É uma pesquisa que pergunta às famílias como elas veem a economia e o próprio bolso. Mostra se a disposição para gastar está melhorando ou piorando.', p: 'Consumidor mais confiante tende a gastar mais, e a economia ganha força. Isso mexe com a expectativa de juros naquela região e com a força da moeda dela diante do dólar. O efeito no real costuma ser indireto.' },
    { k: 'Índice de atividade nacional', re: /[íi]ndice de atividade nacional/i, q: 'O que é o índice de atividade nacional?', o: 'É um indicador do Fed de Chicago que junta vários dados num número só, para mostrar o ritmo da economia dos Estados Unidos.', p: 'Economia americana forte pode fazer os juros de lá ficarem altos por mais tempo, o que tende a fortalecer o dólar. Economia mais fraca costuma tirar essa força.' },
    { k: 'Seguro-desemprego', re: /(seguro|aux[íi]lio)-desemprego/i, q: 'O que são os pedidos de seguro-desemprego?', o: 'É o número de pessoas que pediram o seguro-desemprego nos EUA na semana. Mostra se as empresas estão demitindo mais ou menos.', p: 'Poucos pedidos indicam emprego forte, o que pode manter os juros americanos altos e fortalecer o dólar. Muitos pedidos abrem espaço para juros menores.' },
    { k: 'Produção industrial', re: /produ[çc][ãa]o industrial/i, q: 'O que é a produção industrial?', o: 'Mede quanto as fábricas produziram no mês. Mostra o ritmo da indústria.', p: 'Indústria forte indica economia aquecida e pode pressionar os juros. Os juros mudam o caminho do dinheiro entre os países e, por isso, mexem com o dólar.' },
    { k: 'Vendas no varejo', re: /vendas no varejo|\bvarejo\b/i, q: 'O que são as vendas no varejo?', o: 'Mede quanto o comércio vendeu no mês. Mostra se as famílias estão gastando mais ou menos.', p: 'Consumo forte pode pressionar a inflação e manter os juros altos por mais tempo. Os juros mudam o caminho do dinheiro entre os países e, por isso, mexem com o dólar.' },
    { k: 'Setor de serviços', re: /^servi[çc]os\b/i, q: 'O que é o setor de serviços?', o: 'São atividades como transporte, restaurantes, tecnologia e turismo. O IBGE mede todo mês quanto esse setor cresceu ou encolheu.', p: 'É a maior parte da economia brasileira. Serviços fortes podem pressionar a inflação e manter os juros altos; serviços fracos abrem espaço para cortes. Os dois caminhos mexem com o real.' },
    { k: 'Juros na zona do euro', re: /zona do euro.*juros|juros.*zona do euro|\bBCE\b/i, q: 'Quem decide os juros na zona do euro?', o: 'É o BCE, o Banco Central Europeu. Ele cuida da moeda dos países que usam o euro, como o Copom faz com a Selic no Brasil.', p: 'Juro mais alto na Europa tende a fortalecer o euro diante do dólar. Quando o dólar perde força lá fora, o real pode sentir algum alívio.' },
    { k: 'Leilão de linha', re: /leil[ãa]o de linha/i, q: 'O que é o leilão de linha?', o: 'É quando o Banco Central vende dólar das reservas com compromisso de recomprar depois.', p: 'Aumenta a oferta de dólar por um tempo e tende a segurar a cotação, principalmente nas semanas em que muita empresa manda dinheiro para fora.' },
    { k: 'Orçamento', re: /or[çc]amento|pacote fiscal|arrecada[çc][ãa]o/i, q: 'O que são as contas do governo?', o: 'É a diferença entre o que o governo arrecada com impostos e o que gasta. O Orçamento é o plano desses gastos para o ano.', p: 'Contas em ordem aumentam a confiança de quem investe no Brasil, o que tende a fortalecer o real. Dúvida sobre os gastos costuma afastar dinheiro e pode puxar o dólar para cima.' },
    { k: 'Dívida pública', re: /d[íi]vida p[úu]blica|plano de d[íi]vida/i, q: 'O que é a dívida pública?', o: 'É o dinheiro que o governo pega emprestado de investidores, vendendo títulos do Tesouro.', p: 'Quanto maior a dúvida sobre essa dívida, mais juros o investidor pede e menos confiança ele tem no país. Isso pode pesar no real e no dólar.' },
    { k: 'Minério de ferro', re: /min[ée]rio de ferro/i, q: 'Por que olhar o minério de ferro?', o: 'É um dos produtos que o Brasil mais vende para fora, e a China é a maior compradora.', p: 'Preço menor do minério pode reduzir os dólares que entram com a exportação, o que tende a pesar no real. Preço maior costuma ajudar.' },
    { k: 'DXY', re: /\bDXY\b/, o: 'É o índice que mede a força do dólar contra seis moedas fortes, como euro e iene.', p: 'DXY subindo quer dizer dólar forte no mundo, e o real costuma sentir. DXY caindo tende a aliviar o dólar aqui.' },
    { k: 'EWZ', re: /\bEWZ\b/, o: 'É um fundo negociado em Nova York que reúne ações brasileiras.', p: 'Antes da abertura aqui, mostra como o investidor de fora está olhando para o Brasil. EWZ em alta costuma ser bom sinal para o real.' }
  ];
  // 12/12 (Diego: "falta hierarquia"): na expectativa de um dado, os números esperados saem grandes, lado a lado, antes do texto
  function espDoTexto(txt) {
    var rico = function (x) { return '<div class="rico-claro">' + textoRico(x) + '</div>'; };
    var ls = String(txt || '').split('\n'), idx = [], its = [];
    ls.forEach(function (l, i) { var m = /^\s*[•\-]\s*\*([^*]+?):?\*:?\s*esperad[oa]:?\s*\*?([+\-−]?\d+(?:,\d+)?%)\*?\s*(?:\(anterior:?\s*([^)]+)\))?\s*$/i.exec(l); if (m) { idx.push(i); its.push({ k: m[1].replace(/:$/, '').trim(), v: m[2], a: m[3] }); } });
    if (!its.length || its.length > 3) return rico(txt);
    var resto = ls.filter(function (l, i) { return idx.indexOf(i) < 0; }).join('\n');
    return '<div class="fi-esp2"><small>Esperado</small><div>' + its.map(function (it) { return '<span><b>' + esc(it.k) + '</b><strong>' + esc(it.v) + '</strong>' + (it.a ? '<em>anterior ' + esc(it.a.trim()) + '</em>' : '') + '</span>'; }).join('') + '</div></div>' + rico(resto);
  }
  // 13/12 (Diego): o post da Agenda do câmbio leva o fato forte do dia e os feriados (Brasil, EUA e China) na capa,
  // a agenda inteira nas telas seguintes (sem partir a lista) e uma última tela para se organizar.
  var DIAS_SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  function diaSemana(iso) { return DIAS_SEM[new Date(iso + 'T12:00:00-03:00').getUTCDay()]; }
  function ddmm(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
  var ONDE = { BR: 'no Brasil', US: 'nos EUA', CN: 'na China' };
  function feriadosDoPost(data) {
    if (!window.SpotFeriados) return [];
    var ate = function (n) { return new Date(Date.parse(data + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); };
    // Brasil e EUA: hoje e os próximos 7 dias; China: 15 dias, porque fábrica e banco param vários dias seguidos
    // feriado de um dia só que cai no fim de semana não muda prazo de câmbio: fica de fora
    var util = function (f) { var w = new Date(f.ini + 'T12:00:00Z').getUTCDay(); return f.ini !== f.fim || (w !== 0 && w !== 6); };
    return SpotFeriados.entre(data, ate(15)).filter(function (f) { return (f.pais === 'CN' || f.ini <= ate(7)) && util(f); });
  }
  function quandoFeriado(f, data) {
    var hoje = f.ini <= data && f.fim >= data;
    if (f.ini !== f.fim) return hoje ? 'até ' + diaSemana(f.fim) + ', ' + ddmm(f.fim) : 'de ' + ddmm(f.ini) + ' a ' + ddmm(f.fim);
    return hoje ? 'hoje' : diaSemana(f.ini) + ', ' + ddmm(f.ini);
  }
  function primeiras(t, max) { var fr = String(t || '').match(/[^.!?]+[.!?]/g) || [String(t || '')], o = ''; for (var i = 0; i < fr.length; i++) { if ((o + fr[i]).trim().length > max && o) break; o += fr[i]; } return o.trim(); }
  function agendaDoPost(info) {
    var data = info.data, x = diaDaChave(data), d = x && x.d, cap = [], ori = [];
    var ev = d && d.destaqueEvento ? (d.agenda || []).filter(function (e) { return e.id === d.destaqueEvento; })[0] : null;
    if (ev) {
      var hr = horaDe(ev.em).replace(/h00$/, 'h'), res = ev.resultado && ev.resultado.frase;
      var epA = res ? esperadoDaFrase(res) : null, relA = epA ? (epA.rel === 'eq' ? 'em linha com o esperado' : epA.rel === 'acima' ? 'acima do esperado' : 'abaixo do esperado') + ' (' + epA.projecao + ')' : '';
      cap.push(epA ? { rot: 'Destaque do dia · saiu às ' + hr, t: semEmoji(ev.nomeCurto || ev.titulo), num: epA.atual, sub: (epA.quando ? epA.quando + ', ' : '') + relA, x: epA.resto }
        : { rot: 'Destaque do dia · ' + hr, t: semEmoji(ev.nomeCurto || ev.titulo), x: res ? 'Saiu: ' + res.charAt(0).toLowerCase() + res.slice(1).replace(/\.?$/, '.') : primeiras(ev.descricao, 110) });
      ori.push(res ? 'O dado mais forte do dia saiu às ' + hr + ': ' + semEmoji(ev.nomeCurto || ev.titulo) + '. Depois de um dado forte o dólar pode seguir oscilando por um tempo. Quem tem operação para hoje pode acompanhar a reação do mercado antes de decidir.'
        : 'O dado mais forte do dia sai às ' + hr + ': ' + semEmoji(ev.nomeCurto || ev.titulo) + '. Perto do horário de um dado forte o dólar costuma oscilar mais. Quem tem operação para hoje pode acompanhar o resultado antes de decidir.');
    }
    // feriado no mesmo dia no Brasil e nos EUA (Natal, Ano-Novo) vira um aviso só
    var fs = [], fl = feriadosDoPost(data);
    fl.forEach(function (f) { var u = fs.filter(function (g) { return g.ini === f.ini && g.fim === f.fim && g.nome === f.nome && f.pais !== 'CN' && g.pais !== 'CN'; })[0]; if (u) u.pais = 'BRUS'; else fs.push(Object.assign({}, f)); });
    ONDE.BRUS = 'no Brasil e nos EUA';
    fs.forEach(function (f) {
      var q = quandoFeriado(f, data), hoje = f.ini <= data && f.fim >= data;
      cap.push({ rot: (hoje ? 'Hoje é feriado ' : 'Feriado ') + ONDE[f.pais], t: f.nome, x: hoje ? (f.ini !== f.fim ? q.charAt(0).toUpperCase() + q.slice(1) + '.' : '') : q.charAt(0).toUpperCase() + q.slice(1) + '.' });
      var qf = hoje ? 'hoje' : f.ini !== f.fim ? q : 'na ' + q;
      if (f.pais === 'BRUS') ori.push(f.nome + ' ' + qf + (hoje ? '' : ',') + ' no Brasil e nos EUA: não tem câmbio por aqui e os bancos americanos não liquidam dólar. Operação com liquidação nesse dia passa para o próximo dia útil, então vale organizar antes o que tem prazo.');
      else if (f.pais === 'BR') ori.push('Feriado no Brasil ' + qf + ' (' + f.nome + '): não tem câmbio por aqui. Operação com liquidação nesse dia passa para o próximo dia útil, então vale organizar antes o que tem prazo.');
      else if (f.pais === 'US') ori.push('Feriado nos EUA ' + qf + ' (' + f.nome + '): os bancos americanos não liquidam dólar. Pagamento ou recebimento com data nesse dia tende a ficar para o próximo dia útil.');
      else ori.push(f.nome + ' na China, ' + q + ': bancos e fábricas param. Pedido, embarque e confirmação de pagamento podem atrasar, então vale combinar os prazos com o fornecedor antes.');
    });
    if (!ori.length) ori.push('Os horários com dado forte são os que mais costumam mexer com o dólar. Se você tem operação para hoje, vale acompanhar esses horários e decidir com calma.');
    info.capaDestaque = cap.slice(0, 3);
    // uma tela por assunto: o dado forte numa, os feriados em outra; o fecho vai na última
    var telasO = [], oDado = ev ? ori.slice(0, 1) : [], oFer = ev ? ori.slice(1, 3) : ori.slice(0, 2);
    if (oDado.length) telasO.push({ titulo: 'Para se organizar', pars: oDado });
    if (oFer.length && fs.length) telasO.push({ titulo: oDado.length ? 'Feriados à vista' : 'Para se organizar', pars: oFer });
    else if (oFer.length) telasO.push({ titulo: 'Para se organizar', pars: oFer });
    Object.assign(telasO[telasO.length - 1], { fecho: 'Fale com a Mesa para assessorar você na sua operação.', pe: 'Conteúdo informativo. Não constitui recomendação de investimento.' });
    info.orientacao = telasO;
    // 15/12: a agenda chega partida em pedaços (lista de um item, tabela de um item, "Hoje"); vira uma lista só
    var HORA = /^(\d{1,2}[:h]\d{2}|sem hora|hoje)$/i, blA = [];
    var ehAg = function (b) { return (b.t === 'lista' || b.t === 'linhas') && b.itens && b.itens.length && b.itens.every(function (it) { return it.k && HORA.test(String(it.k).trim()); }); };
    (info.blocos || []).forEach(function (b) {
      if (!ehAg(b)) { blA.push(b); return; }
      var its = b.itens.map(function (q) { return { k: q.k, x: q.x != null ? q.x : q.v }; }), u = blA[blA.length - 1];
      if (u && u.agUnida) u.itens = u.itens.concat(its); else blA.push({ t: 'lista', itens: its, agUnida: true });
    });
    info.blocos = blA;
    info.saber = null; info.agenda = true;
    // a data já vai na linha do dia acima do título: o título fica "Agenda do câmbio" (sem o traço partindo a linha)
    info.manchete = 'Agenda do câmbio';
    return info;
  }
  // 15/12 (Diego: o Viés era um parágrafo só, sem hierarquia, e com a data repetida no título): o sentido da abertura vira o
  // dado forte (grande, com cor e seta), o que está no radar vira lista com o horário à esquerda, e o aviso vai pequeno no pé.
  // Texto da rotina: "*leve alta* ▲ na abertura. No radar: a *ata do Copom, às 8h*, e a *inflação ao produtor nos EUA, às 10h30*."
  var AVISO_INFO = 'Conteúdo informativo. Não constitui recomendação de investimento.';
  function viesDoPost(info) {
    var pt = [], extra = [];
    (info.blocos || []).forEach(function (b) { (b.partes && b.partes.length ? b.partes : [{ t: b.x || '', b: false }]).forEach(function (q) { pt.push({ t: String(q.t || '').trim(), b: !!q.b }); }); });
    var fortes = pt.filter(function (q) { return q.b && q.t; }).map(function (q) { return q.t; });
    if (!fortes.length) return info;
    var dir = fortes[0].replace(/[▲▼]/g, '').trim(), sg = /alta/i.test(dir) ? 'up' : /baixa|queda/i.test(dir) ? 'dn' : 'eq';
    // frases soltas que não são o sentido nem o radar ("O dólar global cai, mas emergentes...")
    var corrido = pt.map(function (q) { return q.b ? '\u0001' : q.t; }).join(' ');
    corrido.split(/(?<=\.)\s+/).forEach(function (f) { f = f.replace(/\s+/g, ' ').trim(); if (f && f.indexOf('\u0001') < 0 && !/^[▲▼]?\s*(na abertura)?\.?$/i.test(f)) extra.push(f); });
    var itens = fortes.slice(1).map(function (r) {
      var m = /,?\s*(?:às|as)\s+(\d{1,2}h\d{0,2})\s*$/i.exec(r), ev = (m ? r.slice(0, m.index) : r).trim();
      return { k: m ? m[1] : 'Hoje', x: ev.charAt(0).toUpperCase() + ev.slice(1) };
    });
    var bl = [{ t: 'vies', rot: 'Sentido do dólar', x: dir.charAt(0).toUpperCase() + dir.slice(1), sg: sg }];
    extra.forEach(function (f) { bl.push({ t: 'p', x: f, partes: [{ t: f, b: false }] }); });
    if (itens.length) { bl.push({ t: 'titulo', x: 'No radar' }); bl.push({ t: 'lista', itens: itens, agenda: true }); }
    info.blocos = bl; info.saber = null; info.aviso = AVISO_INFO;
    // a data já está na linha do dia: o título fica "Viés para a abertura" (sem "· 15/12" nem "(atualizado 8h45)")
    info.manchete = String(info.manchete || '').replace(/\s*[·\-–]\s*\d{1,2}\/\d{1,2}.*$/, '').trim();
    return info;
  }
  function saberDe(titulo) {
    var t = String(titulo || ''); for (var i = 0; i < SABER.length; i++) if (SABER[i].re.test(t)) { var s = SABER[i];
      return { k: s.k, o: s.o, p: s.p, q: s.q || 'O que é ' + (s.k === 'Juros EUA 10 anos' ? 'o juro de 10 anos dos EUA' : s.k === 'Focus' ? 'o boletim Focus' : 'o ' + s.k) + '?' }; }
    return null;
  }
  function htmlSaber(titulo) {
    var s = saberDe(titulo); if (!s) return '';
    return '<div class="pqs"><p class="pqs-tit">' + esc(s.q) + '</p><p class="pqs-o">' + esc(s.o) + '</p><p class="pqs-tit">Por que é importante saber?</p><p class="pqs-p">' + esc(s.p) + '</p></div>';
  }
  // "Subiu 0,1% em outubro, abaixo do esperado (0,2%)" → número grande, quando, esperado e se veio acima/abaixo/em linha
  function esperadoDaFrase(frase) {
    var t = String(frase || ''), m = /^\s*(subiu|cresceu|avan[çc]ou|caiu|recuou|ficou em|veio em|foi de)\s+([+-]?\d+(?:,\d+)?%)([^;]*?)[,;]?\s*(acima|abaixo|em linha)\s+(?:d[oa]|com\s+o)\s+esperad[oa]\s*\(([^)]+)\)/i.exec(t);
    if (!m) return null;
    var v = m[2].replace(/^[+-]/, ''), sg = /^(subiu|cresceu|avan)/i.test(m[1]) ? '+' : /^(caiu|recuou)/i.test(m[1]) ? '−' : (m[2].charAt(0) === '-' ? '−' : '');
    var quando = m[3].replace(/^[\s,]+/, '').trim(), resto = t.slice(m.index + m[0].length).replace(/^[\s,;.]+/, '').trim();
    var up = function (x) { return x ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
    return { atual: sg + v, projecao: m[5].replace(/^esperad[oa]:?\s*/i, '').trim(), rel: /acima/i.test(m[4]) ? 'acima' : /abaixo/i.test(m[4]) ? 'abaixo' : 'eq', quando: up(quando), resto: resto ? up(resto).replace(/\.?\s*$/, '.') : '' };
  }
  // 21/12 (Diego, foto da confiança do consumidor na zona do euro): saiu, esperado e antes estavam perdidos numa frase.
  // Lê a frase da rotina e separa o número que saiu, o que se esperava e o anterior. Só usa o que está escrito nela;
  // se a frase não segue um dos jeitos conhecidos, devolve null e ela aparece como texto.
  function numerosDaFrase(frase) {
    var t = String(frase || '').replace(/\s+/g, ' ').trim(), N = '(?:(?:US\\$|R\\$|€)\\s?)?[+\\-−]?\\d+(?:\\.\\d{3})*(?:,\\d+)?(?:\\s?%|\\s(?:bilh(?:ão|ões)|milh(?:ão|ões)|trilh(?:ão|ões)|mil)\\b)?';
    var up = function (x) { return x ? x.charAt(0).toUpperCase() + x.slice(1) : ''; };
    // 22/12: índice em pontos ("Caiu 10,2 pontos, para 92,2 pontos, bem abaixo do esperado (perto de 102)"): o número grande é o
    // nível do índice e a variação vira texto. Decisão de juros ("0,25 ponto percentual") tem desenho próprio
    var mp = /^(subiu|cresceu|avan[çc]ou|caiu|recuou)\s+(\d+(?:,\d+)?)\s+pontos?(?!\s+percentua)(\s+em\s+[a-zç]+)?,?\s+para\s+(\d+(?:\.\d{3})*(?:,\d+)?)\s+pontos?\b(.*)$/i.exec(t);
    if (mp) t = mp[4] + (mp[3] || '') + mp[5];
    else if ((mp = /^(\d{2,}(?:,\d+)?)\s+pontos(?!\s+percentua)\b(.*)$/i.exec(t))) t = mp[1] + mp[2];
    t = t.replace(/,?\s*(?:bem|muito|pouco|um pouco)\s+(acima|abaixo)\s/i, ', $1 ');
    var perto = /\((?:esperad[oa]:?\s*)?(perto|cerca|em torno) de\s+/i.exec(t); if (perto) t = t.replace(perto[0], '(');
    var m = new RegExp('^(?:(super[áa]vit|d[ée]ficit|saldo positivo|saldo negativo|sa[íi]da(?: l[íi]quida)?|entrada(?: l[íi]quida)?|alta|queda|infla[çc][ãa]o|subiu|cresceu|avan[çc]ou|caiu|recuou|ficou|veio)(?:\\s+real)?(?:\\s+(de|para|em))?\\s+)?(' + N + ')(?![\\d,.]*\\s*(?:a|e)\\s+' + N + ')(.*)$', 'i').exec(t); if (!m) return null;
    var vb = (m[1] || '').toLowerCase(), atual = m[3].replace(/-/g, '−').replace(/^\+/, ''), resto = m[4], sg = ''; if (/^\s*ponto/i.test(resto)) return null; // "0,25 ponto" é decisão de juros, com desenho próprio
    if (!/^para$/i.test(m[2] || '') && !/^−/.test(atual)) sg = /^(subiu|cresceu|avan|alta)/.test(vb) ? '+' : /^(caiu|recuou|queda)/.test(vb) ? '−' : '';
    var o = { atual: sg + atual, projecao: '', anterior: '', selo: '', rel: null, texto: '' }, r2;
    // o anterior: "(antes: -16,9)", "(novembro: +0,3%)", "; mês anterior 54,5"
    if ((r2 = new RegExp('\\s*\\((?:antes|anterior|m[êe]s anterior):?\\s*(' + N + ')\\)', 'i').exec(resto)) || (r2 = new RegExp('[;,]?\\s*m[êe]s anterior:?\\s*(' + N + ')', 'i').exec(resto))) { o.anterior = r2[1].replace(/-/g, '−'); resto = resto.replace(r2[0], ''); }
    // o esperado: "acima da projeção de 53,0", "abaixo do esperado (+0,1%)", "abaixo dos US$ 8,7 bilhões esperados", "; o mercado esperava queda para -17,4"
    var RS = [new RegExp('[,;]?\\s*(?:levemente\\s+)?(acima|abaixo|em linha|dentro)\\s+(?:d[aeo]s?|com [ao])\\s+(?:proje[çc][ãa]o|esperad[oa])\\s*(?:de\\s+|\\((?:esperad[oa]:?\\s*)?)(' + N + ')\\)?', 'i'), new RegExp('[,;]?\\s*(acima|abaixo)\\s+d[oa]s?\\s+(' + N + ')\\s+esperad[oa]s?', 'i'), new RegExp('[,;]\\s*(o mercado esperava)[^\\d+\\-−]*?(' + N + ')', 'i')];
    RS.some(function (rx) { var q = rx.exec(resto); if (!q) return false; o.projecao = q[2].replace(/-/g, '−'); o.rel = /acima/i.test(q[1]) ? 1 : /abaixo/i.test(q[1]) ? -1 : /linha|dentro/i.test(q[1]) ? 0 : null; resto = resto.replace(q[0], ''); return true; });
    if (o.rel == null && !o.projecao && (r2 = /[,;]?\s*(?:levemente\s+)?(acima|abaixo|em linha|dentro)\s+(?:d[ao]|com [ao])\s+(?:esperad[oa]|proje[çc][ãa]o)|,?\s+como esperado/i.exec(resto))) { o.rel = /acima/i.test(r2[0]) ? 1 : /abaixo/i.test(r2[0]) ? -1 : 0; resto = resto.replace(r2[0], ''); }
    var num = function (x) { var q = /[+−]?\d+(?:\.\d{3})*(?:,\d+)?/.exec(x); return q ? parseFloat(q[0].replace('−', '-').replace(/\./g, '').replace(',', '.')) : null; };
    if (o.rel == null && o.projecao && !/bilh|milh|trilh|mil\b/.test(o.atual + o.projecao)) { var a = num(o.atual), b = num(o.projecao); o.rel = a > b ? 1 : a < b ? -1 : 0; }
    o.selo = o.rel == null ? '' : o.rel > 0 ? 'Acima do esperado' : o.rel < 0 ? 'Abaixo do esperado' : 'Dentro do esperado';
    if (perto && o.projecao) o.projecao = perto[1].toLowerCase() + ' de ' + o.projecao;
    // o que sobra antes do ponto e vírgula diz do que é o número ("em dezembro", "na 3ª semana de dezembro"); o resto vira texto
    var ps = resto.replace(/^[\s,]+/, '').split(/\s*;\s*/), qd = ps.shift().replace(/[\s.,]+$/, '').trim();
    if (qd.length > 44 || /^e\s/i.test(qd) || /\.\s/.test(qd)) { ps.unshift(qd.replace(/^e\s+/i, '')); qd = ''; }
    var nome = /^(super|d[ée]fi|saldo|sa[íi]da|entrada|infla)/.test(vb) ? up(m[1].toLowerCase()) : '';
    o.rot = up([nome, qd].filter(Boolean).join(' ')) || 'Resultado';
    if (mp) {
      o.rot = 'Pontos' + (qd ? ' ' + qd.replace(/,.*$/, '') : '');
      if (/,/.test(qd)) ps.unshift(qd.replace(/^[^,]*,\s*/, ''));
      if (mp[4]) ps = [mp[1] + ' ' + mp[2] + ' ponto' + (parseFloat(mp[2].replace(',', '.')) >= 2 ? 's' : '') + (ps.length ? ', ' + ps.shift() : '')].concat(ps);
    }
    o.texto = ps.map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return up(x).replace(/\.?\s*$/, '.'); }).join(' ');
    o.cor = o.rel > 0 ? 'up' : o.rel < 0 ? 'dn' : 'eq';
    // "US$ 1,872 bilhão" cabe grande como "US$ 1,872 bi"
    ['atual', 'projecao', 'anterior'].forEach(function (k) { o[k] = o[k].replace(/\s?trilh(ão|ões)/i, ' tri').replace(/\s?bilh(ão|ões)/i, ' bi').replace(/\s?milh(ão|ões)/i, ' mi').replace(/\s+%/, '%'); });
    return o;
  }
  // 09/12 (Diego, post de referência): o resultado mostra o número decisivo grande, uma linha de apoio e a fonte.
  // Tira o número da própria frase da rotina: faixa ("4,00% a 4,25%") ou valor único ("10,50%").
  function destaqueDoResultado(frase, titulo) {
    // 26/12: a frase do Focus é projeção do mercado; "sobe" e "Selic" nela viravam "Copom sobe a Selic para 5,38%" (que era a inflação)
    if (/focus/i.test(titulo || '')) return null;
    var t = String(frase || ''), m = /(\d+(?:,\d+)?%)\s*(?:a|e|-)\s*(\d+(?:,\d+)?%)/.exec(t) || /(\d+(?:,\d+)?%)/.exec(t); if (!m) return null;
    var faixa = !!m[2], antes = t.slice(0, m.index).replace(/[,;:\s]*(para|em|a|de)?\s*$/i, '').trim(), depois = t.slice(m.index + m[0].length).replace(/^[\s,.;:]+/, '').trim();
    var juros = /juro|fed|copom|selic|taxa/i.test((titulo || '') + ' ' + t), selic = /copom|selic/i.test((titulo || '') + ' ' + t);
    antes = antes.replace(/^(a\s+)?(taxa\s+)?selic\s+/i, '').trim(); depois = depois.replace(/^ao\s+ano\b[\s,.;:]*/i, '').trim();
    // 13/12 (Diego): "o texto correto não é mantida, é Copom mantém" e, nos EUA, "Decisão do Fed", em letra maior
    var acao = /mant(id|ém|eve|em)/i.test(antes + ' ' + t) ? 'mantém' : /\b(alta|sob|subi|elev)/i.test(antes) ? 'sobe' : /\b(corte|cort|reduz|baix|queda)/i.test(antes) ? 'corta' : '';
    var rot;
    if (selic) {
      rot = acao === 'sobe' ? 'Copom sobe a Selic para' : acao === 'corta' ? 'Copom corta a Selic para' : acao === 'mantém' ? 'Copom mantém a Selic em' : 'Selic em';
      if (acao === 'mantém') antes = antes.replace(/^(foi\s+)?mantid[ao]s?\b[\s,]*/i, '').trim();
    } else if (/fed|fomc/i.test((titulo || '') + ' ' + t)) {
      rot = 'Decisão do Fed';
      if (acao === 'mantém' && /^(os\s+)?(juros\s+)?(foram\s+)?mantid[ao]s?$/i.test(antes)) antes = 'Juros mantidos';
      else if (!antes) antes = faixa ? 'Juros entre' : 'Juros em';
    } else rot = faixa ? (juros ? 'Juros entre' : 'Entre') : (juros ? 'Juros em' : '');
    return { rot: rot, num: faixa ? m[1] + (selic || rot === 'Decisão do Fed' ? ' a ' : ' e ') + m[2] : m[1], grande: !!(selic || rot === 'Decisão do Fed'),
      apoio: antes ? antes.charAt(0).toUpperCase() + antes.slice(1) : '', resto: depois ? depois.charAt(0).toUpperCase() + depois.slice(1).replace(/\.?\s*$/, '.') : '' };
  }
  function blocosDestaque(dq, fonte) {
    return [{ t: 'destaque', rot: dq.rot, num: dq.num, apoio: dq.apoio, resto: dq.resto, fonte: fonte || '', grande: !!dq.grande }];
  }
  function htmlDestaque(dq, cls) {
    return '<span class="' + cls + '">' + (dq.rot ? '<small' + (dq.grande ? ' class="dq-grande"' : '') + '>' + esc(dq.rot) + '</small>' : '') + '<strong>' + esc(dq.num) + '</strong>' + (dq.apoio ? '<em>' + esc(dq.apoio) + '</em>' : '') + '</span>';
  }
  function fatoForte(x) {
    var s = x.d.serie || [], fs = fatosDoDia(x.d).filter(function (f) { return !f.textoId || f.frase; });
    if (!fs.length) return null;
    var dec = fs.filter(function (f) { var e = (x.d.linhaDoTempo || []).filter(function (y) { return y.id === f.id; })[0]; return e && e.decisivo; })[0];
    if (dec || !s.length) return dec || fs[fs.length - 1];
    var mov = function (f) { var t = new Date(f.em).getTime(); return Math.abs(valorEm(s, new Date(t + 30 * 60000).toISOString()) - valorEm(s, new Date(t - 5 * 60000).toISOString())); };
    return fs.slice().sort(function (p, q) { return mov(q) - mov(p); })[0];
  }
  // 14/12 (Diego): banco de imagens por tipo de card, escolhido por ele (app/imagens/banco/<tipo>/NN.jpg), com as cores
  // suavizadas. Antes a foto vinha de um robô que buscava por palavra na Agência Brasil e trazia fotos sem relação com o
  // card (Interpol num "Por que o dólar caiu"). Agora cada tipo tem a sua família de fotos, e o usuário reconhece o assunto.
  var BANCO = { expectativa: 3, destaque: 6, 'nova-york': 5, china: 5, subiu: 6, caiu: 6, fechamento: 5, copom: 5, fed: 10, 'dado-brasil': 5, 'dado-eua': 5, 'dado-china': 5, payroll: 5, cpi: 4 };
  var BANCO_BR = ['copom', 'dado-brasil'];
  function urlBanco(t, ix) { return 'imagens/banco/' + t + '/' + (ix < 9 ? '0' : '') + (ix + 1) + '.jpg'; }
  function tipoDaFoto(ft) { var m = ft && /imagens\/banco\/([\w-]+)\//.exec(ft.url || ''); return m ? m[1] : ''; }
  // cada chave fica com a sua foto; a próxima chave do mesmo tipo pega uma que ainda não saiu (só repete depois de usar todas)
  var B_DE = {}, B_ORDEM = {};
  function fotoBanco(tipo, chave, usadas) {
    if (!BANCO[tipo]) tipo = 'destaque';
    var k = tipo + '|' + String(chave || ''), n = BANCO[tipo], ix = B_DE[k], ord = B_ORDEM[tipo] || (B_ORDEM[tipo] = []);
    if (ix == null) {
      var h = 0; for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
      var rec = ord.slice(-(n - 1)), us = usadas || []; ix = h % n;
      for (var m = 0; m < n && (rec.indexOf(ix) >= 0 || us.indexOf(urlBanco(tipo, ix)) >= 0); m++) ix = (ix + 1) % n;
      B_DE[k] = ix; ord.push(ix);
    }
    return { url: urlBanco(tipo, ix), credito: '' };
  }
  // 13/12 (Diego: "fala dos EUA e tem imagem de uma nota de real"): assunto dos EUA nunca sai com foto do Brasil.
  var RX_US = /\beua\b|estados unidos|american[oa]s?\b|\bfed\b|fomc|federal reserve|payroll|powell|treasur|\bcpi\b|\bpce\b|\bjolts\b|nova york|wall street|\bs&p\b|nasdaq|dow jones|casa branca|trump/i;
  var RX_BR = /copom|selic|ipca|\bigp|\bbc\b|banco central do brasil|galípolo|haddad|ibovespa|\bptax\b|tesouro nacional|\bibge\b|caged|brasil(?!eiro em)/i;
  var RX_CN = /\bchina\b|chin[eê]s|chinesa|pequim|xangai|\byuan\b|xi jinping/i;
  var RX_FORA = /zona do euro|\beuro(peu|peia|pa)\b|\bBCE\b|jap[ãa]o|reino unido|argentina/i;
  function paisDoAssunto(txt) { var t = String(txt || ''), u = RX_US.test(t), b = RX_BR.test(t); return u && !b ? 'US' : b && !u ? 'BR' : ''; }
  // notícia ou fato do dia: Nova York para assunto dos EUA, China para assunto chinês, senão a mesa de trabalho
  function tipoDoFato(txt, pais) {
    var p = /^(US|BR|CN)$/.test(pais || '') ? pais : paisDoAssunto(txt); // 'MUNDO' e outros: pelo assunto
    return p === 'CN' || (RX_CN.test(txt || '') && p !== 'US' && p !== 'BR') ? 'china' : p === 'US' ? 'nova-york' : 'destaque';
  }
  // resultado de dado e decisão de juros: o tipo do dado manda; sem tipo, o país
  function tipoDoDado(txt, pais) {
    var t = String(txt || ''), p = /^(US|BR|CN)$/.test(pais || '') ? pais : paisDoAssunto(t);
    if (/copom|selic/i.test(t)) return 'copom';
    if (/\bfed\b|fomc|federal reserve|juros nos eua/i.test(t)) return 'fed';
    if (/payroll|criação de vagas|emprego.*eua|desemprego.*eua/i.test(t)) return 'payroll';
    if (/\bcpi\b|\bpce\b|infla[çc][ãa]o (nos|dos) eua/i.test(t)) return 'cpi';
    if (p === 'CN' || RX_CN.test(t)) return 'dado-china';
    // 21/12 (Diego): confiança na zona do euro saiu com o prédio do Banco Central do Brasil. Dado de outra região usa a mesa
    if (RX_FORA.test(t) || /^(EU|MUNDO|JP|GB|AR)$/.test(pais || '')) return 'destaque';
    return p === 'US' ? 'dado-eua' : 'dado-brasil';
  }
  // foto certa para o assunto, quando o banco tem uma: o porto para o comércio do Brasil, o mapa-múndi para a zona do euro
  function fotoDoAssunto(txt, pais) {
    var t = String(txt || '');
    if (RX_FORA.test(t) || pais === 'EU') return { url: urlBanco('destaque', 1), credito: '' };
    if (/balan[çc]a comercial/i.test(t) && !RX_US.test(t) && !RX_CN.test(t)) return { url: urlBanco('dado-brasil', 3), credito: '' };
    return null;
  }
  // texto do Diego: expectativa e fechamento têm foto própria; os outros seguem o assunto
  function tipoDoTexto(t) {
    var tt = String((t && t.tipo) || '') + ' ' + String((t && t.titulo) || '') + ' ' + String((t && t.id) || '');
    if (/expectativa/i.test(tt)) return 'expectativa';
    if (/fechamento/i.test(tt)) return 'fechamento';
    return tipoDoFato(semEmoji(String((t && t.titulo) || '') + ' ' + String((t && t.texto) || '').slice(0, 300)));
  }
  function fotoDoDia(x, f) {
    var e = (x.d.linhaDoTempo || []).concat(x.d.agenda || []).filter(function (y) { return y && y.id === f.id; })[0];
    return fotoBanco(tipoDoFato(semEmoji(f.titulo || ''), (e && e.pais) || ''), x.data + ':' + f.id);
  }
  // sem foto do tipo: a do país (dado do Brasil ou dos EUA), ou a da mesa de trabalho
  function fotoReserva(chave, pais) { return fotoBanco(pais === 'US' ? 'dado-eua' : pais === 'BR' ? 'dado-brasil' : 'destaque', chave); }
  // última conferência antes da imagem: assunto dos EUA nunca sai com foto do Brasil (Banco Central, reais)
  function acertarFotoPais(info) {
    if (!info) return;
    var bl = (info.blocos || []).map(function (b) { return [b.x, b.k, b.rot].join(' '); }).join(' ');
    var pais = paisDoAssunto([info.manchete, info.rotulo].join(' ')) || paisDoAssunto([info.manchete, info.texto, bl].join(' '));
    if (pais === 'US' && BANCO_BR.indexOf(tipoDaFoto(info.foto)) >= 0) info.foto = fotoBanco('dado-eua', (info.data || '') + ':' + (info.manchete || ''));
  }
  // 17/12 (Diego): faixas "Dólar em alta / em baixa / de lado" (Franklin + gráfico de velas, 1600 x 418)
  // Diego (17/12): a faixa segue o que o texto diz. "De lado" só quando o título fala de dólar de lado; "subiu" é
  // Dólar em alta e "caiu" é Dólar em baixa, mesmo com variação pequena. Sem nada disso no título, vale o sinal.
  function fotoFaixa(t, sg) {
    var tt = semEmoji(String((t && t.titulo) || '')).toLowerCase();
    var q = /de lado|lateral|est[áa]vel/.test(tt) ? 'lado' : /\bsub(iu|indo|e)\b|\balta\b|avan[çc]/.test(tt) ? 'alta' : /\bca(iu|indo|i)\b|\bqueda\b|\bbaixa\b|recu/.test(tt) ? 'baixa' : sg === 'up' ? 'alta' : sg === 'dn' ? 'baixa' : 'lado';
    return { url: 'imagens/faixas/dolar-' + q + '.jpg', credito: '', faixa: true };
  }
  function fotoDoResultado(chave, pais, usadas, txt) { return fotoDoAssunto(txt, pais) || fotoBanco(tipoDoDado(txt, pais), chave, usadas); }
  function fotoDoDado(x, f) {
    var ev = (x.d.agenda || []).filter(function (e) { return e.id === f.id; })[0];
    return fotoDoAssunto(f.titulo, ev && ev.pais) || fotoBanco(tipoDoDado(((ev && ev.tipo) || '') + ' ' + semEmoji(f.titulo || ''), (ev && ev.pais) || ''), x.data + ':' + f.id);
  }
  // foto de uma linha da Mesa (tx:data:id ou ft:data:id), pelo tipo do texto ou do fato
  function fotoDaChave(chave) {
    var pz = String(chave).split(':'), tipo = pz[0], data = pz[1], id = pz.slice(2).join(':');
    if (tipo === 'tx') { var t = textosDoDia(data).filter(function (y) { return String(y.id) === id; })[0]; return (t && /^(dado|expectativa-dado)$/.test(t.tipo) && fotoDoAssunto(t.titulo)) || fotoBanco(t ? tipoDoTexto(t) : 'destaque', chave); }
    var x = diaDaChave(data); if (!x && estado.dados && data === hojeData(estado.dados)) x = { data: data, d: estado.dados };
    var f = x && fatosDoDia(x.d).filter(function (y) { return y.id === id; })[0]; if (!f) return fotoBanco('destaque', chave);
    return f.agenda ? fotoDoDado(x, f) : fotoDoDia(x, f);
  }
  function ddmm(data) { return data.slice(8, 10) + '/' + data.slice(5, 7); }
  // gráfico pequeno do card: linha fina, fechamento de ontem tracejado, ponto final com o valor, 9h e 17h embaixo
  function miniLinha(s, ant, ref) {
    if (s.length < 2) return '';
    var vs = s.map(function (p) { return p.valor; }), mn = Math.min.apply(null, vs.concat(ant ? [ant] : [])), mx = Math.max.apply(null, vs.concat(ant ? [ant] : []));
    var dv = (mx - mn) || 0.01; mn -= dv * 0.12; mx += dv * 0.12; dv = mx - mn;
    var t0 = new Date(s[0].em).getTime(), t1 = new Date(s[s.length - 1].em).getTime(), dt = Math.max(1, t1 - t0);
    var X = function (p) { return (new Date(p.em).getTime() - t0) / dt * 100; }, Y = function (v) { return (1 - (v - mn) / dv) * 100; };
    var pts = s.map(function (p) { return X(p).toFixed(2) + ',' + Y(p.valor).toFixed(2); });
    var ult = s[s.length - 1], yu = Y(ult.valor), ya = ant ? Y(ant) : null;
    return '<span class="ml-area">' +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        (ant ? '<line x1="0" x2="100" y1="' + ya.toFixed(2) + '" y2="' + ya.toFixed(2) + '" class="ml-ontem" vector-effect="non-scaling-stroke"/>' : '') +
        '<polygon points="0,100 ' + pts.join(' ') + ' 100,100" class="ml-fundo"/>' +
        '<polyline points="' + pts.join(' ') + '" class="ml-linha" vector-effect="non-scaling-stroke"/></svg>' +
      '<i class="ml-ponto" style="top:' + yu.toFixed(1) + '%"></i>' +
      '</span><span class="ml-eixo"><span>' + (ant ? '<i></i>' + (ref || 'ontem') + ' ' + F.num(ant, 3) : horaDe(s[0].em)) + '</span><span>' + horaDe(ult.em) + ' · <span class="ml-v">' + F.num(ult.valor, 3) + '</span></span></span>';
  }
  // 07/12 (Diego): assinatura dos cards aprovados da Agenda e envio do cartão como imagem (seta do Instagram)
  var CARTOES = [];
  var I_VIDEO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/></svg>';
  var I_ENVIAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3 9.6 10.6M21.5 3l-7 18.3-3.3-8.1L3 9.9z"/></svg>';
  var SELO_V = '<svg class="mc-verif" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4F86C6" d="M12 1.6l2.5 1.8 3.1-.1 1 2.9 2.5 1.8-.9 3 .9 3-2.5 1.8-1 2.9-3.1-.1L12 22.4l-2.5-1.8-3.1.1-1-2.9-2.5-1.8.9-3-.9-3 2.5-1.8 1-2.9 3.1.1z"/><path d="M7.6 12.2l3 3 5.8-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // 13/12 (Diego): os cards da Mesa assinam como a Mesa de Câmbio (marca pequena + @ com o verificado, como no Instagram),
  // não mais com a foto e o nome do Diego. O cartão "Falar com a Mesa" continua com o nome dele.
  var ASSINATURA = '<span class="mc-ass"><span class="mc-ass-f mc-ass-m"><img src="imagens/marca-mesa-perfil.png" alt="" width="34" height="34"><i></i></span><b>mesadecambio_</b>' + SELO_V + '</span>';
  // toque na seta: monta a imagem do cartão e abre a folha com a prévia; "Enviar" chama o compartilhar do celular
  // dentro do próprio toque (o iPhone só abre o compartilhar com toque recente)
  var cartaoPronto = null;
  // 07/12 (Diego): texto do Diego (Linha do tempo) vira cartão para enviar, como os cartões da Mesa.
  // O texto vem no formato do WhatsApp: *Título*, "• *Rótulo:* valor", "*Em uma frase:* ...", _assinatura_.
  // 10/12 (Diego: texto pequeno e mal distribuído): o parágrafo guarda os trechos em negrito (*assim*) para a imagem destacar
  function partesDe(l) {
    var out = [];
    String(l).replace(/_/g, '').split(/(\*[^*]+\*)/).forEach(function (pd) {
      if (!pd) return; var b = /^\*.*\*$/.test(pd), t = semEmoji(pd.replace(/\*/g, ''));
      if (t.trim()) out.push({ t: t, b: b });
    });
    if (out.length) { var a = out[0]; a.t = a.t.replace(/^\s+/, ''); a.t = a.t.charAt(0).toUpperCase() + a.t.slice(1); }
    return out;
  }
  function blocosDoTexto(txt) {
    var out = [], ls = String(txt || '').replace(/\r/g, '').split('\n'), lim = function (x) { return semEmoji(String(x).replace(/[*_]/g, '')).trim(); };
    ls.forEach(function (l, i) {
      l = l.trim(); if (!l) return;
      if (/^_.*_$/.test(l)) return; // assinatura do rodapé
      if (i === 0 && /^\*[^*]+\*$/.test(l)) return; // título em maiúsculas (já vai na manchete)
      var ult = out[out.length - 1], m;
      if ((m = /^[•\-]\s*\*([^*]+?):?\*:?\s*(.+)$/.exec(l))) {
        var k = lim(m[1]).replace(/:$/, ''), v = lim(m[2]).replace(/\s*[▲▼]\s*$/, ''), pm = /\(([+-]?\s?[\d.,]+%)\)/.exec(v);
        // 12/12 (Diego): "Juros EUA 10 anos: em queda ▼" é linha da tabela (sem número), não título solto
        var soSentido = v.length <= 24 && /^(em\s+)?(leve\s+|forte\s+)?(alta|queda|est[áa]vel|subindo|caindo|sem dire[çc][ãa]o)\b/i.test(v) && (!/\d/.test(v) || /[▲▼]/.test(m[2])); // "PIB de 2026: alta de 1,7%, ante 1,8%" é número, não o sentido de um termômetro
        if ((v.length <= 42 && /\d/.test(v)) || soSentido) {
          var an = /\(anterior:?\s*([^)]+)\)/i.exec(v);
          var it = { k: k, v: v.replace(/\s*\(anterior:?[^)]*\)/i, '').replace(/\s*\([^)]*%\)/, '').trim() };
          if (an) it.ant = an[1].trim();
          if (soSentido) { it.v = it.v.charAt(0).toUpperCase() + it.v.slice(1); it.sg = /▲/.test(m[2]) || /alta|subindo/i.test(v) ? 'up' : /▼/.test(m[2]) || /queda|caindo/i.test(v) ? 'dn' : 'eq'; it.so = true; }
          if (pm) { it.pct = pm[1].replace(/^[+-]\s?/, ''); it.sg = /^-/.test(pm[1]) ? 'dn' : /^\+/.test(pm[1]) ? 'up' : (/▲/.test(m[2]) ? 'up' : /▼/.test(m[2]) ? 'dn' : 'eq'); if (/▼/.test(m[2])) it.sg = 'dn'; if (/▲/.test(m[2])) it.sg = 'up'; }
          if (ult && ult.t === 'linhas') ult.itens.push(it); else out.push({ t: 'linhas', itens: [it] });
        } else { v = v.charAt(0).toUpperCase() + v.slice(1); if (ult && ult.t === 'lista') ult.itens.push({ k: k, x: v }); else out.push({ t: 'lista', itens: [{ k: k, x: v }] }); }
        return;
      }
      if ((m = /^[•\-]\s*(.+)$/.exec(l))) { if (ult && ult.t === 'lista') ult.itens.push({ x: lim(m[1]) }); else out.push({ t: 'lista', itens: [{ x: lim(m[1]) }] }); return; }
      if ((m = /^\*em uma frase:?\*:?\s*(.+)$/i.exec(l))) { var f = lim(m[1]); out.push({ t: 'frase', x: f.charAt(0).toUpperCase() + f.slice(1) }); return; }
      // 21/12: "*Hoje:* 10h30 atividade nos EUA | 12h confiança" vira lista com o horário à esquerda
      if ((m = /^\*([^*]{1,24}?):?\*:?\s*(\d{1,2}h\d{0,2}\s.+\|.+)$/.exec(l))) {
        var hs = m[2].split(/\s*\|\s*/).map(function (q) { return /^(\d{1,2}h\d{0,2})\s+(.+)$/.exec(lim(q)) || (lim(q) ? [0, 'Hoje', lim(q)] : null); });
        if (hs.every(Boolean)) { out.push({ t: 'titulo', x: lim(m[1]).replace(/:$/, '') }); out.push({ t: 'lista', agenda: true, itens: hs.map(function (q) { return { k: q[1], x: q[2] }; }) }); return; }
      }
      // e "*8h25 → Boletim Focus*" embaixo de "Destaque do dia" também, com a explicação da linha de baixo junto
      if ((m = /^\*(\d{1,2}h\d{0,2})\s*(?:→|->|·|-)\s*([^*]+)\*$/.exec(l))) { out.push({ t: 'lista', agenda: true, dest: true, itens: [{ k: m[1], x: lim(m[2]) }] }); return; }
      if (ult && ult.dest && !/^[*•]/.test(l)) { ult.itens[0].x += '. ' + lim(l); ult.dest = false; return; }
      if ((m = /^\*([^*]+?):?\*:?\s*(.+)$/.exec(l))) { var px = lim(m[2]).replace(/^[.:;,\s]+/, ''); out.push({ t: 'p', k: lim(m[1]).replace(/:$/, ''), x: px.charAt(0).toUpperCase() + px.slice(1), partes: partesDe(l) }); return; }
      if (/^\*[^*]+\*$/.test(l)) { out.push({ t: 'titulo', x: lim(l) }); return; }
      out.push({ t: 'p', x: lim(l), partes: partesDe(l) });
    });
    return out;
  }
  // 09/12 (Diego: "o mais importante era o resultado"): texto da rotina "Resultado - Copom/Juros nos EUA" vira cartão de
  // resultado: número grande, apoio em azul, uma linha curta, fonte e foto própria. A leitura longa fica só na tela aberta.
  function resultadoDoTexto(t, data) {
    if (!t || !/^\s*resultado\b/i.test(t.titulo || '')) return null;
    var tit = String(t.titulo || ''), br = /copom|selic|brasil/i.test(tit + ' ' + (t.texto || '').slice(0, 200)), eua = /fed|fomc|eua/i.test(tit);
    if (!br && !eua) return null;
    var limpa = function (x) { return String(x || '').replace(/[*_]/g, '').replace(/[▲▼]/g, '').replace(/\s+/g, ' ').trim(); };
    var bal = String(t.texto || '').split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return /^[•\-]/.test(l); }).map(function (l) { return limpa(l.replace(/^[•\-]\s*/, '')); });
    var i0 = -1; bal.forEach(function (b, i) { if (i0 < 0 && /\d%/.test(b) && /selic|juros|taxa/i.test(b.split(':')[0])) i0 = i; });
    if (i0 < 0) return null;
    var b0 = bal[i0], val = b0.indexOf(':') >= 0 ? b0.slice(b0.indexOf(':') + 1).trim() : b0, par = '';
    val = val.replace(/\(([^)]*)\)/, function (m, c) { par = c.trim(); return ''; }).trim();
    var dq = destaqueDoResultado(val, br ? 'Selic Copom' : 'Juros Fed'); if (!dq) return null;
    if (par && /^juros (entre|em)$/i.test(dq.apoio)) dq.apoio = ''; // 28/12: saía "Juros entre, alta de 0,25 ponto"
    dq.apoio = [dq.apoio, par].filter(Boolean).join(', '); dq.apoio = dq.apoio.charAt(0).toUpperCase() + dq.apoio.slice(1);
    var curtas = bal.filter(function (b, i) { return i !== i0; }).map(function (b) { return b.split(/\.\s/)[0].replace(/\.$/, ''); }).filter(function (u) { return u.length <= 60; }).slice(0, 2);
    dq.resto = curtas.length ? curtas.join('. ') + '.' : '';
    var x = diaDaChave(data), ev = x && (x.d.agenda || []).filter(function (e) { return e.tipo === (br ? 'copom' : 'fed'); })[0];
    var titulo = ev ? ev.titulo : (br ? 'Decisão de juros no Brasil (Copom)' : 'Decisão de juros nos EUA (Fed)');
    var cart = CARTOES.filter(function (c) { return c.manchete === titulo && c.foto; })[0];
    return { dq: dq, titulo: titulo, fonte: (ev && ev.fonte) || (br ? 'Banco Central' : 'Federal Reserve'), pais: br ? 'BR' : 'US',
      foto: cart ? cart.foto : fotoDoResultado(data + ':' + (ev ? ev.id : 'tx'), br ? 'BR' : 'US', CARTOES.map(function (c) { return c.foto && c.foto.url; }), br ? 'Copom' : 'Fed') };
  }
  // 10/12 (Diego: "hierarquia da informação"): texto do Diego com resultado de dado numérico (inflação, payroll, PIB...)
  // vira o cartão de resultado da Agenda: número grande, selo (em linha/acima/abaixo), projeção e anterior, o texto e a fonte.
  function numeroDoTexto(t, data, hora) {
    if (!t || !(t.tipo === 'dado' || /resultado/i.test(String(t.texto || '').split('\n')[0]))) return null;
    var lim = function (x) { return semEmoji(String(x || '').replace(/[*_]/g, '')).replace(/[▲▼]/g, '').replace(/\s+/g, ' ').trim(); };
    var ls = String(t.texto || '').split('\n').map(function (l) { return l.trim(); }), bal = [], leitura = '';
    ls.forEach(function (l) {
      var m;
      if ((m = /^[•\-]\s*(.+)$/.exec(l))) bal.push(lim(m[1]));
      else if ((m = /^\*leitura:?\*:?\s*(.+)$/i.exec(l))) { leitura = lim(m[1]); leitura = leitura.charAt(0).toUpperCase() + leitura.slice(1); }
    });
    var RX = /^([^:]+):\s*([+-]?\d+(?:,\d+)?%?(?:\s(?:mil|milh(?:ão|ões))\s(?:vagas|pedidos))?)\s*(?:\(([^)]*)\))?\s*(.*)$/, b0 = bal.length && RX.exec(bal[0]); if (!b0) return null;
    // 28/12: "-6 mil vagas (esperado: +90 mil)" também é o número grande; "vagas" vira o nome dele
    var un = /^(.*?)\s(vagas|pedidos)$/.exec(b0[2]) || [b0[2], b0[2], ''], atual = un[1].replace(/^-/, '−'), par = b0[3] || '', proj = (/(?:esperado|projeção|consenso):?\s*([^;)]+?)(?:;|$)/i.exec(par) || [])[1], ant = (/anterior:?\s*([^;)]+?)(?:;|$)/i.exec(par) || [])[1];
    if (!proj && !ant) return null;
    var num = function (v) { var m = /[+−-]?\d+(?:,\d+)?/.exec(v || ''); return m ? +m[0].replace('−', '-').replace(',', '.') * (/milh/.test(v) ? 1000 : 1) : null; };
    var a = num(atual), e = num(proj), selo = '', cor = 'eq';
    if (proj && a != null && e != null) { if (/em linha/i.test(b0[4]) || Math.abs(a - e) < 1e-9) selo = 'Em linha com o esperado'; else if (a > e) { selo = 'Acima do esperado'; cor = 'up'; } else { selo = 'Abaixo do esperado'; cor = 'dn'; } }
    var outros = bal.slice(1, un[2] ? 4 : 3).map(function (b) { var m = RX.exec(b), es = un[2] && m && /esperado:?\s*([^;)]+)/i.exec(m[3] || ''); return m ? m[1].trim() + ': ' + m[2] + (es ? ' (esperado ' + es[1].trim() + ')' : '') + (/em linha/i.test(m[4]) ? ', em linha' : '') : b.split(/\.\s/)[0]; });
    var texto = [outros.length ? outros.join('. ') + '.' : '', leitura].filter(Boolean).join(' ');
    var x = diaDaChave(data), pal = lim(t.titulo).split(/\s+/).slice(0, 2).join(' ').toLowerCase();
    var pT = paisDoTexto(t.titulo), ev = x && (eventoDoTexto(t, x.d.agenda) || (x.d.agenda || []).filter(function (v) { var pv = paisDoEvento(v); return pal && semEmoji(v.titulo || '').toLowerCase().indexOf(pal) === 0 && (!pT || !pv || pT === pv); })[0]);
    var eua = /\beua\b|payroll|fed/i.test(t.titulo + ' ' + (ev ? ev.titulo : '')), pais = ev ? ev.pais : eua ? 'US' : 'BR';
    var cart = ev && CARTOES.filter(function (c) { return c.manchete === ev.titulo && c.foto; })[0];
    var fonte = ev && ((ev.resultado && ev.resultado.fonte) || ev.fonte);
    var rotA = /12 meses/i.test(b0[1]) ? 'Variação em 12 meses. ' : '';
    return { tipo: 'dado', data: data, sub: 'Resultado do dado', rotulo: diaLongo(data) + '  ·  ' + (ev ? horaDe(ev.em) : hora) + '  ·  Dado  ·  ' + (pais === 'US' ? 'EUA' : PAIS[pais] || 'Brasil'),
      manchete: lim(t.titulo).replace(/\s*·\s*resultado\s*$/i, '').replace(/^\s*resultado\s*·\s*/i, '').replace(/\s*·\s*/, ' em ').replace(/\s+-\s+\d{1,2}h\d{0,2}$/, ''), rotAtual: un[2] ? un[2].charAt(0).toUpperCase() + un[2].slice(1) : '', atual: atual, cor: cor, selo: selo, projecao: proj ? proj.trim() : '', anterior: ant ? ant.trim() : '', texto: texto,
      fonte: fonte ? fonte + ', ' + data.slice(8, 10) + '/' + data.slice(5, 7) + '/' + data.slice(0, 4) + '. ' + rotA + (proj ? 'Projeção: consenso de mercado.' : '') : '',
      foto: cart ? cart.foto : fotoDoResultado(data + ':tx:' + t.id, pais, CARTOES.map(function (c) { return c.foto && c.foto.url; }), semEmoji(t.titulo || '') + ' ' + (ev ? ev.titulo : '')) };
  }
  // 10/12 (Diego: "um dado forte como uma alta de 1,4% deveria ter o mesmo peso"): "Por que o dólar subiu/caiu"
  // segue a hierarquia do cartão da Agenda: a variação do dólar grande no topo (alta vermelha, queda verde) com o selo
  // na faixa do $pot (até 0,30% de lado, até 0,70% alta/queda, acima disso forte), cotação e fechamento de ontem
  // lado a lado, e só depois os motivos. A linha "Dólar agora" sai do texto (já está no topo).
  var RX_AGORA = /^\*?d[óo]lar (?:agora|no dia|hoje):?\*?:?\s*([+\-−]?\s?\d+(?:[.,]\d+)?)\s*%\s*([▲▼])?/i;
  function motivoDoTexto(t, data, hora) {
    if (!t || !(t.tipo === 'alerta-motivo' || /^\s*por que o d[óo]lar\b/i.test(t.titulo || ''))) return null;
    var ls = String(t.texto || '').replace(/\r/g, '').split('\n'), pct = null, em = t.publicadoEm || t.criadoEm || t.em;
    var resto = ls.filter(function (l) {
      var m = RX_AGORA.exec(l.trim()); if (!m || pct != null) return true;
      pct = +m[1].replace(/[−\s]/g, function (c) { return c === '−' ? '-' : ''; }).replace(',', '.');
      if (m[2] === '▼' && pct > 0) pct = -pct; return false;
    }).join('\n').replace(/^\s*\*por que o d[óo]lar[^*\n]*\*\s*\n/i, '');
    var x = diaDaChave(data), s = (x && x.d.serie) || [], c = (x && x.d.cotacao) || {}, ant = c.fechamentoAnterior, cot = null;
    // cotação na hora do texto só se a linha do dia tem ponto perto (até 15 min); senão fica só o fechamento de ontem
    if (em && s.length) { var te = new Date(em).getTime(), perto = s.some(function (q) { return Math.abs(new Date(q.em).getTime() - te) <= 15 * 60000; }); if (perto) cot = valorEm(s, em); }
    if (pct == null && cot != null && ant) pct = (cot / ant - 1) * 100;
    if (pct == null || !isFinite(pct)) return null;
    return montarDolar(t, data, hora, pct, cot != null ? 'R$ ' + F.num(cot, 3) : '', 'Cotação', ant, resto, null, 'Dólar às ' + hora);
  }
  // 17/12 (Diego, TestFlight): na tela, alta e queda do dólar com triângulo (▲ 0,41%), como no resto do app
  function triVar(num, cor) { return (cor === 'up' ? '▲ ' : cor === 'dn' ? '▼ ' : '') + String(num).replace(/^[+−-]\s?/, ''); }
  // peça comum: variação grande + selo, duas colunas (cotação | ontem) e o resto do texto embaixo
  function montarDolar(t, data, hora, pct, cotTxt, rotCot, ant, resto, manchete, rotNum) {
    var a = Math.abs(pct), sg = a < 0.005 ? 'eq' : pct > 0 ? 'up' : 'dn';
    // 13/12 (auditoria): selo pela mesma regra do $pot (L.faixa, sem ruído de conta) e número com as casas que
    // mostram o lado certo do limite (0,704% era escrito "0,7%" com o selo "Alta forte")
    var fx = L.faixa(pct), selo = fx === 'lateral' ? 'Andando de lado' : fx === 'alta' ? 'Alta' : fx === 'queda' ? 'Queda' : fx === 'altaf' ? 'Alta forte' : 'Queda forte';
    var p2 = F.pctLimite(a).replace('%', ''), num = (sg === 'up' ? '+' : sg === 'dn' ? '−' : '') + (/,\d0$/.test(p2) ? p2.slice(0, -1) : p2) + '%';
    return { tipo: 'motivo', data: data, sub: 'Do Diego', rotulo: diaLongo(data) + '  ·  ' + hora + '  ·  do Diego',
      manchete: manchete || semEmoji(t.titulo || '').replace(/\s+-\s+\d{1,2}(h\d{0,2}|\/\d{1,2})$/, ''), rotNum: rotNum, num: num, cor: sg, selo: selo,
      cotacao: cotTxt || '', rotCot: rotCot || 'Cotação', ontem: ant ? 'R$ ' + F.num(ant, 3) : '', blocos: resto ? blocosDoTexto(resto) : [], texto: resto || '',
      // 14/12 (Diego): touro no "Por que o dólar subiu", urso no "caiu", foto própria no fechamento
      // 17/12 (Diego): o "Por que o dólar subiu/caiu" leva a faixa do Franklin pela faixa do $pot (Dólar em alta,
      // em baixa ou de lado), no card do topo da Mesa e na imagem de compartilhar; o fechamento segue com a foto própria
      foto: rotCot === 'Fechou em' ? fotoBanco('fechamento', 'tx:' + data + ':' + t.id) : fotoFaixa(t, sg) };
  }
  var pctDe = function (v, seta) { var p = +String(v).replace(/[−–]/g, '-').replace(/\s/g, '').replace(',', '.'); if (seta === '▼' && p > 0) p = -p; return isFinite(p) ? p : null; };
  // 10/12 (Diego: "falta hierarquia no fechamento"): o dólar sai da lista e vai para o topo, grande; PTAX e Ibovespa ficam na lista
  function fechamentoDoTexto(t, data, hora) {
    if (!t || !(t.tipo === 'fechamento' || /^\s*fechamento do c[âa]mbio/i.test(t.titulo || ''))) return null;
    var pct = null, val = null;
    var resto = String(t.texto || '').replace(/\r/g, '').split('\n').filter(function (l) {
      var m = /^[•\-]\s*\*d[óo]lar(?: à vista)?:?\*:?\s*R\$\s*([\d.,]+)\s*\(([+\-−–]?\s?\d+(?:,\d+)?)%\)\s*([▲▼])?/i.exec(l.trim());
      if (!m || pct != null) return true;
      val = +m[1].replace(/\./g, '').replace(',', '.'); pct = pctDe(m[2], m[3]); return false;
    }).join('\n').replace(/^\s*\*fechamento do c[âa]mbio[^*\n]*\*\s*\n/i, '');
    if (pct == null) return null;
    var x = diaDaChave(data), c = (x && x.d.cotacao) || {}, ant = c.fechamentoAnterior;
    // 30/12: a cotação ao vivo troca o fechamentoAnterior pela base dela (5,678) e a tela dizia −0,07% de um preço que não dá essa conta.
    // Vale o fechamento que a Mesa publicou no dia anterior (5,680), o mesmo da variação do texto
    var fa = (x && x.d.fechamento) || {}, fu = (fa.itens || []).filter(function (i) { return i.id === 'usd'; })[0]; if (fu && fu.valor > 0 && fa.data < data) ant = fu.valor;
    return montarDolar(t, data, hora, pct, 'R$ ' + F.num(val, 3), 'Fechou em', ant, resto, null, 'Dólar no fechamento');
  }
  // 10/12 (Diego: "a imagem do dólar sobe também"): alerta curto da rotina ("🔺 USD/BRL +1,5%", "Dólar sobe 1,5% e vai a R$ 5,77")
  function alertaDoTexto(t, data, hora) {
    if (!t || t.tipo !== 'alerta') return null;
    var tit = semEmoji(t.titulo || ''), tx = String(t.texto || '').replace(/[*_]/g, '').trim();
    var m = /USD\/?BRL\s*([+\-−–]\s?\d+(?:,\d+)?)%/i.exec(tit) || /d[óo]lar\s+(?:sobe|sobre|avança|dispara)\s+(\d+(?:,\d+)?)%/i.exec(tx), pct;
    if (m) pct = pctDe(m[1]); else if ((m = /d[óo]lar\s+(?:cai|recua|despenca|derrete)\s+(\d+(?:,\d+)?)%/i.exec(tx))) pct = -pctDe(m[1]);
    if (pct == null) return null;
    if (/[▼🔻]/.test(t.titulo + tx) && pct > 0) pct = -pct;
    var mv = /R\$\s*([\d.,]+\d)/.exec(tx), cot = mv ? 'R$ ' + mv[1] : '';
    var man = tx.split('\n')[0].replace(/[▲▼]/g, '').replace(/\s*[+\-]?\d+(?:,\d+)?%/, '').replace(/\s+/g, ' ').trim();
    var x = diaDaChave(data), c = (x && x.d.cotacao) || {};
    return montarDolar(t, data, hora, pct, cot, 'Cotação', c.fechamentoAnterior, tx.split('\n').slice(1).join('\n').trim(), man || null, 'Dólar às ' + hora);
  }
  function dolarDoTexto(t, data, hora) { return motivoDoTexto(t, data, hora) || fechamentoDoTexto(t, data, hora) || alertaDoTexto(t, data, hora); }
  function htmlMotivo(mt) {
    return '<span class="fi-mot"><small>' + esc(mt.rotNum) + '</small><span class="fi-mot-l"><strong class="c-' + mt.cor + '">' + esc(triVar(mt.num, mt.cor)) + '</strong><i class="c-' + mt.cor + '">' + esc(mt.selo) + '</i></span>' +
      (mt.cotacao || mt.ontem ? '<span class="fi-mot-d">' + (mt.cotacao ? '<span><small>' + esc(mt.rotCot || 'Cotação') + '</small><b>' + esc(mt.cotacao) + '</b></span>' : '') + (mt.ontem ? '<span><small>Fechamento de ontem</small><b>' + esc(mt.ontem) + '</b></span>' : '') + '</span>' : '') + '</span>';
  }
  function infoDoResultadoTexto(rt, data, hora) {
    var x = diaDaChave(data), fc = x ? fechamentoDia(x) : {}, sg = sinal(fc.pct), hoje = estado.dados && data === hojeData(estado.dados);
    return { tipo: 'texto', data: data, sub: 'Resultado', rotulo: diaLongo(data) + '  ·  ' + hora + '  ·  Dado  ·  ' + (rt.pais === 'BR' ? 'Brasil' : 'EUA'),
      manchete: rt.titulo, blocos: blocosDestaque(rt.dq, rt.fonte), foto: rt.foto,
      peRot: fc.valor != null ? (hoje ? 'Dólar agora' : 'Dólar no dia') : '', peValor: fc.valor != null ? 'R$ ' + F.num(fc.valor, 3) : '', pePct: fc.pct != null ? F.pct(Math.abs(fc.pct)) : '', peSg: sg };
  }
  function infoDoTexto(id) {
    var d = estado.dados || {}, e = (d.linhaDoTempo || []).filter(function (x) { return x.id === id; })[0];
    if (!e) return null;
    var data = F.dataISO(e.em);
    var rtE = resultadoDoTexto(e, data); if (rtE) return infoDoResultadoTexto(rtE, data, horaDe(e.em));
    var nE = numeroDoTexto(e, data, horaDe(e.em)); if (nE) return nE;
    var mE = dolarDoTexto(e, data, horaDe(e.em)); if (mE) return mE;
    var rot = diaCurto(data).toUpperCase() + ' ' + MESES[+data.slice(5, 7) - 1].toUpperCase() + '  ·  ' + horaDe(e.em).toUpperCase() + '  ·  DO DIEGO';
    return { tipo: 'texto', data: data, sub: 'Do Diego', rotulo: rot, manchete: semEmoji(e.titulo || '').replace(/\s+-\s+\d{1,2}h\d{0,2}$/, ''), blocos: blocosDoTexto(e.texto),
      foto: fotoBanco(tipoDoTexto(e), 'tx:' + data + ':' + e.id) };
  }
  // cartão de uma linha da Mesa: tx:data:id (texto do Diego) ou ft:data:id (fato do dia)
  // o que o resultado quer dizer, em palavras (a mesma frase do cartão aberto do dado, só com fato e mecanismo)
  function fraseDaSurpresa(ev, n) { if (n.rel == null) return ''; try { return resultadoEmPalavras(ev, { num: n.atual, proj: '', selo: n.selo }, saberDe(ev.titulo)); } catch (e) { return ''; } }
  // 21/12: texto "Resultado · Balança comercial semanal" junta com o dado da agenda: o número grande, as outras linhas do
  // texto numa tabela, a leitura e o resto. Projeções (Focus) e juros têm o desenho próprio e não passam por aqui.
  // 22/12 (Diego: "nos stories os dados estão saindo sem hierarquia"): quando a frase da agenda não traz o número, ele sai da
  // tabela do próprio texto ("Dezembro: 92,2 pontos", "Novembro: 102,4 pontos", "Esperado: perto de 102 pontos").
  // Só vale quando a primeira linha é o resultado (mês, período, total, decisão) ou traz a comparação com o esperado; lista de
  // vários assuntos (Relatório do BC, ata) continua lista.
  function quadroDoTexto(blocos, titulo) {
    var ls = [], MES = /^(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)$/i;
    (blocos || []).forEach(function (b) { if (b.t === 'linhas' || b.t === 'lista') b.itens.forEach(function (it) { if (it.k) ls.push({ it: it, k: it.k.trim(), v: String(it.v != null ? it.v : it.x).trim() }); }); });
    if (!ls.length) return null;
    var val = function (l) { var m = /(?:(?:US\$|R\$|€)\s?)?[+\-−]?\d+(?:\.\d{3})*(?:,\d+)?(?:\s?%|\s(?:bilh(?:ão|ões)|milh(?:ão|ões)))?/i.exec(l.v); return m ? m[0].replace(/-/g, '−').replace(/\s?bilh(ão|ões)/i, ' bi').replace(/\s?milh(ão|ões)/i, ' mi') : ''; }, aprox = function (l) { var q = /^(perto|cerca|em torno) de\s/i.exec(l.v); return (q ? q[0].toLowerCase() : '') + val(l); };
    var esp = ls.filter(function (l) { return /^(esperado|proje[çc][ãa]o|consenso|o mercado esperava)$/i.test(l.k); })[0], ant = ls.filter(function (l, i) { return i && (/^(anterior|antes|m[êe]s anterior)$/i.test(l.k) || (MES.test(l.k) && MES.test(ls[0].k))); })[0];
    var o = { projecao: esp ? aprox(esp) : '', anterior: ant ? val(ant) : '', usados: [esp, ant].filter(Boolean).map(function (l) { return l.it; }), n: null }, L0 = ls[0], n, dj;
    if (/^decis[ãa]o$/i.test(L0.k) && (dj = /\b(subiu|elevou|aumentou|cortou|reduziu|baixou|manteve)\b.*?(?:em\s+(\d+(?:,\d+)?)\s+pontos?\s+percentua(?:l|is),?\s+)?(?:para|em)\s+(\d+(?:,\d+)?%)\s*(ao ano)?/i.exec(L0.v))) {
      var cE = /como (?:o )?(?:mercado )?esperad[oa]|em linha|dentro do esperado/i.test(L0.v), cx = /subiu|elevou|aumentou/i.test(dj[1]) ? 'Alta' : /manteve/i.test(dj[1]) ? '' : 'Corte';
      n = { atual: dj[3], rot: 'Juros ao ano', projecao: '', anterior: '', selo: cE ? 'Dentro do esperado' : '', cor: 'eq', texto: cx && dj[2] ? cx + ' de ' + dj[2] + ' ponto percentual.' : cx ? '' : 'Os juros foram mantidos.' };
    } else {
      var pT = palavrasDoDado(titulo), doTit = palavrasDoDado(L0.k).some(function (w) { return pT.indexOf(w) >= 0; });
      n = numerosDaFrase(L0.v);
      // 28/12: "Índice cheio: +0,1% no mês e 3,8% em 12 meses" com "Esperado: 3,7% no índice cheio e 3,4% no núcleo": o número
      // grande é o que se compara com o esperado (12 meses); o do mês vira texto e a linha do esperado fica na tabela, por causa do núcleo
      var mc = /^índice cheio$/i.test(L0.k) && /^([+\-−]?\d+(?:,\d+)?%)\s+no m[êe]s\s+e\s+([+\-−]?\d+(?:,\d+)?%)\s+em 12 meses$/i.exec(L0.v), ec = mc && esp && /([+\-−]?\d+(?:,\d+)?%)\s+no índice cheio/i.exec(esp.v);
      if (ec) {
        var dif = function (p) { return Math.abs(parseFloat(p.replace('−', '-').replace(',', '.')) - parseFloat(ec[1].replace('−', '-').replace(',', '.'))); };
        if (dif(mc[2]) * 3 < dif(mc[1])) { o.usados = o.usados.filter(function (it) { return it !== esp.it; }); return Object.assign(o, { usados: o.usados.concat([L0.it]), n: comSelo({ atual: mc[2], rot: 'Índice cheio, em 12 meses', projecao: ec[1], anterior: '', texto: 'No mês, ' + mc[1] + '.', fixo: true }) }); }
      }
      if (n && !(MES.test(L0.k) || /^(atual|resultado|total|volume|no m[êe]s|varia[çc][ãa]o)/i.test(L0.k) || n.selo || (doTit && ls.length <= 3))) n = null;
      if (n) { n.rot = /^Pontos/.test(n.rot) && MES.test(L0.k) ? 'Pontos em ' + L0.k.toLowerCase() : /^(atual|resultado)$/i.test(L0.k) ? n.rot : L0.k.charAt(0).toUpperCase() + L0.k.slice(1); }
    }
    if (n) {
      if (!n.projecao) n.projecao = o.projecao; if (!n.anterior) n.anterior = o.anterior; o.usados.push(L0.it);
      o.n = comSelo(n);
    }
    return o;
  }
  function numeroPuro(v) { var q = /[+−-]?\d+(?:\.\d{3})*(?:,\d+)?/.exec(v || ''); return q ? parseFloat(q[0].replace('−', '-').replace(/\./g, '').replace(',', '.')) : null; }
  function comSelo(n) {
    var a = numeroPuro(n.atual), e = numeroPuro(n.projecao);
    if (!n.selo && a != null && e != null) { n.selo = a > e ? 'Acima do esperado' : a < e ? 'Abaixo do esperado' : 'Dentro do esperado'; n.cor = a > e ? 'up' : a < e ? 'dn' : 'eq'; }
    return n;
  }
  function resultadoComNumero(t, data, foto) {
    if (!t || t.tipo !== 'dado' || projecoesAg3(t.texto)) return null;
    var x = diaDaChave(data), ev = x ? eventoDoTexto(t, x.d.agenda, true) : null, blT = blocosDoTexto(t.texto), qt = quadroDoTexto(blT, t.titulo);
    var n = (ev && numerosDaFrase(ev.resultado.frase)) || (qt && qt.n); if (!n) return null;
    // o que a frase da agenda não diz (o anterior, o esperado) vem da tabela do próprio texto
    if (qt) { if (n.rot === 'Pontos' && qt.n) n.rot = qt.n.rot; if (!n.anterior) n.anterior = qt.anterior; if (!n.projecao) n.projecao = qt.projecao; if (!n.selo && qt.n && qt.n.selo) { n.selo = qt.n.selo; n.cor = qt.n.cor; } }
    // 28/12: 0,67% com 0,66% esperado saía "Acima do esperado" em vermelho, e a leitura dizia "praticamente em linha".
    // Diferença de até 0,02 ponto que o próprio texto chama de "em linha" fica em linha, como no IPCA
    var dfe = Math.abs(numeroPuro(n.atual) - numeroPuro(n.projecao));
    if (n.projecao && /%/.test(n.atual) && dfe < 0.0201 && dfe > 1e-9 && /em linha/i.test(((/leitura:?\*?:?\s*(.+)/i.exec(t.texto) || [])[1] || '') + ' ' + ((ev && ev.resultado.frase) || ''))) { n.selo = 'Em linha com o esperado'; n.cor = 'eq'; }
    // a linha do texto que repete o número grande sai (o mesmo número, escrito por extenso)
    var n0 = (/\d+(?:\.\d{3})*(?:,\d+)?/.exec(n.atual) || [''])[0], tem = function (s) { return n0 && new RegExp('(^|[^\\d,.])' + n0.replace(/[.]/g, '\\.') + '(?![\\d,])').test(String(s || '')); }, tirou = false;
    var bl = blT.map(function (b) {
      if (b.t !== 'linhas' && b.t !== 'lista') return b;
      return Object.assign({}, b, { itens: b.itens.filter(function (it) { if (qt && qt.usados.indexOf(it) >= 0) { if (tem(it.v != null ? it.v : it.x)) tirou = true; return false; } if (!tirou && tem(it.v != null ? it.v : it.x)) { tirou = true; return false; } return true; }) });
    }).filter(function (b) { return !b.itens || b.itens.length; });
    // "superávit de US$ 4,145 bilhões" embaixo de "Superávit": na tabela fica só "US$ 4,145 bi"
    var nm = (/^(super[áa]vit|d[ée]ficit)/i.exec(n.rot) || [])[1];
    bl.forEach(function (b) { if (b.t === 'linhas') b.itens.forEach(function (it) { if (nm) it.v = it.v.replace(new RegExp('^' + nm + '\\s+de\\s+', 'i'), ''); it.v = it.v.replace(/\sbilh(ão|ões)$/i, ' bi').replace(/\smilh(ão|ões)$/i, ' mi'); }); });
    // lista curta ("2026 até agora: superávit de US$ 82,618 bilhões, 26,9% acima...") segue como lista; a tabela vem antes
    return { tipo: 'dado', data: data, sub: 'Resultado', rotulo: diaLongo(data) + '  ·  ' + comPais(horaDe(t.publicadoEm || t.criadoEm) + '  ·  Dado', ev ? ev.pais : paisDoTexto(t.titulo).replace('FORA', '')), manchete: ev ? semEmoji(ev.titulo) : semEmoji(t.titulo || '').replace(/^\s*resultado\s*·\s*/i, '').replace(/\s+[-·]\s+(\d{1,2}h\d{0,2}|\d{1,2}\/\d{1,2}|resultado)$/i, ''), rotAtual: n.rot, atual: n.atual, cor: n.cor,
      selo: n.selo, projecao: n.projecao, anterior: n.anterior, texto: tirou && !n.fixo && !/^(Subiu|Cresceu|Avan|Caiu|Recuou) [\d,]+ ponto|percentual/.test(n.texto) ? '' : n.texto, blocos: bl, fonte: ev ? ev.resultado.fonte || ev.fonte || '' : '', foto: (ev && fotoDoAssunto(ev.titulo, ev.pais)) || foto };
  }
  function infoDaLinha(chave) {
    var pz = chave.split(':'), tipo = pz[0], data = pz[1], id = pz.slice(2).join(':');
    var foto = fotoDaChave(chave);
    var rot = function (hora, quem) { return diaCurto(data).toUpperCase() + ' ' + MESES[+data.slice(5, 7) - 1].toUpperCase() + '  ·  ' + hora.toUpperCase() + '  ·  ' + quem; };
    if (tipo === 'tx') {
      var t = textosDoDia(data).filter(function (x) { return String(x.id) === id; })[0]; if (!t) return null;
      var rtL = resultadoDoTexto(t, data); if (rtL) return infoDoResultadoTexto(rtL, data, horaDe(t.publicadoEm || t.criadoEm));
      var nL = numeroDoTexto(t, data, horaDe(t.publicadoEm || t.criadoEm)); if (nL) return nL;
      var mL = dolarDoTexto(t, data, horaDe(t.publicadoEm || t.criadoEm)); if (mL) return mL;
      var rL = resultadoComNumero(t, data, foto); if (rL) return rL;
      // a data já vai na linha do dia: o título fica sem ela
      return { tipo: 'texto', data: data, sub: 'Do Diego', focusTexto: t.tipo === 'dado' && /\bfocus\b/i.test(t.titulo || '') ? focusDoTexto(projecoesAg3(t.texto)) : null, rotulo: rot(horaDe(t.publicadoEm || t.criadoEm), 'DO DIEGO'), manchete: semEmoji(t.titulo || '').replace(/\s+[-·]\s+(\d{1,2}h\d{0,2}|\d{1,2}\/\d{1,2})$/, ''), blocos: blocosDoTexto(t.texto), foto: foto };
    }
    var x = diaDaChave(data);
    if (!x && estado.dados && data === hojeData(estado.dados)) x = { data: data, d: estado.dados };
    var f = x && fatosDoDia(x.d).filter(function (y) { return y.id === id; })[0]; if (!f) return null;
    // 09/12 (Diego): decisão de juros (Fed, Copom) sai na imagem com o número grande, como no cartão
    var dqL = f.frase && /fed|fomc|copom|selic|juros/i.test((f.tipo || '') + ' ' + (f.titulo || '')) ? destaqueDoResultado(f.frase, f.titulo) : null;
    // 12/12 (Diego: "falta hierarquia"): "Subiu 0,1%, abaixo do esperado (0,2%)" vira o cartão de resultado (número grande, esperado ao lado)
    // 21/12 (Diego): saiu, esperado e antes em destaque; a cor segue a regra dele de 16/12 (acima do esperado vermelho, abaixo verde)
    var evL = f.agenda ? (x.d.agenda || []).filter(function (e) { return e.id === f.id; })[0] : null, epL = !dqL && evL && evL.resultado ? numerosDaFrase(evL.resultado.frase || f.frase) : null;
    if (epL) return { tipo: 'dado', data: data, sub: 'Resultado', rotulo: comPais(rot(horaDe(f.em), 'DADO'), evL.pais), manchete: semEmoji(f.titulo), rotAtual: epL.rot, atual: epL.atual, cor: epL.cor,
      selo: epL.selo, projecao: epL.projecao, anterior: epL.anterior, texto: [epL.texto, fraseDaSurpresa(evL, epL)].filter(Boolean).join(' '), fonte: f.fonte || '', foto: foto };
    // dado que ainda não tem resultado: o que ele é, com as palavras da agenda
    if (evL && !evL.resultado) return { tipo: 'texto', data: data, sub: 'Agenda do câmbio', rotulo: comPais(rot(horaDe(f.em), 'DADO'), evL.pais), manchete: semEmoji(f.titulo), foto: foto,
      blocos: [{ t: 'p', x: 'Aguardando o resultado.' }].concat(evL.descricao ? [{ t: 'p', x: semEmoji(evL.descricao) }] : []).concat(f.fonte ? [{ t: 'p', k: 'Fonte', x: f.fonte }] : []) };
    var bl = dqL ? blocosDestaque(dqL, f.fonte) : []; if (!dqL) { if (f.frase) bl.push({ t: 'p', x: semEmoji(f.frase) }); if (f.fonte) bl.push({ t: 'p', k: 'Fonte', x: f.fonte }); }
    return { tipo: 'texto', data: data, sub: dqL ? 'Resultado' : f.agenda ? 'Agenda do câmbio' : 'Mercado', rotulo: comPais(rot(horaDe(f.em), f.agenda ? 'DADO' : 'MERCADO'), evL && evL.pais), manchete: semEmoji(f.titulo), blocos: bl, foto: foto };
  }
  // 09/12 (Diego): enviar o trecho do gráfico (Dia ou Semana) como imagem, com uma frase sobre o momento e o link do app
  var LEIS = ['O dólar da tela é igual para todos. O seu depende do que você precisa fazer, e quando.', 'Planejamento vale mais que a cotação.', 'Hedge: a capacidade de decidir o futuro antes que ele decida por você.'];
  function fatoForte(x) {
    var fs = fatosDoDia(x.d), dec = (x.d.linhaDoTempo || []).filter(function (e) { return e.decisivo && F.dataISO(e.em) === x.data; }).pop();
    return (dec && fs.filter(function (f) { return f.id === dec.id; })[0]) || fs.filter(function (f) { return !f.agenda && !f.textoId; }).pop() || null;
  }
  function motivoDoDia(data, pct) {
    var ts = textosDoDia(data), lim = function (x) { return semPonto(semEmoji(String(x || '').replace(/[*_]/g, '')).replace(/[▲▼]/g, '').replace(/\s+/g, ' ')); };
    var fe = ts.filter(function (t) { return t.tipo === 'fechamento' || /^\s*fechamento do c[âa]mbio/i.test(t.titulo || ''); }).pop(), m;
    if (fe && (m = /^\*em uma frase:?\*:?\s*(.+)$/im.exec(fe.texto || ''))) return lim(m[1]);
    var rx = pct > 0 ? /^\s*por que o d[óo]lar subiu/i : /^\s*por que o d[óo]lar caiu/i;
    var pq = ts.filter(function (t) { return rx.test(t.titulo || ''); }).sort(function (a, b) { return new Date(a.publicadoEm || a.criadoEm) - new Date(b.publicadoEm || b.criadoEm); }).pop();
    if (!pq) return '';
    var r = lim(pq.resumo || ''); r = r.replace(/;?\s*(o\s+)?d[óo]lar (sobe|cai|recua|avança) [\d,]+% aqui$/i, '');
    return r ? (/^.[a-zà-ú]/.test(r) ? r.charAt(0).toLowerCase() + r.slice(1) : r) : '';
  }
  function semPonto(t) { return String(t || '').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, ''); }
  function svgDoSpotDaImagem() {
    if (localStorage.getItem('spot-graf-spot') === '0' || !window.SpotDesenho) return null;
    try { var sv = new DOMParser().parseFromString(SpotDesenho.svg('gs-'), 'image/svg+xml').documentElement, d1 = spot && spot.decisao && spot.decisao(); SpotDesenho.aplicar(sv, 'gs-', { olhos: (d1 && d1.olhos) || 'neutral', etiqueta: null, legenda: '' }); return sv; } catch (e) { return null; }
  }
  // 09/12 (Diego): compartilhar o Mês no mesmo formato da Semana, sem as capas do áudio (seriam muitas)
  function infoDoMes(tema) {
    var p = pontosDoAno().slice(-22), k = p.length; if (k < 8) return null;
    var pontos = p.map(function (x, i) { return { f: i / (k - 1), v: x.v }; }), seps = [], ini = p[0], fim = p[k - 1];
    var dm = function (iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); };
    var semanas = []; p.forEach(function (x, i) { var w = new Date(x.d + 'T12:00:00-03:00').getUTCDay(); if (!i || w < new Date(p[i - 1].d + 'T12:00:00-03:00').getUTCDay()) semanas.push(i); });
    semanas.forEach(function (i0, n) {
      if (n + 1 < semanas.length && (semanas[n + 1] - i0) / (k - 1) < 0.14) return; // semana cortada na ponta: não cabe a coluna
      var i1 = n + 1 < semanas.length ? semanas[n + 1] - 1 : k - 1, ant = i0 ? p[i0 - 1].v : null, pc = ant ? (p[i1].v / ant - 1) * 100 : null;
      // semana com poucos pregões na ponta fica só com a data (não cabe valor)
      // 09/12 (Diego: "leu só até 07/12"): a semana atual sempre mostra o último pregão (rótulo com a data dele, alinhado à direita)
      var ult = i1 === k - 1, cabe = i1 - i0 >= 2 || ult;
      seps.push({ f: i0 / (k - 1), rot: ult && i1 !== i0 ? dm(p[i0].d) + ' a ' + dm(p[i1].d) : dm(p[i0].d), valor: cabe ? F.num(p[i1].v, 3) : '', pct: cabe && pc != null ? F.pct(Math.abs(pc)) : '', s: sinal(pc), direita: ult && (k - 1 - i0) / (k - 1) < 0.2 });
    });
    var pct = (fim.v / ini.v - 1) * 100, mov = pct > 0.0049 ? 'em alta de ' + F.pct(pct) : pct < -0.0049 ? 'em queda de ' + F.pct(-pct) : 'praticamente estável';
    var vs = p.map(function (x) { return x.v; }), mx = p[vs.indexOf(Math.max.apply(null, vs))], mn = p[vs.indexOf(Math.min.apply(null, vs))];
    var frase = 'Em um mês, o dólar está ' + mov + ', de R$ ' + F.num(ini.v, 3) + ' para R$ ' + F.num(fim.v, 3) + '. A máxima foi R$ ' + F.num(mx.v, 3) + ' em ' + dm(mx.d) + ' e a mínima, R$ ' + F.num(mn.v, 3) + ' em ' + dm(mn.d) + '.';
    var avisos = alertas().map(function (a) { return +a.valor; }).filter(function (a) { return Math.abs(a / fim.v - 1) <= 0.06; });
    return { tema: tema || 'claro', frase: frase, lei: LEIS[+fim.d.slice(8, 10) % LEIS.length], rotulo: 'PTAX do Banco Central · ' + dm(ini.d) + ' a ' + dm(fim.d),
      valorTxt: F.num(fim.v, 3), pctTxt: F.pct(Math.abs(pct)), sentido: sinal(pct), sobre: 'no mês', periodo: 'mes', midias: [], avisos: avisos,
      spot: svgDoSpotDaImagem(), temSpot: true, pontos: pontos, seps: seps, eixo: [], dataTxt: 'Mês', data: fim.d + '-mes',
      texto: frase + '\n\nAcompanhe o dólar no app do $pot.' + LINKS_APP };
  }
  // 17/12 (Diego: "deixe a opção de compartilhar o gráfico de ano também"): o botão do Ano mandava o cartão do Dia.
  // Agora manda o gráfico de 12 meses (PTAX), no mesmo desenho escuro da Semana e do Mês, com os meses embaixo
  var MES_MIN = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function infoDoAno(tema) {
    var p = pontosDoAno(), k = p.length; if (k < 20) return null;
    var pontos = p.map(function (x, i) { return { f: i / (k - 1), v: x.v }; }), eixo = [], ini = p[0], fim = p[k - 1];
    var dma = function (iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(2, 4); };
    p.forEach(function (x, i) { if (i && x.d.slice(5, 7) !== p[i - 1].d.slice(5, 7) && i / (k - 1) > 0.03 && i / (k - 1) < 0.97) eixo.push({ f: i / (k - 1), rot: MES_MIN[+x.d.slice(5, 7) - 1] }); });
    var pct = (fim.v / ini.v - 1) * 100, mov = pct > 0.0049 ? 'em alta de ' + F.pct(pct) : pct < -0.0049 ? 'em queda de ' + F.pct(-pct) : 'praticamente estável';
    var vs = p.map(function (x) { return x.v; }), mx = p[vs.indexOf(Math.max.apply(null, vs))], mn = p[vs.indexOf(Math.min.apply(null, vs))];
    var frase = 'Em 12 meses, o dólar está ' + mov + ', de R$ ' + F.num(ini.v, 3) + ' para R$ ' + F.num(fim.v, 3) + '. A máxima foi R$ ' + F.num(mx.v, 3) + ' em ' + dma(mx.d) + ' e a mínima, R$ ' + F.num(mn.v, 3) + ' em ' + dma(mn.d) + '.';
    var avisos = alertas().map(function (a) { return +a.valor; }).filter(function (a) { return a >= mn.v * 0.98 && a <= mx.v * 1.02; });
    return { tema: tema || 'claro', frase: frase, lei: LEIS[+fim.d.slice(8, 10) % LEIS.length], rotulo: 'PTAX do Banco Central · ' + dma(ini.d) + ' a ' + dma(fim.d),
      valorTxt: F.num(fim.v, 3), pctTxt: F.pct(Math.abs(pct)), sentido: sinal(pct), sobre: 'em 12 meses', periodo: 'ano', midias: [], avisos: avisos,
      spot: svgDoSpotDaImagem(), temSpot: true, pontos: pontos, seps: [], eixo: eixo, dataTxt: 'Ano', data: fim.d + '-ano',
      texto: frase + '\n\nAcompanhe o dólar no app do $pot.' + LINKS_APP };
  }
  var perEnvio = null; // 22/12: o período escolhido para enviar pode não ser o que está na tela
  function infoDoGrafico(tema) {
    var d = estado.dados, per = perEnvio || estado.fita; if (!d) return null;
    if (per === 'mes') return infoDoMes(tema);
    if (per === 'ano') return infoDoAno(tema);
    var hoje = hojeData(d), semana = per === 'semana', dias = semana ? diasDaSemana(d) : [{ data: hoje, d: d }];
    if (!dias.length || !(dias[dias.length - 1].d.serie || []).length) return null;
    var k = dias.length, pontos = [], seps = [], eixo = [];
    var f9 = function (iso) { return (Math.max(9, Math.min(18, horaNum(iso))) - 9) / 9; };
    var ini = dias[0].d.cotacao && dias[0].d.cotacao.fechamentoAnterior;
    if (semana && ini) pontos.push({ f: 0, v: ini });
    dias.forEach(function (x, i) {
      (x.d.serie || []).forEach(function (p) { pontos.push({ f: semana ? (i + f9(p.em)) / k : f9(p.em), v: p.valor }); });
      if (semana) { var fc0 = fechamentoDia(x), sg0 = sinal(fc0.pct); seps.push({ f: i / k, rot: diaCurto(x.data).charAt(0) + diaCurto(x.data).slice(1).toLowerCase(), valor: fc0.valor != null ? F.num(fc0.valor, 3) : '', pct: fc0.pct != null ? F.pct(Math.abs(fc0.pct)) : '', s: sg0 }); }
    });
    // 09/12 (Diego): o áudio vai pendurado na linha no Dia e também na Semana (um por dia, no dia em que saiu)
    var midias = [];
    dias.forEach(function (x, i) {
      midiaDoDia(x.data).filter(function (m) { return m.tipo === 'audio' && F.dataISO(m.em) === x.data; }).forEach(function (m) {
        var v0 = valorEm(x.d.serie || [], m.em); if (v0 != null) midias.push({ f: semana ? (i + f9(m.em)) / k : f9(m.em), v: v0 });
      });
    });
    var vAll = pontos.map(function (q) { return q.v; }), lo0 = Math.min.apply(null, vAll), hi0 = Math.max.apply(null, vAll);
    var avisos = alertas().map(function (a) { return +a.valor; }).filter(function (a) { return a >= lo0 - (hi0 - lo0) * .5 && a <= hi0 + (hi0 - lo0) * .5; });
    var comSpot = localStorage.getItem('spot-graf-spot') !== '0', svgSpot = null;
    if (comSpot) svgSpot = svgDoSpotDaImagem();
    if (!semana) [9, 12, 15, 18].forEach(function (h) { eixo.push({ f: (h - 9) / 9, rot: h + 'h' }); });
    var u = fechamentoDia(dias[k - 1]), v = u.valor, pct, frase, fz = fatoForte(dias[k - 1]);
    var mov = function (p) { return p > 0.0049 ? 'em alta de ' + F.pct(p) : p < -0.0049 ? 'em queda de ' + F.pct(-p) : 'praticamente estável'; };
    if (semana) {
      pct = ini ? (v / ini - 1) * 100 : null;
      var forte = dias.slice().sort(function (a, b) { return Math.abs(fechamentoDia(b).pct || 0) - Math.abs(fechamentoDia(a).pct || 0); })[0], pf = fechamentoDia(forte).pct, ff = fatoForte(forte);
      frase = 'Na semana, o dólar está ' + mov(pct) + (ini ? ', de R$ ' + F.num(ini, 3) + ' para R$ ' + F.num(v, 3) : '') + '.';
      // 11/12 (Diego): no lugar da manchete de um momento só, o motivo do dia mais forte, na leitura do próprio Diego
      // (o "Em uma frase" do fechamento ou o resumo do último "Por que o dólar subiu/caiu" daquele dia)
      if (pf != null && Math.abs(pf) >= 0.3) { var mot = motivoDoDia(forte.data, pf); frase += ' O dia mais forte foi ' + diaExtenso(forte.data) + ' (' + (pf > 0 ? '+' : '−') + F.pct(Math.abs(pf)) + ')' + (mot ? ': ' + mot : '') + '.'; }
    } else {
      pct = u.pct;
      frase = 'Hoje o dólar está ' + mov(pct) + ', a R$ ' + F.num(v, 3) + '.' + (fz ? ' Destaque do dia: ' + semPonto(fz.titulo) + '.' : '');
    }
    var nDia = +hoje.slice(8, 10);
    return { tema: tema || 'claro', frase: frase, lei: LEIS[nDia % LEIS.length], rotulo: semana ? 'Dólar à vista · semana de ' + periodoExtenso(dias[0].data, hoje) : 'Dólar à vista · ' + diaExtenso(hoje),
      valorTxt: F.num(v, 3), pctTxt: pct != null ? F.pct(Math.abs(pct)) : '', sentido: sinal(pct), sobre: semana ? 'na semana' : 'no dia',
      periodo: semana ? 'semana' : 'dia', midias: midias, avisos: avisos, spot: svgSpot, temSpot: true,
      pontos: pontos, seps: seps, eixo: eixo, dataTxt: semana ? 'Semana' : diaLongo(hoje), data: hoje + (semana ? '-semana' : '-dia'),
      texto: frase + '\n\nAcompanhe o dólar no app do $pot.' + LINKS_APP };
  }
  document.addEventListener('click', function (e) {
    var bEnv = e.target.closest('[data-graf-env]'); if (!bEnv) return;
    perEnvio = bEnv.getAttribute('data-per') || null;
    var info = infoDoGrafico(); if (!info) return;
    conta('toque/grafico-enviar-' + (perEnvio || estado.fita)); enviarCartao(info, 'grafico');
  });
  // 09/12 (Diego): ele escolhe se o $pot aparece no rodapé da imagem do Dia
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-graf-spot]')) return;
    try { localStorage.setItem('spot-graf-spot', e.target.checked ? '1' : '0'); } catch (x) {}
    var info = infoDoGrafico(); if (info) enviarCartao(info, 'grafico');
  });
  // 12/12 (Diego): o app foi lançado na App Store do Brasil (Apple ID 6845658877); o texto que vai junto leva os dois caminhos
  var LOJA_IOS = 'https://apps.apple.com/br/app/id6845658877', LINKS_APP = '\nNo iPhone: ' + LOJA_IOS + '\nNo navegador: https://app.mesadecambio.com.br/';
  function imagemEspecial(info, segue) { // segue: promessa que diz se vem outra imagem depois (a seta de "continua")
    if (!window.SpotCartaoImagem || !SpotCartaoImagem.selic || !info || !info.data) return null;
    var tx = [info.manchete, info.rotulo].concat((info.blocos || []).map(function (b) { return [b.rot, b.num].join(' '); })).join(' ');
    var b0 = (info.blocos || []).filter(function (b) { return b.t === 'destaque'; })[0], j = EXTRA.juros && EXTRA.juros.selic, fo = EXTRA.focus;
    if (j && b0 && /copom|selic/i.test(tx)) {
      // só quando o número do cartão bate com o da fonte oficial (juros.json) e a decisão é a do dia: nada de contradição
      var n = parseFloat(String(b0.num || '').replace(/\./g, '').replace(',', '.'));
      // 28/12: no dia em que a taxa muda, a série do BC só atualiza depois e a imagem aprovada não saía. Se o arquivo oficial ainda
      // não foi conferido depois da reunião e a mudança é de decisão (múltiplo de 0,25, até 1,5), vale o número do cartão
      var passo = Math.abs(n - j.v) / 0.25, novaTaxa = passo > 1e-9 && Math.abs(passo - Math.round(passo)) < 1e-6 && passo <= 6 && EXTRA.juros.conferidoEm && F.dataISO(EXTRA.juros.conferidoEm) < info.data && j.desde <= info.data;
      if ((Math.abs(n - j.v) > 1e-9 && !novaTaxa) || F.dataISO(new Date(Date.parse(info.data + 'T12:00:00Z') + 2 * 864e5).toISOString()) < j.desde) return null;
      var hist = Array.isArray(j.hist) && j.hist.length ? j.hist : [{ desde: j.desde, v: j.v }];
      return SpotCartaoImagem.selic({ data: info.data, v: n, hist: hist, frase: b0.resto || b0.apoio || '', fonte: 'Banco Central do Brasil', foto: info.foto, dia: diaLongo(info.data), segue: segue });
    }
    // 21/12: a "expectativa" do Focus saía com o quadro do resultado; o quadro é só do resultado
    if ((fo || info.focusTexto) && /\bfocus\b/i.test(info.manchete || '') && !/expectativa/i.test(info.manchete || '')) {
      var dd = fo ? (Date.parse(info.data + 'T12:00:00Z') - Date.parse(fo.data + 'T12:00:00Z')) / 864e5 : -1;
      if (!(dd >= 0 && dd <= 7)) { // o Focus do arquivo é o da semana deste cartão; se não for, vale o do próprio texto
        if (!info.focusTexto) return null;
        fo = Object.assign({ divulgado: info.data }, info.focusTexto);
      }
      return SpotCartaoImagem.focus({ focus: fo, dia: diaLongo(info.data), foto: info.foto, segue: segue });
    }
    return null;
  }
  // 21/12 (Diego): na versão nova, a imagem do áudio para enviar é o 1º quadro do vídeo aprovado (amanhecer, quadro branco)
  function quadroDoAudio(info) {
    return SpotCartaoImagem.audioQuadro(info.quadro).then(function (Q) { Q.desenhar(0); return new Promise(function (ok) { Q.canvas.toBlob(ok, 'image/png'); }); })
      .catch(function () { return SpotCartaoImagem.audio(info).then(SpotCartaoImagem.emPe); });
  }
  // 21/12 (Diego: "deixar o Story como seria o post compartilhado"): o preparo do cartão é um só. O Story e a imagem de
  // Enviar saem do mesmo conteúdo, na mesma ordem; mudou aqui, muda nos dois.
  function prepararCartao(info) {
    // "POR QUE O DÓLAR CAIU - 17/12": a data já está na linha do dia e o título não grita
    if (/^\s*por que o d[óo]lar/i.test(info.manchete || '')) { var mq = info.manchete.replace(/\s+[-·]\s+\d{1,2}\/\d{1,2}\s*$/, '').trim(); if (!/[a-zà-ú]/.test(mq)) mq = mq.charAt(0) + mq.slice(1).toLowerCase(); info = Object.assign({}, info, { manchete: mq }); }
    // 12/12 (Diego): dado técnico ganha a tela "Por que é importante saber?" no fim da sequência
    if (info.tipo === 'texto' && /^\s*agenda do c[âa]mbio/i.test(info.manchete || '')) agendaDoPost(info);
    else if (info.tipo === 'texto' && /^\s*vi[ée]s para a abertura/i.test(info.manchete || '')) viesDoPost(info);
    // 15/12 (Diego): o aviso pequeno no pé vale também para a Expectativa do dólar
    if (/^\s*expectativa do d[óo]lar/i.test(info.manchete || '')) info.aviso = AVISO_INFO;
    else if (!info.agenda && !info.saber && (info.tipo === 'texto' || info.tipo === 'dado') && !/^\s*vi[ée]s para a abertura/i.test(info.manchete || '')) info.saber = saberDe(info.manchete);
    acertarFotoPais(info);
    // 13/12 (Diego: "Decisão do Fed ficou muito pequeno"): em decisão de juros, "Decisão do Fed" / "Copom mantém a Selic em" é o título da capa
    var b0 = info.blocos && info.blocos[0];
    if (b0 && b0.t === 'destaque' && b0.grande && b0.rot) info = Object.assign({}, info, { manchete: b0.rot, blocos: [Object.assign({}, b0, { rot: '' })].concat(info.blocos.slice(1)) });
    return info;
  }
  function enviarCartao(info, comoRecado) {
    if (!info || !window.SpotCartaoImagem) return;
    var eti = comoRecado === 'audio' ? 'áudio do Diego' : 'cartão da Mesa';
    var claro = EM_WEB, nav = '<div class="fc-nav"><span></span><button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div>';
    if (claro) abrirFolha(nav + '<div class="ilha ilha-form ilha-cartao"><p class="folha-sub">Preparando a imagem…</p></div>', true, 'clara');
    else abrirFolha('<p class="folha-eti">' + eti + '</p><p class="folha-sub">Preparando a imagem…</p>', true);
    // 12/12 (Diego): tudo sai em pé (Story e WhatsApp); texto longo do cartão vira 2 ou 3 imagens, que vão juntas
    if (!comoRecado) info = prepararCartao(info); else if (comoRecado === 'grafico') acertarFotoPais(info);
    // 14/12 (Diego): decisão do Copom e Boletim Focus abrem com a imagem própria (Meta Selic com a escada do ano;
    // o quadro do Focus), na cara da Mesa; as outras telas da sequência seguem depois
    var feito = comoRecado === 'caro' ? SpotCartaoImagem.caro(info) : comoRecado === 'grafico' ? SpotCartaoImagem.grafico(info) : comoRecado === 'audio' ? (AG3 && info.quadro && SpotCartaoImagem.audioQuadro ? quadroDoAudio(info) : SpotCartaoImagem.audio(info).then(SpotCartaoImagem.emPe)) : comoRecado ? SpotCartaoImagem.recado(info).then(SpotCartaoImagem.emPe) : SpotCartaoImagem.stories(info);
    var especial = !comoRecado && imagemEspecial(info, feito.then(function (l) { return Array.isArray(l) && l.length > 1; }));
    if (especial) { var normais = feito; feito = especial.then(function (sp) { return normais.then(function (st) { return sp.concat((Array.isArray(st) ? st : [st]).slice(1)); }); }); }
    feito.then(function (res) {
      var blobs = (Array.isArray(res) ? res : [res]).filter(Boolean); if (!blobs.length) return;
      var blob = blobs[0], n = blobs.length;
      var nome = 'mesa-de-cambio-' + info.data + '.png', url = URL.createObjectURL(blob);
      var arqs = blobs.map(function (b, i) { return new File([b], nome.replace(/\.png$/, n > 1 ? '-' + (i + 1) + '.png' : '.png'), { type: 'image/png' }); }), urls = blobs.map(function (b, i) { return i ? URL.createObjectURL(b) : url; });
      cartaoPronto = { file: arqs[0], files: arqs, urls: urls, url: url, texto: comoRecado === 'grafico' || comoRecado === 'caro' ? info.texto : comoRecado === 'audio' ? 'Ouça o áudio do Diego no app do $pot.' + LINKS_APP : 'Acompanhe o dólar com o $pot.' + LINKS_APP };
      var pode = navigator.canShare && navigator.canShare({ files: arqs });
      // 15/12 (Diego ficou preso na imagem em tela cheia): no iPhone, o link "Salvar a imagem" (href da imagem + download)
      // abria a imagem por cima do app, sem botão de voltar. Onde dá para compartilhar, salvar usa a folha do iPhone
      // ("Salvar imagem"); o link de baixar fica só para o computador.
      if (claro) {
        var alt = comoRecado === 'audio' ? 'Imagem do áudio do Diego' : 'Cartão da Mesa de Câmbio';
        // 15/12 (Diego): "Prévia de encaminhamento" do GPT: título, Stories ou Feed, a tira de imagens e, no pé, Salvar e Enviar
        var temFeed = pode && (!comoRecado || comoRecado === 'grafico' || comoRecado === 'caro');
        var fc = noPadrao() ? abrirFolha((comoRecado === 'audio' ? '<div class="n-foto" style="background-image:url(imagens/agora/amanhecer.jpg)"></div>' : '') + '<h3 class="pe-tit">' + (comoRecado === 'audio' ? 'Enviar o áudio' : 'Enviar') + '</h3><p class="n-ap so">' + (comoRecado === 'audio' ? 'Para Reels, Stories e grupos' : esc(semEmoji(info.manchete || 'Cartão da Mesa'))) + '</p><div class="pe2' + (info.video ? ' pe-au' : '') + '">' +
          (temFeed ? '<div class="pe-fmt n-seg" role="tablist"><button type="button" role="tab" aria-selected="true" data-pe-fmt="stories">Stories</button><button type="button" role="tab" aria-selected="false" data-pe-fmt="feed" disabled>Feed</button></div>' : '') +
          '<div class="cartao-seq pe-seq' + (n > 1 ? '' : ' um') + '">' + urls.map(function (u, i) { return '<button type="button" class="cartao-um" data-cartao-um="' + i + '" aria-label="Enviar só a imagem ' + (i + 1) + '"><img src="' + u + '" alt="' + alt + (n > 1 ? ', parte ' + (i + 1) : '') + '"></button>'; }).join('') + '</div><div class="cartao-seq pe-seq pe-seq-feed' + (n > 1 ? '' : ' um') + '" hidden></div>' +
          (n > 1 ? '<p class="n-ap meio">Toque numa imagem para enviar só ela.</p>' : '') +
          (info.video ? '<div class="vid-vaga"><p class="n-ap meio vid-prep">Preparando o vídeo…</p></div>' : '<div class="vid-vaga" hidden></div>') +
          (pode ? '<button class="n-bt ' + (info.video ? '' : 'az') + '" type="button" data-cartao-ir data-pe-normal>' + (info.video ? 'Enviar só a imagem' : n > 1 ? 'Enviar as ' + n : 'Enviar') + '</button><div class="n-lks">' + (n > 1 ? '<button class="n-bt lk" type="button" data-cartao-ir data-cartao-stories>Postar nos Stories</button>' : '') + '<button class="n-bt lk" type="button" data-cartao-ir data-cartao-salvar>' + (n > 1 ? 'Salvar as ' + n : 'Salvar imagem') + '</button></div>'
            : '<div class="n-lks">' + urls.map(function (u, i) { return '<a class="n-bt lk" href="' + u + '" download="' + arqs[i].name + '">Salvar' + (n > 1 ? ' ' + (i + 1) : ' imagem') + '</a>'; }).join('') + '</div>') +
          (temFeed ? '<button type="button" data-cartao-feed disabled hidden></button>' : '') + '</div>', true, 'clara') : AG2 ? abrirFolha('<div class="fc-nav pe-nav"><span></span><b>Prévia de encaminhamento</b><button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div><div class="ilha ilha-form ilha-cartao pe2' + (info.video ? ' pe-au' : '') + '">' +
          '<h3 class="pe-tit">' + esc(semEmoji(info.manchete || (comoRecado === 'audio' ? 'Áudio do Diego' : 'Cartão da Mesa'))) + '</h3>' +
          (temFeed ? '<p class="pe-sub">Escolha o formato</p><div class="pe-fmt" role="tablist"><button type="button" role="tab" aria-selected="true" data-pe-fmt="stories">Stories</button><button type="button" role="tab" aria-selected="false" data-pe-fmt="feed" disabled>Feed</button></div>' : '') +
          '<div class="cartao-seq pe-seq">' + urls.map(function (u, i) { return '<button type="button" class="cartao-um" data-cartao-um="' + i + '" aria-label="Enviar só a imagem ' + (i + 1) + '"><img src="' + u + '" alt="' + alt + (n > 1 ? ', parte ' + (i + 1) : '') + '"></button>'; }).join('') + '</div><div class="cartao-seq pe-seq pe-seq-feed" hidden></div>' +
          '<p class="cartao-dica">' + (n > 1 ? 'Toque numa imagem para enviar só ela. ' : '') + 'Stories em 1080 × 1920' + (temFeed ? '; feed em 1080 × 1350' : '') + '.</p>' +
          (info.video ? '<div class="vid-vaga"><p class="vid-nota vid-prep">Preparando o vídeo…</p></div>' : '<div class="vid-vaga" hidden></div>') +
          (n > 1 && pode ? '<button class="pe-link" type="button" data-cartao-ir data-cartao-stories>Postar nos Stories (a capa sai primeiro)</button>' : '') +
          (pode ? '<div class="pe-bts"><button class="folha-leve" type="button" data-cartao-ir data-cartao-salvar>' + (n > 1 ? 'Salvar as ' + n : 'Salvar imagem') + '</button><button class="' + (info.video ? 'folha-leve' : 'folha-ok folha-env') + '" type="button" data-cartao-ir data-pe-normal>' + (info.video ? 'Enviar imagem' : I_ENVIAR + (n > 1 ? 'Enviar as ' + n : 'Enviar')) + '</button></div>'
            : '<div class="pe-bts">' + urls.map(function (u, i) { return '<a class="folha-leve" href="' + u + '" download="' + arqs[i].name + '">Salvar' + (n > 1 ? ' ' + (i + 1) : ' imagem') + '</a>'; }).join('') + '</div>') +
          (temFeed ? '<button type="button" data-cartao-feed disabled hidden></button>' : '') + '</div>', true, 'clara') :
          abrirFolha(nav + '<div class="ilha ilha-form ilha-cartao">' + (n > 1 ? '<div class="cartao-seq">' + urls.map(function (u, i) { return '<button type="button" class="cartao-um" data-cartao-um="' + i + '" aria-label="Enviar só a imagem ' + (i + 1) + '"><img' + (i ? '' : ' class="folha-cartao"') + ' src="' + u + '" alt="' + alt + ', parte ' + (i + 1) + '"></button>'; }).join('') + '</div><p class="cartao-dica">Toque numa imagem para enviar só ela. Nos Stories, a capa sai primeiro.</p>' : '<img class="folha-cartao" src="' + url + '" alt="' + alt + '">') +
          (pode ? '<button class="folha-ok folha-env" type="button" data-cartao-ir>' + I_ENVIAR + (n > 1 ? 'Enviar as ' + n : 'Enviar a imagem') + '</button>' : '') +
          (info.video ? '<div class="vid-vaga"><p class="vid-nota vid-prep">Preparando o vídeo…</p></div>' : '<div class="vid-vaga" hidden></div>') +
          (n > 1 && pode ? '<button class="folha-leve" type="button" data-cartao-ir data-cartao-stories>Postar nos Stories</button>' : '') +
          (pode && (!comoRecado || comoRecado === 'grafico') ? '<button class="folha-leve" type="button" data-cartao-feed disabled>Postar no feed</button>' : '') +
          (n > 1 ? (pode ? '<button class="folha-leve" type="button" data-cartao-ir data-cartao-salvar>Salvar as ' + n + '</button>' : urls.map(function (u, i) { return '<a class="folha-leve" href="' + u + '" download="' + arqs[i].name + '">Salvar a imagem ' + (i + 1) + '</a>'; }).join('')) : pode ? '<button class="folha-leve" type="button" data-cartao-ir data-cartao-salvar>Salvar a imagem</button>' : '<a class="folha-leve" href="' + url + '" download="' + nome + '">Salvar a imagem</a>') + '</div>', true, 'clara');
        // 12/12 (Diego aprovou): versão do feed (4:5) feita já ao abrir, para o toque compartilhar na hora (o iPhone exige)
        var bf = fc.querySelector('[data-cartao-feed]'), meu = cartaoPronto;
        if (bf) (comoRecado === 'caro' ? SpotCartaoImagem.caro(info, 'feed') : comoRecado === 'grafico' ? SpotCartaoImagem.grafico(info, 'feed') : SpotCartaoImagem.stories(info, 'feed')).then(function (r2) {
          var bl2 = (Array.isArray(r2) ? r2 : [r2]).filter(Boolean); if (!bl2.length || cartaoPronto !== meu) return;
          meu.feed = bl2.map(function (b2, i) { return new File([b2], nome.replace(/\.png$/, '-feed' + (bl2.length > 1 ? '-' + (i + 1) : '') + '.png'), { type: 'image/png' }); });
          if (AG2) { var bfm = fc.querySelector('[data-pe-fmt="feed"]'); if (bfm) bfm.disabled = false; var sf = fc.querySelector('.pe-seq-feed'); if (sf) sf.innerHTML = bl2.map(function (b2, i) { return '<span class="cartao-um"><img src="' + URL.createObjectURL(b2) + '" alt="Versão do feed' + (bl2.length > 1 ? ', parte ' + (i + 1) : '') + '"></span>'; }).join(''); }
          bf.disabled = false;
        }).catch(function () {});
        // 08/12 (Diego): o robô faz o vídeo do áudio (Reels, Stories, grupos); se já existe, aparece aqui
        if (info.video) videoDoAudio(info.video).then(function (bl) {
          var vg = fc.querySelector('.vid-vaga'); if (!vg || !document.contains(vg)) return;
          if (!bl) { vg.hidden = true; var so = fc.querySelector('.pe-au [data-pe-normal]'); if (so) so.className = noPadrao() ? 'n-bt az' : 'folha-ok folha-env'; return; }
          var nv = nome.replace(/\.png$/, '.mp4'), fv = new File([bl], nv, { type: 'video/mp4' }), uv = URL.createObjectURL(bl);
          var podeV = navigator.canShare && navigator.canShare({ files: [fv] });
          vg.innerHTML = noPadrao() ? (podeV ? '<button class="n-bt az folha-vid" type="button">Enviar o vídeo</button>' : '<a class="n-bt az folha-vid" href="' + uv + '" download="' + nv + '">Baixar o vídeo</a>') : podeV ? '<button class="folha-ok folha-vid" type="button">' + I_VIDEO + 'Enviar o vídeo</button><p class="vid-nota">Para Reels, Stories e grupos</p>' : '<a class="folha-ok folha-vid" href="' + uv + '" download="' + nv + '">' + I_VIDEO + 'Baixar o vídeo</a><p class="vid-nota">Para Reels, Stories e grupos</p>';
          vg.hidden = false;
          var bv = vg.querySelector('button'); if (bv) bv.onclick = function () { conta('toque/audio-video-enviado'); navigator.share({ files: [fv], text: cartaoPronto && cartaoPronto.texto || '' }).catch(function () {}); };
        }).catch(function () {});
        return fc;
      }
      abrirFolha('<p class="folha-eti">' + eti + '</p><img class="folha-cartao" src="' + url + '" alt="Cartão da Mesa de Câmbio">' +
        (pode ? '<button class="folha-ok folha-env" type="button" data-cartao-ir>' + I_ENVIAR + 'Enviar</button>' : '') +
        (pode ? '' : '<a class="folha-leve" href="' + url + '" download="' + nome + '">Salvar a imagem</a>') + '<button class="folha-leve" type="button" data-fechar>Fechar</button>', true);
    });
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-cartao-ir]') || !cartaoPronto) return;
    conta('toque/mesa-cartao-enviado');
    // 08/12 (Diego): no áudio, o link do app vai junto como texto para quem receber tocar e abrir
    var fs = cartaoPronto.files || [cartaoPronto.file];
    // 12/12 (Diego): salvas na ordem 1, 2, 3, a última ficava como a mais nova e a galeria do Instagram mostra primeiro a
    // mais nova; ao marcar da esquerda para a direita, os Stories saíam invertidos. Para salvar, vai na ordem contrária
    // (a capa fica por último, a mais nova, e aparece primeiro na galeria). "Enviar" (WhatsApp etc.) segue 1, 2, 3.
    // 12/12 (Diego usou "Enviar as 3" direto para o Instagram e os Stories saíram 3, 2, 1): o Instagram posta na ordem
    // contrária à recebida; o botão próprio dos Stories manda 3, 2, 1 para sair capa, 2, 3.
    if (e.target.closest('[data-cartao-stories]') && fs.length > 1) { fs = fs.slice().reverse(); conta('toque/mesa-cartao-stories'); }
    if (e.target.closest('[data-cartao-salvar]') && fs.length > 1) { fs = fs.slice().reverse(); conta('toque/mesa-cartao-salvar'); }
    if (e.target.closest('[data-cartao-salvar]')) { salvarNasFotos(fs); return; }
    navigator.share(cartaoPronto.texto ? { files: fs, text: cartaoPronto.texto } : { files: fs }).catch(function () {});
  });
  // 17/12 noite (Diego: "Salvar imagem só vai para o Arquivos, por que não vai para a galeria?"): no app do iPhone
  // (build com a ponte "salvar-fotos") grava direto no Fotos, com uma nota. Nos builds antigos e no Safari, abre a
  // folha do iPhone só com a imagem (sem o texto, que escondia o "Salvar imagem")
  function arquivoB64(f) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok({ nome: f.name || 'spot', tipo: f.type || '', dados: String(r.result).split(',')[1] || '' }); }; r.onerror = function () { ok(null); }; r.readAsDataURL(f); }); }
  function salvarNasFotos(fs) {
    conta('toque/salvar-fotos');
    var n = fs.length, video = fs.some(function (f) { return /^video/.test(f.type); });
    var folha = function () { if (navigator.canShare && navigator.canShare({ files: fs })) return navigator.share({ files: fs }).catch(function () {}); };
    var N = window.SpotNativo; if (!N || !N.pedir) return folha();
    return Promise.all(fs.map(arquivoB64)).then(function (arqs) { return N.pedir('salvar-fotos', { arquivos: arqs.filter(Boolean) }); }).then(function (r) {
      if (r && r.ok) return notinha(n > 1 ? '✓ As ' + n + ' imagens estão no seu Fotos' : video ? '✓ Vídeo salvo no seu Fotos' : '✓ Imagem salva no seu Fotos');
      if (r && r.erro === 'negado') return notinha('Para salvar no Fotos, libere o $pot em Ajustes › Privacidade › Fotos');
      return folha();
    }).catch(folha);
  }
  // 12/12 (Diego): carrossel do feed; o Instagram inverte a ordem do que recebe, então vai do último para o primeiro
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cartao-feed]'); if (!b || !cartaoPronto || !cartaoPronto.feed) return;
    conta('toque/mesa-cartao-feed');
    var fs = b.hasAttribute('data-pe-normal') ? cartaoPronto.feed.slice() : cartaoPronto.feed.slice().reverse();
    if (b.hasAttribute('data-cartao-salvar')) { salvarNasFotos(fs); return; }
    if (navigator.canShare && navigator.canShare({ files: fs })) navigator.share({ files: fs, text: cartaoPronto.texto || '' }).catch(function () {});
  });
  // 15/12: Stories ou Feed na prévia de encaminhamento. No Feed, Salvar e Enviar mandam a versão 4:5 (na ordem do Instagram)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pe-fmt]'); if (!b || b.disabled) return;
    var il = b.closest('.pe2'), feed = b.dataset.peFmt === 'feed'; conta('toque/encaminhar-' + b.dataset.peFmt);
    il.querySelectorAll('[data-pe-fmt]').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
    il.querySelector('.pe-seq:not(.pe-seq-feed)').hidden = feed; il.querySelector('.pe-seq-feed').hidden = !feed;
    var lk = il.querySelector('.pe-link'); if (lk) lk.hidden = feed;
    il.querySelectorAll('.pe-bts button').forEach(function (x) { if (feed) { x.removeAttribute('data-cartao-ir'); x.setAttribute('data-cartao-feed', ''); } else { x.removeAttribute('data-cartao-feed'); x.setAttribute('data-cartao-ir', ''); } });
  });
  // 12/12: na sequência, tocar numa imagem envia só ela
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cartao-um]'); if (!b || !cartaoPronto || !cartaoPronto.files) return;
    var f = cartaoPronto.files[+b.dataset.cartaoUm]; if (!f) return; conta('toque/mesa-cartao-um');
    if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: cartaoPronto.texto || '' }).catch(function () {});
    else { var a = document.createElement('a'); a.href = cartaoPronto.urls[+b.dataset.cartaoUm]; a.download = f.name; a.click(); }
  });
  // 13/12 (Diego): textos do Diego que entram no carrossel da Mesa: expectativa da manhã, "Por que o dólar subiu/caiu"
  // e fechamento. O "Por que" sai várias vezes no dia, cada um atualizando o anterior: fica só o mais novo de cada dia
  // (os outros seguem na Linha do tempo).
  function tipoDoCarrossel(t) {
    var tt = String(t.titulo || '');
    if (t.tipo === 'fechamento' || /^\s*fechamento do c[âa]mbio/i.test(tt)) return 'fechamento';
    if (t.tipo === 'alerta-motivo' || /^\s*por que o d[óo]lar (subiu|caiu)/i.test(tt)) return 'motivo';
    if (t.tipo === 'expectativa' || /^\s*expectativa do d[óo]lar/i.test(tt)) return 'expectativa';
    return '';
  }
  function textosDoCarrossel(data) {
    var quando = function (t) { return new Date(t.publicadoEm || t.criadoEm).getTime(); };
    var ts = textosDoDia(data).filter(function (t) { return tipoDoCarrossel(t) && isFinite(quando(t)) && F.dataISO(t.publicadoEm || t.criadoEm) === data; }).sort(function (a, b) { return quando(a) - quando(b); });
    var out = [];
    ts.forEach(function (t) {
      out.push(t);
    });
    var ultMot = out.filter(function (t) { return tipoDoCarrossel(t) === 'motivo'; }).pop();
    return out.filter(function (t) { return tipoDoCarrossel(t) !== 'motivo' || t === ultMot; });
  }
  // mais recente primeiro; empate de horário mantém a ordem de chegada
  function ordenarCartoes(cs) {
    return cs.map(function (c, i) { return { c: c, i: i, t: new Date(c.em).getTime() || 0 }; }).sort(function (a, b) { return b.t - a.t || a.i - b.i; }).map(function (o) { return o.c; });
  }
  // a razão em uma frase: no fechamento, o "Em uma frase"; no "Por que", o resumo sem o número (que já está grande no topo)
  function fraseDoCarrossel(t, tp) {
    var lim = function (x) { return semEmoji(String(x || '').replace(/[*_]/g, '')).replace(/[▲▼]/g, '').replace(/\s+/g, ' ').trim(); }, m;
    if (tp === 'fechamento' && (m = /^\*em uma frase:?\*:?\s*(.+)$/im.exec(t.texto || ''))) { var f = lim(m[1]); return f.charAt(0).toUpperCase() + f.slice(1); }
    var r = lim(t.resumo || '').replace(/^d[óo]lar (sobe|sobre|cai|recua|avança|fecha|fechou)[^:]*:\s*/i, '').replace(/^d[óo]lar fechou em (alta|queda) de [\d,]+%,?\s*/i, '');
    return r ? r.charAt(0).toUpperCase() + r.slice(1).replace(/\.?$/, '.') : '';
  }
  // expectativa da manhã: o destaque do dia (hora, dado e o esperado grande) e os termômetros do pré-mercado
  function expectativaDoTexto(txt) {
    var lim = function (x) { return semEmoji(String(x || '').replace(/[*_]/g, '')).replace(/\s+/g, ' ').trim(); };
    var ls = String(txt || '').replace(/\r/g, '').split('\n'), out = { destaque: '', esperado: '', sobre: '', termo: [] }, emT = false;
    ls.forEach(function (l, i) {
      var c = lim(l);
      if (/^term[ôo]metros/i.test(c)) { emT = true; return; }
      // 21/12: a linha depois da lista dos termômetros (o "Destaque do dia") também é lida; antes ela só fechava a lista e se perdia
      if (emT && !/^[•\-]/.test(l.trim())) { if (!c) return; emT = false; }
      if (emT) {
        var m = /^[•\-]\s*([^:]+):\s*(.+)$/.exec(c); if (!m) return;
        var k = m[1].trim(), p = /\(([A-Z0-9]{2,6})\)/.exec(k), k2 = /^\(?([A-Z0-9]{2,6})\b/.exec(k);
        // rótulo curto para caber lado a lado (sigla quando houver)
        k = p ? p[1] : k2 ? k2[1] : /d[óo]lar global/i.test(k) ? 'DXY' : /juros/i.test(k) ? 'Juros EUA' : /nasdaq/i.test(k) ? 'Nasdaq' : /brent|petr[óo]leo/i.test(k) ? 'Brent' : /s&p/i.test(k) ? 'S&P 500' : k.replace(/\s*\(.*\)\s*$/, '');
        var v = m[2], pc = /\(?([+\-−]?\d+(?:,\d+)?%)\)?/.exec(v), par = /\(([^)]*)\)/.exec(v), seta = /▲/.test(v) ? '▲ ' : /▼/.test(v) ? '▼ ' : '';
        v = pc ? seta + pc[1].replace(/^[+\-−]/, '') : seta + (par ? par[1] : v.replace(/[▲▼]/g, '')).trim().replace(/^(em|leve)\s+/i, '');
        out.termo.push({ k: k, v: v.trim() });
      }
      if (/^destaque do dia$/i.test(c) && ls[i + 1]) {
        out.destaque = lim(ls[i + 1]).replace(/\s*(→|->)\s*/g, ' · ');
        // só vira número grande quando o esperado é uma porcentagem ("+0,25 ponto lá e Selic mantida" fica de fora)
        var e = /esperad[oa]s?:?\s*([+\-−]?\d+(?:,\d+)?\s*%)\s*(.{0,30})$/i.exec(lim(ls[i + 2] || ''));
        if (e) { out.esperado = e[1].replace(/\s+/g, ''); out.sobre = ('esperado ' + e[2]).replace(/\.$/, '').trim(); }
      }
    });
    return out;
  }
  // ---------- Mesa (15/12, redesenho) ----------
  function mesaTopo2(d, dias, diaSel) {
    var i = dias.map(function (x) { return x.data; }).indexOf(diaSel), ant = dias[i + 1], prox = dias[i - 1];
    var pp = F.partesBR(diaSel + 'T12:00:00-03:00'), rot = maiuscula(pp.weekday.replace('-feira', '')) + ', ' + (+pp.day) + ' de ' + MESES_LONGO[+pp.month - 1];
    // 16/12 (Diego): sem o título grande "Mesa"; a aba acesa na doca já diz onde a pessoa está. A data abre a tela.
    return '<h1 class="sr">Notícias</h1>' +
      '<div class="mesa-datas"><button type="button" data-mesa-ir="' + (ant ? ant.data : '') + '"' + (ant ? '' : ' disabled') + ' aria-label="Dia anterior"><svg viewBox="0 0 12 12"><path d="M7.5 2.5L4 6l3.5 3.5"/></svg></button>' +
      '<b>' + esc(diaSel === hojeData(d) && diaSel === SpotDados.hojeBR() ? 'Hoje, ' + (+pp.day) + ' de ' + MESES_LONGO[+pp.month - 1] : rot) + '</b>' +
      '<button type="button" data-mesa-ir="' + (prox ? prox.data : '') + '"' + (prox ? '' : ' disabled') + ' aria-label="Próximo dia"><svg viewBox="0 0 12 12"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg></button></div>';
  }
  // A expectativa do dólar do dia fica em destaque, ao lado do áudio do Diego (microfone ao fundo e a foto dele)
  function mesaAtalhos2(data) {
    var ex = textosDoDia(data).filter(function (t) { return t.tipo === 'expectativa'; }).pop();
    var au = midiaDoDia(data).filter(function (m) { return m.tipo === 'audio'; }).pop();
    if (!ex && !au) return '';
    var h = '<div class="mesa-atalhos">';
    if (ex) h += '<button type="button" class="ma ma-exp" data-mesa-item="' + esc('tx:' + data + ':' + ex.id) + '"><span class="ma-fundo" style="background-image:url(&quot;imagens/atalho-nota.jpg&quot;)"></span>' +
      '<small>' + horaDe(ex.publicadoEm || ex.criadoEm) + ' · Observações</small><b>Expectativa do dólar</b></button>';
    if (au) h += '<button type="button" class="ma ma-audio" data-midia="' + esc(au.id) + '"><span class="ma-fundo" style="background-image:url(&quot;imagens/atalho-microfone.jpg&quot;)"></span>' +
      '<small>' + horaDe(au.em) + ' · Áudio</small><span class="ma-l"><img src="imagens/diego.jpg" alt=""><span><b>Leitura do Diego</b><em><i class="ma-play"></i>' + esc(au.dur || 'Ouvir') + '</em></span></span></button>';
    return h + '</div>';
  }
  var MESA_FILTROS = [['tudo', 'Tudo'], ['obs', 'Observações'], ['dado', 'Dados e termômetros'], ['noticia', 'Notícias'], ['midia', 'Áudios e vídeos']];
  function mesaFiltros2() {
    var f = estado.mesaFiltro || 'tudo';
    return '<div class="mesa-filtros" role="tablist">' + MESA_FILTROS.map(function (x) { return '<button type="button" role="tab" aria-selected="' + (f === x[0]) + '" data-mesa-filtro="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  // 21/12 (Diego): a Mesa e a Agenda da versão nova levam aos Stories. Na Mesa, o destaque do alto é a Expectativa do
  // dia e o áudio (o cartão de foto do fato do dia já está nos Stories); embaixo, a lista dos fatos do dia, sem botão de
  // enviar: tocar num item abre a sequência dos Stories naquele item, e lá tem o Enviar. A Agenda segue a mesma lógica.
  function diasDaMesaAg3(d, ignorarEscolha) {
    var vids = (EXTRA.videos || []).filter(function (v) { return temVideo(v); });
    var dias = diasDaFita(d, 40).slice().reverse();
    if (!dias.some(function (x) { return x.data === hojeData(d); })) dias.unshift({ data: hojeData(d), d: d });
    var temAlgo = AG5 ? function (x) { return slidesMesaAg3(x.data).length > 0; } : function (x) { return textosDoCarrossel(x.data).length > 0 || textosDoDia(x.data).length > 0 || (x.d && fatosDoDia(x.d).length > 0) || vids.some(function (v) { return F.dataISO(v.em) === x.data; }); };
    var cheio = null; dias.some(function (x) { if (temAlgo(x)) { cheio = x; return true; } return false; });
    var dia = !ignorarEscolha && estado.mesaDia && dias.some(function (x) { return x.data === estado.mesaDia; }) ? estado.mesaDia : (cheio || dias[0]).data;
    return { dias: dias, dia: dia };
  }
  function chaveAudioAg3(m) { return 'au:' + m.id; }
  function linhaMesaAg3(s) {
    if (s.midia && s.midia.v) return { tag: 'Vídeo do Diego', tit: s.midia.titulo };
    if (s.midia) return { tag: 'Áudio do Diego', tit: s.midia.titulo && !/^áudio do diego$/i.test(s.midia.titulo) ? s.midia.titulo : 'Leitura do Diego' };
    var pz = s.chave.split(':'), data = pz[1], id = pz.slice(2).join(':');
    if (pz[0] === 'tx') { var t = textosDoDia(data).filter(function (y) { return String(y.id) === id; })[0]; if (!t) return null;
      return { tag: t.tipo === 'expectativa' ? 'Expectativa do dólar' : 'Observações do Diego', tit: t.tipo === 'expectativa' ? 'Expectativa do dólar hoje' : semEmoji(String(t.titulo || '').replace(/\s*-\s*\d{2}\/\d{2}\s*$/, '')), exp: t.tipo === 'expectativa', t: t }; }
    var x = diaDaChave(data), f = x && fatosDoDia(x.d).filter(function (y) { return String(y.id) === id; })[0]; if (!f) return null;
    var ev = (x.d.agenda || []).filter(function (e) { return e.id === f.id; })[0];
    return { tag: (f.agenda ? (ev && ev.resultado ? 'Dado divulgado' : 'Dado') : (f.fonte || 'Mercado')) + (ev && ev.pais && PAIS[ev.pais] ? ' · ' + (ev.pais === 'US' ? 'EUA' : PAIS[ev.pais]) : ''), tit: semEmoji(f.titulo || ''), sub: f.frase || '' };
  }
  // a frase do dia, nas palavras do próprio Fechamento ("Em uma frase")
  function fraseFechamento(t) { var m = /^\s*\*?Em uma frase:?\*?:?\s*(.+)$/im.exec(String(t && t.texto || '')); return m ? maiuscula(semEmoji(m[1].replace(/[*_]/g, ''))) : ''; }
  // ---------- Notícias, Agenda e Cotações no padrão único (29/12, aprovado pelo Diego) ----------
  // O mesmo topo, um quadro só no destaque e a mesma linha de lista das outras telas (lib/padrao.css).
  function banN(cod) { cod = cod === 'USBR' ? 'US' : cod; if (cod === 'CN') return SpotCalendario.bandeira('CN', 28).replace('class="bd8"', 'class="n-ban"'); return bandeira(cod, 28).replace('class="flag"', 'class="n-ban"').replace('0 0 30 20', (cod === 'US' ? 0 : 5) + ' 0 20 20').replace(/ height="\d+"/, ' height="28"'); }
  var EU_N = '<img src="imagens/diego.jpg" alt="">', PLAY_N = '<u class="n-pl"><svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M1 1.2v11.6L11 7z"/></svg></u>';
  function topoN(t, d, volta) { return '<div class="n-tt">' + (volta ? '<button type="button" class="n-vt" data-sub-volta aria-label="Voltar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' : '') + '<h1>' + t + '</h1>' + (d || '') + '</div>'; }
  function novoN(k) { return k && abertosMesa().k.indexOf(k) < 0 ? '<i class="nv" aria-label="ainda não visto"></i>' : ''; }
  function horaN(iso) { return horaDe(iso).replace(/h00$/, 'h'); }
  function paisN(cod) { return cod === 'EU' ? 'zona do euro' : PAIS[cod] || ''; }
  // o país já está na bandeira: "EUA: vendas no varejo" vira "Vendas no varejo"
  function semPaisN(t, cod) { t = semEmoji(String(t || '')); return cod ? maiuscula(t.replace(/^(zona do euro|eua|estados unidos|brasil|china|alemanha)\s*:\s*/i, '')) : t; }
  // O número principal de um resultado e como ele veio, tirados da frase. Sem certeza, não mostra número nenhum
  // (a frase inteira continua nos Stories). Nunca inventa: só copia o que está escrito.
  function numeroN(frase) {
    var fr = String(frase || '').replace(/[*_]/g, '').trim(), a = fr.split(/;|\.\s/)[0], N = '[-−+]?\\d+(?:[.,]\\d+)*', m, v = '';
    var neg = /^(?:\S+\s+){0,3}?(queda|ca[ií]\S*|recu\S*|baixa)(?=\s)/i, pos = /^(?:\S+\s+){0,3}?(alta|sub\S*|avan\S*|cresc\S*)(?=\s)/i;
    if (/^\D*(?:proje[çc]|meta )/i.test(a)) return null; // projeção não é resultado
    if ((m = new RegExp('^(super[áa]vit|saldo positivo|entrada(?: l[íi]quida)?|d[ée]ficit|sa[íi]da(?: l[íi]quida)?)(?: de)? (US\\$|R\\$) (' + N + ') (bilh|milh)', 'i').exec(a))) v = (/^(d|sa[íi]da)/i.test(m[1]) ? '−' : '+') + m[2] + ' ' + m[3] + (m[4].toLowerCase() === 'bilh' ? ' bi' : ' mi');
    else if ((m = new RegExp('^(' + N + '%?)( mil(?:h[õo]es)?)?(?=[\\s,.]|$)').exec(a))) v = m[1] + (m[2] || '');
    else if ((m = new RegExp('^est[áa]vel\\b.*\\((' + N + '%)\\)', 'i').exec(a))) v = m[1];
    else if ((neg.test(a) || pos.test(a)) && (m = new RegExp('^\\D{0,40}?(?:' + N + '[^,(]{0,24}, )?para (' + N + '%?)(?: a (' + N + '%))?', 'i').exec(a))) v = m[1] + (m[2] ? ' a ' + m[2] : '');
    else if ((neg.test(a) || pos.test(a)) && (m = new RegExp('^\\D*?(?:-\\d+\\D+?)?(' + N + '%)').exec(a)) && m[0].length < 48) v = (neg.test(a) ? '−' : '+') + m[1].replace(/^[-−+]/, '');
    else if ((m = new RegExp('^[^,(]{0,34}?(?:mantida em|em|de) (' + N + '%)', 'i').exec(a))) v = m[1];
    if (!v) return null;
    var c = /\b(acima|abaixo)\s+d[aoe]s?\s+[^;]{0,40}?(?:espera|proje|previs|consenso|estim)/i.exec(a), s = c ? c[1].toLowerCase() : /em linha|dentro d[ao]|como esperado/i.test(a) ? 'em linha' : '';
    if (!s && (m = new RegExp('mercado esperava[^;.]*?para (' + N + ')', 'i').exec(fr))) { var n = function (x) { return parseFloat(x.replace('−', '-').replace(/[^\d,-]/g, '').replace(',', '.')); }, d = n(v) - n(m[1]); s = d > 0 ? 'acima' : d < 0 ? 'abaixo' : 'em linha'; }
    return { v: v.replace(/^-/, '−'), s: s };
  }
  function valorN(ev) { var q = ev && ev.resultado && numeroN(ev.resultado.frase); return q ? { v: esc(q.v), w: q.s } : {}; }
  // o título da Expectativa: "8h25 · Boletim Focus" vira "Destaque do dia: Boletim Focus às 8h25"
  function destaqueN(x) { x = String(x || '').replace(/^(brasil|eua|estados unidos|zona do euro|china)\s*·\s*(.)/i, function (q, p, l) { return l.toUpperCase(); }); var m = /^(\d{1,2}h\d{0,2})\s*·\s*(.+)$/.exec(x || ''); return !x ? 'O que esperar do dólar hoje' : 'Destaque do dia: ' + (m ? m[2] + (/^1h/.test(m[1]) ? ' à ' : ' às ') + m[1] : x); }
  // ---------- Notícias: só o que já saiu, um dado por linha (29/12, aprovado pelo Diego) ----------
  // os itens do dia, prontos para a linha: y o slide, ln o texto, ev o dado, t o título limpo, v e w o número e como ele veio
  function itensN(d, dia) {
    return slidesMesaAg3(dia).filter(function (y) { return !y.analise; }).map(function (y) {
      var ln = linhaMesaAg3(y), ev = y.ev, q, o; if (!ln) return null; o = { y: y, ln: ln, ev: ev, t: ln.tit, v: '', w: '' };
      if (y.midia) return o;
      if (ln.t) o.t = o.t.replace(/^\s*(resultado|expectativa)\s*·\s*/i, '').replace(/\s*·\s*(resultado|expectativa)\s*$/i, '').replace(/\s+-\s+\d{2}\/\d{2}(?=\s|$)/, '').replace(/\s*\(atualizado[^)]*\)/i, '');
      if (ev) { o.t = semPaisN(ev.titulo, ev.pais); q = ev.resultado && numeroN(ev.resultado.frase); if (q) { o.v = q.v; o.w = q.s; } }
      else if (ln.t && ln.t.tipo === 'vies') o.v = sentidoN(ln.t.texto);
      return o;
    }).filter(Boolean);
  }
  // "*leve baixa* ▼ na abertura" vira "leve baixa", ao lado do Viés
  function sentidoN(x) { var m = /\*([^*\n]*(?:alta|baixa|queda|est[áa]vel|estabilidade|de lado|neutr)[^*\n]*)\*/i.exec(String(x || '').replace(/^\s*\*vi[ée]s[^\n]*\n/i, '')), v = m ? m[1].replace(/[▲▼:.]/g, '').trim().toLowerCase() : ''; return v.length <= 22 ? v : ''; }
  // o alto: depois do fechamento é ele; antes, o destaque do dia assim que sai; de manhã, a Expectativa
  function altoN(d, dia, its) {
    var x = diaDaChave(dia), fe = null, dd = null, ex = null;
    its.forEach(function (it) { var t = it.ln.t; if (t && t.tipo === 'fechamento') { var q = fechamentoDoTexto(t, dia, horaDe(it.y.em)); if (q) fe = { it: it, fc: q }; } if (it.ln.exp) ex = { it: it }; if (it.ev && x && it.ev.id === x.d.destaqueEvento) dd = { it: it, ev: it.ev }; });
    return fe || dd || ex;
  }
  // o apoio do dado no alto: a leitura da Mesa, sem repetir se veio acima ou abaixo; sem ela, a frase do resultado
  function apoioN(it) {
    var m = it.ln.t && /^\s*\*?Leitura:?\*?:?\s*(.+)$/im.exec(it.ln.t.texto || ''), f = m ? semEmoji(m[1].replace(/[*_]/g, '')).split(/(?<=[.!?])\s+/).filter(function (q) { return !/em linha|acima|abaixo|como esperado/i.test(q); })[0] : '';
    f = f || (it.v ? '' : it.ev && it.ev.resultado && it.ev.resultado.frase || ''); return f ? maiuscula(primeiras(f, 130)) : '';
  }
  function renderNoticiasN(d) {
    var p = $('#p-mesa'); if (!p) return;
    var dm = diasDaMesaAg3(d), dias = dm.dias, dia = dm.dia, hj = dia === hojeBR(), i = dias.map(function (x) { return x.data; }).indexOf(dia), nv = function (k) { return hj ? novoN(k) : ''; };
    var its = itensN(d, dia), alto = altoN(d, dia, its);
    var pp = F.partesBR(dia + 'T12:00:00-03:00'), dd = dia.slice(8, 10) + '/' + dia.slice(5, 7), seta = function (x, a, r) { return '<button type="button" data-mesa-ir="' + (x ? x.data : '') + '"' + (x ? '' : ' disabled') + ' aria-label="' + r + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + a + '"/></svg></button>'; };
    var html = topoN('Notícias', '<span class="n-dia">' + seta(dias[i + 1], 'M15 5l-7 7 7 7', 'Dia anterior') + '<b>' + (hj ? 'Hoje' : maiuscula(pp.weekday.replace('-feira', '').slice(0, 3))) + ', ' + dd + '</b>' + seta(dias[i - 1], 'M9 5l7 7-7 7', 'Próximo dia') + '</span>');
    var at = function (it) { return 'data-ag3-st="' + esc(it.y.chave) + '" data-ag3-dia="' + dia + '" data-mesa-item="' + esc(it.y.chave) + '"'; };
    if (alto) {
      var it0 = alto.it, fc = alto.fc, ev = alto.ev, ft = null, ap; try { ft = fotoDaChave(it0.y.chave); } catch (z) {}
      html += '<button type="button" class="n-qd cf" ' + at(it0) + '><i class="n-qf" aria-hidden="true" style="background-image:url(&quot;' + esc((ft && ft.url) || 'imagens/atalho-nota.jpg') + '&quot;)"></i><small>' + nv(it0.y.chave) + esc(horaDe(it0.y.em)) + (fc ? '' : ev ? ', destaque do dia' + (/^(US|EU|CN)$/.test(ev.pais) ? ' · ' + paisN(ev.pais) : '') : ', expectativa do dólar') + '</small>';
      if (fc) html += '<strong>Fechamento do dólar</strong><b class="n-gd ' + fc.cor + '">' + esc(triVar(fc.num, fc.cor)) + (fc.selo ? '<em class="f9-selo">' + esc(fc.selo === 'Andando de lado' ? 'De lado' : fc.selo) + '</em>' : '') + '</b><span class="f9-par"><span><small>Fechou em</small><b>' + esc(fc.cotacao) + '</b></span>' + (fc.ontem ? '<span><small>Fechamento anterior</small><b>' + esc(fc.ontem) + '</b></span>' : '') + '</span>' + (fraseFechamento(it0.ln.t) ? '<p>' + esc(fraseFechamento(it0.ln.t)) + '</p>' : '');
      else if (ev) { ap = apoioN(it0); html += '<strong>' + esc(it0.t) + '</strong>' + (it0.v ? '<b class="n-gd">' + esc(it0.v) + (it0.w ? '<em>' + esc(it0.w) + (it0.w === 'em linha' ? ' com o esperado' : ' do esperado') + '</em>' : '') + '</b>' : '') + (ap ? '<p>' + esc(ap) + '</p>' : ''); }
      else html += '<strong>' + esc(destaqueN(expectativaDoTexto(it0.ln.t.texto).destaque)) + '</strong>';
      html += '</button>';
    }
    its.forEach(function (it) { var m = it.y.midia; if (m) html += linhaN({ c: 'n-md', i: '<img src="' + esc(m.capa || 'imagens/diego.jpg') + '" alt="">', t: esc(it.t), s: nv('md:' + m.id) + esc(horaDe(m.em)) + (m.v ? ', vídeo do Diego' : '') + (m.dur ? ', ' + esc(m.dur) : ''), f: PLAY_N, a: 'data-midia="' + esc(m.id) + '"' }); });
    var lin = its.filter(function (it) { return !(alto && it === alto.it) && !it.y.midia; }).sort(function (a, b) { return new Date(b.y.em || 0) - new Date(a.y.em || 0); });
    html += secN('Fatos do dia', lin.length ? lin.length + (lin.length === 1 ? ' item' : ' itens') : '') + (lin.length ? lin.map(function (it) {
      var pa = it.ev && it.ev.pais, dot = nv(it.y.chave), sub = [it.y.em ? horaDe(it.y.em) : '', it.ev ? pa ? paisN(pa) : '' : it.ln.t ? 'Mesa' : it.ln.tag].filter(Boolean).join(', ');
      return linhaN({ c: dot ? 'n-nv' : '', i: it.ev ? pa ? banN(pa) : icN('nota') : it.ln.t ? EU_N : icN('nota'), t: esc(it.t), s: dot + esc(sub), v: esc(it.v), w: it.w, a: at(it) });
    }).join('') : '<p class="n-ap">' + (alto || !hj ? 'Nada mais por aqui.' : 'Ainda não saiu nada hoje. O que vem está na Agenda.') + '</p>') + LINHA_COT + RODAPE;
    var rl = $('#rolagem'), y0 = rl && !p.hidden ? rl.scrollTop : 0;
    p.innerHTML = '<div class="n-pg">' + telaUSD(html) + '</div>'; if (y0) rl.scrollTop = y0;
    if (EM_WEB) setTimeout(guiaMesa, 0);
  }
  // ---------- Agenda: só o que vem (29/12, aprovado pelo Diego) ----------
  // No alto o dado mais forte do dia, embaixo dele o feriado e depois os próximos, do mais perto ao mais longe
  var ENV_N = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8.5 7.5 12 4l3.5 3.5"/><path d="M6 11v8h12v-8"/></svg>';
  function bansN(ps) { ps = ps.slice(0, 2); return ps.length > 1 ? '<span class="n-duo">' + ps.map(banN).join('') + '</span>' : banN(ps[0] || 'BR'); }
  function asN(h) { return (/^1h/.test(h) ? ' à ' : ' às ') + h; }
  function minN(t) { return /^[A-ZÀ-Ú][a-zà-ú]+(\s|$)/.test(t) && !/^(Caged|Copom|Fed|Selic|Focus|Payroll|Congresso)\b/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
  function juntaN(l) { return l.map(function (i, n) { return (n ? n === l.length - 1 ? ' e ' : ', ' : '') + (n ? minN(i.nome) : i.nome); }).join(''); }
  function previsaoN(x) { var m = /(?:previs[ãa]o|proje[çc][ãa]o)(?: de)?:?\s+((?:[^.;)]|\.(?=\d))+)/i.exec(String(x || '')); return m ? 'Previsão: ' + m[1].trim() : ''; }
  function textoAgendaN() { var d = estado.dados; return d && hojeData(d) === hojeBR() ? ordemN(hojeData(d)).agenda : null; }
  function enviarAgendaN() { var t = textoAgendaN(), i = t && infoDaLinha('tx:' + hojeData(estado.dados) + ':' + t.id); if (!i) return; conta('toque/agenda-enviar'); enviarCartao(i); }
  function abrirCalendarioN(iso) { estado.agCal = true; if (iso && window.SpotCalendario) { SpotCalendario.estado.y = +iso.slice(0, 4); SpotCalendario.estado.m = +iso.slice(5, 7) - 1; } conta('toque/calendario'); if (estado.aba !== 'vem') irPara('vem'); estado.agCalV = (estado.agCalV || 0) + 1; renderAgendaN(estado.dados); $('#rolagem').scrollTop = 0; if (AG5_API && AG5_API.larga()) AG5_API.calendario(); }
  function corpoAgendaN(d) {
    var agora = agoraRef(d), hoje = F.dataISO(agora.toISOString()), hojeCedo = hojeData(d) === hoje, O = SpotOrdem, sl = slidesAgendaAg3(d, 40, 1), ag = agendaN(d), ds = O.destaque(ag, d.destaqueEvento, agora), usados = {}, html = '', alto = '', MES3 = 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ');
    var textos = (d.diego && d.diego.textos || []).filter(function (t) { return !t.publicadoEm || new Date(t.publicadoEm) <= agora; }), px = O.proximos(textos, hoje), fer = O.feriadoPerto(hoje), util = proximoUtil(hoje), falta = '';
    var qd = function (s, t, x, a, c) { return '<' + (a ? 'button type="button"' : 'div') + ' class="n-qd' + (c || '') + '" ' + (a || '') + '><small>' + esc(s) + '</small><strong>' + esc(t) + '</strong>' + (x ? '<p>' + esc(x) + '</p>' : '') + '</' + (a ? 'button' : 'div') + '>'; };
    var at = function (k) { return 'data-ag3-st="' + esc(k) + '" data-ag3-ag="1"'; }, dma = function (i) { return i.slice(8, 10) + '/' + i.slice(5, 7); }, sem = function (i) { return diaSemana(i); }, na = function (i) { return O.dist(hoje, i) === 1 ? 'amanhã' : (/^(s[áa]b|dom)/.test(sem(i)) ? 'no ' : 'na ') + sem(i); };
    var conta1 = function (em) { return (contagem(new Date(em) - agora) || 'hoje').replace(/^E/, 'e'); }, fecha = sl.filter(function (s) { return s.ev.fecha; })[0];
    var hojeTem = sl.some(function (s) { return F.dataISO(s.ev.em) === hoje && !s.ev.atrasado; });
    // 1) o destaque
    if (ds) {
      var e = ds.ev, h = horaN(e.em); usados['ev:' + e.id] = 1;
      alto = qd(ds.atrasado ? 'Previsto para ' + asN(h).trim().replace('às', 'as').replace('à ', 'a ') + ', ainda não chegou' : (ds.tipo === 'dia' ? 'Destaque do dia, ' : 'Próximo, ') + conta1(e.em) + (/^(US|EU|CN)$/.test(e.pais) ? ' · ' + paisN(e.pais) : ''), semPaisN(e.titulo, e.pais) + (ds.atrasado ? '' : asN(h)), e.descricao || '', at('ev:' + e.id));
    } else if (fecha) { usados[fecha.k] = 1; alto = qd('Próximo, ' + conta1(fecha.ev.em), fecha.ev.tit + asN(horaN(fecha.ev.em)), 'A taxa final do dia. O $pot conta como foi.', at(fecha.k)); }
    else if (px.length && px[0].comHora) { var i0 = px[0].itens.filter(function (i) { return i.hora; })[0]; i0.alto = 1; alto = qd('Próximo, ' + (O.dist(hoje, px[0].data) === 1 ? 'amanhã' : sem(px[0].data) + ', ' + dma(px[0].data)), i0.nome + asN(i0.hora.replace(/h00$/, 'h')), ''); }
    else if (px.length && !hojeTem && (!fer || px[0].data < fer.ini)) { px[0].itens.forEach(function (i) { i.alto = 1; }); alto = qd('Próximo, ' + na(px[0].data) + ', ' + dma(px[0].data), juntaN(px[0].itens), ''); }
    // 2) o feriado: segundo destaque; sem nenhum dado marcado, ele sobe
    var cal = function (i) { return 'data-ag-dia="' + i + '"'; }, ferN = fer && (fer.hoje ? 0 : O.dist(hoje, fer.ini)), ate = fer && fer.fim > fer.ini ? ', até ' + dma(fer.fim) : '';
    if (fer && !alto) { alto = fer.hoje ? qd('Hoje é feriado', fer.nome, O.efeitoFeriado(fer) + ate + '.', cal(fer.ini)) : qd('Próximo feriado, ' + (ferN === 1 ? 'amanhã' : 'em ' + ferN + ' dias'), fer.nome + ', ' + sem(fer.ini) + ', ' + dma(fer.ini), O.efeitoFeriado(fer) + ate + '.', cal(fer.ini)); }
    else if (fer) alto += '<button type="button" class="n-qd n-fer" ' + cal(fer.ini) + '>' + bansN(fer.paises) + '<span class="n-t"><small>' + (fer.hoje ? 'Hoje é feriado' : 'Feriado ' + (ferN < 7 ? na(fer.ini) : 'em ' + ferN + ' dias')) + '</small><b>' + esc(fer.nome) + '</b><small>' + esc(O.efeitoFeriado(fer) + ate) + '</small></span><span class="n-v"><b>' + +fer.ini.slice(8) + '</b><small>' + MES3[+fer.ini.slice(5, 7) - 1] + '</small></span></button>';
    // 3) os próximos
    var hj = sl.filter(function (s) { return F.dataISO(s.ev.em) === hoje && !usados[s.k]; }), ev2 = function (n) { return n + (n === 1 ? ' evento' : ' eventos'); };
    if (hj.length) html += secN('Ainda hoje', ev2(hj.length)) + hj.map(function (s) { var e = s.ev, m = (new Date(e.em) - agora) / 6e4, pv = previsaoN(e.desc); return linhaN({ i: e.fecha ? icN('rel') : e.pais ? banN(e.pais) : icN('cal'), t: esc(semPaisN(e.tit, e.pais)), s: esc(e.fecha ? 'A taxa final do dia' : e.atrasado ? 'Passou da hora, aguardando' : [m <= 60 ? contagem(m * 6e4) : '', pv].filter(Boolean).join('. ') || maiuscula(paisN(e.pais || 'BR'))), v: esc(horaDe(e.em)), a: at(s.k) }); }).join('');
    // dado de outro dia que já veio na agenda, com hora
    var outros = {}; sl.forEach(function (s) { var k = F.dataISO(s.ev.em); if (k !== hoje) (outros[k] = outros[k] || []).push(s); });
    Object.keys(outros).sort().forEach(function (k) { html += secN(maiuscula(O.dist(hoje, k) === 1 ? 'amanhã' : sem(k)) + ', ' + dma(k), ev2(outros[k].length)) + outros[k].map(function (s) { var e = s.ev; return linhaN({ i: banN(e.pais || 'BR'), t: esc(semPaisN(e.tit, e.pais)), s: esc(maiuscula(paisN(e.pais || 'BR'))), v: esc(horaDe(e.em)), a: at(s.k) }); }).join(''); });
    var sm = '';
    px.forEach(function (q) {
      if (outros[q.data]) return; var l = q.itens.filter(function (i) { return !i.alto; }); if (!l.length) return;
      if (q.comHora) { html += secN(maiuscula(O.dist(hoje, q.data) === 1 ? 'amanhã' : sem(q.data)) + ', ' + dma(q.data), '') + l.map(function (i) { return linhaN({ i: bansN(i.paises), t: esc(semPaisN(i.nome, i.paises[0])), s: esc(maiuscula(paisN(i.paises[0]))), v: esc(i.hora), f: 0 }); }).join(''); return; }
      // sem hora: uma linha por dia
      var ps = []; l.forEach(function (i) { i.paises.forEach(function (p) { if (ps.indexOf(p) < 0) ps.push(p); }); }); 
      sm += linhaN({ i: bansN(ps), t: esc(l[0].nome + (l[1] ? ' e ' + minN(l[1].nome) : '')), s: l[2] ? esc('E ' + l.slice(2).map(function (i) { return minN(i.nome); }).join(', ')) : esc(ps.map(paisN).map(maiuscula).join(' e ')), v: +q.data.slice(8), w: sem(q.data).slice(0, 3), f: 0 });
    });
    if (sm) html += secN('Na semana', '') + sm;
    // fim de semana, feriado e noite sem nada marcado: as próximas datas certas do calendário
    if (!hj.length && !Object.keys(outros).length && !px.some(function (q) { return q.comHora; })) {
      var ad = O.adiante(hoje, ponteAg5.juros9, 3, fer); if (!alto && ad.length) { var a0 = ad.shift(); alto = qd('Próxima data, em ' + O.dist(hoje, a0.data) + ' dias', a0.nome + ', ' + dma(a0.data), a0.x + '.', cal(a0.data)); }
      if (ad.length) html += secN('Mais adiante', '') + ad.map(function (a) { return linhaN({ i: bansN(a.paises), t: esc(a.nome), s: esc(a.x), v: +a.data.slice(8) + ' ' + MES3[+a.data.slice(5, 7) - 1], w: sem(a.data).slice(0, 3), a: cal(a.data) }); }).join('');
    }
    var antes6 = hojeBR() !== hojeData(d) && F.partesBR(agora.toISOString()).hour < 7 && !feriadoBR(hoje) && !/^(s[áa]b|dom)/.test(sem(hoje));
    if (!(px[0] && px[0].comHora) && (antes6 || !hj.length || !hojeCedo)) falta = 'Os dados de ' + (antes6 ? 'hoje' : util.amanha ? 'amanhã' : util.nome) + ', com a hora de cada um, saem às 6h.';
    return telaUSD(alto + html) + (falta ? '<p class="n-ap n-falta">' + falta + '</p>' : '');
  }
  function renderAgendaN(d) {
    var p = $('#p-vem'), c = !!estado.agCal; document.body.classList.toggle('ag-cal', c && estado.aba === 'vem'); var env = !c && textoAgendaN();
    var html = '<h1 class="sr">Agenda</h1><div class="n-cht"><div class="n-seg" role="tablist" aria-label="Agenda">' + ['Próximos', 'Calendário'].map(function (t, i) { return '<button type="button" role="tab" data-ag-cal="' + i + '" aria-selected="' + (c === !!i) + '">' + t + '</button>'; }).join('') + '</div>' + (env ? '<button type="button" class="n-env" data-ag-enviar aria-label="Enviar a agenda de hoje">' + ENV_N + '</button>' : '') + '</div>';
    if (c) { // o calendário não é refeito a cada cotação nova, para não perder o mês nem o dedo de quem está nele
      var oc = ponteAg5.opcCal && ponteAg5.opcCal(), kc = oc && oc.hoje + '|' + (estado.agCalV || 0); if (!oc || (p.querySelector('.n-cal') && p.dataset.cal === kc)) return;
      p.innerHTML = '<div class="n-pg">' + html + '<div class="n-cal"></div>' + RODAPE_ABA + '</div>'; SpotCalendario.folha(p.querySelector('.n-cal'), oc); p.dataset.cal = kc; return;
    }
    var rl = $('#rolagem'), y0 = rl && !p.hidden ? rl.scrollTop : 0;
    p.innerHTML = '<div class="n-pg">' + html + blocoAviso(d) + corpoAgendaN(d) + RODAPE_ABA + '</div>'; if (y0) rl.scrollTop = y0;
    if (EM_WEB) setTimeout(guiaMesa, 0);
  }
  document.addEventListener('click', function (e) {
    if (!AG5 || !e.target.closest) return; var b = e.target.closest('[data-ag-cal],[data-ag-enviar],[data-ag-dia]'); if (!b) return;
    if ('agEnviar' in b.dataset) return enviarAgendaN(); if (b.dataset.agDia) return abrirCalendarioN(b.dataset.agDia);
    var c = b.dataset.agCal === '1'; if (c === !!estado.agCal) return; estado.agCal = c; if (c) conta('toque/calendario'); renderAgendaN(estado.dados); $('#rolagem').scrollTop = 0; var f = $('#p-vem [data-ag-cal="' + (c ? 1 : 0) + '"]'); if (f) f.focus({ preventScroll: true });
  });
  // Cotações: o que é cada indicador, em poucas palavras; a hora ou a data entra só quando diz algo que o título da parte não diz
  var OQUE_N = { ptax: 'Venda', ptaxeur: 'Venda', ibov: 'Pontos', ewz: 'Brasil em Nova York', eem: 'Emergentes em Nova York', dxy: 'Dólar no mundo', ust10: 'Juros dos EUA', nqf: 'Bolsa dos EUA', esf: 'Bolsa dos EUA' };
  function cotacaoN(it, rad) {
    var v = valorItem(it), pc = it.variacaoPct, cor = sinalItem(it), dt = String(it.detalhe || ''), s = OQUE_N[it.id] || '';
    if (it.minima != null && it.maxima != null) s = 'Mín ' + F.num(it.minima, 3) + ', máx ' + F.num(it.maxima, 3);
    else if (rad && dt && !/^(agora|às \d)/i.test(dt)) s = /em Nova York$/i.test(dt) ? (/^Pregão/i.test(dt) ? s : dt) : s ? s + ', ' + dt.charAt(0).toLowerCase() + dt.slice(1) : dt;
    else if (!rad && /^ptax/.test(it.id) && /\d{2}\/\d{2}$/.test(dt)) s += ', ' + dt.slice(-5); // a PTAX diz de que dia é
    else if (!s) s = dt.replace(/\s*·\s*\d{2}\/\d{2}$/, '');
    var w = pc == null ? '' : pc === 0 ? 'estável' : '<em class="' + cor + '">' + F.pct(pc, true) + '</em>';
    if (v == null) { v = w; w = ''; } if (!v) w = it.grupo === 'agenda' ? (antesNY() ? 'abre às ' + aberturaNY().txt : 'sem número') : 'não encontrado';
    return linhaN({ i: banN(it.pais), t: esc(it.nome), s: esc(s), v: v ? (/^</.test(v) ? v : esc(v)) : '', w: w, f: 0 });
  }
  function renderCotacoesN(d, fe, te, datas, hj) {
    var vis = te.itens.filter(visivel).map(radarVivo), vivo = vis.some(function (x) { return x.detalhe === 'Agora'; }), h0 = vis.map(function (x) { return /^às (\d{1,2}h\d*)/i.exec(x.detalhe || ''); }).filter(Boolean)[0];
    var html = topoN('Cotações', '', 1) + blocoAviso(d) + '<div class="n-dois"><div>' + secN('Fechamento', '').replace('</h2>', seletorData(datas, fe.data, hj) + '</h2>') + (fe.aviso ? '<p class="n-ap">' + esc(fe.aviso) + '</p>' : '') + fe.itens.filter(visivel).map(function (it) { return cotacaoN(it); }).join('') +
      '</div><div>' + secN('No radar', vivo ? 'agora' : h0 ? 'às ' + h0[1] : 'hoje cedo').replace('<h2', '<h2 id="termometros"') + vis.filter(function (x) { return x.grupo === 'agenda'; }).concat(vis.filter(function (x) { return x.grupo !== 'agenda'; })).map(function (it) { return cotacaoN(it, 1); }).join('');
    var JR = jurosAtuais(), ds = function (o) { return o && o.desde ? 'Desde ' + o.desde.slice(8, 10) + '/' + o.desde.slice(5, 7) + '/' + o.desde.slice(0, 4) : 'Taxa atual'; }, J = EXTRA.juros || {};
    html += secN('Juros', 'ao ano').replace('<h2', '<h2 id="juros"') + linhaN({ i: banN('BR'), t: 'Selic', s: ds(J.selic), v: esc(JR.selic), f: 0 }) + linhaN({ i: banN('US'), t: 'Fed', s: ds(J.fed), v: esc(JR.fed), f: 0 }) + '</div></div>';
    if (fe.itens.some(function (it) { return it.minima != null; })) html += '<p class="n-ap n-pe">Mínima e máxima vêm das cotações registradas com horário. Entre um ponto e outro o dólar pode ter ido mais longe.</p>';
    $('#p-consulta').innerHTML = '<div class="n-pg">' + telaUSD(html + RODAPE) + '</div>';
  }
  function renderMesa3(d) {
    if (AG5) return renderNoticiasN(d);
    var p = $('#p-mesa'); if (!p) return;
    var dm = diasDaMesaAg3(d), dias = dm.dias, dia = dm.dia, x = dias.filter(function (y) { return y.data === dia; })[0], s = (x && x.d && x.d.serie) || [];
    var sl = slidesMesaAg3(dia).filter(function (y) { return !y.analise; }), html = mesaTopo2(d, dias, dia); // a resposta do "Por que mexeu?" mora na Agora e no Story
    // 21/12 (Diego): o que a pessoa ainda não viu hoje fica com a bolinha azul, e o $pot vai até ele (guiaMesa)
    var vistos = abertosMesa().k, ehHj = dia === hojeBR(), nv = function (k) { return ehHj && k && vistos.indexOf(k) < 0 ? '<i class="nv" aria-label="ainda não visto"></i>' : ''; };
    var ex = null, md = [];
    sl.forEach(function (it) { var ln = linhaMesaAg3(it); it.ln = ln; if (ln && ln.exp) ex = it; if (it.midia) md.push(it); });
    // 27/12 (Diego): como na loja, o cartão do alto é o mais recente: depois do Fechamento é ele, com a variação grande; a Expectativa desce para a lista
    var fc = null; if (AG5) sl.forEach(function (it) { if (!it.ln || !it.ln.t || it.ln.t.tipo !== 'fechamento') return; var q = fechamentoDoTexto(it.ln.t, dia, horaDe(it.em)); if (q) { fc = q; ex = it; } });
    // destaque: a Expectativa do dia e, do mais novo ao mais cedo, os áudios e os vídeos do Diego
    if (ex || md.length) {
      html += '<section class="me3-dest">';
      if (ex) {
        var e = fc ? null : expectativaDoTexto(ex.ln.t.texto), ft = null; try { ft = fotoDaChave(ex.chave); } catch (z) {}
        html += '<button type="button" class="me3-hero" data-ag3-st="' + esc(ex.chave) + '" data-ag3-dia="' + dia + '" data-mesa-item="' + esc(ex.chave) + '">' +
          '<span class="me3-foto" aria-hidden="true" style="background-image:url(&quot;' + esc((ft && ft.url) || 'imagens/atalho-nota.jpg') + '&quot;)"></span>' +
          (fc ? '<span class="me3-eti">' + nv(ex.chave) + esc(horaDe(ex.em)) + ' · Fechamento do câmbio</span>' +
            '<span class="me3-fech"><b class="' + fc.cor + '">' + esc(triVar(fc.num, fc.cor)).replace(/^([▲▼]) /, '<i>$1</i>') + '</b><em class="' + fc.cor + '">' + (fc.selo === 'Andando de lado' ? 'De lado' : fc.selo) + '</em></span>' +
            '<span class="me3-termo"><span><small>Fechou em</small><b>' + esc(fc.cotacao) + '</b></span>' + (fc.ontem ? '<span><small>Fechamento anterior</small><b>' + esc(fc.ontem) + '</b></span>' : '') + '</span>' +
            (fraseFechamento(ex.ln.t) ? '<span class="me3-frase">' + esc(fraseFechamento(ex.ln.t)) + '</span>' : '')
          :
          '<span class="me3-eti">' + nv(ex.chave) + esc(horaDe(ex.em)) + ' · Expectativa do dólar</span>' +
          '<b class="me3-tit">' + esc(e.destaque ? 'Destaque do dia: ' + e.destaque : 'O que esperar do dólar hoje') + '</b>' +
          (e.termo.length ? '<span class="me3-termo">' + e.termo.slice(0, 3).map(function (q) { return '<span><small>' + esc(q.k) + '</small><b>' + esc(q.v) + '</b></span>'; }).join('') + '</span>' : '')) +
          '<span class="me3-ver">Ver a sequência do dia' + SETA_D + '</span></button>';
      }
      md.forEach(function (it) {
        var m = it.midia;
        html += '<button type="button" class="me3-audio" data-midia="' + esc(m.id) + '"><img src="' + esc(m.capa || 'imagens/diego.jpg') + '" alt="" width="44" height="44">' +
          '<span><small>' + nv('md:' + m.id) + esc(horaDe(m.em)) + ' · ' + it.ln.tag + '</small><b>' + esc(it.ln.tit) + '</b></span>' +
          '<span class="me3-dur">' + esc(m.dur || '') + '</span><i class="me3-play" aria-hidden="true"></i></button>';
      });
      html += '</section>';
    }
    // a lista: tudo do dia, do mais novo ao mais cedo (o que está no destaque fica fora)
    var lin = sl.filter(function (it) { return it !== ex && !it.midia && it.ln; });
    lin.sort(function (a, b) { return new Date(b.em || 0) - new Date(a.em || 0); });
    html += '<section class="me3-lista ag3-bloco"><h2 class="me3-h">Fatos do dia<small>' + lin.length + (lin.length === 1 ? ' item' : ' itens') + '</small></h2>';
    html += lin.length ? lin.map(function (it) {
      var v = precoNaHora(s, it.em);
      var at = 'data-ag3-st="' + esc(it.chave) + '" data-ag3-dia="' + dia + '" data-mesa-item="' + esc(it.chave) + '"';
      var dot = nv(it.chave);
      return '<button type="button" class="me3-li' + (dot ? ' me3-nv' : '') + '" ' + at + '><span class="me3-h">' + esc(it.em ? horaDe(it.em) : '') + '</span><span class="me3-c"><small>' + dot + esc(it.ln.tag) + '</small><b>' + esc(it.ln.tit) + '</b>' +
        (it.ln.sub ? '<em>' + esc(it.ln.sub) + '</em>' : '') + (v != null ? '<i>dólar R$ ' + F.num(Math.round(v * 1000) / 1000, 3) + '</i>' : '') + '</span>' + SETA_D + '</button>';
    }).join('') : '<p class="fl-vazio">Nada marcado neste dia.</p>';
    html += '</section><button type="button" class="vm-link" data-ir-consulta><span><b>Fechamentos e indicadores</b><small>Fechamento, PTAX e No Radar</small></span>' + SETA_D + '</button>' + RODAPE;
    var rl = $('#rolagem'), naMesa = rl && !p.hidden, y0 = naMesa ? rl.scrollTop : 0;
    p.innerHTML = '<div class="me3">' + telaUSD(html) + '</div>';
    if (naMesa && y0) rl.scrollTop = y0;
    if (EM_WEB) setTimeout(guiaMesa, 0);
  }
  function renderVem3(d) {
    if (AG5) return renderAgendaN(d);
    var agora = agoraRef(d), hojeISO = F.dataISO(agora.toISOString());
    var sl = slidesAgendaAg3(d, 40), ag = (d.agenda || []).slice().sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    var feitos = ag.filter(function (e) { return F.dataISO(e.em) === hojeISO && (e.resultado || new Date(e.em) <= agora); }).reverse();
    var pr = proximoDia(d);
    function diaRot(iso) { var nd = Math.round((new Date(iso + 'T12:00:00-03:00') - new Date(hojeISO + 'T12:00:00-03:00')) / 864e5), pp = F.partesBR(iso + 'T12:00:00-03:00'); return nd === 0 ? 'Hoje' : nd === 1 ? 'Amanhã' : maiuscula(pp.weekday.replace('-feira', '')); }
    function pais(e) { return e.pais ? '<span class="vm-pais">' + bandeira(e.pais, 16) + esc(PAIS[e.pais] || e.pais) + '</span>' : ''; }
    var html = blocoAviso(d) + '<h1 class="sec vm-tit">' + (AG5 ? 'Agenda' : 'Agenda <i>·</i> Vem aí') + '</h1><p class="sub">Horário de Brasília</p>';
    if (sl.length) {
      var e0 = sl[0].ev, ehHoje = F.dataISO(e0.em) === hojeISO, cd = ehHoje ? contagem(new Date(e0.em) - agora) : diaRot(F.dataISO(e0.em));
      html += '<button type="button" class="vm3-dest" data-ag3-st="' + esc(sl[0].k) + '" data-ag3-ag="1"><span class="vm3-dh"><span>Próximo</span>' + pais(e0) + '<span class="cd">' + I.relogio + esc(cd || '') + '</span></span>' +
        '<span class="vm-dest-c">' + folhaData(F.dataISO(e0.em), '', ehHoje && horaDe(e0.em)) + '<span class="vm-dest-t">' + (ehHoje ? '' : '<b class="vm-hora">' + horaDe(e0.em) + '</b>') + '<b class="vm-nome">' + esc(e0.tit) + '</b></span></span>' +
        (e0.desc ? '<span class="vm3-desc">' + esc(e0.desc) + '</span>' : '') + '<span class="me3-ver">Ver na sequência' + SETA_D + '</span></button>';
      var grupos = {}, ordem = [];
      sl.slice(1).forEach(function (s) { var k = F.dataISO(s.ev.em); if (!grupos[k]) { grupos[k] = []; ordem.push(k); } grupos[k].push(s); });
      ordem.forEach(function (k) {
        html += '<section class="me3-lista ag3-bloco"><div class="vm3-sec">' + folhaData(k, 'fdata-m') + '<h2 class="me3-h">' + esc(k === hojeISO ? 'Ainda hoje' : diaRot(k)) + '<small>' + grupos[k].length + (grupos[k].length === 1 ? ' evento' : ' eventos') + '</small></h2></div>' +
          grupos[k].map(function (s) { var e = s.ev; return '<button type="button" class="me3-li" data-ag3-st="' + esc(s.k) + '" data-ag3-ag="1"><span class="me3-h">' + esc(horaDe(e.em)) + '</span><span class="me3-c">' + (e.pais ? '<small>' + pais(e) + '</small>' : '') + '<b>' + esc(e.tit) + '</b>' + (e.desc ? '<em>' + esc(e.desc) + '</em>' : '') + '</span>' + SETA_D + '</button>'; }).join('') + '</section>';
      });
    } else if (pr && pr.itens.length) {
      html += '<div class="vm3-dest vazio"><span class="vm3-dh"><span>Próximo</span><span class="cd">' + I.relogio + esc(diaRot(pr.data)) + '</span></span><span class="vm-dest-c">' + folhaData(pr.data) + '<span class="vm-dest-t"><b class="vm-nome">' + esc(pr.itens[0].nome) + '</b></span></span>' +
        '<span class="vm3-desc">Da agenda do Fechamento de ' + esc(hojeData(d) === hojeISO ? 'hoje' : diaCurtoAg5(hojeData(d))) + '. A agenda completa do dia sai cedo, na página das 6h.</span></div>' +
        (pr.itens.length > 1 ? '<section class="me3-lista ag3-bloco">' + pr.itens.slice(1).map(function (x) { return '<div class="me3-li"><span class="me3-h">' + esc(x.hora || '·') + '</span><span class="me3-c"><b>' + esc(x.nome) + '</b></span></div>'; }).join('') + '</section>' : '');
    } else html += '<div class="vm3-dest vazio"><b class="vm-nome">Nada mais na agenda por enquanto</b><span class="vm3-desc">A agenda do próximo dia sai cedo, na página das 6h.</span></div>';
    // os resultados de hoje estão nos Stories da Mesa
    if (feitos.length) html += '<section class="me3-lista ag3-bloco"><h2 class="me3-h">Já divulgados<small>' + (function (n, t) { return n < t ? n + ' de ' + t + (n === 1 ? ' saiu' : ' saíram') : n + (n === 1 ? ' resultado' : ' resultados'); })(feitos.filter(function (e) { return e.resultado; }).length, feitos.length) + '</small></h2>' + feitos.map(function (e) {
      var fr = e.resultado ? L.fraseEvento(e) : null, k = 'ft:' + hojeData(d) + ':' + e.id, dot = e.resultado && hojeData(d) === hojeBR() && abertosMesa().k.indexOf(k) < 0 ? '<i class="nv" aria-label="ainda não visto"></i>' : '';
      return '<button type="button" class="me3-li feito' + (dot ? ' me3-nv' : '') + '" data-ag3-st="' + esc(k) + '" data-ag3-dia="' + hojeData(d) + '"><span class="me3-h">' + esc(horaDe(e.em)) + '</span><span class="me3-c">' + (e.pais || dot ? '<small>' + dot + (e.pais ? pais(e) : 'Resultado') + '</small>' : '') + '<b>' + esc(semEmoji(e.titulo)) + '</b>' +
        (fr ? '<em>' + fr.map(function (x) { return x.t != null ? esc(x.t) : '<strong>' + esc(x.n) + '</strong>'; }).join('') + '</em>' : !e.resultado ? '<em>Aguardando o resultado</em>' : '') + '</span>' + SETA_D + '</button>';
    }).join('') + '</section>';
    html += '<button type="button" class="vm-link" data-ir-consulta>' + (I.info || '') + '<span><b>Dados para consulta</b><small>Fechamento, PTAX e No Radar</small></span>' + SETA_D + '</button>' + RODAPE_ABA;
    $('#p-vem').innerHTML = '<div class="vm3">' + telaUSD(html) + '</div>';
    if (EM_WEB) setTimeout(guiaMesa, 0);
  }
  document.addEventListener('click', function (e) {
    if (!AG3 || !e.target.closest) return; var b = e.target.closest('[data-ag3-st]'); if (!b || b.closest('#ag3-st')) return;
    e.stopPropagation(); e.preventDefault(); conta('toque/ag3-stories-' + (b.dataset.ag3Ag ? 'agenda' : 'mesa'));
    // 21/12 (Diego): "Ver a sequência do dia" abre no mais recente (o 1º da sequência), e não no item do destaque
    var k0 = b.dataset.ag3St; if (!b.dataset.ag3Ag && e.target.closest('.me3-ver')) k0 = 0;
    abrirStoriesAg3(k0, b.dataset.ag3Ag ? { agenda: true } : { dia: b.dataset.ag3Dia });
  }, true);
  function renderMesa(d) {
    if (AG3) return renderMesa3(d);
    var p = $('#p-mesa'); if (!p) return;
    var vids = (EXTRA.videos || []).filter(function (v) { return temVideo(v); }).sort(function (a, b) { return new Date(b.em) - new Date(a.em); });
    var dias = diasDaFita(d, 40).slice().reverse();
    if (!dias.some(function (x) { return x.data === hojeData(d); })) dias.unshift({ data: hojeData(d), d: d });
    // 09/12 (Diego): a semana começa na segunda. Na segunda, os cartões de hoje vêm com os da semana passada.
    var seg = function (iso) { var t = new Date(iso + 'T12:00:00Z'); return new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
    var s1 = seg(hojeData(d)), semana = dias.filter(function (x) { return x.data >= s1; }), rotSem;
    if (semana.length > 1) rotSem = 'Semana ' + ddmm(s1) + ' a ' + ddmm(semana[0].data);
    else { var s0 = seg(new Date(new Date(s1 + 'T12:00:00Z').getTime() - 3 * 864e5).toISOString().slice(0, 10)); semana = semana.concat(dias.filter(function (x) { return x.data >= s0 && x.data < s1; })); rotSem = semana.length > 1 ? 'Hoje e a semana passada' : 'Hoje'; }
    CARTOES = [];
    // 15/12 (Diego): um dia por vez, escolhido no alto (‹ Terça, 15 de dezembro ›); os cartões e os fatos são desse dia
    var diaSel = null;
    if (AG2) {
      // 16/12: sem escolha, abre no dia mais recente que tem algo (de manhã cedo ou com a taxa já de hoje, o dia ainda vazio não esconde a véspera)
      var temAlgo = function (x) { return textosDoCarrossel(x.data).length > 0 || (x.d && fatosDoDia(x.d).length > 0) || vids.some(function (v) { return F.dataISO(v.em) === x.data; }); };
      var cheio = dias.filter(temAlgo)[0];
      diaSel = estado.mesaDia && dias.some(function (x) { return x.data === estado.mesaDia; }) ? estado.mesaDia : (cheio || dias[0]).data;
      semana = dias.filter(function (x) { return x.data === diaSel; });
      // vídeo de dia sem pregão (sábado, feriado) fica no último dia da lista antes dele; o mais novo que hoje fica em hoje
      var diaDoVideo = function (v) { var dv = F.dataISO(v.em), x = dias.filter(function (y) { return y.data <= dv; })[0]; return x ? x.data : dias[dias.length - 1].data; };
      vids = vids.filter(function (v) { return diaDoVideo(v) === diaSel; });
    }
    // 07/12 (Diego): sem o título grande "Mesa" no alto, só a semana, legível
    var html = AG2 ? mesaTopo2(d, dias, diaSel) : '<div class="mesa-top mesa-so-semana"><span>' + rotSem + '</span></div>';
    // cartões grandes: vídeos mais novos e, depois, o fato que mais mexeu em cada dia
    // 07/12 (Diego): cartões no visual dos cards aprovados da Agenda do Câmbio: cartão escuro, foto da Agência Brasil
    // em preto e branco no alto (escurecida, com crédito no canto), rótulo em letra de terminal, manchete em serifa,
    // lista do dia com o fato decisivo em azul, dólar no pé. Dado com resultado vira o cartão de Atual x Projeção.
    var rotDia = function (data) { return diaLongo(data); };
    var topoFoto = function (url, cred) { return url ? '<span class="mc-foto' + (/imagens\/faixas\//.test(url) ? ' mc-faixa' : '') + '" style="background-image:url(&quot;' + esc(url) + '&quot;)"></span>' + (cred ? '<span class="mc-cred">' + esc(cred) + '</span>' : '') : ''; };
    var cards = vids.slice(0, 3).map(function (v) {
      var capa = capaVideo(v), dur = v.duracao || '';
      return { em: v.em, h: '<button type="button" class="mc mc-novo mc-video' + (capa ? ' com-foto' : '') + '" data-midia="' + esc('vd-' + v.id) + '">' + topoFoto(capa, '') +
        '<span class="mc-cab"><span class="mc-eti">' + rotDia(F.dataISO(v.em)) + ' · vídeo do Diego' + (dur ? ' · ' + esc(dur) : '') + '</span><b>' + esc(v.titulo || 'Vídeo do Diego') + '</b></span>' +
        '<i class="mc-play" aria-hidden="true"></i><span class="mc-pe"><small>Assistir</small><span>' + horaDe(v.em) + '</span></span></button>' };
    });
    semana.forEach(function (x) {
      // 13/12 (Diego): a expectativa da manhã, o "Por que o dólar subiu/caiu" e o fechamento também viram cartão
      textosDoCarrossel(x.data).forEach(function (t) { var h = cartaoTexto(x, t); if (h) cards.push({ em: t.publicadoEm || t.criadoEm, h: h }); });
      var f = fatoForte(x); if (!f) return;
      cards.push({ em: f.em, h: cartao(x, f) });
      // dado forte com resultado (payroll, inflação, PIB) ganha o cartão de resultado logo depois do dia
      fatosDoDia(x.d).forEach(function (o) {
        if (o.id === f.id || !o.agenda) return;
        var e = (x.d.agenda || []).filter(function (y) { return y.id === o.id; })[0], rr = e && e.resultado;
        if (rr && typeof rr.realizado === 'number' && typeof rr.consenso === 'number' && /payroll|infla|cpi|ipca|pib|pce/i.test((e.tipo || '') + ' ' + (e.titulo || ''))) cards.push({ em: rr.em || o.em, h: cartao(x, o, true) });
        // 09/12 (Diego): decisão de juros (Fed, Copom) sai como frase, sem número de projeção; também vira cartão
        else if (rr && rr.frase && /fed|fomc|copom|juros|payroll|infla|cpi|ipca|pib|pce/i.test((e.tipo || '') + ' ' + (e.titulo || ''))) cards.push({ em: rr.em || o.em, h: cartao(x, o, true) });
      });
    });
    // 13/12 (Diego): sempre o mais recente primeiro (antes a manhã de sexta vinha antes do fim da tarde)
    cards = ordenarCartoes(cards);
    function cartao(x, f, soDado) {
      var info = { data: x.data, sub: 'Agenda do câmbio' }, nI = CARTOES.length; CARTOES.push(info);
      var fc = fechamentoDia(x), sg = sinal(fc.pct), ft = soDado ? fotoDoDado(x, f) : fotoDoDia(x, f), hoje = x.data === hojeData(d) && x.data === SpotDados.hojeBR(); // 13/12 (auditoria): no sábado, a sexta não é "hoje"
      var ev = f.agenda ? (x.d.agenda || []).filter(function (e) { return e.id === f.id; })[0] : null, r = ev && ev.resultado;
      var pe = '<span class="mc-pe"><small>' + (hoje ? 'Dólar agora' : 'Dólar no dia') + '</small><span>' + (fc.valor != null ? 'R$ ' + F.num(fc.valor, 3) : '') +
        (fc.pct != null ? '<em class="c-' + sg + '">' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + ' ' + F.pct(Math.abs(fc.pct)) + '</em>' : '') + '</span></span>';
      var corpo;
      if (r && typeof r.realizado === 'number' && typeof r.consenso === 'number') {
        // resultado de dado: Atual grande, Projeção e Anterior lado a lado, frase de leitura
        var inv = /infla|ipca|igp|cpi|pce|desemprego|seguro/i.test((ev.tipo || '') + ' ' + (ev.titulo || ''));
        var dif = r.realizado - r.consenso, rel = Math.abs(dif) <= Math.abs(r.consenso) * 0.005 ? 'eq' : dif > 0 ? 'acima' : 'abaixo';
        // 13/12 (auditoria): IPCA 0,36% contra 0,35% esperado saía "ACIMA DO ESPERADO" no selo e "em linha" no texto.
        // Quando a frase do resultado já diz acima/abaixo/em linha, o selo segue a frase: uma leitura só na tela.
        var epF = esperadoDaFrase(r.frase); if (epF) rel = epF.rel;
        var cor = rel === 'eq' ? 'eq' : ((rel === 'acima') !== inv ? 'dn' : 'up'); // verde = veio melhor, vermelho = pior
        var nfmt = function (v) { return Math.abs(v) >= 1000 ? F.num(v / 1000, Math.abs(v) % 1000 ? 1 : 0).replace(/,0$/, '') + ' mil' : F.num(v, (String(v).split('.')[1] || '').length > 2 ? 2 : (String(v).split('.')[1] || '').length); };
        info.tipo = 'dado'; info.sub = 'Resultado do dado'; info.rotulo = rotDia(x.data) + '  ·  ' + horaDe(r.em || f.em) + (ev.pais ? '  ·  ' + (ev.pais === 'US' ? 'EUA' : ev.pais === 'BR' ? 'Brasil' : ev.pais) : '');
        info.atual = nfmt(r.realizado); info.cor = cor; info.selo = rel === 'eq' ? 'EM LINHA' : rel === 'acima' ? 'ACIMA DO ESPERADO' : 'ABAIXO DO ESPERADO';
        info.projecao = nfmt(r.consenso); info.anterior = typeof r.anterior === 'number' ? nfmt(r.anterior) : null;
        info.texto = r.frase ? r.frase.replace(/;\s*(\S)/g, function (m, c) { return '. ' + c.toUpperCase(); }).replace(/\.?\s*$/, '.') : ''; info.fonte = ev.fonte || r.fonte || '';
        corpo = '<span class="mc-cab"><span class="mc-eti">' + rotDia(x.data) + ' · ' + horaDe(r.em || f.em) + (ev.pais ? ' · ' + (ev.pais === 'US' ? 'EUA' : ev.pais === 'BR' ? 'Brasil' : esc(ev.pais)) : '') + '</span><b>' + esc(f.titulo) + '</b></span>' +
          '<span class="mc-atual"><small>ATUAL</small><span><strong class="c-' + cor + '">' + nfmt(r.realizado) + '</strong><i class="mc-selo c-' + cor + '">' + (rel === 'eq' ? 'EM LINHA' : rel === 'acima' ? 'ACIMA DO ESPERADO' : 'ABAIXO DO ESPERADO') + '</i></span></span>' +
          '<span class="mc-duas"><span><small>PROJEÇÃO</small><b>' + nfmt(r.consenso) + '</b></span>' + (typeof r.anterior === 'number' ? '<span><small>ANTERIOR</small><b>' + nfmt(r.anterior) + '</b></span>' : '') + '</span>' +
          (r.frase ? '<p>' + esc(r.frase.replace(/;\s*(\S)/g, function (m, c) { return '. ' + c.toUpperCase(); }).replace(/\.?\s*$/, '.')) + '</p>' : '') + pe;
      } else if (soDado && r && r.frase) {
        // 14/12 (Diego): foto do banco pelo tipo do dado (Copom, Fed, payroll, CPI, país), nunca a de outro cartão
        var ftDia = fotoDoDia(x, fatoForte(x) || f), usadas = CARTOES.map(function (c) { return c.foto && c.foto.url; }).concat(ftDia ? [ftDia.url] : []);
        ft = fotoDoResultado(x.data + ':' + f.id, ev.pais, usadas, (ev.tipo || '') + ' ' + semEmoji(f.titulo || ''));
        var paisR = ev.pais ? (ev.pais === 'US' ? 'EUA' : ev.pais === 'BR' ? 'Brasil' : ev.pais) : '', frR = r.frase.replace(/;\s*(\S)/g, function (m, c) { return '. ' + c.toUpperCase(); }).replace(/\.?\s*$/, '.');
        var dq = destaqueDoResultado(r.frase, f.titulo);
        info.tipo = 'texto'; info.sub = 'Resultado'; info.rotulo = rotDia(x.data) + '  ·  ' + horaDe(r.em || f.em) + (paisR ? '  ·  ' + paisR : '');
        info.blocos = dq ? blocosDestaque(dq, ev.fonte || r.fonte) : [{ t: 'frase', x: frR }];
        corpo = '<span class="mc-cab"><span class="mc-eti">' + rotDia(x.data) + ' · ' + horaDe(r.em || f.em) + (paisR ? ' · ' + esc(paisR) : '') + ' · resultado</span><b>' + esc(f.titulo) + '</b></span>' +
          (dq ? htmlDestaque(dq, 'mc-num') + (dq.resto ? '<p class="mc-resto">' + esc(dq.resto) + '</p>' : '') + ((ev.fonte || r.fonte) ? '<span class="mc-fonte">Fonte: ' + esc(ev.fonte || r.fonte) + '</span>' : '') : '<p class="mc-frase">' + esc(frR) + '</p>') + pe;
      } else {
        var itens = fatosDoDia(x.d).filter(function (o) { return !o.textoId || o.id === f.id; });
        // até 5 linhas, sempre com o destaque
        while (itens.length > 5) { var i0 = itens[0].id === f.id ? 1 : 0; itens.splice(i0, 1); }
        // 11/12 (Diego): a manchete grande não se repete pequena na lista; o horário dela vai para a etiqueta
        var outros = itens.filter(function (o) { return o.id !== f.id; });
        info.tipo = 'dia'; info.rotulo = rotDia(x.data) + '  ·  ' + (hoje ? 'hoje' : 'destaque do dia') + '  ·  ' + horaDe(f.em);
        info.itens = outros.map(function (o) { return { hora: horaDe(o.em), texto: o.titulo, dest: false }; });
        corpo = '<span class="mc-cab"><span class="mc-eti">' + rotDia(x.data) + ' · ' + (hoje ? 'hoje' : 'destaque do dia') + ' · ' + horaDe(f.em) + '</span><b>' + esc(f.titulo) + '</b></span>' +
          (outros.length ? '<ul class="mc-lista">' + outros.map(function (o) { return '<li><span>' + horaDe(o.em) + '</span>' + esc(o.titulo) + '</li>'; }).join('') + '</ul>' : '') + pe;
      }
      info.manchete = f.titulo; info.foto = ft; info.peRot = hoje ? 'Dólar agora' : 'Dólar no dia'; info.peValor = fc.valor != null ? 'R$ ' + F.num(fc.valor, 3) : ''; info.pePct = fc.pct != null ? F.pct(Math.abs(fc.pct)) : ''; info.peSg = sg;
      return '<button type="button" class="mc mc-novo mc-dia' + (ft ? ' com-foto' : '') + '" data-mesa-dia="' + x.data + '">' + topoFoto(ft && ft.url, ft && ft.credito) +
        '<span class="mc-env" role="button" tabindex="0" data-cartao-enviar="' + nI + '" aria-label="Enviar este cartão como imagem">' + I_ENVIAR + '</span>' + corpo + ASSINATURA + '</button>';
    }
    // cartão de um texto do Diego (expectativa, por que o dólar subiu/caiu, fechamento), na mesma hierarquia do item aberto
    function cartaoTexto(x, t) {
      var chave = 'tx:' + x.data + ':' + t.id, info = infoDaLinha(chave); if (!info) return '';
      var hora = horaDe(t.publicadoEm || t.criadoEm), tp = tipoDoCarrossel(t), ft = info.foto, corpo = '';
      var eti = rotDia(x.data) + ' · ' + hora + ' · ' + (tp === 'expectativa' ? 'expectativa' : tp === 'fechamento' ? 'fechamento' : 'do Diego');
      var tit = tp === 'expectativa' ? 'Expectativa do dólar hoje' : tp === 'fechamento' ? 'Fechamento do câmbio' : info.manchete || semEmoji(t.titulo || '');
      if (info.tipo === 'motivo') {
        // variação grande + selo (faixas do $pot), cotação e ontem lado a lado, e a razão numa frase
        corpo = '<span class="mc-atual"><small>' + esc(info.rotNum || '') + '</small><span><strong class="c-' + info.cor + '">' + esc(triVar(info.num, info.cor)) + '</strong><i class="mc-selo c-' + info.cor + '">' + esc(info.selo.toUpperCase()) + '</i></span></span>' +
          (info.cotacao || info.ontem ? '<span class="mc-duas">' + (info.cotacao ? '<span><small>' + esc(info.rotCot === 'Fechou em' ? 'FECHOU' : 'COTAÇÃO') + '</small><b>' + esc(info.cotacao) + '</b></span>' : '') + (info.ontem ? '<span><small>ONTEM</small><b>' + esc(info.ontem) + '</b></span>' : '') + '</span>' : '');
        var fr = fraseDoCarrossel(t, tp); if (fr) corpo += '<p>' + esc(fr) + '</p>';
      } else if (tp === 'expectativa') {
        var ex = expectativaDoTexto(t.texto);
        if (ex.destaque && ex.esperado) corpo += '<span class="mc-atual"><small>' + esc(ex.destaque.toUpperCase()) + '</small><span><strong>' + esc(ex.esperado) + '</strong><i class="mc-esp">' + esc(ex.sobre) + '</i></span></span>';
        else if (ex.destaque) corpo += '<span class="mc-atual mc-dest"><small>DESTAQUE DO DIA</small><b>' + esc(ex.destaque) + '</b></span>';
        if (ex.termo.length) corpo += '<span class="mc-termo">' + ex.termo.slice(0, 4).map(function (q) { return '<span><small>' + esc(q.k) + '</small><b>' + esc(q.v) + '</b></span>'; }).join('') + '</span>';
        if (!ex.destaque && !ex.termo.length && t.resumo) corpo += '<p>' + esc(semEmoji(t.resumo)) + '</p>';
      } else { var fr2 = fraseDoCarrossel(t, tp); if (!fr2) return ''; corpo = '<p>' + esc(fr2) + '</p>'; }
      return '<button type="button" class="mc mc-novo mc-tx' + (ft ? ' com-foto' : '') + (ft && ft.faixa ? ' com-faixa' : '') + '" data-mesa-item="' + esc(chave) + '">' + topoFoto(ft && ft.url, ft && ft.credito) +
        '<span class="mc-env" role="button" tabindex="0" data-mesa-enviar="' + esc(chave) + '" aria-label="Enviar este cartão como imagem">' + I_ENVIAR + '</span>' +
        '<span class="mc-cab"><span class="mc-eti">' + esc(eti) + '</span><b>' + esc(tit) + '</b></span>' + corpo + ASSINATURA + '</button>';
    }
    if (cards.length) html += '<div class="mesa-cards' + (AG2 ? ' ag2-um' : '') + '">' + cards.map(function (c) { return c.h; }).join('') + '</div>' +
      (AG2 && cards.length > 1 ? '<div class="mesa-pontos" aria-hidden="true">' + cards.map(function (c, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '');
    else if (AG2) html += '<p class="fl-vazio">Nenhum cartão neste dia.</p>';
    if (AG2) html += mesaAtalhos2(diaSel);
    // linhas no formato do "O que mexeu", por dia
    html += AG2 ? '<div class="sec-h mesa-fatos-h"><div><h2>Fatos do dia</h2></div><button type="button" class="mesa-mais' + (estado.mesaFiltros ? ' on' : '') + '" data-mesa-filtros aria-expanded="' + !!estado.mesaFiltros + '" aria-label="Filtrar: dados, notícias, áudios e vídeos"><i></i></button></div>' + (estado.mesaFiltros ? mesaFiltros2() : '')
      : '<div class="sec-h"><h2>Linha do tempo</h2><span>' + dias.length + (dias.length === 1 ? ' dia' : ' dias') + '</span></div>';
    (AG2 ? semana : dias).forEach(function (x) {
      var s = x.d.serie || [], fc = fechamentoDia(x), sg = sinal(fc.pct), linhas = [];
      textosDoDia(x.data).forEach(function (t) { linhas.push({ cat: 'obs', em: t.publicadoEm || t.criadoEm, tag: AG2 ? 'Observações do Diego' : 'Do Diego', tit: t.titulo, chave: 'tx:' + x.data + ':' + t.id, novo: !!estado.novos['dg-' + t.id] }); });
      midiaDoDia(x.data).forEach(function (m) { linhas.push({ cat: 'midia', em: m.em, tag: m.tipo === 'video' ? 'Vídeo do Diego' : 'Áudio do Diego', tit: m.titulo, midia: m.id, novo: !!(m.a && estado.novos['diego:audio:' + (m.a.id || m.a.url)]) }); });
      fatosDoDia(x.d).forEach(function (f) { if (!f.textoId) linhas.push({ cat: f.agenda ? 'dado' : 'noticia', em: f.em, fonte: f.agenda ? 'Dado' + (f.fonte ? ' · ' + f.fonte : '') : (f.fonte || 'Mercado'), tit: f.titulo, sub: f.frase, chave: 'ft:' + x.data + ':' + f.id }); });
      linhas.sort(function (a, b) { return new Date(b.em) - new Date(a.em); });
      if (AG2 && estado.mesaFiltro && estado.mesaFiltro !== 'tudo') linhas = linhas.filter(function (l) { return l.cat === estado.mesaFiltro; });
      if (!AG2) html += '<div class="mesa-dia" id="mesa-' + x.data + '"><span>' + diaLongo(x.data) + (x.data === hojeData(d) && x.data === SpotDados.hojeBR() ? ' · hoje' : '') + '</span><span class="c-' + sg + '">' + (fc.valor != null ? F.num(fc.valor, 3) : '') + (fc.pct != null ? ' <em>' + (sg === 'up' ? '▲' : sg === 'dn' ? '▼' : '') + F.pct(Math.abs(fc.pct)) + '</em>' : '') + '</span></div>';
      html += linhas.length ? '<ul class="lista mesa-lista' + (AG2 ? ' ag2-tl' : '') + '">' + linhas.map(function (l) {
        var v = precoNaHora(s, l.em), m = [];
        m.push(l.tag ? '<span class="dg-tag">' + l.tag + '</span>' : '<span>' + esc(l.fonte) + '</span>');
        if (v != null) m.push('<span class="dot"></span><span class="p">R$ ' + F.num(Math.round(v * 1000) / 1000, 3) + '</span>');
        return '<li><div class="ev-mexeu" role="button" tabindex="0"' + (l.midia ? ' data-midia="' + esc(l.midia) + '"' : ' data-mesa-item="' + esc(l.chave) + '"') + '><span class="h">' + (F.dataISO(l.em) !== x.data ? diaCurto(F.dataISO(l.em)).toLowerCase() + '<br>' : '') + horaDe(l.em) + '</span><div><b>' + (l.novo ? '<i class="nv" aria-label="ainda não visto"></i>' : '') + esc(l.tit) + '</b>' +
          (l.sub ? '<div class="zap curto">' + esc(l.sub) + '</div>' : '') + '<div class="m">' + m.join('') + '</div></div>' +
          // 08/12 (Diego): o compartilhar que havia no Mexeu, agora em cada linha da Mesa (texto ou fato vira cartão)
          (EM_WEB && l.chave && window.SpotCartaoImagem ? '<span class="mc-env ev-env" role="button" tabindex="0" data-mesa-enviar="' + esc(l.chave) + '" aria-label="Enviar como imagem">' + I_ENVIAR + '</span>' : '') + '</div></li>';
      }).join('') + '</ul>' : '<p class="fl-vazio">Nada marcado neste dia.</p>';
    });
    if (AG2) html += '<button type="button" class="vm-link" data-ir-consulta><span><b>Fechamentos e indicadores</b><small>Fechamento, PTAX e No Radar</small></span>' + SETA_D + '</button>';
    html += RODAPE;
    // 10/12 (Diego): abrir e fechar uma notícia (ou a cotação nova de cada minuto) refazia a lista e a tela pulava para
    // o início. A lista é refeita no mesmo lugar: guarda a rolagem da tela e dos cartões e devolve depois.
    var rl = $('#rolagem'), naMesa = rl && !p.hidden, y0 = naMesa ? rl.scrollTop : 0, mc0 = p.querySelector('.mesa-cards'), x0 = mc0 ? mc0.scrollLeft : 0;
    p.innerHTML = '<div>' + telaUSD(html) + '</div>';
    if (naMesa && y0) { rl.scrollTop = y0; requestAnimationFrame(function () { if (Math.abs(rl.scrollTop - y0) > 2) rl.scrollTop = y0; }); }
    var mc1 = p.querySelector('.mesa-cards'); if (mc1 && x0) mc1.scrollLeft = x0;
    if (AG2 && mc1) { var pts = p.querySelectorAll('.mesa-pontos i'), sinc = function () { var w = mc1.firstElementChild ? mc1.firstElementChild.getBoundingClientRect().width + 10 : 1, k = Math.round(mc1.scrollLeft / w); pts.forEach(function (q, j) { q.classList.toggle('on', j === k); });
      // 17/12 (Diego): a faixa tem a altura do cartão que está na tela (sem vazio no cartão curto), e os Fatos do dia sobem
      // 18/12: em aparelho lento o intervalo entre dois quadros do deslize passava de 160 ms e a altura mudava no meio.
      // Agora só muda com o cartão encaixado (posição de um cartão) e sem dedo na tela.
      clearTimeout(mc1.tAlt); mc1.tAlt = setTimeout(function () { var ck = mc1.children[k]; if (!parado && (mc1.dedo || !ck || Math.abs(mc1.scrollLeft - (ck.offsetLeft - mc1.children[0].offsetLeft)) > 2)) return; altura(k); }, parado ? 0 : 160); };
      // 17/12 (Diego, TestFlight): mudar a altura no meio do deslize travava o encaixe no iPhone (o cartão parava no meio
      // e pedia outro movimento). A altura só acompanha depois que o deslize termina.
      var parado = true, altura = function (k) { var ck = mc1.children[k]; if (ck && !document.body.classList.contains('largo')) { var hh = ck.getBoundingClientRect().height, hk = Math.ceil(hh) + 4 + 'px'; if (hh > 60 && mc1.style.height !== hk) mc1.style.height = hk; } }; mc1.addEventListener('scroll', function () { parado = false; sinc(); }, { passive: true }); mc1.addEventListener('touchstart', function () { mc1.dedo = true; }, { passive: true }); ['touchend', 'touchcancel'].forEach(function (ev) { mc1.addEventListener(ev, function () { mc1.dedo = false; sinc(); }, { passive: true }); }); sinc(); parado = false; if (window.ResizeObserver) { var ro = new ResizeObserver(function () { sinc(); }); [].forEach.call(mc1.children, function (c) { ro.observe(c); }); } }
    if (EM_WEB) setTimeout(guiaMesa, 0);
  }
  // 15/12 (Diego): card aberto de um dado, melhor explicado: rótulo, título, número grande com selo, projeção e anterior
  // lado a lado, a leitura, "O que é...?", os textos de expectativa e resultado, e os botões No gráfico e Enviar.
  var MESES_RX = /\b(janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i;
  // 22/12 (Diego: a confiança dos EUA saiu como "Brasil"): no mesmo dia podem sair dois dados de nome igual em países
  // diferentes. O país de cada um manda: dado de um país nunca pega o texto, a foto nem o rótulo do outro.
  function paisDoTexto(txt) { return RX_FORA.test(txt) ? 'FORA' : RX_CN.test(txt) ? 'CN' : paisDoAssunto(txt); }
  function paisDoEvento(e) { return /^(US|BR|CN)$/.test(e.pais || '') ? e.pais : e.pais ? 'FORA' : paisDoTexto(e.titulo); }
  function palavrasDoDado(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 3 && !/^(dos|das|del|que|com|para|eua|novembro|dezembro|outubro|resultado)$/.test(w); }); }
  // o evento da agenda de que o texto fala: mesmo país e mais palavras em comum (no empate, o mais perto na hora)
  function eventoDoTexto(t, agenda, comResultado) {
    if (!t || !/^(dado|expectativa-dado)$/.test(t.tipo)) return null;
    var pt = paisDoTexto(t.titulo) || paisDoTexto(String(t.texto || '').split('\n')[0]), w = palavrasDoDado(t.titulo), em = new Date(t.publicadoEm || t.criadoEm), melhor = null;
    (agenda || []).forEach(function (e) {
      if (comResultado && !e.resultado) return;
      var n = palavrasDoDado(e.titulo).filter(function (b) { return w.indexOf(b) >= 0; }).length, pe = paisDoEvento(e); if (n < 2 || (pt && pe && pt !== pe)) return;
      var q = { e: e, n: n + (!pt && pe === 'BR' ? .5 : 0), dt: Math.abs(em - new Date(e.em)) }; // sem país no título, o dado é daqui
      if (!melhor || q.n > melhor.n || (q.n === melhor.n && q.dt < melhor.dt)) melhor = q;
    });
    return melhor && melhor.e;
  }
  function textosDoEvento(data, ev) {
    var x = diaDaChave(data), ag = (x && x.d.agenda) || [ev], base = palavrasDoDado(ev.titulo), pe = paisDoEvento(ev);
    return textosDoDia(data).filter(function (t) {
      var w = palavrasDoDado(t.titulo); if (base.filter(function (b) { return w.indexOf(b) >= 0; }).length < 2) return false;
      var e = eventoDoTexto(t, ag); return !!e && paisDoEvento(e) === pe;
    }).sort(function (a, b) { return new Date(a.publicadoEm || a.criadoEm) - new Date(b.publicadoEm || b.criadoEm); });
  }
  function sinalPct(verbo, n) { var neg = /queda|caiu|recu|baix|desacel|negativ/i.test(verbo || ''), pos = /alta|subiu|avan|cresc|acel|positiv/i.test(verbo || ''); n = n.replace(/^\+/, ''); if (/^-/.test(n)) return '−' + n.slice(1); return (neg ? '−' : pos ? '+' : '') + n; }
  function detalheDado(ev, data) {
    var rr = ev.resultado || {}, fr = String(rr.frase || ''), m = /^(.*?)(?:de\s+)?([+-]?\d+(?:,\d+)?%)\s*([^,;(]*)/i.exec(fr); if (!m || m[1].length > 30) return null;
    var txs = textosDoEvento(data, ev), res = txs.filter(function (t) { return t.tipo === 'dado'; }).pop(), exp = txs.filter(function (t) { return t.tipo === 'expectativa-dado'; }).pop();
    var limpa = function (x) { return String(x || '').replace(/[*_]/g, '').replace(/[▲▼]/g, '').trim(); };
    var o = { num: sinalPct(m[1], m[2]), quando: m[3].trim(), txs: txs };
    var mes = MESES_RX.exec(ev.titulo || ''); o.rot = (mes ? maiuscula(mes[1]) + ' · ' : '') + (o.quando ? 'variação ' + o.quando.replace(/^no\s+/, 'no ') : 'resultado');
    o.selo = /acima/i.test(fr) ? 'Acima do esperado' : /abaixo/i.test(fr) ? 'Abaixo do esperado' : /dentro|em linha/i.test(fr) ? 'Dentro do esperado' : '';
    var pj = /proje[çc][ãa]o de\s+([+-]?\d+(?:,\d+)?%)/i.exec(fr) || /esperad[oa]\s*\(([^)]+)\)/i.exec(fr);
    var ant = /\((janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro):\s*([+-]?\d+(?:,\d+)?%)\)/i.exec(limpa(res && res.texto) + ' ' + limpa(exp && exp.texto));
    if (pj) o.proj = pj[1].trim();
    else if (exp) { var lp = /proje[çc][ãa]o[^:\n]*:\s*([^\n(]+)/i.exec(limpa(exp.texto)); if (lp) { var fx = /(queda|alta)?\s*(?:entre|de)?\s*(\d+(?:,\d+)?%?)\s*e\s*(\d+(?:,\d+)?%)/i.exec(lp[1]); o.proj = fx ? sinalPct(fx[1], fx[2].replace(/%?$/, '%')) + ' a ' + sinalPct(fx[1], fx[3]) : limpa(lp[1]); } }
    if (ant) o.ant = { rot: maiuscula(ant[1]), v: sinalPct('', ant[2]).replace(/^(\d)/, '+$1') };
    var depois = fr.split(';').slice(1).join(';').trim(); if (depois) o.extra = maiuscula(depois.replace(/\.?\s*$/, '.'));
    var lt = res && /leitura:\s*([^\n]+)/i.exec(limpa(res.texto)); o.leitura = lt ? maiuscula(lt[1].trim()) : '';
    return o;
  }
  // Traduz o resultado: veio acima, abaixo ou como esperado, o tamanho da diferença e o que isso costuma significar.
  // Só fatos e o mecanismo (nunca previsão de preço).
  function resultadoEmPalavras(ev, o, sab) {
    var num = function (x) { var m = /([+−-]?\d+(?:,\d+)?)/.exec(String(x || '').replace('−', '-')); return m ? parseFloat(m[1].replace(',', '.')) : null; };
    var v = num(o.num), pj = o.proj && !/ a /.test(o.proj) ? num(o.proj) : null, k = (sab && sab.k) || '', t = (ev.titulo || '') + ' ' + k;
    var lado = /acima/i.test(o.selo) ? 1 : /abaixo/i.test(o.selo) ? -1 : /dentro/i.test(o.selo) ? 0 : (v != null && pj != null ? (v > pj ? 1 : v < pj ? -1 : 0) : null);
    if (lado == null || v == null) return '';
    var dif = pj != null && lado ? ' (' + F.num(Math.abs(v - pj), 2) + ' ponto' + (Math.abs(v - pj) >= 2 ? 's' : '') + (lado > 0 ? ' acima' : ' abaixo') + ' da projeção)' : '';
    var infl = /infla|IPCA|IGP|CPI|PPI|PCE|pre[çc]o/i.test(t), emprego = /payroll|emprego|vagas/i.test(t), ativ = /PIB|IBC|atividade|varejo|ind[úu]stria|PMI/i.test(t);
    var mov = v < 0 ? 'caíram' : 'subiram';
    if (infl) {
      var f1 = lado === 0 ? 'Os preços ' + mov + ' como o mercado esperava.' : 'Os preços ' + mov + ' ' + (v < 0 ? (lado > 0 ? 'menos' : 'mais') : (lado > 0 ? 'mais' : 'menos')) + ' do que o mercado esperava' + dif + '.';
      var f2 = lado === 0 ? ' Sem surpresa, o número não muda a conta sobre os juros.' : lado > 0 ? ' Inflação acima do esperado aumenta a pressão por juros altos por mais tempo.' : ' Inflação abaixo do esperado tira um pouco da pressão por juros altos.';
      return f1 + f2;
    }
    if (emprego) return lado === 0 ? 'O emprego veio como o mercado esperava.' : 'O emprego veio ' + (lado > 0 ? 'mais forte' : 'mais fraco') + ' do que o mercado esperava' + dif + '. ' + (lado > 0 ? 'Mercado de trabalho forte pode fazer os juros ficarem altos por mais tempo.' : 'Mercado de trabalho mais fraco abre espaço para juros menores.');
    if (ativ) return lado === 0 ? 'A atividade veio como o mercado esperava.' : 'A atividade veio ' + (lado > 0 ? 'mais forte' : 'mais fraca') + ' do que o mercado esperava' + dif + '.';
    if (/confian[çc]a/i.test(t)) return lado === 0 ? 'A confiança veio como o mercado esperava.' : 'A confiança veio ' + (lado > 0 ? 'melhor' : 'pior') + ' do que o mercado esperava.';
    return lado === 0 ? 'O número veio como o mercado esperava.' : 'O número veio ' + (lado > 0 ? 'acima' : 'abaixo') + ' do que o mercado esperava' + dif + '.';
  }
  // 1 = veio acima do esperado, -1 = abaixo, 0 = como esperado, null = sem como comparar
  function surpresaDe(o) {
    if (/acima/i.test(o.selo)) return 1; if (/abaixo/i.test(o.selo)) return -1; if (/dentro/i.test(o.selo)) return 0;
    var num = function (x) { var m = /([+−-]?\d+(?:,\d+)?)/.exec(String(x || '').replace('−', '-')); return m ? parseFloat(m[1].replace(',', '.')) : null; };
    var v = num(o.num), pj = o.proj && !/ a /.test(o.proj) ? num(o.proj) : null;
    return v == null || pj == null ? null : v > pj ? 1 : v < pj ? -1 : 0;
  }
  function folhaDado2(ev, data, chave, fid) {
    var o = detalheDado(ev, data); if (!o) return null;
    // 16/12 (Diego): a cor do número segue a SURPRESA, não o sinal: acima do esperado = vermelho, abaixo = verde,
    // dentro do esperado (ou sem projeção para comparar) = sem cor. O selo leva a mesma cor
    var rr = ev.resultado || {}, sab = saberDe(ev.titulo), sp = surpresaDe(o), cor = sp > 0 ? 'up' : sp < 0 ? 'dn' : '';
    var h = '<div class="dd2"><p class="dd2-eti"><b>' + horaDe(rr.em || ev.em) + '</b> · Dado divulgado' + (rr.fonte || ev.fonte ? ' · ' + esc(rr.fonte || ev.fonte) : '') + '</p><h3>' + esc(semEmoji(ev.titulo)) + '</h3>' +
      '<p class="dd2-rot">' + esc(o.rot) + '</p><div class="dd2-num"><strong' + (cor ? ' class="c-' + cor + '"' : '') + '>' + numUn(o.num) + '</strong>' + (o.selo ? '<i class="dd2-selo' + (cor ? ' selo-var c-' + cor : '') + '">' + esc(o.selo) + '</i>' : '') + '</div>' +
      (o.proj || o.ant ? '<div class="dd2-duas">' + (o.proj ? '<span><small>Projeção</small><b>' + esc(o.proj) + '</b></span>' : '') + (o.ant ? '<span><small>' + esc(o.ant.rot) + '</small><b>' + esc(o.ant.v) + '</b></span>' : '') + '</div>' : '') +
      (o.extra ? '<p class="dd2-extra">' + esc(o.extra) + '</p>' : '') +
      // 16/12 (Diego): "faltou explicar o resultado do dado": o que o número quer dizer, em palavras, antes da leitura
      (function () { var r = resultadoEmPalavras(ev, o, sab); return r ? '<div class="dd2-res"><p class="dd2-sub">O que o resultado diz</p><p>' + esc(r) + '</p></div>' : ''; })() +
      (o.leitura ? '<div class="dd2-leit"><p class="dd2-sub">Leitura da Mesa</p><p>' + glossar(esc(o.leitura)) + '</p></div>' : '') +
      // 16/12 (Diego): à vista, o que é a sigla/o evento e por que mexe com o dólar (antes ficava escondido num toque)
      (sab || ev.descricao ? '<div class="dd2-saber"><p class="dd2-sub">' + esc(sab ? sab.q : 'O que é?') + '</p><p>' + glossar(esc(sab ? sab.o : ev.descricao)) + '</p>' + (sab && sab.p ? '<p class="dd2-sub">Por que importa para o dólar</p><p>' + esc(sab.p) + '</p>' : '') + '</div>' : '') +
      '<div class="dd2-links">' +
      (o.txs.length ? '<button type="button" class="dd2-row" data-mesa-item="' + esc('tx:' + data + ':' + o.txs[0].id) + '"><span><b>Expectativa e resultado</b><small>' + (o.txs.length === 1 ? 'Texto publicado às ' : 'Textos publicados às ') + o.txs.map(function (t) { return horaDe(t.publicadoEm || t.criadoEm); }).join(' e ') + '</small></span>' + SETA_D + '</button>' : '') + '</div>' +
      '<div class="dd2-bts">' + (fid ? '<button type="button" class="dd2-leve" data-item-grafico="' + esc(fid) + '">' + ic('<path d="M3.5 17l5-5 3.5 3 5.5-6.5 3 2.5"/>', 18) + 'No gráfico</button>' : '') + '<button type="button" class="dd2-ok" data-mesa-enviar="' + esc(chave) + '">' + I_ENVIAR + 'Enviar</button></div></div>';
    return abrirFolha(h, true, 'item');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-item-grafico]'); if (!b) return;
    e.stopPropagation(); var id = b.dataset.itemGrafico; fecharFolha(); irPara('agora'); setTimeout(function () { selecionarPonto(id); }, 300);
  }, true);
  function abrirItemMesaUm(chave) {
    var pz = chave.split(':'), tipo = pz[0], data = pz[1], id = pz.slice(2).join(':');
    if (tipo === 'tx') {
      var t = textosDoDia(data).filter(function (x) { return x.id === id; })[0]; if (!t) return;
      verNovidade('diego:texto:' + id, 'dg-' + id);
      if (AG2 && t.tipo === 'dado') { var xd = diaDaChave(data), evd = xd && eventoDoTexto(t, xd.d.agenda, true);
        if (evd) { var fd = fatosDoDia(xd.d).filter(function (y) { return y.id === evd.id || y.textoId === t.id; })[0]; var fo2 = folhaDado2(evd, data, 'ft:' + data + ':' + evd.id, fd && fd.id); if (fo2) return fo2; } }
      var rtF = resultadoDoTexto(t, data);
      var mtF = !rtF && dolarDoTexto(t, data, horaDe(t.publicadoEm || t.criadoEm));
      return abrirFolha('<p class="folha-eti">do Diego · ' + diaLongo(data).toLowerCase() + ' · ' + horaDe(t.publicadoEm || t.criadoEm) + '</p><h3>' + esc(rtF ? rtF.titulo : mtF ? mtF.manchete : t.titulo) + '</h3>' +
        (rtF ? htmlDestaque(rtF.dq, 'fi-num') + (rtF.dq.resto ? '<p class="folha-sub fi-noticia">' + esc(rtF.dq.resto) + '</p>' : '') + '<p class="fi-fonte">Fonte: ' + esc(rtF.fonte) + '</p>' : mtF ? htmlMotivo(mtF) : '') + (mtF && !mtF.texto ? '' : espDoTexto(mtF ? mtF.texto : t.texto)) + htmlSaber(rtF ? rtF.titulo : mtF ? mtF.manchete : t.titulo) + naSuaMesa(t) + '<button class="folha-leve" type="button" data-fechar>Fechar</button>', true, 'item'); // 09/12 (Diego): o texto primeiro, "Na sua mesa" discreto depois
    }
    var x = diaDaChave(data); if (!x) return;
    var f = fatosDoDia(x.d).filter(function (y) { return y.id === id; })[0]; if (!f) return;
    var ev = (x.d.linhaDoTempo || []).filter(function (e) { return e.id === f.id; })[0] || (x.d.agenda || []).filter(function (e) { return e.id === f.id; })[0] || {};
    var link = urlSegura(ev.url || ev.fonteUrl || (ev.resultado && ev.resultado.url));
    if (AG2 && f.agenda && ev.resultado) { var fo3 = folhaDado2(ev, data, chave, f.id); if (fo3) return fo3; }
    return abrirFolha('<p class="folha-eti">' + (f.agenda ? 'dado' : 'mercado') + ' · ' + diaLongo(data).toLowerCase() + ' · ' + horaDe(f.em) + '</p><h3>' + esc(f.titulo) + '</h3>' +
      // 09/12 (Diego: "o quadro está maior que a notícia, parece propaganda"): a notícia vem primeiro e o "Na sua mesa" fica discreto embaixo
      (function () { var rr = ev.resultado, ep = rr && rr.frase && typeof rr.realizado !== 'number' ? esperadoDaFrase(rr.frase) : null;
        // 12/12 (Diego): o número grande e, ao lado, o que se esperava
        if (ep) return '<span class="fi-num fi-esp"><small>' + esc(ep.quando || 'Atual') + '</small><strong>' + esc(ep.atual) + '</strong><em>' + (ep.rel === 'eq' ? 'Em linha com o esperado' : ep.rel === 'acima' ? 'Acima do esperado' : 'Abaixo do esperado') + ', que era ' + esc(ep.projecao) + '</em></span>' + (ep.resto ? '<p class="folha-sub fi-noticia">' + esc(ep.resto) + '</p>' : '');
        var dq = rr && rr.frase && typeof rr.realizado !== 'number' ? destaqueDoResultado(rr.frase, f.titulo) : null;
        if (!dq) return f.frase ? '<p class="folha-sub fi-noticia">' + esc(f.frase) + '</p>' : '';
        return htmlDestaque(dq, 'fi-num') + (dq.resto ? '<p class="folha-sub fi-noticia">' + esc(dq.resto) + '</p>' : ''); })() + (f.fonte ? '<p class="folha-nota">Fonte: ' + esc(f.fonte) + '</p>' : '') + htmlSaber(f.titulo) + naSuaMesa(ev.tipo ? ev : { titulo: f.titulo, texto: f.frase }) +
      (link ? '<a class="folha-ok" href="' + esc(link) + '" target="_blank" rel="noopener">Ver na fonte</a>' : '') + '<button class="folha-leve" type="button" data-fechar>Fechar</button>', true, 'item');
  }
  // 08/12 (proposta estratégica): cada aviso termina no que ele muda para quem importa ou exporta,
  // com o próximo passo à mão (Criar aviso / Falar com a Mesa). Com o lado anotado, só o lado da pessoa.
  var NSM = {
    alta: { paga: 'Quem importa paga mais caro em reais com o dólar assim.', recebe: 'Quem exporta recebe mais em reais com o dólar assim.' },
    alivio: { paga: 'Alívio para quem importa: o dólar devolveu parte da alta do dia.', recebe: 'Quem exporta vê parte do ganho do dia ficar para trás.' },
    queda: { paga: 'Quem importa paga menos em reais com o dólar mais baixo.', recebe: 'Quem exporta recebe menos em reais com o dólar mais baixo.' }
  };
  // 18/12 (Diego): para Pessoa, o recado fala de quem paga ou recebe em dólar, não de importação e exportação
  var NSM_PESSOA = {
    alta: { paga: 'Quem paga em dólar gasta mais em reais com o dólar assim.', recebe: 'Quem recebe em dólar fica com mais reais com o dólar assim.' },
    alivio: { paga: 'Alívio para quem paga em dólar: o dólar devolveu parte da alta do dia.', recebe: 'Quem recebe em dólar vê parte do ganho do dia ficar para trás.' },
    queda: { paga: 'Quem paga em dólar gasta menos em reais com o dólar mais baixo.', recebe: 'Quem recebe em dólar fica com menos reais com o dólar mais baixo.' }
  };
  function quemSou() { return window.SpotRoda && SpotRoda.quemDoPerfil ? SpotRoda.quemDoPerfil(perfil()) : null; }
  function sentidoDoTexto(t) {
    // fechamento: vale o sentido do dia inteiro, não as frases de dentro do texto
    if (/fechamento/i.test(t.titulo || '')) { var cq = estado.dados && estado.dados.cotacao, vf = cq && cq.valor != null && cq.fechamentoAnterior ? (cq.valor / cq.fechamentoAnterior - 1) * 100 : null; if (vf != null) return vf > 0.05 ? 'alta' : vf < -0.05 ? 'queda' : null; }
    // 10/12: "por que o dólar subiu/caiu" vale o título ("o alívio não apareceu" no texto virava alívio numa alta de 1,4%)
    if (/^\s*por que o d[óo]lar subiu/i.test(t.titulo || '')) return 'alta';
    if (/^\s*por que o d[óo]lar caiu/i.test(t.titulo || '')) return 'queda';
    var x = ((t.titulo || '') + ' ' + (t.texto || '')).toLowerCase();
    if (/perdeu força|perde força|reduz a alta|reduziu a alta|devolve|devolveu|alívio|recua|recuou/.test(x)) return 'alivio';
    if (/[▼🔻]|caiu|cai |queda|em baixa/.test(x)) return 'queda';
    if (/[▲🔺]|subiu|sobe|em alta|dispara/.test(x)) return 'alta';
    var cq2 = estado.dados && estado.dados.cotacao, v = cq2 && cq2.valor != null && cq2.fechamentoAnterior ? (cq2.valor / cq2.fechamentoAnterior - 1) * 100 : null;
    return v == null ? null : v > 0.05 ? 'alta' : v < -0.05 ? 'queda' : null;
  }
  function naSuaMesa(t) {
    if (!EM_WEB || !t) return '';
    var pf = quemSou() === 'pessoa', ef = efeito(t), sen = ef ? null : sentidoDoTexto(t), tx = ef || (sen && (pf ? NSM_PESSOA : NSM)[sen]); if (!tx) return '';
    // 12/12 (revisão): os lados vêm do perfil e de todas as contas anotadas (antes vinham só da conta mais recente,
    // e quem paga e recebe via um lado só, diferente do "E eu com isso?")
    var p = contaDoTopo(), cot = cotAgora(), linhas = [], sl = ladosDaPessoa(), nenhum = !sl.paga && !sl.recebe;
    if (nenhum || sl.paga) linhas.push({ t: pf ? 'Quem paga em dólar' : 'Quem importa', x: tx.paga });
    if (nenhum || sl.recebe) linhas.push({ t: pf ? 'Quem recebe em dólar' : 'Quem exporta', x: tx.recebe });
    var minha = p && p.valor && cot != null ? '<p class="nsm-conta">Seus ' + valorTxt(p) + ' ' + contaDe(p, cot).verbo + ' ' + contaDe(p, cot).txt + ' agora.</p>' : '';
    return '<div class="nsm"><p class="nsm-tit">Na sua mesa</p>' + linhas.map(function (l) { return '<p class="nsm-l">' + (ef && linhas.length > 1 ? '<b>' + l.t + '.</b> ' : '') + esc(l.x) + '</p>'; }).join('') + minha +
      '<div class="nsm-acoes"><button type="button" class="nsm-bt" data-ct="aviso">Criar aviso</button><button type="button" class="nsm-bt nsm-escuro" data-ct="mesa">Falar com a Mesa</button></div></div>';
  }
  // 08/12 (Diego): aberto um item da Mesa, dá para deslizar para o lado (ou tocar nas setas) e ver o próximo,
  // sem voltar à lista. A ordem é a mesma da linha do tempo na tela.
  function chavesDaMesa() { return Array.prototype.map.call(document.querySelectorAll('#p-mesa [data-mesa-item]'), function (e) { return e.dataset.mesaItem; }); }
  // 08/12 (Diego): o "1 de N" conta só as mensagens do dia que a pessoa ainda não abriu; o resto ela vê rolando a lista
  function abertosMesa() { try { var o = JSON.parse(localStorage.getItem('spot-mesa-abertos')) || {}; return o.dia === hojeBR() ? o : { dia: hojeBR(), k: [] }; } catch (e) { return { dia: hojeBR(), k: [] }; } }
  function marcarAberto(k) { var o = abertosMesa(); if (o.k.indexOf(k) < 0) { o.k.push(k); try { localStorage.setItem('spot-mesa-abertos', JSON.stringify(o)); } catch (e) {} if (AG5) setTimeout(function () { marcarSpot(); pintarAg5(); }, 0); } }
  // 08/12 (Diego): ao passar os avisos, só os que ele ainda não viu. Visto = aberto, ou já estava na lista
  // da Mesa numa visita anterior hoje. Se nunca viu a lista hoje, todos do dia entram.
  var novosMesa = null;
  function entrarMesa() {
    var hj = hojeBR(), o; try { o = JSON.parse(localStorage.getItem('spot-mesa-lista')) || {}; } catch (e) { o = {}; }
    var ja = o.dia === hj ? o.k || [] : [], hoje = chavesDaMesa().filter(function (k) { return k.split(':')[1] === hj; });
    novosMesa = hoje.filter(function (k) { return ja.indexOf(k) < 0; });
    try { localStorage.setItem('spot-mesa-lista', JSON.stringify({ dia: hj, k: ja.concat(novosMesa).slice(-200) })); } catch (e) {}
  }
  function abrirItemMesa(chave, dir, fila) {
    if (!fila) {
      var ab = abertosMesa().k, hj = hojeBR();
      fila = chavesDaMesa().filter(function (k) { return k.split(':')[1] === hj && (k === chave || (ab.indexOf(k) < 0 && (!novosMesa || novosMesa.indexOf(k) >= 0))); });
      if (fila.indexOf(chave) < 0 || ab.indexOf(chave) >= 0) fila = [chave];
    }
    marcarAberto(chave);
    var f = abrirItemMesaUm(chave); if (!f) return;
    var lista = fila, i = lista.indexOf(chave), fo = f.querySelector('.folha'); if (!fo) return;
    // 08/12 (Diego): compartilhar direto do aviso, na arte escura com a foto da notícia (a mesma da linha do tempo)
    var eti = fo.querySelector('.folha-eti');
    if (eti) {
      var topo = document.createElement('div'); topo.className = 'mi-topo'; eti.parentNode.insertBefore(topo, eti); topo.appendChild(eti);
      var acoes = document.createElement('div'); acoes.className = 'mi-acoes';
      acoes.innerHTML = (EM_WEB && window.SpotCartaoImagem ? '<button type="button" class="mi-rd" data-mi-env aria-label="Compartilhar como imagem">' + I_ENVIAR + '</button>' : '') + '<button type="button" class="mi-rd" data-fechar aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
      topo.appendChild(acoes);
      var be = acoes.querySelector('[data-mi-env]'); if (be) be.onclick = function () { conta('toque/mesa-aviso-enviar'); enviarCartao(infoDaLinha(chave)); };
    }
    // 08/12 (Diego): o $pot fica vivo acima do cartão, fora dele, na área desfocada e no meio da tela
    var sp = document.createElement('div'); sp.className = 'mi-spot'; sp.setAttribute('aria-hidden', 'true'); sp.innerHTML = SpotDesenho.svg('mi-'); f.appendChild(sp);
    spotVivo(sp.querySelector('svg'), 'mi-');
    // 08/12 (Diego): o $pot nunca some. Se não cabe acima do cartão, ele diminui e vai para o cabeçalho, entre a hora e o enviar
    var poe = function () {
      if (!document.contains(sp) || sp.classList.contains('mi-spot-p')) return;
      var rr = fo.getBoundingClientRect(), topoSeguro = 44;
      if (rr.top - 104 < topoSeguro) {
        var tp = fo.querySelector('.mi-topo'), ac = tp && tp.querySelector('.mi-acoes');
        if (tp) { sp.classList.add('mi-spot-p'); sp.style.top = ''; tp.insertBefore(sp, ac || null); return; }
      }
      sp.style.top = Math.round(rr.top - 104) + 'px';
    };
    poe(); [60, 160, 340, 600].forEach(function (ms) { setTimeout(poe, ms); });
    if (i < 0 || lista.length < 2) return;
    var ant = lista[i - 1], prox = lista[i + 1];
    var seta = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6') + '"/></svg>'; };
    var nav = document.createElement('div'); nav.className = 'mi-nav';
    nav.innerHTML = '<button type="button" class="mi-bt" data-mi="-1"' + (ant ? '' : ' disabled') + ' aria-label="Anterior">' + seta(-1) + '</button><span><b>' + (i + 1) + '</b> de ' + lista.length + '</span><button type="button" class="mi-bt" data-mi="1"' + (prox ? '' : ' disabled') + ' aria-label="Próximo">' + seta(1) + '</button>';
    var fim = fo.querySelector('.folha-leve[data-fechar]'); fo.insertBefore(nav, fim || null);
    if (dir) { fo.classList.add(dir > 0 ? 'mi-vem-dir' : 'mi-vem-esq'); setTimeout(function () { fo.classList.remove('mi-vem-dir', 'mi-vem-esq'); }, 320); }
    // 20/12 (Agora nova): na sequência do "Por que mexeu?", depois do último item da Mesa vem a Agenda
    var ir = function (d) { var k = d > 0 ? prox : ant; if (!k) return; conta('mesa/deslizar'); fo.classList.add(d > 0 ? 'mi-sai-esq' : 'mi-sai-dir'); setTimeout(function () { abrirItemMesa(k, d, lista); }, 160); };
    nav.querySelectorAll('[data-mi]').forEach(function (b) { b.onclick = function () { ir(+b.dataset.mi); }; });
    var x0 = null, y0 = 0;
    fo.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    fo.addEventListener('touchend', function (e) { if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(dx < 0 ? 1 : -1); }, { passive: true });
  }
  window.SpotFita = function (x) {
    if (x.videos) EXTRA.videos = x.videos;
    if (x.dias) EXTRA.dias = x.dias;
    if (x.diegoDias) EXTRA.diegoDias = x.diegoDias;
    if (x.ano) { EXTRA.ano = x.ano; buscarPtax(); }
    if (x.fotosMesa) EXTRA.fotosMesa = x.fotosMesa;
    if (x.juros) EXTRA.juros = x.juros;
    if (x.focus) EXTRA.focus = x.focus;
    if (!estado.dados) return;
    if (estado.aba === 'agora') { desenharGrafico(); renderFitaLista(); }
    if (AG3) { pintarCaro(); caroDoAviso(); }
    if (AG3 && estado.aba === 'meu') try { renderMeu(estado.dados); } catch (e) {}
    // 18/12: as datas guardadas do Fechamento chegam depois da primeira montagem da Consulta
    try { renderConsulta(estado.dados); } catch (e) {}
    renderMesa(estado.dados);
    // 26/12: a PTAX do ano e os dias guardados chegam depois da primeira pintura; sem isto a Agora nova ficava sem Mês e Ano
    pintarAg5();
  };

  // ---------- abas ----------
  // 08/12 (Diego): Mexeu saiu da doca (a Mesa tem o mesmo conteúdo); Vem aí e Consulta abrem pelo menu do $pot,
  // como telas com "Voltar". Quem ainda pedir "mexeu" (conversa, links antigos) vai para a Mesa.
  var ABAS = ['agora', 'mexeu', 'mesa', 'vem', 'consulta', 'meu'].filter(function (a) { return document.getElementById('p-' + a); });
  var DENTRO_DO_SPOT = AG2 ? { consulta: 'Consultas' } : { vem: 'Vem aí', consulta: 'Consultas' };
  var abaAntes = 'agora';
  // ---------- 26/12 (Diego aprovou a v30): a Agora nova, o Plano, os menus e a barra das abas ----------
  // O desenho mora em lib/agora-nova.js, numa área isolada por cima da tela. Aqui fica só a ponte: o dia pronto para mostrar e o
  // que cada toque faz. As telas antigas da Agora e do Meu objetivo continuam prontas por baixo e voltam com spot-agora = 'v3'.
  var AG5 = AG3 && !!window.SpotAgora && (function () { try { return localStorage.getItem('spot-agora') !== 'v3'; } catch (e) { return true; } })();
  // o app inteiro no azul da Agora nova (painel-azul.css, gerado por ferramentas/gera-azul.py); a Agora anterior usa as cores dela
  // a folha azul só sai depois que a outra carregou: um instante sem estilo media a tela errado e escondia os fatos do dia
  if (!AG5) document.querySelectorAll('link[href*="painel-azul.css"]').forEach(function (x) {
    var n = x.cloneNode(); n.href = x.getAttribute('href').replace('painel-azul.css', 'painel.css'); n.onload = function () { x.remove(); }; x.after(n);
  });
  var AG5_API = null, AG5_VEZ = 0, ABAS_AG5 = ['agora', 'mesa', 'vem', 'meu'];
  // objetivo da tela nova ↔ o que o app já guarda (quem, objetivo, lado). "Outro recebimento" se reconhece pelo nome da conta
  var OBJ_AG5 = { 'Vou viajar': ['pessoa', 'viagem', 'paga'], 'Estudo fora': ['pessoa', 'estudo', 'paga'], 'Vou morar fora': ['pessoa', 'mudanca', 'paga'], 'Mando para a família': ['pessoa', 'familia', 'paga'],
    'Pago contas lá fora': ['pessoa', 'paga', 'paga'], 'Imóvel lá fora': ['pessoa', 'imovel', 'paga'], 'Invisto lá fora': ['pessoa', 'investe', 'paga'], 'Importo': ['empresa', 'paga', 'paga'], 'Capital lá fora': ['empresa', 'empresa', 'paga'],
    'Exporto': ['empresa', 'recebe', 'recebe'], 'Recebo de fora': ['pessoa', 'recebe', 'recebe'], 'Recebo da família': ['pessoa', 'familia', 'recebe'], 'Recebo de imóvel': ['pessoa', 'imovel', 'recebe'],
    'Trago investimento': ['pessoa', 'investe', 'recebe'], 'Outro recebimento': ['pessoa', 'recebe', 'recebe'] };
  function rotuloAg5(v) {
    var o = objDaConta(v), q = v.quem || quemSou() || 'pessoa', l = v.lado === 'recebe' ? 'recebe' : 'paga';
    if (l === 'recebe' && v.desc === 'Outro recebimento') return v.desc;
    var bate = function (comQuem) { return Object.keys(OBJ_AG5).filter(function (k) { var x = OBJ_AG5[k]; return k !== 'Outro recebimento' && x[1] === o && x[2] === l && (!comQuem || x[0] === q); })[0]; };
    return bate(true) || bate(false) || (l === 'recebe' ? (q === 'empresa' ? 'Trago investimento' : 'Recebo de fora') : q === 'empresa' ? 'Importo' : 'Pago contas lá fora');
  }
  // lê o texto de um print dentro do aparelho (tesseract.js, em lib/ocr). Só carrega quando a pessoa escolhe a imagem; nada é enviado
  var OCR9 = null;
  function lerPrintAg5(f) {
    var src = new URL('lib/ocr/', location.href).href, solta = null;
    if (!OCR9) OCR9 = new Promise(function (ok, ruim) { if (window.Tesseract) return ok(); var s = document.createElement('script'); s.src = src + 'tesseract.min.js'; s.onload = ok; s.onerror = ruim; document.head.appendChild(s); })
      .then(function () { return window.Tesseract.createWorker('por', 1, { workerPath: src + 'worker.min.js', corePath: src + 'tesseract-core-simd-lstm.js', langPath: src.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', logger: function () {} }); }).catch(function (e) { OCR9 = null; throw e; });
    // o print entra em cinza e do tamanho certo para a leitura; fundo escuro vira claro
    var tela = new Promise(function (ok, ruim) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { var W = Math.min(1500, Math.max(1100, im.naturalWidth)), k = Math.min(W / im.naturalWidth, 3800 / im.naturalHeight), c = document.createElement('canvas'), x; c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data, i, s = 0, g; for (i = 0; i < p.length; i += 4) { g = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; s += g; p[i] = p[i + 1] = p[i + 2] = g; } if (s / (p.length / 4) < 110) for (i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - p[i]; x.putImageData(d, 0, 0); ok(c); }; im.onerror = function () { URL.revokeObjectURL(u); ruim(new Error('imagem')); }; im.src = u; });
    var prazo = new Promise(function (_, ruim) { solta = setTimeout(function () { ruim(new Error('demorou')); }, 60000); });
    return Promise.race([Promise.all([OCR9, tela]).then(function (r) { return r[0].recognize(r[1]); }).then(function (r) { return r.data.text; }), prazo]).then(function (t) { clearTimeout(solta); return t; }, function (e) { clearTimeout(solta); throw e; });
  }
  // contrato em PDF: o texto sai do próprio arquivo, sem rede (pdf.js, em lib/pdf). PDF escaneado vira imagem e passa pela mesma leitura do print
  var PDF9 = null;
  function lerPdfAg5(f) {
    var src = new URL('lib/pdf/', location.href).href;
    if (!PDF9) PDF9 = import(src + 'pdf.min.mjs').then(function (m) { m.GlobalWorkerOptions.workerSrc = src + 'pdf.worker.min.mjs'; return m; }).catch(function (e) { PDF9 = null; throw e; });
    return Promise.all([PDF9, f.arrayBuffer()]).then(function (r) { return r[0].getDocument({ data: new Uint8Array(r[1]), isEvalSupported: false, disableFontFace: true, useSystemFonts: true, verbosity: 0 }).promise; }).then(function (doc) {
      var n = Math.min(4, doc.numPages), txt = [], i = 1;
      function pagina() { return i > n ? txt.join('\n') : doc.getPage(i++).then(function (pg) { return pg.getTextContent(); }).then(function (c) { txt.push(linhasPdf(c.items)); return pagina(); }); }
      return Promise.resolve(pagina()).then(function (t) {
        if (/\d[\d.]*,\d{2}/.test(t)) return t;
        return doc.getPage(1).then(function (pg) { var v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(3, 1500 / v0.width) }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); return pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise.then(function () { return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); }); }).then(lerPrintAg5);
      }).then(function (t) { doc.destroy(); return t; }, function (e) { doc.destroy(); throw e; });
    });
  }
  // junta os pedaços do PDF em linhas, de cima para baixo e da esquerda para a direita
  function linhasPdf(it) {
    var L = []; it.forEach(function (x) { if (!x.str || !x.str.trim()) return; var y = x.transform[5], l = L.filter(function (l) { return Math.abs(l.y - y) < 3.5; })[0]; if (!l) L.push(l = { y: y, p: [] }); l.p.push({ x: x.transform[4], w: x.width || 0, s: x.str }); });
    return L.sort(function (a, b) { return b.y - a.y; }).map(function (l) { var f = null; return l.p.sort(function (a, b) { return a.x - b.x; }).map(function (p) { var s = (f == null ? '' : p.x - f > 8 ? '   ' : p.x - f > .8 ? ' ' : '') + p.s; f = p.x + p.w; return s; }).join(''); }).join('\n');
  }
  function lerDocAg5(f) { return /pdf$/i.test(f.type || '') || /\.pdf$/i.test(f.name || '') ? lerPdfAg5(f) : lerPrintAg5(f); }
  function chaveC5(c) { return [c.dia, c.usd, c.rs, c.iof]; }
  function contaAg5() { var c = contaDoTopo(); return c && c.id ? lerLista('spot-vencs').filter(function (v) { return v && v.id === c.id && !v.fim; })[0] || null : null; }
  function rascunhoAg5() { try { return JSON.parse(localStorage.getItem('spot-ag5-rascunho')) || null; } catch (e) { return null; } }
  function gravarRascunhoAg5(r) { try { if (r) localStorage.setItem('spot-ag5-rascunho', JSON.stringify(r)); else localStorage.removeItem('spot-ag5-rascunho'); } catch (e) {} }
  function diaCurtoAg5(iso) { return F.partesBR(iso + 'T12:00:00-03:00').weekday.replace('-feira', ''); }
  function horaAg5(iso) { return horaDe(iso).replace(/h00$/, 'h'); }
  function pontosAg5(s, dia) { // a linha de um dia em minutos, das 9h em diante, sempre crescente
    // 28/12 (Diego, foto da Semana na segunda às 7h): um preço de outro dia virava uma linha reta. Só entram pontos do próprio dia, e um ponto só não é linha
    var l = (s || []).filter(function (p) { return p && p.valor > 1 && (!dia || F.dataISO(p.em) === dia); }).map(function (p) { return [Math.round(horaNum(p.em) * 60), p.valor]; }).filter(function (p) { return p[0] >= 535 && p[0] <= 1080; }).sort(function (a, b) { return a[0] - b[0]; });
    l = l.filter(function (p, i) { return !i || p[0] > l[i - 1][0]; });
    if (dia && l.length < 2) return [];
    if (l.length && l[0][0] !== 540) { if (l[0][0] < 540) l[0][0] = 540; else l.unshift([540, l[0][1]]); }
    return l;
  }
  // o preço de cada dia desde que a pessoa anotou: PTAX nos dias antigos, a linha do app nos últimos, e o preço de agora no fim
  function serieContaAg5(v, d) {
    var ini = new Date(v.em || Date.now()), dia0 = F.dataISO(ini.toISOString()), hoje = hojeBR(), out = [[0, v.cotAnotada, quandoAnotou(v.em).replace(/^as /, 'às ')]], x = 1;
    var com = {}; diasDaFita(d, 40).forEach(function (y) { com[y.data] = pontosAg5(y.d.serie, y.data); });
    var dias = pontosDoAno().map(function (p) { return p.d; }).concat(Object.keys(com)).filter(function (k, i, a) { return k >= dia0 && k <= hoje && a.indexOf(k) === i; }).sort(), ptax = {};
    pontosDoAno().forEach(function (p) { ptax[p.d] = p.v; });
    dias.forEach(function (k) {
      var rot = k === hoje ? 'hoje' : 'em ' + dataBR(k), l = com[k];
      if (l && l.length > 1) l.forEach(function (p) { if (k === dia0 && p[0] <= horaNum(ini.toISOString()) * 60) return; out.push([x + (p[0] - 540) / 540 * .98, p[1], k === hoje ? 'às ' + F.hora(k + 'T' + ('0' + Math.floor(p[0] / 60)).slice(-2) + ':' + ('0' + p[0] % 60).slice(-2) + ':00-03:00') : rot]); });
      else if (ptax[k] && k !== dia0) out.push([x + .9, ptax[k], rot]);
      x++;
    });
    var c = cotAgora(); if (c) out.push([Math.max(x, out[out.length - 1][0] + .02), c, 'agora']);
    return out;
  }
  // a leitura do dia em partes, com as palavras do próprio texto: nada é resumido nem reescrito aqui
  function partesAg5(txt) {
    var lim = function (x) { return semEmoji(String(x || '').replace(/[*_]/g, '')).replace(/US\$/g, 'USD').replace(/\s+/g, ' ').trim(); }, out = [], at = null;
    var abre = function (h) { at = { h: h, l: [] }; out.push(at); }, pula = false, cabeca = true;
    String(txt || '').replace(/\r/g, '').split('\n').forEach(function (l) {
      var c = lim(l); if (!c) return;
      if (cabeca) { cabeca = false; if (/^\*[^*]+\*$/.test(l.trim())) return; }
      if (/^(mesa de c[âa]mbio|informação para decisões financeiras\.?)$/i.test(c)) return;
      if (/^destaque do dia$/i.test(c)) { pula = true; return; }
      if (/^\*[^*:]+\*$/.test(l.trim()) && !/→/.test(l)) { pula = false; abre(c); return; }
      if (pula) return;
      var rot = /^_?([^:|•]{3,24}):\s+(.+)$/.exec(c), mm = /^[•\-]\s*([^:]{2,40}):\s*(.+)$/.exec(c);
      if (mm) { if (!at) abre(''); at.l.push([mm[1], mm[2]]); return; }
      if (rot && !/^[•\-]/.test(c)) { abre(rot[1]); at.l.push(rot[2]); at = null; return; }
      if (!at) abre(''); at.l.push(c.replace(/^[•\-]\s*/, ''));
    });
    return out.filter(function (p) { return p.l.length; }).map(function (p) {
      var par = p.l.filter(function (x) { return typeof x !== 'string'; });
      if (par.length === p.l.length && par.every(function (x) { return x[1].length <= 22; })) return { h: p.h, q: par.map(function (x) {
        var v = x[1].replace(/\s*[▲▼]\s*/g, ' ').trim(), s = /▲/.test(x[1]) ? '▲' : /▼/.test(x[1]) ? '▼' : '', nota = /^(.*?)\s*\(([^)]*)\)$/.exec(v);
        return [x[0].replace(/\s*\(([^)]*)\)/, ''), (s ? s + ' ' : '') + (nota ? nota[1] : v).replace(/^[+\-−](?=\d)/, s ? '' : '$&'), nota ? nota[2] : '']; }) };
      if (par.length === p.l.length) return { h: p.h, dl: par.map(function (x) { return [x[0], p.h ? maiuscula(x[1]) : x[1]]; }) };
      return { h: p.h, p: p.l.map(function (x) { return maiuscula(typeof x === 'string' ? x.replace(/\s*\|\s*/g, ' · ') : x[0] + ': ' + x[1]); }) };
    });
  }
  // 26/12 (Diego: "você sumiu com o botão ler e ouvir"): em feriado, fim de semana ou antes da edição do dia, Ler e Ouvir
  // seguem com a última edição e o último áudio (a tela mostra a data deles). Até 7 dias para trás.
  function ultimosDiasAg5(d) {
    var h = hojeData(d), lim = F.dataISO(new Date(new Date(h + 'T12:00:00-03:00').getTime() - 7 * 864e5).toISOString());
    return [h].concat(Object.keys(EXTRA.diegoDias).filter(function (k) { return k < h && k >= lim; }).sort().reverse());
  }
  function textoAg5(dia, tipo) { return textosDoDia(dia).filter(function (x) { return x.tipo === tipo; }).pop(); }
  // 27/12 (Diego): "Ler" mostra o texto principal mais novo do último dia que tem texto: a Expectativa e, depois das 17h, o Fechamento
  function leituraAg5(d) {
    var dia = ultimosDiasAg5(d).filter(function (k) { return textoAg5(k, 'fechamento') || textoAg5(k, 'expectativa'); })[0]; if (!dia) return null;
    var f = textoAg5(dia, 'fechamento'), e = textoAg5(dia, 'expectativa'), r = folhaTextoAg5(f || e);
    if (f && e) r.outro = folhaTextoAg5(e); // lendo o Fechamento, a Expectativa do dia fica no pé
    return r;
  }
  // "Ouvir" é o áudio mais novo, e o texto dele é o do mesmo momento: gravado até o meio-dia, a Expectativa daquele dia; depois das 17h, o Fechamento
  function audiosAg5(d) { return ultimosDiasAg5(d).map(function (k) { return midiaDoDia(k).filter(function (m) { return m.tipo === 'audio' && urlSegura(urlDoSite(m.a.url)); }); }).filter(function (l) { return l.length; })[0] || []; }
  // o comentário gravado no meio do dia fala do que aconteceu ali: não ganha texto de outro momento
  function textoDoAudioAg5(em) { var h = horaNum(em), t = h < 12 ? textoAg5(F.dataISO(em), 'expectativa') : h >= 17 ? textoAg5(F.dataISO(em), 'fechamento') : null; return t ? folhaTextoAg5(t) : null; }
  function fichaAudioAg5(md, chDia) { return { id: md.id, url: urlDoSite(md.a.url), dur: md.a.duracaoSeg || 0, tit: tituloAudio(md.a), nome: md.titulo, h: horaAg5(md.em), min: F.dataISO(md.em) === chDia ? Math.round(horaNum(md.em) * 60) : null, quando: diaPorExtensoAg5(md.em) + ', ' + horaAg5(md.em), texto: textoDoAudioAg5(md.em) }; }
  function folhaTextoAg5(t) {
    var ex = t.tipo === 'expectativa', em = t.publicadoEm || t.criadoEm, dest = null, ls = String(t.texto || '').split('\n');
    if (ex) ls.some(function (l, i) {
      if (!/^\*?destaque do dia/i.test(l.trim())) return false;
      var a = semEmoji(String(ls[i + 1] || '').replace(/[*_]/g, '')).trim(), m = /^(\d{1,2}h\d{0,2})\s*(?:→|->|·|-)\s*(.+)$/.exec(a);
      dest = { h: m ? m[1] : '', t: m ? m[2] : a, x: semEmoji(String(ls[i + 2] || '').replace(/[*_]/g, '')).trim() }; return !!a;
    });
    // 27/12 (Diego: "a tela do fechamento na loja está melhor"): a variação grande com o selo, fechou em | anterior e o placar em linhas,
    // com a mesma conta do cartão da Mesa; a foto é a do Fechamento (o sino), não a do amanhecer
    var fd = ex ? null : fechamentoDoTexto(t, F.dataISO(em), horaAg5(em)), partes = partesAg5(fd ? fd.texto : t.texto), fe = null;
    if (fd) { fe = { rot: fd.rotNum, num: triVar(fd.num, fd.cor), cor: fd.cor, selo: fd.selo === 'Andando de lado' ? 'De lado' : fd.selo, val: fd.cotacao, ant: fd.ontem, foto: fd.foto && fd.foto.url || '', pl: [] };
      if (partes[0] && !partes[0].h && (partes[0].q || partes[0].dl)) fe.pl = partes.shift(); fe.pl = (fe.pl.q || fe.pl.dl || []).map(function (k) { var m = /^(.*?)\s*\(([^)]*%)\)\s*[▲▼]?$/.exec(k[1]); return [k[0], (m ? m[1] : k[1]).replace(/\s*[▲▼]\s*/g, ' ').trim(), k[2] || (m ? m[2] : '')]; }); }
    // Ontem vira placar e Hoje vira linha do tempo, como no Fechamento; o que não tiver esse formato fica como texto
    partes.forEach(function (q) { if (!q.p || q.p.length !== 1) return; var ps = q.p[0].split(' · '), pr = ps.map(function (x) { return /^ontem$/i.test(q.h) ? /^(.+?)\s+(R\$.*)$/.exec(x) : /^hoje$/i.test(q.h) ? /^(\d{1,2}h\d{0,2})\s+(.+)$/.exec(x) : null; });
      if (!pr.every(Boolean)) return; if (/^ontem$/i.test(q.h)) q.pl = pr.map(function (m) { return [m[1], m[2], '']; }); else { q.dl = pr.map(function (m) { return [m[1], maiuscula(m[2])]; }); q.fi = 1; } });
    // 30/12: no Fechamento a frase do dia sobe para o alto e o "Amanhã" vira linhas com a bandeira, como na Agenda
    var frase = ''; if (fe) partes = partes.filter(function (q) { if (!/^em uma frase$/i.test(q.h) || !q.p) return true; frase = q.p.join(' '); return false; });
    if (fe) partes.forEach(function (q) { if (!q.p || !/^amanh[ãa]/i.test(q.h)) return; var px = SpotOrdem.proximos([t], F.dataISO(em)).filter(function (z) { return SpotOrdem.dist(F.dataISO(em), z.data) === 1; })[0]; if (px && px.itens.length) q.am = px.itens.map(function (i) { return { i: bansN(i.paises), t: maiuscula(i.nome), h: i.hora || '' }; }); });
    return { id: t.id, fe: fe, frase: frase, tit: ex ? 'Expectativa do dólar hoje' : 'Fechamento do dólar', quando: diaPorExtensoAg5(em) + ', ' + horaAg5(em), dest: dest && dest.t ? dest : null, partes: partes, chave: 'tx:' + F.dataISO(em) + ':' + t.id };
  }
  var MESES_LONGOS_AG5 = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function diaPorExtensoAg5(em) { var d = F.dataISO(em); return diaCurtoAg5(d).replace(/^./, function (x) { return x.toUpperCase(); }) + ', ' + (+d.slice(8)) + ' de ' + MESES_LONGOS_AG5[+d.slice(5, 7) - 1]; }
  function vistosAg5() { try { return JSON.parse(localStorage.getItem('spot-ag5-visto')) || {}; } catch (e) { return {}; } }
  function moedasAg5(d) {
    var out = [{ k: 'USD', n: 'Dólar', v: 0, pct: 0, o: 0, p: null }], te = (d.termometros && d.termometros.itens) || [], it = function (id) { return te.filter(function (x) { return x.id === id; }).map(radarVivo)[0]; };
    var mo = window.SPOT_MOEDAS || {}; [['EUR', 'Euro'], ['CAD', 'Dólar canadense'], ['GBP', 'Libra'], ['AUD', 'Dólar australiano'], ['AED', 'Dirham dos Emirados']].forEach(function (m) { var x = mo[m[0]]; if (x && x.v > .05 && x.v < 100 && isFinite(x.pct)) out.push({ k: m[0], n: m[1], v: +x.v, pct: x.pct == null ? null : +x.pct }); });
    [['dxy', 'DXY', 'Dólar no mundo'], ['ust10', 'US10Y', 'Juro dos EUA, 10 anos']].forEach(function (m) { var x = it(m[0]); if (x && x.valor != null) out.push({ k: m[1], n: m[2], v: x.valor, pct: x.variacaoPct == null ? null : x.variacaoPct, s: x.detalhe || '' }); });
    ((d.fechamento && d.fechamento.itens) || []).forEach(function (x) { if (/ibov/i.test(x.id + x.nome) && x.valor != null) out.push({ k: 'IBOV', n: 'Ibovespa', v: x.valor, pct: x.variacaoPct == null ? null : x.variacaoPct, s: x.detalhe || 'no último fechamento' }); });
    return out;
  }
  // 26/12: ao lado de "Dólar à vista" cabem umas 22 letras; a frase inteira entrava por cima do $pot
  function curtoTm(t) {
    return t.replace(/, (última taxa recebida|antes da abertura)$/, '').replace(/^Última taxa às (\S+), sem conexão$/, 'Sem conexão, $1');
  }
  function dadosAg5() {
    var d = estado.dados, c = d.cotacao || {}, hoje = hojeBR(), mom = momentoDoDia(d), agora = agoraRef(d), dia = pontosAg5(d.serie, hojeData(d)), ref = refDia(d), r = {};
    var dias = diasDaFita(d, 40), ant = dias.filter(function (x) { return x.data < hojeData(d) && pontosAg5(x.d.serie, x.data).length > 1; }).pop();
    var semHoje = dia.length < 2 || hojeData(d) !== hoje;
    // 26/12: no feriado de Natal a edição ainda era a da véspera e a tela dizia "9h, o dólar abre"; quem manda é o calendário
    r.mom = mom === 'fimdesemana' || mom === 'feriado' || feriadoBR(hoje) ? 'folga' : mom === 'depois' ? 'depois' : mom === 'antes' || semHoje ? 'antes' : '';
    if (r.mom === 'antes' && dia.length > 1 && hojeData(d) === hoje) r.mom = '';
    r.hoje = hoje; r.preco = c.valor;
    // sem negócio hoje a variação é a publicada do último pregão, e a comparação é com o dia antes dele
    var v0 = L.variacao(c); r.ontem = v0 != null ? c.valor / (1 + v0 / 100) : c.fechamentoAnterior || c.valor;
    if (!c.varDe && c.fechamentoAnterior && Math.abs(r.ontem - c.fechamentoAnterior) < .003) r.ontem = c.fechamentoAnterior;
    r.ontemRot = c.varDe ? diaCurtoAg5(utilAntes(c.observadoEm ? F.dataISO(c.observadoEm) : hoje)) : ref.nome; r.sobre = c.varDe ? 'no último pregão' : 'sobre o fechamento de ' + ref.nome;
    var base = dia.length > 1 ? dia : ant ? pontosAg5(ant.d.serie, ant.data) : []; if (base.length < 2) base = [[540, r.ontem], [1020, c.valor]];
    if (dia.length > 1) base = base.slice(0, -1).concat([[base[base.length - 1][0], c.valor]]);
    r.dia = base; r.tm = curtoTm(String(linhaAtualizado(d, c)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').replace(/, até .*atraso.*$/, '').replace(/, \d\d\/\d\d · /, ' às ').replace(/ · /g, ', ').trim());
    // semana: um dia ao lado do outro, na ordem
    var emLinha = function (l) { return l.map(function (x) { return { k: x.data, l: pontosAg5(x.d.serie, x.data), a: x.d.cotacao && x.d.cotacao.fechamentoAnterior }; }).filter(function (x) { return x.l.length > 1; }); }, sem = emLinha(diasDaSemana(d));
    // na segunda antes da abertura ainda não há linha nesta semana: aparece a semana anterior inteira (regra de 09/12)
    if (!sem.length) { var ult = emLinha(dias.filter(function (x) { return x.data < hoje; })), sg = function (k) { var t = new Date(k + 'T12:00:00Z'); return new Date(t - ((t.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); }; if (ult.length) sem = ult.filter(function (x) { return x.k >= sg(ult[ult.length - 1].k); }); }
    r.semana = []; r.semE = []; r.semBase = sem.length ? sem[0].a || null : null;
    sem.forEach(function (x, i) { x.l.forEach(function (p) { r.semana.push([i + (p[0] - 540) / 545, p[1], dataBR(x.k) + ' ' + horaAg5(x.k + 'T' + ('0' + Math.floor(p[0] / 60)).slice(-2) + ':' + ('0' + p[0] % 60).slice(-2) + ':00-03:00')]); }); });
    var tot = r.semana.length ? r.semana[r.semana.length - 1][0] || 1 : 1; sem.forEach(function (x, i) { if (i / tot < .95) r.semE.push([i / tot, i ? x.k.slice(8) : dataBR(x.k)]); });
    if (r.semana.length && sem[sem.length - 1].k === hoje) r.semana[r.semana.length - 1][1] = c.valor;
    r.semDe = sem.length ? dataBR(sem[0].k) : dataBR(hoje); r.semFim = sem.length && sem[sem.length - 1].k !== hoje ? dataBR(sem[sem.length - 1].k) : 'hoje'; r.semRef = sem.length ? dataBR(utilAntes(sem[0].k)) + ':' : 'antes'; // 27/12 (Diego): "antes 5,659" não dizia de quando; agora leva a data do fechamento
    var ano = pontosDoAno(); r.ano = ano; r.mes = ano.slice(-22); r.diaD = [{ d: hoje, v: r.ontem }, { d: hoje, v: c.valor }];
    // por que mexeu: a mesma resposta de hoje, com o motivo e a fonte já conferidos
    var mot = document.createElement('div'); mot.innerHTML = porQueAg3(d);
    var li = mot.querySelectorAll('li'), par = mot.querySelectorAll('p');
    r.mot = (li.length ? Array.prototype.map.call(li, function (x) { return x.innerHTML; }).join(' ') : Array.prototype.map.call(par, function (x) { return x.innerHTML; }).join(' ')).replace(/US\$/g, 'USD');
    // 26/12 (Diego): o quadro do pé já diz se o dólar está em alta, em baixa ou de lado; aqui o texto começa pelo motivo
    r.mot = semEstadoAg5(r.mot);
    // 28/12: a resposta leva a hora dela na frente, no mesmo desenho da linha de baixo ("15h Balança comercial"). Só no formato com título, que tem limite de letras
    var anH = mot.querySelector('.ag3-an') && analiseAg3(d).a; if (anH && anH.titulo && !anH.fechamento) r.mot = '<b>' + horaAg5(anH.em) + '</b> ' + r.mot;
    var feitos = fatosDoDia(d).filter(function (f) { return !f.alerta; }), px = ctxConversa(d, {}).proximo, st = slidesAgendaAg3(d, 6), vis = lerVistosWeb().concat(vistosAg5().fatos || []);
    r.volta = (function () { var u = proximoUtil(hoje); return u.amanha ? 'amanhã' : /^(sábado|domingo)$/.test(u.nome) ? 'no ' + u.nome : 'na ' + u.nome; })();
    var pxs = st.map(function (x) { return x.ev; }), p1 = pxs[0], qd = function (e) { var k = F.dataISO(e.em), n = Math.round((new Date(k + 'T12:00:00Z') - new Date(hoje + 'T12:00:00Z')) / 864e5); return n === 0 ? '' : n === 1 ? 'amanhã' : n < 7 ? diaCurtoAg5(k) : dataBR(k); };
    var dpr = c.observadoEm ? F.dataISO(c.observadoEm) : '', npr = dpr && dpr !== hoje ? diaCurtoAg5(dpr) : ref.nome;
    if (r.mom === 'antes' && horaNum(new Date().toISOString()) < 9 && !(p1 && !qd(p1) && horaNum(p1.em) < 9)) r.prox = { b: '9h', x: 'O dólar abre. Até lá, vale o preço de ' + npr + '.' };
    else if (r.mom === 'folga') r.prox = { b: r.volta.replace(/^n[ao] /, '').replace(/^./, function (x) { return x.toUpperCase(); }), x: 'O dólar volta a abrir às 9h.' };
    else if (p1) r.prox = { b: horaAg5(p1.em), x: (p1.fecha ? 'Fechamento do dólar.' : p1.tit + (qd(p1) ? ', ' + qd(p1) : '') + '.') + ' Eu te aviso aqui.', ch: 'ev:' + p1.id }; else r.prox = null;
    if (r.prox && !p1) delete r.prox.ch;
    // fatos do dia, do mais novo para o mais antigo; tocar abre o Story deles
    var chDia = hojeData(d);
    r.fatos = feitos.slice().sort(function (a, b) { return new Date(b.em) - new Date(a.em); }).slice(0, 8).map(function (f) {
      var ev = f.agenda ? (d.agenda || []).filter(function (e) { return e.id === f.id; })[0] : null, np = ev && ev.resultado ? numerosDaFrase(ev.resultado.frase || f.frase || '') : null, ch = f.textoId ? 'tx:' + chDia + ':' + f.textoId.replace(/^dg-/, '') : 'ft:' + chDia + ':' + f.id;
      return { ch: ch, em: f.em, h: horaAg5(f.em), o: ev ? 'Dado' + (ev.pais === 'US' ? ', EUA' : ev.pais === 'BR' ? ', Brasil' : '') : 'Mercado', t: semEmoji(String(f.titulo).replace(/US\$/g, 'USD')), n: np && np.atual ? String(np.atual).replace(/US\$/g, 'USD') : '', e: np && np.selo ? String(np.selo).toLowerCase() : '', c: np && np.cor || '', vi: vis.indexOf(ch) >= 0 };
    });
    r.fatosTit = r.mom === 'folga' || chDia !== hoje ? 'Fatos de ' + diaCurtoAg5(chDia) : 'Fatos do dia';
    r.semFatos = 'Ainda não saiu nenhum dado hoje. Quando sair, eu te conto aqui.';
    var dado = feitos.filter(function (f) { return f.agenda && f.frase && horaNum(f.em) >= 9; }).pop() || feitos.filter(function (f) { return horaNum(f.em) >= 9; }).pop();
    r.fato = dado && !r.mom.match(/folga|antes/) ? { min: Math.round(horaNum(dado.em) * 60), rot: horaAg5(dado.em) + ', ' + encurta(semEmoji(dado.titulo), 24), ch: (r.fatos.filter(function (x) { return x.em === dado.em; })[0] || {}).ch || 0 } : null;
    var lista2 = pxs.filter(function (e) { return !e.fecha; }).slice(0, 3); r.prox2Tit = 'O que vem';
    if (lista2.length && lista2.every(function (e) { return qd(e) === qd(lista2[0]); })) r.prox2Tit = qd(lista2[0]) ? qd(lista2[0]).replace(/^./, function (x) { return x.toUpperCase(); }) : 'Ainda hoje';
    r.prox2 = lista2.map(function (e) { return { ch: 'ev:' + e.id, h: horaAg5(e.em), t: e.tit.replace(/US\$/g, 'USD'), x: r.prox2Tit === 'O que vem' ? (qd(e) || 'hoje').replace(/^./, function (x) { return x.toUpperCase(); }) : '' }; });
    // leitura e áudio do dia
    r.exp = leituraAg5(d); 
    var px = EXTRA.ano && EXTRA.ano.pontos && EXTRA.ano.pontos.filter(function (q) { return q.d <= hoje; }).pop(); r.ptax = px || null;
    r.audios = audiosAg5(d).map(function (m) { return fichaAudioAg5(m, chDia); }); r.audio = r.audios[r.audios.length - 1] || null;
    // 27/12 (Diego): o vídeo do dia aparece na Agora, como no app da loja
    var vd = midiaDoDia(hojeData(d)).filter(function (m) { return m.v; }).pop(); r.video = vd ? { id: vd.id, tit: vd.titulo, h: F.dataISO(vd.em) === chDia ? horaAg5(vd.em) : diaCurtoAg5(F.dataISO(vd.em)), dur: vd.dur, capa: vd.capa || 'imagens/diego.jpg' } : null;
    r.sig = (r.exp ? r.exp.id : '') + '|' + (r.audio ? r.audio.id : ''); r.viu = r.sig === '|' || vistosAg5().sig === r.sig;
    // a pessoa: conta, aviso, histórico e checklist
    var v = contaAg5(), ra = v ? null : rascunhoAg5(); r.conta = null; r.rascunho = null;
    var doDia = function (em) { return F.dataISO(new Date(em || Date.now()).toISOString()) === hoje; }, monta = function (x) { var n = doDia(x.em); return { id: x.id || '', valor: x.valor, moeda: x.moeda === 'BRL' ? 'BRL' : 'USD', data: x.data || '', semData: !!x.semData, cot: x.cotAnotada || c.valor, compras: x.compras || [], semObj: x.semObj ? 1 : 0, novo: n, desde: F.dataISO(new Date(x.em || Date.now()).toISOString()), ini: n ? 'hoje' : quandoAnotou(x.em), serie: x.cotAnotada && !n ? serieContaAg5(x, d) : null }; };
    if (v) { r.conta = monta(v); r.conta.rotulo = rotuloAg5(v); } else if (ra && ra.valor) { r.rascunho = monta({ valor: ra.valor, moeda: ra.moeda, data: ra.data, semData: ra.semData, cotAnotada: ra.cot, em: ra.em, compras: ra.compras, semObj: ra.semObj }); r.rascunho.rotulo = ''; }
    r.tck = v ? tipoCheck(v) : 'paga'; r.feitos = v ? lerChecks()[v.id || v.data] || {} : {};
    var al = alertas().map(function (x) { return x.valor; }).sort(function (a, b) { return Math.abs(a - c.valor) - Math.abs(b - c.valor); }), bt = batidosHoje().pop(); r.alertas = al; r.alerta = al.length ? al[0] : null;
    r.bateu = !al.length && bt ? { v: bt.valor, h: bt.em ? horaDe(bt.em) : '' } : null;
    r.hist = historico().slice(0, 12).map(function (h) { return { t: resumoConta(h).replace(/US\$/g, 'USD'), s: h.fim ? 'Encerrado em ' + dataBR(F.dataISO(new Date(h.fim).toISOString())) : 'Venceu em ' + dataBR(h.data) }; });
    r.novas = novasN().length;
    r.nome = nomeEu(); r.foto = fotoEu(); r.moedas = moedasAg5(d); r.moedas[0].o = r.ontem; r.moedas[0].p = base.map(function (p) { return p[1]; });
    r.media = window.SpotCaro ? SpotCaro.rotulo(leituraCaro()).replace(' do ano', '') : '';
    try { var dz = spot && spot.decisao && spot.decisao(); r.olhos = dz && dz.olhos; } catch (e) {}
    Object.assign(r, mancheteAg5(d, r)); r.ult = npr; if (r.prox && p1) r.prox.dia = qd(p1);
    var pq0 = perfil() || {}; r.quer = !v && !(ra && ra.valor) && /^(paga|recebe)$/.test(pq0.lado || '') ? pq0.lado : '';
    if (document.documentElement.classList.contains('claro')) r = JSON.parse(JSON.stringify(r).replace(/\bUSD (?=[\d.,])/g, 'US$ '));
    return r;
  }
  // 31/12 (visual claro): a manchete e as duas linhas da Agora. Com as observações do dia, o título delas; sem elas, o que se sabe,
  // sem dizer que foi a causa. O texto é sempre publicado ou calendário
  function mancheteAg5(d, r) {
    var a = analiseAg3(d).a, limpa = function (t) { var x = document.createElement('div'); x.innerHTML = t || ''; return x.textContent.replace(/\s+/g, ' ').trim(); }, frase = function (t) { return /^(.{12,86}?[.!?])(\s+(?=\S)|$)/.exec(t); };
    var fz = fraseFechamento(textoAg5(hojeData(d), 'fechamento')), de = r.exp && r.exp.dest, hojeExp = r.exp && r.exp.dia === r.hoje;
    if (r.mom === 'folga') return { tit: 'O dólar volta a abrir ' + r.volta + ', às 9h', txt: fz || 'Até lá, vale o preço do último fechamento.' };
    if (r.mom === 'antes') return hojeExp && de && de.t ? { tit: de.t, txt: (de.x ? de.x.replace(/([^.!?])$/, '$1.') + ' ' : '') + (de.h ? 'Sai às ' + de.h + '. ' : '') + 'O dólar abre às 9h.' } : { tit: 'O dólar abre às 9h', txt: 'Até lá, vale o preço do último fechamento.' + (r.prox && r.prox.ch ? ' ' + limpa(r.prox.x).replace(/ Eu te aviso aqui\.$/, '') : '') };
    if (a && a.titulo) return { tit: semPontoFinal(a.titulo), txt: a.texto };
    var t = limpa(r.mot), m = frase(t), f = r.fatos[0];
    if (/^(Quase igual|Fechou quase igual|\d+,\d+% mais|Fechou \d+,\d+% mais)/.test(t) || !t) return f ? { tit: f.t, txt: 'Saiu às ' + f.h + '. ' + (t || '') } : { tit: 'Nenhum dado importante saiu até agora', txt: t };
    if (m && t.length > m[0].length) return { tit: semPontoFinal(m[1]), txt: t.slice(m[0].length) };
    return f ? { tit: f.t, txt: t } : { tit: t.length <= 86 ? semPontoFinal(t) : 'O que se sabe até agora', txt: t.length <= 86 ? '' : t };
  }
  function semPontoFinal(t) { return semEmoji(String(t)).replace(/\.\s*$/, ''); }
  function encurta(t, n) { t = String(t || ''); if (t.length <= n) return t; var p = t.slice(0, n + 1).split(' '); p.pop(); return p.join(' ').replace(/[,:;]$/, '') || t.slice(0, n); }
  function redesenha() { ultimaChave = null; if (estado.dados) render(estado.dados); }
  // 26/12 (Diego): três pontinhos em todo gráfico do dólar, com Compartilhar. A imagem sai dos mesmos dados da tela.
  function infoGrafAg5(per) {
    if (!estado.dados) return null; var r = dadosAg5();
    var P, base = null, br = '', eixo, sobre, v = r.preco, MM3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    if (per === 0) {
      var f = r.dia[r.dia.length - 1][0] > 1020 ? 1080 : 1020; base = r.ontem; br = r.ontemRot; sobre = r.sobre;
      P = r.dia.map(function (x) { return { f: (x[0] - 540) / (f - 540), v: x[1] }; }); eixo = [9, 11, 13, 15, 17].map(function (h) { return { f: (h * 60 - 540) / (f - 540), rot: h + 'h' }; });
    } else if (per === 1) {
      var z = r.semana.length ? r.semana[r.semana.length - 1][0] || 1 : 1; base = r.semBase; br = r.semRef; sobre = 'na semana';
      P = r.semana.map(function (x) { return { f: x[0] / z, v: x[1] }; }); eixo = r.semE.map(function (e) { return { f: e[0], rot: e[1] }; }).concat({ f: 1, rot: r.semFim });
    } else {
      var l = (per === 2 ? r.mes : r.ano).concat({ d: r.hoje, v: v }), n = l.length - 1; sobre = per === 2 ? 'em um mês' : 'em 12 meses';
      P = l.map(function (x, i) { return { f: i / n, v: x.v }; }); eixo = [0, 1 / 3, 2 / 3, 1].map(function (k) { var dd = l[Math.round(k * n)].d; return { f: k, rot: k === 1 ? 'hoje' : per === 2 ? dataBR(dd) : MM3[+dd.slice(5, 7) - 1] }; });
    }
    if (P.length < 2) return null; P[P.length - 1].v = v;
    var pct = (v / (base || P[0].v) - 1) * 100, q = Math.abs(pct), nome = ['Dólar hoje', 'Dólar na semana', 'Dólar no mês', 'Dólar no ano'][per], chave = ['dia', 'semana', 'mes', 'ano'][per];
    var fechou = r.mom === 'folga' || r.mom === 'antes' || r.mom === 'depois', cd = estado.dados.cotacao || {}, quando = diaMesExtensoAg5(F.dataISO(cd.observadoEm || new Date().toISOString()));
    var mt = per ? '' : String(r.mot || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(), num = F.num(v + 1e-7, 3) /* arredonda como a tela */, pt = (pct < 0 ? '−' : '+') + F.num(q, 2) + '%';
    return { daTela: true, manchete: nome, valorTxt: num, pctTxt: pt, sobre: sobre, sobe: pct >= 0, s: per ? (pct >= 0 ? 'up' : 'dn') : q <= .3 ? 'ld' : pct > 0 ? 'up' : 'dn', estado: per ? '' : q <= .3 ? 'De lado' : pct > 0 ? 'Em alta' : 'Em baixa',
      quando: 'USD/BRL, ' + quando + (fechou ? ', último fechamento' : '. ' + r.tm), pontos: P, base: base, baseRot: br, eixo: eixo, motivo: mt.length >= 60 && r.mom !== 'folga' && r.mom !== 'antes' ? mt : '', data: r.hoje + '-' + chave, chave: chave,
      texto: nome + ': R$ ' + num + ', ' + pt + ' ' + sobre + '.\n\nAcompanhe o dólar no app do $pot.' + LINKS_APP };
  }
  function diaMesExtensoAg5(iso) { return +iso.slice(8, 10) + ' de ' + ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+iso.slice(5, 7) - 1]; }
  // a janelinha abre embaixo dos três pontinhos, na mesma área isolada do botão; toque fora, Esc ou rolar a tela fecham
  function menuGrafAg5(bt, per) {
    var casa = bt.getRootNode(), velho = casa.querySelector('.m3'); if (velho) return velho.fecha();
    var m = document.createElement('div'), b = bt.getBoundingClientRect(); m.className = 'm3'; m.setAttribute('role', 'menu');
    m.innerHTML = '<button type="button" role="menuitem"><svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14V1.500M6 5l4-3.500L14 5M6 8.500H4a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.500a2 2 0 0 0-2-2h-2"/></svg>Compartilhar</button>';
    m.style.top = Math.min(b.bottom + 2, innerHeight - 70) + 'px'; m.style.right = Math.max(10, innerWidth - b.right + 4) + 'px';
    var fora = function (e) { if (e.type === 'keydown' ? e.key === 'Escape' : e.composedPath().indexOf(m) < 0 && e.composedPath().indexOf(bt) < 0) m.fecha(); };
    m.fecha = function () { m.remove(); bt.setAttribute('aria-expanded', 'false'); ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (k) { removeEventListener(k, fora, true); }); };
    ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (k) { addEventListener(k, fora, true); });
    casa.appendChild(m); bt.setAttribute('aria-expanded', 'true'); if (bt.matches(':focus-visible')) m.firstChild.focus();
    m.firstChild.onclick = function (e) { e.stopPropagation(); m.fecha(); var info = infoGrafAg5(per); if (!info) return; conta('toque/grafico-enviar-' + info.chave); enviarCartao(info, 'grafico'); };
  }
  var ponteAg5 = {
    dados: dadosAg5, menuGrafico: menuGrafAg5,
    // 30/12 (Diego): mover o $pot. O lugar vale nas quatro abas; null devolve ele ao canto de sempre
    lugar: function () { return web.pos; }, arrastou: function () { try { return !!localStorage.getItem('spot-arrastou'); } catch (e) { return false; } },
    guardaLugar: function (q) { web.pos = q; conta(q ? 'spot/moveu' : 'spot/voltou'); try { if (q) { localStorage.setItem('spot-pos', JSON.stringify(q)); localStorage.setItem('spot-arrastou', '1'); } else localStorage.removeItem('spot-pos'); } catch (e) {} colocarSpot(); },
    // 29/12: tocar no $pot com o número: uma novidade abre direto; mais de uma, Notícias com a primeira à vista
    novidade: function () {
      var l = novasN(); if (!l.length) return false; conta('toque/agora-spot-novidade');
      if (l.length === 1 && !/^md:/.test(l[0])) { abrirStoriesAg3(l[0]); return true; }
      irPara('mesa'); setTimeout(function () { var a = document.querySelector('#p-mesa .nv'); if (a) (a.closest('li, button, .n-li') || a).scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 350); return true;
    },
    enviarAudio: function (id) { var l = audiosAg5(estado.dados), m = l.filter(function (x) { return x.id === id; })[0] || l[l.length - 1]; if (!m) return; conta('toque/agora-enviar-audio'); enviarAudioAg3(m); },
    enviarTexto: function (ch) { var i = infoDaLinha(ch); if (!i) return; conta('toque/agora-enviar-texto'); enviarCartao(i); },
    video: function (id) { conta('toque/agora-video'); abrirMidia(id); },
    mudou: function () { acertarAbaAg5(estado.aba); }, // girou o aparelho ou abriu o Duo
    story: function (ch) {
      conta('toque/agora-story');
      if (ch && typeof ch === 'string') { var x = vistosAg5(); x.fatos = (x.fatos || []).filter(function (k) { return k !== ch; }).concat(ch).slice(-60); try { localStorage.setItem('spot-ag5-visto', JSON.stringify(x)); } catch (e) {} setTimeout(pintarAg5, 400); }
      abrirStoriesAg3(ch || 0);
    },
    // por cima da tela nova há uma folha, um Story ou um aviso do app
    coberta: function () { return !!document.querySelector('#ag3-st, #folha.aberta:not([hidden]), .ouvir, .sroda, .sent, .aviso-g, .sr-ini, .e3, .e3-abre, .rc-fundo, .tour, .q4-fundo'); },
    aba: function (i) { if (i === 5) return; if (i === 4) { AG5_MESA = 1; try { irPara('agora'); } finally { AG5_MESA = 0; } return; } irPara(ABAS_AG5[i]); },
    enviarGrafico: function (per) { var info = infoGrafAg5(per); if (!info) return; conta('toque/grafico-enviar-' + info.chave); enviarCartao(info, 'grafico'); },
    wa: function () { return linkWhats(msgContato()); }, conta: conta,
    consulta: function () { if (AG5_API && AG5_API.naMesa()) AG5_VOLTA_MESA = 1; irPara('consulta'); }, perfil: function () { acaoPainel('perfil'); }, convite: function () { folhaConvite(); }, calc: function () { folhaCalc(); }, caro: function () { if (!abrirCaro()) irPara('consulta'); },
    feriado: function (iso) { return feriadoBR(iso); },
    jaViu: function (sig) { var x = vistosAg5(); x.sig = sig; try { localStorage.setItem('spot-ag5-visto', JSON.stringify(x)); } catch (e) {} }, // 29/12: não marca mais o dia inteiro como visto; cada coisa sai do número quando é aberta
    leu: function (id) { conta('toque/agora-ler'); try { verNovidade('diego:texto:' + id, 'dg-' + id); marcarAberto('tx:' + hojeData(estado.dados) + ':' + id); if (estado.dados) setTimeout(function () { renderMesa(estado.dados); }, 300); } catch (e) {} },
    tocou: function (id) { if (id) { marcarAberto('md:' + id); verNovidade('diego:audio:' + String(id).replace(/^au-/, ''), 'diego:audio:' + String(id).replace(/^au-/, '')); if (estado.dados) setTimeout(function () { renderMesa(estado.dados); }, 300); }  document.querySelectorAll('.player audio').forEach(function (o) { if (!o.paused) o.pause(); }); conta('toque/agora-ouvir'); },
    ouviu: function (id) { try { var o = JSON.parse(localStorage.getItem('spot-aviso-audio')) || {}; o.dia = hojeData(estado.dados); o.id = String(id || '').replace(/^au-/, ''); o.ouviu = 1; localStorage.setItem('spot-aviso-audio', JSON.stringify(o)); } catch (e) {} },
    // 28/12 (Diego): o valor sem objetivo também continua sendo o mesmo quando a pessoa muda o número: guarda o dólar do dia em que ela anotou e as compras
    rascunho: function (c) { var r = rascunhoAg5(); gravarRascunhoAg5({ valor: c.valor, moeda: c.moeda, data: c.data, semData: !!c.semData, semObj: c.semObj ? 1 : 0, compras: r && r.compras || [], cot: r && r.cot || cotAgora(), em: r && r.em || Date.now() }); },
    // 28/12: compras marcadas no caminho ficam na própria conta (ou no valor sem objetivo). O valor anotado não muda
    comprar: function (lista) {
      var at = contaAg5(), r = rascunhoAg5(), l;
      if (at) { l = lerLista('spot-vencs'); l.forEach(function (x) { if (x && x.id === at.id) { x.compras = lista; x.editadoEm = Date.now(); } }); gravarLista('spot-vencs', l); }
      else if (r) { r.compras = lista; gravarRascunhoAg5(r); }
      conta('meu-dolar/marcou-compra'); redesenha();
    },
    // mudar objetivo, valor ou data continua a mesma conta (o dólar de quando anotou não se perde); começar do zero abre outra
    salvarConta: function (c, nova) {
      var o = OBJ_AG5[c.rotulo]; if (!o || !(c.valor > 0)) return;
      var l = lerLista('spot-vencs'), agora = Date.now(), at = nova ? null : contaAg5(), ra = rascunhoAg5(), p0 = perfil();
      // valor antigo que só existia no perfil, sem virar conta: continua com o dólar do dia em que foi anotado
      if (!at && !nova && !l.length && p0 && p0.valor > 0 && p0.lado !== 'acompanha') ra = { cot: p0.cotAnotada, em: p0.em };
      var v = at ? l.filter(function (x) { return x.id === at.id; })[0] : null, antes = v ? v.lado + (v.moeda || '') : '';
      if (!v) { v = { id: 'v' + agora, origem: 'entrada', cotAnotada: (ra && ra.cot) || cotAgora(), em: (ra && ra.em) || agora, desc: '' }; if (ra && ra.compras && ra.compras.length) v.compras = ra.compras; l.push(v); conta('meu-dolar/anotou'); }
      else v.editadoEm = agora;
      if (v.obj !== o[1] || v.lado !== o[2] || v.desc === 'Outro recebimento') v.desc = c.rotulo === 'Outro recebimento' ? c.rotulo : '';
      if (v.lado && v.lado !== o[2] && (v.compras || v.outras)) { var cz = v.compras; if (v.outras) v.compras = v.outras; else delete v.compras; if (cz && cz.length) v.outras = cz; else delete v.outras; } // de pagar para receber, o que era compra não conta como recebimento: troca de lugar com o que foi anotado no outro sentido
      v.quem = o[0]; v.obj = o[1]; v.lado = o[2]; v.tipo = o[1] === 'viagem' ? 'viagem' : o[2] === 'recebe' ? 'receber' : 'pagar';
      v.valor = c.valor; v.moeda = c.moeda === 'BRL' ? 'BRL' : undefined; v.data = c.data || ''; if (c.semData && !c.data) v.semData = 1; else delete v.semData; // disse "Ainda não sei"
      encerrarOutros(l, v.id); gravarLista('spot-vencs', l); gravarRascunhoAg5(null);
      gravarPerfil({ quem: o[0], lado: o[2], objetivo: o[1], valor: 0, conta: v.id, em: agora });
      if (antes !== v.lado + (v.moeda || '')) try { falarDoObjetivo(); } catch (e) {}
      redesenha();
    },
    encerrar: function () {
      var v = contaAg5(), l = lerLista('spot-vencs'), p = perfil() || {}; gravarRascunhoAg5(null);
      if (v) { var x = l.filter(function (y) { return y.id === v.id; })[0]; encerrarAlertas(x); }
      encerrarOutros(l, 'nenhuma'); gravarLista('spot-vencs', l);
      gravarPerfil({ quem: p.quem, lado: p.lado || 'acompanha', objetivo: p.objetivo || 'acompanha', valor: 0, conta: 'nenhuma', em: Date.now() }); conta('meu-dolar/encerrou'); redesenha();
    },
    // só acompanhar: a operação vai para o histórico, o aviso de preço continua valendo
    acompanhar: function () {
      var l = lerLista('spot-vencs'), p = perfil() || {}; gravarRascunhoAg5(null); encerrarOutros(l, 'nenhuma'); gravarLista('spot-vencs', l);
      gravarPerfil({ quem: p.quem, lado: 'acompanha', objetivo: 'acompanha', valor: 0, conta: 'nenhuma', em: Date.now() }); conta('meu-dolar/so-acompanhar'); redesenha();
    },
    validar: function (v, velho) { var c = cotAgora(); return c == null ? 'Ainda estou buscando o dólar de agora. Tente em alguns segundos.' : validarAviso(Math.round(v * 1000) / 1000, c, alertas().filter(function (x) { return x.valor !== velho; })) || ''; },
    salvarAlerta: function (v, velho) {
      var c = cotAgora(), A = window.SpotAvisos; if (c == null) return;
      salvarAlertas(alertas().filter(function (x) { return x.valor !== velho; }).concat({ valor: v, dir: v >= c ? 'acima' : 'abaixo', criadoEm: Date.now() })); conta('alerta/marcou');
      // com os avisos desligados o alerta só valeria com o app aberto: o pedido do celular vem junto, no mesmo toque
      // devolve se o alerta chega com o app fechado: a tela não promete o que não vai acontecer (28/12)
      var chega = Promise.resolve(!!(A && A.situacao() === 'pode'));
      if (A && A.situacao() === 'pode' && !A.ligado()) chega = A.ligar(alertas(), true).then(function () { return true; }, function () { return false; }); else sincronizarAvisos();
      setTimeout(redesenha, 0); return chega;
    },
    apagarAlerta: function (v) { salvarAlertas(alertas().filter(function (x) { return x.valor !== v; })); sincronizarAvisos(); setTimeout(redesenha, 0); },
    avisos: function () { var A = window.SpotAvisos, s = A ? A.situacao() : ''; return { pode: s === 'pode', negado: s === 'bloqueado', instalar: s === 'instalar', ligado: !!(A && A.ligado()), textos: !!(A && A.textos()), ajustes: !!(A && A.nativo), hist: histAlertas().filter(function (x) { return x && x.valor; }).map(function (x) { var em = x.em || (x.vistoEm && new Date(x.vistoEm).toISOString()); return { v: x.valor, q: em ? 'em ' + dataBR(F.dataISO(em)) + ', ' + horaAg5(em) : '' }; }) }; },
    ligarAvisos: function () { var A = window.SpotAvisos; if (!A) return Promise.resolve(false); conta('alerta/ligar-avisos'); return A.ligar(alertas(), A.textos()).then(function () { return true; }, function () { return false; }); },
    // quem foi aos ajustes liberar volta com os avisos já ligados, sem outro toque
    ajustes: function () { var A = window.SpotAvisos; if (!A) return; A.abrirAjustes();
      if (A.voltando) return; A.voltando = 1; addEventListener('spot-avisos', function volta() { if (A.situacao() !== 'pode') return; removeEventListener('spot-avisos', volta); A.voltando = 0; if (A.ligado()) return;
        A.ligar(alertas(), A.textos()).then(function () { dispatchEvent(new Event('spot-avisos')); }, function () {}); }); },
    avisarTextos: function (on) { var A = window.SpotAvisos; if (!A) return Promise.resolve(false); return Promise.resolve(A.ligado() ? A.trocarTextos(on, alertas()) : A.ligar(alertas(), on)).then(function () { return true; }, function () { return false; }); },
    marcar: function (k, sim) { var v = contaAg5(); if (v) marcarCheck(v.id || v.data, k, sim); },
    // 28/12: taxas de hoje no calendário e o que a pessoa marcou no plano da viagem (só no aparelho; vale para a conta aberta)
    taxas: function () { var j = jurosAtuais(); return { selic: j.selic, fed: j.fed.replace('–', ' a ') }; },
    leImagem: function (f) { return lerDocAg5(f); },
    // plano da conta à vista: datas, gastos e parte aberta ficam em spot-viagem; as compras (ou recebimentos) ficam na própria conta, em v.compras,
    // v.outras é o que a pessoa anotou quando o objetivo era do outro sentido: fica guardado e só volta se ela trocar de novo.
    // com { id, dia, usd, rs, iof, r }: rs é o total com o IOF, iof o valor dele em reais e r a alíquota (0 a 1)
    // os dados como estão guardados agora, para a tela se acertar quando uma folha fecha
    dados: function () { return dadosAg5(); },
    viagem: function (e) {
      var v = contaAg5(), x = null, l; if (!v) return null;
      try {
        if (e) { var g = Object.assign({ id: v.id }, e); delete g.ok; localStorage.setItem('spot-viagem', JSON.stringify(g));
          var c = (e.ok || []).map(function (k, i) { return { id: k.id || 'c' + Date.now().toString(36) + i, dia: k.em, usd: Math.round(k.usd * 100) / 100, rs: Math.round(k.rs * 100) / 100, iof: Math.round((k.iof || (window.SpotViagem.conta(k.rs, k.usd, k.r || 0, v.tipo === 'receber') || {}).iof || 0) * 100) / 100, r: k.r || 0, lido: k.iof ? 1 : 0 }; });
          if (JSON.stringify(c.map(chaveC5)) !== JSON.stringify((v.compras || []).map(chaveC5))) { l = lerLista('spot-vencs'); l.forEach(function (y) { if (y && y.id === v.id) { if (c.length) y.compras = c; else delete y.compras; } }); gravarLista('spot-vencs', l); setTimeout(redesenha, 0); } return null; }
        x = JSON.parse(localStorage.getItem('spot-viagem'));
      } catch (er) {}
      x = x && x.id === v.id && Array.isArray(x.ds) ? x : v.compras ? { ds: [] } : null; if (x) x.ok = (v.compras || []).map(function (k) { return { id: k.id, em: k.dia, usd: k.usd, rs: k.rs, r: k.r || 0, iof: k.lido ? k.iof : 0 }; }); return x;
    },
  };
  // telas largas (iPad, Duo aberto e Mac): a Mesa com a lista e a leitura lado a lado e a Agenda com um dia por coluna
  var MESA_DIA_AG5 = null;
  function diaMesaAg5() { return MESA_DIA_AG5 || hojeData(estado.dados); }
  function fatoAg5(f, x) {
    var dia = x.data, ev = f.agenda ? (x.d.agenda || []).filter(function (e) { return e.id === f.id; })[0] : null, np = ev && ev.resultado ? numerosDaFrase(ev.resultado.frase || f.frase || '') : null, ch = f.textoId ? 'tx:' + dia + ':' + f.textoId.replace(/^dg-/, '') : 'ft:' + dia + ':' + f.id, ft = null;
    try { ft = fotoDaChave(ch); } catch (e) {}
    return { ch: ch, em: f.em, h: horaAg5(f.em), o: ev ? 'Dado' + (ev.pais === 'US' ? ', EUA' : ev.pais === 'BR' ? ', Brasil' : '') : f.textoId ? 'Mesa' : 'Mercado', t: semEmoji(String(f.titulo).replace(/US\$/g, 'USD')), n: np && np.atual ? String(np.atual).replace(/US\$/g, 'USD') : '', e: np && np.selo ? String(np.selo).toLowerCase() : '', c: np && np.cor || '',
      l: np ? [['Esperado', np.projecao], ['Antes', np.anterior]].filter(function (q) { return q[1]; }) : [], x: semEmoji(String(f.frase || '').replace(/[*_]/g, '').replace(/US\$/g, 'USD')), foto: ft && ft.url || 'imagens/agora/amanhecer.jpg' };
  }
  ponteAg5.mesa = function () {
    var d = estado.dados, dia = diaMesaAg5(), x = diaDaChave(dia) || { data: dia, d: d }, fatos = fatosDoDia(x.d), alto = altoN(d, dia, itensN(d, dia));
    // 29/12: os mesmos itens do celular, um dado por linha; o do alto vem primeiro e já aparece aberto ao lado
    return itensN(d, dia).map(function (it) {
      var y = it.y, m = y.midia;
      if (m && m.v) return { ch: '', video: m.id, em: m.em, h: horaAg5(m.em), o: 'Vídeo do Diego', t: m.titulo, n: '', e: '', c: '', l: [], x: m.dur ? 'Duração: ' + m.dur : '', foto: m.capa || 'imagens/diego.jpg' };
      if (m) return { ch: '', audio: m.id, em: m.em, h: horaAg5(m.em), o: 'Áudio do Diego', t: tituloAudio(m.a), n: '', e: '', c: '', l: [], x: 'A leitura do dia, na voz do Diego.', foto: 'imagens/agora/amanhecer.jpg' };
      var id = y.chave.split(':').slice(2).join(':'), f = fatos.filter(function (z) { return z.textoId === 'dg-' + id || z.id === id || (it.ev && z.id === it.ev.id); })[0], o;
      if (f) { o = fatoAg5(f, x); o.ch = y.chave; o.t = it.t.replace(/US\$/g, 'USD'); if (it.ev) { o.em = y.em; o.h = horaAg5(y.em); o.n = it.v; o.c = ''; o.e = !it.w ? '' : it.w === 'em linha' ? 'em linha com o esperado' : it.w + ' do esperado'; } return o; } // a mesma hora e o mesmo número da linha do celular
      var ps = partesAg5(it.ln.t && it.ln.t.texto).filter(function (p) { return p.p; })[0], ft = null; try { ft = fotoDaChave(y.chave); } catch (e) {}
      return { ch: y.chave, em: y.em, h: horaAg5(y.em), o: 'Mesa', t: it.t.replace(/US\$/g, 'USD'), n: it.v || '', e: '', c: '', l: [], x: it.ln.exp ? destaqueN(expectativaDoTexto(it.ln.t.texto).destaque) : ps ? ps.p.join(' ') : '', foto: ft && ft.url || 'imagens/agora/amanhecer.jpg', alto: alto && alto.it.y === y };
    }).sort(function (a, b) { return (b.ch && alto && b.ch === alto.it.y.chave ? 1 : 0) - (a.ch && alto && a.ch === alto.it.y.chave ? 1 : 0) || new Date(b.em) - new Date(a.em); });
  };
  ponteAg5.mesaDia = function () { var k = diaMesaAg5(), t = +k.slice(8) + ' de ' + MESES_LONGOS_AG5[+k.slice(5, 7) - 1]; return k === hojeBR() ? 'Hoje, ' + t : diaCurtoAg5(k).replace(/^./, function (x) { return x.toUpperCase(); }) + ', ' + t; };
  ponteAg5.mesaAndar = function (n) { // 0 volta para hoje; 1 vai um dia para trás
    var h = hojeData(estado.dados); if (!n) { MESA_DIA_AG5 = null; return; }
    var l = diasDaFita(estado.dados, 40).map(function (x) { return x.data; }).filter(function (k) { return k <= h; }); if (l.indexOf(h) < 0) l.push(h); l.sort();
    var i = Math.max(0, Math.min(l.length - 1, l.indexOf(diaMesaAg5()) - n)); MESA_DIA_AG5 = l[i] === h ? null : l[i];
  };
  // telas largas: a mesma lista do celular à esquerda e o calendário aberto à direita, sem a chave
  ponteAg5.agenda = function () { return corpoAgendaN(estado.dados); };
  ponteAg5.temAgenda = function () { return !!textoAgendaN(); }; ponteAg5.envN = ENV_N;
  ponteAg5.enviarAgenda = enviarAgendaN;
  ponteAg5.verCalendario = function (iso) { abrirCalendarioN(iso); };
  var AG5_SIG = '';
  function pintarAg5() {
    if (!AG5 || !estado.dados || !estado.dados.cotacao || estado.dados.cotacao.valor == null) return;
    if (AG5_API) { try { var n = dadosAg5(), s = JSON.stringify(n); if (s !== AG5_SIG) { AG5_SIG = s; AG5_API.sinc(n); } } catch (e) { erroAg5(e); } contarRelogio(); return; }
    if (AG5_VEZ) return; AG5_VEZ = 1;
    SpotAgora.montar(ponteAg5).then(function (a) {
      AG5_API = a; document.body.classList.add('ag5'); try { pintarEu(); } catch (e) {} acertarAbaAg5(estado.aba); var viu = null; try { viu = localStorage.getItem('spot-inicio-visto'); } catch (e) {} if (viu && !document.querySelector('.sroda, .sent, .e3')) a.luz(1100); pintarAg5();
    }).catch(erroAg5);
  }
  // a tela nova não abriu neste aparelho: fica a anterior, que está pronta por baixo
  function erroAg5(e) {
    if (window.console) console.error('Agora nova:', e); conta('erro/agora-nova');
    if (!AG5_API) { AG5 = false; document.body.classList.remove('ag5'); if (estado.dados) redesenha(); }
  }
  // a Mesa é uma aba da casca: para o resto do app ela conta como a Agora. Cotações, aberta a partir dela, volta para ela
  var AG5_MESA = 0, AG5_VOLTA_MESA = 0;
  function acertarAbaAg5(aba) {
    if (!AG5_API) return; var i = ABAS_AG5.indexOf(aba); if (aba === 'consulta' && AG5_API.claro()) i = 5;
    if (i === 0 && AG5_VOLTA_MESA) { AG5_VOLTA_MESA = 0; setTimeout(function () { AG5_API.abrirMesa(); }); } else if (i !== 5) AG5_VOLTA_MESA = 0;
    if (i === 0 && !AG5_MESA && AG5_API.naMesa()) AG5_API.aba(0);
    var cobre = i === 0 || i === 3 || (i > 0 && i < 5 && AG5_API.larga());
    document.body.classList.toggle('ag5-cobre', cobre); document.body.classList.toggle('ag5-fora', AG5_API.casca.classList.contains('fora'));
    AG5_API.casca.hidden = i < 0;
    if (i >= 0 && AG5_API.qual() !== i) AG5_API.aba(i);
    // o que está por baixo não é lido em voz alta nem recebe o foco enquanto a tela nova cobre tudo
    var pp = document.querySelector('.popup'); if (pp) pp.inert = cobre;
  }
  // 26/12: o relógio (Apple Watch) mostra a mesma conta do cartão. Vai do iPhone para o relógio da própria pessoa, nunca ao servidor
  var RELOGIO_SIG = null;
  function contarRelogio() {
    var N = window.SpotNativo; if (!N || !N.pedir) return;
    var v = contaAg5(), c = cotAgora(), a = alertas().map(function (x) { return x.valor; }).sort(function (x, y) { return Math.abs(x - c) - Math.abs(y - c); })[0] || 0;
    var m = v || a ? { objetivo: v ? nomeFluxo(v) : '', lado: v ? v.lado : '', valor: v ? v.valor : 0, moeda: v && v.moeda === 'BRL' ? 'BRL' : 'USD', taxaAnotada: v && v.cotAnotada || 0, anotadaEm: v && v.em ? new Date(v.em).toISOString() : '', aviso: a } : {};
    var s = JSON.stringify(m); if (s === RELOGIO_SIG) return; RELOGIO_SIG = s;
    try { Promise.resolve(N.pedir('relogio', m)).catch(function () {}); } catch (e) {}
  }

  function irPara(aba, ancora) {
    if (document.body.classList.contains('com-alertas')) fecharFolha();
    if (EM_WEB && aba === 'mexeu' && document.getElementById('p-mesa')) aba = 'mesa';
    if (estado.aba === 'mexeu' && aba !== 'mexeu' && estado.viuMexeu) limparNovos();
    if (aba === 'mexeu') { estado.viuMexeu = true; gravarVistosWeb(); }
    if (!DENTRO_DO_SPOT[estado.aba]) abaAntes = estado.aba;
    if (EM_WEB && aba === 'mesa' && estado.aba !== 'mesa') try { entrarMesa(); } catch (e) {}
    estado.aba = aba;
    ABAS.forEach(function (a) {
      var on = a === aba, t = $('#t-' + a);
      if (t) { t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }
      $('#p-' + a).hidden = !on;
    });
    if (EM_WEB) {
      document.body.classList.toggle('na-sub', !!DENTRO_DO_SPOT[aba]); document.body.classList.toggle('na-vem', aba === 'vem');
      var pn = $('#p-' + aba), vb = pn && pn.querySelector('[data-sub-volta]');
      if (DENTRO_DO_SPOT[aba] && pn && !vb) pn.insertAdjacentHTML('afterbegin', '<button type="button" class="sub-volta" data-sub-volta><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Voltar</button>');
    }
    $('#rolagem').scrollTop = 0;
    if (aba === 'agora') desenharGrafico();
    document.body.classList.toggle('ag-cal', aba === 'vem' && !!estado.agCal);
    if (AG5 && aba !== 'vem' && estado.agCal) { estado.agCal = false; if (estado.dados) renderAgendaN(estado.dados); } // a Agenda volta sempre no que vem
    if (aba === 'consulta') lerConsulta(true);
    if (aba === 'meu' && estado.dados) renderMeu(estado.dados);
    document.body.classList.toggle('ag3-meu', AG3 && aba === 'meu');
    if (AG2) try { figuraMeu(aba === 'meu' || (aba === 'agora' && telaSimples())); } catch (e) {}
    if (aba !== 'meu') { estado.ckConta = null; estado.muAberto = ''; }
    document.body.classList.remove('rolou-meu');
    // 16/12 (Diego): cada aba abre no topo, também depois de montar a tela e no Safari (que rola a página inteira)
    $('#rolagem').scrollTop = 0; try { if (window.scrollY) window.scrollTo(0, 0); } catch (e) {}
    requestAnimationFrame(function () { var rl = $('#rolagem'); if (rl && estado.aba === aba && !ancora) rl.scrollTop = 0; }); // fora do Meu dólar, a checklist é a da conta mais próxima
    if (conversa) conversa.pausar(aba !== 'agora');
    if (ancora) { var el = document.getElementById(ancora); if (el) el.scrollIntoView({ block: 'start' }); }
    try { sessionStorage.setItem('spot-aba', aba); } catch (e) {}
    if (EM_WEB) { moverIndicador(); reposicionar(60); }
    acertarAbaAg5(aba);
  }
  // 10/12 (Diego, como no Instagram): deslizar o dedo para o lado passa de Agora para Mesa e daí para Vem aí.
  // Não vale em cima do gráfico (o dedo arrasta a linha), de faixas que rolam para o lado, campos e folhas abertas.
  if (EM_WEB) (function () {
    var ORDEM = AG2 ? ['agora', 'mesa', 'vem', 'meu'] : ['agora', 'mesa', 'vem'], ini = null;
    function rolaDeLado(el) {
      for (; el && el !== document.body; el = el.parentElement) {
        if (el.matches && el.matches('.fig, .fita-graf, input, textarea, select, [data-sem-deslize]')) return true;
        if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
      }
      return false;
    }
    var rol = document.getElementById('rolagem'); if (!rol) return;
    rol.addEventListener('touchstart', function (e) {
      ini = null;
      if (e.touches.length !== 1 || ORDEM.indexOf(estado.aba) < 0 || document.querySelector('#folha.aberta:not([hidden]), .tour, .sroda, .rc-fundo') || rolaDeLado(e.target)) return;
      // 14/12: o dedo que começa colado na borda esquerda é o "voltar" do Safari no iPhone; deixa para ele
      if (e.touches[0].clientX < 24) return;
      ini = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
    }, { passive: true });
    rol.addEventListener('touchend', function (e) {
      if (!ini) return; var t = e.changedTouches[0], dx = t.clientX - ini.x, dy = t.clientY - ini.y, dt = Date.now() - ini.t; ini = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8 || dt > 700) return;
      var i = ORDEM.indexOf(estado.aba), j = i + (dx < 0 ? 1 : -1);
      // 14/12 (Diego): na Agora, deslizar para a direita abre o menu da Mesa (o mesmo do toque na marca)
      if (j < 0 && dx > 0 && estado.aba === 'agora') { conta('deslize/painel'); folhaPainel(); return; }
      if (j < 0 || j >= ORDEM.length || !document.getElementById('p-' + ORDEM[j])) return;
      conta('deslize/' + ORDEM[j]); irPara(ORDEM[j]);
      var pn = document.getElementById('p-' + ORDEM[j]); if (pn) { pn.classList.remove('entra-dir', 'entra-esq'); void pn.offsetWidth; pn.classList.add(dx < 0 ? 'entra-dir' : 'entra-esq'); setTimeout(function () { pn.classList.remove('entra-dir', 'entra-esq'); }, 320); }
    }, { passive: true });
  })();
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-sub-volta]')) { e.stopPropagation(); irPara(abaAntes || 'agora'); } }, true);
  ABAS.forEach(function (a, i) {
    var t = $('#t-' + a); if (!t) return;
    t.addEventListener('click', function () { conta('aba/' + a); irPara(a); });
    t.addEventListener('keydown', function (e) {
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
      if (j == null) return;
      var com = ABAS.filter(function (x) { return $('#t-' + x); }), k = com.indexOf(a);
      k = ((e.key === 'ArrowRight' ? k + 1 : k - 1) + com.length) % com.length; irPara(com[k]); $('#t-' + com[k]).focus();
    });
  });

  // cliques dentro dos painéis
  document.addEventListener('click', function (e) {
    if (EM_WEB && e.target.closest('.folha-wa')) conta('toque/whatsapp');
    if (EM_WEB && e.target.closest('a[href*="instagram.com/diegocordeirosoares"]')) conta('toque/instagram-do-diego');
    if (EM_WEB && e.target.closest('a[href*="linkedin.com"]')) conta('toque/linkedin-do-diego');
    if (EM_WEB && e.target.closest('[data-quem]') && !e.target.closest('.sr-tela')) { // 19/12: Pessoa/Empresa da entrada também usa data-quem
      folhaContato(); return; }
    if (EM_WEB && e.target.closest('[data-painel]')) { folhaPainel(); return; }
    var pn = EM_WEB && e.target.closest('[data-pn]'); if (pn) { acaoPainel(pn.getAttribute('data-pn')); return; }
    var fi = e.target.closest('[data-fita]'); if (fi) { conta('toque/fita-' + fi.dataset.fita); trocarFita(fi.dataset.fita); return; }
    if (e.target.closest('.ag3-mic') && tocouPontoAg3(e)) return;
    var md = e.target.closest('[data-midia]'); if (md) { conta('toque/' + (/^au-/.test(md.dataset.midia) ? 'audio' : 'video') + '-' + (md.closest('.fita-midia') ? 'grafico' : md.closest('#p-mesa') ? 'mesa' : 'lista')); marcarAberto('md:' + md.dataset.midia); if (AG3 && estado.dados && md.closest('#p-mesa')) setTimeout(function () { renderMesa3(estado.dados); }, 0); abrirMidia(md.dataset.midia); return; }
    var mf = e.target.closest('[data-mesa-filtro]'); if (mf) { conta('toque/mesa-filtro-' + mf.dataset.mesaFiltro); estado.mesaFiltro = mf.dataset.mesaFiltro; renderMesa(estado.dados); return; }
    var me = EM_WEB && e.target.closest('[data-mesa-enviar]'); if (me) { e.preventDefault(); e.stopPropagation(); conta('toque/mesa-linha-enviar'); enviarCartao(infoDaLinha(me.dataset.mesaEnviar)); return; }
    var mi = e.target.closest('[data-mesa-item]'); if (mi) { abrirItemMesa(mi.dataset.mesaItem); return; }
    var tev = EM_WEB && e.target.closest('[data-texto-enviar]'); if (tev) { e.preventDefault(); e.stopPropagation(); conta('toque/texto-enviar'); enviarCartao(infoDoTexto(tev.dataset.textoEnviar)); return; }
    var ce = EM_WEB && e.target.closest('[data-cartao-enviar]'); if (ce) { e.preventDefault(); conta('toque/mesa-cartao-enviar'); enviarCartao(CARTOES[+ce.dataset.cartaoEnviar]); return; }
    var mi = e.target.closest('[data-mesa-ir]'); if (mi) { if (mi.dataset.mesaIr) { estado.mesaDia = mi.dataset.mesaIr; conta('toque/mesa-dia'); renderMesa(estado.dados); var rl0 = $('#rolagem'); if (rl0) rl0.scrollTop = 0; } return; }
    if (e.target.closest('[data-mesa-filtros]')) { estado.mesaFiltros = !estado.mesaFiltros; if (!estado.mesaFiltros) estado.mesaFiltro = 'tudo'; renderMesa(estado.dados); return; }
    var mfl = e.target.closest('[data-mesa-filtro]'); if (mfl) { estado.mesaFiltro = mfl.dataset.mesaFiltro; conta('toque/mesa-filtro/' + mfl.dataset.mesaFiltro); renderMesa(estado.dados); return; }
    var md = e.target.closest('[data-mesa-dia]'); if (md) { conta('toque/mesa-cartao-dia'); var alvo = document.getElementById('mesa-' + md.dataset.mesaDia); if (alvo) alvo.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    if (tocouPontoAg3(e)) return;
    var fl = e.target.closest('[data-fato]'); if (fl) { selecionarPonto(fl.dataset.fato); return; }
    var dpe = EM_WEB && e.target.closest('[data-dobra-per]');
    if (dpe) { estado.perAberto = !estado.perAberto; dpe.setAttribute('aria-expanded', estado.perAberto); var pst = $('.per-stats'); if (pst) pst.classList.toggle('recolhido', !estado.perAberto);
      // 17/12 noite (Diego): com o + aberto, a faixa escrita no rodapé some (a informação já está na expansão)
      var fsx = dpe.closest('.fita-semana'); if (fsx) fsx.classList.toggle('per-aberto', !!estado.perAberto); return; }
    var dob = EM_WEB && e.target.closest('[data-dobra]');
    if (dob) { estado.statsAberto = !estado.statsAberto; dob.setAttribute('aria-expanded', estado.statsAberto); var st = dob.nextElementSibling, fx = dob.closest('.fita-faixa'); if (!st && fx && fx.nextElementSibling && fx.nextElementSibling.classList.contains('ag2-stats')) st = fx.nextElementSibling.querySelector('.stats'); if (st) st.classList.toggle('recolhido', !estado.statsAberto); if (AG3) { document.body.classList.toggle('ag3-mais', !!estado.statsAberto); desenharGrafico(); colocarSpot(); } return; }
    if (EM_WEB && e.target.closest('[data-compartilhar]')) { fecharFolha(); compartilhar(); return; }
    var go = e.target.closest('[data-ir]');
    if (go) {
      // 08/12: sem a aba Mexeu, o texto do Diego abre direto (o mesmo da linha do tempo da Mesa)
      if (EM_WEB && go.dataset.ir === 'mexeu' && /^dg-/.test(go.dataset.selEv || '') && estado.dados) {
        var idT = go.dataset.selEv.slice(3), dT = hojeData(estado.dados);
        if (textosDoDia(dT).some(function (t) { return String(t.id) === idT; })) {
          // 08/12 (Diego): "2 novos" abre o primeiro e deixa passar só pelos novos (na ordem da linha do tempo)
          var k0 = 'tx:' + dT + ':' + idT, filaN = chavesDaMesa().filter(function (k) { var pz = k.split(':'); return pz[0] === 'tx' && pz[1] === dT && estado.novos['dg-' + pz.slice(2).join(':')]; });
          if (filaN.indexOf(k0) < 0) filaN.unshift(k0);
          abrirItemMesa(k0, 0, filaN.length > 1 ? filaN : null); return;
        }
      }
      if (go.dataset.selEv) { estado.selEvento = go.dataset.selEv; renderMexeu(estado.dados); }
      irPara(go.dataset.ir, go.dataset.ancora);
      if (go.dataset.selEv) { var alvo = document.querySelector('[data-ev="' + go.dataset.selEv + '"]'); if (alvo) alvo.scrollIntoView({ block: 'start' }); }
      return;
    }
    var sf = e.target.closest('[data-sem-fato]');
    if (sf && ARRASTE && ARRASTE.fatos) { var mf = ARRASTE.fatos[+sf.dataset.semFato]; if (mf) { conta('toque/semana-ponto'); mostrarFato(mf.f, mf.data); } return; }
    var pt = e.target.closest('.market-point');
    if (pt) { var idp = pt.dataset.id; selecionarPonto(idp); if (EM_WEB) { conta('toque/grafico-ponto'); FIXAR_PONTO(idp); } return; }
    var gr = e.target.closest('[data-grafico]');
    if (gr) { e.stopPropagation(); estado.selFato = gr.dataset.grafico; irPara('agora'); var nw = $('#news'); if (nw) { var hh = newsHTML(estado.dados); nw.innerHTML = hh; nw.hidden = !hh; } return; }
    if (e.target.closest('a')) return;
    var ev = e.target.closest('[data-ev]');
    if (ev) {
      estado.selEvento = ev.dataset.ev;
      var fx = fatoDe(ev.dataset.ev) || fatosDoDia(estado.dados).filter(function (f) { return f.textoId === ev.dataset.ev; })[0]; if (fx) estado.selFato = fx.id;
      renderMexeu(estado.dados);
      var n = document.querySelector('[data-ev="' + ev.dataset.ev + '"]'); if (n) n.focus();
    }
  });
  document.addEventListener('keydown', function (e) {
    var pt = e.target.closest && e.target.closest('.market-point');
    if (pt && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var s = fatosDoDia(estado.dados), i = s.findIndex(function (p) { return p.id === pt.dataset.id; });
      var j = Math.max(0, Math.min(s.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
      e.preventDefault(); selecionarPonto(s[j].id, true); return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-ev],[data-grafico],.market-point')) { e.preventDefault(); e.target.click(); }
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { if (estado.aba === 'agora' && estado.dados) desenharGrafico(); }).observe(document.body);

  // ---------- $pot no canto do painel ----------
  var spot = null;
  // ---------- versão do celular: o $pot ajuda, não só enfeita ----------
  // Tocar: leitura rápida do momento + atalhos (O que mexeu, falar com a Mesa). Arrastar: muda de lugar e fica salvo.
  // Perto de um dado da agenda: faixa com contagem regressiva logo abaixo da cotação.
  var web = { arrastou: false, pos: null, faixaAnt: null };
  try { web.pos = JSON.parse(localStorage.getItem('spot-pos')); } catch (e) {}
  // ---------- alerta de preço (com o app aberto; com ele fechado precisa do serviço de avisos) ----------
  // 06/12 (Diego): travas. No máximo 4 avisos; só valores possíveis; sem repetido; lista estragada não quebra o app.
  var MAX_AVISOS = 4, AVISO_MIN = 2, AVISO_MAX = 15, AVISO_FAIXA = 0.2;
  function limparAlertas(a) {
    var vistos = {};
    return (Array.isArray(a) ? a : []).filter(function (x) {
      if (!x || typeof x !== 'object') return false;
      var v = Math.round(+x.valor * 1000) / 1000;
      if (!isFinite(v) || v < AVISO_MIN || v > AVISO_MAX || vistos[v]) return false;
      vistos[v] = 1; x.valor = v; x.dir = x.dir === 'acima' ? 'acima' : 'abaixo'; return true;
    }).slice(0, MAX_AVISOS);
  }
  function alertas() { try { return limparAlertas(JSON.parse(localStorage.getItem('spot-alertas'))); } catch (e) { return []; } }
  function salvarAlertas(a) { try { localStorage.setItem('spot-alertas', JSON.stringify(limparAlertas(a))); } catch (e) {} }
  // "5,70", "5.70", "R$ 5,700" e "5.700,5" viram número; o resto não
  function lerValor(t) {
    t = String(t || '').replace(/R\$|\s/g, '');
    if (!/^[0-9.,]{1,9}$/.test(t)) return NaN;
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if ((t.match(/\./g) || []).length > 1) return NaN;
    return parseFloat(t);
  }
  function validarAviso(v, atual, lista) {
    if (lista.length >= MAX_AVISOS) return 'Você já tem ' + MAX_AVISOS + ' avisos ligados. Tire um para criar outro.';
    if (!isFinite(v) || !v) return 'Digite um valor em reais, por exemplo ' + F.num(atual * 1.01, 2) + '.';
    v = Math.round(v * 1000) / 1000;
    var lo = Math.max(AVISO_MIN, atual * (1 - AVISO_FAIXA)), hi = Math.min(AVISO_MAX, atual * (1 + AVISO_FAIXA));
    if (v < lo || v > hi) return 'Escolha um valor entre R$ ' + F.num(lo, 2) + ' e R$ ' + F.num(hi, 2) + '.';
    if (Math.abs(v / atual - 1) < 0.0005) return 'Esse valor é praticamente o de agora. Escolha um pouco acima ou abaixo.';
    if (lista.some(function (x) { return Math.abs(x.valor - v) < 0.0005; })) return 'Você já tem um aviso em R$ ' + F.num(v, 3) + '.';
    return '';
  }
  function chipAlerta() {
    var a = alertas(); if (!a.length) return '';
    return '<div class="alertas">' + a.map(function (x, i) {
      if (EM_WEB) return '<button class="alerta-chip" type="button" data-tirar-alerta="' + i + '" aria-label="Aviso em R$ ' + F.num(x.valor, 3) + '. Tocar para tirar"><small>Aviso ' + (x.dir === 'acima' ? 'acima de' : 'abaixo de') + '</small><b>R$ ' + F.num(x.valor, 3) + '</b></button>';
      return '<button class="alerta-chip" type="button" data-tirar-alerta="' + i + '"><span aria-hidden="true">' + (x.dir === 'acima' ? '▲' : '▼') + '</span>Aviso em R$ ' + F.num(x.valor, 3) + '<small>tocar para tirar</small></button>';
    }).join('') + '</div>';
  }
  // 08/12 (Diego): o $pot dentro dos quadros nunca fica parado: flutua, olha em volta, pisca e a antena alterna
  // cifrão e taxa, como o da tela. Para sozinho quando o quadro sai da tela.
  var QUIETO = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function spotVivo(svg, pre, op) {
    if (!svg || !window.SpotDesenho) return;
    op = op || {};
    try {
      var dc = { olhos: op.olhos || 'neutral', etiqueta: op.etiqueta || null, legenda: '' }, d0 = spot && spot.decisao && spot.decisao();
      if (d0 && !op.olhos) dc.olhos = d0.olhos || 'neutral';
      SpotDesenho.aplicar(svg, pre, dc);
    } catch (e) {}
    var caixa = svg.parentNode; if (caixa && caixa.classList) caixa.classList.add('spot-vivo');
    var tx = taxaDoSpot() || {}, olhos = svg.querySelector('#' + pre + 'eyes');
    if (olhos) { olhos.style.transition = 'transform .35s cubic-bezier(.2,.9,.3,1)'; olhos.style.transformBox = 'fill-box'; olhos.style.transformOrigin = '50% 50%'; }
    var ox = 0, oy = 0, comTaxa = false;
    function olhar(x, y) { ox = x; oy = y; if (olhos) olhos.style.transform = 'translate(' + (x * 20) + 'px,' + (y * 8) + 'px)'; }
    function piscar() { if (!olhos) return; olhos.style.transitionDuration = '.08s'; olhos.style.transform += ' scaleY(.12)'; setTimeout(function () { olhar(ox, oy); setTimeout(function () { olhos.style.transitionDuration = '.35s'; }, 90); }, 110); }
    function antena() { if (!document.contains(svg)) return; comTaxa = !comTaxa && !!tx.taxa; try { SpotDesenho.antena(svg, pre, comTaxa ? tx.taxa : '', tx.sentido || 'eq', false); } catch (e) {} setTimeout(antena, comTaxa ? 3200 : 1100); }
    if (tx.taxa && !op.semAntena) antena();
    // 09/12 (Diego): no áudio (e nos outros quadros) os olhos não ficam parados: alternam entre a variação do dia e o humor dele
    var placarOn = true;
    (function placarVivo() {
      if (!document.contains(svg)) return;
      var dec = spot && spot.decisao && spot.decisao();
      placarOn = !placarOn && !!(dec && dec.variacao != null && !isNaN(dec.variacao));
      try { SpotDesenho.placar(svg, pre, dec, placarOn); } catch (e) {}
      if (!placarOn && op.humores && op.humores.length) { var hm = op.humores[(placarVivo.n = ((placarVivo.n || 0) + 1)) % op.humores.length]; try { SpotDesenho.aplicar(svg, pre, { olhos: hm, etiqueta: op.etiqueta || null, legenda: '' }); } catch (e) {} }
      setTimeout(placarVivo, placarOn ? 4000 : 3500);
    })();
    if (QUIETO) return;
    var t = setInterval(function () {
      if (!document.contains(svg)) { clearInterval(t); return; }
      if (Math.random() < .35) piscar(); else olhar((Math.random() * 2 - 1) * .8, (Math.random() * 2 - 1) * .6);
    }, 1400);
  }
  // 08/12 (Diego): três famílias que combinam sem ser iguais. Menu do $pot = cartão branco que sobe do $pot;
  // formulários (modo 'clara') = cartão areia flutuando com ilhas brancas soltas; menu da Mesa (modo 'suspensa') =
  // lista suspensa de vidro escuro que desce da marca. Sem modo fica a folha escura de antes.
  // 08/12 (Diego): com a folha de Alertas aberta, o botão Alertas da doca fica selecionado igual aos outros
  // (a doca fica nítida por cima do desfoque); fechando, volta a aba de antes.
  var tabAntesAlertas = null;
  function marcarAlertas(sim) {
    var ta = document.getElementById('t-alertas'); if (!ta || EM_WEB) return;
    if (sim) {
      if (document.body.classList.contains('com-alertas')) return;
      tabAntesAlertas = document.querySelector('.doca .tab[aria-selected="true"]:not(#t-alertas)');
      if (tabAntesAlertas) tabAntesAlertas.setAttribute('aria-selected', 'false');
      ta.setAttribute('aria-selected', 'true'); document.body.classList.add('com-alertas');
    } else {
      if (!document.body.classList.contains('com-alertas')) return;
      ta.removeAttribute('aria-selected'); document.body.classList.remove('com-alertas');
      if (tabAntesAlertas) tabAntesAlertas.setAttribute('aria-selected', 'true'); tabAntesAlertas = null;
    }
    moverIndicador();
  }
  // 08/12 (Diego): os formulários que abrem pelo menu da Mesa (perfil, vencimentos, falar com a Mesa, apelido)
  // seguem o padrão claro, numa ilha, com seta redonda para voltar ao menu e X para fechar.
  var FORM_CLARO = /id="md"|class="pn-cab"><small>(Perfil|\$pot)<\/small>|class="pn-cab"><h3>|class="quem"|class="pf-passos"|Como você quer ser chamado|<h3>Quanto fica em reais|<h3>Qual é o seu lado no dólar|class="esc-conta/;
  var VOLTA_PAINEL = false, VOLTA_SPOT = false;
  var I_VOLTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>', I_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  // 29/12 (Diego): o padrão único. Toda folha da página fica igual às da Agora: presa embaixo, de ponta a ponta, título à
  // esquerda, X à direita e a seta só quando veio de outra. O desenho está em lib/padrao.css; aqui só o topo é arrumado.
  var SETA_N = '<svg class="n-s" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  var IC_N = { pes: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-4 2.8-6 7-6s7 2 7 6"/>', gente: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 2.5-6 6-6s6 2 6 6M18 8v6M15 11h6"/>', mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>', fone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"/>' };
  IC_N.nota = '<path d="M5 4h11v16H7a2 2 0 0 1-2-2zM16 9h3v9a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3"/>'; IC_N.rel = '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'; IC_N.cal = '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>'; IC_N.bar = '<path d="M5 20v-7M10 20V9M15 20v-9M20 20V5"/>';
  function icN(k) { return '<svg class="n-ic" viewBox="0 0 24 24" aria-hidden="true">' + IC_N[k] + '</svg>'; }
  // uma linha de lista: i desenho, t título, s apoio, v valor, w apoio do valor, f fim (sem f, a seta; 0, nada), a atributos, g elemento
  function linhaN(o) {
    var g = o.g || (o.f === 0 && !o.a ? 'div' : 'button');
    return '<' + g + (g === 'button' ? ' type="button"' : '') + ' class="n-li' + (o.c ? ' ' + o.c : '') + '" ' + (o.a || '') + '>' + (o.i ? '<span class="n-i">' + o.i + '</span>' : '') + '<span class="n-t"><b>' + o.t + '</b>' + (o.s ? '<small>' + o.s + '</small>' : '') + '</span>' +
      (o.v || o.w ? '<span class="n-v">' + (o.v ? '<b>' + o.v + '</b>' : '') + (o.w ? '<small>' + o.w + '</small>' : '') + '</span>' : '') + (o.f === 0 ? '' : o.f || SETA_N) + (o.x || '') + '</' + g + '>';
  }
  var LINHA_COT = '<div class="n-fim">' + linhaN({ i: icN('bar'), t: 'Cotações de referência', s: 'Fechamento, PTAX, radar e juros', a: 'data-ir-consulta' }) + '</div>';
  function secN(t, d) { return '<h2 class="n-sec">' + t + (d ? '<small>' + d + '</small>' : '') + '</h2>'; }
  function noPadrao() { return document.body.classList.contains('ag5'); }
  function topoPadrao(fo) {
    var h = fo.querySelector('.pn-cab h3, .pf-h, .fa3-tit, .pe-tit, h3'), cab = document.createElement('div'), sv = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    var volta = fo.querySelector('.fc-volta') || fo.querySelector('.folha-leve[data-pf="perfil"], .folha-leve[data-pn="painel"]');
    cab.className = 'n-cab';
    if (volta) { volta.className = 'n-volta'; volta.setAttribute('aria-label', 'Voltar'); volta.innerHTML = '<svg width="22" height="22" ' + sv + '><path d="M15 5l-7 7 7 7"/></svg>'; cab.appendChild(volta); }
    cab.appendChild(h || document.createElement('span'));
    cab.insertAdjacentHTML('beforeend', '<button type="button" class="fc-x" data-fechar aria-label="Fechar"><svg width="18" height="18" ' + sv + '><path d="M6 6l12 12M18 6 6 18"/></svg></button>');
    fo.querySelectorAll('.folha-pega, .fc-nav, .fc-spot, .pn-cab small, .fc-x').forEach(function (x) { if (!cab.contains(x)) x.remove(); });
    var foto = fo.querySelector('.n-foto'); if (foto) { fo.prepend(foto); fo.classList.add('cf'); }
    if (foto) foto.after(cab); else fo.prepend(cab);
    fo.addEventListener('scroll', function () { fo.classList.toggle('rl', fo.scrollTop > 6); }, { passive: true });
  }
  // com o teclado aberto a folha sobe junto, para o campo e o botão não ficarem embaixo dele
  if (window.visualViewport) ['resize', 'scroll'].forEach(function (ev) { visualViewport.addEventListener(ev, function () {
    var f = document.getElementById('folha'); if (!f || f.hidden || !noPadrao()) return;
    var k = Math.max(0, Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop)); f.style.setProperty('--tec', (k > 120 ? k : 0) + 'px');
  }); });
  function abrirFolha(html, semFoco, modo) {
    marcarAlertas(false);
    // 19/12: o recado do ⓘ não fica por cima de outra tela
    var rc = document.getElementById('sroda-recado'); if (rc) rc.classList.remove('on');
    if (!modo && EM_WEB && FORM_CLARO.test(html)) {
      modo = 'clara';
      html = '<div class="fc-nav">' + (VOLTA_PAINEL ? '<button type="button" class="fc-volta" data-pn="painel" aria-label="Voltar ao menu">' + I_VOLTA + '</button>' : VOLTA_SPOT ? '<button type="button" class="fc-volta" data-volta-spot aria-label="Voltar ao menu do $pot">' + I_VOLTA + '</button>' : '<span></span>') + '<button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div><div class="ilha ilha-form">' + html + '</div>';
    }
    html = telaUSD(html);
    var f = $('#folha'); if (!f) { f = document.createElement('div'); f.id = 'folha'; document.body.appendChild(f); }
    var aberta = f.classList.contains('aberta') && !f.hidden;
    f.className = 'folha-fundo' + (modo === 'suspensa' ? ' suspensa' : modo === 'clara' ? ' clara' : modo === 'item' ? ' clara item' : '') + (aberta ? ' aberta' : '');
    f.innerHTML = '<div class="folha' + (modo === 'item' ? ' folha-clara folha-item' : modo ? ' folha-' + modo : '') + '" role="dialog" aria-modal="true">' + (modo === 'suspensa' || modo === 'item' ? '' : '<span class="folha-pega" aria-hidden="true"></span>') + html + '</div>';
    if (noPadrao() && modo !== 'suspensa') { f.classList.add('n-fundo'); f.style.removeProperty('--tec'); topoPadrao(f.firstChild); }
    if (modo === 'suspensa') { if (window.scrollY || (window.visualViewport && window.visualViewport.offsetTop)) window.scrollTo(0, 0);
      var mb = document.querySelector('.marca-bt'), r = mb && mb.getBoundingClientRect(), fo = f.firstChild; if (r) { fo.style.top = Math.max(Math.round(r.bottom + 10), 60) + 'px'; fo.style.setProperty('--bico', Math.max(24, Math.round(r.left + r.width / 2 - 16)) + 'px');
      // a marca continua nítida por cima do desfoque, para a lista parecer sair dela
      var cl = mb.cloneNode(true); cl.removeAttribute('data-painel'); cl.setAttribute('data-fechar', ''); cl.classList.add('marca-viva'); cl.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;margin:0'; f.appendChild(cl); } }
    f.hidden = false; requestAnimationFrame(function () { f.classList.add('aberta'); });
    f.ontouchstart = f.ontouchend = null;
    f.onclick = function (e) { if (e.target.closest('[data-volta-spot]')) { fecharFolha(); setTimeout(abrirMenuRoda, 280); return; } if (e.target === f || e.target.closest('[data-fechar]')) fecharFolha(); };
    var primeiro = !semFoco && f.querySelector('input'); if (primeiro) setTimeout(function () { primeiro.focus(); }, 250);
    return f;
  }
  // 15/12 (Diego): na parte de cima, um ponto na marca mostra que o perfil está incompleto
  function marcarPerfilIncompleto() { var mb = document.querySelector('.marca-bt'); if (mb) mb.classList.toggle('pf-incompleto', !!window.SpotPerfil && faltaNoPerfil().length > 0); }
  function fecharFolha() { if (AG2) setTimeout(marcarPerfilIncompleto, 0); if (AG2 && estado.aba === 'meu' && estado.dados) setTimeout(function () { renderMeu(estado.dados); }, 0); VOLTA_PAINEL = false; VOLTA_SPOT = false; marcarAlertas(false); var f = $('#folha'); if (!f) return; f.classList.remove('aberta'); setTimeout(function () { f.hidden = true; }, 250); }
  // Avisos com o app fechado (Fase 3): bloco dentro da folha do alerta. SpotAvisos fica em lib/avisos.js
  function blocoAvisos() {
    var A = window.SpotAvisos; if (!A || !EM_WEB) return '';
    var sit = A.situacao(), lig = A.ligado(), tx = lig ? A.textos() : true;
    var h = '<div class="av">';
    if (sit === 'instalar') h += '<div class="av-lin"><span><b>Avisar o que está acontecendo</b><small>No iPhone, funciona com o $pot na tela de início.</small></span><button type="button" class="av-como" data-av-instalar>Como instalar</button></div>';
    else if (sit === 'bloqueado') h += '<div class="av-lin"><span><b>Avisos bloqueados</b><small>Para receber com o app fechado, libere em Ajustes, Notificações, $pot.</small></span>' + (SpotAvisos.nativo ? '<button type="button" class="av-como" data-abrir-ajustes>Abrir Ajustes</button>' : '') + '</div>';
    else if (sit === 'nao') h += '<div class="av-lin"><span><b>Avisar o que está acontecendo</b><small>Este navegador não recebe avisos com o app fechado.</small></span></div>';
    else h += '<label class="av-lin"><span><b>Avisar o que está acontecendo</b><small data-av-st>' + (lig ? 'Ligado neste celular' : 'Chega como mensagem, mesmo com o app fechado') + '</small></span><input type="checkbox" class="av-chave" id="av-lig"' + (lig ? ' checked' : '') + '></label>' +
      '<label class="av-lin av-sub"><span><b>Textos e alertas do Diego</b><small>Leitura do dia, alertas do mercado e áudio</small></span><input type="checkbox" class="av-chave" id="av-tx"' + (tx ? ' checked' : '') + '></label>';
    return h + '</div>';
  }
  function ligarBlocoAvisos(f) {
    var A = window.SpotAvisos; if (!A) return;
    var bi = f.querySelector('[data-av-instalar]'); if (bi) bi.onclick = function () { fecharFolha(); if (window.SpotGuiaIOS) setTimeout(window.SpotGuiaIOS, 260); };
    var lig = f.querySelector('#av-lig'), tx = f.querySelector('#av-tx'), st = f.querySelector('[data-av-st]');
    if (!lig) return;
    var sub = function () { tx.closest('.av-lin').classList.toggle('off', !lig.checked); };
    sub();
    lig.onchange = function () {
      sub();
      if (lig.checked) {
        st.textContent = 'Ligando…'; conta('toque/avisos/ligar');
        A.ligar(alertas(), tx.checked).then(function (r) { st.textContent = r && r.teste && r.teste !== 201 ? 'Ligado, mas o aviso de teste falhou (código ' + r.teste + ').' : 'Ligado. Mandei um aviso de teste.'; })
          .catch(function (e) { lig.checked = false; sub(); st.textContent = e && e.message === 'negado' ? 'Você não permitiu os avisos.' : 'Não consegui ligar agora. Tente de novo.'; });
      } else { conta('toque/avisos/desligar'); A.desligar(); st.textContent = 'Desligado'; }
    };
    tx.onchange = function () { if (A.ligado()) A.trocarTextos(tx.checked, alertas()); };
  }
  // espera 1,5 s: tirar e pôr vários seguidos manda uma vez só ao servidor
  var tSinc = 0;
  function sincronizarAvisos() { clearTimeout(tSinc); tSinc = setTimeout(function () { if (window.SpotAvisos) SpotAvisos.sincronizar(alertas()); }, 1500); }
  // 08/12 (Diego): alerta que bateu fica guardado (e vai junto na conta, quando há e-mail)
  function histHTML() {
    var h = histAlertas(); if (!h.length) return '';
    return '<div class="al-preco al-hist"><b>Alertas que já bateram</b></div><div class="al-hl">' + h.slice(0, 8).map(function (x) {
      var em = x.em ? new Date(x.em) : null;
      return '<div><span>' + (em ? dataBR(F.dataISO(em.toISOString())) + ' · ' + horaDe(em.toISOString()) : 'avisado pelo servidor') + '</span><b>R$ ' + F.num(x.valor, 3) + '</b><small>' + (x.cot ? 'chegou a R$ ' + F.num(x.cot, 3) : (x.dir === 'acima' ? 'acima' : 'abaixo')) + '</small></div>';
    }).join('') + '</div>';
  }
  // 08/12 (Diego): com um alerta já criado, o botão Alertas abre só uma caixinha com o valor e "Alterar alerta"
  function caixaAlerta() {
    if (AG5_API) { folhaAg5('alertas'); return; }
    conta('toque/alerta-caixa');
    var c = estado.dados && estado.dados.cotacao, atual = c && c.valor, ja = alertas();
    var linhas = ja.map(function (x, i) {
      return '<div class="ca-lin"><div><b>R$ ' + F.num(x.valor, 3) + '</b><span>quando o dólar ' + (x.dir === 'acima' ? 'subir até aqui' : 'cair até aqui') + '</span></div>' +
        (ja.length > 1 ? '<button type="button" class="ca-alt" data-ca-editar="' + i + '">Alterar</button>' : '') + '</div>';
    }).join('');
    var f = abrirFolha('<div class="ilha ilha-form ca-ilha"><div class="ca-cab"><span>' + (ja.length > 1 ? 'Seus alertas de preço' : 'Seu alerta de preço') + '</span><button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div>' + linhas +
      (atual ? '<p class="ca-agora">Agora o dólar está em R$ ' + F.num(atual, 3) + '</p>' : '') +
      (ja.length === 1 ? '<button class="folha-ok" type="button" data-ca-editar="0">Alterar alerta</button>' : '') +
      '<button class="folha-leve" type="button" data-ca-tudo>Avisos do mercado e outro alerta</button></div>', true, 'clara');
    f.classList.add('mini'); marcarAlertas(true);
    f.querySelectorAll('[data-ca-editar]').forEach(function (b) { b.onclick = function () { folhaAlerta(+b.dataset.caEditar); }; });
    f.querySelector('[data-ca-tudo]').onclick = function () { folhaAlerta(); };
  }
  // 21/12 (Diego): na Agora nova o alerta abre numa folha BRANCA, no desenho que ele aprovou na prévia ($pot, "Sua viagem
  // custa hoje R$ X.", três atalhos pelo lado da conta), com "Outro valor" para anotar o preço que quiser e o botão Confirmar.
  // Depois de confirmar, a mesma folha mostra que ficou anotado (regra dele de 19/12: um fluxo só, com confirmação).
  function tituloAlerta3(p, cot) { return tituloAlerta3b(p, cot).replace(/(R\$|US\$) /g, '$1\u00a0'); }
  function tituloAlerta3b(p, cot) {
    if (!p || !p.valor || !(cot > 0)) return cot > 0 ? 'O dólar está em R$ ' + F.num(cot, 3) + ' agora.' : 'Seu alerta de preço';
    var cc = contaDe(p, cot), vs = vencs(), top = p.id ? vs.filter(function (x) { return x.id === p.id; })[0] : null, tf = tipoFluxo(top || p);
    if (emBRL(p)) return 'Seus R$ ' + F.num(p.valor, 0) + ' ' + (p.lado === 'recebe' ? 'valem' : 'compram') + ' hoje ' + cc.txt + '.';
    return (tf === 'viagem' ? 'Sua viagem' : p.lado === 'recebe' ? 'Seu recebimento' : 'Seu pagamento') + ' ' + cc.verbo1 + ' hoje ' + cc.txt + '.';
  }
  function atalhosAlerta3(cot, lado) {
    var s = lado === 'recebe' ? 1 : -1;
    return [0.4, 1, 2].map(function (p) { return { p: s * p, v: Math.round(cot * (1 + s * p / 100) * 1000) / 1000 }; });
  }
  function folhaAlerta3(editar) {
    if (AG5_API) { folhaAg5('alertas'); return; }
    conta('toque/alerta-de-preco');
    var c = estado.dados && estado.dados.cotacao, atual = c && c.valor, A = window.SpotAvisos;
    var ja = alertas(), ed = typeof editar === 'number' && ja[editar] ? ja[editar] : null;
    var p = contaDoTopo(), lado = p && p.lado === 'recebe' ? 'recebe' : 'paga';
    var ats = atual ? atalhosAlerta3(atual, lado) : [], cheio = ja.length >= MAX_AVISOS && !ed;
    var ini = ed ? ed.valor : ats.length ? ats[0].v : 5;
    var outros = ja.filter(function (x) { return x !== ed; });
    var f = abrirFolha('<div class="fa3">' +
      '<div class="fa3-cab"><span class="fa3-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('fa3-') : '') + '</span>' +
      '<button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div>' +
      '<h3 class="fa3-tit">' + esc(tituloAlerta3(p, atual)) + '</h3>' +
      '<p class="fa3-txt">' + (ed ? 'Seu alerta está em R$ ' + F.num(ed.valor, 3) + '. Escolha outro preço ou anote o valor que quiser.' : 'Quer que eu te avise quando o dólar chegar num preço bom para você? Escolha um preço ou anote outro valor.') + '</p>' +
      (cheio ? '<p class="fa3-msg">Você já tem ' + MAX_AVISOS + ' alertas, o máximo. Tire um abaixo para anotar outro.</p>' : '') +
      '<div class="fa3-ats">' + ats.map(function (a) { return '<button type="button" class="fa3-at" data-fa3-v="' + a.v.toFixed(3) + '"><span>' + (a.p > 0 ? '+' : '−') + String(Math.abs(a.p)).replace('.', ',') + '%</span><b>' + F.num(a.v, 3) + '</b></button>'; }).join('') + '</div>' +
      '<p class="fa3-rot">Outro valor</p>' +
      '<div class="fa3-campo"><button type="button" class="fa3-pa" data-fa3-passo="-1" aria-label="Um centavo a menos"><svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button>' +
      '<label><span>R$</span><input id="fa3-valor" inputmode="decimal" data-taxa="3" data-int="' + intTaxa(atual) + '" maxlength="9" autocomplete="off" value="' + F.num(ini, 3) + '" aria-label="Valor do alerta em reais"></label>' +
      '<button type="button" class="fa3-pa" data-fa3-passo="1" aria-label="Um centavo a mais"><svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12"/></svg></button></div>' +
      '<p class="fa3-agora">Agora: R$ ' + (atual ? F.num(atual, 3) : '…') + '</p>' +
      '<p class="fa3-msg" id="fa3-msg" role="status" aria-live="polite"></p>' +
      '<button type="button" class="fa3-ok" id="fa3-ok"></button>' +
      (ed ? '<button type="button" class="fa3-leve al-tirar" data-tirar-alerta="' + editar + '">Tirar este alerta</button>' : '<button type="button" class="fa3-leve" data-fechar>Agora não</button>') +
      (outros.length ? '<div class="fa3-lista"><p class="fa3-rot">' + (ed ? 'Outros alertas' : 'Seus alertas') + '</p>' + outros.map(function (x) { var i = ja.indexOf(x); return '<div class="fa3-li"><span>' + (x.dir === 'acima' ? 'Subir até' : 'Cair até') + ' <b>R$ ' + F.num(x.valor, 3) + '</b></span><button type="button" data-tirar-alerta="' + i + '">Tirar</button></div>'; }).join('') + '</div>' : '') +
      (ed && ja.length < MAX_AVISOS ? '<button type="button" class="fa3-link" data-fa3-novo>Anotar outro alerta</button>' : '') +
      '<p class="fa3-nota">' + (A && A.situacao() === 'pode' && A.ligado() ? 'Com o app fechado, o aviso chega em até 5 minutos, nos dias úteis das 9h às 18h30.' : 'O $pot avisa com o app aberto ou quando você volta para ele.') + '</p>' +
      '</div>', true, 'clara');
    f.classList.add('fa3-folha');
    spotVivo(f.querySelector('.fa3-spot svg'), 'fa3-');
    marcarAlertas(true);
    var inp = f.querySelector('#fa3-valor'), bt = f.querySelector('#fa3-ok'), msg = f.querySelector('#fa3-msg'), criando = false;
    function marcar() {
      var v = lerValor(inp.value);
      f.querySelectorAll('[data-fa3-v]').forEach(function (b) { b.classList.toggle('on', isFinite(v) && Math.abs(+b.dataset.fa3V - v) < 0.0005); });
      bt.textContent = (isFinite(v) && v > 0 ? (ed ? 'Salvar alerta em R$ ' : 'Confirmar alerta em R$ ') + F.num(v, 3) : 'Confirmar alerta');
      msg.textContent = '';
    }
    marcar();
    if (cheio) { inp.disabled = true; bt.disabled = true; f.querySelectorAll('[data-fa3-v],[data-fa3-passo]').forEach(function (b) { b.disabled = true; }); }
    f.querySelectorAll('[data-fa3-v]').forEach(function (b) { b.onclick = function () { inp.value = F.num(+b.dataset.fa3V, 3); marcar(); }; });
    f.querySelectorAll('[data-fa3-passo]').forEach(function (b) { b.onclick = function () {
      if (inp.disabled) return;
      var v = lerValor(inp.value); if (!(v > 0)) v = atual || 5;
      v = Math.round((v + (+b.dataset.fa3Passo) * 0.01) * 1000) / 1000; if (v < 0.01) v = 0.01;
      inp.value = F.num(v, 3); marcar();
    }; });
    inp.oninput = marcar;
    inp.onfocus = function () { setTimeout(function () { try { inp.select(); } catch (e) {} }, 0); };
    var nv = f.querySelector('[data-fa3-novo]'); if (nv) nv.onclick = function () { folhaAlerta3(); };
    bt.onclick = function () {
      if (criando) return; // toque duplo não cria dois alertas
      if (!atual) { msg.textContent = 'Ainda estou buscando o dólar de agora. Tente em alguns segundos.'; return; }
      var v = lerValor(inp.value), lista = alertas(); if (ed) lista = lista.filter(function (x) { return x.valor !== ed.valor; });
      var erro = validarAviso(v, atual, lista);
      if (erro) { msg.textContent = erro; return; }
      criando = true; bt.disabled = true;
      v = Math.round(v * 1000) / 1000;
      var dir = v >= atual ? 'acima' : 'abaixo';
      lista.push({ valor: v, dir: dir, criadoEm: Date.now() }); salvarAlertas(lista);
      ultimaChave = null; render(estado.dados);
      sincronizarAvisos();
      if (!(A && A.situacao() === 'pode') && window.Notification && Notification.permission === 'default') Notification.requestPermission();
      var fo = f.querySelector('.fa3'); if (!fo) return;
      fo.innerHTML = '<div class="fa3-cab"><span class="fa3-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('fa3-') : '') + '</span>' +
        '<button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div>' +
        '<p class="fa3-feito">✓ ' + (ed ? 'Alerta salvo' : 'Alerta anotado') + '</p>' +
        '<h3 class="fa3-tit">Eu te aviso quando o dólar ' + (dir === 'acima' ? 'subir' : 'cair') + ' até R$\u00a0' + F.num(v, 3) + '.</h3>' +
        '<p class="fa3-txt">Agora ele está em R$ ' + F.num(atual, 3) + '. O alerta aparece no gráfico como uma linha amarela.</p>' +
        (A && A.situacao() === 'pode' && !A.ligado() ? '<p class="fa3-txt fa3-cel">Falta só ligar os avisos, para ele chegar no seu celular com o app fechado.</p><button type="button" class="fa3-ok" data-fa3-cel>Avisar no meu celular</button><button type="button" class="fa3-leve" data-fechar>Agora não</button>' : '<button type="button" class="fa3-ok" data-fechar>Pronto</button>');
      var cel = fo.querySelector('[data-fa3-cel]');
      if (cel) cel.onclick = function () { // o pedido do iPhone precisa sair deste toque
        cel.disabled = true; cel.textContent = 'Ligando…'; conta('alerta/ligar-avisos');
        var diz = function (t) { fo.querySelector('.fa3-cel').textContent = t; cel.remove(); fo.querySelector('.fa3-leve').textContent = 'Fechar'; };
        A.ligar(alertas(), true).then(function () { diz('Pronto, os avisos estão ligados. Mandei um de teste.'); }, function (er) { diz(er && er.message === 'negado' ? 'Os avisos ficaram desligados. O alerta aparece quando você abrir o app.' : 'Não consegui ligar agora. O alerta aparece quando você abrir o app.'); });
      };
      spotVivo(fo.querySelector('.fa3-spot svg'), 'fa3-');
    };
  }
  function folhaAlerta(editar) {
    if (AG5_API) { folhaAg5('alertas'); return; }
    if (AG3) return folhaAlerta3(editar);
    conta('toque/alerta-de-preco');
    var c = estado.dados && estado.dados.cotacao, atual = c && c.valor, A = window.SpotAvisos;
    var ja = alertas(), ed = typeof editar === 'number' && ja[editar] ? ja[editar] : null;
    // 08/12 (Diego): Alertas na doca. Primeiro o aviso geral (o que está acontecendo), depois o aviso de preço.
    var geral = ed ? '' : blocoAvisos();
    var f = abrirFolha('<div class="fc-cab"><span class="fc-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('fa-') : '') + '</span><div><h3>Alertas</h3><p>Eu te aviso quando algo mexer com o dólar.</p></div><button type="button" class="fc-x" data-fechar aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      (geral ? '<div class="ilha">' + geral + '</div>' : '') +
      '<div class="ilha"><div class="al-preco"><b>Aviso de preço</b></div>' +
      (ja.length && !ed && !EM_WEB ? '<div class="av-lista">' + ja.map(function (x, i) { return '<button type="button" data-tirar-alerta="' + i + '"><span>' + (x.dir === 'acima' ? 'acima' : 'abaixo') + '</span><b>R$ ' + F.num(x.valor, 3) + '</b><i>tirar</i></button>'; }).join('') + '</div>' : '') +
      (ed ? '<p class="al-q">Alterar o alerta de R$ ' + F.num(ed.valor, 3) + '</p>' : '<p class="al-q">Me avise quando o dólar chegar a</p>') + '<p class="folha-sub">Agora: R$ ' + (atual ? F.num(atual, 3) : '…') + '</p>' +
      (ja.length >= MAX_AVISOS && !ed ? '<p class="alerta-msg">Você já tem ' + MAX_AVISOS + ' avisos ligados, o máximo. Tire um acima para criar outro.</p>' : '') +
      // 08/12 (Diego): sem número apagado de fundo. Já vem o dólar de agora (duas casas); − e + andam 1 centavo, e dá para digitar tudo.
      '<div class="campo-passo"><button type="button" class="cp-bt" data-passo="-1" aria-label="Um centavo a menos"><svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button>' +
      '<label class="campo-valor"><span>R$</span><input id="alerta-valor" inputmode="decimal" data-taxa="3" data-int="' + intTaxa(atual) + '" maxlength="9" autocomplete="off" value="' + (ed ? F.num(ed.valor, ed.valor * 100 % 1 ? 3 : 2) : atual ? F.num(atual, 2) : '5') + '" aria-label="Valor do aviso em reais"></label>' +
      '<button type="button" class="cp-bt" data-passo="1" aria-label="Um centavo a mais"><svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12"/></svg></button></div>' +
      '<div class="atalhos-valor">' + (atual ? [-1, -0.5, 0.5, 1].map(function (p) { var v = atual * (1 + p / 100); return '<button type="button" data-valor="' + v.toFixed(3) + '">' + (p > 0 ? '+' : '') + String(p).replace('.', ',') + '%<small>' + F.num(v, 3) + '</small></button>'; }).join('') : '') + '</div>' +
      '<p class="alerta-msg" id="alerta-msg" role="status" aria-live="polite"></p>' +
      '<button class="folha-ok" type="button" id="alerta-criar">' + (ed ? 'Salvar alerta' : 'Criar aviso de preço') + '</button>' +
      (ed ? '<button class="folha-leve al-tirar" type="button" data-tirar-alerta="' + editar + '">Tirar este alerta</button>' : '') +
      '<p class="folha-nota">' + (A && A.situacao() === 'pode' ? 'Com o app fechado, o aviso chega em até 5 minutos, nos dias úteis das 9h às 18h30.' : 'O $pot avisa com o app aberto ou quando você volta para ele.') + '</p></div>' +
      (histAlertas().length ? '<div class="ilha">' + histHTML() + '</div>' : ''), true, 'clara');
    spotVivo(f.querySelector('.fc-spot svg'), 'fa-');
    marcarAlertas(true);
    f.querySelectorAll('[data-valor]').forEach(function (b) { b.onclick = function () { $('#alerta-valor').value = F.num(+b.dataset.valor, 3); }; });
    ligarBlocoAvisos(f);
    var inp = $('#alerta-valor'), bt = $('#alerta-criar'), msg = $('#alerta-msg'), criando = false;
    if (ja.length >= MAX_AVISOS && !ed) { inp.disabled = true; bt.disabled = true; f.querySelectorAll('[data-valor],[data-passo]').forEach(function (b) { b.disabled = true; }); }
    inp.oninput = function () { if (msg) msg.textContent = ''; };
    inp.onfocus = function () { setTimeout(function () { try { inp.select(); } catch (e) {} }, 0); };
    f.querySelectorAll('[data-passo]').forEach(function (b) { b.onclick = function () {
      if (inp.disabled) return;
      var v = lerValor(inp.value); if (!(v > 0)) v = atual || 5;
      v = Math.round((v + (+b.dataset.passo) * 0.01) * 100) / 100; if (v < 0.01) v = 0.01;
      inp.value = F.num(v, 2); if (msg) msg.textContent = '';
    }; });
    bt.onclick = function () {
      if (criando) return; // toque duplo não cria dois avisos
      if (!atual) { msg.textContent = 'Ainda estou buscando o dólar de agora. Tente em alguns segundos.'; return; }
      var v = lerValor(inp.value), lista = alertas(); if (ed) lista = lista.filter(function (x) { return x.valor !== ed.valor; });
      var erro = validarAviso(v, atual, lista);
      if (erro) { msg.textContent = erro; inp.focus(); return; }
      criando = true; bt.disabled = true;
      v = Math.round(v * 1000) / 1000;
      lista.push({ valor: v, dir: v >= atual ? 'acima' : 'abaixo', criadoEm: Date.now() }); salvarAlertas(lista);
      fecharFolha(); ultimaChave = null; render(estado.dados);
      sincronizarAvisos();
      if (!(A && A.situacao() === 'pode') && window.Notification && Notification.permission === 'default') Notification.requestPermission();
    };
  }
  // ao abrir: se os avisos estão ligados, a lista do servidor manda (ele tira o alerta que já avisou)
  if (EM_WEB && window.SpotAvisos) SpotAvisos.puxar().then(function (a) {
    if (!a) return;
    var loc = alertas();
    // alerta de um objetivo encerrado que ainda está no servidor (a troca foi feita sem internet): sai de lá também
    if (AG3) { var velhos = []; lerLista('spot-vencs').forEach(function (v) { if (v && v.fim) velhos = velhos.concat(v.alertas || []); });
      var na = a.filter(function (x) { return velhos.indexOf(x.valor) < 0 || loc.some(function (y) { return y.valor === x.valor; }); }); if (na.length < a.length) { a = na; setTimeout(sincronizarAvisos, 0); } }
    loc.filter(function (x) { return !a.some(function (y) { return y.valor === x.valor; }); }).forEach(function (x) {
      var dados = estado.dados, cz = dados ? cruzamento(x, dados) : null;
      if (!cz && !(x.criadoEm && Date.now() - x.criadoEm > 30000)) return; // recém-criado ainda não chegou ao servidor
      var b = { valor: x.valor, dir: x.dir, criadoEm: x.criadoEm || null, em: cz ? cz.em : null, cot: cz ? cz.cot : null };
      guardarHist(b); avisarAlertaBatido(b);
    });
    salvarAlertas(a.map(function (x) { var l = loc.filter(function (y) { return y.valor === x.valor; })[0]; return { valor: x.valor, dir: x.dir, criadoEm: (l && l.criadoEm) || Date.now() }; }));
    ultimaChave = null; if (estado.dados) render(estado.dados);
  });
  // ---------- 08/12 (Diego): alerta que bate e vencimento que chega viram um aviso grande na tela ----------
  // Antes o alerta batido virava uma linha fina por 5 s e sumia da lista sem deixar rastro. Agora: aviso no meio da
  // tela (com o $pot e a taxa), sugestão de falar com a Mesa e histórico em "Alertas que já bateram" (vai na conta).
  function histAlertas() { return lerLista('spot-alertas-hist'); }
  function guardarHist(x) { x.vistoEm = x.vistoEm || Date.now(); var h = histAlertas(); h.unshift(x); gravarLista('spot-alertas-hist', h.slice(0, 20)); marcarBatidos(); }
  // 08/12 (Diego): o número no botão Alertas só aparece quando um alerta bate, e some no dia seguinte
  function batidosHoje() { var hj = hojeBR(); return histAlertas().filter(function (x) { var t = x.em || (x.vistoEm && new Date(x.vistoEm).toISOString()); return t && F.dataISO(t) === hj; }); }
  function marcarBatidos() { var n = batidosHoje().length; document.querySelectorAll('#avisos-n, .graf-alerta .graf-n').forEach(function (an) { an.hidden = !n; an.textContent = n; }); }
  var filaAviso = [];
  function avisoGrande(op) {
    // 27/12: no dia do vencimento chegavam dois avisos de tela cheia seguidos sobre a mesma conta; o do vencimento já leva à checklist
    if (op.conta) { var ja = avisoGrande.ja = avisoGrande.ja || {}; if (ja[op.conta]) return; ja[op.conta] = 1; }
    if (document.querySelector('.aviso-g')) { filaAviso.push(op); return; }
    if (document.querySelector('.sr-ini, .sent, .tour')) { setTimeout(function () { avisoGrande(op); }, 4000); return; }
    var tx = taxaDoSpot();
    var o = document.createElement('div'); o.className = 'ouvir aviso-g'; o.setAttribute('role', 'alertdialog'); o.setAttribute('aria-label', op.titulo);
    o.innerHTML = '<div class="ou-fundo"></div><div class="ou-folha ag-folha">' +
      '<div class="ou-topo"><span>' + esc(op.eti || '') + '</span><button type="button" class="ou-x" data-ag-fim aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="ou-spot ag-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('ag-') : '') + '</div>' +
      '<h2 class="ag-tit">' + esc(op.titulo) + '</h2><p class="ag-txt">' + (AG5 ? op.html.replace(/US\$/g, 'USD') : op.html) + '</p>' +
      '<div class="ag-bts"><a class="ag-ok" href="' + esc(linkWhats(op.whats)) + '" target="_blank" rel="noopener" data-ag-zap>' + ICONE_ZAP + 'Falar com a Mesa</a>' +
      (op.extras || []).map(function (x, i) { return '<button type="button" class="ag-leve" data-ag-extra="' + i + '">' + esc(x.t) + '</button>'; }).join('') +
      '<button type="button" class="ag-leve" data-ag-fim>Ok, entendi</button></div></div>';
    document.body.appendChild(o);
    spotVivo(o.querySelector('.ag-spot svg'), 'ag-', { olhos: op.olhos || 'wide' });
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) {}
    function fim() { o.classList.remove('on'); setTimeout(function () { o.remove(); var prox = filaAviso.shift(); if (prox) avisoGrande(prox); }, 300); }
    o.addEventListener('click', function (e) {
      if (e.target.closest('[data-ag-zap]')) { conta('toque/aviso-grande/whatsapp/' + (op.id || '')); setTimeout(fim, 300); return; }
      var ex = e.target.closest('[data-ag-extra]'); if (ex) { var it = op.extras[+ex.dataset.agExtra]; if (it && it.fn) it.fn(); fim(); return; }
      if (e.target.closest('[data-ag-fim]') || e.target.classList.contains('ou-fundo')) fim();
    });
    requestAnimationFrame(function () { o.classList.add('on'); });
    conta('aviso-grande/' + (op.id || ''));
  }
  var ICONE_ZAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v10.5H10.5L6 19.5v-4H4z"/><path d="M8 9.2h8M8 12.2h5"/></svg>';
  function avisarAlertaBatido(x) {
    var quando = x.em ? new Date(x.em) : new Date(), hoje = F.dataISO(quando.toISOString()) === hojeBR();
    var hora = horaDe(quando.toISOString());
    avisoGrande({ id: 'alerta', eti: 'Seu alerta de preço', olhos: x.dir === 'acima' ? 'up' : 'down',
      titulo: 'O dólar chegou ao seu alerta',
      html: 'Você pediu aviso em <b>R$ ' + F.num(x.valor, 3) + '</b>. ' + (x.cot ? 'Às ' + hora + (hoje ? '' : ' de ' + dataBR(F.dataISO(quando.toISOString()))) + ' eu ' + (x.dir === 'acima' ? 'subi' : 'caí') + ' para <b>R$ ' + F.num(x.cot, 3) + '</b>.' : 'Eu cheguei lá.') +
        ' Quer falar com a Mesa sobre a sua operação?',
      whats: 'Olá, Diego. Vim pelo app do $pot. O dólar chegou ao meu alerta de R$ ' + F.num(x.valor, 3) + ' e quero falar sobre uma operação.',
      extras: [{ t: 'Criar outro alerta', fn: function () { setTimeout(folhaAlerta, 320); } }] });
  }
  // primeiro ponto do dia que cruzou o alerta depois que ele foi criado (pega o toque mesmo se o dólar já voltou)
  function cruzamento(x, d) {
    var desde = x.criadoEm || 0, s = (d.serie || []).filter(function (p) { return p.valor != null && new Date(p.em).getTime() >= desde; });
    for (var i = 0; i < s.length; i++) if (x.dir === 'acima' ? s[i].valor >= x.valor : s[i].valor <= x.valor) return { em: s[i].em, cot: s[i].valor };
    return null;
  }
  // vencimentos: aviso 2 dias antes, na véspera e no dia; dá para calar um ou deixar só o do dia
  function avisosVenc() { try { return JSON.parse(localStorage.getItem('spot-venc-avisos')) || {}; } catch (e) { return {}; } }
  function gravarAvisosVenc(o) { try { localStorage.setItem('spot-venc-avisos', JSON.stringify(o)); } catch (e) {} }
  function conferirVencimentos() {
    try { avisosDeVencimento(false); } catch (e) {}
    var cot = cotAgora(), reg = avisosVenc(), mudou = false;
    vencs().forEach(function (v) {
      // 13/12: conta sem data dava NaN e passava pelo filtro (aviso "vence em 2 dias" de uma conta sem data)
      if (!v.data) return;
      var n = diasAte(v.data); if (!(n >= 0 && n <= 2)) return;
      var r = reg[v.id] || {}; if (r.calar || r[n] || (r.soDia && n > 0)) return;
      r[n] = Date.now(); reg[v.id] = r; mudou = true;
      var cv = cot != null ? contaDe(v, cot) : null, dfv = cot != null && v.cotAnotada ? difDe(v, cot, v.cotAnotada) : null;
      // 12/12 (revisão): título e texto pelo tipo da conta (antes "O Casa em Orlando", e viagem virava "pagamento")
      var tp = tipoFluxo(v), quando = n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em 2 dias';
      var tit = tp === 'viagem' ? 'Sua viagem é ' + quando : tp === 'receber' ? 'Seu recebimento vence ' + quando : 'Seu pagamento vence ' + quando;
      avisoGrande({ id: 'vencimento-' + n, conta: v.id, eti: (tp === 'viagem' ? 'Sua viagem · ' : 'Seu vencimento · ') + dataBR(v.data), olhos: 'focus',
        titulo: tit,
        html: '<b>' + esc(nomeFluxo(v)) + '</b>, de <b>' + esc(valorTxt(v)) + '</b>, ' + (tp === 'viagem' ? 'é ' : 'vence ') + (n === 2 ? 'em ' + dataBR(v.data) : quando) + '.' +
          (cv ? ' Hoje ' + 'esse valor ' + cv.verbo1 + ' <b>' + cv.txt + '</b>' + (dfv && Math.abs(dfv.v) >= 1 ? ', <span class="' + dfv.cls + '">' + dfv.txt + '</span> que no dia em que você anotou' : '') + '.' : '') +
          ' Quer falar com a Mesa sobre a sua operação?',
        whats: msgFluxo(v),
        extras: (window.SPOT_CHECKLIST !== false ? [{ t: 'Ver a checklist', fn: function () { conta('vencimento/checklist'); setTimeout(folhaCheck, 320); } }] : []).concat(n > 0 ? [{ t: 'Me lembre só no vencimento', fn: function () { var o = avisosVenc(); o[v.id] = o[v.id] || {}; o[v.id].soDia = 1; gravarAvisosVenc(o); conta('vencimento/so-no-dia'); } }] : [])
          .concat([{ t: 'Não quero este aviso', fn: function () { var o = avisosVenc(); o[v.id] = o[v.id] || {}; o[v.id].calar = 1; gravarAvisosVenc(o); conta('vencimento/calar'); if (window.SpotNativo && SpotNativo.pedir) SpotNativo.pedir('lembrete-tirar', { lembrete: 'venc-' + v.id }).catch(function () {}); } }]) });
    });
    if (mudou) gravarAvisosVenc(reg);
  }
  function conferirAlertas(d) {
    var c = d && d.cotacao; if (!c || c.valor == null) return;
    var a = alertas(), batidos = [];
    a.forEach(function (x) {
      var cz = cruzamento(x, d);
      // 13/12 (auditoria): só dispara pela taxa do momento se ela for ao vivo e recente (até 15 min). Antes, quando as
      // fontes falhavam, a taxa da edição (horas atrás) disparava e apagava o alerta com o horário de agora.
      var fresca = d._viva && c.observadoEm && Date.now() - new Date(c.observadoEm).getTime() < 15 * 60000;
      if (!cz && fresca && (x.dir === 'acima' ? c.valor >= x.valor : c.valor <= x.valor)) cz = { em: c.observadoEm, cot: c.valor };
      if (cz) batidos.push({ valor: x.valor, dir: x.dir, criadoEm: x.criadoEm || null, em: cz.em, cot: cz.cot });
    });
    if (!batidos.length) return;
    salvarAlertas(a.filter(function (x) { return !batidos.some(function (b) { return b.valor === x.valor; }); }));
    sincronizarAvisos();
    batidos.forEach(guardarHist);
    if (spot) { var b0 = spot.el.querySelector('.sw-botao'); b0.classList.remove('reage-sobe', 'reage-cai'); void b0.offsetWidth; b0.classList.add(batidos[0].dir === 'acima' ? 'reage-sobe' : 'reage-cai'); }
    try { if (window.Notification && Notification.permission === 'granted' && document.visibilityState === 'hidden') new Notification('$pot · seu alerta', { body: 'O dólar chegou a R$ ' + F.num(batidos[0].cot, 3) + '. Você pediu aviso em R$ ' + F.num(batidos[0].valor, 3) + '.' }); } catch (e) {}
    batidos.forEach(avisarAlertaBatido);
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-abrir-ajustes]') && window.SpotAvisos) SpotAvisos.abrirAjustes(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tirar-alerta]'); if (!b) return;
    var a = alertas(); a.splice(+b.dataset.tirarAlerta, 1); salvarAlertas(a); ultimaChave = null; render(estado.dados);
    sincronizarAvisos();
    if (b.classList.contains('al-tirar')) fecharFolha(); else if (b.closest('.folha')) { if (AG3) folhaAlerta3(alertas().length ? 0 : undefined); else folhaAlerta(); }
  });
  // ---------- Qual é o seu lado (04/12, Fase 1 da proposta "$pot com utilidade") ----------
  // O cliente diz se paga ou recebe em dólar e um valor de referência. Fica só neste aparelho.
  // O $pot passa a falar em reais, com o valor dele, e cada dado ganha o "E eu com isso?".
  // 26/12 (revisão): a nota dizia "só neste aparelho" também para quem entrou com o e-mail, e aí o perfil, as contas e os
  // alertas ficam guardados na conta (CHAVES em lib/spot-perfil.js). Compra e venda registradas nunca saem do aparelho
  function notaGuarda(oque) {
    if (oque !== 'ops' && window.SpotPerfil && SpotPerfil.logado()) return 'Fica guardado na sua conta, para não se perder se você trocar de aparelho.';
    if (oque === 'alerta' && window.SpotAvisos && SpotAvisos.ligado() && alertas().length) return 'Fica guardado neste aparelho. Só o preço do alerta vai ao nosso servidor, para o aviso chegar.';
    return 'Fica guardado só neste aparelho.';
  }
  function perfil() { try { var p = JSON.parse(localStorage.getItem('spot-perfil')); return p && p.lado ? p : null; } catch (e) { return null; } }
  // 08/12 (Diego): a conta do perfil também compara com o dólar do dia em que foi anotada
  function salvarPerfil(p) {
    var ant = perfil(), cot = cotAgora();
    if (p && (!ant || ant.valor !== p.valor || ant.lado !== p.lado || !ant.cotAnotada)) { if (cot != null) { p.cotAnotada = cot; p.em = Date.now(); } }
    else if (p && ant) { p.cotAnotada = ant.cotAnotada; p.em = ant.em; }
    try { localStorage.setItem('spot-perfil', JSON.stringify(p)); } catch (e) {}
  }
  // perfil antigo, sem o dólar do dia em que foi anotado: passa a contar a partir de hoje
  function completarPerfil() { var p = perfil(), cot = cotAgora(); if (p && p.valor && !p.cotAnotada && cot != null) { p.cotAnotada = cot; p.em = Date.now(); try { localStorage.setItem('spot-perfil', JSON.stringify(p)); } catch (e) {} } }
  // 08/12 (proposta estratégica): o topo da Agora mostra a conta da própria pessoa, com o próximo passo ao lado.
  // Sem valor anotado, vira convite para anotar. O objetivo do app fica claro: acompanhar para decidir a hora de fechar.
  // 08/12 (Diego): chamar a pessoa pelo nome quando ela colocou um no app
  function nomeDaPessoa() { var nm = window.SpotPerfil && SpotPerfil.nome && SpotPerfil.nome(); if (nm) return nm.split(' ')[0]; var a = window.SpotPerfil && SpotPerfil.apelido && SpotPerfil.apelido(); if (!a) return ''; a = a.split(/[\s._-]+/)[0]; return a ? a.charAt(0).toUpperCase() + a.slice(1).toLowerCase() : ''; }
  // 09/12 (Diego): o topo mostra o valor anotado por último, seja no perfil ou num vencimento que ainda vai chegar
  // o perfil com o valor e o lado da conta mais recente (para as falas do $pot)
  // 12/12 (revisão): "do imóvel", "da família" só quando a conta é a do perfil; uma conta de Meu dólar ou da calculadora
  // usa o nome dela (antes "Seus US$ 80 mil do imóvel" aparecia para um recebimento de cliente)
  function perfilDaConta() { var p = perfil(), c = contaDoTopo(); if (!p || !c || c === p) return p; var o = {}; for (var k in p) o[k] = p[k]; o.valor = c.valor; o.moeda = c.moeda; o.lado = c.lado || p.lado; o.cotAnotada = c.cotAnotada; o.em = c.em; if (c.origem !== 'perfil') o.rotulo = c.rotulo || ''; return o; }
  // 21/12 (Diego: "o usuário teria só um lado"): o app acompanha UM objetivo. O escolhido fica em perfil.conta (vai junto com
  // a conta para outro celular); 'nenhuma' = só acompanha ou ainda não deu o valor. Ao trocar, o anterior ganha 'fim' e vai para o histórico.
  function semObjetivo() { var p = perfil(); return !!(AG3 && p && p.conta === 'nenhuma'); }
  // o que a conta é (viagem, imóvel, família...). Conta antiga, sem isso anotado, segue o perfil, como sempre foi
  function objDaConta(v) {
    if (v.obj) return v.obj;
    var t = tipoFluxo(v), p = perfil() || {}; if (t === 'viagem') return 'viagem';
    return p.objetivo && p.objetivo !== 'viagem' && p.objetivo !== 'acompanha' && p.lado === v.lado ? p.objetivo : v.lado === 'recebe' ? 'recebe' : 'paga';
  }
  // só um objetivo em andamento: os outros da lista viram histórico (sem aviso de vencimento, sem checklist e sem os relógios dela)
  function encerrarOutros(l, ativo) {
    var agora = Date.now(), al = alarmesCheck(), N = window.SpotNativo, saiu = [];
    l.forEach(function (v) {
      if (!v || v.fim || v.id === ativo) return;
      v.fim = agora; saiu.push(v);
      if (al[v.id]) { CHECK_FASES.forEach(function (fs) { if (al[v.id][fs[0]] && N && N.pedir) N.pedir('lembrete-tirar', { lembrete: 'check-' + v.id + '-' + fs[0] }).catch(function () {}); }); delete al[v.id]; }
    });
    if (saiu.length) try { localStorage.setItem('spot-check-alarmes', JSON.stringify(al)); } catch (e) {}
    return saiu;
  }
  // o alerta de taxa foi pensado para o objetivo antigo: sai junto, aqui e no servidor (o histórico guarda qual era)
  function encerrarAlertas(v) {
    var a = alertas(); if (!v || !a.length) return;
    v.alertas = a.map(function (x) { return x.valor; }); salvarAlertas([]); sincronizarAvisos();
  }
  function historico() {
    var hoje = hojeBR(), p = contaDoTopo();
    return lerLista('spot-vencs').filter(function (v) { return v && v.valor && (v.fim || (v.data && v.data < hoje)) && !(p && p.id === v.id); })
      .sort(function (a, b) { return (b.fim || Date.parse(b.data)) - (a.fim || Date.parse(a.data)); });
  }
  function resumoConta(v) { return nomeFluxo(v) + ', ' + valorTxt(v) + (v.data ? ', ' + dataBR(v.data) : ''); }
  // quem já tinha várias contas em andamento: fica a que aparece na Agora, as outras vão para o histórico (e o $pot conta uma vez)
  function umObjetivoSo() {
    if (!AG3) return;
    var hoje = hojeBR(), l = lerLista('spot-vencs'), abertas = l.filter(function (v) { return v && v.valor && !v.fim && (!v.data || v.data >= hoje); });
    var top = contaDoTopo(), id = semObjetivo() ? 'nenhuma' : top && top.id;
    if (!id || (id === 'nenhuma' ? !abertas.length : abertas.length < 2)) return;
    anotarObjetivos(l);
    var foi = encerrarOutros(l, id).filter(function (v) { return abertas.indexOf(v) >= 0; });
    gravarLista('spot-vencs', l);
    if (id !== 'nenhuma') { usarConta(id); try { localStorage.setItem('spot-um-objetivo', JSON.stringify(foi.map(resumoConta))); } catch (e) {} }
  }
  function usarConta(id) {
    var l = lerLista('spot-vencs'), v = l.filter(function (x) { return x.id === id; })[0]; if (!v) return;
    anotarObjetivos(l); gravarLista('spot-vencs', l);
    var p = perfil() || {};
    p.objetivo = v.obj; p.lado = v.lado; if (v.quem) p.quem = v.quem; p.valor = 0; p.conta = id;
    gravarPerfil(p);
  }
  function gravarPerfil(p) { try { localStorage.setItem('spot-perfil', JSON.stringify(p)); localStorage.removeItem('spot-conta-tela'); } catch (e) {} }
  // antes de o perfil mudar, cada conta guarda o que ela é, para a checklist e o nome dela não mudarem junto
  function anotarObjetivos(l) { l.forEach(function (v) { if (!v.obj) { v.obj = objDaConta(v); var q = quemSou(); if (q && !v.quem) v.quem = q; } }); }
  // grava o que veio da entrada nova. Mesmo lado: muda a conta que já existe. Outro lado: cria a nova, e a anterior vai para o histórico.
  function salvarEntrada(p, direto) {
    var ant = perfil(), l = lerLista('spot-vencs'), agora = Date.now();
    // valor antigo que só existia no perfil, sem data: vira conta antes de o perfil mudar, para não se perder
    if (ant && ant.valor > 0 && ant.lado !== 'acompanha' && !l.length) l.push({ id: 'v' + (agora - 1), tipo: ant.objetivo === 'viagem' && ant.lado !== 'recebe' ? 'viagem' : ant.lado === 'recebe' ? 'receber' : 'pagar', lado: ant.lado, valor: ant.valor, moeda: ant.moeda, data: '', desc: '', cotAnotada: ant.cotAnotada, em: ant.em });
    anotarObjetivos(l);
    var top = contaDoTopo(), idAt = top && top.origem === 'perfil' && l.length ? l[0].id : top && top.id, at = idAt ? l.filter(function (x) { return x.id === idAt; })[0] : null;
    var mesmo = !!(direto && at && at.obj === p.objetivo && (!at.quem || !p.quem || at.quem === p.quem)), idc = 'nenhuma', antiga = null;
    if (p.valor) {
      var tp = p.objetivo === 'viagem' && p.lado !== 'recebe' ? 'viagem' : p.lado === 'recebe' ? 'receber' : 'pagar', cot = cotAgora();
      if (mesmo) {
        if (at.lado !== p.lado || (at.moeda || undefined) !== p.moeda) { at.cotAnotada = cot; at.em = agora; }
        at.tipo = tp; at.lado = p.lado; at.valor = p.valor; at.moeda = p.moeda; at.data = p.data || ''; at.quem = p.quem; at.editadoEm = agora; idc = at.id;
      } else {
        idc = 'v' + agora;
        l.push({ id: idc, origem: 'entrada', obj: p.objetivo, quem: p.quem, tipo: tp, lado: p.lado, valor: p.valor, moeda: p.moeda, data: p.data || '', desc: p.nome || '', cotAnotada: cot, em: agora });
        antiga = at; conta('meu-dolar/anotou-na-entrada');
      }
    } else if (mesmo) idc = at.id; // pulou o valor sem trocar de lado: nada muda
    else antiga = at;
    encerrarOutros(l, idc); encerrarAlertas(antiga);
    gravarLista('spot-vencs', l);
    gravarPerfil({ quem: p.quem, lado: mesmo && !p.valor ? at.lado : p.lado, objetivo: p.objetivo, valor: 0, conta: idc, em: agora });
    conta('perfil/' + p.lado);
    var nv = l.filter(function (x) { return x.id === idc; })[0];
    if (!antiga) return {};
    return { guardou: resumoConta(antiga), titulo: nv ? valorTxt(nv) : nomeDoLado() || 'Só acompanho', resumo: nv ? nomeFluxo(nv) + (nv.data ? ' · ' + dataBR(nv.data) : ' · sem data') : p.lado === 'acompanha' ? 'O dólar, sem conta' : 'Sem valor por enquanto' };
  }
  function contaEscolhida() {
    if (AG3) { var pc = perfil(), idp = pc && pc.conta; if (idp && idp !== 'nenhuma') { var hj = hojeBR(); return vencs().filter(function (x) { return x && x.id === idp && x.valor && (!x.data || x.data >= hj); })[0] || null; } }
    var id = ''; try { id = localStorage.getItem('spot-conta-tela') || ''; } catch (e) {}
    if (!id) return null;
    var hoje = hojeBR(), v = vencs().filter(function (x) { return x && x.id === id && x.valor && (!x.data || x.data >= hoje); })[0];
    if (!v) { try { localStorage.removeItem('spot-conta-tela'); } catch (e) {} return null; }
    return v;
  }
  // 28/12 (Diego): com compra marcada, o $pot fala do que falta, o mesmo número do cartão da Agora e do Plano
  function faltaDe(v) { return window.SpotCompras ? SpotCompras.falta(v) : v.valor; }
  function contaDoTopo() {
    var p = perfil(), hoje = hojeBR(), op = [];
    if (semObjetivo()) return p;
    // 17/12 (Diego: "a conta do Meu dólar não está batendo com a aba Meu dólar, está mostrando outro valor"): o cartão da Agora
    // e a fala do $pot pegavam a conta anotada por ÚLTIMO (inclusive uma conta feita no "Fazer a conta"), e a aba mostra a conta
    // que VENCE PRIMEIRO. Agora os dois mostram a mesma: a próxima a vencer; sem data, a conta sem data; só sem nenhuma conta
    // anotada vale a mais recente (perfil ou "Fazer a conta")
    var fut0 = vencs().filter(function (v) { return v && v.valor && v.data && v.data >= hoje; })[0];
    // 19/12 (Diego): quem troca o lado escolhe qual conta aparece na tela inicial (a nova, por padrão). Vale enquanto a conta
    // existir e não tiver vencido; depois volta a regra da que vence primeiro
    var esc = contaEscolhida(); if (esc) fut0 = esc;
    if (fut0) return { origem: 'venc', id: fut0.id, rotulo: tipoFluxo(fut0) === 'viagem' ? 'da viagem' : '', lado: fut0.lado, valor: faltaDe(fut0), moeda: fut0.moeda, cotAnotada: fut0.cotAnotada, em: fut0.em || 0, ord: Math.max(fut0.em || 0, fut0.editadoEm || 0), venc: fut0.data };
    var sd0 = vencs().filter(function (v) { return v && v.valor && !v.data; })[0];
    if (sd0) return { origem: 'venc', id: sd0.id, rotulo: '', lado: sd0.lado, valor: faltaDe(sd0), moeda: sd0.moeda, cotAnotada: sd0.cotAnotada, em: sd0.em || 0, ord: Math.max(sd0.em || 0, sd0.editadoEm || 0), venc: '' };
    if (p && p.valor && p.lado !== 'acompanha') op.push({ origem: 'perfil', lado: p.lado, valor: p.valor, moeda: p.moeda, cotAnotada: p.cotAnotada, em: p.em || 0 });
    vencs().forEach(function (v) { if (v && v.valor && v.data >= hoje) op.push({ origem: 'venc', rotulo: tipoFluxo(v) === 'viagem' ? 'da viagem' : '', lado: v.lado, valor: v.valor, moeda: v.moeda, cotAnotada: v.cotAnotada, em: v.em || 0, ord: Math.max(v.em || 0, v.editadoEm || 0), venc: v.data }); });
    try { var cc = JSON.parse(localStorage.getItem('spot-calc') || 'null'), tc = cc && TIPOS_CALC.filter(function (t) { return t.id === cc.tipo; })[0];
      if (cc && cc.valor > 0 && cc.em) op.push({ origem: 'calc', rotulo: '', lado: tc && !tc.paga ? 'recebe' : 'paga', valor: cc.valor, moeda: cc.moeda, cotAnotada: cc.cotAnotada, em: cc.em }); } catch (e) {}
    if (!op.length) return p;
    op.sort(function (a, b) { return (b.ord || b.em) - (a.ord || a.em); }); // a conta editada por último também conta como a mais recente
    return op[0];
  }
  // 09/12 (Diego): "que em 08/12" no próprio dia 08/12 parecia ontem. Agora: "desde as 19h10" (hoje), "desde ontem", "desde 05/12".
  function quandoAnotou(em) {
    var o = { timeZone: 'America/Sao_Paulo' }, dia = function (t) { return new Date(t).toLocaleDateString('en-CA', o); };
    var hoje = hojeBR(), d = dia(em), ontem = dia(new Date(hoje + 'T12:00:00-03:00').getTime() - 864e5);
    if (d === hoje) { var h = new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).split(':'); return 'as ' + (+h[0]) + 'h' + h[1]; }
    if (d === ontem) return 'ontem';
    return new Date(em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' });
  }
  // 09/12: ao voltar para o app (iPhone não recarrega a página), refaz a conta do topo com o que estiver anotado
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !estado.dados) return;
    // 15/12: na Agora nova a conta fica no cartão Meu dólar; ao voltar ao app ele também acompanha o valor novo
    var cm = AG2 && document.querySelector('.ag2-meu');
    if (cm) { var nc = cartaoMeu(estado.dados); if (cm.outerHTML !== nc) cm.outerHTML = nc; if (estado.aba === 'meu') renderMeu(estado.dados); return; }
    if (!document.querySelector('.ct-topo')) return;
    var novo = contaTopo(estado.dados), velho = document.querySelector('.ct-topo');
    if (velho.outerHTML !== novo) { ultimaChave = null; render(estado.dados); }
  });
  function contaTopo(d) {
    var p = contaDoTopo(), c = d && d.cotacao, cot = c && c.valor != null ? c.valor : null;
    var temAl = alertas().length > 0;
    var SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>', acao = temAl ? '<button type="button" class="ct-acao" data-ct="mesa">Falar com a Mesa' + SETA + '</button>' : '<button type="button" class="ct-acao" data-ct="aviso">Criar aviso' + SETA + '</button>';
    if (!p || !p.valor || cot == null)
      return '<div class="ct-topo ct-convite"><small class="ct-rot">' + (nomeDaPessoa() ? esc(nomeDaPessoa()) + ', quanto custaria' : 'Quanto custaria') + ' o seu dólar hoje?</small><button type="button" class="ct-txt" data-ct="perfil"><b>Anote o seu valor</b></button>' +
        '<button type="button" class="ct-acao" data-ct="perfil">Anotar' + SETA + '</button></div>';
    var cc = contaDe(p, cot), df = p.cotAnotada ? difDe(p, cot, p.cotAnotada) : null;
    var nome = nomeDaPessoa();
    var dtxt = !df || Math.abs(df.v) < 1 || !p.em ? '' : '<span class="ct-dif">' + df.txt + ' desde ' + quandoAnotou(p.em) + '</span>';
    var de = p.venc ? ' de ' + p.venc.slice(8, 10) + '/' + p.venc.slice(5, 7) : '';
    return '<div class="ct-topo"><small class="ct-rot">' + (nome ? esc(nome) + ', seus ' : 'Seus ') + valorTxt(p) + de + ' ' + cc.verbo + ' hoje' + '</small><button type="button" class="ct-txt" data-ct="perfil"><b>' + cc.txt + '</b>' + dtxt + '</button>' + acao + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ct]'); if (!b) return;
    var k = b.dataset.ct; conta('toque/conta-topo-' + k);
    if (k === 'perfil') folhaPerfil(); else if (k === 'aviso') caixaAlerta(); else folhaContato();
  });
  function usdCurto(v) {
    if (v >= 1e6) { var m = v / 1e6; return 'US$ ' + F.num(m, m % 1 ? 1 : 0) + (m >= 2 ? ' milhões' : ' milhão'); }
    if (v >= 1000) { var k = v / 1000; return 'US$ ' + F.num(k, k % 1 ? 1 : 0) + ' mil'; }
    return 'US$ ' + F.num(v, 0);
  }
  // 12/12 (Diego): o valor combinado pode estar em dólar (casa lá fora, exportação) ou em reais (moeda: 'BRL').
  // Em dólar, o que muda é quanto custa ou rende em reais; em reais, quantos dólares ele compra ou equivale.
  function emBRL(x) { return !!(x && x.moeda === 'BRL'); }
  function brlCurto(v) { return usdCurto(v).replace('US$', 'R$'); }
  function valorTxt(x) { return emBRL(x) ? brlCurto(x.valor) : usdCurto(x.valor); }
  function emUSD(x, cot) { return emBRL(x) ? (cot ? x.valor / cot : 0) : x.valor; } // para somar fluxos de moedas diferentes
  // conta do dia: "custariam R$ 287.500" (em dólar) ou "comprariam US$ 17.391" (em reais)
  function contaDe(x, cot, lado) {
    lado = lado || x.lado;
    if (emBRL(x)) { var u = x.valor / cot; return { verbo: lado === 'recebe' ? 'valeriam' : 'comprariam', verbo1: lado === 'recebe' ? 'vale' : 'compra', total: u, txt: 'US$ ' + F.num(u, 0) }; }
    var r = x.valor * cot; return { verbo: lado === 'recebe' ? 'valeriam' : 'custariam', verbo1: lado === 'recebe' ? 'vale' : 'custa', total: r, txt: 'R$ ' + F.num(r, 0) };
  }
  // quanto a conta mudou entre duas cotações, na moeda que varia.
  // 12/12 (revisão): a cor da conta da pessoa segue o bolso dela, como em Meu dólar (dn = verde, up = vermelho).
  // Antes a fala do $pot e o aviso de vencimento pintavam de vermelho o ganho de quem recebe.
  function difDe(x, cotNova, cotVelha) {
    if (!cotNova || !cotVelha) return null;
    var d = emBRL(x) ? x.valor / cotNova - x.valor / cotVelha : x.valor * (cotNova - cotVelha);
    return { v: d, txt: (emBRL(x) ? 'US$ ' : 'R$ ') + F.num(Math.abs(d), 0) + (d > 0 ? ' a mais' : ' a menos'), cls: corBolso(x, cotNova - cotVelha) === 'bom' ? 'dn' : 'up', dolar: cotNova - cotVelha };
  }
  // botão da sigla no campo de valor: tocar troca US$ ⇄ R$ (o input guarda data-cur)
  var I_TROCA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6h8.5M10 3.5 12.5 6 10 8.5M12 10H3.5M6 7.5 3.5 10 6 12.5"/></svg>';
  // 17/12 (Diego, TestFlight): "o usuário não sabe que pode trocar de moeda e não percebe quando troca". Em vez de um
  // botão só com a sigla, uma chave com as duas moedas à vista (US$ | R$); a escolhida fica acesa em verde e o campo pisca
  function btMoeda(m) {
    var brl = m === 'BRL';
    return '<span class="moeda-seg" role="group" aria-label="Moeda do valor"><button type="button" data-moeda-bt data-m="USD" aria-pressed="' + !brl + '">US$</button><button type="button" data-moeda-bt data-m="BRL" aria-pressed="' + brl + '">R$</button></span>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-moeda-bt]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var box = b.closest('label') || b.closest('.campo') || b.parentNode.parentNode, inp = box && box.querySelector('input[data-moeda]'); if (!inp) return;
    var quer = b.dataset.m || (inp.dataset.cur === 'BRL' ? 'USD' : 'BRL'); if (quer === (inp.dataset.cur === 'BRL' ? 'BRL' : 'USD')) return;
    var brl = quer === 'BRL'; inp.dataset.cur = quer;
    b.parentNode.querySelectorAll('[data-moeda-bt]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.m === quer); });
    var pisca = inp.closest('label') || inp; pisca.classList.remove('moeda-trocou'); void pisca.offsetWidth; pisca.classList.add('moeda-trocou');
    conta('toque/moeda-' + (brl ? 'brl' : 'usd'));
    inp.dispatchEvent(new Event('input', { bubbles: true })); try { inp.focus(); } catch (x) {}
  }, true);
  // campos em US$: formata enquanto digita (1.000 / 100.000,50), mantendo o cursor no lugar
  function formatarUSD(v) {
    v = String(v || '').replace(/[^\d,]/g, '');
    var i = v.indexOf(','), inteiro = i < 0 ? v : v.slice(0, i), dec = i < 0 ? null : v.slice(i + 1).replace(/,/g, '').slice(0, 2);
    inteiro = inteiro.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (dec !== null && !inteiro) inteiro = '0';
    return inteiro + (dec !== null ? ',' + dec : '');
  }
  // 12/12 (Diego): campo de taxa em reais põe a vírgula sozinho. Digitar 600 vira 6,00; 5745 vira 5,745.
  // Só algarismos contam (ponto e vírgula digitados são ignorados); a parte inteira tem o tamanho da do dólar de agora.
  function intTaxa(v) { return v >= 10 ? String(Math.floor(v)).length : 1; }
  function formatarTaxa(v, ni, casas) {
    var d = String(v || '').replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, ni + casas);
    return d.length <= ni ? d : d.slice(0, ni) + ',' + d.slice(ni);
  }
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el || !el.hasAttribute || !el.hasAttribute('data-taxa')) return;
    var novo = formatarTaxa(el.value, +el.getAttribute('data-int') || 1, +el.getAttribute('data-taxa') || 3);
    if (novo !== el.value) { el.value = novo; try { el.setSelectionRange(novo.length, novo.length); } catch (x) {} }
  }, true);
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el || !el.hasAttribute || !el.hasAttribute('data-moeda')) return;
    var pos = el.selectionStart == null ? el.value.length : el.selectionStart;
    var val = el.value;
    // apagou só o ponto de milhar: apaga o algarismo antes dele
    if (e.inputType === 'deleteContentBackward' && el._usdAnt && el._usdAnt[pos] === '.' && val.length === el._usdAnt.length - 1 && pos > 0) { val = val.slice(0, pos - 1) + val.slice(pos); pos--; }
    var antes = val.slice(0, pos).replace(/[^\d,]/g, '').length, novo = formatarUSD(val), brlC = el.dataset.cur === 'BRL', lim = brlC ? 1e7 : limiteUSD(), lb = el.closest('label');
    var bruto = parseFloat(String(novo).replace(/\./g, '').replace(',', '.')) || 0;
    if (bruto > lim) { novo = F.num(lim, 0); antes = novo.replace(/[^\d,]/g, '').length; }
    var dica = lb && lb.nextElementSibling && lb.nextElementSibling.classList.contains('lim-dica') ? lb.nextElementSibling : null;
    if (bruto > lim && !dica && lb) { dica = document.createElement('p'); dica.className = 'lim-dica'; lb.insertAdjacentElement('afterend', dica); }
    if (dica) { if (bruto > lim) dica.textContent = brlC ? 'O limite do app é R$ 10 milhões.' : 'O limite do app é o equivalente a R$ 10 milhões: US$ ' + F.num(lim, 0) + ' hoje.'; else dica.remove(); }

    el._usdAnt = novo;
    if (novo === el.value) return;
    el.value = novo;
    var c = 0, k = 0; while (k < novo.length && c < antes) { if (/[\d,]/.test(novo[k])) c++; k++; }
    try { el.setSelectionRange(k, k); } catch (x) {}
  }, true);
  // 12/12 (Diego): valor em dólar vai no máximo até o equivalente a R$ 10 milhões, para o app não travar com valor absurdo
  function limiteUSD() { var c = cotAgora() || 6; return Math.floor(1e7 / c / 1000) * 1000; }
  function lerUSD(s, brl) {
    s = String(s || '').toLowerCase().replace(/us\$|\$|usd/g, '').trim();
    var mult = /milh/.test(s) ? 1e6 : /mil|k$/.test(s) ? 1e3 : 1;
    var n = parseFloat(s.replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    return n > 0 ? Math.min(Math.round(n * mult * 100) / 100, brl ? 1e7 : limiteUSD()) : 0;
  }
  // linha do balão do $pot: a conta do cliente em reais, comparada com ontem
  function linhaVoce(d) {
    var lv = linhaVencimento(); if (lv) return lv;
    var p = perfil(), c = d && d.cotacao;
    if (!p) return { html: 'Você paga ou recebe em dólar? <b>Me conta</b> e eu faço a conta em reais para você.', pergunta: true };
    if (p.lado === 'acompanha' || !p.valor || !c || c.valor == null) return null;
    var cl = contaDe(p, c.valor), ant = c.fechamentoAnterior, df = ant ? difDe(p, c.valor, ant) : null;
    var verbo = emBRL(p) ? (p.lado === 'recebe' ? 'valem' : 'compram') : p.lado === 'paga' ? 'custam' : 'valem';
    var h = 'Seus <b>' + esc(valorTxt(p)) + '</b> hoje ' + verbo + ' <b>' + cl.txt + '</b>';
    if (df && Math.abs(df.v) >= 1) h += ' <span class="' + df.cls + '">' + (df.v > 0 ? '+' : '−') + df.txt.replace(/ a (mais|menos)$/, '') + '</span> ' + refDia().sobre;
    return { html: h };
  }
  function folhaPerfil() {
    if (EM_WEB && window.SpotRoda) { conta('toque/meu-lado'); return telaInicial(true); }
    conta('toque/meu-lado');
    var p = perfil() || {}, c = estado.dados && estado.dados.cotacao;
    var LADOS = [
      { id: 'paga', t: 'Pago', s: 'Importo, pago fornecedor ou mando dinheiro para fora' },
      { id: 'recebe', t: 'Recebo', s: 'Exporto ou recebo do exterior' },
      { id: 'acompanha', t: 'Só acompanho', s: 'Quero ver o dólar, sem conta' }
    ];
    var f = abrirFolha('<h3>Qual é o seu lado no dólar?</h3><p class="folha-sub">Assim eu explico cada movimento pelo seu lado e faço a conta em reais. ' + notaGuarda() + '</p>' +
      '<div class="lados" role="radiogroup">' + LADOS.map(function (l) { return '<button type="button" role="radio" class="lado' + (p.lado === l.id ? ' on' : '') + '" aria-checked="' + (p.lado === l.id) + '" data-lado="' + l.id + '" data-ajuda="' + l.s + '"><b>' + l.t + '</b></button>'; }).join('') + '</div>' +
      '<p class="lado-ajuda">' + (p.lado ? LADOS.filter(function (l) { return l.id === p.lado; })[0].s : 'Escolha uma opção') + '</p>' +
      '<div class="lado-valor"' + (p.lado === 'acompanha' ? ' hidden' : '') + '><p class="folha-rot">Valor que costuma ' + (p.lado === 'recebe' ? 'receber' : 'pagar') + ' por vez</p>' +
      '<label class="campo-valor"><span>US$</span><input id="perfil-valor" inputmode="decimal" data-moeda placeholder="10.000" value="' + (p.valor ? F.num(p.valor, 0) : '') + '"></label>' +
      '<div class="atalhos-valor">' + [5000, 10000, 50000, 100000].map(function (v) { return '<button type="button" data-usd="' + v + '">' + usdCurto(v).replace('US$ ', '') + (c && c.valor ? '<small>R$ ' + F.mil(v * c.valor) + '</small>' : '') + '</button>'; }).join('') + '</div></div>' +
      '<button class="folha-ok" type="button" id="perfil-ok">Pronto</button>' + (perfil() ? '<button class="folha-leve" type="button" id="perfil-tirar">Apagar meu lado</button>' : '<button class="folha-leve" type="button" data-fechar>Agora não</button>'), true);
    var lado = p.lado || null;
    f.querySelectorAll('[data-lado]').forEach(function (b) {
      b.onclick = function () {
        lado = b.dataset.lado;
        f.querySelectorAll('[data-lado]').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
        f.querySelector('.lado-ajuda').textContent = b.dataset.ajuda;
        var lv = f.querySelector('.lado-valor'); lv.hidden = lado === 'acompanha';
        lv.querySelector('.folha-rot').textContent = 'Valor que costuma ' + (lado === 'recebe' ? 'receber' : 'pagar') + ' por vez';
      };
    });
    f.querySelectorAll('[data-usd]').forEach(function (b) { b.onclick = function () { $('#perfil-valor').value = F.num(+b.dataset.usd, 0); }; });
    $('#perfil-ok').onclick = function () {
      if (!lado) { f.querySelector('.lados').classList.add('chama'); setTimeout(function () { f.querySelector('.lados').classList.remove('chama'); }, 600); return; }
      var v = lado === 'acompanha' ? 0 : lerUSD($('#perfil-valor').value) || 10000;
      salvarPerfil({ lado: lado, valor: v, em: Date.now() });
      conta('perfil/' + lado);
      fecharFolha(); ultimaChave = null; render(estado.dados);
      var lv = linhaVoce(estado.dados);
      if (spot && lv) setTimeout(function () { spot.abrir(10); }, 320);
    };
    var tirar = $('#perfil-tirar'); if (tirar) tirar.onclick = function () { try { localStorage.removeItem('spot-perfil'); } catch (e) {} fecharFolha(); ultimaChave = null; render(estado.dados); };
  }

  // ---------- E eu com isso? ----------
  // Uma linha para quem paga e outra para quem recebe em dólar. Se a rotina mandar "paraVoce" no item, vale o texto dela;
  // nos dados da agenda sem esse campo, vale o texto padrão do tipo de dado. Sempre com "pode" e "tende a".
  var EFEITO_TIPO = {
    payroll: { paga: 'Emprego forte nos EUA tende a fortalecer o dólar. Se vier acima do esperado, sua conta em reais pode ficar mais cara.', recebe: 'Emprego forte nos EUA tende a fortalecer o dólar. Se vier acima do esperado, o que você recebe pode valer mais em reais.' },
    inflacao: { paga: 'Inflação alta nos EUA pode adiar o corte de juros por lá, o que tende a segurar o dólar alto. Sua conta pode encarecer.', recebe: 'Inflação alta nos EUA pode adiar o corte de juros por lá, o que tende a segurar o dólar alto. Bom para quem tem dólar a receber.' },
    'dados-eua': { paga: 'Dado forte nos EUA tende a puxar o dólar para cima. Dado fraco costuma aliviar a sua conta em reais.', recebe: 'Dado forte nos EUA tende a puxar o dólar para cima, o que ajuda quem recebe. Dado fraco pode reduzir o valor em reais.' },
    fed: { paga: 'Juro mais alto nos EUA atrai dinheiro para lá e o dólar tende a subir. Corte de juros costuma aliviar quem paga em dólar.', recebe: 'Juro mais alto nos EUA atrai dinheiro para lá e o dólar tende a subir. Corte de juros pode reduzir o que você recebe em reais.' },
    copom: { paga: 'Selic alta atrai capital para o Brasil, ou seja, o real tende a se fortalecer e o dólar pode cair. Isso tende a ajudar quem paga em dólar.', recebe: 'Selic alta atrai capital para o Brasil, ou seja, o real tende a se fortalecer e o dólar pode cair. Pode reduzir o que você recebe em reais.' },
    leilao: { paga: 'Quando o Banco Central oferta dólar, entra mais moeda no mercado e a cotação tende a ceder. Pode aliviar a sua conta.', recebe: 'Quando o Banco Central oferta dólar, entra mais moeda no mercado e a cotação tende a ceder. Pode reduzir o valor em reais.' },
    ptax: { paga: 'Fim de mês costuma ter disputa pela PTAX e o dólar pode oscilar mais até as 13h. Se fecha pela PTAX, vale acompanhar.', recebe: 'Fim de mês costuma ter disputa pela PTAX e o dólar pode oscilar mais até as 13h. Se recebe pela PTAX, vale acompanhar.' },
    'dado-br': { paga: 'Dado bom da economia brasileira tende a fortalecer o real e aliviar o dólar. Dado ruim pode encarecer a sua conta.', recebe: 'Dado bom da economia brasileira tende a fortalecer o real e o dólar pode cair. Dado ruim pode favorecer quem recebe.' }
  };
  function efeito(item) {
    var pv = item && item.paraVoce;
    if (pv && (pv.paga || pv.recebe)) return pv;
    return item && EFEITO_TIPO[item.tipo] || null;
  }
  function eEuHTML(item, chave) {
    var ef = efeito(item); if (!ef) return '';
    var p = perfil(), aberto = estado.eEu === chave, lados = [], sl = ladosDaPessoa(), nenhum = !sl.paga && !sl.recebe;
    if (nenhum || sl.paga) if (ef.paga) lados.push({ t: sl.recebe ? 'No que você paga em dólar' : 'Se você paga em dólar', x: ef.paga, seu: !!sl.paga });
    if (nenhum || sl.recebe) if (ef.recebe) lados.push({ t: sl.paga ? 'No que você recebe em dólar' : 'Se você recebe em dólar', x: ef.recebe, seu: !!sl.recebe });
    return '<span class="eeu-bt' + (aberto ? ' on' : '') + '" role="button" tabindex="0" aria-expanded="' + aberto + '" data-eeu="' + esc(chave) + '">' + IC_EEU + 'E eu com isso?</span>' +
      (aberto ? '<div class="eeu">' + lados.map(function (l) { return '<p><b>' + l.t + '</b>' + esc(l.x) + '</p>'; }).join('') +
        (!p ? '<span class="eeu-lado" role="button" tabindex="0" data-meu-lado>Me diga o seu lado e eu mostro só o que importa para você</span>' : '') + '</div>' : '');
  }
  var IC_EEU = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6"/></svg>';
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-eeu]');
    if (b) {
      e.stopPropagation(); e.preventDefault(); var k = b.dataset.eeu; estado.eEu = estado.eEu === k ? null : k; if (estado.eEu) conta('toque/e-eu-com-isso');
      // 07/12 (Diego): a tela não pode pular para o topo. Guarda onde o botão estava e devolve a rolagem para
      // o mesmo ponto depois de redesenhar (o Safari do iPhone não segura a rolagem sozinho ao trocar a lista).
      var rol = $('#rolagem'), y0 = b.getBoundingClientRect().top, s0 = rol ? rol.scrollTop : 0, pane = b.closest('.pane');
      try { b.blur(); } catch (er) {}
      var segurar = function () {
        if (!rol) return; var nb = pane && pane.querySelector('[data-eeu="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]');
        rol.scrollTop = nb ? rol.scrollTop + (nb.getBoundingClientRect().top - y0) : s0;
      };
      renderMexeu(estado.dados); if (k.indexOf('ag-') === 0) renderVem(estado.dados);
      segurar(); requestAnimationFrame(segurar); setTimeout(segurar, 80); reposicionar(160);
      return;
    }
    if (e.target.closest('[data-meu-lado]')) { e.stopPropagation(); folhaPerfil(); }
    if (e.target.closest('[data-calc]')) { e.stopPropagation(); fecharFolha(); setTimeout(folhaCalc, 260); }
  }, true);

  // ---------- Toque e explico (glossário) ----------
  // Na primeira vez que um termo aparece em cada texto, ele fica sublinhado. Tocar abre a explicação do $pot.
  var GLOSSARIO = [
    { k: 'PTAX', re: /\bPtax\b/i, x: 'É a taxa oficial do dólar, calculada pelo Banco Central com a média de quatro consultas aos bancos entre 10h e 13h. Muitos contratos, faturas e impostos usam a PTAX como referência.' },
    { k: 'Spread', re: /\bspread\b/i, x: 'É a diferença entre o preço do dólar no mercado e o preço que você paga ou recebe no banco ou na corretora. Quanto menor o spread, mais dinheiro fica com você.' },
    { k: 'Dólar à vista', re: /\bd[óo]lar à vista\b/i, x: 'É o dólar negociado entre os bancos para entrega em até dois dias úteis. É a referência para as operações de câmbio do dia.' },
    { k: 'Dólar futuro', re: /\bd[óo]lar futuro\b/i, x: 'É o contrato de dólar negociado na B3 para uma data à frente. Abre antes do à vista e costuma mostrar o humor do mercado logo cedo.' },
    { k: 'Hedge', re: /\bhedge\b/i, x: 'É a proteção contra a variação do dólar. Serve para reduzir o efeito da variação do dólar sobre uma conta futura. Fale com a Mesa para assessorar você na sua operação.' },
    { k: 'Liquidação', re: /\bliquida[çc][ãa]o\b/i, x: 'É o dia em que o dinheiro troca de mãos de fato.' },
    { k: 'Payroll', re: /\bpayroll\b/i, x: 'É o relatório mensal de emprego dos EUA, que sai em geral na primeira sexta do mês. Mexe com a expectativa de juros por lá e, por isso, com o dólar no mundo todo.' },
    { k: 'Copom', re: /\bCopom\b/i, x: 'É o comitê do Banco Central que decide a Selic, a taxa básica de juros do Brasil. Reúne-se a cada 45 dias, mais ou menos.' },
    { k: 'Selic', re: /\bSelic\b/i, x: 'É a taxa básica de juros do Brasil. Juro alto aqui atrai capital estrangeiro, o que tende a fortalecer o real, ou seja, o dólar pode cair.' },
    { k: 'Fed', re: /\bFed\b/, x: 'É o Banco Central dos EUA. Quem decide os juros lá é o FOMC, o comitê do Fed, como o Copom faz com a Selic no Brasil. Quando os juros americanos mudam, o dinheiro do mundo muda de lugar e o dólar sente.' },
    { k: 'DXY', re: /\bDXY\b/, x: 'É o índice que mede a força do dólar contra seis moedas fortes, como euro e iene. DXY subindo quer dizer dólar forte no mundo.' },
    { k: 'EWZ', re: /\bEWZ\b/, x: 'É um fundo negociado em Nova York que reúne ações brasileiras. De madrugada, mostra como o investidor de fora está olhando para o Brasil.' },
    { k: 'Swap cambial', re: /\bswaps?( cambia(l|is))?\b/i, x: 'É um contrato que o Banco Central oferta em leilão para dar proteção contra a alta do dólar sem vender as reservas. Costuma acalmar a cotação.' },
    { k: 'Leilão de linha', re: /\bleil[ãa]o de linha\b/i, x: 'É quando o Banco Central vende dólar das reservas com compromisso de recomprar depois. Aumenta a oferta de dólar e tende a segurar a cotação.' },
    { k: 'IOF', re: /\bIOF\b/, x: 'É o imposto federal cobrado sobre operações de câmbio. A alíquota muda conforme o tipo de operação, por isso vale conferir antes de fechar.' }
  ];
  // marca a primeira vez de cada termo, só no texto (nunca dentro de tag ou link)
  function glossar(html) {
    if (!html) return html;
    var usados = {};
    return String(html).split(/(<a\b[\s\S]*?<\/a>|<[^>]+>)/).map(function (parte) {
      if (!parte || parte.charAt(0) === '<') return parte;
      GLOSSARIO.forEach(function (g, i) {
        if (usados[i]) return;
        parte = parte.replace(g.re, function (m) { usados[i] = true; return '\u0001' + i + '\u0002' + m + '\u0003'; });
      });
      return parte.replace(/\u0001(\d+)\u0002([^\u0003]*)\u0003/g, '<span class="termo" role="button" tabindex="0" data-termo="$1">$2</span>');
    }).join('');
  }
  function folhaTermo(i) {
    var g = GLOSSARIO[i]; if (!g) return;
    conta('termo/' + g.k.toLowerCase());
    abrirFolha('<div class="termo-cab"><span class="termo-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('tm' + i + '-') : '') + '</span><div><small>O $pot explica</small><h3>' + esc(g.k) + '</h3></div></div><p class="termo-txt">' + esc(g.x) + '</p>' +
      '<button class="folha-ok" type="button" data-fechar>Entendi</button>', true);
    var sv = document.querySelector('#folha .termo-spot svg');
    if (sv && spot && spot.decisao()) try { SpotDesenho.aplicar(sv, 'tm' + i + '-', spot.decisao()); } catch (e) {}
  }
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-termo]'); if (t) { e.stopPropagation(); e.preventDefault(); folhaTermo(+t.dataset.termo); } }, true);
  document.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; var t = e.target.closest && e.target.closest('[data-termo],[data-eeu],[data-meu-lado]'); if (t) t.click(); });

  // ---------- Quanto fica em reais (calculadora) e pedido de cotação no WhatsApp da Mesa ----------
  // Regras de custo do Diego (04/12): importação e exportação sem IR e sem IOF; investimentos só IOF 1,1%;
  // outros pagamentos IOF 3,5% e IR analisado caso a caso. Sem spread: simula com o preço de mercado do momento.
  var WA_MESA = '5527981145854';
  var TIPOS_CALC = [
    { id: 'importacao', t: 'Importação', paga: true, iof: 0 },
    { id: 'exportacao', t: 'Exportação', paga: false, iof: 0 },
    { id: 'investimento', t: 'Investimento', paga: true, iof: 1.1 },
    { id: 'outros', t: 'Outros pagamentos', paga: true, iof: 3.5, ir: true }
  ];
  function linkWhats(txt) { return 'https://wa.me/' + WA_MESA + '?text=' + encodeURIComponent(txt); }
  function folhaCalc() {
    conta('toque/calculadora');
    var c = estado.dados && estado.dados.cotacao, cot = c && c.valor, p = perfil() || {};
    var calc = { tipo: p.lado === 'recebe' ? 'exportacao' : quemSou() === 'pessoa' ? 'outros' : 'importacao', valor: p.valor || 10000, moeda: p.valor && p.moeda === 'BRL' ? 'BRL' : undefined };
    try { var g = JSON.parse(localStorage.getItem('spot-calc')); if (g && g.tipo) calc = g; } catch (e) {}
    var f = abrirFolha('<h3>Quanto fica em reais</h3><p class="folha-sub">Simulação com o preço de mercado' + (c && c.observadoEm ? ' das ' + horaDe(c.observadoEm) : '') + ': <b class="nw">R$ ' + (cot ? F.num(cot, 4) : '…') + '</b>.</p>' +
      '<div class="calc-tipos" role="radiogroup">' + TIPOS_CALC.map(function (t) { return '<button type="button" role="radio" data-tipo="' + t.id + '">' + t.t + '</button>'; }).join('') + '</div>' +
      '<label class="campo-valor">' + btMoeda(calc.moeda) + '<input id="calc-valor" inputmode="decimal" data-moeda data-cur="' + (calc.moeda === 'BRL' ? 'BRL' : 'USD') + '" value="' + F.num(calc.valor, calc.valor % 1 ? 2 : 0) + '"></label>' +
      '<div class="calc-res" id="calc-res"></div>' +
      '<button class="folha-leve calc-anotar" type="button" id="calc-anotar">Anotar como conta</button>' +
      '<a class="folha-ok folha-wa" id="calc-wa" href="#" target="_blank" rel="noopener"><svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 20.4l1.3-4.3A8.6 8.6 0 1 1 8.1 19.3z" fill="#25D366"/><path fill="#fff" d="M9.2 8.6c.2-.5.5-.5.8-.5h.4c.2 0 .3.1.4.3l.6 1.5c.1.2 0 .4-.1.5l-.4.5c-.1.1-.1.3 0 .4.6 1 1.4 1.7 2.4 2.2.2.1.3.1.4 0l.5-.6c.1-.2.3-.2.5-.1l1.5.7c.2.1.3.2.3.4 0 .5-.2 1.1-.7 1.4-.5.3-1.3.5-2.6 0-2.1-.8-3.6-2.4-4.3-4-.4-.9-.3-1.7-.1-2.2z"/></svg>Pedir orientação à Mesa</a>', true);
    function conta2() {
      var t = TIPOS_CALC.filter(function (x) { return x.id === calc.tipo; })[0];
      f.querySelectorAll('[data-tipo]').forEach(function (b) { var on = b.dataset.tipo === calc.tipo; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      // 12/12 (Diego): o valor pode ser em reais; aí a conta mostra quantos dólares ele compra (ou equivale)
      var h3 = f.querySelector('h3'); if (h3) h3.textContent = calc.moeda === 'BRL' ? 'Quanto fica em dólar' : 'Quanto fica em reais';
      var brl = calc.moeda === 'BRL', v = calc.valor, usdV = brl && cot ? v / (cot * (t.paga ? 1 + t.iof / 100 : 1 - t.iof / 100)) : v;
      var base = cot ? usdV * cot : null, iof = base != null ? base * t.iof / 100 : null;
      var linhas = [];
      if (base != null) {
        linhas.push([telaUSD('US$ ') + F.num(usdV, brl ? 0 : v % 1 ? 2 : 0) + ' a R$ ' + F.num(cot, 4), 'R$ ' + F.num(base, 2)]);
        linhas.push(['IOF' + (t.iof ? ' de ' + F.num(t.iof, t.iof % 1 ? 1 : 0) + '%' : ''), t.iof ? 'R$ ' + F.num(iof, 2) : 'Não incide']);
        linhas.push(['IR', t.ir ? 'Analisado caso a caso' : 'Não incide']);
      }
      var total = base != null ? base + (t.paga ? iof : -iof) : null;
      $('#calc-res').innerHTML = base == null ? '<p class="folha-sub">Cotação indisponível agora.</p>' :
        '<dl>' + linhas.map(function (l) { return '<div><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>'; }).join('') + '</dl>' +
        (brl ? '<div class="calc-total"><span>' + (t.paga ? 'Você compra' : 'Em dólar') + '</span><b>' + telaUSD('US$ ') + F.num(usdV, 0) + '</b></div>'
          : '<div class="calc-total"><span>' + (t.paga ? 'Você paga' : 'Você recebe') + '</span><b>R$ ' + F.num(total, 2) + '</b></div>');
      var msg = 'Olá, Diego! Vim pelo $pot e quero orientação sobre uma operação.\n' + t.t + ': ' + (brl ? 'R$ ' + F.num(v, 0) : 'US$ ' + F.num(v, v % 1 ? 2 : 0)) + '.' + (cot ? '\nSimulei no app com o dólar a R$ ' + F.num(cot, 4) + '.' : '');
      $('#calc-wa').href = linkWhats(msg);
      // 09/12 (Diego): o valor digitado aqui também vale para as contas do app (topo, Na sua mesa), se for o mais recente
      try { var ant = JSON.parse(localStorage.getItem('spot-calc') || 'null'); if (calc.mexeu && (!ant || ant.valor !== calc.valor || ant.tipo !== calc.tipo || ant.moeda !== calc.moeda)) { calc.em = Date.now(); calc.cotAnotada = cot || null; } delete calc.mexeu; } catch (e) {}
      try { localStorage.setItem('spot-calc', JSON.stringify(calc)); } catch (e) {}
      clearTimeout(folhaCalc.t); folhaCalc.t = setTimeout(function () { if (estado.dados && document.querySelector('.ct-topo') && document.querySelector('.ct-topo').outerHTML !== contaTopo(estado.dados)) { ultimaChave = null; render(estado.dados); } if (conversa && estado.dados) { try { conversa.trocar(CONVERSA.roteiro(ctxConversa(estado.dados, {})).filter(function (l) { return l.id === 'lado'; })[0]); } catch (e) { console.warn('trocar', e); } } }, 700);
    }
    f.querySelectorAll('[data-tipo]').forEach(function (b) { b.onclick = function () { calc.tipo = b.dataset.tipo; calc.mexeu = 1; conta2(); }; });
    $('#calc-valor').addEventListener('input', function () { var b = this.dataset.cur === 'BRL'; if (b) calc.moeda = 'BRL'; else delete calc.moeda; calc.valor = lerUSD(this.value, b) || 0; calc.mexeu = 1; conta2(); });
    $('#calc-wa').addEventListener('click', function () { conta('toque/pedir-cotacao/' + calc.tipo); });
    // 17/12 (Diego): a simulação vira uma conta de verdade, com data, no Meu dólar (abre a Nova conta já preenchida)
    $('#calc-anotar').addEventListener('click', function () {
      var t = TIPOS_CALC.filter(function (x) { return x.id === calc.tipo; })[0] || TIPOS_CALC[0];
      if (!calc.valor) return $('#calc-valor').focus();
      conta('meu-dolar/anotar-da-conta');
      meuDolar.pre = { tipo: t.paga ? 'pagar' : 'receber', valor: calc.valor, moeda: calc.moeda === 'BRL' ? 'BRL' : undefined };
      fecharFolha(); setTimeout(function () { meuDolar.aba = 'venc'; meuDolar.form = 'venc'; meuDolar.abrir = null; folhaMeuDolar('venc'); }, 260);
    });
    conta2();
  }

  // ---------- Fase 2 (04/12): Meu dólar, com vencimentos, cenários e operações. Tudo só neste aparelho. ----------
  function lerLista(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function gravarLista(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} if (k === 'spot-vencs') try { avisosDeVencimento(true); } catch (x) {} }
  // 19/12 (Diego: "deve avisar e o usuário receber aquele push de aviso"): no dia em que a conta vence, às 9h, o iPhone
  // avisa pelo mesmo aviso do relógio da checklist (ponte "lembrete"). Conta apagada ou com a data mudada: o aviso antigo sai.
  // Ao abrir o app, só remarca se a pessoa já liberou os avisos (para não pedir permissão de surpresa); ao salvar uma conta, marca.
  function avisosDeVencimento(salvou) {
    var N = window.SpotNativo; if (!N || !N.pedir) return;
    if (!salvou && !(window.SpotAvisos && SpotAvisos.ligado && SpotAvisos.ligado())) return;
    var hoje = hojeBR(), feitos = {}, antes = {}, cal = avisosVenc();
    try { antes = JSON.parse(localStorage.getItem('spot-venc-push') || '{}') || {}; } catch (e) {}
    lerLista('spot-vencs').forEach(function (v) {
      if (!v || !v.id || !v.data || !v.valor || v.data < hoje || (AG3 && v.fim)) return;
      if ((cal[v.id] || {}).calar) return; // a pessoa tocou em "Não quero este aviso"
      var id = 'venc-' + v.id, chave = v.data + '|' + v.valor + '|' + (v.tipo || ''), tp = tipoFluxo(v);
      feitos[id] = chave; if (antes[id] === chave) return;
      N.pedir('lembrete', { lembrete: id, dia: v.data, hora: 9, titulo: 'Mesa de Câmbio • $pot avisa',
        // o mesmo texto do aviso que aparece dentro do app no dia ("Seu pagamento vence hoje")
        texto: (tp === 'viagem' ? 'Sua viagem é hoje' : tp === 'receber' ? 'Seu recebimento vence hoje' : 'Seu pagamento vence hoje') + ': ' + nomeFluxo(v) + ', de ' + valorTxt(v) + '. Depois, anote a próxima conta no seu objetivo.' }).catch(function () {});
    });
    Object.keys(antes).forEach(function (id) { if (!feitos[id] && antes[id].slice(0, 10) >= hoje) N.pedir('lembrete-tirar', { lembrete: id }).catch(function () {}); });
    try { localStorage.setItem('spot-venc-push', JSON.stringify(feitos)); } catch (e) {}
  }
  function hojeBR() { return F.dataISO(new Date().toISOString()); }
  function diasAte(data) { return Math.round((new Date(data + 'T12:00:00-03:00') - new Date(hojeBR() + 'T12:00:00-03:00')) / 864e5); }
  function dataBR(data) { var p = data.split('-'); return p[2] + '/' + p[1]; }
  function quandoTxt(n) { return n === 0 ? 'vence hoje' : n === 1 ? 'vence amanhã' : n > 1 ? 'vence em ' + n + ' dias' : 'venceu há ' + (-n) + (n === -1 ? ' dia' : ' dias'); }
  // 21/12 (Diego: "se ele muda, muda tudo, e o antigo talvez fica no histórico; o sistema para de acompanhar o antigo"): o objetivo
  // encerrado ganha a marca "fim". Ele continua em spot-vencs (vai junto na conta), mas daqui para a frente nada o acompanha
  function vencs() { return lerLista('spot-vencs').filter(function (v) { return !AG3 || !v || !v.fim; }).sort(function (a, b) { return a.data < b.data ? -1 : 1; }); }
  function cotAgora() { var c = estado.dados && estado.dados.cotacao; return c && c.valor != null ? c.valor : null; }
  function reais(v) { return 'R$ ' + F.num(Math.abs(v), 0); }
  // 11/12 (Diego): cada fluxo é um só, com tipo, valor e data juntos. Viagem conta como compra de dólar (lado de quem paga).
  var TIPOS_FLUXO = {
    pagar: { t: 'Pagar ou enviar', nome: 'Pagamento', lado: 'paga' },
    receber: { t: 'Receber', nome: 'Recebimento', lado: 'recebe' },
    viagem: { t: 'Viagem', nome: 'Viagem', lado: 'paga' }
  };
  function tipoFluxo(v) { return v.tipo && TIPOS_FLUXO[v.tipo] ? v.tipo : v.lado === 'recebe' ? 'receber' : 'pagar'; }
  function nomeFluxo(v) { return v.desc || TIPOS_FLUXO[tipoFluxo(v)].nome; }
  function prazoFluxo(v, n) { return tipoFluxo(v) === 'viagem' ? (n === 0 ? 'viaja hoje' : n === 1 ? 'viaja amanhã' : n > 1 ? 'viaja em ' + n + ' dias' : 'viajou há ' + (-n) + (n === -1 ? ' dia' : ' dias')) : quandoTxt(n); }
  // 11/12 (Diego): cor pelo bolso de quem anotou. Quem recebe ganha com o dólar subindo (verde); quem paga ou viaja, o contrário.
  // 12/12 (revisão): conta anotada em reais é fixa em reais; o que muda é quantos dólares ela compra ou vale.
  // Aí mais dólares é verde e menos dólares é vermelho, dos dois lados (antes o lado Recebo mostrava "−US$" em verde).
  function corBolso(x, dif) {
    if (x && typeof x === 'object' && emBRL(x)) return dif < 0 ? 'bom' : 'ruim';
    var lado = x && typeof x === 'object' ? x.lado : x;
    return (dif > 0) === (lado === 'recebe') ? 'bom' : 'ruim';
  }
  // 12/12 (revisão): os lados de quem anotou contas dos dois lados (paga e recebe). O perfil diz um lado; as contas
  // de Meu dólar podem dizer o outro. Tudo que fala "pelo seu lado" olha os dois.
  function ladosDaPessoa() {
    var s = {}, p = perfil();
    if (AG3) { var ca = contaDoTopo(), la = ca && ca.lado || p && p.lado; if (la === 'paga' || la === 'recebe') s[la] = 1; return s; } // um lado só
    if (p && (p.lado === 'paga' || p.lado === 'recebe')) s[p.lado] = 1;
    vencs().forEach(function (v) { if (v.data && diasAte(v.data) >= 0 && (v.lado === 'paga' || v.lado === 'recebe')) s[v.lado] = 1; });
    return s;
  }
  function ambosLados() { var s = ladosDaPessoa(); return !!(s.paga && s.recebe); }
  function rotuloLado() {
    var p = perfil(), s = ladosDaPessoa();
    if (s.paga && s.recebe) return 'Pago e recebo';
    if (p && p.lado !== 'acompanha') return p.lado === 'recebe' ? 'Recebo em dólar' : 'Pago em dólar';
    if (s.paga) return 'Pago em dólar'; if (s.recebe) return 'Recebo em dólar';
    return p ? 'Só acompanho' : 'Escolher meu lado';
  }
  // totais por lado sem misturar moedas: em dólar soma dólar, em reais soma reais; misturado, soma o valor de hoje em reais
  function totaisLado(lista, cot) {
    var t = {}; lista.forEach(function (x) { var k = x.lado === 'recebe' ? 'recebe' : 'paga'; t[k] = t[k] || { n: 0, usd: 0, brl: 0 }; t[k].n++; if (emBRL(x)) t[k].brl += x.valor; else t[k].usd += x.valor; });
    return ['paga', 'recebe'].filter(function (k) { return t[k]; }).map(function (k) {
      var o = t[k], rot = k === 'recebe' ? 'A receber' : 'A pagar', val, hoje = '';
      if (o.usd && !o.brl) { val = usdCurto(o.usd); if (cot != null) hoje = 'hoje ' + reais(o.usd * cot); }
      else if (o.brl && !o.usd) { val = brlCurto(o.brl); if (cot != null) hoje = 'hoje ' + (k === 'recebe' ? 'valem ' : 'compram ') + usdCurto(o.brl / cot); }
      else if (cot != null) { val = brlCurto(o.usd * cot + o.brl); hoje = 'hoje, tudo em reais'; }
      else val = usdCurto(o.usd) + ' + ' + brlCurto(o.brl);
      return { lado: k, n: o.n, rot: rot, val: val, hoje: hoje };
    });
  }
  // mensagem pronta do WhatsApp para uma conta anotada, igual em todo o app
  function msgFluxo(v) {
    var tp = tipoFluxo(v);
    return 'Olá, Diego! Vim pelo $pot. Tenho ' + (tp === 'viagem' ? 'uma viagem com ' : tp === 'receber' ? 'um recebimento de ' : 'um pagamento de ') + (emBRL(v) ? 'R$ ' : 'US$ ') + F.num(v.valor, 0) +
      (v.data ? ' em ' + dataBR(v.data) : '') + (v.desc ? ' (' + v.desc + ')' : '') + ' e quero falar sobre a minha operação.';
  }
  // linha do balão quando há vencimento anotado: o mais próximo que ainda não passou
  function linhaVencimento() {
    var cot = cotAgora(), v = vencs().filter(function (x) { return diasAte(x.data) >= 0; })[0];
    if (!v || cot == null) return null;
    var n = diasAte(v.data), cv = contaDe(v, cot), dfv = v.cotAnotada ? difDe(v, cot, v.cotAnotada) : null, dif = dfv ? dfv.v : null;
    // curto, para o balão não crescer: nome e prazo numa linha, valor de hoje e mudança desde que anotou na outra
    var h = '<b>' + esc(nomeFluxo(v)) + '</b> · ' + esc(valorTxt(v)) + ' ' + prazoFluxo(v, n) + '<br>Hoje ' + cv.verbo1 + ' <b>' + cv.txt + '</b>';
    if (dif != null && Math.abs(dif) >= 1) h += ' <span class="' + corBolso(v, dfv.dolar) + '">' + (dif > 0 ? '+' : '−') + dfv.txt.replace(/ a (mais|menos)$/, '') + '</span> desde que anotou';
    return { html: h };
  }
  function cenariosHTML(x) {
    var cot = cotAgora(), valor = x.valor, lado = x.lado, brl = emBRL(x); if (cot == null) return '';
    return '<div class="cen"><p class="cen-t">E se o dólar andar até lá</p><div class="cen-g">' + [-5, -3, -1, 1, 3, 5].map(function (p) {
      var dif = brl ? valor / (cot * (1 + p / 100)) - valor / cot : valor * cot * p / 100;
      return '<div class="' + corBolso(x, p) + '"><small>' + (p > 0 ? '+' : '−') + Math.abs(p) + '%</small><b>' + F.num(cot * (1 + p / 100), 3) + '</b><span>' + (dif > 0 ? '+' : '−') + (brl ? 'US$ ' : '') + F.mil(Math.abs(dif)).replace(' mil', 'k') + '</span></div>';
    }).join('') + '</div><p class="cen-n">' + (brl ? (lado === 'recebe' ? 'Quanto os seus reais mudam em dólar.' : 'Quantos dólares os seus reais compram a mais ou a menos.') : lado === 'recebe' ? 'Quanto o que você recebe muda em reais.' : 'Quanto a sua conta muda em reais.') + ' Não é previsão: mostra o tamanho do risco.</p></div>';
  }
  function ops() { return lerLista('spot-ops').sort(function (a, b) { return a.data < b.data ? 1 : -1; }); }
  function resumoOps() {
    var cot = cotAgora(), o = ops(), out = [];
    ['compra', 'venda'].forEach(function (t) {
      var l = o.filter(function (x) { return x.tipo === t; }); if (!l.length) return;
      var us = l.reduce(function (s, x) { return s + x.valor; }, 0), rs = l.reduce(function (s, x) { return s + x.valor * x.taxa; }, 0), pm = rs / us;
      var txt = '<div class="ops-res"><small>' + (t === 'compra' ? 'Você comprou' : 'Você vendeu') + ' ' + esc(usdCurto(us)) + ' em ' + l.length + (l.length === 1 ? ' operação' : ' operações') + '</small><b>Preço médio R$ ' + F.num(pm, 4) + '</b>';
      if (cot != null) { var d = (cot / pm - 1) * 100; txt += '<span>Dólar agora R$ ' + F.num(cot, 4) + ', <i class="' + (d > 0 ? 'up' : 'dn') + '">' + F.pct(Math.abs(d)) + (d > 0 ? ' acima' : ' abaixo') + '</i> do seu preço médio.</span>'; }
      out.push(txt + '</div>');
    });
    return out.join('');
  }
  var meuDolar = { aba: 'venc', abrir: null, form: null, editar: null, confirmar: null };
  var I_LIXO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
  function folhaMeuDolar(aba, editar) {
    conta('toque/meu-dolar');
    if (aba) meuDolar.aba = aba;
    meuDolar.editar = editar || null; meuDolar.confirmar = null;
    if (meuDolar.depoisId && meuDolar.depoisId !== meuDolar.soProx) { meuDolar.depois = null; meuDolar.depoisId = null; }
    meuDolar.so = meuDolar.soProx || null; meuDolar.soProx = null; meuDolar.voltar = false;
    var f = abrirFolha('<div id="md"></div>', true);
    desenharMeuDolar(f);
    if (editar) setTimeout(function () { var i = $('#md #f-data'); if (i) i.focus(); }, 300); // 13/12: veio de "Pôr a data"
  }
  function desenharMeuDolar(f) {
    var p = perfil(), cot = cotAgora();
    // 16/12 (Diego): vinda da seta da conta na aba Meu dólar, a folha mostra só aquela conta (anotado com, cenários,
    // editar e excluir), sem repetir título, lado, lista, "+ Anotar" e o aviso que a aba já mostra
    var so = AG2 && meuDolar.so ? vencs().filter(function (x) { return x.id === meuDolar.so; })[0] : null;
    // o valor da tela de entrada, ainda sem data, também abre a Sua conta (com o aviso de que falta a data)
    if (!so && AG2 && meuDolar.so === 'perfil' && !vencs().length && p && p.valor && p.lado !== 'acompanha') so = { id: 'perfil', lado: p.lado, tipo: p.objetivo === 'viagem' ? 'viagem' : null, valor: p.valor, moeda: p.moeda, data: '', cotAnotada: p.cotAnotada, em: p.em };
    if (!so) meuDolar.so = null;
    // 17/12 (Diego): o $pot pequeno, em movimento, no topo da Sua conta (como no alto do Meu dólar)
    if (!so) meuDolar.voltar = false;
    var h = so ? (meuDolar.voltar ? '<button type="button" class="md-voltar" data-md-voltar>' + SETA_E + 'Todas as contas</button>' : '') + '<div class="md-cab md-so"><h3>' + (AG3 ? 'Meu objetivo' : 'Sua conta') + '</h3>' + (window.SpotDesenho ? '<div class="md-spot" aria-hidden="true">' + SpotDesenho.svg('md-') + '</div>' : '') + '</div>' : '<div class="md-cab"><h3>' + esc(titMeu()) + '</h3><button type="button" class="md-lado" data-meu-lado>' + rotuloLado() + '</button></div>' +
      (so ? '' : '<p class="folha-sub md-sub">Cada conta com o valor e a data. O $pot mostra quanto ela vale hoje.</p>');
    // 04/12 (Diego): sem "Operações fechadas", porque o app não executa operação
    meuDolar.aba = 'venc';
    if (meuDolar.aba === 'venc') {
      var vs = vencs();
      // o valor que a pessoa deu na tela de entrada ainda sem data aparece como o primeiro fluxo, esperando a data
      var semData = !vs.length && p && p.valor && p.lado !== 'acompanha' ? { id: 'perfil', lado: p.lado, tipo: p.objetivo === 'viagem' ? 'viagem' : null, valor: p.valor, moeda: p.moeda, data: '', cotAnotada: p.cotAnotada } : null;
      var lista = so ? [so] : semData ? [semData] : vs;
      var formHTML = function (v) {
        // 17/12 (Diego): "Anotar como conta" no Fazer a conta abre esta folha já com o tipo, o valor e a moeda da simulação
        var pr = !v && meuDolar.pre, vv = v || pr || null;
        var tp = v ? tipoFluxo(v) : pr ? pr.tipo : (p && p.objetivo === 'viagem' ? 'viagem' : p && p.lado === 'recebe' ? 'receber' : 'pagar');
        // 13/12 (Diego): o formulário diz o que está fazendo (nova conta ou editar), para não parecer que mexe na de cima
        return '<div class="md-form' + (v ? '' : ' md-nova') + '">' + (v ? '<p class="md-form-t">' + (v.data ? 'Editar conta' : 'Pôr a data desta conta') + '</p>' : '<p class="md-form-t">' + (AG3 ? 'Novo objetivo' : 'Nova conta') + '</p><p class="md-form-s">' + (!AG3 ? 'Outro pagamento, recebimento ou viagem. Fica separado do que já está anotado.' : vs.length ? 'O app acompanha um objetivo por vez. Este entra no lugar de <b>' + esc(resumoConta(vs[0])) + '</b>, que vai para o histórico' + (alertas().length ? ' com o alerta de taxa' : '') + '.' : 'Um pagamento, um recebimento ou uma viagem.') + '</p>') +
          '<div class="md-seg md-seg3">' + Object.keys(TIPOS_FLUXO).map(function (k) { return '<button type="button" data-f-tipo="' + k + '"' + (k === tp ? ' class="on"' : '') + '>' + TIPOS_FLUXO[k].t + '</button>'; }).join('') + '</div>' +
          '<div class="md-duas"><label class="campo"><span>Valor em ' + btMoeda(vv && vv.moeda) + '</span><input id="f-valor" inputmode="decimal" data-moeda data-cur="' + (vv && vv.moeda === 'BRL' ? 'BRL' : 'USD') + '" placeholder="50.000" value="' + (vv && vv.valor ? F.num(vv.valor, vv.valor % 1 ? 2 : 0) : '') + '"></label>' +
          '<label class="campo"><span>Data</span><input id="f-data" type="date" value="' + (v && v.data ? v.data : '') + '"' + (v && v.data && v.data < hojeBR() ? '' : ' min="' + hojeBR() + '"') + '></label></div>' +
          '<label class="campo"><span>Nome (opcional)</span><input id="f-desc" maxlength="40" placeholder="Ex.: Fornecedor China" value="' + esc(v && v.desc || '') + '"></label>' +
          '<div class="md-duas md-bts"><button class="folha-leve" type="button" data-md-form="">Cancelar</button><button class="folha-ok" type="button" id="f-ok" data-id="' + (v ? v.id : '') + '">' + (v ? 'Salvar' : 'Anotar') + '</button></div></div>';
      };
      // total por lado quando há mais de um fluxo: os valores se somam
      // 12/12 (revisão): o total só aparece quando soma alguma coisa (duas contas ou mais do mesmo lado),
      // e cada lado na moeda em que foi anotado (antes R$ 2 milhões virava "US$ 347,8 mil · hoje R$ 2.000.000")
      var tl = totaisLado(vs.filter(function (x) { return diasAte(x.data) >= 0; }), cot);
      if (!so && tl.some(function (c) { return c.n > 1; })) h += '<div class="md-total">' + tl.map(function (c) { return '<div><small>' + c.rot + (c.n > 1 ? ' (' + c.n + ')' : '') + '</small><b>' + esc(c.val) + '</b>' + (c.hoje ? '<span>· ' + c.hoje + '</span>' : '') + '</div>'; }).join('') + '</div>';
      h += lista.length ? '<ul class="md-lista">' + lista.map(function (v) {
        if (meuDolar.editar === v.id) return '<li class="md-item on">' + formHTML(v) + '</li>';
        var n = v.data ? diasAte(v.data) : null, ab = meuDolar.abrir === v.id, dfm = cot != null && v.cotAnotada ? difDe(v, cot, v.cotAnotada) : null, dif = dfm ? dfm.v : null;
        // 17/12 (Diego, TestFlight): "Sua conta" sem hierarquia (não dava para saber o que é a conta e o que é taxa) e com
        // a data fora do padrão aprovado. Agora: folhinha (mês, dia, dia da semana) + nome e prazo; depois cada número com
        // o seu rótulo em cima, lado a lado: o valor da conta | em reais hoje; o dólar quando anotou | o que mudou desde então
        if (so) {
          var vbS = tipoFluxo(v) === 'viagem' ? 'Viaja' : tipoFluxo(v) === 'receber' ? 'Recebe' : 'Vence', ccS = cot != null ? contaDe(v, cot) : null;
          var difOk = dif != null && Math.abs(dif) >= 1;
          return '<li class="md-item md-so-conta">' +
            '<div class="sc-cab">' + (v.data ? folhaData(v.data, 'sc-fdata') : '<span class="md-dia md-semdata">sem<br>data</span>') + '<div><b>' + esc(nomeFluxo(v)) + '</b><small>' + (v.data ? (n === 0 ? vbS + ' hoje' : n === 1 ? vbS + ' amanhã' : n < 0 ? 'Venceu' : vbS + ' em ' + n + ' dias') : 'Falta a data') + '</small></div></div>' +
            '<div class="sc-par"><span><small>Valor da conta</small><strong>' + numUn(valorTxt(v)) + '</strong></span>' + (ccS ? '<span><small>' + (emBRL(v) ? 'Em dólar hoje' : 'Em reais hoje') + '</small><strong>' + ccS.txt + '</strong></span>' : '') + '</div>' +
            (v.cotAnotada ? '<div class="sc-par"><span><small>Dólar ao anotar</small><strong>R$ ' + F.num(v.cotAnotada, 4) + '</strong></span><span><small>Desde ' + esc(quandoAnotou(v.em || Date.now())) + '</small>' + (difOk ? '<span class="sc-dif"><strong class="selo-var c-' + dfm.cls + '">' + (dif > 0 ? '▲ ' : '▼ ') + esc(dfm.txt.replace(/ a (mais|menos)$/, '')) + '</strong>' + (/ a (mais|menos)$/.test(dfm.txt) ? '<em>' + esc(dfm.txt.match(/a (mais|menos)$/)[0]) + '</em>' : '') + '</span>' : '<strong>Sem mudança</strong>') + '</span></div>' : '') +
            (v.data ? '' : '<p class="md-falta">Falta a data desta conta. Com ela eu conto os dias e te aviso antes.</p>') + cenariosHTML(v) +
            (meuDolar.confirmar === v.id ? '<div class="md-acoes md-confirma"><span>Excluir esta conta?</span><button type="button" class="md-leve" data-md-nao>Cancelar</button><button type="button" class="md-excluir sim" data-md-apagar-sim="' + v.id + '">' + I_LIXO + 'Excluir</button></div>' :
            '<div class="md-acoes"><button type="button" class="md-edita" data-md-editar="' + v.id + '">Editar valor e data</button><button type="button" class="md-excluir" data-md-apagar="' + v.id + '">' + I_LIXO + 'Excluir</button></div>') + '</li>';
        }
        return '<li class="md-item' + (ab ? ' on' : '') + (n != null && n < 0 ? ' passou' : '') + '"><button type="button" class="md-linha" data-md-abrir="' + v.id + '" aria-expanded="' + ab + '">' +
          // 18/12 (Diego): mesma folhinha da Sua conta (mês vermelho, dia, dia da semana)
          (v.data ? folhaData(v.data, 'fdata-m md-fdata') : '<span class="md-dia md-semdata">sem<br>data</span>') +
          '<span class="md-txt"><b>' + esc(nomeFluxo(v)) + '</b><small>' + esc(valorTxt(v)) + ' · ' + (v.data ? prazoFluxo(v, n) : '<i class="md-falta-t">falta a data</i>') + '</small></span>' +
          '<span class="md-val">' + (cot != null ? '<b>' + contaDe(v, cot).txt + '</b>' : '') + (dif != null && Math.abs(dif) >= 1 ? '<small class="' + corBolso(v, dfm.dolar) + '">' + (dif > 0 ? '+' : '−') + dfm.txt.replace(/ a (mais|menos)$/, '') + '</small>' : '<small>hoje</small>') + '</span></button>' +
          (ab ? '<div class="md-mais">' + (v.data ? '' : '<p class="md-falta">Falta a data desta conta. Com ela eu conto os dias e te aviso antes.</p>') + (v.cotAnotada ? '<p class="md-nota">Anotado com o dólar a R$ ' + F.num(v.cotAnotada, 4) + (dif != null && Math.abs(dif) >= 1 ? '. Desde então ' + (emBRL(v) ? (v.lado === 'recebe' ? 'passou a valer' : 'passou a comprar') : v.lado === 'recebe' ? 'passou a valer' : 'ficou') + ' <b class="' + corBolso(v, dfm.dolar) + '">' + dfm.txt + '</b>.' : '.') + '</p>' : '') + cenariosHTML(v) +
            // 13/12 (Diego): sem "Falar com a Mesa" aqui (parecia propaganda). Editar é a ação principal; Excluir em vermelho, com lixeira e confirmação
            (meuDolar.confirmar === v.id ? '<div class="md-acoes md-confirma"><span>Excluir esta conta?</span><button type="button" class="md-leve" data-md-nao>Cancelar</button><button type="button" class="md-excluir sim" data-md-apagar-sim="' + v.id + '">' + I_LIXO + 'Excluir</button></div>' :
            '<div class="md-acoes"><button type="button" class="md-edita" data-md-editar="' + v.id + '">' + 'Editar valor e data' + '</button><button type="button" class="md-excluir" data-md-apagar="' + v.id + '">' + I_LIXO + 'Excluir</button></div>') + '</div>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="md-vazio">Anote cada conta em dólar com o valor e a data: ' + (quemSou() === 'pessoa' ? 'uma conta a pagar lá fora, um salário a receber de fora ou a compra para uma viagem' : quemSou() === 'empresa' ? 'uma importação a pagar ou uma exportação a receber' : 'uma importação a pagar, uma exportação a receber ou a compra para uma viagem') + '. O $pot mostra quanto ela vale hoje em reais.</p>';
      if (meuDolar.form === 'venc') h += formHTML(null);
      else if (!meuDolar.editar && !so) h += '<button class="md-novo" type="button" data-md-form="venc">' + (!lista.length ? '+ Anotar valor e data' : AG3 ? 'Trocar meu objetivo' : '+ Anotar outra conta') + '</button>';
    } else {
      var os = ops();
      h += resumoOps() + (os.length ? '<ul class="md-lista ops">' + os.map(function (o) {
        return '<li class="md-op"><span class="md-dia"><b>' + dataBR(o.data).split('/')[0] + '</b>' + MESES[+o.data.slice(5, 7) - 1] + '</span><span class="md-txt"><b>' + (o.tipo === 'compra' ? 'Comprei' : 'Vendi') + ' ' + esc(usdCurto(o.valor)) + '</b><small>a R$ ' + F.num(o.taxa, 4) + '</small></span><button type="button" class="md-x" data-op-apagar="' + o.id + '" aria-label="Apagar">' + I.fechar + '</button></li>';
      }).join('') + '</ul>' : '<p class="md-vazio">Registre o câmbio que você fechou e o $pot calcula o seu preço médio e compara com o dólar de agora.</p>');
      if (meuDolar.form === 'ops') {
        h += '<div class="md-form"><div class="md-seg"><button type="button" data-f-tipo="compra"' + (!p || p.lado !== 'recebe' ? ' class="on"' : '') + '>Comprei dólar</button><button type="button" data-f-tipo="venda"' + (p && p.lado === 'recebe' ? ' class="on"' : '') + '>Vendi dólar</button></div>' +
          '<div class="md-duas"><label class="campo"><span>Valor em US$</span><input id="o-valor" inputmode="decimal" data-moeda placeholder="50.000"></label><label class="campo"><span>Taxa R$</span><input id="o-taxa" inputmode="decimal" data-taxa="4" data-int="' + intTaxa(cot) + '" placeholder="' + (cot ? F.num(cot, 4) : '5,6000') + '"></label></div>' +
          '<label class="campo"><span>Data</span><input id="o-data" type="date" max="' + hojeBR() + '" value="' + hojeBR() + '"></label>' +
          '<button class="folha-ok" type="button" id="o-ok">Registrar</button><button class="folha-leve" type="button" data-md-form="">Cancelar</button></div>';
      } else h += '<button class="md-novo" type="button" data-md-form="ops">+ Registrar operação</button>';
    }
    if (!so) h += '<p class="folha-nota">' + notaGuarda(meuDolar.aba === 'ops' ? 'ops' : '') + '</p>';
    var md = f.querySelector('#md'); md.innerHTML = telaUSD(h); var mdSp = md.querySelector('.md-spot svg'); if (mdSp) spotVivo(mdSp, 'md-');
    var sel = function (attr) { var b = md.querySelector('[' + attr + '].on'); return b ? b.getAttribute(attr) : null; };
    md.querySelectorAll('.md-seg button').forEach(function (b) { b.onclick = function () { b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    var ok = md.querySelector('#f-ok');
    if (ok) ok.onclick = function () {
      var fv = md.querySelector('#f-valor'), moeda = fv.dataset.cur === 'BRL' ? 'BRL' : undefined, v = lerUSD(fv.value, !!moeda), dt = md.querySelector('#f-data').value;
      if (!v) return md.querySelector('#f-valor').focus(); if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return md.querySelector('#f-data').focus();
      // 17/12 noite (Diego: "o sistema deixou eu anotar uma data que já passou, 10/12"): o iPhone ignora o min do campo de data.
      // Conta nova ou data trocada não pode ficar no passado (uma conta antiga que já venceu pode ser editada sem mexer na data)
      var exD = lerLista('spot-vencs').filter(function (x) { return x.id === ok.dataset.id; })[0];
      if (dt < hojeBR() && !(exD && exD.data === dt)) {
        var fd = md.querySelector('#f-data'), er = md.querySelector('.md-erro-data');
        if (!er) { er = document.createElement('p'); er.className = 'md-erro-data'; er.setAttribute('role', 'alert'); fd.closest('.md-duas').insertAdjacentElement('afterend', er); }
        er.textContent = 'Essa data já passou. Escolha hoje ou uma data à frente.'; fd.classList.add('erro'); fd.focus(); return;
      }
      var tp = sel('data-f-tipo') || 'pagar', id = ok.dataset.id, l = lerLista('spot-vencs'), desc = md.querySelector('#f-desc').value.trim().slice(0, 40);
      var ex = l.filter(function (x) { return x.id === id; })[0];
      if (ex) {
        // editar não apaga: troca valor, data, tipo e nome, e guarda o dólar do dia em que foi anotado
        if (ex.lado !== TIPOS_FLUXO[tp].lado) ex.cotAnotada = cotAgora();
        if ((ex.moeda || undefined) !== moeda) ex.cotAnotada = cotAgora();
        if (ex.obj && (tp === 'viagem' || /^(viagem|paga|recebe)$/.test(ex.obj))) ex.obj = tp === 'viagem' ? 'viagem' : tp === 'receber' ? 'recebe' : 'paga';
        ex.tipo = tp; ex.lado = TIPOS_FLUXO[tp].lado; ex.valor = v; ex.moeda = moeda; ex.data = dt; ex.desc = desc; ex.editadoEm = Date.now();
        conta('meu-dolar/editou');
      } else {
        var pp = perfil(), cotA = id === 'perfil' && pp && pp.cotAnotada ? pp.cotAnotada : cotAgora();
        l.push({ id: 'v' + Date.now(), tipo: tp, lado: TIPOS_FLUXO[tp].lado, valor: v, moeda: moeda, data: dt, desc: desc, cotAnotada: cotA, em: id === 'perfil' && pp && pp.em ? pp.em : Date.now() });
        conta('meu-dolar/anotou-vencimento');
      }
      // o valor solto da tela de entrada vira parte do fluxo: não fica um segundo número sem data
      var pf = perfil(); if (pf && pf.valor) { pf.valor = 0; try { localStorage.setItem('spot-perfil', JSON.stringify(pf)); } catch (e) {} }
      if (AG3 && !ex) { anotarObjetivos(l); var velha = vencs()[0]; encerrarOutros(l, l[l.length - 1].id); if (velha) encerrarAlertas(l.filter(function (x) { return x.id === velha.id; })[0]); }
      gravarLista('spot-vencs', l);
      if (AG3) { if (!ex) usarConta(l[l.length - 1].id); else if (ex && pf && pf.conta === ex.id) usarConta(ex.id); }
      meuDolar.pre = null; meuDolar.form = null; meuDolar.editar = null; meuDolar.abrir = ex ? ex.id : null;
      // 19/12 (Diego): quem editou pela seta da tela simples confirma em seguida qual conta aparece na tela inicial
      if (meuDolar.depois && meuDolar.depoisId === id) { var dp = meuDolar.depois; meuDolar.depois = null; meuDolar.depoisId = null; atualizarBalao(); dp(ex ? ex.id : null); return; }
      desenharMeuDolar(f); atualizarBalao();
    };
    var ok2 = md.querySelector('#o-ok');
    if (ok2) ok2.onclick = function () {
      var v = lerUSD(md.querySelector('#o-valor').value), tx = parseFloat(String(md.querySelector('#o-taxa').value).replace(',', '.')), dt = md.querySelector('#o-data').value;
      if (!v) return md.querySelector('#o-valor').focus(); if (!(tx > 1 && tx < 20)) return md.querySelector('#o-taxa').focus(); if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return md.querySelector('#o-data').focus();
      var l = lerLista('spot-ops'); l.push({ id: 'o' + Date.now(), tipo: sel('data-f-tipo') || 'compra', valor: v, taxa: tx, data: dt });
      gravarLista('spot-ops', l); conta('meu-dolar/registrou-operacao'); meuDolar.form = null; desenharMeuDolar(f);
    };
  }
  function atualizarBalao() { if (spot && estado.dados) { ultimaChave = null; render(estado.dados); } }
  document.addEventListener('click', function (e) {
    var md = e.target.closest('#md'); if (!md) return;
    var t;
    if ((t = e.target.closest('[data-md-aba]'))) { meuDolar.aba = t.dataset.mdAba; meuDolar.form = null; }
    else if (AG2 && (t = e.target.closest('[data-md-abrir]'))) { meuDolar.so = t.dataset.mdAbrir; meuDolar.voltar = true; meuDolar.abrir = null; meuDolar.confirmar = null; conta('meu-dolar/sua-conta'); var fl0 = $('#folha'); if (fl0) fl0.scrollTop = 0; }
    else if ((t = e.target.closest('[data-md-voltar]'))) { meuDolar.so = null; meuDolar.voltar = false; meuDolar.confirmar = null; meuDolar.editar = null; }
    else if ((t = e.target.closest('[data-md-abrir]'))) { meuDolar.abrir = meuDolar.abrir === t.dataset.mdAbrir ? null : t.dataset.mdAbrir; meuDolar.confirmar = null; if (meuDolar.abrir) conta('meu-dolar/cenarios'); }
    else if ((t = e.target.closest('[data-md-form]'))) { meuDolar.pre = null; meuDolar.form = t.dataset.mdForm || null; meuDolar.editar = null; meuDolar.confirmar = null; if (meuDolar.form) meuDolar.abrir = null; }
    else if ((t = e.target.closest('[data-md-nao]'))) { meuDolar.confirmar = null; }
    else if ((t = e.target.closest('[data-md-apagar]'))) { meuDolar.confirmar = t.dataset.mdApagar; }
    else if ((t = e.target.closest('[data-md-editar]'))) { meuDolar.editar = t.dataset.mdEditar; meuDolar.form = null; meuDolar.abrir = null; meuDolar.confirmar = null; conta('meu-dolar/abriu-editar'); }
    else if ((t = e.target.closest('[data-md-apagar-sim]'))) {
      meuDolar.confirmar = null; conta('meu-dolar/excluiu');
      if (t.dataset.mdApagarSim === 'perfil') { var pf = perfil(); if (pf) { pf.valor = 0; try { localStorage.setItem('spot-perfil', JSON.stringify(pf)); } catch (x) {} } }
      else gravarLista('spot-vencs', lerLista('spot-vencs').filter(function (x) { return x.id !== t.dataset.mdApagarSim; }));
      meuDolar.abrir = null; atualizarBalao(); }
    else if ((t = e.target.closest('[data-op-apagar]'))) { gravarLista('spot-ops', lerLista('spot-ops').filter(function (x) { return x.id !== t.dataset.opApagar; })); }
    else { if (e.target.closest('[data-conta-wa]')) conta('toque/pedir-cotacao/vencimento'); return; }
    e.stopPropagation(); desenharMeuDolar($('#folha'));
    if (meuDolar.form || meuDolar.editar) setTimeout(function () { var i = $('#md #f-data'); i = i && !i.value ? i : $('#md input'); if (i) i.focus(); }, 50);
  }, true);

  // ---------- Perguntas prontas no balão do $pot ----------
  // Parecem conversa, mas só respondem com o que já está publicado no dia. Nada é inventado.
  function respostaMexeu(d) {
    var fs = fatosDoDia(d).filter(function (x) { return x.frase; }), f = fs[fs.length - 1], c = d.cotacao, v = c ? L.variacao(c) : null;
    // no fim do dia a rotina publica o resumo do pregão: ele explica melhor que o último fato
    if (d.resumo && !d._edicaoAntiga && (!f || /fech|subiu|caiu|recuou|avançou/i.test(d.resumo))) f = null;
    var ab = v != null ? 'Hoje estou ' + (v > 0.0049 ? 'subindo <b>' + F.pct(v) + '</b>' : v < -0.0049 ? 'caindo <b>' + F.pct(-v) + '</b>' : 'de lado') + '. ' : '';
    if (f) return ab + 'O último fato foi às ' + horaDe(f.em) + ': ' + esc(f.titulo) + (f.frase ? ', ' + esc(f.frase.replace(/\.$/, '')) : '') + '.';
    if (d.resumo) return esc(d.resumo);
    return ab + 'Ainda não houve fato marcante hoje.';
  }
  function respostaParaMim(d) {
    var p = perfil(), agora = agoraRef(d).getTime(), r = null;
    (d.agenda || []).forEach(function (e) { var t = new Date(e.em).getTime(); if (!e.resultado && t > agora && (!r || t < new Date(r.em).getTime())) r = e; });
    if (!r) return 'Não tenho dado marcado pela frente agora. Assim que a agenda sair, eu te conto.';
    var sl = ladosDaPessoa(), ef = efeito(r), lado = sl.recebe && !sl.paga ? 'recebe' : 'paga';
    var dia = F.dataISO(r.em) === F.dataISO(new Date(agora).toISOString()) ? 'hoje' : dataBR(F.dataISO(r.em));
    var txt = !ef ? esc(r.descricao || '') : sl.paga && sl.recebe ? '<b>No que você paga:</b> ' + esc(ef.paga) + ' <b>No que você recebe:</b> ' + esc(ef.recebe) : esc(ef[lado]);
    return 'Próximo: <b>' + esc(r.nomeCurto || r.titulo) + '</b>, ' + dia + ' às ' + horaDe(r.em) + '. ' + txt;
  }
  function respostaVencs(d) {
    var cot = d.cotacao && d.cotacao.valor, vs = vencs().filter(function (x) { return diasAte(x.data) >= 0; });
    var sd = contaSemData(); // 13/12 (Diego): conta anotada sem data não é "nenhuma conta"
    if (!vs.length) return sd ? { html: 'Sua conta de <b>' + esc(valorTxt(sd)) + '</b> ainda está sem data. Ponha a data e eu conto os dias e te aviso antes.', botao: 'Pôr a data' } : { html: 'Você ainda não anotou nenhuma conta em dólar. Anote e eu acompanho quanto ela vale em reais.', botao: 'Anotar vencimento' };
    var partes = totaisLado(vs, cot).map(function (c) { return (c.lado === 'recebe' ? 'receber ' : 'pagar ') + c.val + (c.hoje ? ' (' + c.hoje + ')' : ''); });
    return { html: 'Você tem <b>' + vs.length + (vs.length === 1 ? ' vencimento' : ' vencimentos') + '</b> pela frente: ' + esc(partes.join(' e ')) + '. O próximo ' + quandoTxt(diasAte(vs[0].data)) + '.', botao: 'Ver meus vencimentos' };
  }
  var PERGUNTAS = [
    { id: 'mexeu', rotulo: 'Por que mexeu?', fn: function (d) { return { html: respostaMexeu(d), botao: 'Ver o que mexeu', ir: function () { irPara('mexeu'); } }; } },
    { id: 'mim', rotulo: 'E para mim?', fn: function (d) { return { html: respostaParaMim(d), botao: 'Ver a agenda', ir: function () { irPara('vem'); } }; } },
    { id: 'vencs', rotulo: 'Meus vencimentos', fn: function (d) { var r = respostaVencs(d); r.ir = function () { var sd = !vencs().filter(function (x) { return diasAte(x.data) >= 0; }).length && contaSemData(); meuDolar.aba = 'venc'; meuDolar.form = !sd && !vencs().length ? 'venc' : null; folhaMeuDolar('venc', sd ? sd.id : null); }; return r; } }
  ];

  // ---------- falar com a Mesa (formulário; o envio depende do serviço de mensagens) ----------
  // quem está do outro lado: cartão do Diego no topo do Falar com a Mesa
  function cartaoDiego() {
    return '<div class="quem"><img src="imagens/diego.jpg" alt="Diego Cordeiro" width="76" height="76">' +
      '<div><span class="quem-rot">Cuida da mesa</span><h3 class="quem-nome">Diego Cordeiro</h3>' +
      '<p class="quem-faz">Diagnóstico da exposição cambial e estruturação do hedge até a liquidação.</p></div></div>' +
      '<p class="quem-cv">Assessor especialista em câmbio. Certificações FEBRABAN em Câmbio (FBB600) e Correspondente Bancário Completo <span style="white-space:nowrap">(FBB-100+LGPD)</span>. Administrador com MBA em Investimentos e Mercado Financeiro pela Fucape. 15 anos de mercado. Sócio da Golden Invest XP.</p>' +
      '<div class="quem-redes"><a href="https://www.instagram.com/diegocordeirosoares" target="_blank" rel="noopener"><svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="ig-cor" cx="30%" cy="107%" r="150%"><stop offset="0" stop-color="#FDF497"/><stop offset=".05" stop-color="#FDF497"/><stop offset=".45" stop-color="#FD5949"/><stop offset=".6" stop-color="#D6249F"/><stop offset=".9" stop-color="#285AEB"/></radialGradient></defs><rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="url(#ig-cor)"/><rect x="6" y="6" width="12" height="12" rx="3.6" fill="none" stroke="#fff" stroke-width="1.7"/><circle cx="12" cy="12" r="2.9" fill="none" stroke="#fff" stroke-width="1.7"/><circle cx="15.6" cy="8.4" r=".9" fill="#fff"/></svg> Instagram</a>' +
      '<a href="https://www.linkedin.com/in/diegocordeirosoares" target="_blank" rel="noopener"><svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="#0A66C2"/><path d="M7.4 10.4v6.6M7.4 7.3v.1M11 17v-6.6M11 13.4c0-1.8 1.1-3.1 2.7-3.1s2.6 1.1 2.6 3.1V17" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg> LinkedIn</a></div>';
  }
  // contagem de uso no GoatCounter (só no app; lib/contagem.js)
  function conta(nome) { if (EM_WEB && window.SpotConta) window.SpotConta(nome); }
  function varDia(c) { return c.variacaoPct != null ? c.variacaoPct : c.fechamentoAnterior ? (c.valor / c.fechamentoAnterior - 1) * 100 : null; }
  // 14/12 (Diego): quem recebe o $pot precisa ver do que se trata, não só um link. O avião do topo manda a imagem
  // de divulgação ("Acompanhe o mercado comigo pelo $pot") com o texto e os dois links na legenda. A imagem é
  // baixada antes (ao abrir o app e no toque), porque o Safari só abre o compartilhar se for na hora do toque.
  var DIVULGA = { arq: null, indo: false };
  function prepararDivulgacao() {
    if (DIVULGA.arq || DIVULGA.indo || !window.fetch || typeof File === 'undefined') return;
    DIVULGA.indo = true;
    fetch('imagens/divulgacao-app.jpg').then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { DIVULGA.arq = new File([b], 'spot-mesa-de-cambio.jpg', { type: 'image/jpeg' }); })
      .catch(function () {}).then(function () { DIVULGA.indo = false; });
  }
  if (EM_WEB) {
    setTimeout(prepararDivulgacao, 3000);
    document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('[data-compartilhar]')) prepararDivulgacao(); }, true);
  }
  function textoCompartilhar(url) {
    // texto fixo escolhido pelo Diego em 05/12 (não fica velho fora do horário de mercado)
    return 'Por que o dólar mexeu hoje? O $pot, da Mesa de Câmbio, mostra a cotação e explica em um minuto.\nNo iPhone: ' + LOJA_IOS + '\nNo navegador: ' + url;
  }
  function compartilhar() {
    conta('toque/compartilhar');
    var url = window.SPOT_WEB ? new URL('./', location.href).href.split('?')[0] : SITE_GH + 'app/';
    var txt = textoCompartilhar(url), f = DIVULGA.arq;
    if (f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) {
      conta('toque/compartilhar-imagem');
      navigator.share({ files: [f], text: txt }).catch(function (e) {
        // sem permissão para mandar arquivo (alguns navegadores): manda só o texto com os links
        if (e && e.name === 'NotAllowedError') navigator.share({ title: '$pot · dólar hoje', text: txt }).catch(function () {});
      });
      return;
    }
    prepararDivulgacao();
    if (navigator.share) { navigator.share({ title: '$pot · dólar hoje', text: txt }).catch(function () {}); return; }
    try { navigator.clipboard.writeText(txt); } catch (e) {}
    spot.avisar('Link copiado', 'Cole no WhatsApp para mandar o $pot para alguém.');
  }
  // 07/12 (Diego): toque na marca "Mesa de Câmbio" abre o painel com tudo o que o $pot oferece, para ver e editar.
  // O $pot continua sendo o atalho rápido (roda); aqui fica a lista completa.
  function nomeDoLado() {
    var p = perfil(); if (!p || !RODA) return '';
    if (ambosLados()) return 'Pago e recebo';
    var l = RODA.LADOS.filter(function (x) { return x.id === p.objetivo; })[0] || RODA.LADOS.filter(function (x) { return x.conta === p.lado; })[0];
    return l ? l.t : '';
  }
  var SETA_PN = '<svg class="pn-seta" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg>';
  // 08/12 (Diego): opções com ícone próprio à esquerda e o dado curto em letra comum (sem letra de terminal)
  function linhaPainel(id, t, sub, dir, icone, tom) {
    return '<button type="button" class="pn-lin' + (tom ? ' pn-' + tom : '') + '" data-pn="' + id + '">' + (icone ? '<span class="pn-ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + icone + '</svg></span>' : '') + '<span class="pn-t">' + esc(t) + '</span>' + (dir ? '<span class="pn-d">' + (tom === 'ok' ? '<svg class="pn-okic" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.8 2.8L12.5 5"/></svg>' : '') + esc(dir) + '</span>' : '') + SETA_PN + '</button>';
  }
  // 08/12 (Diego): o toque em Mesa de Câmbio é a parte gerencial (perfil, lado, vencimentos, falar com a Mesa);
  // o resto fica no menu do $pot, para não repetir as mesmas opções nos dois lugares.
  // 08/12 (Diego): o vidro escuro não ficou bom. O menu da Mesa vira uma faixa clara que desce da marca, com as
  // quatro opções lado a lado (ícone, nome e o dado curto), e o $pot vivo no alto. Diferente da lista do $pot
  // (que sobe de baixo) e dos formulários (cartão areia com ilhas).
  function estiloPn() { return window.PN_ESTILO || 'lista'; }
  function itemFaixa(id, t, dir, icone) {
    return '<button type="button" class="pf-it" data-pn="' + id + '"><span class="pf-ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + icone + '</svg></span><b>' + esc(t) + '</b><small>' + esc(dir || '') + '</small></button>';
  }
  // estado curto dos avisos para o menu da Mesa: ligados, desligados ou o que falta
  function estadoAvisos() {
    var A = window.SpotAvisos, n = alertas().length, preco = n ? n + ' de preço' : '';
    if (!A) return preco;
    var sit = A.situacao(), base = A.ligado() ? 'ligados' : sit === 'bloqueado' ? 'bloqueados' : sit === 'instalar' ? 'desligados' : sit === 'nao' ? '' : 'desligados';
    return [base, preco].filter(Boolean).join(' · ');
  }
  // a dica de alertas some quando os avisos já estão ligados (ou quando o aparelho não recebe e já há alerta de preço)
  function avisosLigados() { var A = window.SpotAvisos; if (!A) return alertas().length > 0; return A.ligado() || (A.situacao() === 'nao' && alertas().length > 0); }
  function etapasDoSpot() {
    var fl = window.SpotPerfil ? faltaNoPerfil() : [], p = perfil() || {};
    return [
      { k: 'apelido', t: 'Apelido', pn: 'perfil', ok: !!window.SpotPerfil && fl.indexOf('apelido') < 0 }, { k: 'email', t: 'E-mail', pn: 'perfil', ok: !!window.SpotPerfil && fl.indexOf('email') < 0 }, { k: 'telefone', t: 'Telefone', pn: 'perfil', ok: !!window.SpotPerfil && fl.indexOf('telefone') < 0 },
      { k: 'lado', t: 'Meu lado', pn: 'lado', ok: !!p.lado }, { k: 'venc', t: 'Data da conta', pn: 'vencs', ok: vencs().some(function (x) { return x.data; }) }, { k: 'alerta', t: 'Alerta de preço', pn: 'avisos', ok: alertas().length > 0 }
    ];
  }
  // 16/12 (Diego): o menu mostra o que falta destacando a LINHA (fundo âmbar e ponto amarelo no ícone), sem etiquetas
  // soltas. O texto da direita é uma AÇÃO quando falta ("Completar", "Incluir", "Ligar") e um estado em verde com
  // ✓ quando está feito. Regra de escrita: sempre com a primeira letra maiúscula.
  // Âmbar, não vermelho: no app o vermelho é "dólar subindo" e, em UX, erro; o que falta é um convite, não um erro.
  // 22/12: só aparece com @ na frente o @ que é mesmo da pessoa. Antes o menu dizia "@Diego · falta o apelido" com o nome
  function rotuloPerfil() { var SC = window.SpotPerfil; return SC.arroba() ? '@' + SC.arroba() : SC.nome() || 'Perfil'; }
  function faltaSoArroba() { var SC = window.SpotPerfil; return !!SC && SC.precisaEscolherArroba() && !!(SC.nome() || SC.apelido()); }
  function itensPainel2(ap, lado, vs) {
    var fl = window.SpotPerfil ? faltaNoPerfil() : [], A = window.SpotAvisos, nAl = alertas().length, ligado = A && A.ligado();
    var ev = eventoCheck(false), feitosCk = ev ? ev.itens.filter(function (x) { return x.ok; }).length : 0;
    var IC_CK = '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="m7.5 8.6 1.4 1.4 2.4-2.6M7.5 14.6l1.4 1.4 2.4-2.6M13.5 9h3.5M13.5 15h3.5"/>';
    return [
      window.SpotPerfil ? ['perfil', rotuloPerfil(), fl.length ? 'Completar · ' + (fl.length === 1 ? 'falta ' + ({ apelido: faltaSoArroba() ? 'o @' : 'o nome', email: 'o e-mail', telefone: 'o telefone' })[fl[0]] : ap && fl[0] === 'email' ? 'falta o e-mail' : (3 - fl.length) + ' de 3') : 'Completo', ICONES.perfil, fl.length ? 'falta' : 'ok'] : null,
      ['avisos', 'Alertas', ligado ? 'Avisos ligados' + (nAl ? ' · ' + nAl + ' de preço' : ' · Criar alerta') : 'Ligar · avisos desligados', ICONES.alertas, ligado && nAl ? 'ok' : 'falta'],
      ['lado', 'Meu lado', lado ? lado.charAt(0).toUpperCase() + lado.slice(1) : 'Escolher', ICONES.lado, lado ? 'ok' : 'falta'],
      ['vencs', 'Vencimentos', vs.length ? 'Próximo ' + dataBR(vs[0].data).slice(0, 5) : 'Incluir', ICONES.vencs, vs.length ? 'ok' : 'falta'],
      ['check', 'Checklist', !ev ? 'Ativar' : feitosCk === ev.itens.length ? 'Feita' : 'Ativa · ' + feitosCk + ' de ' + ev.itens.length, IC_CK, ev ? 'ok' : ''],
      AG3 && window.SpotConvite ? ['convidar', 'Convidar alguém', 'Em seu nome', '<circle cx="9.5" cy="8.5" r="3.5"/><path d="M3 19.5c.6-3.4 3.2-5 6.5-5s5.9 1.6 6.5 5M18.5 8v6M15.5 11h6"/>', ''] : null,
      ['falar', 'Falar com a Mesa', 'WhatsApp', ICONES.falar, '']
    ].filter(Boolean);
  }
  // 26/12 (Diego: "muita coisa está despadronizada"): contato e alertas abrem sempre na folha nova, de qualquer tela
  function folhaAg5(qual) {
    var f = $('#folha'), aberta = f && !f.hidden; if (aberta) fecharFolha();
    setTimeout(function () { AG5_API.abre(qual, estado.aba === 'agora' || estado.aba === 'meu' ? null : document.querySelector('[data-painel]')); }, aberta ? 320 : 0);
  }
  function folhaPainel() {
    // 26/12: um menu só no app inteiro. Na Mesa, na Agenda e no "Voltar" do perfil abre o mesmo menu da Agora nova
    if (AG5_API) {
      var aberta = $('#folha') && !$('#folha').hidden, de = document.querySelector('[data-painel]'); if (aberta) fecharFolha(); conta('toque/menu');
      setTimeout(function () { AG5_API.menu(estado.aba === 'agora' || estado.aba === 'meu' ? null : de); }, aberta ? 320 : 0); return;
    }
    conta('toque/painel-marca');
    var p = perfil(), lado = nomeDoLado(), vs = vencs().filter(function (x) { return diasAte(x.data) >= 0; });
    var ap = window.SpotPerfil && SpotPerfil.apelido();
    var itens = AG2 ? itensPainel2(ap, lado, vs) : [
      window.SpotPerfil ? ['perfil', ap ? '@' + ap : 'Perfil', !faltaNoPerfil().length ? 'completo' : AG2 ? 'incompleto · ' + (faltaNoPerfil().length === 1 ? 'falta pouco' : ap ? 'falta o e-mail' : (3 - faltaNoPerfil().length) + ' de 3') : faltaNoPerfil().length === 1 ? 'falta pouco' : ap ? 'falta o e-mail' : 'criar', ICONES.perfil] : null,
      // 14/12 (Diego): um usuário não achou onde ligar os alertas. Eles entram também aqui, com o estado ao lado.
      ['avisos', 'Alertas', estadoAvisos(), ICONES.alertas],
      ['lado', 'Meu lado', lado || 'contar', ICONES.lado],
      ['vencs', 'Vencimentos', vs.length ? (estiloPn() === 'lista' ? 'próximo ' : '') + dataBR(vs[0].data) : 'nenhum', ICONES.vencs],
      // 15/12: com a doca nova (Agora, Mesa, Agenda, Meu dólar), a checklist do evento fica aqui até ir para o Meu dólar
      AG2 ? ['check', 'Checklist', 'sua operação', '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="m7.5 8.6 1.4 1.4 2.4-2.6M7.5 14.6l1.4 1.4 2.4-2.6M13.5 9h3.5M13.5 15h3.5"/>'] : null,
      ['falar', 'Falar com a Mesa', 'WhatsApp', ICONES.falar]
    ].filter(Boolean);
    var estilo = estiloPn(), corpo;
    if (estilo === 'lista') corpo = '<div class="pn-lista">' + itens.map(function (x) { return linhaPainel(x[0], x[1], '', x[2], x[3], x[4]); }).join('') + '</div>';
    else corpo = '<div class="pf-faixa">' + itens.map(function (x) { return itemFaixa(x[0], x[1], x[2], x[3]); }).join('') + '</div>';
    // 16/12 (Diego): tracinhos no alto mostram as etapas que faltam para o $pot ficar completo (perfil em 3 passos, lado, vencimento, alerta)
    var et = AG2 ? etapasDoSpot() : null, nf = et ? et.filter(function (x) { return !x.ok; }).length : 0;
    // 16/12 (Diego): os tracinhos enchem sempre do início, um por etapa feita, em qualquer ordem (salteado confundia)
    var etH = et && nf ? '<div class="pn-etapas" aria-label="' + (et.length - nf) + ' de ' + et.length + ' etapas feitas"><i class="pf-barra">' + et.map(function (x, i) { return '<b' + (i < et.length - nf ? ' class="ok"' : '') + '></b>'; }).join('') + '</i><small>' + (nf === 1 ? 'Falta 1 etapa' : 'Faltam ' + nf + ' etapas') + '</small></div>' : '';
    var fp = abrirFolha('<div class="pf-cab"><span class="pn-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('pn-') : '') + '</span><p>' + (ap ? 'Oi, ' + esc(nomeDaPessoa() || ap) + '. ' : '') + 'Seus dados e o contato da Mesa.</p></div>' + etH + corpo, true, 'suspensa');
    fp.firstChild.classList.add('pn-' + estilo);
    spotVivo(fp.querySelector('.pn-spot svg'), 'pn-');
    // 14/12: deslizar de volta para a esquerda fecha o menu (o caminho inverso do gesto que abre)
    var x0 = null, y0 = 0;
    fp.ontouchstart = function (e) { if (e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
    fp.ontouchend = function (e) { if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (dx < -60 && Math.abs(dx) > Math.abs(dy) * 1.8) { conta('deslize/painel-fecha'); fecharFolha(); } };
  }
  function acaoPainel(id) {
    var d = estado.dados;
    VOLTA_PAINEL = id !== 'painel';
    conta('toque/painel/' + id);
    if (id === 'convidar') { VOLTA_PAINEL = false; return folhaConvite(); }
    var voltar = '<button class="folha-leve" type="button" data-pn="painel">Voltar</button>';
    if (id === 'painel') return folhaPainel();
    if (id === 'perfil') return folhaConta();
    if (id === 'lado') { fecharFolha(); setTimeout(function () { telaInicial(true); }, 260); return; }
    if (id === 'avisos') return folhaAlerta();
    if (id === 'vencs') return folhaMeuDolar('venc');
    if (id === 'conta') return folhaCalc();
    if (id === 'vem' || id === 'consulta') { fecharFolha(); irPara(id); return; }
    if (id === 'falar') return folhaContato();
    if (id === 'check') { fecharFolha(); setTimeout(folhaCheck, 260); return; }
    if (id === 'mim' && d) return abrirFolha('<div class="pn-cab"><h3>E para mim</h3></div><p class="pn-txt">' + respostaParaMim(d) + '</p>' + voltar, true);
    if (id === 'mexeu' && d) {
      var f = abrirFolha('<div class="pn-cab"><h3>Por que mexeu hoje</h3></div><p class="pn-txt">' + respostaMexeu(d) + '</p><button class="folha-ok" type="button" data-pn-ir>Ver tudo em Notícias</button>' + voltar, true);
      var b = f.querySelector('[data-pn-ir]'); if (b) b.onclick = function () { fecharFolha(); irPara('mesa'); };
    }
  }
  // ---------- Perfil (07/12, pedido do Diego): apelido no celular; e-mail opcional com código de 6 dígitos, sem senha ----------
  var LINKS_TERMOS = '<a href="../termos/" target="_blank" rel="noopener">Termos de uso</a> e a <a href="../privacidade/" target="_blank" rel="noopener">Política de privacidade</a>';
  function campoApelido(v) {
    return '<label class="campo-valor pf-campo"><span>@</span><input id="pf-apelido" maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="seunome" value="' + esc(v || '') + '" aria-label="Seu @"></label>';
  }
  function erroConta(j) {
    var e = j && j.erro;
    if (e === 'email-desligado') return 'O envio por e-mail ainda está sendo ligado. Por enquanto, seu perfil fica guardado neste celular.';
    if (e === 'espere') return 'Mandei um código agora há pouco. Espere ' + (j.segundos || 60) + ' segundos para pedir outro.';
    if (e === 'limite' || e === 'limite-dia') return 'Muitos pedidos de código. Tente de novo mais tarde.';
    if (e === 'email') return 'Confira o e-mail digitado.';
    if (e === 'mesmo-email') return 'Esse já é o e-mail da sua conta.';
    if (e === 'email-em-uso') return 'Esse e-mail já tem outra conta no app. Para usar aquela, saia deste celular e entre com ele.';
    if (e === 'sessao') return 'Sua conta saiu deste celular. Entre de novo com o seu e-mail.';
    if (e === 'aceite') return 'Para guardar com e-mail, marque que leu os Termos e a Política de privacidade.';
    if (e === 'codigo') return 'Código errado.' + (j.restam ? ' Restam ' + j.restam + (j.restam === 1 ? ' tentativa.' : ' tentativas.') : '');
    if (e === 'expirou') return 'Esse código não vale mais. Peça um novo.';
    if (e === 'envio') return 'Não consegui mandar o e-mail agora. Tente de novo em instantes.';
    return 'Sem conexão com o servidor. Tente de novo em instantes.';
  }
  function foneBR(t) {
    var d = String(t || '').replace(/\D/g, ''); if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
    return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length === 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : (t || '');
  }
  function folhaConta(passo, email) {
    var SC = window.SpotPerfil; if (!SC) return;
    var voltarPerfil = '<button class="folha-leve" type="button" data-pf="perfil">Voltar</button>';
    var f, msg, bt;
    if (passo !== 'email' && passo !== 'codigo') conta('toque/perfil' + (passo ? '/' + passo : ''));
    // e-mail e código agora são passos do cadastro (folhaPasso)
    if (passo === 'email' || passo === 'codigo') return folhaPasso(passo, { email: email, seguir: true });
    if (passo === 'apagar') {
      f = abrirFolha('<div class="pn-cab"><small>Perfil</small><h3>Apagar sua conta?</h3></div>' +
        '<p class="pn-txt">Apago o seu e-mail, o apelido, o telefone e tudo o que estava guardado na conta. Neste celular, suas escolhas continuam até você apagar os dados do app.</p>' +
        '<p class="alerta-msg" id="pf-msg" role="status" aria-live="polite"></p>' +
        '<button class="folha-ok pf-perigo" type="button" id="pf-ok">Apagar minha conta</button>' + voltarPerfil, true);
      msg = f.querySelector('#pf-msg'); bt = f.querySelector('#pf-ok');
      bt.onclick = function () { bt.disabled = true; SC.apagar().then(function (j) { if (j.ok) folhaConta(null, null, 'Conta apagada.'); else { msg.textContent = erroConta(j); bt.disabled = false; } }).catch(function () { msg.textContent = erroConta(null); bt.disabled = false; }); };
      return;
    }
    // 14/12 (Diego): o usuário preenchia o apelido e não percebia que faltavam e-mail e telefone. O Perfil virou um
    // resumo compacto (rótulo à esquerda, valor à direita) com o quanto falta; tocar numa linha abre o passo dela,
    // e "Completar perfil" segue um campo por vez. Nada é obrigatório.
    var aviso = arguments[2] || '', log = SC.logado(), falta = faltaNoPerfil(), feitos = 3 - falta.length;
    var linha = function (id, rot, val, vazio) {
      return '<button type="button" class="pf-item' + (val ? '' : ' pf-falta') + (AG2 && !val && falta[0] === id ? ' pf-prox' : '') + '" data-pf="' + id + '"><span>' + rot + (id === 'telefone' && val ? '<small class="pf-nconf">não confirmado</small>' : '') + '</span><b>' + (val ? esc(val) : vazio) + '</b>' + SETA_PN + '</button>';
    };
    if (noPadrao()) {
      var ft = fotoEu(), nome0 = SC.nome && SC.nome() || SC.apelido() || '', arr = SC.arroba && SC.arroba() ? '@' + SC.arroba() : '';
      var lin = function (id, ico, t, sb, v) { return linhaN({ a: 'data-pf="' + id + '"', c: 'n-pf' + (v ? '' : ' n-falta'), i: icN(ico), t: t, s: sb, v: v ? esc(v) : 'Pôr' }); };
      f = abrirFolha('<h3>Meu perfil</h3>' + (aviso ? '<p class="n-ap pf-ok-msg" role="status">' + esc(aviso) + '</p>' : '') +
        (podeFotoEu() ? linhaN({ g: 'div', c: 'n-1 pf-foto', i: ft ? '<img src="' + ft + '" alt="">' : icN('pes'), t: '<label class="pf-foto-l">' + (ft ? 'Trocar a foto' : 'Colocar sua foto') + '<input type="file" accept="image/*" id="pf-foto-arq" class="sr"></label>', s: 'Fica só neste celular', f: ft ? '<button type="button" class="n-lkb" id="pf-foto-tira">Tirar</button>' : SETA_N }) : '') +
        secN('Seus dados', falta.length ? feitos + ' de 3, opcional' : 'completo') +
        lin('apelido', 'pes', 'Nome e @', arr && nome0 ? arr : '', nome0 || arr) + lin('email', 'mail', 'E-mail', log ? '' : 'Guarda a sua conta', log ? SC.email() : '') + lin('telefone', 'fone', 'Telefone', SC.telefone() ? 'Não confirmado' : log ? 'Se quiser contato' : 'Depois do e-mail', SC.telefone() ? foneBR(SC.telefone()) : '') +
        '<button class="folha-ok" type="button" id="pf-ok">' + (falta.length ? 'Completar perfil' : 'Pronto') + '</button>' +
        (histAlertas().length || log ? '<div class="pf-mais">' + (histAlertas().length ? linhaN({ a: 'data-pn="avisos"', t: 'Alertas que já bateram', v: histAlertas().length }) : '') + (log ? linhaN({ a: 'data-pf="sair"', t: 'Sair deste celular' }) + linhaN({ a: 'data-pf="apagar"', t: 'Apagar minha conta' }) : '') + '</div>' : '') +
        '<p class="n-ap meio" style="margin-top:14px">' + (log ? 'Guardado na sua conta: lado, avisos, vencimentos e a última conta. Volta em outro celular com o mesmo e-mail.' : 'Por enquanto, tudo fica só neste celular.') + '<br><a href="../termos/" target="_blank" rel="noopener">Termos de uso</a> e <a href="../privacidade/" target="_blank" rel="noopener">privacidade</a></p>' +
        '<button class="folha-leve" type="button" data-pn="painel">Voltar</button>', true);
    } else f = abrirFolha('<div class="pn-cab"><small>$pot</small><h3>Perfil</h3></div>' +
      '<div class="pf-medidor" aria-label="Perfil ' + feitos + ' de 3"><i class="pf-barra">' + PF_PASSOS.map(function (x, i) { return '<b' + (i < PF_PASSOS.length - falta.length ? ' class="ok"' : '') + '></b>'; }).join('') + '</i><small>' + (falta.length ? feitos + ' de 3 · ' + (falta.length === 1 ? 'falta pouco' : 'opcional') : 'completo') + '</small></div>' +
      (AG2 && falta.length ? '<p class="pf-inc">Seu perfil está incompleto. Nada é obrigatório.</p>' : '') +
      (AG2 && aviso ? '<p class="pf-ok-msg pf-nota" role="status"><span class="pf-nota-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('pfn-') : '') + '</span><span>' + esc(aviso) + '</span></p>' : '<p class="pf-ok-msg" role="status">' + esc(aviso) + '</p>') +
      linhaFotoEu() + '<div class="pf-itens">' + linha('apelido', 'Nome e @', [SC.nome ? SC.nome() : '', SC.arroba && SC.arroba() ? '@' + SC.arroba() : ''].filter(Boolean).join(' · ') || SC.apelido(), 'Como te chamo?') +
        (window.SpotRoda && !AG3 ? '<button type="button" class="pf-item" data-pn-quem><span>Você é</span><b>' + ({ pessoa: 'Pessoa', empresa: 'Empresa' }[quemSou()] || 'Pessoa ou empresa?') + '</b>' + SETA_PN + '</button>' : '') +
        linha('email', 'E-mail', log ? SC.email() : '', 'Guardar com e-mail') +
        linha('telefone', 'Telefone', SC.telefone() ? foneBR(SC.telefone()) : '', log ? 'Se quiser contato' : 'Depois do e-mail') + '</div>' +
      '<p class="alerta-msg" id="pf-msg" role="status" aria-live="polite"></p>' +
      '<button class="folha-ok" type="button" id="pf-ok">' + (falta.length ? 'Completar perfil' : 'Pronto') + '</button>' +
      '<div class="pn-lista pf-mais">' + (histAlertas().length ? '<button type="button" class="pn-lin" data-pn="avisos"><span class="pn-t">Alertas que já bateram</span><span class="pn-d">' + histAlertas().length + '</span>' + SETA_PN + '</button>' : '') + (log ? '<button type="button" class="pn-lin" data-pf="sair"><span class="pn-t">Sair deste celular</span>' + SETA_PN + '</button><button type="button" class="pn-lin" data-pf="apagar"><span class="pn-t">Apagar minha conta</span>' + SETA_PN + '</button>' : '') + '</div>' +
      '<p class="folha-nota">' + (log ? 'Guardado na sua conta: lado, avisos, vencimentos e a última conta. Volta em outro celular com o mesmo e-mail.' : 'Por enquanto, tudo fica só neste celular.') + '<br><a href="../termos/" target="_blank" rel="noopener">Termos de uso</a> · <a href="../privacidade/" target="_blank" rel="noopener">Privacidade</a></p>' +
      '<button class="folha-leve" type="button" data-pn="painel">Voltar</button>', true);
    var bq = f.querySelector('[data-pn-quem]'); if (bq) bq.onclick = function () { fecharFolha(); telaInicial(true); };
    ligarFotoEu(f);
    f.querySelector('#pf-ok').onclick = function () {
      if (falta.length) { conta('perfil/completar'); return folhaPasso(falta[0], { seguir: true }); }
      folhaPainel();
    };
  }
  // 22/12 (Diego): a pessoa pode pôr a foto dela, que aparece no alto da Agora. Fica só neste aparelho: não vai para a
  // conta nem para o servidor. No app do iPhone, "Tirar foto" fecha o app se o build não tiver a permissão da câmera; por
  // isso a opção só aparece no build que avisa SPOT_NATIVO.camera (no navegador aparece sempre).
  function podeFotoEu() { var n = window.SPOT_NATIVO; return AG3 && (!n || n.plataforma !== 'ios' || n.camera === true); }
  function linhaFotoEu() {
    if (!podeFotoEu()) return ''; var f = fotoEu();
    return '<div class="pf-foto"><label class="pf-foto-l"><span class="pf-foto-c">' + (f ? '<img src="' + f + '" alt="">' : ic('<path d="M4 8.5h3.2L8.8 6h6.4l1.6 2.5H20v10.5H4z"/><circle cx="12" cy="13.3" r="3.3"/>', 22)) + '</span><span class="pf-foto-t"><b>' + (f ? 'Trocar a foto' : 'Colocar sua foto') + '</b><small>Fica só neste celular</small></span><input type="file" accept="image/*" id="pf-foto-arq" class="sr"></label>' + (f ? '<button type="button" id="pf-foto-tira">Tirar</button>' : '') + '</div>';
  }
  function ligarFotoEu(f) {
    var a = f.querySelector('#pf-foto-arq'), t = f.querySelector('#pf-foto-tira');
    if (a) a.onchange = function () { var arq = a.files && a.files[0]; a.value = ''; if (arq) abrirFotoEu(arq); };
    if (t) t.onclick = function () { conta('perfil/foto-tirar'); try { localStorage.removeItem('spot-foto'); } catch (e) {} pintarEu(); folhaConta(null, null, 'Foto retirada. Volto a te chamar pelo nome.'); };
  }
  function abrirFotoEu(arq) {
    var u = URL.createObjectURL(arq), im = new Image(), erro = function () { URL.revokeObjectURL(u); folhaConta(null, null, 'Não consegui abrir essa imagem. Tente outra foto.'); };
    im.onerror = erro;
    im.onload = function () { if (!im.naturalWidth || !im.naturalHeight) return erro(); cortarFotoEu(im, function () { URL.revokeObjectURL(u); }); };
    im.src = u;
  }
  // arrastar para posicionar e a barra para aproximar; o círculo é o que vai aparecer no alto
  function cortarFotoEu(im, fim) {
    var L = 240, iw = im.naturalWidth, ih = im.naturalHeight, base = L / Math.min(iw, ih), z = 1, x = (L - iw * base) / 2, y = Math.min(0, (L - ih * base) * .35);
    var f = abrirFolha('<div class="pn-cab"><small>Perfil</small><h3>Sua foto</h3></div><p class="pf-txt">Arraste para ajustar e use a barra para aproximar.</p>' +
      '<div class="pf-corte"><canvas width="' + L * 2 + '" height="' + L * 2 + '" aria-label="Prévia da sua foto"></canvas></div>' +
      '<input type="range" class="pf-zoom" min="1" max="3" step="0.01" value="1" aria-label="Aproximar a foto">' +
      '<button class="folha-ok" type="button" id="pf-foto-ok">Usar esta foto</button><button class="folha-leve" type="button" id="pf-foto-nao">Cancelar</button>', true);
    var cv = f.querySelector('canvas'), dedo = null;
    var pintar = function (c, t) { var k = t / L, g = c.getContext('2d'), e = base * z; x = Math.max(L - iw * e, Math.min(0, x)); y = Math.max(L - ih * e, Math.min(0, y)); g.fillStyle = '#fff'; g.fillRect(0, 0, t, t); g.imageSmoothingQuality = 'high'; g.drawImage(im, x * k, y * k, iw * e * k, ih * e * k); };
    pintar(cv, L * 2);
    cv.onpointerdown = function (e) { dedo = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} };
    cv.onpointermove = function (e) { if (!dedo) return; x += e.clientX - dedo.x; y += e.clientY - dedo.y; dedo = { x: e.clientX, y: e.clientY }; pintar(cv, L * 2); };
    cv.onpointerup = cv.onpointercancel = function () { dedo = null; };
    f.querySelector('.pf-zoom').oninput = function () { var n = +this.value, k = n / z; x = L / 2 - (L / 2 - x) * k; y = L / 2 - (L / 2 - y) * k; z = n; pintar(cv, L * 2); };
    f.querySelector('#pf-foto-nao').onclick = function () { fim(); folhaConta(); };
    f.querySelector('#pf-foto-ok').onclick = function () {
      var s = document.createElement('canvas'), ok = true; s.width = s.height = 240; pintar(s, 240);
      try { localStorage.setItem('spot-foto', s.toDataURL('image/jpeg', .86)); } catch (e) { ok = false; }
      fim(); conta('perfil/foto'); pintarEu(); folhaConta(null, null, ok ? AG5_API ? 'Pronto, sua foto já aparece no menu.' : 'Pronto, sua foto já está no alto da Agora.' : 'Não consegui guardar a foto neste celular.');
    };
  }
  // 22/12 (Diego): trocar o e-mail da conta. Código no e-mail NOVO; o @, os alertas e o resto continuam
  function folhaTrocaEmail(novo) {
    var SC = window.SpotPerfil; conta('perfil/trocar-email' + (novo ? '/codigo' : ''));
    var f = abrirFolha('<div class="pn-cab"><small>Perfil</small><h3>' + (novo ? 'Digite o código' : 'Trocar o e-mail') + '</h3></div>' +
      (novo ? '<p class="pf-txt">Mandei para <b>' + esc(novo) + '</b>. Vale por 10 minutos. Se não chegar, veja o lixo eletrônico.</p><label class="campo-valor pf-campo pf-cod"><input id="pf-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="Código de 6 dígitos"></label>'
        : '<p class="pf-txt">Hoje a sua conta usa <b class="pf-quebra">' + esc(SC.email()) + '</b>. Mando um código para o e-mail novo. O seu @, os alertas e o resto continuam.</p><label class="campo-valor pf-campo"><input id="pf-email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" placeholder="novo@email.com" aria-label="E-mail novo"></label>') +
      '<p class="alerta-msg" id="pf-msg" role="status" aria-live="polite"></p><button class="folha-ok" type="button" id="pf-ok">' + (novo ? 'Confirmar' : 'Enviar código') + '</button>' +
      (novo ? '<div class="pf-dois"><button class="folha-leve" type="button" id="pf-outro">Mandar outro</button><button class="folha-leve" type="button" id="pf-trocar">Mudar o e-mail</button></div>' : '<button class="folha-leve" type="button" data-pf="perfil">Voltar</button>'));
    var msg = f.querySelector('#pf-msg'), bt = f.querySelector('#pf-ok'), inp = f.querySelector('input'), rot = bt.textContent;
    var falhou = function (j) { msg.textContent = erroConta(j); bt.disabled = false; bt.textContent = rot; };
    inp.onkeydown = function (e) { if (e.key === 'Enter') bt.click(); };
    inp.oninput = function () { msg.textContent = ''; if (novo) { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); if (inp.value.length === 6) bt.click(); } };
    bt.onclick = function () {
      if (bt.disabled) return;
      var v = inp.value.trim().toLowerCase();
      if (novo ? v.length !== 6 : !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(v)) { msg.textContent = novo ? 'O código tem 6 números.' : erroConta({ erro: 'email' }); return; }
      if (!novo && v === SC.email()) { msg.textContent = erroConta({ erro: 'mesmo-email' }); return; }
      bt.disabled = true; bt.textContent = novo ? 'Confirmando…' : 'Enviando…';
      (novo ? SC.trocarEmail(v) : SC.pedirTrocaEmail(v)).then(function (j) {
        if (!j.ok) { falhou(j); if (novo) inp.select(); return; }
        if (!novo) return folhaTrocaEmail(v);
        conta('perfil/email-trocado'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        folhaConta(null, null, 'E-mail trocado. O seu perfil continua o mesmo.');
      }).catch(function () { falhou(null); });
    };
    if (novo) {
      f.querySelector('#pf-outro').onclick = function () { SC.pedirTrocaEmail(novo).then(function (j) { msg.textContent = j.ok ? 'Mandei outro código.' : erroConta(j); }).catch(function () { msg.textContent = erroConta(null); }); };
      f.querySelector('#pf-trocar').onclick = function () { folhaTrocaEmail(); };
    }
  }
  // clique nos botões do perfil (linhas do resumo, Voltar, Sair, Apagar)
  document.addEventListener('click', function (e) {
    var b = EM_WEB && e.target.closest('[data-pf]'); if (!b) return;
    var a = b.getAttribute('data-pf'), SC = window.SpotPerfil;
    if (a === 'sair' && SC) { SC.sair(); return folhaConta(null, null, 'Você saiu deste celular. Suas escolhas continuam aqui.'); }
    if (a === 'apelido' || a === 'email' || a === 'telefone') {
      if (a === 'telefone' && SC && !SC.logado()) a = 'email'; // o telefone fica na conta: primeiro o e-mail
      if (a === 'email' && SC && SC.logado()) return folhaTrocaEmail();
      return folhaPasso(a, { seguir: true });
    }
    folhaConta(a === 'perfil' ? null : a);
  });

  // ---------- Cadastro em passos (14/12, pedido do Diego) ----------
  // Um campo por tela, com o $pot no alto, a barra de quanto falta, Continuar e Pular. Ao terminar um passo, segue
  // para o próximo que falta; no fim volta ao resumo do Perfil. Quem pula recebe um lembrete do $pot dias depois.
  var PF_PASSOS = ['apelido', 'email', 'telefone'];
  function faltaNoPerfil() {
    var SC = window.SpotPerfil; if (!SC) return [];
    return PF_PASSOS.filter(function (x) { return x === 'apelido' ? !(SC.nome && SC.nome()) && !SC.apelido() || (SC.precisaEscolherArroba && SC.precisaEscolherArroba()) : x === 'email' ? !SC.logado() : !SC.telefone(); });
  }
  function regLembrete() { try { return JSON.parse(localStorage.getItem('spot-convite-perfil')) || { n: 0, ult: 0 }; } catch (e) { return { n: 0, ult: 0 }; } }
  function marcarLembrete(extra) { var g = regLembrete(); g.ult = Date.now(); for (var k in extra) g[k] = extra[k]; try { localStorage.setItem('spot-convite-perfil', JSON.stringify(g)); } catch (e) {} }
  var PF_OLHOS = { apelido: 'wink', email: 'think', codigo: 'focus', telefone: 'wide' };
  function folhaPasso(passo, op) {
    var SC = window.SpotPerfil; if (!SC) return;
    op = op || {};
    conta('perfil/passo/' + passo);
    var falta = faltaNoPerfil(), n = passo === 'codigo' ? 2 : PF_PASSOS.indexOf(passo) + 1;
    var pularTxt = op.primeira && passo === 'apelido' ? 'Agora não' : falta.length ? 'Pular' : 'Voltar';
    var barra = PF_PASSOS.map(function (x, i) { return '<b class="' + (falta.indexOf(x) < 0 ? 'ok' : '') + (i + 1 === n ? ' aqui' : '') + '"></b>'; }).join('');
    var restam = falta.filter(function (x) { return x !== (passo === 'codigo' ? 'email' : passo); }).length;
    var cab = '<div class="pf-passos"><span class="pn-spot pf-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('pp-') : '') + '</span>' +
      '<div class="pf-prog"><small>' + (falta.length ? 'Passo ' + n + ' de 3' + (restam === 0 ? ' · falta pouco' : '') : 'Perfil completo') + '</small><i class="pf-barra">' + barra + '</i></div></div>';
    cab += '<p class="pf-ok-msg pf-ok-cima" role="status">' + esc(op.aviso || '') + '</p>';
    var corpo, rodape = '<p class="alerta-msg" id="pf-msg" role="status" aria-live="polite"></p>';
    if (passo === 'apelido') corpo = '<h3 class="pf-h">Como posso te chamar?</h3>' +
      '<label class="campo-valor pf-campo"><input id="pf-nome" maxlength="40" autocomplete="given-name" autocapitalize="words" placeholder="Seu nome" value="' + esc(SC.nome ? SC.nome() : '') + '" aria-label="Seu nome"></label>' +
      campoApelido(SC.arroba ? SC.arroba() : SC.apelido()) + '<p class="folha-nota" id="pf-arr-st" role="status" aria-live="polite">O @ é só seu: ninguém mais no app usa o mesmo.</p>' +
      (SC.arroba && SC.arroba() ? '<p class="folha-nota pf-nota14">Você troca de @ uma vez a cada 14 dias. O antigo fica guardado para você nesse prazo.</p>' : '') +
      rodape + '<button class="folha-ok" type="button" id="pf-ok">Continuar</button><button class="folha-leve" type="button" id="pf-pular">' + pularTxt + '</button>' +
      '<p class="folha-nota">' + (SC.logado() ? 'O nome e o @ ficam na sua conta e voltam em outro celular.' : 'O nome fica neste celular.') + ' Dá para mudar o nome quando quiser, tocando em Mesa, na barra de baixo.</p>';
    else if (passo === 'email') corpo = '<h3 class="pf-h">Quer guardar seu perfil?</h3>' +
      '<p class="pf-txt">Sem senha. Mando um código para o seu e-mail e, se trocar de celular, tudo volta com ele.</p>' +
      '<label class="campo-valor pf-campo"><input id="pf-email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" placeholder="seu@email.com" value="' + esc(op.email || '') + '" aria-label="E-mail"></label>' +
      '<label class="pf-aceite"><input type="checkbox" id="pf-aceite"><span>Li e aceito os ' + LINKS_TERMOS + '.</span></label>' +
      rodape + '<button class="folha-ok" type="button" id="pf-ok">Enviar código</button><button class="folha-leve" type="button" id="pf-pular">' + pularTxt + '</button>';
    else if (passo === 'codigo') corpo = '<h3 class="pf-h">Digite o código</h3>' +
      '<p class="pf-txt">Mandei para <b>' + esc(op.email) + '</b>. Vale por 10 minutos. Se não chegar, veja o lixo eletrônico.</p>' +
      '<label class="campo-valor pf-campo pf-cod"><input id="pf-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="Código de 6 dígitos"></label>' +
      rodape + '<button class="folha-ok" type="button" id="pf-ok">Entrar</button>' +
      '<div class="pf-dois"><button class="folha-leve" type="button" id="pf-outro">Mandar outro</button><button class="folha-leve" type="button" id="pf-trocar">Trocar e-mail</button></div>';
    else corpo = '<h3 class="pf-h">Quer que a Mesa fale com você?</h3>' +
      '<label class="campo-valor pf-campo pf-tel"><input id="pf-tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(27) 99999-0000" value="' + esc(foneBR(SC.telefone())) + '" aria-label="Telefone"></label>' +
      '<p class="folha-nota">Use um número seu. Ele não é confirmado por código e só serve para a Mesa falar com você.</p>' +
      '<label class="pf-aceite"><input type="checkbox" id="pf-contato"' + (SC.aceitaContato() ? ' checked' : '') + '><span>Aceito que o Diego me procure, pelo <span class="pf-nb">(27) 9 8114&#8209;5854</span>, para saber da minha experiência no app. Dá para desmarcar quando quiser.</span></label>' +
      rodape + '<button class="folha-ok" type="button" id="pf-ok">Concluir</button><button class="folha-leve" type="button" id="pf-pular">' + pularTxt + '</button>';
    var f = abrirFolha(cab + corpo, passo === 'telefone' && !!op.aviso);
    var svg = f.querySelector('.pf-spot svg'); spotVivo(svg, 'pp-', { olhos: PF_OLHOS[passo] || 'wink', semAntena: true });
    var msg = f.querySelector('#pf-msg'), bt = f.querySelector('#pf-ok'), pular = f.querySelector('#pf-pular');
    // depois de um passo: o próximo que falta (sem voltar aos anteriores), ou o resumo
    var seguir = function (feito, aviso) {
      var fl = faltaNoPerfil(), i = PF_PASSOS.indexOf(feito), prox = null;
      if (op.seguir || op.primeira) for (var k = i + 1; k < 3; k++) if (fl.indexOf(PF_PASSOS[k]) >= 0) { prox = PF_PASSOS[k]; break; }
      if (prox === 'telefone' && !SC.logado()) prox = null; // telefone fica na conta: sem e-mail, termina aqui
      var foco = document.activeElement; if (foco && foco.blur && /INPUT/.test(foco.tagName)) foco.blur();
      if (prox) return folhaPasso(prox, { seguir: true, primeira: op.primeira, aviso: aviso });
      if (fl.length) marcarLembrete(); // pulou algo: o $pot lembra depois de alguns dias
      if (op.primeira && !fl.length) { fecharFolha(); return; }
      var NOME_PF = { apelido: faltaSoArroba() ? 'o @' : 'o nome', email: 'o e-mail', telefone: 'o telefone' };
      folhaConta(null, null, aviso || (fl.length ? (AG2 ? 'Anotado. Quando quiser, o próximo é ' + NOME_PF[fl[0]] + '.' : 'Pronto. Quando quiser, é só completar aqui.') : 'Perfil completo. Obrigado!'));
    };
    if (pular) pular.onclick = function () {
      conta('perfil/pular/' + passo);
      if (op.primeira && passo === 'apelido') { marcarLembrete(); fecharFolha(); return; }
      seguir(passo);
    };
    if (passo === 'apelido') {
      // 18/12 (Diego): nome para o app chamar a pessoa, e o @ único, reservado no servidor
      var inp = f.querySelector('#pf-apelido'), nm = f.querySelector('#pf-nome'), st = f.querySelector('#pf-arr-st'), manual = !!inp.value, tv = null, vez = 0;
      var conferir = function () {
        clearTimeout(tv); var a = SC.normArroba(inp.value), n = ++vez;
        if (!inp.value) { st.textContent = 'O @ é só seu: ninguém mais no app usa o mesmo.'; return; }
        if (!SC.arrobaValido(a)) { st.textContent = 'Use de 3 a 20 letras ou números. Pode ter ponto e _.'; return; }
        tv = setTimeout(function () { SC.verArroba(a).then(function (j) { if (n !== vez) return; st.textContent = j.erro ? 'Sem internet agora. Confiro o @ quando ela voltar.' : j.livre ? '@' + j.arroba + (j.seu ? ' é seu.' : ' está livre.') : j.motivo === 'palavra' ? 'Escolha outro @, com o seu nome ou apelido.' : seuArroba(j.arroba || a) + (j.sugestoes && j.sugestoes.length ? ' Que tal @' + j.sugestoes.join(', @') + '?' : ''); }); }, 450);
      };
      // 22/12: o @ pode ser da própria pessoa, em outro celular: com o e-mail ele volta
      var seuArroba = function (j) { return '@' + j + ' já tem dono.' + (SC.logado() ? '' : ' Se é seu, entre com o seu e-mail e ele volta.'); };
      nm.oninput = function () { var ruim = window.SpotNome && SpotNome.ver(nm.value).motivo === 'nao'; msg.textContent = ruim ? SpotNome.RECADO : ''; if (!manual) { inp.value = ruim ? '' : SC.sugerirArroba(nm.value); conferir(); } };
      inp.oninput = function () { msg.textContent = ''; manual = !!inp.value; conferir(); };
      nm.onkeydown = function (e) { if (e.key === 'Enter') inp.focus(); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') bt.click(); };
      if (inp.value) conferir();
      bt.onclick = function () {
        if (window.SpotNome && SpotNome.ver(nm.value).motivo === 'nao') { msg.textContent = SpotNome.RECADO; nm.focus(); return; }
        var n = SC.definirNome(nm.value), a = SC.normArroba(inp.value);
        if (!n && !a) { msg.textContent = 'Escreva o seu nome ou toque em ' + pularTxt + '.'; return; }
        if (!a || a === (SC.arroba && SC.arroba())) { conta('perfil/apelido'); return seguir('apelido'); }
        if (!SC.arrobaValido(a)) { msg.textContent = 'Use de 3 a 20 letras ou números no @. Pode ter ponto e _.'; return; }
        bt.disabled = true;
        SC.reservarArroba(a).then(function (j) {
          bt.disabled = false;
          if (j.erro === 'prazo') { msg.textContent = 'Você trocou de @ há pouco. Dá para trocar de novo em ' + j.dias + (j.dias === 1 ? ' dia.' : ' dias.') + ' Seu @ continua @' + j.arroba + '.'; inp.value = j.arroba; st.textContent = ''; return; }
          if (j.erro === 'ocupado') { msg.textContent = j.motivo === 'palavra' ? 'Escolha outro @, com o seu nome ou apelido.' : seuArroba(a) + (j.sugestoes && j.sugestoes.length ? ' Que tal @' + j.sugestoes.join(', @') + '?' : ''); return; }
          try { localStorage.removeItem('spot-arroba-escolher'); } catch (e) {}
          conta('perfil/apelido'); seguir('apelido');
        });
      };
      return;
    }
    if (passo === 'email') {
      var em = f.querySelector('#pf-email'), ac = f.querySelector('#pf-aceite');
      ac.onchange = em.oninput = function () { msg.textContent = ''; };
      bt.onclick = function () {
        var e = em.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) { msg.textContent = erroConta({ erro: 'email' }); return; }
        if (!ac.checked) { msg.textContent = erroConta({ erro: 'aceite' }); return; }
        bt.disabled = true; bt.textContent = 'Enviando…';
        SC.pedirCodigo(e).then(function (j) { if (j.ok) folhaPasso('codigo', { email: e, seguir: op.seguir, primeira: op.primeira }); else { msg.textContent = erroConta(j); bt.disabled = false; bt.textContent = 'Enviar código'; } })
          .catch(function () { msg.textContent = erroConta(null); bt.disabled = false; bt.textContent = 'Enviar código'; });
      };
      return;
    }
    if (passo === 'codigo') {
      var cod = f.querySelector('#pf-cod');
      cod.oninput = function () { cod.value = cod.value.replace(/\D/g, '').slice(0, 6); msg.textContent = ''; if (cod.value.length === 6) bt.click(); };
      bt.onclick = function () {
        if (cod.value.length !== 6 || bt.disabled) { if (cod.value.length !== 6) msg.textContent = 'O código tem 6 números.'; return; }
        bt.disabled = true; bt.textContent = 'Entrando…';
        SC.entrar(op.email, cod.value).then(function (j) {
          if (!j.ok) { msg.textContent = erroConta(j); bt.disabled = false; bt.textContent = 'Entrar'; cod.select(); return; }
          if (j.restaurou) { ultimaChave = null; render(estado.dados); sincronizarAvisos(); }
          spotVivo(svg, 'pp-', { olhos: 'wide', semAntena: true });
          seguir('email', j.restaurou ? 'Pronto. Trouxe o que estava guardado na sua conta.' : 'E-mail confirmado. Seu perfil está guardado.');
        }).catch(function () { msg.textContent = erroConta(null); bt.disabled = false; bt.textContent = 'Entrar'; });
      };
      f.querySelector('#pf-outro').onclick = function () { SC.pedirCodigo(op.email).then(function (j) { msg.textContent = j.ok ? 'Mandei outro código.' : erroConta(j); }).catch(function () { msg.textContent = erroConta(null); }); };
      f.querySelector('#pf-trocar').onclick = function () { folhaPasso('email', { email: op.email, seguir: op.seguir, primeira: op.primeira }); };
      return;
    }
    var tel = f.querySelector('#pf-tel'), ct = f.querySelector('#pf-contato');
    tel.oninput = ct.onchange = function () { msg.textContent = ''; };
    bt.onclick = function () {
      var t = tel.value.replace(/[^\d+]/g, '');
      if (t && (t.length < 10 || t.length > 16)) { msg.textContent = 'Confira o telefone, com DDD.'; return; }
      if (ct.checked && !t) { msg.textContent = 'Para o Diego te procurar, informe o telefone com DDD.'; return; }
      SC.salvar({ telefone: t, contato: !!ct.checked });
      // salvar grava a conta quando o servidor responde; o resumo já mostra o que foi digitado
      try { var s = JSON.parse(localStorage.getItem('spot-conta')); if (s) { s.telefone = t; s.contato = !!ct.checked; localStorage.setItem('spot-conta', JSON.stringify(s)); } } catch (e) {}
      if (t) conta('perfil/telefone');
      seguir('telefone');
    };
  }
  // o $pot pergunta o apelido uma vez só, sem travar: é o primeiro passo do cadastro. "Agora não" fecha tudo.
  function perguntarApelido() {
    var SC = window.SpotPerfil; if (!SC || SC.apelido()) return;
    if (AG3) return; // 21/12 (Diego): sem barreira para entrar. O perfil vira um dos lembretes do $pot (podeLembrar)
    try { if (localStorage.getItem('spot-apelido-perguntou')) return; } catch (e) { return; }
    if (document.querySelector('.tour, .sr-ini, .sent, .sr-menu, #folha:not([hidden])') || (spot && spot.aberto && spot.aberto())) return setTimeout(perguntarApelido, 15000);
    try { localStorage.setItem('spot-apelido-perguntou', '1'); } catch (e) {}
    conta('perfil/pergunta');
    folhaPasso('apelido', { primeira: true });
  }
  // 14/12 (Diego): quem deixou o perfil pela metade recebe um lembrete do $pot, em balão, numa abertura tranquila:
  // 3 dias depois de pular, no máximo 2 vezes, nunca junto do convite dos alertas. "Completar" abre o passo que falta.
  function podeLembrarPerfil() {
    if (AG3 || !EM_WEB || !window.SpotPerfil || !spot || !faltaNoPerfil().length) return false;
    try { if (!localStorage.getItem('spot-apelido-perguntou')) return false; } catch (e) { return false; }
    var g = regLembrete(); return !g.fim && (g.n || 0) < 2 && !!g.ult && Date.now() - g.ult > 3 * 864e5;
  }
  function lembrarPerfil(origem) {
    if (!podeLembrarPerfil() || ocupado() || document.querySelector('.rc-fundo, .sroda, .tour')) return false;
    var r = retSpot(); if (!r) return false;
    var fl = faltaNoPerfil(), SC = window.SpotPerfil, g = regLembrete();
    marcarLembrete({ n: (g.n || 0) + 1 });
    conta('lembrete-perfil/' + (origem || 'abertura') + '/' + fl[0]);
    var t = fl[0] === 'apelido' ? ['Ainda não sei como te chamar.', 'Leva dez segundos e fica só neste celular.']
      : fl[0] === 'email' ? [(SC.apelido() ? nomeDaPessoa() + ', seu' : 'Seu') + ' perfil está só neste celular.', 'Com o e-mail, sem senha, ele volta se você trocar de celular.']
      : ['Falta pouco no seu perfil.', 'Deixe o telefone, se quiser que a Mesa fale com você.'];
    if (conversa) conversa.pausar(true);
    var o = document.createElement('div'); o.className = 'rc-fundo cvt-fundo';
    var sp = document.createElement('div'); sp.className = 'rc-spot'; sp.setAttribute('aria-hidden', 'true'); sp.innerHTML = SpotDesenho.svg('rc-');
    sp.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    var b = document.createElement('div'); b.className = 'sp-recado sp-convite pf-lembrete'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Completar o perfil');
    b.innerHTML = '<div class="spr-corpo"><span class="spr-t">' + esc(t[0]) + '</span><small>' + esc(t[1]) + '</small>' +
      '<i class="pf-barra pf-barra-bl">' + PF_PASSOS.map(function (x, i) { return '<b' + (i < PF_PASSOS.length - fl.length ? ' class="ok"' : '') + '></b>'; }).join('') + '</i>' +
      '<div class="cvt-bts"><button type="button" class="cvt-sim" data-lp-sim>Completar</button><button type="button" class="cvt-nao" data-lp-nao>Agora não</button></div></div>';
    o.appendChild(sp); o.appendChild(b); document.body.appendChild(o);
    esconderSpot(true); spotVivo(sp.querySelector('svg'), 'rc-', { olhos: 'wink' });
    posBalao(b, r);
    requestAnimationFrame(function () { o.classList.add('on'); b.classList.add('on'); });
    var fechado = false;
    var fim = function (depois) { if (fechado) return; fechado = true; o.classList.remove('on'); b.classList.remove('on'); setTimeout(function () { o.remove(); esconderSpot(false); if (conversa) conversa.pausar(estado.aba !== 'agora'); if (depois) depois(); }, 260); };
    o.addEventListener('click', function (e) {
      if (e.target.closest('[data-lp-sim]')) { conta('lembrete-perfil/completar'); fim(function () { folhaPasso(faltaNoPerfil()[0] || 'apelido', { seguir: true }); }); return; }
      if (e.target.closest('[data-lp-nao]')) { conta('lembrete-perfil/agora-nao'); fim(); return; }
      if (!e.target.closest('.pf-lembrete')) fim();
    });
    return true;
  }
  window.SpotLembrarPerfil = lembrarPerfil;
  if (EM_WEB) (function () {
    var t0 = Date.now(), tentar = function () {
      if (!podeLembrarPerfil()) return;
      if (podeConvidar()) return; // o convite dos alertas vem antes; o perfil fica para outra abertura
      if (estado.aba !== 'agora' || !estado.dados) return setTimeout(tentar, 5000);
      if (Date.now() - t0 < 25000 && conversa && !conversa.terminou()) return setTimeout(tentar, 4000);
      if (Date.now() - t0 > 180000) return;
      if (!lembrarPerfil('abertura')) setTimeout(tentar, 5000);
    };
    setTimeout(tentar, 14000);
  })();
  // 07/12 (Diego): "Falar com a Mesa" abre o WhatsApp com a mensagem pronta, dizendo que veio do app
  // 07/12 (Diego): texto fixo, exatamente este, sem acréscimos
  function msgContato() { return 'Olá, Diego. Vim pelo app do $pot e quero falar com a Mesa.'; }

  // 12/12 (Diego): checklist do evento de câmbio de cada perfil, ligada à data do fluxo (Meu dólar: tipo, valor e data).
  // Conforme a data chega (30 dias, 7 dias, véspera e no dia), os itens daquela fase aparecem. Linha discreta na Agora
  // com o próximo evento; tocar abre a folha. Itens para o Diego revisar. Sobe só depois que a Apple aprovar:
  // fica desligado até window.SPOT_CHECKLIST = true.
  var CHECK_FASES = [[30, 'Com antecedência'], [7, 'Na semana'], [1, 'Na véspera'], [0, 'No dia']];
  // 12/12 (Diego revisou): tom do app todo = a Mesa assessora a operação; nunca "feche o câmbio com a Mesa" nem nome de produto.
  var CHECK_MESA = 'Fale com a Mesa para assessorar você na sua operação';
  var CHECKLISTS = {
    viagem: { nome: 'da viagem', itens: [
      [30, 'passaporte', 'Confira a validade do passaporte e se o destino pede visto'],
      [30, 'quanto', 'Defina quanto vai levar em dólar e como: espécie, cartão pré-pago, conta global ou cartão de crédito'],
      [30, 'etapas', 'Considere comprar em etapas, para não depender da cotação de um dia só', 'alerta'],
      [30, 'iof', 'Compare o custo total de cada forma de levar o dinheiro, com o IOF'],
      [7, 'carregar', 'Carregue o cartão pré-pago ou a conta global com a parte que falta'],
      [7, 'banco', 'Avise o seu banco da viagem e confira o limite do cartão no exterior'],
      [1, 'embarque', 'Separe o passaporte e o cartão de embarque'],
      [1, 'especie', 'Separe uma parte em espécie para os primeiros gastos, como transporte e gorjeta']] },
    paga: { nome: 'do pagamento', itens: [
      [30, 'invoice', 'Confira a invoice: valor, moeda e data de vencimento'],
      [30, 'margem', 'Faça a conta em reais e veja em que taxa a sua margem zera'],
      [30, 'aviso', 'Crie um aviso de preço que protege a sua margem', 'alerta'],
      [7, 'docs', 'Separe os documentos: invoice, conhecimento de embarque e DI ou DUIMP, se já registrada'],
      [7, 'swift', 'Confirme os dados bancários do fornecedor: banco, SWIFT e IBAN ou ABA'],
      [1, 'horario', 'Confirme o horário e a data de liquidação do pagamento'],
      [0, 'mt103', 'Guarde o contrato e envie ao fornecedor o comprovante da remessa (SWIFT MT103)']] },
    recebe: { nome: 'do recebimento', itens: [
      [30, 'data', 'Confira com o cliente a data prevista do pagamento'],
      [30, 'custos', 'Faça a conta em reais e veja o que o recebimento precisa cobrir, como folha e fornecedores'],
      [30, 'aviso', 'Crie um aviso de preço que protege a sua margem', 'alerta'],
      [7, 'programou', 'Confirme com o cliente que o pagamento já foi programado'],
      [7, 'docs', 'Separe os documentos: fatura comercial, conhecimento de embarque e DU-E'],
      [1, 'mt103', 'Peça ao cliente o comprovante do envio (SWIFT MT103)'],
      [0, 'chegou', 'Confira a chegada do dinheiro e o valor creditado em reais']] },
    // 18/12 (Diego): pessoa que paga ou recebe em dólar não tem invoice, DI nem DU-E
    pagaPessoa: { nome: 'do pagamento', itens: [
      [30, 'conta', 'Faça a conta em reais e veja quanto o pagamento pesa no seu orçamento'],
      [30, 'aviso', 'Crie um aviso no preço bom para pagar', 'alerta'],
      [7, 'dados', 'Confira os dados de quem recebe: nome completo, banco, conta e SWIFT ou IBAN'],
      [7, 'custo', 'Compare o custo total do envio, com a taxa e o IOF'],
      [0, 'compr', 'Guarde o comprovante do envio']] },
    recebePessoa: { nome: 'do recebimento', itens: [
      [30, 'data', 'Confirme com quem paga a data prevista do envio'],
      [30, 'dados', 'Passe os seus dados certos: nome completo, banco, conta e SWIFT ou IBAN'],
      [30, 'aviso', 'Crie um aviso no preço bom para receber', 'alerta'],
      [1, 'mt103', 'Peça a quem enviou o comprovante do envio (SWIFT MT103)'],
      [0, 'compr', 'Guarde os comprovantes para a declaração do Imposto de Renda'],
      [0, 'chegou', 'Confira a chegada do dinheiro e o valor creditado em reais']] },
    familia: { nome: 'da remessa', itens: [
      [30, 'dados', 'Confira os dados de quem recebe: nome completo, banco, conta e SWIFT ou IBAN'],
      [7, 'aviso', 'Crie um aviso no preço bom para enviar', 'alerta'],
      [7, 'custo', 'Compare o custo total da remessa, com a taxa e o IOF'],
      [1, 'docs', 'Separe os documentos pedidos para a remessa'],
      [0, 'compr', 'Mande o comprovante para a família']] },
    investe: { nome: 'do investimento', itens: [
      [30, 'plano', 'Defina o valor a aplicar e confira se o seu perfil de investidor está atualizado'],
      [30, 'conta', 'Confira a conta de destino (corretora ou banco lá fora) e os dados para a transferência'],
      [7, 'aviso', 'Crie um aviso no preço de entrada', 'alerta'],
      [7, 'custo', 'Compare o custo total da remessa, com a taxa e o IOF'],
      [0, 'compr', 'Guarde contrato e comprovante para a declaração do Imposto de Renda']] },
    empresa: { nome: 'da remessa da empresa', itens: [
      [30, 'natureza', 'Defina se a remessa é de capital ou de lucro, e o valor'],
      [30, 'docs', 'Separe os documentos societários'],
      [7, 'aviso', 'Crie um aviso no preço que cabe no plano', 'alerta'],
      [7, 'swift', 'Confirme os dados bancários da empresa lá fora: banco, SWIFT e conta'],
      [1, 'horario', 'Confirme a natureza da operação e o horário do envio'],
      [0, 'compr', 'Guarde contrato e comprovante']] },
    mudanca: { nome: 'da mudança', itens: [
      [30, 'passaporte', 'Confira a validade do passaporte e o visto do país de destino'],
      [30, 'etapas', 'Defina quanto vai levar e em quantas etapas'],
      [30, 'conta', 'Abra ou confira a conta no país de destino'],
      [30, 'saida', 'Veja se cabe a Declaração de Saída Definitiva do País'],
      [7, 'aviso', 'Crie um aviso no preço que cabe no plano', 'alerta'],
      [7, 'docs', 'Separe identidade, comprovante da origem dos recursos e os dados da conta de destino'],
      [1, 'embarque', 'Separe o passaporte e o cartão de embarque']] },
    estudo: { nome: 'do intercâmbio', itens: [
      [30, 'passaporte', 'Confira a validade do passaporte e o visto de estudante'],
      [30, 'parcelas', 'Confira valores e datas das parcelas do curso e da moradia'],
      [30, 'formas', 'Defina quanto vai levar em cartão, conta global e espécie'],
      [7, 'aviso', 'Crie um aviso no preço que cabe no orçamento', 'alerta'],
      [7, 'escola', 'Separe a carta de aceite e os dados bancários da escola para pagar a mensalidade'],
      [1, 'banco', 'Avise o banco da viagem e confira o limite do cartão no exterior'],
      [1, 'embarque', 'Separe o passaporte e o cartão de embarque'],
      [0, 'pagar', 'Pague a parcela e guarde o comprovante']] },
    // 12/12 (Diego): compra ou venda de imóvel lá fora; o preço já vem em dólar
    imovel: { nome: 'da compra do imóvel', itens: [
      [30, 'contrato', 'Confira no contrato o valor em dólar, as parcelas e as datas de pagamento'],
      [30, 'reais', 'Faça a conta em reais e veja até que taxa o seu orçamento fecha'],
      [30, 'aviso', 'Crie um aviso de preço que protege o seu orçamento', 'alerta'],
      [30, 'origem', 'Separe o comprovante da origem dos recursos'],
      [7, 'dados', 'Confirme os dados bancários de quem vai receber: nome, banco, SWIFT e conta'],
      [1, 'horario', 'Confirme o horário e a data de liquidação do pagamento'],
      [0, 'compr', 'Guarde contrato e comprovantes para a declaração do Imposto de Renda']] },
    imovelVenda: { nome: 'da venda do imóvel', itens: [
      [30, 'contrato', 'Confira no contrato o valor em dólar e a data prevista do recebimento'],
      [30, 'reais', 'Faça a conta em reais e veja quanto a venda vale hoje'],
      [30, 'aviso', 'Crie um aviso de preço para acompanhar o valor em reais', 'alerta'],
      [30, 'imposto', 'Converse com o seu contador sobre o imposto da venda'],
      [7, 'docs', 'Separe o contrato de venda e os documentos do imóvel'],
      [1, 'mt103', 'Peça o comprovante do envio do dinheiro (SWIFT MT103)'],
      [0, 'chegou', 'Confira a chegada do dinheiro e o valor creditado em reais']] }
  };
  function tipoCheck(v) {
    var t = tipoFluxo(v), p = perfil() || {};
    if (t === 'viagem') return 'viagem';
    if (AG3 && v.obj) p = { objetivo: v.obj };
    var pessoa = (AG3 && v.quem || quemSou()) === 'pessoa';
    if (t === 'receber') return p.objetivo === 'imovel' ? 'imovelVenda' : pessoa && (!p.objetivo || p.objetivo === 'recebe' || p.objetivo === 'paga') ? 'recebePessoa' : 'recebe';
    var o = CHECKLISTS[p.objetivo] && p.objetivo !== 'viagem' && p.objetivo !== 'recebe' ? p.objetivo : 'paga';
    return o === 'paga' && pessoa ? 'pagaPessoa' : o;
  }
  function lerChecks() { try { return JSON.parse(localStorage.getItem('spot-checks')) || {}; } catch (e) { return {}; } }
  function marcarCheck(fid, k, sim) { var c = lerChecks(); c[fid] = c[fid] || {}; if (sim) c[fid][k] = Date.now(); else delete c[fid][k]; try { localStorage.setItem('spot-checks', JSON.stringify(c)); } catch (e) {} }
  // o evento mais próximo com a lista dele
  // 13/12 (Diego): antes só valia conta até 30 dias; a de 11/03 (88 dias) caía em "Anote em Meu dólar", como se nada
  // estivesse anotado. Agora qualquer conta com data futura monta a checklist, e "Com antecedência" já abre (dá para
  // começar a preparar); semana, véspera e dia abrem no tempo deles.
  // 16/12 (Diego escolheu "uma checklist por conta"): cada conta com data tem a sua. Sem argumento vale a conta
  // escolhida no Meu dólar (estado.ckConta) ou a mais próxima; eventoCheck(false) é sempre a mais próxima; eventoCheck(id), aquela conta.
  function contasComData() { return vencs().filter(function (x) { return x.data && diasAte(x.data) >= 0; }); }
  function eventoCheck(id) {
    if (window.SPOT_CHECKLIST === false) return null;
    var fut = contasComData(), qual = id === false ? null : id || estado.ckConta;
    // a checklist é a do objetivo escolhido (o histórico não puxa a dele)
    if (AG3 && !id) { var ce = contaDoTopo(); if (!ce || !ce.id || !ce.venc) return null; qual = ce.id; }
    var v = (qual && fut.filter(function (x) { return x.id === qual; })[0]) || fut[0];
    if (!v) return null;
    var tp = tipoCheck(v), cl = CHECKLISTS[tp], n = diasAte(v.data), feitos = lerChecks()[v.id || v.data] || {}, primeira = CHECK_FASES[0][0];
    var itens = cl.itens.map(function (it) { return { d: it[0], k: it[1], t: it[2], acao: it[3] || '', aberto: n <= it[0] || it[0] === primeira, ok: !!feitos[it[1]] }; });
    return { v: v, fid: v.id || v.data, tipo: tp, nome: cl.nome, n: n, itens: itens };
  }
  function tituloCheck(ev) { return 'Até ' + ev.nome.replace(/^do /, 'o ').replace(/^da /, 'a ') + ' · ' + ev.v.data.slice(8, 10) + '/' + ev.v.data.slice(5, 7); }
  function vistosCheck() { try { return JSON.parse(localStorage.getItem('spot-check-vistos')) || {}; } catch (e) { return {}; } }
  function marcarVisto(fid, fases) { var v = vistosCheck(); v[fid] = v[fid] || {}; fases.forEach(function (d) { v[fid][d] = 1; }); try { localStorage.setItem('spot-check-vistos', JSON.stringify(v)); } catch (e) {} }
  // conclui (ou desfaz) todos os itens de uma etapa
  function concluirFase(ev, d, sim) { ev.itens.forEach(function (x) { if (x.d === +d) marcarCheck(ev.fid, x.k, sim); }); conta('checklist/fase-' + (sim ? 'feita' : 'desfeita')); }
  function quandoCheck(n) { return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em ' + n + ' dias'; }
  // 13/12 (Diego): conta anotada sem data (no Meu dólar ou só o valor da tela de entrada). Todas as telas que leem o
  // Meu dólar usam esta, para nenhuma dizer "anote" quando a pessoa já anotou.
  function contaSemData() {
    var vs = vencs(), v = vs.filter(function (x) { return x && x.valor && !x.data; })[0];
    if (v) return v;
    var p = perfil();
    return !vs.length && p && p.valor && p.lado !== 'acompanha' ? { id: 'perfil', lado: p.lado, tipo: p.objetivo === 'viagem' ? 'viagem' : null, valor: p.valor, moeda: p.moeda, data: '' } : null;
  }
  function checkLinha() {
    var ev = eventoCheck(false); if (!ev) return '';
    var abertos = ev.itens.filter(function (x) { return x.aberto; }), f = abertos.filter(function (x) { return !x.ok; }).length;
    if (!f && ev.n > 0) return '';
    return '<button type="button" class="pp-linha" data-check><span class="pp-t">Checklist ' + esc(ev.nome) + '</span><small>' + quandoCheck(ev.n) + (f ? ' · ' + (f === 1 ? 'falta 1' : 'faltam ' + f) : ' · tudo feito') + '</small><b aria-hidden="true">›</b></button>';
  }
  // 12/12 (Diego): na checklist, o $pot troca a bandeira dos EUA (ao lado da nota) por uma figura do perfil
  // 12/12 (Diego): figuras com volume, brilho e sombra, como nas referências que ele mandou (desenho próprio, em SVG)
  var FIG_DEFS = '<defs><linearGradient id="ckf-av" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C9D2DE"/></linearGradient><linearGradient id="ckf-az" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4D86D6"/><stop offset="1" stop-color="#1D4C9A"/></linearGradient><linearGradient id="ckf-vm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E5584B"/><stop offset="1" stop-color="#A62E25"/></linearGradient><linearGradient id="ckf-pt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3D44"/><stop offset="1" stop-color="#0E0F12"/></linearGradient><linearGradient id="ckf-vd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FD68D"/><stop offset="1" stop-color="#1E8E4D"/></linearGradient><linearGradient id="ckf-ou" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#D49A1E"/></linearGradient><filter id="ckf-sb" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="1.2" stdDeviation="1" flood-color="#0A1A2E" flood-opacity=".45"/></filter></defs>';
  var CHECK_FIG = {
    // avião de lado, subindo: fuselagem branca com brilho, janelas, asa e cauda azuis
    aviao: '<g filter="url(#ckf-sb)" transform="rotate(-14 16 11)"><path d="M3 11.2c0-1.3 1.1-2.2 2.6-2.2h17.6c2.4 0 4.8 1 5.8 2.2-1 1.2-3.4 2.2-5.8 2.2H5.6C4.1 13.4 3 12.5 3 11.2z" fill="url(#ckf-av)" stroke="#9AA8BA" stroke-width=".4"/><path d="M5 9.1 2.2 3.6h2.4l4.6 5.5z" fill="url(#ckf-az)"/><path d="M12.5 12.6 9 20h3l6.3-7.4z" fill="url(#ckf-az)"/><path d="M13.5 9.2 11 5.2h2.2l4 4z" fill="#3D6FB8"/><g fill="#24518F"><circle cx="11" cy="10.6" r=".65"/><circle cx="13" cy="10.6" r=".65"/><circle cx="15" cy="10.6" r=".65"/><circle cx="17" cy="10.6" r=".65"/><circle cx="19" cy="10.6" r=".65"/></g><path d="M24.6 10.1c1.2 0 2.4.4 3 .9h-2.6z" fill="#24518F"/><path d="M6 9.6h16" stroke="#fff" stroke-width=".6" opacity=".9"/></g>',
    // barras verdes subindo, seta branca com contorno e moedas
    grafico: '<g filter="url(#ckf-sb)"><ellipse cx="6" cy="18.6" rx="3.6" ry="1.3" fill="#B8861A"/><rect x="2.4" y="15" width="7.2" height="3.6" fill="url(#ckf-ou)"/><ellipse cx="6" cy="15" rx="3.6" ry="1.3" fill="#FFE9A8"/><rect x="11" y="12" width="4" height="7.6" rx=".8" fill="url(#ckf-vd)"/><rect x="16.5" y="8.5" width="4" height="11.1" rx=".8" fill="url(#ckf-vd)"/><rect x="22" y="4.5" width="4" height="15.1" rx=".8" fill="url(#ckf-vd)"/><path d="M3 11.5l7-4.6 4.2 2.2 8.8-7" fill="none" stroke="#0E3B22" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/><path d="M3 11l7-4.6 4.2 2.2 8.8-7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.6 1.4h4v4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>',
    // capelo preto com brilho no tampo e borla dourada
    chapeu: '<g filter="url(#ckf-sb)"><path d="M7.5 10.5v5.2c2.2 1.8 5.1 2.6 8 2.6s5.8-.8 8-2.6v-5.2l-8 3.2z" fill="url(#ckf-pt)"/><path d="M15.5 2.6 29 8.2l-13.5 5.6L2 8.2z" fill="#25272C"/><path d="M15.5 3.4 26.6 8.2 15.5 12.8 4.4 8.2z" fill="url(#ckf-pt)"/><path d="M6.5 8l9-3.6" stroke="#fff" stroke-width=".7" opacity=".35"/><circle cx="15.5" cy="8.2" r=".9" fill="url(#ckf-ou)"/><path d="M15.5 8.2l8.2 1.6v6.4" fill="none" stroke="url(#ckf-ou)" stroke-width="1"/><path d="M22.6 16h2.2l.5 3.4h-3.2z" fill="url(#ckf-ou)"/></g>',
    // contêiner com frente e lateral, ondulação e seta num círculo branco
    sai: '<g filter="url(#ckf-sb)"><path d="M3 6.5 7 3h20l-4 3.5z" fill="#E87A6F"/><path d="M23 6.5 27 3v13l-4 3.5z" fill="#8E2820"/><rect x="3" y="6.5" width="20" height="13" fill="url(#ckf-vm)"/><path d="M6 8v10M9 8v10M17 8v10M20 8v10" stroke="#7E1F18" stroke-width=".9" opacity=".6"/><circle cx="13" cy="13" r="4.2" fill="#fff"/><path d="M13 15.6v-5M10.8 12.4 13 10.2l2.2 2.2" fill="none" stroke="#A62E25" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>',
    entra: '<g filter="url(#ckf-sb)"><path d="M3 6.5 7 3h20l-4 3.5z" fill="#7FA9E6"/><path d="M23 6.5 27 3v13l-4 3.5z" fill="#173E7E"/><rect x="3" y="6.5" width="20" height="13" fill="url(#ckf-az)"/><path d="M6 8v10M9 8v10M17 8v10M20 8v10" stroke="#123A77" stroke-width=".9" opacity=".6"/><circle cx="13" cy="13" r="4.2" fill="#fff"/><path d="M13 10.4v5M10.8 13.6 13 15.8l2.2-2.2" fill="none" stroke="#1D4C9A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>',
    // dois adultos e uma criança, com volume
    familia: '<g filter="url(#ckf-sb)"><circle cx="7" cy="5" r="3" fill="url(#ckf-az)"/><path d="M2 19v-5.2C2 10.6 4.2 9 7 9s5 1.6 5 4.8V19z" fill="url(#ckf-az)"/><circle cx="22" cy="5" r="3" fill="url(#ckf-vm)"/><path d="M17 19v-5.2c0-3.2 2.2-4.8 5-4.8s5 1.6 5 4.8V19z" fill="url(#ckf-vm)"/><circle cx="14.5" cy="10.4" r="2.3" fill="url(#ckf-vd)" stroke="#fff" stroke-width=".6"/><path d="M11 20v-3.4c0-2.4 1.6-3.6 3.5-3.6s3.5 1.2 3.5 3.6V20z" fill="url(#ckf-vd)" stroke="#fff" stroke-width=".6"/><path d="M5.2 3.6a2 2 0 0 1 2.6-.6M20.2 3.6a2 2 0 0 1 2.6-.6" stroke="#fff" stroke-width=".7" fill="none" opacity=".6"/></g>',
    // casa com telhado vermelho, paredes claras com volume, porta e janela azuis
    casa: '<g filter="url(#ckf-sb)"><path d="M4 10.5 15 2.5l11 8v1.4H4z" fill="url(#ckf-vm)"/><path d="M6 11.6h18v8.4H6z" fill="url(#ckf-av)" stroke="#9AA8BA" stroke-width=".4"/><path d="M24 11.6l2-.6v8.2l-2 .8z" fill="#AEB8C6"/><rect x="13" y="14" width="4.2" height="6" rx=".6" fill="url(#ckf-az)"/><rect x="7.8" y="13.4" width="3.6" height="3.2" rx=".5" fill="url(#ckf-az)"/><rect x="19" y="13.4" width="3.6" height="3.2" rx=".5" fill="url(#ckf-az)"/><path d="M8.5 13.9h2.2" stroke="#fff" stroke-width=".5" opacity=".5"/><rect x="20" y="3.6" width="2.4" height="4" fill="#8E2820"/></g>',
    // "Offshore" numa plaquinha azul com brilho
    offshore: '<g filter="url(#ckf-sb)"><rect x="0" y="2" width="34" height="13" rx="3.5" fill="url(#ckf-az)"/><rect x="1.2" y="3" width="31.6" height="4.6" rx="2.3" fill="#fff" opacity=".18"/><text x="17" y="11.6" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="7.6" font-weight="800" fill="#fff">Offshore</text></g>'
  };
  var FIG_DO_TIPO = { viagem: 'aviao', mudanca: 'aviao', investe: 'grafico', estudo: 'chapeu', paga: 'sai', recebe: 'entra', pagaPessoa: 'sai', recebePessoa: 'entra', empresa: 'offshore', familia: 'familia', imovel: 'casa', imovelVenda: 'casa' }; // 12/12 (Diego): quem paga, o dinheiro sai (seta para cima); quem recebe, entra
  function figuraCheck(svg, pre, tipo) {
    var f = CHECK_FIG[FIG_DO_TIPO[tipo]]; if (!svg || !f) return;
    var sym = svg.querySelector('#' + pre + 'v-note-mix'), g = sym && sym.querySelector('g[transform^="translate(24 29)"]'); if (!g) return;
    sym.setAttribute('overflow', 'visible'); g.setAttribute('transform', tipo === 'empresa' ? 'translate(10 28) rotate(-6) scale(1.05)' : 'translate(14 20) scale(1.15)');
    g.innerHTML = FIG_DEFS + f;
    var ba = svg.querySelector('#' + pre + 'badge-art'); if (ba) { ba.setAttribute('x', '206'); ba.setAttribute('y', '14'); ba.setAttribute('width', '136'); ba.setAttribute('height', '136'); }
  }
  // 16/12 (Diego): no Meu dólar o $pot de cima também leva na cabeça a figura do lado que a pessoa marcou no perfil
  // (como na checklist). Ao sair da aba, volta a nota com a bandeira dos EUA.
  function tipoMeu() {
    // 19/12 (Diego): na tela simples, a figura da cabeça segue a conta que está na tela inicial (Pagamento, Recebimento ou Viagem)
    if (estado.aba === 'agora' && telaSimples()) { var ct = contaDoTopo(), cv = ct && ct.origem === 'venc' && vencs().filter(function (x) { return x.id === ct.id; })[0];
      if (cv) { var tf = tipoFluxo(cv); return tf === 'viagem' ? 'viagem' : tf === 'receber' ? 'recebe' : 'paga'; } }
    var ev = eventoCheck(false); if (ev) return ev.tipo;
    var p = perfil() || {};
    if (FIG_DO_TIPO[p.objetivo] && p.objetivo !== 'imovel') return p.objetivo;
    return p.lado === 'recebe' ? 'recebe' : p.lado === 'paga' || p.lado === 'ambos' ? 'paga' : null;
  }
  var figMeuOrig = null;
  function figuraMeu(on) {
    var svg = spot && spot.el && spot.el.querySelector('svg.spot-svg'); if (!svg) return;
    var pre = spot.prefixo, sym = svg.querySelector('#' + pre + 'v-note-mix'), ba = svg.querySelector('#' + pre + 'badge-art');
    // só os filhos diretos: depois da 1ª figura, 'g:last-of-type' achava um <g> de dentro dela e a cabeça não mudava mais (19/12)
    var g = sym && sym.querySelector(':scope > g:last-of-type'); if (!g || !ba) return;
    if (!figMeuOrig) figMeuOrig = { t: g.getAttribute('transform'), h: g.innerHTML, ba: ['x', 'y', 'width', 'height'].map(function (a) { return ba.getAttribute(a); }) };
    g.setAttribute('transform', figMeuOrig.t); g.innerHTML = figMeuOrig.h;
    var nota = sym.querySelector(':scope > g:first-of-type'); if (nota) nota.style.display = '';
    ['x', 'y', 'width', 'height'].forEach(function (a, i) { ba.setAttribute(a, figMeuOrig.ba[i]); });
    var tp = on && tipoMeu();
    svg.classList.toggle('com-figura', !!tp); document.body.classList.toggle('na-meu', !!tp);
    if (tp) {
      figuraCheck(svg, pre, tp);
      // 16/12 (Diego): "informações embaralhadas na cabeça". No Meu dólar fica só a figura do lado, grande e no
      // centro da plaquinha (sem a nota de dólar atrás); o número de novidades da Mesa some nesta aba
      if (nota && nota !== g) nota.style.display = 'none';
      g.setAttribute('transform', tp === 'empresa' ? 'translate(4 16) scale(1.2)' : 'translate(6 10) scale(1.22)');
    }
  }
  var figOrig = {};
  function figuraNaCabeca(svg, pre, tp) {
    var sym = svg && svg.querySelector('#' + pre + 'v-note-mix'), ba = svg && svg.querySelector('#' + pre + 'badge-art'), bd = svg && svg.querySelector('#' + pre + 'badge');
    var g = sym && sym.querySelector('g:last-of-type'); if (!g || !ba) return;
    var o = figOrig[pre] || (figOrig[pre] = { t: g.getAttribute('transform'), h: g.innerHTML, ba: ['x', 'y', 'width', 'height'].map(function (a) { return ba.getAttribute(a); }) });
    g.setAttribute('transform', o.t); g.innerHTML = o.h; ['x', 'y', 'width', 'height'].forEach(function (a, i) { ba.setAttribute(a, o.ba[i]); });
    var nota = sym.querySelector('g:first-of-type'); if (nota) nota.style.display = '';
    if (bd) bd.style.display = tp ? '' : 'none';
    svg.classList.toggle('com-figura', !!tp); // o desenho do $pot esconde a etiqueta a cada troca de olhos; a classe segura
    if (!tp) return;
    figuraCheck(svg, pre, tp);
    if (nota && nota !== g) nota.style.display = 'none';
    g.setAttribute('transform', tp === 'empresa' ? 'translate(4 16) scale(1.2)' : 'translate(6 10) scale(1.22)');
  }
  function cabCheck(titulo, sub) {
    return '<div class="fc-cab ck-cab"><span class="fc-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('ck-') : '') + '</span><div><h3>' + titulo + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><button type="button" class="fc-x" data-fechar aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
  }
  function vivoCheck(f, tipo) { var sv = f && f.querySelector('.fc-spot svg'); if (!sv) return; spotVivo(sv, 'ck-', { etiqueta: 'note-us' }); figuraCheck(sv, 'ck-', tipo); }
  var CHECK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 8.4 2.6 2.6L12 5.6"/></svg>';
  // ---------- Meu dólar (aba, 15/12) ----------
  // Diego: compacto, sem blocos grandes. Hierarquia: a conta mais próxima no alto, o alerta de preço em evidência,
  // a checklist dentro (com aviso opcional por fase, nunca cadeado) e as contas com o + para anotar outra.
  var FASE_AVISO = { 30: '30 dias antes', 7: '7 dias antes', 1: 'na véspera', 0: 'no dia' };
  var I_ALARME = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.2 1.6M4.5 5.5l3-2.5M19.5 5.5l-3-2.5"/></svg>';
  function alarmesCheck() { try { return JSON.parse(localStorage.getItem('spot-check-alarmes')) || {}; } catch (e) { return {}; } }
  // 17/12 (Diego, TestFlight): "os relógios no checklist não têm função". O relógio vira um botão com texto: apagado diz
  // "Avisar"; ligado mostra o dia do aviso em verde ("Aviso 03/02"). Ao tocar, uma nota curta confirma o que vai acontecer.
  // No app do iPhone o aviso é marcado no próprio aparelho (chega com o app fechado, às 9h do dia).
  function diaAvisoFase(ev, d) {
    var dt = new Date(ev.v.data + 'T12:00:00-03:00'); dt.setDate(dt.getDate() - d);
    var iso = dt.toISOString().slice(0, 10), hj = hojeBR(); return iso < hj ? hj : iso;
  }
  function botaoAlarme(ev, d) {
    var on = !!(alarmesCheck()[ev.fid] || {})[d], dia = diaAvisoFase(ev, d);
    return '<button type="button" class="ck-alarme' + (on ? ' on' : '') + '" data-ck-alarme="' + d + '" data-fid="' + esc(ev.fid) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Aviso ligado para ' + dataBR(dia) + '. Tocar para desligar' : 'Me avisar ' + FASE_AVISO[d]) + '">' + I_ALARME + '<span>' + (on ? (dia === hojeBR() ? 'Aviso hoje' : 'Aviso ' + dataBR(dia)) : 'Avisar') + '</span></button>';
  }
  function evPorFid(fid) { var v = contasComData().filter(function (x) { return (x.id || x.data) === fid; })[0]; return v ? eventoCheck(v.id) : null; }
  // nota curta no pé da tela (some sozinha)
  function notinha(txt) {
    var t = document.querySelector('.notinha'); if (t) t.remove();
    t = document.createElement('div'); t.className = 'notinha'; t.setAttribute('role', 'status'); t.innerHTML = txt; document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('on'); });
    setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 300); }, 3200);
  }
  function lembreteNativo(ev, d, on) {
    var N = window.SpotNativo; if (!N || !N.pedir) return;
    var id = 'check-' + ev.fid + '-' + d;
    if (!on) { N.pedir('lembrete-tirar', { lembrete: id }).catch(function () {}); return; }
    var nomeF = (CHECK_FASES.filter(function (fs) { return fs[0] === d; })[0] || [0, ''])[1];
    N.pedir('lembrete', { lembrete: id, dia: diaAvisoFase(ev, d), hora: 9, titulo: 'Mesa de Câmbio • $pot avisa', texto: 'Hora da etapa "' + nomeF + '" da sua checklist: ' + nomeFluxo(ev.v) + ', ' + quandoCheck(diasAte(ev.v.data) - Math.max(0, diasAte(diaAvisoFase(ev, d)))) + '.' }).catch(function () {});
  }
  function conferirAlarmesCheck() { contasComData().forEach(function (v) { try { alarmeDaConta(eventoCheck(v.id)); } catch (e) {} }); }
  function alarmeDaConta(ev) {
    if (!ev) return;
    var al = alarmesCheck(), meus = al[ev.fid] || {}, disp = meus.disparou || {};
    var fase = CHECK_FASES.filter(function (fs) { return meus[fs[0]] && !disp[fs[0]] && ev.n <= fs[0]; }).pop();
    if (!fase) return;
    disp[fase[0]] = Date.now(); meus.disparou = disp; al[ev.fid] = meus; try { localStorage.setItem('spot-check-alarmes', JSON.stringify(al)); } catch (e) {}
    var faltam = ev.itens.filter(function (x) { return x.d === fase[0] && !x.ok; }).length;
    avisoGrande({ id: 'checklist-' + fase[0], conta: ev.v.id, eti: 'Sua checklist · ' + dataBR(ev.v.data), olhos: 'focus', titulo: 'Hora da etapa "' + fase[1] + '"',
      html: '<b>' + esc(nomeFluxo(ev.v)) + '</b>, de <b>' + esc(valorTxt(ev.v)) + '</b>, é ' + quandoCheck(ev.n) + '. ' + (faltam ? (faltam === 1 ? 'Falta 1 item' : 'Faltam ' + faltam + ' itens') + ' desta etapa.' : 'Esta etapa já está feita.') + ' Quer falar com a Mesa sobre a sua operação?',
      whats: msgFluxo(ev.v), extras: [{ t: 'Ver a checklist', fn: function () { conta('checklist/aviso'); estado.ckConta = ev.v.id; setTimeout(folhaCheck, 320); } }] });
  }
  // 16/12 (Diego): marcar a etapa sem ter visto os itens: o $pot avisa, sem impedir
  function avisoFase(ev, d, n) {
    var nomeF = (CHECK_FASES.filter(function (fs) { return fs[0] === d; })[0] || [0, 'esta etapa'])[1];
    var f = abrirFolha('<div class="ilha mu-aviso-fase"><p><b>' + esc(nomeF) + '</b> tem ' + (n === 1 ? '1 item' : n + ' itens') + ' que você ainda não abriu.</p><p class="mu-aviso-sub">Pode concluir assim mesmo. Se quiser, dê uma olhada antes.</p>' +
      '<div class="pe-bts"><button type="button" class="folha-leve" data-check data-check-fase="' + d + '">Ver os itens</button><button type="button" class="folha-ok" data-mu-fase-sim="' + d + '">Concluir etapa</button></div></div>', true, 'clara');
    conta('checklist/aviso-sem-ver');
    return f;
  }
  // 16/12: cada conta futura mostra o andamento da sua checklist na lista de vencimentos
  function ckDaConta(v) {
    if (!v.data || diasAte(v.data) < 0) return '';
    var e = eventoCheck(v.id); if (!e || e.v.id !== v.id) return '';
    var f = e.itens.filter(function (x) { return x.ok; }).length;
    return '<small class="mu-ct-ck">Checklist ' + f + ' de ' + e.itens.length + '</small>';
  }
  // 21/12 (Diego): a aba Objetivo da reformulação, como a prévia aprovada (agora-v7): um objetivo só, grande, com o
  // mini gráfico da TRAJETÓRIA REAL do dólar desde o dia em que a pessoa anotou (não é ilustração): a cotação anotada,
  // o fechamento de cada dia útil depois dela (dias guardados do app; sem eles, a PTAX do arquivo do ano) e o dólar de
  // agora. A linha na cor do bolso; a linha amarela tracejada é o alerta; a cinza pontilhada, a cotação anotada.
  // Embaixo: Meu alerta e Checklist com anel, "se o dólar subir/cair 1%" e o $pot com a figura do lado na cabeça.
  // 22/12 (Diego, 7h19: "abri hoje de manhã e ele falava de hoje"): o último ponto levava a hora do CELULAR, e o fechamento
  // de ontem virava "hoje, 7h15" e "agora". Agora todo preço leva a hora em que foi observado (cotacao.observadoEm).
  function diaObj(iso) {
    var hoje = hojeBR(), n = Math.round((new Date(hoje + 'T12:00:00-03:00') - new Date(iso + 'T12:00:00-03:00')) / 864e5);
    return n === 0 ? 'hoje' : n === 1 ? 'ontem' : iso.slice(8, 10) + '/' + iso.slice(5, 7);
  }
  // com a hora só em hoje e ontem; nos outros dias basta a data
  function quandoObj(t) { var iso = new Date(+t).toISOString(), q = diaObj(F.dataISO(iso)); return /\//.test(q) ? q : q + ', ' + horaDe(iso).replace(/h00$/, 'h'); }
  function precoObj() {
    var c = (estado.dados && estado.dados.cotacao) || {}, t = c.observadoEm ? +new Date(c.observadoEm) : NaN; if (isNaN(t)) t = Date.now();
    var dia = F.dataISO(new Date(t).toISOString()), deHoje = dia === hojeBR(), idade = Date.now() - t;
    var nd = Math.round((new Date(hojeBR() + 'T12:00:00-03:00') - new Date(dia + 'T12:00:00-03:00')) / 864e5);
    return { t: t, dia: dia, hoje: deHoje, rot: deHoje && idade < 20 * 60000 ? 'agora' : quandoObj(t), fech: nd > 1 && nd < 7 ? NOME_DIA[new Date(dia + 'T12:00:00-03:00').getUTCDay()] : diaObj(dia) };
  }
  // o preço na tela é mais antigo que a anotação (anotou à noite, ou antes das 9h): ainda não há "desde que anotou"
  function semPrecoNovo(p) { return !!(p && p.em && precoObj().t < +new Date(p.em)); }
  function trajetoriaObjetivo(p, cot) {
    if (!p || !p.cotAnotada || cot == null) return [];
    var emT = p.em ? +new Date(p.em) : 0, d0 = emT ? F.dataISO(new Date(emT).toISOString()) : null, hoje = hojeBR(), pts = [];
    if (!d0 || d0 > hoje) return [];
    var ag = precoObj();
    pts.push({ t: emT, v: p.cotAnotada, q: quandoObj(emT) });
    if (ag.t <= emT) return pts;
    if (d0 === hoje) {
      // anotou hoje: a linha do dia depois da anotação
      ((estado.dados && estado.dados.serie) || []).forEach(function (x) { var t = +new Date(x.em); if (x.valor != null && t > emT && t < ag.t) pts.push({ t: t, v: x.valor, q: quandoObj(t) }); });
    } else {
      var ano = {}; ((EXTRA.ano && EXTRA.ano.pontos) || []).forEach(function (x) { if (x && x.d && x.v != null) ano[x.d] = x.v; });
      var dias = {}; Object.keys(EXTRA.dias || {}).forEach(function (iso) { var dd = EXTRA.dias[iso], sr = (dd && dd.serie) || [], u = sr.length ? sr[sr.length - 1].valor : dd && dd.cotacao && dd.cotacao.valor; if (u != null) dias[iso] = u; });
      var k = new Date(d0 + 'T12:00:00-03:00'), fim = new Date(hoje + 'T12:00:00-03:00');
      for (k = new Date(+k + 864e5); k < fim; k = new Date(+k + 864e5)) {
        var iso = k.toISOString().slice(0, 10), w = k.getUTCDay(); if (w === 0 || w === 6 || iso >= ag.dia) continue; // o dia do preço da tela entra uma vez só, no fim
        var v = dias[iso] != null ? dias[iso] : ano[iso]; if (v != null) pts.push({ t: +new Date(iso + 'T17:00:00-03:00'), v: v, q: diaObj(iso) });
      }
      // e o caminho de hoje (até 12 pontos da linha do dia)
      var sh = ((estado.dados && estado.dados.serie) || []).filter(function (x) { return x.valor != null && F.dataISO(x.em) === hoje; }), passo = Math.max(1, Math.ceil(sh.length / 12));
      sh.forEach(function (x, i) { if (i % passo === 0 && +new Date(x.em) < ag.t) pts.push({ t: +new Date(x.em), v: x.valor, q: quandoObj(+new Date(x.em)) }); });
    }
    pts.push({ t: ag.t, v: cot, q: quandoObj(ag.t), rot: ag.rot });
    return pts;
  }
  function graficoObjetivo(p, cot, al, cls) {
    var pts = trajetoriaObjetivo(p, cot); if (pts.length < 2) return '';
    var W = 320, H = 92, vs = pts.map(function (x) { return x.v; }).concat([p.cotAnotada]), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    // o alerta entra na escala só se estiver perto (até o dobro da faixa); longe, vira uma seta na borda
    // 21/12 (Diego: "o gráfico está tudo reto"): o alerta só entra na escala se estiver dentro da faixa do preço (mais 30%); longe, vira a etiqueta da borda
    var alV = al ? al.valor : null, faixa = Math.max(hi - lo, cot * 0.002) * 0.3, alDentro = alV != null && alV >= lo - faixa && alV <= hi + faixa;
    if (alDentro) { lo = Math.min(lo, alV); hi = Math.max(hi, alV); }
    var pad = (hi - lo) * 0.12 || cot * 0.001; lo -= pad; hi += pad;
    var t0 = pts[0].t, t1 = pts[pts.length - 1].t, X = function (t) { return ((t - t0) / ((t1 - t0) || 1) * (W - 8) + 2).toFixed(1); }, Y = function (v) { return (H - 4 - (v - lo) / (hi - lo) * (H - 8)).toFixed(1); };
    var d = pts.map(function (x, i) { return (i ? 'L' : 'M') + X(x.t) + ' ' + Y(x.v); }).join(''), ult = pts[pts.length - 1];
    var cor = cls === 'up' ? '#FF6B6B' : '#3DDC97';
    var alL = alDentro ? '<line x1="0" x2="' + W + '" y1="' + Y(alV) + '" y2="' + Y(alV) + '" class="mu3-g-al"/>' : '';
    var alS = alV != null && !alDentro ? '<span class="mu3-g-fora">alerta ' + (alV < lo ? '↓' : '↑') + ' ' + F.num(alV, 3) + '</span>' : '';
    var ini = p.em ? new Date(p.em) : null, iniTxt = ini ? (F.dataISO(ini.toISOString()) === hojeBR() ? 'anotado ' + horaDe(ini.toISOString()) : quandoObj(+ini)) : '';
    return '<span class="mu3-g" aria-hidden="true" data-pts="' + pts.length + '" data-ini="' + pts[0].v + '" data-fim="' + ult.v + '" data-vals="' + pts.map(function (x) { return x.v; }).join(' ') + '" data-qs="' + esc(pts.map(function (x) { return x.rot || x.q; }).join('|')) + '" data-xs="' + pts.map(function (x) { return (X(x.t) / W * 100).toFixed(2); }).join(' ') + '" data-ys="' + pts.map(function (x) { return (Y(x.v) / H * 100).toFixed(2); }).join(' ') + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<line x1="0" x2="' + W + '" y1="' + Y(p.cotAnotada) + '" y2="' + Y(p.cotAnotada) + '" class="mu3-g-anot"/>' + alL +
      '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>' +
      '<i class="mu3-g-pt" style="left:' + (X(ult.t) / W * 100).toFixed(2) + '%;top:' + (Y(ult.v) / H * 100).toFixed(2) + '%;background:' + cor + '"></i>' + alS +
      '<span class="mu3-g-x"><small>' + esc(iniTxt) + '</small><small>' + esc(ult.rot) + '</small></span></span>';
  }
  // 21/12 (Diego): ao passar o dedo no gráfico do Objetivo, mostra o preço e a data de cada ponto (tocar no gráfico não abre a conta)
  function riscoObj(g, ev) {
    var xs = g.dataset.xs.split(' ').map(Number), ys = g.dataset.ys.split(' ').map(Number), vs = g.dataset.vals.split(' ').map(Number), qs = g.dataset.qs.split('|');
    var r = g.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * 100, k = 0;
    xs.forEach(function (x, i) { if (Math.abs(x - px) < Math.abs(xs[k] - px)) k = i; });
    var m = g.querySelector('.mu3-g-mira'); if (!m) { m = document.createElement('span'); m.className = 'mu3-g-mira'; m.innerHTML = '<i></i><em></em><b></b>'; g.appendChild(m); }
    m.style.left = xs[k] + '%'; m.querySelector('em').style.top = ys[k] + '%';
    m.querySelector('b').innerHTML = 'R$ ' + F.num(vs[k], 3) + ' <small>' + esc((k === 0 ? 'anotado ' : '') + qs[k]) + '</small>';
    m.classList.toggle('dir', xs[k] > 60); g.classList.add('mirando');
    // 21/12 (Diego): o mesmo som (e a vibração) do gráfico da Agora, a cada ponto novo sob o dedo
    if (g._k !== k) { g._k = k; try { if (window.spotTique) window.spotTique(); } catch (x) {} }
  }
  (function () {
    var ativo = null, mexeu = false;
    document.addEventListener('pointerdown', function (e) { var g = e.target.closest && e.target.closest('#p-meu .mu3-g[data-xs]'); if (!g) return; ativo = g; mexeu = true; riscoObj(g, e); }, true);
    document.addEventListener('pointermove', function (e) { if (ativo) riscoObj(ativo, e); }, true);
    var fim = function () { if (!ativo) return; var g = ativo; ativo = null; setTimeout(function () { g.classList.remove('mirando'); var m = g.querySelector('.mu3-g-mira'); if (m) m.remove(); }, 1800); };
    document.addEventListener('pointerup', fim, true); document.addEventListener('pointercancel', fim, true);
    window.addEventListener('click', function (e) { if (mexeu && e.target.closest && e.target.closest('#p-meu .mu3-g')) { e.stopPropagation(); e.preventDefault(); } mexeu = false; }, true);
  })();
  function anelMu3(frac, cls) {
    var R0 = 21, C0 = 2 * Math.PI * R0;
    return '<svg class="mu3-anel ' + cls + '" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="' + R0 + '" class="mu3-anel-f"/><circle cx="26" cy="26" r="' + R0 + '" class="mu3-anel-v" stroke-dasharray="' + (C0 * Math.max(0, Math.min(1, frac))).toFixed(1) + ' ' + C0.toFixed(1) + '"/></svg>';
  }
  // 21/12 (Diego): convite em nome de quem chama. Vai só o nome, dentro do link (depois do #, que não chega ao servidor); nunca
  // valor, data ou objetivo. O nome digitado aqui fica neste aparelho (não entra na conta) para o próximo convite.
  function folhaConvite() {
    if (!window.SpotConvite) return;
    var n0 = ''; try { n0 = localStorage.getItem('spot-convite-nome') || ''; } catch (e) {}
    n0 = SpotConvite.limpar(n0 || (window.SpotPerfil && SpotPerfil.nome ? SpotPerfil.nome().split(' ')[0] : ''));
    var f = noPadrao() ? abrirFolha('<h3>Convidar alguém</h3><p class="n-tx">A pessoa abre o convite, vê o seu nome e começa a acompanhar o dólar com o $pot.</p>' + secN('O convite') +
      linhaN({ g: 'label', i: icN('gente'), t: 'Seu nome', s: '<span data-cvd-st role="status">Aparece só para quem abrir</span>', f: '<span class="n-v"><label><input id="cvd-nome" maxlength="' + SpotConvite.MAX + '" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" placeholder="Opcional" value="' + esc(n0) + '"></label></span>' }) +
      linhaN({ i: icN('mail'), t: 'A mensagem', s: '<span class="cvd-msg" data-cvd-msg></span>', f: 0 }) + '<button type="button" class="folha-ok" data-cvd-ir></button><button class="folha-leve" type="button" data-pn="painel">Voltar</button>', true) : abrirFolha('<div class="cvd"><div class="fa3-cab"><span class="fa3-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('cvd-') : '') + '</span><button type="button" class="fc-x" data-fechar aria-label="Fechar">' + I_X + '</button></div>' +
      '<h3 class="fa3-tit">Convidar alguém</h3><p class="fa3-txt">A pessoa abre o convite, vê o seu nome e começa a acompanhar o dólar com o $pot.</p>' +
      '<label class="cvd-campo"><span>Seu nome no convite</span><input id="cvd-nome" maxlength="' + SpotConvite.MAX + '" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" placeholder="Opcional" value="' + esc(n0) + '"></label>' +
      '<p class="fa3-rot">A mensagem</p><p class="cvd-msg" data-cvd-msg></p>' +
      '<button type="button" class="fa3-ok" data-cvd-ir></button><p class="fa3-nota" data-cvd-st role="status">O seu nome aparece só para quem abrir o convite.</p></div>', true, 'clara');
    if (!noPadrao()) f.classList.add('fa3-folha');
    spotVivo(f.querySelector('.fa3-spot svg'), 'cvd-');
    var i = f.querySelector('#cvd-nome'), b = f.querySelector('[data-cvd-ir]'), st0 = f.querySelector('[data-cvd-st]'), nota = st0.textContent, pinta = function () {
      var n = SpotConvite.limpar(i.value), ruim = SpotNome.ver(i.value).motivo === 'nao'; f.querySelector('[data-cvd-msg]').textContent = SpotConvite.texto(n);
      b.textContent = n || ruim ? 'Enviar convite' : 'Enviar sem nome'; b.disabled = ruim; st0.textContent = ruim ? SpotNome.RECADO : nota; st0.classList.toggle('cvd-ruim', ruim); };
    i.oninput = pinta; i.onkeydown = function (e) { if (e.key === 'Enter') i.blur(); }; pinta();
    b.onclick = function () {
      var n = SpotConvite.limpar(i.value), t = SpotConvite.texto(n), st = f.querySelector('[data-cvd-st]');
      try { if (n) localStorage.setItem('spot-convite-nome', n); else localStorage.removeItem('spot-convite-nome'); } catch (e) {}
      conta('convite/enviar' + (n ? '-com-nome' : ''));
      if (navigator.share) { navigator.share({ text: t }).catch(function () {}); return; }
      var cp = navigator.clipboard && navigator.clipboard.writeText(t); if (cp) cp.then(function () { st.textContent = 'Convite copiado. Cole na conversa.'; }, function () { st.textContent = 'Não consegui copiar. Selecione a mensagem acima.'; });
    };
  }
  function renderMeu3(d) {
    var pn = $('#p-meu'); if (!pn) return;
    var cot = cotAgora(), vs = vencs(), p = contaDoTopo(), top = p && p.id ? vs.filter(function (x) { return x.id === p.id; })[0] : null;
    // 22/12 (Diego): no pé volta a foto dele; o $pot sobe para o lado do título (o balão repetia o cartão Meu alerta)
    var h = '<div class="mu3-cab"><h1 class="mu3-tit">' + esc(titMeu()) + '</h1><span class="mu3-spot" aria-hidden="true"></span></div>';
    var al = alertas()[0] || null;
    if (p && p.valor && cot != null) {
      var cc = contaDe(p, cot), velho = semPrecoNovo(p), df = p.cotAnotada && !velho ? difDe(p, cot, p.cotAnotada) : null, pr = precoObj(), tp = TIPOS_FLUXO[tipoFluxo(top || p)] || null;
      var data = p.venc || (top && top.data) || '', n = data ? diasAte(data) : null;
      var esq = (tp ? tp.nome : 'Minha conta') + (tp === TIPOS_FLUXO.viagem || !tp ? ' · ' + (p.lado === 'recebe' ? 'eu recebo' : 'eu pago') : ''); // "Recebimento · eu recebo" repetia e quebrava em duas linhas
      var dir = data ? data.slice(8, 10) + '/' + data.slice(5, 7) + ' · ' + (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em ' + n + ' dias') : 'sem data';
      var dfTxt = df ? (Math.abs(df.v) < 1 ? 'R$ 0 desde ' : (df.v > 0 ? '▲ ' : '▼ ') + df.txt.replace(/ a (mais|menos)$/, '') + ' desde ') + quandoAnotou(p.em || Date.now()) : '';
      h += '<button type="button" class="mu3-hero" data-mu-conta="' + esc(p.id || '') + '"><span class="mu3-l1"><span>' + esc(esq) + '</span><span>' + esc(dir) + ' ›</span></span>' +
        '<b class="mu3-v">' + numUn(emBRL(p) ? 'R$ ' + F.num(p.valor, 0) : 'US$ ' + F.num(p.valor, 0)) + '</b>' +
        '<span class="mu3-hoje">' + (pr.hoje ? 'hoje ' : '') + (emBRL(p) ? 'compra' : 'dá') + ' <b>' + cc.txt + '</b> ' + (pr.hoje ? 'na cotação de referência' : 'no fechamento de ' + esc(pr.fech)) + '</span>' +
        graficoObjetivo(p, cot, al, df ? df.cls : 'dn') +
        (df ? '<span class="mu3-pe"><b class="c-' + (Math.abs(df.v) < 1 ? 'eq' : df.cls) + '">' + esc(dfTxt) + '</b><small>anotado a ' + F.num(p.cotAnotada, 3) + '</small></span>' : velho && p.cotAnotada ? '<span class="mu3-pe"><b class="c-eq">Sem preço novo ainda</b><small>anotado a ' + F.num(p.cotAnotada, 3) + '</small></span>' : '') + '</button>';
      // Meu alerta e Checklist
      var cAl;
      if (al) {
        var falta = (al.valor / cot - 1) * 100, base = 1 - Math.min(1, Math.abs(falta) / 2); // o anel enche quando o dólar chega perto do alerta (2% ou menos)
        cAl = '<button type="button" class="mu3-c mu3-c-al" data-mu-alerta><span class="mu3-c-h"><span class="mu3-rot mu3-rot-al">Meu alerta</span>' + anelMu3(base, 'al') + '</span>' +
          '<b>' + (al.dir === 'acima' ? 'Subir até' : 'Cair até') + '<br>R$ ' + F.num(al.valor, 3) + '</b><small>faltam ' + F.pct(Math.abs(falta)) + '</small></button>';
      } else cAl = '<button type="button" class="mu3-c mu3-c-al" data-mu-alerta><span class="mu3-c-h"><span class="mu3-rot mu3-rot-al">Meu alerta</span></span><b class="mu3-conv">Anotar alerta</b><small>eu aviso no seu preço</small></button>';
      var ev = eventoCheck(p.id || false), cCk = '';
      if (ev) {
        var tot = ev.itens.length, ok = ev.itens.filter(function (x) { return x.ok; }).length, prox = CHECK_FASES.filter(function (fs) { return ev.itens.some(function (x) { return x.d === fs[0] && !x.ok; }); })[0];
        cCk = '<button type="button" class="mu3-c" data-check><span class="mu3-c-h"><span class="mu3-rot">Checklist</span>' + anelMu3(tot ? ok / tot : 0, 'ck') + '</span><b>' + ok + ' de ' + tot + '</b><small>' + (prox ? 'próximo: ' + ({ 30: '30 dias antes', 7: '1 semana antes', 1: 'na véspera', 0: 'no dia' }[prox[0]] || esc(prox[1].toLowerCase())) : 'tudo feito') + '</small></button>';
      } else cCk = '<button type="button" class="mu3-c" data-mu-conta="' + esc(p.id || '') + '"><span class="mu3-c-h"><span class="mu3-rot">Checklist</span></span><b class="mu3-conv">Pôr a data</b><small>a lista vai até o dia</small></button>';
      h += '<div class="mu3-duo">' + cAl + cCk + '</div>';
      // 21/12 (Diego: "subir 1% e cair 1% dá o mesmo valor ao contrário, é lógico"): no lugar, o dólar mais barato e o mais
      // caro desde que a pessoa anotou, com o dia, e quanto a conta daria em cada um
      var tj = trajetoriaObjetivo(p, cot);
      if (tj.length >= 2) {
        var mn = tj.reduce(function (a, x) { return x.v < a.v ? x : a; }), mx = tj.reduce(function (a, x) { return x.v > a.v ? x : a; });
        var bx = function (rot, x) { var cx = contaDe(p, x.v); return '<div class="mu3-c"><span class="mu3-rot">' + esc(rot) + '</span><b>R$ ' + F.num(x.v, 3) + '</b><small>' + esc(x.q) + '<br>' + (emBRL(p) ? 'compraria ' : p.lado === 'recebe' ? 'valeria ' : 'custaria ') + esc(cx.txt).replace(/ /g, '&nbsp;') + '</small></div>'; };
        h += '<div class="mu3-duo mu3-se mu3-ext">' + bx('menor preço', mn) + bx('maior preço', mx) + '</div>';
      }
    } else {
      h += '<div class="mu3-hero mu3-vazio"><b>Quanto vale o seu dólar hoje?</b><p>Anote o valor e a data da sua conta em dólar. O $pot mostra quanto ela vale em reais e avisa antes do dia.</p><button type="button" class="mu-verde" data-mu-nova>Anotar valor e data</button></div>';
    }
    h += QUEM_RODAPE;
    // 21/12 (Diego): um objetivo só. Os anteriores ficam no histórico, só para consulta: o app não acompanha mais nenhum deles
    var hist = historico();
    h += '<section class="mu-contas mu-contas-fora mu3-outras">' +
      (p && p.valor ? '<button type="button" class="mu3-trocar" data-meu-lado>Trocar meu objetivo</button>' : '') +
      (hist.length ? '<div class="mu-sec-h mu3-hist-h"><h2>Histórico</h2></div><p class="mu3-hist-s">O $pot não acompanha mais estes.</p><ul class="mu3-hist">' + hist.slice(0, 20).map(function (v) {
        return '<li><span><b>' + esc(nomeFluxo(v)) + '</b><small>' + esc(v.fim ? 'encerrado em ' + dataBR(F.dataISO(new Date(v.fim).toISOString())) : (tipoFluxo(v) === 'viagem' ? 'viagem em ' : 'venceu em ') + dataBR(v.data)) + (v.alertas && v.alertas.length ? ' · alerta em ' + F.num(v.alertas[0], 3) : '') + '</small></span><span class="mu3-hist-v">' + esc(valorTxt(v)) + '</span></li>'; }).join('') + '</ul>' +
        (estado.limparHist ? '<div class="mu3-limpar"><span>Apagar o histórico?</span><button type="button" data-mu-limpar="nao">Cancelar</button><button type="button" class="sim" data-mu-limpar="sim">Apagar</button></div>' : '<button type="button" class="mu3-limpar-b" data-mu-limpar="1">Limpar histórico</button>') : '') +
      '</section><p class="folha-nota mu-nota">' + notaGuarda('alerta') + '</p>' + RODAPE_ABA;
    var rlM = $('#rolagem'), y0M = rlM && !pn.hidden && estado.aba === 'meu' ? rlM.scrollTop : 0;
    pn.innerHTML = telaUSD(h);
    if (y0M) rlM.scrollTop = y0M;
    try { var sp = pn.querySelector('.mu3-spot'); sp.innerHTML = SpotDesenho.svg('mu3-'); var sv = sp.querySelector('svg'); SpotDesenho.aplicar(sv, 'mu3-', { olhos: 'neutral', etiqueta: null, legenda: '' }); figuraNaCabeca(sv, 'mu3-', tipoMeu()); } catch (x) {}
  }
  function renderMeu(d) {
    if (AG3) return renderMeu3(d);
    var pn = $('#p-meu'); if (!pn) return;
    var cot = cotAgora(), vs = vencs(), fut = vs.filter(function (v) { return v.data && diasAte(v.data) >= 0; }), sd = contaSemData();
    var top = fut[0] || sd || null, ev = eventoCheck();
    // 16/12 (Diego, rodada 3): três blocos que abrem ao toque (Seu dólar, Alerta de preço, Checklist). Fechados,
    // mostram um resumo; assim a pessoa vê de cara que existem três coisas para olhar. Só um aberto por vez.
    var aberto = estado.muAberto || '', b1 = '', b2 = '', b3 = '', r1 = '', r2 = '', r3 = '';
    var h = '<div class="mu-cab"><div><h1 class="sec">' + esc(titMeu()) + '</h1><p class="sub">Seu dinheiro, sua data.</p></div><button type="button" class="mu-lado" data-meu-lado>' + rotuloLado() + '</button></div>';
    // 1. a conta mais próxima
    if (top) {
      var n = top.data ? diasAte(top.data) : null, cc = cot != null ? contaDe(top, cot) : null, df = cot != null && top.cotAnotada ? difDe(top, cot, top.cotAnotada) : null;
      // 16/12 (Diego): hierarquia no cartão. 1) de quem é a conta e quando vence; 2) o valor em dólar, grande;
      // 3) quanto vale em reais hoje; 4) o que mudou desde que anotou, na cor do bolso (quem paga: subiu = vermelho)
      var dfOk = df && Math.abs(df.v) >= 1;
      // 16/12 (Diego, referência Santander): etiqueta de estado no canto do bloco ("Vence em 36 dias")
      var vb = tipoFluxo(top) === 'viagem' ? 'Viaja' : tipoFluxo(top) === 'receber' ? 'Recebe' : 'Vence';
      r1 = top.data ? (n === 0 ? vb + ' hoje' : n === 1 ? vb + ' amanhã' : vb + ' em ' + n + ' dias') : 'Falta a data';
      var qa = quandoAnotou(top.em || Date.now()), anot = /^as /.test(qa) ? 'hoje' : qa === 'ontem' ? 'ontem' : 'em ' + qa;
      b1 += '<button type="button" class="mu-hero" data-mu-conta="' + esc(top.id || '') + '"><span class="mu-l1"><small>' + esc(nomeFluxo(top)) + '</small>' + (top.data ? '<i>' + (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em ' + n + ' dias') + ' · ' + dataBR(top.data).slice(0, 5) + '</i>' : '<i class="mu-falta">falta a data</i>') + '</span>' +
        '<b class="mu-v">' + numUn(valorTxt(top)) + '</b>' +
        '<span class="mu-venc">' + (top.data ? vb + ': ' + dataBR(top.data) + ' · ' : '') + 'Anotado ' + anot + '</span>' +
        // 16/12 (Diego): "texto colado no valor". Cada número ganha o seu rótulo em cima, lado a lado, com respiro
        (cc ? '<span class="mu-par"><span class="mu-hoje"><small>' + (emBRL(top) ? 'Em dólar hoje' : 'Em reais hoje') + '</small><strong>' + cc.txt + '</strong></span>' +
          (dfOk ? '<span class="mu-dif c-' + df.cls + '"><small>Desde ' + esc(quandoAnotou(top.em || Date.now())) + '</small><strong class="selo-var c-' + df.cls + '">' + (df.v > 0 ? '▲ ' : '▼ ') + esc(df.txt) + '</strong></span>' : '<span class="mu-dif"><small>Dólar agora</small><strong>R$ ' + F.num(cot, 4) + '</strong></span>') + '</span>' : '') +
        '<span class="mu-seta" aria-hidden="true">' + SETA_D + '</span>' +
        // 17/12 noite (Diego: "o usuário vê Seu dólar e não sabe que tem mais"): com duas contas ou mais, o pé do cartão
        // diz quantas são e quanto somam; a conta que vence primeiro continua grande, em cima
        (function () {
          var todas = fut.slice(); if (sd && todas.indexOf(sd) < 0) todas.push(sd);
          if (todas.length < 2) return '';
          var tl = totaisLado(todas, cot);
          return '<span class="mu-todas"><i class="mu-pilha" aria-hidden="true"></i><span><b>' + todas.length + ' contas</b>' +
            tl.map(function (c) { return ' · ' + c.rot.toLowerCase() + ' <b>' + esc(c.val) + '</b>'; }).join('') + '</span><em>Ver todas' + SETA_D + '</em></span>';
        })() + '</button>';
    } else {
      r1 = 'Anotar';
      b1 += '<div class="mu-hero mu-vazio"><b>Quanto vale o seu dólar hoje?</b><p>Anote o valor e a data da sua conta em dólar. O $pot mostra quanto ela vale em reais e avisa antes do dia.</p><button type="button" class="mu-verde" data-mu-nova>Anotar valor e data</button></div>';
    }
    // 2. alerta de preço em evidência
    var al = alertas();
    r2 = al.length ? 'R$ ' + F.num(al[0].valor, 3) + (al.length > 1 ? ' e mais ' + (al.length - 1) : '') : 'Criar';
    b2 += '<section class="mu-alerta">' +
      (al.length ? al.map(function (x) { var falta = cot ? (x.valor / cot - 1) * 100 : null;
        return '<button type="button" class="mu-al" data-mu-alerta><span class="mu-al-v">R$ ' + F.num(x.valor, 3) + '</span><span class="mu-al-t">' + (x.dir === 'acima' ? 'Avisar quando subir até' : 'Avisar quando cair até') + (falta != null ? '<small>falta ' + (falta > 0 ? 'subir ' : 'cair ') + F.pct(Math.abs(falta)) + '</small>' : '') + '</span></button>'; }).join('')
        : '<p class="mu-al-vazio">Escolha um preço e o $pot avisa quando o dólar chegar lá.</p>') + '<button type="button" class="mu-link" data-mu-alerta>' + (al.length ? 'Criar outro alerta' : 'Criar alerta') + '</button></section>';
    // 3. checklist. 16/12 (Diego): título principal que diz o que é (até o quê e quando); cada etapa mostra que abre
    // (seta e "ver os N itens"); a bolinha conclui a etapa inteira e, se a pessoa ainda não viu os itens, o $pot avisa,
    // mas deixa concluir (nada bloqueado)
    if (ev) {
      var tot = ev.itens.length, ok = ev.itens.filter(function (x) { return x.ok; }).length;
      r3 = ok + ' de ' + tot + ' feitos';
      // 16/12 (Diego escolheu "uma checklist por conta"): com duas ou mais contas com data, um seletor no alto troca de conta
      var cks = fut.length > 1 ? '<div class="mu-ck-contas" role="tablist">' + fut.map(function (v) {
        var evx = eventoCheck(v.id), fx = evx ? evx.itens.filter(function (x) { return x.ok; }).length : 0, sel = v.id === ev.v.id;
        return '<button type="button" role="tab" class="mu-ck-c' + (sel ? ' on' : '') + '" aria-selected="' + sel + '" data-mu-ck-conta="' + esc(v.id) + '"><b>' + esc(nomeFluxo(v)) + '</b><small>' + v.data.slice(8, 10) + '/' + v.data.slice(5, 7) + ' · ' + fx + ' de ' + (evx ? evx.itens.length : 0) + '</small></button>'; }).join('') + '</div>' : '';
      if (fut.length > 1) { var tf = 0, tt = 0; fut.forEach(function (v) { var x = eventoCheck(v.id); if (x) { tt += x.itens.length; tf += x.itens.filter(function (y) { return y.ok; }).length; } }); r3 = fut.length + ' contas · ' + tf + ' de ' + tt; }
      b3 += cks + '<section class="mu-check"><div class="mu-sec-h"><div><h2>' + esc(tituloCheck(ev)) + '</h2><small>' + ok + ' de ' + tot + ' feitos</small></div></div><i class="mu-barra"><i style="width:' + Math.round(ok / tot * 100) + '%"></i></i>' +
        CHECK_FASES.map(function (fs) {
          var its = ev.itens.filter(function (x) { return x.d === fs[0]; }); if (!its.length) return '';
          var f = its.filter(function (x) { return x.ok; }).length, on = !!(alarmesCheck()[ev.fid] || {})[fs[0]], feita = f === its.length;
          var sub = feita ? 'Feita' : (f ? f + ' de ' + its.length + ' feitos' : (its.length === 1 ? 'Ver 1 item' : 'Ver os ' + its.length + ' itens')) + '';
          return '<div class="mu-fase' + (feita ? ' feita' : '') + '"><button type="button" class="mu-circ-b" data-mu-fase-ok="' + fs[0] + '" aria-pressed="' + feita + '" aria-label="' + (feita ? 'Desmarcar a etapa ' : 'Concluir a etapa ') + fs[1] + '"><i class="mu-circ">' + (feita ? CHECK_SVG : '') + '</i></button>' +
            '<button type="button" class="mu-fase-b" data-check data-check-fase="' + fs[0] + '"><span><b>' + fs[1] + '</b><small>' + sub + '</small></span><span class="mu-fase-seta" aria-hidden="true">' + SETA_D + '</span></button>' + botaoAlarme(ev, fs[0]) + '</div>';
        }).join('') + '</section>';
    } else if (top && !top.data) {
      r3 = 'Falta a data';
      b3 += '<section class="mu-check"><button type="button" class="mu-sem-data" data-mu-conta="' + esc(top.id || '') + '"><span>Falta a data da conta</span><b>Pôr a data</b></button></section>';
    }
    // 4. contas e vencimentos, com o + para anotar outra
    var outras = vs.filter(function (v) { return !top || v.id !== top.id; });
    // 16/12 (Diego): título curto, sem explicar a opção; o + já diz que dá para anotar
    var bV = '<section class="mu-contas mu-contas-fora"><div class="mu-sec-h"><h2>' + (top ? 'Próximos vencimentos' : 'Vencimentos') + '</h2><button type="button" class="mu-mais" data-mu-nova aria-label="Anotar outra conta ou vencimento"><i></i></button></div>' +
      (outras.length ? outras.map(function (v) { var nn = v.data ? diasAte(v.data) : null;
        return '<button type="button" class="mu-ct' + (nn != null && nn < 0 ? ' passou' : '') + '" data-mu-conta="' + esc(v.id) + '">' + (v.data ? folhaData(v.data, 'fdata-m md-fdata') : '<span class="md-dia">sem<br>data</span>') + '<span class="mu-ct-t"><b>' + esc(nomeFluxo(v)) + '</b><small>' + esc(valorTxt(v)) + (v.data ? ' · ' + esc(prazoFluxo(v, nn)) : '') + '</small>' + ckDaConta(v) + '</span><span class="mu-ct-v">' + (cot != null ? contaDe(v, cot).txt : '') + '</span></button>'; }).join('')
        : '') + '</section>';
    if (!b3) { r3 = 'Anotar conta'; b3 = '<p class="mu-al-vazio">Anote uma conta com data e o $pot monta a lista do que fazer até o dia.</p>'; }
    var bloco = function (k, t, ic0, res, corpo) {
      // 16/12 (Diego): Seu dólar fica sempre aberto (é a informação principal, sem toque para ver); Alerta e Checklist abrem ao toque
      var fixo = k === 'conta', on = fixo || aberto === k;
      var ic1 = '<span class="mu-bic" aria-hidden="true"><svg viewBox="0 0 24 24">' + ic0 + '</svg></span><b>' + t + '</b>';
      return '<section class="mu-bloco' + (on ? ' aberto' : '') + (fixo ? ' fixo' : '') + '" data-bloco="' + k + '">' + (fixo ? '<div class="mu-bh">' + ic1 + (res && res !== 'Anotar' ? '<small class="mu-quando">' + res + '</small>' : '') + '</div>' : '<button type="button" class="mu-bh" data-mu-bloco="' + k + '" aria-expanded="' + on + '">' + ic1 + '<small>' + res + '</small><span class="mu-bseta" aria-hidden="true">' + SETA_D + '</span></button>') + (on ? '<div class="mu-bc">' + corpo + '</div>' : '') + '</section>';
    };
    // 16/12 Ideia 4 (referência Strava Progresso): Alerta e Checklist viram dois cartões compactos lado a lado, cada um
    // com o seu número principal (o preço do alerta; o anel da checklist). Tocar abre o conteúdo embaixo, na largura toda
    var IC_CK = '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="m7.5 8.6 1.4 1.4 2.4-2.6M7.5 14.6l1.4 1.4 2.4-2.6M13.5 9h3.5M13.5 15h3.5"/>';
    var al1 = alertas()[0], falta1 = al1 && cot ? (al1.valor / cot - 1) * 100 : null;
    var ckT = 0, ckF = 0; fut.forEach(function (v) { var x = eventoCheck(v.id); if (x) { ckT += x.itens.length; ckF += x.itens.filter(function (y) { return y.ok; }).length; } });
    var pct = ckT ? ckF / ckT : 0, R0 = 21, C0 = 2 * Math.PI * R0;
    var anel = '<svg class="mu-anel" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="' + R0 + '" class="mu-anel-f"/><circle cx="26" cy="26" r="' + R0 + '" class="mu-anel-v" stroke-dasharray="' + (C0 * pct).toFixed(1) + ' ' + C0.toFixed(1) + '"/></svg>';
    // o cartão do alerta já mostra tudo o que a lista mostraria: tocar abre direto a folha do alerta (sem repetir)
    var nAl = alertas().length;
    var cAl = '<button type="button" class="mu-mini mu-mini-al" data-mu-alerta><span class="mu-mini-h"><span class="mu-bic" aria-hidden="true"><svg viewBox="0 0 24 24">' + ICONES.alertas + '</svg></span>Alerta</span>' +
      (al1 ? '<b class="mu-mini-v">' + numUn('R$ ' + F.num(al1.valor, 3)) + '</b><small>' + (falta1 != null ? 'falta ' + (falta1 > 0 ? 'subir ' : 'cair ') + F.pct(Math.abs(falta1)) : 'preço do aviso') + (nAl > 1 ? ' · +' + (nAl - 1) : '') + '</small>'
        : '<b class="mu-mini-v mu-mini-conv">Criar alerta</b><small>o $pot avisa no preço</small>') + '</button>';
    var cCk = '<button type="button" class="mu-mini' + (aberto === 'check' ? ' on' : '') + '" data-mu-bloco="check" aria-expanded="' + (aberto === 'check') + '"><span class="mu-mini-h"><span class="mu-bic" aria-hidden="true"><svg viewBox="0 0 24 24">' + IC_CK + '</svg></span>Checklist</span>' +
      (ckT ? '<span class="mu-mini-anel">' + anel + '<span class="mu-mini-pc"><b>' + ckF + '</b><small>de ' + ckT + '</small></span></span><small>' + (fut.length > 1 ? fut.length + ' contas' : 'feitos') + '</small>'
        : '<b class="mu-mini-v mu-mini-conv">' + esc(r3) + '</b><small>lista até o dia</small>') + '</button>';
    var corpoDuo = aberto === 'check' ? b3 : '';
    // 18/12 (Diego, TestFlight): com o nome Meu objetivo, o bloco da conta vira "O objetivo", com o ícone de alvo da aba
    var nmB = nomeMeu(); if (nmB && nmB.aba !== 'Objetivo') nmB = null;
    h += '<div class="mu-blocos">' + bloco('conta', nmB ? 'O objetivo' : 'Seu dólar', nmB ? nmB.ic : ROT_IC.meu, r1, b1) +
      '<div class="mu-duo">' + cAl + cCk + '</div>' +
      (corpoDuo ? '<section class="mu-bloco aberto mu-duo-corpo" data-bloco="' + aberto + '"><div class="mu-bc">' + corpoDuo + '</div></section>' : '') + '</div>';
    // 5. atalhos lado a lado
    h += '<div class="mu-atalhos"><button type="button" data-calc>' + ic(ICONES.conta, 18) + '<span><b>Fazer a conta</b><small>Dólar em reais</small></span></button><button type="button" data-quem>' + ic(ICONES.falar, 18) + '<span><b>Falar com a Mesa</b><small>Assessoria na sua operação</small></span></button></div>' +
      (typeof bV === 'string' ? bV : '') + '<p class="folha-nota mu-nota">' + notaGuarda('alerta') + '</p>' + RODAPE_ABA;
    // 17/12 (Diego, TestFlight): marcar uma etapa da checklist fazia a tela pular. Redesenhar a aba não mexe na rolagem:
    // a tela fica onde estava (no iPhone, o botão tocado some com o redesenho e a página podia correr)
    var rlM = $('#rolagem'), y0M = rlM && !pn.hidden && estado.aba === 'meu' ? rlM.scrollTop : 0;
    pn.innerHTML = telaUSD(h);
    if (y0M) { rlM.scrollTop = y0M; var segura = function () { if (estado.aba === 'meu' && Math.abs(rlM.scrollTop - y0M) > 2) rlM.scrollTop = y0M; }; requestAnimationFrame(segura); setTimeout(segura, 120); }
    if (estado.aba === 'meu') try { figuraMeu(true); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var b;
    if ((b = e.target.closest('[data-ck-alarme]'))) {
      e.stopPropagation(); var al = alarmesCheck(), fid = b.dataset.fid, dd = b.dataset.ckAlarme; al[fid] = al[fid] || {};
      if (al[fid][dd]) delete al[fid][dd]; else { al[fid][dd] = 1; if (al[fid].disparou) delete al[fid].disparou[dd]; }
      try { localStorage.setItem('spot-check-alarmes', JSON.stringify(al)); } catch (x) {}
      var on = !!al[fid][dd]; conta('checklist/alarme-' + (on ? 'liga' : 'desliga'));
      var evA = evPorFid(fid);
      if (evA) {
        b.outerHTML = botaoAlarme(evA, +dd); lembreteNativo(evA, +dd, on);
        var diaA = diaAvisoFase(evA, +dd);
        notinha(on ? '<b>Aviso ligado</b> · o $pot avisa ' + (diaA === hojeBR() ? 'hoje' : 'em ' + dataBR(diaA)) + (window.SPOT_NATIVO ? ', às 9h' : ', quando você abrir o app') + '.' : 'Aviso desligado.');
      }
      if (estado.aba === 'meu') renderMeu(estado.dados);
      return;
    }
    if ((b = e.target.closest('[data-mu-fase-ok]'))) {
      e.stopPropagation(); var evc = eventoCheck(); if (!evc) return; var dd2 = +b.dataset.muFaseOk;
      var its2 = evc.itens.filter(function (x) { return x.d === dd2; }), feita2 = its2.every(function (x) { return x.ok; });
      if (feita2) { concluirFase(evc, dd2, false); renderMeu(estado.dados); return; }
      if (!(vistosCheck()[evc.fid] || {})[dd2]) { avisoFase(evc, dd2, its2.length); return; }
      concluirFase(evc, dd2, true); renderMeu(estado.dados); return;
    }
    if ((b = e.target.closest('[data-mu-fase-sim]'))) { e.stopPropagation(); var evs = eventoCheck(); if (evs) { concluirFase(evs, +b.dataset.muFaseSim, true); marcarVisto(evs.fid, [+b.dataset.muFaseSim]); } fecharFolha(); return; }
    if ((b = e.target.closest('[data-mu-ck-conta]'))) { e.stopPropagation(); estado.ckConta = b.dataset.muCkConta; estado.muAberto = 'check'; conta('meu/check-conta'); renderMeu(estado.dados); if (EM_WEB) try { reposicionar(60); } catch (x) {} return; }
    if ((b = e.target.closest('[data-mu-bloco]'))) {
      e.stopPropagation(); var k = b.dataset.muBloco; estado.muAberto = estado.muAberto === k ? '' : k;
      conta('meu/bloco-' + k); renderMeu(estado.dados);
      var sec = document.querySelector('#p-meu [data-bloco="' + k + '"]'), rol = $('#rolagem');
      if (sec && rol) { var r = sec.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 110) rol.scrollTop += r.top - 80; }
      if (EM_WEB) try { reposicionar(60); } catch (x) {} // o $pot acompanha, sem cobrir o bloco aberto
      return;
    }
    if (e.target.closest('[data-mu-alerta]')) { e.stopPropagation(); if (AG3) folhaAlerta3(alertas().length ? 0 : undefined); else folhaAlerta(); return; }
    if ((b = e.target.closest('[data-mu-limpar]'))) {
      e.stopPropagation(); estado.limparHist = b.dataset.muLimpar === '1';
      if (b.dataset.muLimpar === 'sim') { var fora = historico().map(function (x) { return x.id; }); gravarLista('spot-vencs', lerLista('spot-vencs').filter(function (x) { return fora.indexOf(x.id) < 0; })); conta('meu-dolar/limpou-historico'); }
      if (estado.dados) renderMeu(estado.dados); return;
    }
    if (AG3 && e.target.closest('[data-mu-nova]')) { e.stopPropagation(); telaInicial(true); return; }
    if (e.target.closest('[data-mu-nova]')) { e.stopPropagation(); meuDolar.form = 'venc'; folhaMeuDolar('venc'); return; }
    if ((b = e.target.closest('[data-mu-conta]'))) { e.stopPropagation(); meuDolar.form = null;
      // 17/12 noite (Diego): o cartão Seu dólar abre o Meu dólar com TODAS as contas (a pessoa vê que tem mais de uma);
      // cada conta da lista, e cada item de Próximos vencimentos, abre a Sua conta daquela conta
      var heroT = b.classList.contains('mu-hero'); meuDolar.abrir = heroT ? null : b.dataset.muConta || null; meuDolar.soProx = heroT ? null : b.dataset.muConta || null; folhaMeuDolar('venc', b.dataset.muConta === 'perfil' ? 'perfil' : null); return; }
  }, true);
  function folhaCheck(fase) {
    var ev = eventoCheck();
    if (!ev) { // 12/12 (Diego): a checklist virou botão na doca; sem operação com data nos próximos 30 dias, convida a anotar
      conta('toque/checklist-vazia'); var p0 = perfil() || {}, t0 = CHECKLISTS[p0.objetivo] ? p0.objetivo : (p0.lado === 'recebe' ? 'recebe' : 'paga');
      var sd = contaSemData(), corpo = sd
        ? '<p class="pp-vazia">Sua conta de <b>' + esc(valorTxt(sd)) + '</b> ainda está sem data. Ponha a data e eu monto a checklist com o que fazer com antecedência, na semana, na véspera e no dia.</p><button class="folha-ok" type="button" data-check-meu="' + esc(sd.id || '') + '">Pôr a data</button>'
        : '<p class="pp-vazia">Anote em ' + esc(titMeu()) + ' o valor e a data da sua operação. Eu monto a checklist e mostro o que fazer com antecedência, na semana, na véspera e no dia.</p><button class="folha-ok" type="button" data-check-meu>Anotar minha operação</button>';
      if (sd) conta('toque/checklist-sem-data');
      var f0 = abrirFolha(cabCheck('Checklist', 'O passo a passo da sua operação.') + '<div class="ilha pp-folha">' + corpo + '</div>', true, 'clara');
      vivoCheck(f0, t0); return;
    }
    conta('toque/checklist-' + ev.tipo);
    var v = ev.v, h = cabCheck('Checklist ' + esc(ev.nome), esc(nomeFluxo(v)) + ' de ' + valorTxt(v) + ', ' + quandoCheck(ev.n) + ' (' + v.data.slice(8, 10) + '/' + v.data.slice(5, 7) + ').') + '<div class="pp-folha" data-fid="' + esc(ev.fid) + '">';
    CHECK_FASES.forEach(function (fs) {
      var its = ev.itens.filter(function (x) { return x.d === fs[0]; }); if (!its.length) return;
      var aberta = AG2 || ev.n <= fs[0] || fs[0] === CHECK_FASES[0][0]; // 15/12 (Diego): nada bloqueado, nunca cadeado. 13/12: "Com antecedência" já abre mesmo longe da data
      h += '<p class="pp-fase' + (aberta ? '' : ' fecha') + '" data-fase="' + fs[0] + '">' + fs[1] + (AG2 ? botaoAlarme(ev, fs[0]) : '') + '</p><div class="pp-lista">' +
        its.map(function (x) { return '<div class="pp-item' + (x.ok ? ' ok' : '') + (aberta ? '' : ' fecha') + '"><button type="button" class="pp-c" data-check-item="' + x.k + '" aria-pressed="' + x.ok + '" aria-label="Marcar como feito"' + (aberta ? '' : ' disabled') + '>' + (x.ok ? CHECK_SVG : '') + '</button><span>' + esc(x.t) + '</span>' + (x.acao && aberta && !x.ok ? '<button type="button" class="pp-ir" data-check-acao="' + x.acao + '">' + (x.acao === 'alerta' ? 'Criar aviso' : 'Falar') + '</button>' : '') + '</div>'; }).join('') + '</div>';
    });
    h += '<p class="pp-nota">Lista de apoio. Cada operação tem as suas regras.</p></div>';
    var fc = abrirFolha(h, true, 'clara'); vivoCheck(fc, ev.tipo);
    // 16/12: aberta por uma etapa, vai direto a ela; o que a pessoa abriu conta como visto (a bolinha não pergunta de novo)
    marcarVisto(ev.fid, fase ? [+fase] : CHECK_FASES.map(function (fs) { return fs[0]; }));
    if (fase && fc) setTimeout(function () { var alvo = fc.querySelector('.pp-fase[data-fase="' + fase + '"]'); if (alvo) { alvo.scrollIntoView({ block: 'start' }); alvo.classList.add('pp-aceso'); } }, 120);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var b0, cm = e.target.closest('[data-check-meu]');
    if (cm) { e.stopPropagation(); fecharFolha(); var qual = cm.getAttribute('data-check-meu'); setTimeout(function () { meuDolar.aba = 'venc'; meuDolar.form = !qual && !vencs().length ? 'venc' : null; folhaMeuDolar('venc', qual || null); }, 260); return; }
    if ((b0 = e.target.closest('[data-check]'))) { e.stopPropagation(); folhaCheck(b0.dataset.checkFase); return; }
    // 15/12: o botão Meu dólar da doca e o cartão Meu dólar da Agora abrem o Meu dólar (as telas novas dele vêm depois)
    if (e.target.closest('[data-meu]')) { e.stopPropagation(); conta('toque/meu-dolar'); usou('vencs'); if (AG2) irPara('meu'); else folhaMeuDolar(); return; }
    if (e.target.closest('[data-ir-consulta]')) { e.stopPropagation(); irPara('consulta'); return; }
    var vmA = e.target.closest('[data-vm-abre]'); if (vmA) { vmA.classList.toggle('aberto'); return; }
    if (e.target.closest('[data-vem-ir]')) { e.stopPropagation(); conta('toque/vem-ai'); irPara('vem'); return; }
    if (e.target.closest('[data-fatos-ir]')) { e.stopPropagation(); conta('toque/todos-os-fatos'); irPara('mesa'); return; }
    var it = e.target.closest('[data-check-item]');
    if (it) { e.stopPropagation(); var fid = it.closest('[data-fid]').dataset.fid, on = it.getAttribute('aria-pressed') !== 'true'; marcarCheck(fid, it.dataset.checkItem, on); it.setAttribute('aria-pressed', on); it.innerHTML = on ? CHECK_SVG : ''; it.parentNode.classList.toggle('ok', on); var ir = it.parentNode.querySelector('.pp-ir'); if (ir) ir.hidden = on; var ln = document.querySelector('.pp-linha'); if (ln) { var nl = checkLinha(); if (nl) ln.outerHTML = nl; else ln.remove(); } return; }
    var ac = e.target.closest('[data-check-acao]');
    if (ac) { e.stopPropagation(); var a = ac.dataset.checkAcao; fecharFolha(); setTimeout(function () { if (a === 'alerta') folhaAlerta(); else folhaContato(); }, 260); }
  }, true);

  function folhaContato() {
    if (AG5_API) { folhaAg5('falar'); return; } // 26/12: um "Falar com a Mesa" só, o do menu novo
    conta('toque/falar-com-a-mesa'); usou('contato');
    if (!window.SPOT_FORM_CONTATO) {
      abrirFolha(cartaoDiego() + '<a class="folha-ok folha-wa" href="' + esc(linkWhats(msgContato())) + '" target="_blank" rel="noopener"><svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 20.4l1.3-4.3A8.6 8.6 0 1 1 8.1 19.3z" fill="#25D366"/><path fill="#fff" d="M9.2 8.6c.2-.5.5-.5.8-.5h.4c.2 0 .3.1.4.3l.6 1.5c.1.2 0 .4-.1.5l-.4.5c-.1.1-.1.3 0 .4.6 1 1.4 1.7 2.4 2.2.2.1.3.1.4 0l.5-.6c.1-.2.3-.2.5-.1l1.5.7c.2.1.3.2.3.4 0 .5-.2 1.1-.7 1.4-.5.3-1.3.5-2.6 0-2.1-.8-3.6-2.4-4.3-4-.4-.9-.3-1.7-.1-2.2z"/></svg>Chamar no WhatsApp</a>' +
        '<button class="folha-leve folha-ic" type="button" data-calc><span class="fl-spot" aria-hidden="true">' + (window.SpotDesenho ? SpotDesenho.svg('fc-') : '') + '</span>Simular quanto fica em reais</button>' +
        '<button class="folha-leve folha-ic" type="button" data-compartilhar><svg class="fl-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3 9.6 10.6M21.5 3l-7 18.3-3.3-8.1L3 9.9z"/></svg>Compartilhar o $pot</button>', true);
      try { var fcs = document.querySelector('.fl-spot svg'); if (fcs) SpotDesenho.aplicar(fcs, 'fc-', { olhos: 'neutral', etiqueta: null, legenda: '' }); } catch (e) {}
      return;
    }
    var f = abrirFolha(cartaoDiego() + '<div class="quem-corte"><h3>Mande uma mensagem</h3><p class="folha-sub">Deixe seu nome e telefone. O Diego responde pelo WhatsApp.</p></div>' +
      '<label class="campo"><span>Nome</span><input id="ct-nome" autocomplete="name"></label>' +
      '<label class="campo"><span>Telefone com DDD</span><input id="ct-tel" inputmode="tel" autocomplete="tel" placeholder="(11) 90000-0000"></label>' +
      '<label class="campo"><span>Mensagem</span><textarea id="ct-msg" rows="3" placeholder="Ex.: Quero orientação sobre uma remessa para os EUA"></textarea></label>' +
      '<label class="aceite"><input type="checkbox" id="ct-ok"> Aceito que a Mesa de Câmbio use meu nome e telefone para responder este contato.</label>' +
      '<button class="folha-ok" type="button" id="ct-enviar">Enviar para a Mesa</button><button class="folha-leve" type="button" data-fechar>Cancelar</button>', true);
    $('#ct-enviar').onclick = function () {
      var nome = $('#ct-nome').value.trim(), tel = $('#ct-tel').value.replace(/\D/g, ''), msg = $('#ct-msg').value.trim();
      if (!nome) return $('#ct-nome').focus(); if (tel.length < 10) return $('#ct-tel').focus(); if (!$('#ct-ok').checked) return $('#ct-ok').focus();
      var envio = window.SPOT_MENSAGENS ? fetch(window.SPOT_MENSAGENS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome: nome, telefone: tel, mensagem: msg }) }).then(function (r) { if (!r.ok) throw new Error(); }) : Promise.resolve();
      $('#ct-enviar').disabled = true; $('#ct-enviar').textContent = 'Enviando…';
      envio.then(function () {
        f.querySelector('.folha').innerHTML = '<span class="folha-pega" aria-hidden="true"></span><h3>Mensagem enviada</h3><p class="folha-sub">Obrigado, ' + esc(nome.split(' ')[0]) + '. A Mesa de Câmbio responde no seu WhatsApp.</p><button class="folha-ok" type="button" data-fechar>Fechar</button>';
      }).catch(function () { $('#ct-enviar').disabled = false; $('#ct-enviar').textContent = 'Não foi. Tentar de novo'; });
    };
  }
  var IC_WEB = {
    mexeu: '<svg viewBox="0 0 24 24"><path d="M13 3 5 13.5h6L10 21l8-11h-6z"/></svg>',
    alerta: '<svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
    partilha: '<svg viewBox="0 0 24 24"><path d="M12 3.5v11M8 7.2 12 3.5l4 3.7"/><path d="M7 10.5H5.5v9.5h13v-9.5H17"/></svg>',
    mesa: '<svg viewBox="0 0 24 24"><path d="M4.5 19.5l1.1-3.6A7.8 7.8 0 1 1 8.4 18.6z"/><path d="M9 11.5h6M9 8.5h4"/></svg>',
    novo: '<svg viewBox="0 0 24 24"><path d="M5 4.5h14v11H9.5L5 19.5z"/><path d="M9 9h6M9 12h4"/></svg>',
    conta: '<svg viewBox="0 0 24 24"><rect x="5.5" y="3.5" width="13" height="17" rx="2.5"/><path d="M8.5 7.5h7M8.5 11.5h1M11.5 11.5h1M14.5 11.5h1M8.5 14.5h1M11.5 14.5h1M14.5 14.5h1M8.5 17.5h1M11.5 17.5h4"/></svg>'
  };
  // Menu do $pot: uma linha de destaque quando há texto novo do Diego, e quatro atalhos com ícone.
  function acoesWeb() {
    var a = [{ chave: 'novo', classe: 'ac-novo', icone: IC_WEB.novo, rotulo: 'Texto novo do Diego', fn: function () { spot.fechar(); irPara('mexeu'); } },
      { icone: IC_WEB.mexeu, rotulo: 'Mexeu', fn: function () { spot.fechar(); irPara('mexeu'); } },
      { icone: IC_WEB.alerta, rotulo: 'Alerta', fn: function () { spot.fechar(); folhaAlerta(); } },
      // 04/12: Enviar saiu do menu (já está no topo de todas as abas) e deu lugar à calculadora
      { chave: 'calc', icone: IC_WEB.conta, rotulo: 'Conta', fn: function () { spot.fechar(); folhaCalc(); } },
      { icone: IC_WEB.mesa, rotulo: 'Falar', fn: function () { spot.fechar(); folhaContato(); } },
      // só na extensão: as opções de sempre, $pot nos sites ou só na barra
      { chave: 'mostrar', classe: 'ac-seg', rotulo: 'Mostrar na tela', fn: function () { if (web.mostrarNaTela) web.mostrarNaTela(true); } },
      { chave: 'barra', classe: 'ac-seg', rotulo: 'Só na barra', leve: true, fn: function () { if (web.mostrarNaTela) web.mostrarNaTela(false); } },
      { chave: 'lateral', classe: 'ac-volta', rotulo: 'Voltar para a lateral', leve: true, fn: function () { chrome.storage.local.set({ spotPos: { x: 14, desvio: 0 } }); if (web.mostrarNaTela) web.mostrarNaTela(true); } },
      { chave: 'volta', classe: 'ac-volta', rotulo: 'Voltar o $pot para o lugar', leve: true, fn: function () { web.pos = null; try { localStorage.removeItem('spot-pos'); } catch (e) {} spot.fechar(); colocarSpot(); } }];
    // no celular não há sites para o $pot acompanhar
    if (!temChrome) a = a.filter(function (x) { return ['mostrar', 'barra', 'lateral'].indexOf(x.chave) < 0; });
    return a;
  }
  // número de novidades no $pot (igual ao ícone da extensão no computador)
  var VIDA = null, novasAntes = null;
  function marcarSpot() {
    if (!spot || !EM_WEB) return;
    var n = qtosNovos();
    if (VIDA && novasAntes !== null && n !== novasAntes && spot.el.offsetWidth) VIDA.gesto(n > novasAntes ? 'novidade' : n ? 'conta' : 'feliz');
    novasAntes = n;
    var bd = spot.el.querySelector('.spot-n');
    if (!bd) { bd = document.createElement('span'); bd.className = 'spot-n'; bd.setAttribute('aria-hidden', 'true'); spot.el.querySelector('.sw-botao').appendChild(bd); }
    bd.textContent = AG5 && n > 9 ? '9+' : n; bd.hidden = !n;
    // com aviso de texto novo, o adesivo da cabeça sai para não poluir o $pot (pedido do Diego, 04/12)
    spot.el.classList.toggle('tem-novo', !!n);
    var nv = spot.el.querySelector('[data-chave="novo"]');
    if (nv) {
      nv.hidden = !n;
      var ult = estado.dados && estado.dados.diego && (estado.dados.diego.textos || []).slice().sort(function (x, y) { return new Date(y.publicadoEm || y.criadoEm) - new Date(x.publicadoEm || x.criadoEm); })[0];
      var t = nv.querySelector('.ac-t'); if (t) t.innerHTML = (n > 1 ? n + ' textos novos do Diego' : 'Texto novo do Diego') + (ult ? '<small>' + esc(ult.titulo) + '</small>' : '');
    }
  }
  // 04/12 (Diego): o $pot fica em todas as abas, para o cliente estar sempre de olho na taxa.
  // Na Agora, enquanto o topo está à vista, ele fica ao lado da cotação. Fora disso ele flutua num canto da tela
  // e procura o lugar mais vazio; se não houver lugar livre, fica quase transparente até ser tocado.
  function slotVisivel() {
    var slot = $('#spot-slot'), rol = $('#rolagem');
    if (!slot || estado.aba !== 'agora' || !slot.offsetParent) return false;
    if (slot.closest('.popup-header')) return true; // 22/12 (Diego): na Agora ele mora no alto, entre a marca e o ?
    var r = slot.getBoundingClientRect(), rr = rol.getBoundingClientRect();
    return r.top >= rr.top - 30 && r.top + 60 < rr.bottom;
  }
  // 04/12 (Diego): o $pot procura qualquer espaço vazio da tela, inclusive ao lado dos títulos e nos vãos dos cartões.
  // Mede onde há letra de verdade (caixas das linhas de texto, não a largura inteira do parágrafo), imagens e botões,
  // e testa uma grade de posições. Sem espaço livre, ele vai para a direita e fica quase transparente.
  // 27/12: na Mesa e na Agenda há um vão entre a marca e o nome da pessoa; com a tela no começo o $pot cabe nele inteiro
  function casaNoAlto() { return document.body.classList.contains('ag5') && (estado.aba === 'mesa' || estado.aba === 'vem'); }
  function caixasDeInformacao() {
    var pane = document.querySelector('.pane:not([hidden])'), cx = []; if (!pane) return cx;
    var rr = $('#rolagem').getBoundingClientRect();
    var tw = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.textContent.trim() && !n.parentNode.closest('.sw, svg, [hidden]') ? 1 : 3; } });
    var rg = document.createRange(), n;
    while ((n = tw.nextNode())) {
      rg.selectNodeContents(n);
      var rs = rg.getClientRects();
      for (var k = 0; k < rs.length; k++) { var r = rs[k]; if (r.width && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left, r.top, r.right, r.bottom]); }
    }
    pane.querySelectorAll('img, svg, canvas, input, video, iframe, .chip, .player, .fig, .vit, .video-capa, .pend-th, .fl-th').forEach(function (el) {
      if (el.closest('.sw') || (el.tagName === 'svg' && el.parentNode.closest('svg'))) return;
      // 07/12 (Diego): o gráfico não conta inteiro. Contam a linha (amostrada), os pontos, os números e as etiquetas;
      // o céu vazio acima ou abaixo da linha é lugar livre para o $pot ficar inteiro, sem apagar.
      if (el.classList.contains('fig') || (el.tagName === 'svg' && el.closest('.fig'))) {
        if (el.tagName !== 'svg') return;
        el.querySelectorAll('text, circle, rect, line.aviso-lin').forEach(function (k) { var r = k.getBoundingClientRect(); if (r.width || r.height) cx.push([r.left - 3, r.top - 3, r.right + 3, r.bottom + 3]); });
        el.querySelectorAll('path.linha').forEach(function (ln) {
          var tot = 0; try { tot = ln.getTotalLength(); } catch (e) {}
          var m = ln.getScreenCTM(); if (!tot || !m) return;
          for (var d = 0; d <= tot; d += 8) { var q = ln.getPointAtLength(d), x = m.a * q.x + m.c * q.y + m.e, y = m.b * q.x + m.d * q.y + m.f; cx.push([x - 6, y - 6, x + 6, y + 6]); }
        });
        return;
      }
      var r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left, r.top, r.right, r.bottom]);
    });
    // 06/12 (Diego): linhas de lista, cartões e botões contam inteiros (antes o vão entre o título e o número parecia livre)
    pane.querySelectorAll('button, [role=button], article, li, .mc, .lin, .card, .stats-dobra, .fita-seg, .ag-par > *').forEach(function (el) {
      if (el.closest('.sw') || el.hidden || !el.offsetParent) return;
      var r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.height < rr.height * 0.8 && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left, r.top, r.right, r.bottom]);
    });
    // 07/12 (Diego): a legenda do gráfico e os rótulos do alto da fita contam com folga (o $pot encostava em "Seu aviso")
    pane.querySelectorAll('.fita-leg > span, .fita-dia, .arr-info').forEach(function (el) {
      if (!el.offsetParent) return;
      var r = el.getBoundingClientRect(); if (r.width > 2 && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left - 10, r.top - 10, r.right + 10, r.bottom + 10]);
    });
    // 27/12 (Diego): na Mesa o $pot sentava em cima da barra da data; e o alto da tela (marca e nome) também conta
    pane.querySelectorAll('.mesa-datas').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.height) cx.push([r.left, r.top, r.right, r.bottom]); });
    if (casaNoAlto()) document.querySelectorAll('.popup-header > *, .popup-header button').forEach(function (el) { if (el.closest('.sw')) return; var r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.width < innerWidth * .6) cx.push([r.left - 4, r.top, r.right + 4, r.bottom]); });
    // 05/12: o aviso de instalar e os botões também contam inteiros (o $pot não senta em cima de botão)
    document.querySelectorAll('.instalar, .pane:not([hidden]) button.mini, .pane:not([hidden]) .eeu-bt, .pane:not([hidden]) .mesa-chips').forEach(function (el) {
      if (el.hidden || !el.offsetParent) return;
      var r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left, r.top, r.right, r.bottom]);
    });
    return cx;
  }
  function cobre(cx, x, y, w, h) {
    var a = 0, x2 = x + w, y2 = y + h;
    for (var k = 0; k < cx.length; k++) { var c = cx[k]; var ix = Math.min(x2, c[2]) - Math.max(x, c[0]); if (ix <= 0) continue; var iy = Math.min(y2, c[3]) - Math.max(y, c[1]); if (iy > 0) a += ix * iy; }
    return a / (w * h);
  }
  // 10/12 (Diego): o $pot aponta a notícia que a pessoa ainda não viu. Na Agora, quando sai fato novo na conversa,
  // ele desce pequeno para perto da fala; na Mesa, fica pequeno ao lado da seta da primeira linha não lida que está à
  // vista e passa para a próxima conforme ela lê. Lido tudo (ou fato já visto), volta ao lugar e ao tamanho de antes.
  var guiaAgora = false;
  function guiaMesa() { if (estado.aba === 'mesa' || (AG3 && estado.aba === 'vem')) reposicionar(120); }
  function alvoGuia() {
    if (!EM_WEB || !spot || web.pos) return null;
    var rr = $('#rolagem').getBoundingClientRect(), dk = $('.doca'), fundo = dk ? Math.min(dk.getBoundingClientRect().top, innerHeight - dk.offsetHeight - 12) : innerHeight;
    var aVista = function (el, folga) { var r = el.getBoundingClientRect(); return r.height && r.top >= rr.top + (folga || 0) && r.bottom <= fundo - (folga || 0); };
    // 21/12 (Diego, foto das 10h): o $pot pequeno parava em cima do texto do "Por que mexeu?". O $pot já mora ao lado
    // da fala; no passo do texto ele fica no lugar dele e dá uns pulinhos (ag3-chama), sem cobrir nada
    var slAg3 = document.getElementById('spot-slot'); if (slAg3) slAg3.classList.toggle('ag3-chama', estado.aba === 'agora' && AG3 && web.alvoAg3 === 'texto');
    if (estado.aba === 'agora' && AG3 && web.alvoAg3 === 'texto') return null;
    if (estado.aba === 'agora' && AG3 && web.alvoAg3) { var alv = falaPt && estado.fita === 'dia' && pontoDoFato(falaPt.id);
      return alv && aVista(alv, 4) ? { el: alv, tipo: 'ponto' } : null; }
    if (estado.aba === 'agora' && AG3) return null; // 20/12: na Agora nova o $pot já fica ao lado da fala
    if (estado.aba === 'agora' && guiaAgora) { var cr = document.querySelector('#conversa .cv-linha .cv-rot'); return cr && aVista(cr, 30) ? { el: cr, tipo: 'agora' } : null; }
    // 21/12 (Diego): na Mesa e na Agenda novas, o $pot vai à 1ª linha ainda não vista (bolinha azul); ao ver, passa à próxima
    if (AG3 && (estado.aba === 'mesa' || estado.aba === 'vem') && !ST_AG3) {
      var ls3 = document.querySelectorAll(estado.aba === 'mesa' ? '#p-mesa :is(.me3-nv, .n-nv)' : '#p-vem :is(.me3-nv, .n-nv)');
      // 29/12: a linha nova é mais baixa e tem o valor à direita; se o $pot não cabe na 1ª, vai à próxima em que cabe
      var cand = [].filter.call(ls3, function (l) { return aVista(l, 0); }).map(function (l) { return { el: l.querySelector('.ag2-seta, .n-s') || l, linha: l, tipo: 'mesa' }; });
      if (cand.length) { cand[0].outras = AG5 ? cand.slice(1) : []; return cand[0]; }
      return null;
    }
    if (estado.aba === 'mesa') {
      var nv = document.querySelectorAll('#p-mesa .ev-mexeu .nv');
      for (var i = 0; i < nv.length; i++) { var row = nv[i].closest('.ev-mexeu'); if (row && aVista(row, 0)) return { el: row.querySelector('.mc-env') || row, linha: row, tipo: 'mesa' }; }
    }
    return null;
  }
  function caixasFinas() {
    // só letras, imagens e ícones (as linhas da lista contam inteiras no lugar normal; aqui o vão da linha é livre)
    var pane = document.querySelector('.pane:not([hidden])'), cx = []; if (!pane) return cx;
    var rr = $('#rolagem').getBoundingClientRect(), rg = document.createRange(), n;
    var tw = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT, { acceptNode: function (k) { return k.textContent.trim() && !k.parentNode.closest('.sw, svg, [hidden]') ? 1 : 3; } });
    while ((n = tw.nextNode())) { rg.selectNodeContents(n); var rs = rg.getClientRects(); for (var k = 0; k < rs.length; k++) { var r = rs[k]; if (r.width && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left - 4, r.top - 2, r.right + 4, r.bottom + 2]); } }
    pane.querySelectorAll('img, svg, canvas, button, .mc-env, .nv, hr').forEach(function (el) {
      if (el.closest('.sw') || (el.tagName === 'svg' && el.parentNode.closest('svg'))) return;
      if (el.matches('.me3-li, .n-li')) return; // 21/12: a linha da Mesa/Agenda nova é um botão inteiro; contam as letras, a bolinha e a seta
      var r = el.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]);
    });
    pane.querySelectorAll('li, .me3-li, .n-li').forEach(function (li) { var r = li.getBoundingClientRect(); if (r.height && r.bottom > rr.top && r.top < rr.bottom) cx.push([r.left, r.bottom - 2, r.right, r.bottom + 2]); }); // fio entre linhas
    return cx;
  }
  function medirVis() {
    var el = spot.el, w = el.offsetWidth || 86, h = (el.querySelector('.sw-botao') || el).offsetHeight || 100, re = el.getBoundingClientRect(), u = null;
    el.querySelectorAll('.sw-botao svg > *, .spot-n').forEach(function (k) { var r = k.getBoundingClientRect(); if (!r.width || !r.height) return; u = u ? { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
    return u ? { ox: u.l - re.left - 2, oy: u.t - re.top - 2, w: u.r - u.l + 4, h: u.b - u.t + 4, bw: w, bh: h } : { ox: 0, oy: 0, w: w * .64, h: h * .64, bw: w, bh: h };
  }
  // 22/12 (GitHub): no gráfico o $pot era medido no meio de um pulinho, e o lugar escolhido mudava conforme a hora da medida;
  // às vezes ele ficava em cima de um ponto. Aqui ele é medido parado, e o lugar já reserva o que ele sobe e balança
  function medirParado() {
    var bt = spot.el.querySelector('.sw-botao'), an = bt && bt.getAnimations ? bt.getAnimations({ subtree: true }) : [], ts = an.map(function (a) { return a.currentTime; });
    try { an.forEach(function (a) { a.currentTime = 0; }); } catch (e) {}
    var v = medirVis();
    try { an.forEach(function (a, i) { a.currentTime = ts[i]; }); } catch (e) {}
    return { ox: v.ox - 1, oy: v.oy - 5, w: v.w + 2, h: v.h + 5, bw: v.bw, bh: v.bh };
  }
  function lugarPerto(g) {
    spot.el.style.transition = 'none'; void spot.el.offsetWidth; var v0 = g.tipo === 'ponto' ? medirParado() : medirVis(); spot.el.style.transition = '';
    var r = g.el.getBoundingClientRect(), v = v0, cx = caixasFinas(), rr = $('#rolagem').getBoundingClientRect();
    var dk = $('.doca'), doca = dk ? Math.min(dk.getBoundingClientRect().top, innerHeight - dk.offsetHeight - 12) : innerHeight;
    // ponto ideal (canto de cima à esquerda do desenho): Mesa logo abaixo da seta; Agora à direita do rótulo da fala nova
    // Mesa: dentro da própria linha (nunca na de baixo), de preferência logo à esquerda da seta, na altura do título
    var lr = g.linha ? g.linha.getBoundingClientRect() : r;
    var ix = g.tipo === 'mesa' ? r.left - v.w - 6 : innerWidth - 18 - v.w, iy = g.tipo === 'mesa' ? r.top + r.height / 2 - v.h / 2 : r.top + r.height / 2 - v.h / 2;
    // 21/12: no lugar livre mais perto do ponto, com o balão do que saiu, sem cobrir a linha nem os números
    if (g.tipo === 'ponto') { balaoAg3(); var lg = lugarNoGrafAg3(r, v); return lg ? { x: lg.x - v.ox, y: lg.y - v.oy } : null; }
    var y0 = Math.max(rr.top + 6, (g.tipo === 'mesa' ? lr.top + 2 : r.top - 70)), y1 = Math.min(doca - 6 - v.h, (g.tipo === 'mesa' ? lr.bottom - v.h - 2 : r.bottom + 70));
    var x0 = Math.max(6, (g.tipo === 'mesa' ? lr.left + lr.width * 0.45 : 6)), x1 = innerWidth - 6 - v.w, melhor = null;
    // 15/12 (Agora nova): a fala fica dentro do cartão "Entenda o movimento"; o $pot desce para dentro dele, à direita
    var cart = g.tipo === 'agora' && AG2 && g.el.closest('.ag2-entenda');
    if (cart) { var crt = cart.getBoundingClientRect(); x1 = Math.min(x1, crt.right - 8 - v.w); ix = x1; }
    for (var y = y0; y <= y1; y += 4) for (var x = x0; x <= x1; x += 4) {
      var c = cobre(cx, x, y, v.w, v.h), custo = c * 400 + Math.hypot(x - ix, y - iy) * 0.05;
      if (!melhor || custo < melhor.custo) melhor = { x: x, y: y, c: c, custo: custo };
    }
    if (!melhor || melhor.c > 0.04) return null;
    return { x: melhor.x - v.ox, y: melhor.y - v.oy };
  }
  function escolherLugar() {
    var el = spot.el, w = el.offsetWidth || 86, h = (el.querySelector('.sw-botao') || el).offsetHeight || 100;
    // o desenho passa da caixa (orelhas USD/BRL, plaquinha da cotação na antena, passeio de uns 9px): mede o que aparece de fato
    var re = el.getBoundingClientRect(), u = null;
    el.querySelectorAll('.sw-botao svg > *, .spot-n').forEach(function (k) { var r = k.getBoundingClientRect(); if (!r.width || !r.height) return; u = u ? { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
    var vis = u ? { ox: u.l - re.left - 3, oy: u.t - re.top - 3, w: u.r - u.l + 6, h: u.b - u.t + 6 } : { ox: -3, oy: -3, w: w + 6, h: h + 6 };
    var cab = casaNoAlto() ? 10 /* folga para ele flutuar sem encostar no teto */ : $('#rolagem').getBoundingClientRect().top, dk = $('.doca'), doca = dk ? Math.min(dk.getBoundingClientRect().top, innerHeight - dk.offsetHeight - 12) : innerHeight; // 07/12: a barra some ao rolar, mas volta: o $pot nunca senta no lugar dela
    var W = innerWidth, m = 6, alto = cab + m, baixo = doca - h - m, cx = caixasDeInformacao(), melhor = null;
    var ant = web.lugarXY || { x: W - w - m, y: baixo }, casa = casaNoAlto() && $('#rolagem').scrollTop < 5 ? .05 : 0; // 27/12: com a tela no começo, o lugar dele na Mesa e na Agenda é sempre o alto
    if (casa) ant = { x: W * .5, y: 14 };
    // a área do desenho é menor que a caixa: as orelhas e a sombra podem encostar em algo sem atrapalhar
    var xmin = Math.max(m, m - vis.ox), xmax = W - m - (vis.ox + vis.w), ymin = Math.max(alto, alto - vis.oy), ymax = Math.min(baixo, doca - m - (vis.oy + vis.h));
    for (var y = ymin; y <= ymax; y += 8) for (var x = xmin; x <= xmax; x += 8) {
      var c = cobre(cx, x + vis.ox, y + vis.oy, vis.w, vis.h);
      // prefere vãos com folga em volta (ao lado de um título, meio de cartão vazio) a frestas espremidas entre textos
      var folga = cobre(cx, x + vis.ox - 14, y + vis.oy - 14, vis.w + 28, vis.h + 28);
      var custo = c * 400 + folga * 60 + Math.hypot(x - ant.x, y - ant.y) * (casa || 0.002) + (W - w - m - x) * 0.001; // se empatar: perto de onde estava e à direita
      if (!melhor || custo < melhor.custo) melhor = { x: x, y: y, c: c, custo: custo };
    }
    if (!melhor || melhor.c > 0.03) {
      // sem espaço livre: fica à direita, na altura em que cobre menos, quase transparente
      var lado = null;
      for (var y2 = ymin; y2 <= ymax; y2 += 8) { var c2 = cobre(cx, xmax + vis.ox, y2 + vis.oy, vis.w, vis.h) * 100 + Math.abs(y2 - ant.y) * 0.004; if (!lado || c2 < lado.custo) lado = { x: xmax, y: y2, custo: c2 }; }
      return { x: lado.x, y: lado.y, cobrindo: true };
    }
    return { x: melhor.x, y: melhor.y, cobrindo: false };
  }
  var timerLugar = null;
  var tamTela = {};
  function mudouDeVerdade(k) {
    k = k || 'lugar'; var a = tamTela[k], w = innerWidth, h = innerHeight; tamTela[k] = { w: w, h: h };
    return !a || a.w !== w || Math.abs(a.h - h) > 140;
  }
  window.SpotMudouDeVerdade = mudouDeVerdade;
  function colocarSpot() {
    if (!spot || web.noAr) return;
    var volta = spot.el.querySelector('[data-chave="volta"]'); if (volta) volta.hidden = !web.pos;
    // com o $pot solto pela tela, a cotação volta a aparecer em número no topo
    document.body.classList.toggle('spot-solto', !!web.pos);
    var guia = !web.pos && EM_WEB && !temChrome ? alvoGuia() : null;
    var flutua = !web.pos && EM_WEB && !temChrome && (!!guia || !slotVisivel());
    if (!guia || guia.tipo !== 'ponto') { var bal3 = document.querySelector('.ag3-balao'); if (bal3) bal3.remove(); }
    spot.el.classList.toggle('flutua', flutua);
    if (web.pos || flutua) {
      // 10/12: o lugar do $pot no topo guarda a altura quando ele sai (o topo não encolhe nem pula)
      var sl0 = $('#spot-slot'); if (sl0 && spot.el.parentNode === sl0 && sl0.offsetHeight) sl0.style.minHeight = sl0.offsetHeight + 'px';
      if (spot.el.parentNode !== document.body) document.body.appendChild(spot.el);
      spot.el.classList.add('solto');
      var w = spot.el.offsetWidth || 88, h = spot.el.querySelector('.sw-botao').offsetHeight || 82, esq, topo;
      if (flutua) {
        // 09/12 (Diego): parado, ele procura um vão livre; se não acha, diminui e procura de novo; se nem assim cabe, fica bem apagado
            spot.el.classList.remove('mini');
        var gp = null, ia = spot.el.classList.contains('guia');
        if (guia) { spot.el.classList.add('mini', 'guia'); spot.el.classList.toggle('guia-ag', guia.tipo === 'agora'); spot.el.classList.toggle('guia-pt', guia.tipo === 'ponto'); gp = lugarPerto(guia); while (!gp && guia.outras && guia.outras.length) { var ou = guia.outras; guia = ou[0]; guia.outras = ou.slice(1); gp = lugarPerto(guia); } }
        if (!gp) spot.el.classList.remove('mini', 'guia', 'guia-ag', 'guia-pt');
        if (gp && (!ia || !web.guiaEl || web.guiaEl !== guia.el)) { spot.el.classList.remove('guia-chega'); void spot.el.offsetWidth; spot.el.classList.add('guia-chega'); }
        web.guiaEl = gp ? guia.el : null;
        var b = gp ? { x: gp.x, y: gp.y, cobrindo: false } : escolherLugar();
        if (!gp && b.cobrindo) { spot.el.classList.add('mini'); var b2 = escolherLugar(); b = b2; }
        if (!gp) web.lugarXY = { x: b.x, y: b.y }; esq = b.x; topo = b.y;
        spot.el.classList.toggle('cobrindo', b.cobrindo && !spot.aberto());
      } else {
        // 30/12: onde a pessoa deixou, ele fica do tamanho normal (antes ficava miúdo e quase apagado) e escorrega para o vão livre mais perto
        if (AG5 && window.SpotVida) {
          spot.el.classList.remove('mini', 'guia', 'guia-chega', 'guia-ag', 'guia-pt', 'cobrindo'); web.guiaEl = null;
          var bt7 = spot.el.querySelector('.sw-botao'), dk7 = $('.doca'), topo7 = dk7 ? Math.min(dk7.getBoundingClientRect().top || innerHeight, innerHeight - 84) : innerHeight - 84;
          w = bt7.offsetWidth || w; h = bt7.offsetHeight || h;
          var q7 = SpotVida.perto(web.pos.x * innerWidth - 22, web.pos.y * innerHeight - 16, w + 22, h + 16, SpotVida.caixas([document.querySelector('.pane:not([hidden])')].concat([].slice.call(document.querySelectorAll('.popup-header > *'))), '.sw'), [8, 56, innerWidth - 8, topo7 - 10]);
          esq = q7.x + 22; topo = q7.y + 16; /* o número (à esquerda) e a etiqueta da antena (em cima) também não cobrem nada */ spot.el.classList.toggle('cobrindo', q7.c > .12 && !spot.aberto());
        } else {
        esq = Math.max(6, Math.min(innerWidth - w - 6, web.pos.x * innerWidth));
        topo = Math.max(6, Math.min(innerHeight - h - 6, web.pos.y * innerHeight));
        // 09/12 (Diego): mesmo onde a pessoa deixou, se cobre informação ele apaga (volta a acender ao tocar ou rolar)
        var cbx = spot.el.querySelector('.sw-botao').getBoundingClientRect();
        spot.el.classList.toggle('cobrindo', !spot.aberto() && cobre(caixasDeInformacao(), esq, topo, cbx.width || w, cbx.height || h) > 0.03);
        }
      }
      spot.el.style.left = esq + 'px'; spot.el.style.top = topo + 'px';
      var doca = ($('.doca') || $('.spot-dock') || { getBoundingClientRect: function () { return { top: innerHeight }; } }).getBoundingClientRect().top;
      var abaixo = doca - (topo + h) - 12, acima = topo - 12; // o balão abre para o lado que tem espaço
      spot.el.classList.toggle('balao-cima', abaixo < 280 && acima > abaixo);
      // na horizontal, o balão fica inteiro na tela e a ponta aponta para o $pot
      var bw = Math.min(286, innerWidth - 32);
      var bl = Math.max(16, Math.min(innerWidth - 16 - bw, esq + w / 2 - bw / 2)), bal = spot.el.querySelector('.sw-balao');
      spot.el.classList.remove('balao-esq');
      if (bal) { bal.style.left = (bl - esq) + 'px'; bal.style.right = 'auto'; bal.style.setProperty('--seta', Math.max(14, Math.min(bw - 28, esq + w / 2 - bl - 7)) + 'px'); }
    } else {
      spot.el.classList.remove('solto', 'balao-cima', 'balao-esq', 'cobrindo', 'guia', 'mini', 'guia-chega', 'guia-ag', 'guia-pt'); web.guiaEl = null; spot.el.style.left = spot.el.style.top = '';
      var bal0 = spot.el.querySelector('.sw-balao'); if (bal0) { bal0.style.left = bal0.style.right = ''; bal0.style.removeProperty('--seta'); }
      var slot = $('#spot-slot'); if (slot && spot.el.parentNode !== slot) slot.appendChild(spot.el);
      if (slot) slot.style.minHeight = '';
    }
  }
  // depois de rolar ou trocar de aba, o $pot confere se precisa mudar de lugar
  // 07/12 (Diego): texto que sobe para trás do topo some aos poucos, em vez de parecer cortado
  (function () { var rol = $('#rolagem'); if (!rol || !EM_WEB) return; var f = function () { document.body.classList.toggle('rolou-topo', rol.scrollTop > 4); document.body.classList.toggle('rolou-meu', AG2 && estado.aba === 'meu' && rol.scrollTop > 60); }; rol.addEventListener('scroll', f, { passive: true }); f(); })();
  // 12/12: um pedido novo não adia o que já estava marcado para antes (o vigia da tela pedia de novo a cada mudança e o $pot ficava parado em cima da fala)
  var prazoLugar = 0, ultimoPedido = 0;
  function reposicionar(espera) {
    var t = Date.now() + (espera == null ? 180 : espera); ultimoPedido = Math.max(ultimoPedido, t);
    if (timerLugar && prazoLugar <= t) return;
    clearTimeout(timerLugar); prazoLugar = t;
    timerLugar = setTimeout(function () { timerLugar = null; prazoLugar = 0; if (spot && !spot.aberto() && !(estado.aba === 'agora' && guiaAgora && spot.el.classList.contains('guia') && document.querySelector('#conversa .cv-pensa'))) colocarSpot(); /* 12/12: nos três pontinhos o $pot fica onde está (o texto ainda vai chegar) */  if (ultimoPedido > Date.now() + 20) reposicionar(ultimoPedido - Date.now()); else ultimoPedido = 0; }, t - Date.now());
  }
  if (EM_WEB) {
    var rolEl = document.getElementById('rolagem');
    // 09/12 (Diego): rolando, o $pot fica aceso; quando a tela para, ele confere se está cobrindo algo
    var tRol = null;
    if (rolEl) rolEl.addEventListener('scroll', function () { document.body.classList.add('rolando-tela'); clearTimeout(tRol); tRol = setTimeout(function () { document.body.classList.remove('rolando-tela'); }, 260); reposicionar(280); }, { passive: true });
    // 16/12 (Diego, Safari): a barra de endereço do Safari aparece e some ao rolar e dispara "resize"; o $pot pulava de
    // lugar a cada rolada. Só reposiciona quando a largura muda ou a altura muda de verdade (girar, teclado)
    mudouDeVerdade();
    addEventListener('resize', function () { if (mudouDeVerdade()) reposicionar(100); });
    // conteúdo que chega depois (lista, vídeos, textos novos) pode ocupar o lugar dele: confere de novo
    if (rolEl && window.MutationObserver) new MutationObserver(function () { if (spot && spot.el.classList.contains('flutua')) reposicionar(350); }).observe(rolEl, { childList: true, subtree: true });
    // tocar no $pot quase transparente traz ele de volta
    document.addEventListener('pointerdown', function (e) { if (spot && e.target.closest('.sw.cobrindo')) spot.el.classList.remove('cobrindo'); }, true);
  }
  // 30/12 (Diego): na tela nova ele anda direto com o dedo, sem precisar segurar meio segundo; o toque curto continua sendo toque
  function ligarArrastoAg5() {
    var b = spot.el.querySelector('.sw-botao'), x, y, era;
    SpotVida.pegavel(b, {
      comeca: function () { if (!AG5 || !document.body.classList.contains('ag5') || (AG5_API && AG5_API.larga())) return false; var r = b.getBoundingClientRect(); era = web.pos; clearTimeout(timerLugar); timerLugar = null; web.noAr = true; spot.fechar();
        if (spot.el.parentNode !== document.body) document.body.appendChild(spot.el); spot.el.classList.remove('mini', 'guia', 'guia-chega', 'guia-ag', 'guia-pt', 'cobrindo', 'flutua'); spot.el.classList.add('solto', 'arrastando');
        x = r.left + r.width / 2 - b.offsetWidth / 2; y = r.top + r.height / 2 - b.offsetHeight / 2; if (navigator.vibrate) navigator.vibrate(12); },
      move: function (dx, dy, vx, vy) { spot.el.style.left = Math.max(4, Math.min(innerWidth - b.offsetWidth - 4, x + dx)) + 'px'; spot.el.style.top = Math.max(40, Math.min(innerHeight - b.offsetHeight - 40, y + dy)) + 'px'; if (VIDA) VIDA.leva(vx, vy); },
      solta: function (valeu) { web.noAr = false; spot.el.classList.remove('arrastando'); if (VIDA) VIDA.pousa(); var r = spot.el.getBoundingClientRect(); if (valeu) ponteAg5.guardaLugar({ x: r.left / innerWidth, y: r.top / innerHeight }); else { web.pos = era; colocarSpot(); } }
    });
  }
  function ligarArrasto() {
    if (AG5 && window.SpotVida) return ligarArrastoAg5();
    var b = spot.el.querySelector('.sw-botao'), x0, y0, l0, t0, ativo = false, moveu = false, pronto = false, segura = null;
    // no iPhone, segurar o desenho abria a seleção de texto/imagem: aqui o toque é só do $pot
    b.style.touchAction = 'none';
    ['selectstart', 'contextmenu', 'dragstart', 'gesturestart'].forEach(function (ev) { spot.el.addEventListener(ev, function (e) { e.preventDefault(); }); });
    b.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    b.addEventListener('pointerdown', function (e) {
      var r = spot.el.getBoundingClientRect(); ativo = true; moveu = false; pronto = false; x0 = e.clientX; y0 = e.clientY; l0 = r.left; t0 = r.top;
      // toque rápido abre o balão; para arrastar, segura meio segundo (o $pot pulsa avisando)
      clearTimeout(segura); segura = setTimeout(function () { if (!ativo) return; pronto = true; spot.el.classList.add('pega'); try { b.setPointerCapture(e.pointerId); } catch (er) {} if (navigator.vibrate) navigator.vibrate(15); }, 450);
    });
    b.addEventListener('pointermove', function (e) {
      if (!ativo) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (!pronto) { if (Math.abs(dx) + Math.abs(dy) > 18) { ativo = false; clearTimeout(segura); } return; }
      if (!moveu && Math.abs(dx) + Math.abs(dy) < 4) return;
      if (!moveu) { moveu = true; spot.fechar(); if (spot.el.parentNode !== document.body) document.body.appendChild(spot.el); spot.el.classList.add('solto', 'arrastando'); }
      spot.el.style.left = (l0 + dx) + 'px'; spot.el.style.top = (t0 + dy) + 'px';
    });
    function solta(e) {
      clearTimeout(segura); spot.el.classList.remove('pega');
      if (!ativo) return; ativo = false; var segurou = pronto; pronto = false;
      if (!moveu) {
        if (segurou) { web.arrastou = true; setTimeout(function () { web.arrastou = false; }, 60); return; }
        // toque curto: abre ou fecha aqui mesmo, sem esperar o "click" (o iPhone às vezes não manda)
        if (e && e.type === 'pointerup') { web.tocou = Date.now(); if (RODA) { if (!document.querySelector('.sroda')) abrirMenuRoda(); } else if (spot.aberto()) spot.fechar(); else spot.abrir(); }
        return;
      }
      web.arrastou = true; setTimeout(function () { web.arrastou = false; }, 60);
      spot.el.classList.remove('arrastando');
      var r = spot.el.getBoundingClientRect();
      web.pos = { x: r.left / innerWidth, y: r.top / innerHeight };
      try { localStorage.setItem('spot-pos', JSON.stringify(web.pos)); } catch (er) {}
      colocarSpot();
    }
    b.addEventListener('pointerup', solta); b.addEventListener('pointercancel', solta);
    // 18/12: guarda o tamanho de agora; sem isso o 1º resize (barra do Safari) contava como mudança de verdade e o $pot pulava
    mudouDeVerdade('arrasto');
    addEventListener('resize', function () { if (mudouDeVerdade('arrasto')) colocarSpot(); });
  }
  // ---------- 08/12 (Diego): o $pot solta recados sozinho no dia a dia, sem incomodar ----------
  // Antes de dado forte (Payroll, Fed, Copom, leilão do BC, inflação, PIB): um comentário 1 h antes; nos últimos
  // 15 min a antena vira relógio; quando o resultado chega, ele conta o que saiu e a taxa de agora.
  // Freios: cada recado uma vez; 15 min entre recados (o do resultado fura a fila); no máximo 6 por dia;
  // nunca com menu, folha, aviso ou tour abertos; "Silenciar hoje" no próprio balão.
  var FORTE = /payroll|fed\b|fomc|copom|leil[aã]o|ipca|pce|cpi|infla|pib|gdp|juros/i;
  var CONTA = { em: 0, t: null, titulo: '' };
  function regRecados() { try { var o = JSON.parse(localStorage.getItem('spot-recados')) || {}; return o.dia === hojeBR() ? o : { dia: hojeBR(), ja: {}, n: 0, ult: 0 }; } catch (e) { return { dia: hojeBR(), ja: {}, n: 0, ult: 0 }; } }
  function gravarRecados(o) { try { localStorage.setItem('spot-recados', JSON.stringify(o)); } catch (e) {} }
  function eventoForte(e) { return FORTE.test((e.tipo || '') + ' ' + (e.titulo || '')); }
  function nomeEv(e) { return e.nomeCurto || String(e.titulo || '').replace(/\s*\(.*?\)\s*/g, ' ').trim(); }
  function frase1(t) { t = String(t || ''); var m = t.match(/^.*?[.!?](\s|$)/); return (m ? m[0] : t).trim(); }
  function ocupado() { return !!document.querySelector('#folha:not([hidden]).aberta, .sr-menu, .sr-ini, .sent, .tour, .aviso-g, .ouvir, .ag3-balao') || document.hidden; }
  function recados(d) {
    if (!EM_WEB || !spot || !d || !d.agenda || (d.edicao && d.edicao.status === 'historical')) return;
    clearTimeout(recados.t); recados.t = setTimeout(function () { recados(estado.dados); }, 30000);
    var reg = regRecados(), agora = Date.now();
    contagemAntena(d);
    if (reg.calar || ocupado() || document.querySelector('.rc-fundo')) return;
    var cands = [];
    d.agenda.forEach(function (e) {
      if (!eventoForte(e)) return;
      var t = new Date(e.em).getTime(), min = (t - agora) / 60000, id = F.dataISO(e.em) + ':' + e.id;
      if (e.resultado && !reg.ja[id + ':saiu']) {
        var re = e.resultado, quando = re.em ? new Date(re.em).getTime() : t;
        if (agora - quando < 40 * 60000) cands.push({ k: id + ':saiu', fura: 1, e: e, tipo: 'saiu' });
      } else if (!e.resultado && min > 0 && min <= 15 && !reg.ja[id + ':15']) cands.push({ k: id + ':15', e: e, tipo: '15', min: min });
      else if (!e.resultado && min > 15 && min <= 65 && !reg.ja[id + ':60']) cands.push({ k: id + ':60', e: e, tipo: '60', min: min });
    });
    // 21/12 (Agora nova): quem conta o dado que saiu é o $pot, ao lado do ponto no gráfico; o recado com fundo desfocado não repete
    if (AG3 && estado.aba === 'agora' && estado.fita === 'dia') cands = cands.filter(function (x) { if (x.tipo !== 'saiu' || !pontoDoFato(x.e.id)) return true; reg.ja[x.k] = agora; gravarRecados(reg); return false; });
    if (!cands.length) return;
    var c = cands.filter(function (x) { return x.fura; })[0] || cands[0];
    if (!c.fura && (reg.n >= 6 || agora - (reg.ult || 0) < 15 * 60000)) return;
    reg.ja[c.k] = agora; reg.n = (reg.n || 0) + 1; reg.ult = agora; gravarRecados(reg);
    var e = c.e, tx = taxaDoSpot(), txt, meta;
    if (c.tipo === 'saiu') {
      var r = e.resultado;
      txt = '<b>' + esc(nomeEv(e)) + '</b>: saiu. ' + esc(r.frase || (r.realizado ? 'Veio ' + r.realizado + (r.consenso ? ', esperado ' + r.consenso : '') + '.' : ''));
      meta = tx.taxa ? 'Dólar agora: R$ ' + tx.taxa : 'Toque para ver em Notícias';
    } else if (c.tipo === '15') {
      txt = '<b>' + esc(nomeEv(e)) + '</b> sai daqui a pouco. Deixei o relógio na minha antena.';
      meta = 'Às ' + horaDe(e.em);
    } else {
      txt = '<b>' + esc(nomeEv(e)) + '</b> às ' + horaDe(e.em) + '. ' + esc(frase1(e.descricao));
      meta = 'Faltam ' + Math.round(c.min) + ' min';
    }
    var ld = infoDaLinha('ft:' + F.dataISO(e.em) + ':' + e.id) || {}, pt = F.partesBR(new Date().toISOString());
    var comp = { partes: [{ t: (txt.match(/<b>(.*?)<\/b>/) || [])[1] || '', b: 1 }, { t: txt.replace(/<b>.*?<\/b>/, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&') }], meta: meta, foto: ld.foto || null,
      dataTxt: (+pt.day) + ' ' + MESES[+pt.month - 1].toLowerCase().slice(0, 3) + ' ' + pt.year, hora: horaDe(new Date().toISOString()), data: F.dataISO(e.em) };
    balaoRecado(txt, meta, function () { var k = 'ft:' + F.dataISO(e.em) + ':' + e.id; irPara('mesa'); setTimeout(function () { if (document.querySelector('#p-mesa [data-mesa-item="' + k + '"]')) abrirItemMesa(k); }, 450); }, c.tipo === 'saiu' ? 'deal' : 'focus', false, comp);
    conta('recado/' + c.tipo);
  }
  // relógio na antena nos últimos 15 min antes de um dado forte
  function contagemAntena(d) {
    var agora = Date.now(), alvo = null;
    (d.agenda || []).forEach(function (e) { if (e.resultado || !eventoForte(e)) return; var t = new Date(e.em).getTime(); if (t > agora && t - agora <= 15 * 60000 && (!alvo || t < new Date(alvo.em).getTime())) alvo = e; });
    var svg = spot && spot.el.querySelector('svg.spot-svg'); if (!svg) return;
    if (!alvo) { if (CONTA.em) { CONTA.em = 0; clearInterval(CONTA.t); antenaWeb(d, spot.decisao()); } return; }
    var em = new Date(alvo.em).getTime(); if (CONTA.em === em) return;
    CONTA.em = em; clearInterval(CONTA.t);
    var passo = function () {
      var ms = CONTA.em - Date.now();
      if (ms <= 0) { CONTA.em = 0; clearInterval(CONTA.t); antenaWeb(estado.dados, spot.decisao()); return; }
      var sg = Math.ceil(ms / 1000), tt = Math.floor(sg / 60) + ':' + String(sg % 60).padStart(2, '0'); SpotDesenho.antena(svg, spot.prefixo, tt, 'eq'); if (CONTA.copia && document.contains(CONTA.copia)) try { SpotDesenho.antena(CONTA.copia, 'rc-', tt, 'eq'); } catch (e) {}
    };
    passo(); CONTA.t = setInterval(passo, 1000);
  }
  // 08/12 (Diego): recado com o fundo desfocado (só o $pot e o balão nítidos), some em 7 s (dá para ler umas
  // 25 palavras com calma), toque em qualquer lugar fecha, e tocar no $pot logo depois mostra o último recado de novo.
  var ultimoRecado = null;
  function balaoRecado(html, meta, aoTocar, olhos, rever, comp) {
    var r = retSpot(); if (!r || document.querySelector('.rc-fundo')) return;
    if (!rever) ultimoRecado = { html: html, meta: meta, aoTocar: aoTocar, olhos: olhos, comp: comp, em: Date.now(), revisto: false };
    var o = document.createElement('div'); o.className = 'rc-fundo'; o.setAttribute('role', 'status');
    var sp = document.createElement('div'); sp.className = 'rc-spot'; sp.setAttribute('aria-hidden', 'true'); sp.innerHTML = SpotDesenho.svg('rc-');
    sp.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    var b = document.createElement('div'); b.className = 'sp-recado';
    var podeEnv = comp && window.SpotCartaoImagem;
    b.innerHTML = '<div class="spr-caixa' + (podeEnv ? ' com-env' : '') + '"><button type="button" class="spr-corpo"><span class="spr-t">' + html + '</span>' + (meta ? '<small>' + esc(meta) + '</small>' : '') + '</button>' +
      (podeEnv ? '<button type="button" class="spr-env" aria-label="Compartilhar este recado como imagem">' + I_ENVIAR + '</button>' : '') + '</div><div class="spr-pe"><button type="button" class="spr-calar">Silenciar hoje</button></div>';
    o.appendChild(sp); o.appendChild(b); document.body.appendChild(o);
    esconderSpot(true);
    spotVivo(sp.querySelector('svg'), 'rc-', { olhos: olhos || null, semAntena: !!CONTA.em });
    if (CONTA.em) CONTA.copia = sp.querySelector('svg');
    var W = innerWidth, bw = Math.min(260, W - 40); b.style.width = bw + 'px';
    var h = b.offsetHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2, lado = null, x, y;
    if (W - r.right - 24 >= bw) lado = 'dir'; else if (r.left - 24 >= bw) lado = 'esq';
    if (lado) {
      x = lado === 'dir' ? r.right + 8 : r.left - bw - 8;
      y = Math.max(60, Math.min(innerHeight - h - 110, cy - h / 2));
      b.style.setProperty('--bico', Math.max(18, Math.min(h - 18, cy - y)) + 'px');
    } else {
      lado = r.top - h - 44 > 60 ? 'cima' : 'baixo';
      x = Math.max(16, Math.min(W - bw - 16, cx - bw / 2));
      y = lado === 'cima' ? r.top - h - 10 : r.bottom + 10;
      b.style.setProperty('--bicox', Math.max(22, Math.min(bw - 22, cx - x)) + 'px');
    }
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.classList.add('spr-' + lado);
    requestAnimationFrame(function () { o.classList.add('on'); b.classList.add('on'); });
    var fim = function () { clearTimeout(t); if (CONTA.copia === sp.querySelector('svg')) CONTA.copia = null; o.classList.remove('on'); b.classList.remove('on'); setTimeout(function () { o.remove(); esconderSpot(false); }, 260); };
    var t = setTimeout(fim, 7000);
    o.addEventListener('click', function (e) {
      if (e.target.closest('.spr-calar')) { fim(); var g = regRecados(); g.calar = 1; gravarRecados(g); conta('recado/calar'); return; }
      if (e.target.closest('.spr-corpo')) { fim(); conta('recado/tocou'); if (aoTocar) aoTocar(); return; }
      if (e.target.closest('.spr-env')) { fim(); conta('recado/compartilhar'); var cp = {}; for (var k in comp) cp[k] = comp[k]; cp.svg = sp.querySelector('svg').cloneNode(true); enviarCartao(cp, true); return; }
      fim(); // toque em qualquer outro lugar só fecha
    });
  }
  // tocar no $pot até 15 min depois de um recado mostra o último de novo (uma vez); o toque seguinte abre o menu
  function reverRecado() {
    var u = ultimoRecado; if (!u || u.revisto || Date.now() - u.em > 15 * 60000 || document.querySelector('.rc-fundo')) return false;
    u.revisto = true; conta('recado/rever');
    balaoRecado(u.html, u.meta, u.aoTocar, u.olhos, true, u.comp);
    return true;
  }
  window.SpotRecadoTeste = balaoRecado;
  // 14/12 (Diego): um usuário não achou onde ligar os alertas. O $pot convida, uma vez depois da entrada e, para quem
  // já usa o app com os avisos desligados, numa abertura tranquila. "Agora não" espera 3 dias; no máximo 2 convites.
  // O botão liga direto (o pedido de permissão do iPhone precisa vir de um toque, e vem).
  // o balão ao lado, acima ou abaixo do $pot, sempre dentro da tela
  function posBalao(b, r) {
    var W = innerWidth, bw = Math.min(292, W - 32); b.style.width = bw + 'px';
    var h = b.offsetHeight, cx = r.left + r.width / 2, x, y, lado;
    if (W - r.right - 20 >= bw) { lado = 'dir'; x = r.right + 8; y = Math.max(60, Math.min(innerHeight - h - 110, r.top + r.height / 2 - h / 2)); b.style.setProperty('--bico', Math.max(18, Math.min(h - 18, r.top + r.height / 2 - y)) + 'px'); }
    else if (r.left - 20 >= bw) { lado = 'esq'; x = r.left - bw - 8; y = Math.max(60, Math.min(innerHeight - h - 110, r.top + r.height / 2 - h / 2)); b.style.setProperty('--bico', Math.max(18, Math.min(h - 18, r.top + r.height / 2 - y)) + 'px'); }
    else { lado = r.top - h - 44 > 60 ? 'cima' : 'baixo'; x = Math.max(16, Math.min(W - bw - 16, cx - bw / 2)); y = lado === 'cima' ? r.top - h - 12 : r.bottom + 12; b.style.setProperty('--bicox', Math.max(22, Math.min(bw - 22, cx - x)) + 'px'); }
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.classList.add('spr-' + lado);
  }
  function regConvite() { try { return JSON.parse(localStorage.getItem('spot-convite-avisos')) || { n: 0, ult: 0 }; } catch (e) { return { n: 0, ult: 0 }; } }
  function podeConvidar() {
    var A = window.SpotAvisos; if (AG3 || !EM_WEB || !A || !spot || A.situacao() !== 'pode' || A.ligado()) return false; // na Agora nova valem os lembretes (podeLembrar)
    var g = regConvite(); return !g.fim && g.n < 2 && Date.now() - (g.ult || 0) > 3 * 864e5;
  }
  function convidarAvisos(origem) {
    if (!podeConvidar() || ocupado() || document.querySelector('.rc-fundo, .sroda, .tour')) return false;
    var r = retSpot(); if (!r) return false;
    var g = regConvite(); g.n = (g.n || 0) + 1; g.ult = Date.now(); try { localStorage.setItem('spot-convite-avisos', JSON.stringify(g)); } catch (e) {}
    conta('convite-avisos/' + (origem || 'abertura'));
    if (conversa) conversa.pausar(true);
    var o = document.createElement('div'); o.className = 'rc-fundo cvt-fundo';
    var sp = document.createElement('div'); sp.className = 'rc-spot'; sp.setAttribute('aria-hidden', 'true'); sp.innerHTML = SpotDesenho.svg('rc-');
    sp.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    var b = document.createElement('div'); b.className = 'sp-recado sp-convite'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Ligar os alertas');
    b.innerHTML = '<div class="spr-corpo"><span class="spr-t" data-cvt-t>Quer que eu te avise quando algo mexer com o dólar?</span><small data-cvt-s>Chega como mensagem no celular, mesmo com o app fechado. Dá para desligar no menu da Mesa.</small>' +
      '<div class="cvt-bts"><button type="button" class="cvt-sim" data-cvt-sim>Ligar os alertas</button><button type="button" class="cvt-nao" data-cvt-nao>Agora não</button></div></div>';
    o.appendChild(sp); o.appendChild(b); document.body.appendChild(o);
    esconderSpot(true); spotVivo(sp.querySelector('svg'), 'rc-', { olhos: 'wink' });
    posBalao(b, r);
    requestAnimationFrame(function () { o.classList.add('on'); b.classList.add('on'); });
    var fechado = false;
    var fim = function () { if (fechado) return; fechado = true; o.classList.remove('on'); b.classList.remove('on'); setTimeout(function () { o.remove(); esconderSpot(false); if (conversa) conversa.pausar(estado.aba !== 'agora'); }, 260); };
    var tt = b.querySelector('[data-cvt-t]'), ts = b.querySelector('[data-cvt-s]'), bts = b.querySelector('.cvt-bts');
    o.addEventListener('click', function (e) {
      if (e.target.closest('[data-cvt-sim]')) {
        conta('convite-avisos/ligar'); bts.innerHTML = ''; tt.textContent = 'Ligando…'; ts.textContent = '';
        SpotAvisos.ligar(alertas(), true).then(function () {
          var g2 = regConvite(); g2.fim = 1; try { localStorage.setItem('spot-convite-avisos', JSON.stringify(g2)); } catch (x) {}
          tt.textContent = 'Pronto, alertas ligados.'; ts.textContent = 'Mandei um aviso de teste. Para mudar, é no menu da Mesa.'; spotVivo(sp.querySelector('svg'), 'rc-', { olhos: 'wide' }); setTimeout(fim, 2600);
        }).catch(function (er) {
          tt.textContent = er && er.message === 'negado' ? 'Tudo bem, fica desligado.' : 'Não consegui ligar agora.'; ts.textContent = 'Quando quiser, os alertas ficam no menu da Mesa.'; setTimeout(fim, 3200);
        });
        return;
      }
      if (e.target.closest('[data-cvt-nao]')) { conta('convite-avisos/agora-nao'); fim(); return; }
      if (!e.target.closest('.sp-convite')) fim(); // toque fora conta como "agora não"
    });
    return true;
  }
  window.SpotConviteAvisos = convidarAvisos;
  // quem já usa o app (passou da entrada) e está com os avisos desligados recebe o convite numa abertura tranquila:
  // depois que a conversa terminar ou 20 s depois de abrir, sem folha, tour ou recado por cima
  if (EM_WEB) (function () {
    var t0 = Date.now(), tentar = function () {
      if (!podeConvidar()) return;
      var visto = false; try { visto = !!localStorage.getItem('spot-inicio-visto'); } catch (e) {}
      if (!visto || estado.aba !== 'agora' || !estado.dados) return setTimeout(tentar, 5000);
      if (Date.now() - t0 < 20000 && conversa && !conversa.terminou()) return setTimeout(tentar, 4000);
      if (Date.now() - t0 > 180000) return;
      if (!convidarAvisos('abertura')) setTimeout(tentar, 5000);
    };
    setTimeout(tentar, 9000);
  })();
  // 21/12 (Diego: "avisar algumas vezes na semana de forma aleatória, sem perturbar... se clicar em esquecer duas vezes, lembre só depois
  // de muito tempo"): um lembrete só por vez para avisos do celular, alerta de taxa e perfil. No máximo 2 em 7 dias, com 2 a 5 dias
  // sorteados entre um e outro. Dois "Agora não" no mesmo assunto: ele só volta 60 dias depois.
  var LEMB = { porSemana: 2, folga: [2, 5], descanso: 60 };
  function regLemb() { var g = null; try { g = JSON.parse(localStorage.getItem('spot-lembretes')); } catch (e) {} g = g || {}; g.dias = g.dias || []; g.nao = g.nao || {}; g.ate = g.ate || {}; g.ult = g.ult || {}; return g; }
  function gravarLemb(g) { try { localStorage.setItem('spot-lembretes', JSON.stringify(g)); } catch (e) {} }
  function maisDias(n) { return F.dataISO(new Date(new Date(hojeBR() + 'T12:00:00-03:00').getTime() + n * 864e5).toISOString()); }
  function sorteio(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function assuntosLemb() {
    var A = window.SpotAvisos, g = regLemb(), hoje = hojeBR(), st = A ? A.situacao() : 'nao', r = [];
    if (A && !A.ligado() && (st === 'pode' || (st === 'bloqueado' && A.nativo))) r.push('avisos');
    if (!alertas().length) r.push('alerta');
    if (window.SpotPerfil && faltaNoPerfil().length) r.push('perfil');
    return r.filter(function (k) { return !(g.ate[k] > hoje); }).sort(function (a, b) { return (g.ult[a] || '') < (g.ult[b] || '') ? -1 : (g.ult[a] || '') > (g.ult[b] || '') ? 1 : 0; }); // o que faz mais tempo que não aparece
  }
  function podeLembrar() {
    if (!AG3 || !EM_WEB || !spot || !perfil()) return false;
    var g = regLemb(), hoje = hojeBR(), sem = maisDias(-6);
    if (regDicaPt().dia === hoje) return false; // no dia da dica do ponto, nenhum lembrete
    return !(g.prox > hoje) && g.dias.filter(function (x) { return x >= sem; }).length < LEMB.porSemana && assuntosLemb().length > 0;
  }
  function mostrouLemb(k) { var g = regLemb(), hoje = hojeBR(); g.dias = g.dias.concat(hoje).slice(-4); g.prox = maisDias(sorteio(LEMB.folga[0], LEMB.folga[1])); if (k) g.ult[k] = hoje; gravarLemb(g); }
  function agoraNaoLemb(k) { var g = regLemb(); g.nao[k] = (g.nao[k] || 0) + 1; if (g.nao[k] >= 2) { g.nao[k] = 0; g.ate[k] = maisDias(LEMB.descanso); } gravarLemb(g); }
  // balão do $pot com um botão que leva direto ao lugar certo. op: rot, t, s, sim, nao, aoSim(fim, dizer), aoNao()
  function balaoLemb(op) {
    var r = retSpot(); if (!r) return false;
    if (conversa) conversa.pausar(true);
    var o = document.createElement('div'); o.className = 'rc-fundo cvt-fundo';
    var sp = document.createElement('div'); sp.className = 'rc-spot'; sp.setAttribute('aria-hidden', 'true'); sp.innerHTML = SpotDesenho.svg('rc-');
    sp.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    var b = document.createElement('div'); b.className = 'sp-recado sp-convite sp-lemb'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', op.rot);
    b.innerHTML = '<div class="spr-corpo"><span class="spr-t">' + esc(op.t) + '</span><small>' + esc(op.s) + '</small><div class="cvt-bts"><button type="button" class="cvt-sim" data-lb-sim>' + esc(op.sim) + '</button><button type="button" class="cvt-nao" data-lb-nao>' + esc(op.nao) + '</button></div></div>';
    o.appendChild(sp); o.appendChild(b); document.body.appendChild(o);
    esconderSpot(true); spotVivo(sp.querySelector('svg'), 'rc-', { olhos: 'wink' });
    posBalao(b, r);
    requestAnimationFrame(function () { o.classList.add('on'); b.classList.add('on'); });
    var fechado = false, respondeu = false;
    var fim = function (depois) { if (fechado) return; fechado = true; o.classList.remove('on'); b.classList.remove('on'); setTimeout(function () { o.remove(); esconderSpot(false); if (conversa) conversa.pausar(estado.aba !== 'agora'); if (depois) depois(); }, 260); };
    var dizer = function (t, s, bts) { b.querySelector('.spr-t').textContent = t; b.querySelector('small').textContent = s || ''; b.querySelector('.cvt-bts').innerHTML = bts || ''; };
    o.addEventListener('click', function (e) {
      if (e.target.closest('[data-abrir-ajustes]')) return fim();
      if (e.target.closest('[data-lb-sim]')) { respondeu = true; return op.aoSim(fim, dizer); }
      if (e.target.closest('[data-lb-nao]') || !e.target.closest('.sp-lemb')) { if (!respondeu && op.aoNao) op.aoNao(); fim(); } // toque fora conta como "Agora não"
    });
    return true;
  }
  var BT_AJUSTES = '<button type="button" class="cvt-sim" data-abrir-ajustes>Abrir Ajustes</button><button type="button" class="cvt-nao" data-lb-nao>Fechar</button>';
  function lembrar() {
    var k = podeLembrar() && assuntosLemb()[0]; if (!k) return false;
    var A = window.SpotAvisos, al = alertas()[0], blq = A && A.situacao() === 'bloqueado', fl = faltaNoPerfil();
    var op = k === 'avisos' ? { rot: 'Ligar os avisos do celular', t: al ? 'Seu alerta de R$ ' + F.num(al.valor, 3) + ' só aparece com o app aberto.' : 'Posso te avisar no celular?',
        s: blq ? 'Os avisos estão desligados no iPhone. Em Ajustes, toque em Notificações e ligue.' : al ? 'Com os avisos ligados, ele chega mesmo com o app fechado.' : 'Sem os avisos, você só sabe do dólar quando abre o app.', sim: blq ? 'Abrir Ajustes' : 'Ligar os avisos',
        aoSim: function (fim, dizer) {
          if (blq) { A.abrirAjustes(); return fim(); }
          dizer('Ligando…');
          A.ligar(alertas(), true).then(function () { dizer('Pronto, avisos ligados.', 'Mandei um de teste. Para mudar, é no menu da Mesa.'); setTimeout(fim, 2600); }, function (er) {
            if (er && er.message === 'negado' && A.nativo) return dizer('Os avisos ficaram desligados.', 'Para ligar depois, abra os Ajustes do iPhone e toque em Notificações.', BT_AJUSTES);
            dizer(er && er.message === 'negado' ? 'Tudo bem, fica desligado.' : 'Não consegui ligar agora.', 'Quando quiser, os avisos ficam no menu da Mesa.'); setTimeout(fim, 3200);
          });
        } }
      : k === 'alerta' ? { rot: 'Anotar um alerta de taxa', t: 'Quer que eu vigie um preço para você?', s: 'Me diga a taxa e eu aviso quando o dólar chegar nela.', sim: 'Anotar alerta', aoSim: function (fim) { fim(function () { folhaAlerta3(); }); } }
      : { rot: 'Completar o perfil', t: fl[0] === 'apelido' ? 'Ainda não sei como te chamar.' : fl[0] === 'email' ? 'Seu perfil está só neste celular.' : 'Falta pouco no seu perfil.',
          s: fl[0] === 'apelido' ? 'Leva dez segundos e você conclui o seu perfil.' : fl[0] === 'email' ? 'Com o e-mail, sem senha, ele volta se você trocar de celular.' : 'Deixe o telefone, se quiser que a Mesa fale com você.', sim: 'Completar perfil',
          aoSim: function (fim) { fim(function () { folhaPasso(faltaNoPerfil()[0] || 'apelido', { seguir: true }); }); } };
    op.nao = 'Agora não'; op.aoNao = function () { conta('lembrete/' + k + '/agora-nao'); agoraNaoLemb(k); };
    var faz = op.aoSim; op.aoSim = function (a, b) { conta('lembrete/' + k + '/sim'); faz(a, b); };
    if (!balaoLemb(op)) return false;
    mostrouLemb(k); conta('lembrete/' + k); return true;
  }
  // uma vez, para quem tinha várias contas: diz com qual o app ficou e onde estão as outras
  function contarUmObjetivo() {
    var foi = null, c = contaDoTopo(); try { foi = JSON.parse(localStorage.getItem('spot-um-objetivo')); } catch (e) {}
    if (!foi || !foi.length || !c || !c.id) return false;
    var v = vencs().filter(function (x) { return x.id === c.id; })[0]; if (!v) return false;
    var ok = balaoLemb({ rot: 'Um objetivo por vez', t: 'Agora eu acompanho um objetivo por vez.', s: 'Fiquei com ' + resumoConta(v) + '. ' + (foi.length > 1 ? 'As outras ' + foi.length + ' contas foram' : foi[0] + ' foi') + ' para o histórico, na aba Objetivo.', sim: 'Entendi', nao: 'Trocar', aoSim: function (fim) { fim(); }, aoNao: null });
    if (!ok) return false;
    var nao = document.querySelector('.sp-lemb [data-lb-nao]'); nao.addEventListener('click', function () { setTimeout(function () { telaInicial(true); }, 320); });
    try { localStorage.removeItem('spot-um-objetivo'); } catch (e) {} mostrouLemb(null); return true;
  }
  try { umObjetivoSo(); } catch (e) {}
  if (EM_WEB && AG3) (function () {
    var t0 = Date.now(), tentar = function () {
      var tem = false; try { tem = !!localStorage.getItem('spot-um-objetivo'); } catch (e) {}
      if (Date.now() - t0 > 180000 || (!tem && (!podeLembrar() || podeAvisarAudio()))) return; // com áudio novo do Diego, o lembrete fica para outra abertura
      var livre = estado.aba === 'agora' && estado.dados && !ocupado() && !document.querySelector('.rc-fundo, .sroda, .tour') && Date.now() - ultToque > 4000;
      if (!livre || (Date.now() - t0 < 20000 && conversa && !conversa.terminou())) return setTimeout(tentar, 4000);
      if (!(tem ? contarUmObjetivo() : lembrar())) setTimeout(tentar, 5000);
    };
    setTimeout(tentar, 9000);
  })();
  // 21/12 (Diego: "de vez em quando ele avisa que se clicar no ponto do gráfico ele conta o que aconteceu"): rara, no máximo uma
  // a cada 5 dias e 6 ao todo; para de vez quando a pessoa abre um ponto. Nunca no dia da entrada nem de outro lembrete,
  // nem com áudio novo esperando ou dado novo a contar.
  var DICA_PT = { folga: 5, total: 6 };
  function regDicaPt() { var g = null; try { g = JSON.parse(localStorage.getItem('spot-dica-ponto')); } catch (e) {} return g || { n: 0, dia: '' }; }
  function ultimoPontoAg3() { var ps = document.querySelectorAll('#p-agora #fig .fato'); for (var i = ps.length - 1; i >= 0; i--) if (chaveFatoAg3(ps[i].dataset.id)) return ps[i].dataset.id; return null; }
  function podeDicaPt() {
    if (!AG3 || !EM_WEB || !spot || !perfil() || jaUsou('ponto3')) return false;
    var g = regDicaPt(), l = regLemb(), hoje = hojeBR();
    if (Object.keys(visitouAg3).length) return false; // nesta abertura ele já contou um dado; a dica fica para outra
    if (g.n >= DICA_PT.total || (g.dia && maisDias(-DICA_PT.folga) < g.dia)) return false;
    return l.dias.indexOf(hoje) < 0 && !podeLembrar() && !podeAvisarAudio() && l.entrou !== hoje;
  }
  function dicaDoPonto() {
    var id = podeDicaPt() && !semVezAg3() && !falaPt && !web.pos && !web.alvoAg3 && ultimoPontoAg3(); if (!id) return false;
    falarNoPonto({ id: id, rot: '', t: 'Toque num ponto e eu conto o que aconteceu.', s: '' });
    if (!document.querySelector('.ag3-balao:not(.sem-lugar)')) { fecharBalaoAg3(); return false; } // sem espaço para a frase, fica para outra abertura
    var g = regDicaPt(); g.n++; g.dia = hojeBR(); try { localStorage.setItem('spot-dica-ponto', JSON.stringify(g)); } catch (e) {} conta('dica-ponto');
    tGuiaAg3.push(setTimeout(fecharBalaoAg3, 6500)); return true;
  }
  if (EM_WEB && AG3) (function () {
    var t0 = Date.now(), tentar = function () {
      if (Date.now() - t0 > 180000 || jaUsou('ponto3')) return;
      if (Date.now() - ultToque < 4000 || (Date.now() - t0 < 30000 && conversa && !conversa.terminou()) || !dicaDoPonto()) setTimeout(tentar, 5000);
    };
    setTimeout(tentar, 16000);
  })();
  window.SpotDicaPonto = { pode: podeDicaPt, mostrar: dicaDoPonto };
  window.SpotLembretes = { reg: regLemb, pode: podeLembrar, assuntos: assuntosLemb, mostrar: lembrar };
  // 18/12 (Diego): o $pot avisa que tem áudio do Diego do dia e toca ali mesmo (botão ou toque no $pot).
  // No máximo 3 vezes por dia, só até o meio-dia (Brasília) e só para quem ainda não ouviu; uma por abertura do app,
  // com pelo menos 20 min entre uma e outra. "Hoje não" dispensa até o dia seguinte (amanhã volta, se tiver áudio).
  var AUDIO_AVISO = { vezes: 3, ateHora: 12, intervalo: 20 * 60000 };
  function audioDoDia() {
    var a = estado.dados && estado.dados.diego && estado.dados.diego.audio;
    return a && a.url && a.em && F.dataISO(a.em) === hojeBR() ? a : null;
  }
  function chaveAudio(a) { return String(a.id || a.url); }
  function arqAudio(u) { return String(u || '').split(/[?#]/)[0].split('/').pop(); }
  function regAvisoAudio(a) {
    var g = null; try { g = JSON.parse(localStorage.getItem('spot-aviso-audio')); } catch (e) {}
    return g && g.dia === hojeBR() && g.id === chaveAudio(a) ? g : { dia: hojeBR(), id: chaveAudio(a), n: 0, ult: 0 };
  }
  function gravarAvisoAudio(g) { try { localStorage.setItem('spot-aviso-audio', JSON.stringify(g)); } catch (e) {} }
  function horaBR() { return +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hour12: false }).format(new Date()) % 24; }
  // ouviu = deu play no áudio do dia em qualquer lugar do app (Agora, Mesa, gráfico, folha)
  if (EM_WEB) document.addEventListener('play', function (e) {
    var a = audioDoDia(), el = e.target; if (!a || !el || el.tagName !== 'AUDIO' || arqAudio(el.currentSrc || el.src) !== arqAudio(urlDoSite(a.url))) return;
    var g = regAvisoAudio(a); if (!g.ouviu) { g.ouviu = 1; gravarAvisoAudio(g); }
  }, true);
  function podeAvisarAudio() {
    // na Agora nova quem chama para o áudio é a luz em volta do Ler e Ouvir: o balão por cima repetiria o convite
    if (AG5 && estado.aba === 'agora') return null;
    var a = audioDoDia(); if (!EM_WEB || !spot || !a || horaBR() >= AUDIO_AVISO.ateHora) return null;
    var g = regAvisoAudio(a);
    return !g.ouviu && !g.fim && g.n < AUDIO_AVISO.vezes && Date.now() - (g.ult || 0) >= AUDIO_AVISO.intervalo ? a : null;
  }
  // não entra no meio de um toque: espera 6 s sem a pessoa mexer na tela
  var ultToque = 0; if (EM_WEB) ['pointerdown', 'touchstart', 'keydown', 'scroll'].forEach(function (ev) { document.addEventListener(ev, function () { ultToque = Date.now(); }, { capture: true, passive: true }); });
  function avisarAudio(origem) {
    var a = podeAvisarAudio(); if (!a || ocupado() || Date.now() - ultToque < 6000 || podeConvidar() || document.querySelector('.rc-fundo, .sroda, .tour')) return false;
    var r = retSpot(); if (!r) return false;
    var g = regAvisoAudio(a); g.n = (g.n || 0) + 1; g.ult = Date.now(); gravarAvisoAudio(g);
    conta('aviso-audio/' + (origem || 'abertura') + '-' + g.n);
    if (conversa) conversa.pausar(true);
    var o = document.createElement('div'); o.className = 'rc-fundo au-fundo';
    var sp = document.createElement('button'); sp.type = 'button'; sp.className = 'rc-spot au-spot'; sp.setAttribute('aria-label', 'Ouvir o áudio do Diego'); sp.setAttribute('data-au-ouvir', ''); sp.innerHTML = SpotDesenho.svg('rc-');
    sp.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    var dur = a.duracaoSeg ? ' · ' + (a.duracaoSeg >= 60 ? Math.round(a.duracaoSeg / 60) + ' min' : a.duracaoSeg + ' s') : '';
    var b = document.createElement('div'); b.className = 'sp-recado au-aviso'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Áudio do Diego de hoje');
    b.innerHTML = '<div class="spr-corpo"><span class="spr-t">Tem áudio do Diego de hoje. Quer ouvir?</span>' +
      '<small>' + esc(a.titulo || 'Áudio do Diego') + ' · ' + horaDe(a.em) + dur + '</small>' +
      '<div class="cvt-bts"><button type="button" class="cvt-sim au-ouvir" data-au-ouvir>' + PLAY.split('</svg>')[0].replace('class="i-play"', 'class="au-play"') + '</svg>' + 'Ouvir agora</button><button type="button" class="cvt-nao" data-au-hoje>Hoje não</button></div></div>';
    o.appendChild(sp); o.appendChild(b); document.body.appendChild(o);
    esconderSpot(true); spotVivo(sp.querySelector('svg'), 'rc-', { olhos: 'wink' });
    posBalao(b, r);
    requestAnimationFrame(function () { o.classList.add('on'); b.classList.add('on'); });
    var fechado = false;
    var fim = function () { if (fechado) return; fechado = true; o.classList.remove('on'); b.classList.remove('on'); setTimeout(function () { o.remove(); esconderSpot(false); if (conversa) conversa.pausar(estado.aba !== 'agora'); }, 260); };
    o.addEventListener('click', function (e) {
      if (e.target.closest('[data-au-ouvir]')) {
        conta('aviso-audio/ouvir'); var ka = 'diego:audio:' + (a.id || a.url); verNovidade(ka, ka);
        var g2 = regAvisoAudio(a); g2.ouviu = 1; gravarAvisoAudio(g2);
        fim(); ouvirAudio({ url: a.url, titulo: a.titulo || 'Áudio do Diego', em: a.em, dur: a.duracaoSeg }); return; // o play vem do toque (iPhone exige)
      }
      if (e.target.closest('[data-au-hoje]')) { conta('aviso-audio/hoje-nao'); var g3 = regAvisoAudio(a); g3.fim = 1; gravarAvisoAudio(g3); fim(); return; }
      if (!e.target.closest('.au-aviso')) fim(); // toque fora só fecha (conta como uma das 3 vezes)
    });
    return true;
  }
  window.SpotAvisoAudio = avisarAudio;
  // uma vez por abertura (e ao voltar para o app), numa hora tranquila: depois da conversa ou 12 s depois de abrir.
  // O convite dos alertas, se for a vez dele, vem antes.
  if (EM_WEB) (function () {
    var t0 = 0, vez = 0;
    var tentar = function (v) {
      if (v !== vez || !podeAvisarAudio()) return;
      var visto = false; try { visto = !!localStorage.getItem('spot-inicio-visto'); } catch (e) {}
      if (!visto || estado.aba !== 'agora' || !estado.dados) return setTimeout(function () { tentar(v); }, 5000);
      if (Date.now() - t0 < 12000 && conversa && !conversa.terminou()) return setTimeout(function () { tentar(v); }, 3000);
      if (Date.now() - t0 > 240000) return;
      if (!avisarAudio(t0 === tInicio ? 'abertura' : 'volta')) setTimeout(function () { tentar(v); }, 4000);
    };
    var tInicio = Date.now();
    var abrir = function () { t0 = Date.now(); var v = ++vez; setTimeout(function () { tentar(v); }, 6000); };
    t0 = tInicio; vez = 1; setTimeout(function () { tentar(1); }, 6000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') abrir(); else vez++; });
  })();
  // olhos que viram placar: seta e variação do dia, alternando com os olhos (igual ao $pot do computador)
  var timerPlacar = null, mostrandoPlacar = false;
  // cotação na antena do $pot (app e painel): vermelho na alta, verde na queda
  function antenaWeb(d, dec) {
    var c = d && d.cotacao, svg = spot && spot.el.querySelector('svg.spot-svg'); if (!svg) return;
    var v = dec && dec.variacao, sentido = v == null || isNaN(v) ? 'eq' : v > 0.0049 ? 'up' : v < -0.0049 ? 'dn' : 'eq';
    if (CONTA.em) return; // contando para um dado: a antena mostra o relógio
    // 18/12 noite (Diego): na tela simples, com o $pot ao lado da taxa grande, a antena fica com o "$" (sem a placa repetida)
    var soCifrao = telaSimples() && estado.aba === 'agora' && !!svg.closest('.as-dolar, .as-entenda');
    SpotDesenho.antena(svg, spot.prefixo, !soCifrao && c && c.valor != null ? F.num(c.valor, AG5 ? 3 : c.casas || 3) : '', sentido); // 11/12 (Diego): a taxa continua na cabeça do $pot
  }
  function cicloPlacar() {
    if (!spot || timerPlacar) return;
    var passo = function () {
      var dec = spot.decisao(), svg = spot.el.querySelector('svg.spot-svg');
      mostrandoPlacar = !mostrandoPlacar && dec && dec.variacao != null;
      SpotDesenho.placar(svg, spot.prefixo, dec, mostrandoPlacar);
      timerPlacar = setTimeout(passo, mostrandoPlacar ? 5000 : 3500);
    };
    timerPlacar = setTimeout(passo, 1200);
  }
  // reação quando o dólar muda de faixa (passa de 0,30% ou de 0,70%): pula na alta, murcha na queda
  function reagir(dec) {
    if (!EM_WEB || !spot || !dec) return;
    if (web.faixaAnt && web.faixaAnt !== dec.faixa) {
      var b = spot.el.querySelector('.sw-botao'), sobe = /alta/.test(dec.faixa) || (/lateral/.test(web.faixaAnt) && dec.variacao > 0);
      b.classList.remove('reage-sobe', 'reage-cai'); void b.offsetWidth; b.classList.add(sobe ? 'reage-sobe' : 'reage-cai');
    }
    web.faixaAnt = dec.faixa;
  }
  // contagem regressiva: de 30 min antes até a hora do dado
  var MIN_ANTES = 30, timerConta = null;
  function proximoDado(d) {
    var agora = agoraRef(d).getTime(), r = null;
    (d.agenda || []).forEach(function (e) {
      if (e.resultado) return;
      var t = new Date(e.em).getTime(), dt = t - agora;
      if (dt > 0 && dt <= MIN_ANTES * 60000 && (!r || t < new Date(r.em).getTime())) r = e;
    });
    return r;
  }
  // balão do $pot no app: o próximo dado da agenda, com hora e quanto falta
  function fraseProximo(d) {
    var agora = agoraRef(d).getTime(), r = null;
    (d.agenda || []).forEach(function (e) { var t = new Date(e.em).getTime(); if (!e.resultado && t > agora && (!r || t < new Date(r.em).getTime())) r = e; });
    if (!r) return null;
    var min = Math.round((new Date(r.em).getTime() - agora) / 60000), falta = min < 60 ? min + ' min' : Math.floor(min / 60) + 'h' + (min % 60 ? String(min % 60).padStart(2, '0') : '');
    // 04/12: antes qualquer dia que não fosse hoje virava "amanhã"
    var nd = Math.round((new Date(F.dataISO(r.em) + 'T12:00:00-03:00') - new Date(F.dataISO(new Date(agora).toISOString()) + 'T12:00:00-03:00')) / 864e5);
    var dia = nd === 0 ? '' : nd === 1 ? 'amanhã ' : (nd < 7 ? F.partesBR(r.em).weekday.replace('-feira', '') + ', ' : '') + 'dia ' + (+F.partesBR(r.em).day) + ', ';
    return { html: 'Próximo dado: <b>' + esc(r.nomeCurto || r.titulo) + '</b>, ' + dia + 'às ' + horaDe(r.em) + '.', meta: dia ? '' : 'Faltam ' + falta };
  }
  function faixaConta(d) {
    var e = proximoDado(d);
    if (!e) return '';
    return '<button class="conta" type="button" data-ir="vem" data-em="' + esc(e.em) + '"><span class="conta-rel" aria-hidden="true"></span>' +
      '<span class="conta-txt"><b>' + esc(e.nomeCurto || e.titulo) + '</b><small>' + (PAIS[e.pais] || e.pais || '') + ' · sai às ' + horaDe(e.em) + '</small></span>' +
      '<span class="conta-t" data-conta>--:--</span></button>';
  }
  function tictac() {
    clearInterval(timerConta);
    var el = document.querySelector('.conta [data-conta]'); if (!el) return;
    var alvo = new Date(el.closest('.conta').dataset.em).getTime();
    var passo = function () {
      var ms = alvo - (estado.dados ? agoraRef(estado.dados).getTime() + (Date.now() - estado.relogioBase) : Date.now());
      if (ms <= 0) { el.textContent = 'agora'; clearInterval(timerConta); return; }
      var s = Math.ceil(ms / 1000); el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    };
    passo(); timerConta = setInterval(passo, 1000);
  }
  // ---------- 05/12 (Diego aprovou): tela inicial e menu do $pot em roda, só no app do celular ----------
  var RODA = EM_WEB && window.SpotRoda ? window.SpotRoda : null;
  function svgDoSpot() { return spot && spot.el.querySelector('.sw-botao svg.spot-svg'); }
  // 30/12: na Agora nova e no Plano o $pot que se vê é o de dentro da casca (#ag5). O balão saía do antigo, que está escondido, e caía
  // no canto da tela sem ninguém ao lado. Fora da vista (tela rolada), devolve nulo e o recado tenta de novo depois.
  function spotAg5() {
    var c = document.getElementById('ag5'), r = c && c.shadowRoot, L = r && r.querySelector('#larga'); if (!r) return null;
    return [L && L.shadowRoot && L.shadowRoot.querySelector('.sp svg')].concat([].slice.call(r.querySelectorAll('#sp svg, .sp3 svg'))).filter(function (e) {
      if (!e) return false; var q = e.getBoundingClientRect(); return q.width > 20 && q.top > 0 && q.bottom < innerHeight && q.left > -4 && q.right < innerWidth + 4 && (e === ESC_AG5 || getComputedStyle(e).visibility !== 'hidden'); })[0] || null;
  }
  function retSpot() { var s = document.body.classList.contains('ag5-cobre') ? spotAg5() : svgDoSpot(); return s ? s.getBoundingClientRect() : null; }
  function taxaDoSpot() {
    var c = estado.dados && estado.dados.cotacao, dec = spot && spot.decisao(), v = dec && dec.variacao;
    return { taxa: c && c.valor != null ? F.num(c.valor, AG5 ? 3 : c.casas || 3) : '', sentido: v == null || isNaN(v) ? 'eq' : v > 0.0049 ? 'up' : v < -0.0049 ? 'dn' : 'eq', cotacao: c && c.valor };
  }
  var ESC_AG5 = null; // o $pot da casca que ficou escondido enquanto a cópia dele fala
  function esconderSpot(sim) {
    if (ESC_AG5) { ESC_AG5.style.visibility = ''; ESC_AG5 = null; }
    if (sim && document.body.classList.contains('ag5-cobre') && (ESC_AG5 = spotAg5())) ESC_AG5.style.visibility = 'hidden';
    if (spot) spot.el.querySelector('.sw-botao').style.visibility = sim ? 'hidden' : '';
  }
  // 19/12 (Diego): "quando ele conclui a mudança de lado talvez deveria aparecer a opção dele escolher qual valor aparecer
  // na tela inicial". Com mais de uma conta a vencer, a pessoa escolhe; a nova já vem marcada
  // 19/12 (Diego): um fluxo só, no mesmo estilo da Sua conta (folha clara): salvou ou trocou o lado →
  // "Qual conta aparece na tela inicial?" com botão Salvar → confirmação "Pronto". Fechar sem escolher = a que vence primeiro.
  function contasFuturas() { var hoje = hojeBR(); return vencs().filter(function (x) { return x && x.valor && (!x.data || x.data >= hoje); }); }
  function linhaConta(v) { return esc(valorTxt(v)) + (v.data ? ' · vence ' + dataBR(v.data) : ''); }
  function escolherContaTela(nova, mexida) {
    var l = contasFuturas();
    try { localStorage.removeItem('spot-conta-tela'); } catch (e) {}
    ultimaChave = null; if (estado.dados) render(estado.dados);
    var feita = l.filter(function (x) { return x.id === (nova || mexida); })[0];
    var aviso = !(nova || mexida) ? '' : '<div class="esc-feito"><span class="esc-ck" aria-hidden="true">✓</span><div><b>' + (nova ? 'Lado trocado e salvo' : 'Conta salva') + '</b><span>' + (feita ? esc(nomeFluxo(feita)) + ' · ' + linhaConta(feita) : 'Salvo no seu objetivo') + '</span></div></div>';
    if (l.length < 2) { pronto(l[0]); return; }
    var prim = l.filter(function (x) { return x.data; })[0] || l[0];
    var html = '<div class="esc-conta">' + aviso + (aviso ? '<p class="folha-eti esc-passo">Último passo</p>' : '') + '<h3>Qual conta aparece na tela inicial?</h3>' +
      '<p class="folha-sub">As outras continuam salvas no seu objetivo.</p><div class="esc-lista" role="radiogroup">' +
      l.map(function (v) { return '<button type="button" role="radio" aria-checked="' + (v.id === prim.id) + '" class="esc-op' + (v.id === prim.id ? ' on' : '') + '" data-esc-conta="' + esc(v.id) + '"><span class="esc-bola" aria-hidden="true"></span><span class="esc-tx"><b>' + esc(nomeFluxo(v)) + (v.id === nova ? ' <i>nova</i>' : v.id === mexida ? ' <i>editada</i>' : '') + '</b><span>' + linhaConta(v) + (v.id === prim.id ? ' · vence primeiro' : '') + '</span></span></button>'; }).join('') +
      '</div><button type="button" class="folha-ok esc-salvar" data-esc-salvar>Salvar</button><p class="folha-nota esc-nota">Se fechar sem escolher, fica a que vence primeiro.</p></div>';
    abrirFolha(html, true);
  }
  function pronto(v) {
    var html = '<div class="esc-conta esc-pronto"><span class="esc-ok" aria-hidden="true">✓</span><h3>Pronto, está salvo</h3>' +
      (v ? '<p class="folha-sub">Na tela inicial agora:</p><div class="esc-op on esc-fixa"><span class="esc-tx"><b>' + esc(nomeFluxo(v)) + '</b><span>' + linhaConta(v) + '</span></span></div>' : '') +
      '<button type="button" class="folha-ok esc-salvar" data-fechar>Ver a tela inicial</button></div>';
    abrirFolha(html, true);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-esc-conta]');
    if (b) { e.stopPropagation(); [].forEach.call(document.querySelectorAll('[data-esc-conta]'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); return; }
    var s = e.target.closest && e.target.closest('[data-esc-salvar]'); if (!s) return;
    e.stopPropagation();
    var on = document.querySelector('.esc-op.on[data-esc-conta]'), id = on && on.getAttribute('data-esc-conta');
    try { localStorage.setItem('spot-conta-tela', id); } catch (x) {}
    conta('toque/conta-tela'); ultimaChave = null; if (estado.dados) render(estado.dados);
    pronto(contasFuturas().filter(function (x) { return x.id === id; })[0]);
  }, true);
  // 21/12 (Diego): a entrada nova (um lado e um objetivo, sem perguntar pessoa ou empresa nem qual conta aparece na Agora)
  function falarDoObjetivo() {
    if (!conversa || !estado.dados) return;
    var f = null; try { f = CONVERSA.roteiro(ctxConversa(estado.dados, {})).filter(function (l) { return l.id === 'lado'; })[0]; } catch (e) {}
    if (f) conversa.trocar(f); else { conversa.pausar(true); conversa = null; } // só acompanha: a conversa recomeça sem falar de conta
  }
  function entradaNova(direto, alvo, t) {
    var p = perfil(), c = contaDoTopo(), v = c && c.id ? vencs().filter(function (x) { return x.id === c.id; })[0] : null, at = null;
    if (v) at = { objetivo: objDaConta(v), quem: v.quem || quemSou(), lado: v.lado, valor: v.valor, moeda: v.moeda, data: v.data, nome: v.desc || '' };
    else if (p) at = { objetivo: p.objetivo, quem: quemSou(), lado: p.lado, valor: p.valor, moeda: p.moeda, data: '' };
    var velho = v || (p && p.valor && p.lado !== 'acompanha' ? { lado: p.lado, tipo: p.objetivo === 'viagem' ? 'viagem' : null, valor: p.valor, moeda: p.moeda } : null);
    var s = ((estado.dados && estado.dados.serie) || []).map(function (x) { return x.valor; }).filter(Boolean);
    if (s.length < 8) s = ((EXTRA.ano && EXTRA.ano.pontos) || []).slice(-24).map(function (x) { return x.v; });
    SpotEntrada.inicio({ direto: !!direto, alvo: alvo || null, atual: at, taxa: t.taxa, sentido: t.sentido, cotacao: t.cotacao, limite: limiteUSD(), serie: s, mes: pontosDoAno().slice(-22).map(function (x) { return x.v; }), aoEvento: conta,
      figura: function (svg, pre, id) { figuraNaCabeca(svg, pre, id && FIG_DO_TIPO[id] ? id : null); },
      // o que deixa de ser acompanhado se a pessoa mudar de lado, para ela ler antes de trocar
      antigo: velho ? { nome: resumoConta(velho).replace(/US\$/g, 'USD'), data: !!velho.data, alertas: alertas().map(function (x) { return 'R$ ' + F.num(x.valor, 3); }) } : null,
      avisos: window.SpotAvisos && SpotAvisos.situacao() === 'pode' && !SpotAvisos.ligado() ? { ligar: function () { return SpotAvisos.ligar(alertas(), true); }, ajustes: SpotAvisos.nativo ? SpotAvisos.abrirAjustes : null } : null,
      // o alerta de taxa é oferecido logo no início e de novo a cada troca de objetivo
      alerta: function () {
        var cot = cotAgora(), c = contaDoTopo(), tem = c && c.valor; if (cot == null || alertas().length) return null;
        return { frase: tituloAlerta3(tem ? c : null, cot), casas: intTaxa(cot), taxa: F.num,
          ats: (tem ? atalhosAlerta3(cot, c.lado) : [-1, 1, 2].map(function (q) { return { p: q, v: Math.round(cot * (1 + q / 100) * 1000) / 1000 }; })).map(function (a) { a.t = F.num(a.v, 3); a.q = (a.p > 0 ? '+' : '−') + String(Math.abs(a.p)).replace('.', ',') + '%'; a.r = tem ? contaDe(c, a.v).txt : ''; return a; }),
          ler: lerValor, validar: function (v) { return validarAviso(v, cot, alertas()); },
          salvar: function (v) { v = Math.round(v * 1000) / 1000; salvarAlertas(alertas().concat({ valor: v, dir: v >= cot ? 'acima' : 'abaixo', criadoEm: Date.now() })); sincronizarAvisos(); conta('alerta/na-entrada'); } };
      },
      salvar: function (x) { return salvarEntrada(x, !!direto); },
      aoTerminar: function (x, extra) {
        gravarRascunhoAg5(null);
        // a luz em volta do Ler e Ouvir só corre quando a entrada sai; antes ela passaria escondida
        if (AG5_API) setTimeout(function () { pintarAg5(); if (extra && extra.aviso) AG5_API.aviso(extra.aviso); AG5_API.luz(1100); }, 0);
        try { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); } catch (e) {}
        // o $pot passa a falar do lado novo na hora (antes ele ainda pedia "me conta o seu lado" logo depois da entrada)
        if (x) falarDoObjetivo();
        esconderSpot(false); atualizarBalao(); if (x && estado.dados && estado.aba === 'meu') { renderMeu(estado.dados); var rl = $('#rolagem'); if (rl) rl.scrollTop = 0; }
        if (!direto) { var g0 = regLemb(); g0.entrou = hojeBR(); g0.prox = maisDias(sorteio(1, 3)); if (extra && extra.convite) g0.ult.avisos = hojeBR(); /* já respondeu ao convite na entrada: os avisos vão para o fim da fila */ gravarLemb(g0); } // o primeiro lembrete nunca vem no dia da entrada
      } });
  }
  function telaInicial(direto, alvo) {
    if (!RODA) return;
    var t = taxaDoSpot();
    if (spot) spot.fechar();
    esconderSpot(true);
    if (AG3 && window.SpotEntrada) return entradaNova(direto, alvo, t);
    // 13/12 (Diego): quem volta para trocar o lado vê o valor e a data que deu na entrada (eles viraram uma conta do Meu dólar)
    var atual = perfil(), vi = lerLista('spot-vencs').filter(function (x) { return x.origem === 'inicio'; })[0];
    if (atual && !atual.valor && vi) atual = Object.assign({}, atual, { valor: vi.valor, moeda: vi.moeda, data: vi.data });
    RODA.inicio({ novo: AG2, direto: !!direto, alvo: alvo || null, atual: atual, taxa: t.taxa, sentido: t.sentido, cotacao: t.cotacao, limite: limiteUSD(),
      destino: retSpot, aoEvento: conta,
      // 17/12 (Diego): na tela do valor, o $pot leva na cabeça a figura do lado escolhido (avião, casa, gráfico...)
      figura: function (svg, pre, id) { figuraNaCabeca(svg, pre, id && FIG_DO_TIPO[id] ? id : null); },
      // 16/12 (Diego): pedir os avisos já na entrada, onde o aparelho pode receber com o app fechado
      avisos: !direto && window.SpotAvisos && SpotAvisos.situacao() === 'pode' && !SpotAvisos.ligado() ? { ligar: function () { return SpotAvisos.ligar(alertas(), true); } } : null,
      aoTerminar: function (p) {
        try { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); } catch (e) {}
        if (p) {
          // 13/12 (Diego): valor e data dados na entrada viram direto uma conta do Meu dólar, com data.
          // Trocar o lado de novo substitui a conta que veio da entrada (não cria outra igual).
          var dt = p.data; delete p.data;
          if (p.valor && dt) {
            var tp = p.objetivo === 'viagem' && p.lado !== 'recebe' ? 'viagem' : p.lado === 'recebe' ? 'receber' : 'pagar';
            var l = lerLista('spot-vencs').filter(function (x) { return x.origem !== 'inicio'; });
            var nid = 'v' + Date.now();
            l.push({ id: nid, origem: 'inicio', tipo: tp, lado: TIPOS_FLUXO[tp].lado, valor: p.valor, moeda: p.moeda, data: dt, desc: '', cotAnotada: cotAgora(), em: Date.now() });
            gravarLista('spot-vencs', l); p.valor = 0; conta('meu-dolar/anotou-na-entrada');
            // 19/12 (Diego): depois de trocar o lado, a pessoa confirma qual conta aparece na tela inicial (sem escolher, vale a que vence primeiro)
            if (direto) var escolher = nid;
          }
          salvarPerfil(p); conta('perfil/' + p.lado);
        }
        esconderSpot(false); atualizarBalao();
        if (typeof escolher !== 'undefined' && escolher) { ultimaChave = null; if (estado.dados) render(estado.dados); setTimeout(function () { escolherContaTela(escolher); }, 450); }
        // 14/12 (Diego): logo depois da entrada, o $pot convida para ligar os alertas
        // 16/12: os avisos agora são um passo da entrada; o convite do $pot fica para as próximas aberturas
        if (!direto) { var g0 = regConvite(); g0.ult = Date.now(); g0.n = (g0.n || 0) + 1; try { localStorage.setItem('spot-convite-avisos', JSON.stringify(g0)); } catch (e) {} }
      } });
  }
  // 29/12 (Diego): o $pot só avisa; a lista de opções mora no botão Mesa. Tocar nele abre a novidade mais recente que a pessoa
  // ainda não viu, sempre entre os pontos azuis de Notícias, para o toque e os pontos nunca discordarem. Sem novidade, ele diz uma frase curta sobre a aba.
  function toqueNoSpotAg5() {
    var d = estado.dados, li = null, hm = -1;
    // a de hora mais nova, porque a tela põe o destaque do dia em cima mesmo quando ele é mais antigo
    document.querySelectorAll('#p-mesa .nv').forEach(function (n) { var c = n.closest('[data-mesa-item],button,[role="button"]'), t = /(\d{1,2})h(\d{2})/.exec(n.parentNode.textContent), v = t ? t[1] * 60 + +t[2] : 0; if (c && v > hm) { li = c; hm = v; } });
    if (li) { conta('spot/novidade'); li.click(); if (estado.aba !== 'mesa') setTimeout(function () { renderMesa(estado.dados); }, 400); return true; }
    conta('spot/frase'); var e = proximoDado(d);
    falaCurtaAg5(estado.aba !== 'vem' ? 'Você já viu tudo por aqui. Quando sair algo novo, eu aviso.' : e ? 'O próximo sai às ' + horaDe(e.em) + '. Eu aviso quando sair.' : 'Hoje não falta mais nenhum dado.');
    return true;
  }
  function falaCurtaAg5(t) {
    var r = retSpot(), f = document.getElementById('sp-frase'); if (!r) return;
    if (!f) { f = document.createElement('div'); f.id = 'sp-frase'; f.setAttribute('role', 'status'); document.body.appendChild(f); }
    f.textContent = t; f.classList.remove('on'); f.style.maxWidth = Math.min(280, innerWidth - 32) + 'px';
    var w = f.offsetWidth, a = f.offsetHeight, x = Math.max(16, Math.min(innerWidth - w - 16, r.left + r.width / 2 - w / 2));
    f.style.left = x + 'px'; f.style.top = (r.top - a - 8 > 60 ? r.top - a - 8 : r.bottom + 8) + 'px';
    requestAnimationFrame(function () { f.classList.add('on'); });
    clearTimeout(f.t); f.t = setTimeout(function () { f.classList.remove('on'); }, 5200);
  }
  function abrirMenuRoda() {
    if (reverRecado()) return true;
    if (AG5 && estado.dados) return toqueNoSpotAg5();
    var r = retSpot(); if (!r || !estado.dados) return false;
    var d = estado.dados, t = taxaDoSpot(), p = perfil(), vs = vencs().filter(function (x) { return diasAte(x.data) >= 0; }), n = qtosNovos(), al = alertas();
    var nomeLado = p ? ((RODA.LADOS.filter(function (l) { return l.id === p.objetivo; })[0] || RODA.LADOS.filter(function (l) { return l.conta === p.lado; })[0] || {}).t || '') : '';
    var nFatos = fatosDoDia(d).length;
    var opcoes = [];
    // 07/12 (Diego): com novidades não vistas, a primeira opção leva à Mesa, onde elas têm o ponto azul.
    // O recado com o número aparece uma vez por leva; nos toques seguintes a opção continua na frente, sem repetir o recado.
    var fala = null;
    if (n) {
      opcoes.push({ id: 'novidades', ic: ICONES.novidades, t: n === 1 ? 'Ver a novidade' : 'Ver as ' + n + ' novidades', s: 'em Notícias, com o ponto azul', novo: true, acao: function () { irPara('mesa'); setTimeout(function () { var a = document.querySelector('#p-mesa .nv'); if (a) a.closest('li').scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 350); } });
      var ids = Object.keys(estado.novos), avisadas = [];
      try { avisadas = JSON.parse(localStorage.getItem('spot-novidades-avisadas')) || []; } catch (e) {}
      if (!Array.isArray(avisadas)) avisadas = [];
      if (ids.some(function (k) { return avisadas.indexOf(k) < 0; })) {
        fala = (n === 1 ? 'Você tem 1 novidade.' : 'Você tem ' + n + ' novidades.') + ' Estão em Notícias, com o ponto azul.';
        try { localStorage.setItem('spot-novidades-avisadas', JSON.stringify(avisadas.concat(ids).slice(-200))); } catch (e) {}
      }
    }
    // 08/12 (Diego): Vem aí e Consultas entraram aqui (saíram da doca); Textos do Diego leva à Mesa (Mexeu saiu)
    var pd = proximoDado(d) || (d.agenda || []).filter(function (e) { return !e.resultado && new Date(e.em) > agoraRef(d); }).sort(function (x, y) { return new Date(x.em) - new Date(y.em); })[0];
    opcoes = opcoes.concat([
      { id: 'mexeu', ic: ICONES.mexeu, t: 'Por que mexeu hoje', s: nFatos ? nFatos + (nFatos === 1 ? ' fato hoje' : ' fatos hoje') : 'o dia até agora',
        abrir: function () { return { titulo: 'Por que mexeu hoje', sub: 'até ' + horaDe(new Date(agoraRef(d)).toISOString()), html: '<p class="sr-txt">' + respostaMexeu(d) + '</p><div class="sr-acoes"><button type="button" data-ir-sr="mesa">Ver tudo em Notícias</button></div>',
          ligar: function (c, fechar) { c.querySelector('[data-ir-sr]').onclick = function () { fechar(); irPara('mesa'); }; } }; } },
      { id: 'mim', ic: ICONES.mim, t: 'E para mim', s: nomeLado ? 'seu lado: ' + nomeLado : 'conte o seu lado',
        abrir: function () { return { titulo: 'E para mim', sub: nomeLado ? 'seu lado: ' + nomeLado : '', html: '<p class="sr-txt">' + respostaParaMim(d) + '</p><div class="sr-acoes"><button type="button" data-lado-sr>' + (p ? 'Trocar meu lado' : 'Contar o meu lado') + '</button><button type="button" class="leve" data-ir-sr>Ver o que vem aí</button></div>',
          ligar: function (c, fechar) { c.querySelector('[data-lado-sr]').onclick = function () { fechar(); setTimeout(function () { telaInicial(true); }, 260); }; c.querySelector('[data-ir-sr]').onclick = function () { fechar(); irPara('vem'); }; } }; } },
      { id: 'vem', ic: ICONES.vem, t: AG5 ? 'Agenda' : 'Vem aí', s: pd ? 'próximo às ' + horaDe(pd.em) + ': ' + semEmoji(pd.titulo) : 'agenda dos próximos dados', acao: function () { irPara('vem'); } },
      { id: 'consulta', ic: ICONES.consulta, t: AG5 ? 'Cotações de referência' : 'Consultas', s: 'fechamento, PTAX e No Radar', acao: function () { irPara('consulta'); } },
      { id: 'diego', ic: ICONES.diego, t: 'Textos do Diego', s: 'leitura do dia, em Notícias', acao: function () { irPara('mesa'); } },
      { id: 'vencs', ic: ICONES.vencs, t: 'Meus vencimentos', s: vs.length ? vs.length + (vs.length === 1 ? ' anotado' : ' anotados') + ' · próximo ' + dataBR(vs[0].data) : 'nenhum anotado',
        abrir: function () {
          var cot = cotAgora(), h = '';
          vs.forEach(function (v, i) {
            var hoje = cot != null ? contaDe(v, cot).total : null, brv = emBRL(v);
            h += '<div class="sr-venc"><b>' + esc(nomeFluxo(v)) + '</b><span class="r">' + esc(valorTxt(v)) + '</span>' +
              '<span>vence ' + dataBR(v.data) + ' · ' + quandoTxt(diasAte(v.data)).replace('vence ', '') + '</span><span class="r2">' + (hoje != null ? 'hoje ' + contaDe(v, cot).txt : '') + '</span>' +
              (i === 0 && hoje != null ? '<div class="sr-cen">' + [-3, 0, 3, 5].map(function (q) { return '<span' + (q ? '' : ' class="hj"') + '>' + (q ? (q > 0 ? '+' : '−') + Math.abs(q) + '%' : 'hoje') + '<b>' + F.num(brv ? v.valor / (cot * (1 + q / 100)) : hoje * (1 + q / 100), 0) + '</b></span>'; }).join('') + '</div>' : '') + '</div>';
          });
          if (!vs.length) h = '<p class="sr-txt">Você ainda não anotou nenhuma conta em dólar. Anote a data e o valor, e eu acompanho quanto ela vale em reais até lá.</p>';
          var prox = vs[0];
          return { titulo: 'Meus vencimentos', sub: vs.length ? vs.length + (vs.length === 1 ? ' anotado' : ' anotados') + ' · próximo ' + quandoTxt(diasAte(prox.data)).replace('vence ', '') : '', html: h +
            '<div class="sr-acoes">' + (prox ? '<a href="' + esc(linkWhats(msgFluxo(prox))) + '" target="_blank" rel="noopener" data-wa-sr>Falar com a Mesa sobre a operação</a>' : '') +
            '<button type="button" data-anotar-sr>Anotar vencimento</button></div>',
            ligar: function (c, fechar) { c.querySelector('[data-anotar-sr]').onclick = function () { fechar(); meuDolar.aba = 'venc'; meuDolar.form = 'venc'; folhaMeuDolar(); };
              var wa = c.querySelector('[data-wa-sr]'); if (wa) wa.addEventListener('click', function () { conta('toque/pedir-cotacao/vencimento'); }); } };
        } },
      { id: 'alerta', ic: ICONES.alertas, t: 'Alertas', s: al.length ? al.length + (al.length === 1 ? ' aviso de preço ligado' : ' avisos de preço ligados') : 'avisos do que está acontecendo', acao: function () { folhaAlerta(); } },
      { id: 'conta', ic: ICONES.conta, t: 'Fazer a conta', s: 'dólar em reais', acao: function () { VOLTA_SPOT = true; folhaCalc(); VOLTA_SPOT = false; } },
      { id: 'falar', ic: ICONES.falar, t: 'Falar com a Mesa', s: 'WhatsApp do Diego', acao: function () { folhaContato(); } }
    ]);
    if (spot) spot.fechar();
    esconderSpot(true);
    RODA.menu({ origem: r, taxa: t.taxa, sentido: t.sentido, opcoes: opcoes, fala: fala, destino: retSpot, aoEvento: conta,
      aoFechar: function () { esconderSpot(false); } });
    return true;
  }
  if (!EM_JANELA && typeof SpotWidget !== 'undefined') {
    var temChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync;
    var acoes = [
      { chave: 'mostrar', rotulo: 'Mostrar na tela', fn: function () { mostrarNaTela(true); } },
      { chave: 'barra', rotulo: 'Só na barra', leve: true, fn: function () { mostrarNaTela(false); } },
      { chave: 'lateral', rotulo: 'Voltar para a lateral', leve: true, fn: function () { if (temChrome) chrome.storage.local.set({ spotPos: { x: 14, desvio: 0 } }); mostrarNaTela(true); } }
    ];
    // fora da extensão (versão do celular) não há $pot nos sites para mostrar ou esconder
    if (EM_WEB) acoes = acoesWeb();
    // 05/12 (Diego): no app o toque no $pot abre a roda; recados curtos (alerta, link copiado) aparecem numa linha fina sobre a doca
    function recado(titulo, texto) {
      var r = document.getElementById('sroda-recado');
      if (!r) { r = document.createElement('div'); r.id = 'sroda-recado'; r.setAttribute('role', 'status'); document.body.appendChild(r); }
      r.innerHTML = '<b>' + esc(titulo) + '</b><span>' + esc(texto) + '</span>';
      r.classList.remove('on'); void r.offsetWidth; r.classList.add('on');
      clearTimeout(recado.t); recado.t = setTimeout(function () { r.classList.remove('on'); }, 5000);
      r.onclick = function () { r.classList.remove('on'); };
    }
    spot = SpotWidget.montar({ alvo: $('#spot-dock'), raizCSS: document.head, canto: 'br', dock: true, tamanho: EM_WEB ? (temChrome ? 88 : AG2 ? 58 : 86) : 54, semFonte: EM_WEB, semFraseDeCotacao: !EM_WEB, acoes: temChrome || EM_WEB ? acoes : [],
      trocaFrase: EM_WEB ? fraseProximo : null,
      paraVoce: EM_WEB ? linhaVoce : null, aoVoce: EM_WEB ? function () { if (perfil()) folhaMeuDolar(); else folhaPerfil(); } : null,
      perguntas: EM_WEB ? PERGUNTAS : null,
      aoPerguntar: function (id) { conta('pergunta/' + id); },
      semBalao: !!RODA, aoAvisar: recado,
      aoClicar: function () { if (web.arrastou) { web.arrastou = false; return true; } if (EM_WEB && Date.now() - (web.tocou || 0) < 900) return true; if (RODA) { abrirMenuRoda(); return true; } return false; } });
    // 29/12: o $pot de Notícias e da Agenda ganha a mesma vida; parado, espia a primeira novidade da tela, ou o próximo dado
    if (EM_WEB && AG5 && window.SpotVida) { VIDA = SpotVida.ligar(spot.el.querySelector('svg'), spot.prefixo, { interesse: function () { var l = document.querySelectorAll(estado.aba === 'vem' ? '#p-vem .n-qd, #p-vem .n-li' : '#p-mesa .nv'), i; for (i = 0; i < l.length; i++) { var b = l[i].getBoundingClientRect(); if (b.width && b.top > 60 && b.bottom < innerHeight - 90) return l[i]; } return null; } }); }
    if (EM_WEB) { ligarArrasto(); spot.el.classList.add("menu-web"); marcarSpot(); }
    if (RODA) document.body.classList.add('com-roda');
    // o balão nunca passa da doca de abas: se faltar espaço, ele rola por dentro
    if (EM_WEB && window.MutationObserver) (function () {
      var bal = spot.el.querySelector('.sw-balao');
      var ajusta = function () { if (bal.hidden) return; bal.style.maxHeight = ''; var r = bal.getBoundingClientRect(), doca = document.querySelector('.spot-dock, .doca'), lim = doca ? doca.getBoundingClientRect().top : innerHeight; if (r.bottom > lim - 8 && r.top < lim) bal.style.maxHeight = Math.max(220, lim - 8 - r.top) + 'px'; };
      new MutationObserver(function () { requestAnimationFrame(ajusta); }).observe(bal, { attributes: true, attributeFilter: ['hidden'] });
    })();
    // primeira visita: o $pot pergunta o lado do cliente uma vez só (a pergunta fica no balão até ele responder)
    // 05/12: primeira abertura do app mostra a tela inicial (no lugar da pergunta no balão)
    if (RODA && !perfil()) { var viuInicio = null; try { viuInicio = localStorage.getItem('spot-inicio-visto'); } catch (e) {}
      if (!viuInicio) { var esperaDados = 0; (function quandoTiverDados() { if (!estado.dados && esperaDados++ < 15) return setTimeout(quandoTiverDados, 100); telaInicial(false); })(); } }
    else if (EM_WEB && !perfil()) { var jaPerguntou = null; try { jaPerguntou = localStorage.getItem('spot-perfil-perguntou'); } catch (e) {}
      if (!jaPerguntou) setTimeout(function () { if (perfil() || spot.aberto() || $('#folha:not([hidden])')) return; try { localStorage.setItem('spot-perfil-perguntou', '1'); } catch (e) {} spot.abrir(12); }, 3500); }
    if (EM_WEB && window.SpotPerfil) {
      setTimeout(perguntarApelido, 12000);
      var aoMudarConta = function () { umObjetivoSo(); ultimaChave = null; render(estado.dados); sincronizarAvisos(); };
      setTimeout(function () { SpotPerfil.sincronizar(aoMudarConta); }, 2500);
      // 18/12: @ único. Reserva o apelido de quem já tinha um e tenta de novo o @ pedido sem internet
      if (SpotPerfil.conferirArroba) setTimeout(function () { SpotPerfil.conferirArroba(); }, 4000);
      setInterval(function () { SpotPerfil.sincronizar(null, { soEnviar: true }); }, 60000);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') SpotPerfil.sincronizar(null, { soEnviar: true, keepalive: true }); else SpotPerfil.sincronizar(aoMudarConta); });
    }
    var naTela = true, cfgTela = { acompanhar: 'todos', acompanharAntes: 'todos' };
    function botao(ch) { return spot.el.querySelector('.sw-acoes [data-chave="' + ch + '"]') || document.createElement('button'); }
    // Sempre as mesmas três opções, no mesmo lugar. A escolha atual fica clara (branca) e a outra escura.
    function ajustarBotoes() {
      var m = botao('mostrar'), b = botao('barra');
      m.classList.toggle('leve', !naTela); m.setAttribute('aria-pressed', naTela);
      b.classList.toggle('leve', naTela); b.setAttribute('aria-pressed', !naTela);
    }
    web.mostrarNaTela = function (sim) { mostrarNaTela(sim); };
    ajustarBotoes();
    function mostrarNaTela(sim) {
      if (!temChrome) { naTela = sim; ajustarBotoes(); return; }
      if (sim === naTela) { spot.fechar(); return; }
      naTela = sim; ajustarBotoes();
      if (sim) chrome.storage.sync.set({ acompanhar: cfgTela.acompanharAntes && cfgTela.acompanharAntes !== 'nao' ? cfgTela.acompanharAntes : 'todos' });
      else chrome.storage.sync.set({ acompanhar: 'nao', acompanharAntes: cfgTela.acompanhar === 'nao' ? 'todos' : cfgTela.acompanhar });
      spot.fechar();
    }
    function lerTela() {
      if (!temChrome) return ajustarBotoes();
      chrome.storage.sync.get({ acompanhar: 'todos', acompanharAntes: 'todos' }, function (o) {
        cfgTela = o; naTela = o.acompanhar !== 'nao';
        ajustarBotoes();
      });
    }
    lerTela();
    if (temChrome) chrome.storage.onChanged.addListener(function (m) { if (m.acompanhar) lerTela(); });
    $('#dock-txt').addEventListener('click', function (e) { e.stopPropagation(); if (RODA) { abrirMenuRoda(); return; } if (spot.aberto()) spot.fechar(); else spot.abrir(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.spot-dock, .spot-slot')) spot.fechar(); });
  }
  function rodape(dec) {
    var eti = $('#dock-eti');
    eti.hidden = !dec.etiqueta;
    if (dec.etiqueta) eti.innerHTML = '<svg viewBox="0 0 48 48"><use href="#' + spot.prefixo + 'v-' + dec.etiqueta + '"/></svg>';
    $('#dock-leg').textContent = dec.legenda;
    $('#dock-meta').textContent = L.textoMensagem(dec.mensagem);
  }

  // ---------- render geral ----------
  var ultimaChave = null;
  function render(d) {
    // a cada minuto o fundo grava a hora da última leitura; se nada mais mudou, a tela fica como está
    var chave = JSON.stringify(Object.assign({}, d, { _fonte: d && d._fonte ? { ok: d._fonte.ok } : null, _parada: taxaParada(d), _fresca: taxaFresca(d) }));
    if (chave === ultimaChave) return;
    ultimaChave = chave;
    if (EM_WEB) {
      // no celular, o que o leitor ainda não viu fica guardado no aparelho: número no $pot e na aba
      var vistos = lerVistosWeb();
      SpotDados.itensDiego(d).forEach(function (x) {
        if (vistos.indexOf(x.chave) < 0) estado.novos[x.tipo === 'texto' ? 'dg-' + x.chave.split(':').slice(2).join(':') : x.chave] = true;
      });
      // 08/12: o número do $pot acompanha as novidades (a faixa "Do Diego" saiu do meio da Agora)
      setTimeout(marcarSpot, 0);
    }
    if (temChrome) {
      // o que o leitor ainda não viu ganha a marca de novo aqui dentro também; depois o número do ícone apaga
      chrome.storage.local.get({ diegoVistos: [] }, function (o) {
        var antes = Object.keys(estado.novos).length;
        SpotDados.itensDiego(d).forEach(function (x) {
          if (o.diegoVistos.indexOf(x.chave) < 0) estado.novos[x.tipo === 'texto' ? 'dg-' + x.chave.split(':').slice(2).join(':') : x.chave] = true;
        });
        if (!EM_JANELA) chrome.runtime.sendMessage({ tipo: 'painelVisto' }, function () { void chrome.runtime.lastError; });
        if (Object.keys(estado.novos).length !== antes) { estado.viuMexeu = estado.aba === 'mexeu'; desenharTudo(d); }
        marcarAba();
      });
    }
    desenharTudo(d);
    if (EM_WEB) marcarAba();
    marcarBatidos();
  }
  // 29/12 (Diego: "não está aparecendo o aviso (1) ou 2 no mascote"): o número do $pot é a conta dos pontos azuis de Notícias, nem um a mais.
  // Antes eram duas listas: a dele esquecia os dados e as notícias, e zerava inteira quando a pessoa tocava em Ler ou Ouvir na Agora.
  function novasN() {
    var d = estado.dados; if (!d) return [];
    if (hojeData(d) !== hojeBR()) return [];
    try { var ab = abertosMesa().k; return itensN(d, hojeBR()).map(function (it) { return it.y.midia ? 'md:' + it.y.midia.id : it.y.chave; }).filter(function (k, i, l) { return k && l.indexOf(k) === i && ab.indexOf(k) < 0; }); } catch (e) { return []; }
  }
  function qtosNovos() { return AG5 ? novasN().length : Object.keys(estado.novos).length; }
  function lerVistosWeb() { try { return JSON.parse(localStorage.getItem('spot-diego-vistos')) || []; } catch (e) { return []; } }
  function gravarVistosWeb() {
    if (!EM_WEB || !estado.dados) return;
    var v = lerVistosWeb(); SpotDados.itensDiego(estado.dados).forEach(function (x) { if (v.indexOf(x.chave) < 0) v.push(x.chave); });
    try { localStorage.setItem('spot-diego-vistos', JSON.stringify(v.slice(-300))); } catch (e) {}
  }
  function marcarAba() {
    var n = qtosNovos(), t = $('#t-mexeu'); if (!t) return;
    var b = t.querySelector('.tab-n');
    marcarSpot();
    // no app o número fica só no $pot e no cartão do Diego; a aba O que mexeu não repete
    if (!n || EM_WEB) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('span'); b.className = 'tab-n'; t.appendChild(b); }
    b.textContent = n; b.setAttribute('aria-label', n + (n === 1 ? ' novidade' : ' novidades'));
  }
  // 07/12 (Diego): abriu uma novidade na Mesa, só ela sai da lista de não vistas (o ponto azul some, o número do $pot desce)
  // 08/12 (Diego): o "N novos" da Agora acompanha na hora o que ele já abriu (antes só mudava ao reabrir o app)
  function faixaDiegoAtual() {
    marcarSpot();
    var n = qtosNovos(), b = document.querySelector('#p-agora .dg-n'); if (!b) return;
    if (!n) { var fx = b.closest('.dg-faixa'); if (fx) fx.remove(); return; }
    b.textContent = n + (n === 1 ? ' novo' : ' novos');
  }
  function verNovidade(chave, chaveNovo) {
    if (!EM_WEB || !estado.novos[chaveNovo]) return;
    var v = lerVistosWeb(); if (v.indexOf(chave) < 0) v.push(chave);
    try { localStorage.setItem('spot-diego-vistos', JSON.stringify(v.slice(-300))); } catch (e) {}
    delete estado.novos[chaveNovo]; marcarAba(); faixaDiegoAtual();
    setTimeout(function () { if (estado.dados) renderMesa(estado.dados); }, 300);
  }
  function limparNovos() {
    gravarVistosWeb();
    estado.novos = {}; estado.viuMexeu = false; marcarAba();
    if (estado.dados) { ultimaChave = null; render(estado.dados); }
  }
  function desenharTudo(d) {
    var trocouEdicao = estado.dados && estado.dados.edicao.data !== d.edicao.data;
    // se o leitor estava no ponto mais recente, acompanha o ponto novo que chegou
    var ant = estado.dados && estado.dados.serie && estado.dados.serie.length ? estado.dados.serie[estado.dados.serie.length - 1].id : null;
    var noUltimo = !estado.sel || estado.sel === ant;
    if (trocouEdicao || noUltimo || !(d.serie || []).some(function (p) { return p.id === estado.sel; })) estado.sel = d.serie && d.serie.length ? d.serie[d.serie.length - 1].id : null;
    var fAnt = estado.dados ? fatosDoDia(estado.dados) : [];
    if (trocouEdicao || !fAnt.length || estado.selFato === fAnt[fAnt.length - 1].id) estado.selFato = null;
    estado.dados = d;
    if (trocouEdicao) estado.selEvento = null;
    cabecalho(d);
    var tocando = Array.prototype.some.call(document.querySelectorAll('.player audio'), function (a) { return !a.paused; });
    if (!tocando) renderAgora(d);
    renderMexeu(d); if (!tocando) renderVem(d); renderConsulta(d); if (EM_WEB) renderMesa(d); if (AG2) { renderMeu(d); marcarPerfilIncompleto(); }
    if (spot) { var dec = spot.atualizar(d); rodape(dec); reagir(dec); if (EM_WEB) { antenaWeb(d, dec); conferirAlertas(d); completarPerfil(); if (!conferirVencimentos.feito) { conferirVencimentos.feito = 1; setTimeout(conferirVencimentos, 2500); if (AG2) setTimeout(conferirAlarmesCheck, 9000); } if (!recados.t) recados.t = setTimeout(function () { recados(estado.dados); }, 4000); cicloPlacar(); } }
    pintarAg5();
  }

  function avisarAberto() {
    if (!temChrome || EM_JANELA || !chrome.tabs || !chrome.windows) return;
    chrome.tabs.getCurrent(function (aba) {
      if (aba) return;   // aberto numa aba comum, não no painel lateral
      chrome.windows.getCurrent(function (w) {
        if (!w) return;
        var id = String(w.id);
        var marcar = function (sim) {
          chrome.storage.local.get({ painelLateral: {} }, function (o) {
            var m = o.painelLateral || {}, agora = Date.now();
            Object.keys(m).forEach(function (k) { if (agora - m[k] > 120000) delete m[k]; });
            if (sim) m[id] = agora; else delete m[id];
            chrome.storage.local.set({ painelLateral: m });
          });
        };
        marcar(true);
        setInterval(function () { marcar(true); }, 20000);
        addEventListener('pagehide', function () { marcar(false); });
      });
    });
  }

  function iniciar() {
    avisarAberto();
    var aba = null; try { aba = sessionStorage.getItem('spot-aba'); } catch (e) {}
    if (params.get('aba')) aba = params.get('aba');
    SpotDados.assinar(function (d) { render(d); });
    if (aba && ABAS.indexOf(aba) >= 0) setTimeout(function () { irPara(aba); }, 0);
    if (params.get('evento')) setTimeout(function () { estado.selEvento = params.get('evento'); renderMexeu(estado.dados); }, 60);
  }
  if (temChrome) chrome.storage.sync.get({ versaoDiego: false }, function (o) { if (o.versaoDiego) VERSAO_DIEGO = true; iniciar(); });
  else iniciar();
})();
