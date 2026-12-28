/* Calendário do câmbio (27/12/2026, pedido do Diego): a folhinha do mês na aba Plano e o ano inteiro numa tela.
 * Feriados de Brasil, EUA e China e quantos dias úteis cada mês tem. As datas vêm todas de lib/feriados.js; aqui só se desenha.
 * SpotCalendario.folha(el, o)   a folhinha; o = { hoje, marcas: { 'AAAA-MM-DD': 'Sua viagem' }, juros: { 'AAAA-MM-DD': 'Copom e Fed' }, ano: fn, calmo }
 * SpotCalendario.ano(raiz, o)   a tela do ano, por cima de tudo
 * SpotCalendario.imagem(tipo, y, m, o)  a imagem de compartilhar, 1080x1920 */
(function (raizJ) {
  'use strict';
  var F = raizJ.SpotFeriados, PS = ['BR', 'US', 'CN'], NOME = { BR: 'Brasil', US: 'EUA', CN: 'China' }, COR = { BR: '#3C9A6B', US: '#4F82C9', CN: '#CF5548' };
  var MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], S1 = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  var E = { y: 0, m: 0, p: null, d: null }; // mês à vista, país escolhido (null = os três) e dia tocado
  function dd(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + dd(m + 1) + '-' + dd(d); }
  function soma(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function sem(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
  function dias(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  function fds(d) { var w = sem(d); return w === 0 || w === 6; }
  // cada dia só é calculado uma vez
  var G = {}; function doDia(d) {
    var y = +d.slice(0, 4); if (!G[y]) { G[y] = {}; F.entre(y + '-01-01', y + '-12-31').forEach(function (f) { for (var x = f.ini; x <= f.fim; x = soma(x, 1)) (G[y][x] = G[y][x] || []).push(f); }); Object.keys(G[y]).forEach(function (k) { G[y][k].sort(function (a, b) { return PS.indexOf(a.pais) - PS.indexOf(b.pais); }); }); }
    return G[y][d] || [];
  }
  function ano(hoje) { var y = +hoje.slice(0, 4); return F.china(y + 1) && (+hoje.slice(5, 7) === 12 || !F.china(y)) ? y + 1 : y; } // em dezembro já se olha o ano que vem
  function fimDe(hoje) { var y = +hoje.slice(0, 4); return F.china(y + 1) ? y + 1 : y; }

  // ---------- desenhos ----------
  function estrela(cx, cy, r, g) { var p = []; for (var i = 0; i < 10; i++) { var a = (g || 0) - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .4 : r; p.push((cx + Math.cos(a) * q).toFixed(2) + ' ' + (cy + Math.sin(a) * q).toFixed(2)); } return '<path d="M' + p.join('L') + 'Z" fill="#FFDE00"/>'; }
  var DES = {
    BR: '<path fill="#009C3B" d="M0 0h24v24H0z"/><path d="M12 3.400 22 12 12 20.600 2 12Z" fill="#FFDF00"/><circle cx="12" cy="12" r="4.700" fill="#002776"/><path d="M7.700 10.900q4.600-1 8.500 2.200" fill="none" stroke="#fff" stroke-width="1"/>',
    US: (function () { var s = '<path fill="#fff" d="M0 0h24v24H0z"/>'; for (var i = 0; i < 9; i += 2) s += '<path fill="#B22234" d="M0 ' + (i * 24 / 9).toFixed(2) + 'h24v2.670H0z"/>'; s += '<path fill="#3C3B6E" d="M0 0h13v13.330H0z"/>'; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) s += '<circle cx="' + (2.6 + c * 3.9) + '" cy="' + (2.8 + r * 3.9) + '" r=".95" fill="#fff"/>'; return s; })(),
    CN: '<path fill="#DE2910" d="M0 0h24v24H0z"/>' + estrela(8.6, 10.6, 5.2) + estrela(16.4, 5.4, 1.8, .4) + estrela(19, 9, 1.8, .8) + estrela(19, 13.6, 1.8, 0) + estrela(16.4, 17.2, 1.8, .4)
  };
  var nb = 0; function band(p, w, sozinha) { var id = 'cb' + (++nb), r = 6.5; return '<svg' + (sozinha ? ' xmlns="http://www.w3.org/2000/svg"' : ' class="bd8"') + ' viewBox="0 0 24 24" width="' + w + '" height="' + w + '" aria-hidden="true"><clipPath id="' + id + '"><rect width="24" height="24" rx="' + r + '"/></clipPath><g clip-path="url(#' + id + ')">' + DES[p] + '</g></svg>'; }
  function seta(a) { return '<svg width="18" height="18" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (a < 0 ? 'M7.500 2.500 4 6l3.500 3.500' : 'M4.500 2.500 8 6 4.500 9.500') + '"/></svg>'; }
  var ENV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14.500V3.500M8 7l4-3.800L16 7M6.500 11H5.500A1.500 1.500 0 0 0 4 12.500v6A1.500 1.500 0 0 0 5.500 20h13a1.500 1.500 0 0 0 1.500-1.500v-6a1.500 1.500 0 0 0-1.500-1.500h-1"/></svg>';

  var CSS = '.cal8{position:relative;margin:8px 0 0;padding-top:15px;-webkit-user-select:none;user-select:none}'
    + '.fol8{position:relative;border-radius:22px;background:linear-gradient(#1D2C47,#142036 38%,#111C30);box-shadow:inset 0 1px 0 rgba(200,220,250,.16),inset 0 0 0 1px rgba(200,220,250,.07),0 5px 0 -1px #0D1627,0 6px 0 0 rgba(200,220,250,.09),0 22px 34px -14px rgba(0,0,0,.75);padding:24px 12px 0;touch-action:pan-y}'
    + '.arg8{position:absolute;z-index:4;left:26px;right:26px;top:4px;display:flex;justify-content:space-between;pointer-events:none}.arg8 i{width:5px;height:22px;border-radius:3px;background:linear-gradient(90deg,#6E7C92,#E6EDF8 45%,#7F8DA3);box-shadow:0 2px 2px rgba(0,0,0,.45);position:relative}.arg8 i:after{content:"";position:absolute;left:-2.500px;bottom:-4px;width:10px;height:10px;border-radius:50%;background:#070D18;z-index:-1;box-shadow:0 1px 0 rgba(200,220,250,.16)}'
    + '.cab8{display:flex;align-items:center;height:44px;padding-left:6px}.cab8 h2{flex:1;margin:0;font-size:21px;line-height:26px;font-weight:550;letter-spacing:-.02em;color:var(--t)}.cab8 h2 span{color:var(--c);font-weight:400}.cab8 button{width:44px;height:44px;display:grid;place-items:center;color:var(--t);border-radius:50%}.cab8 button:disabled{opacity:.25}.cab8 button:active{background:rgba(200,220,250,.1)}'
    + '.sem8,.gr8{display:grid;grid-template-columns:repeat(7,1fr)}.sem8{font-size:12px;line-height:16px;color:var(--c3);text-align:center;padding:2px 0 4px}.gr8{position:relative;z-index:0;isolation:isolate;height:264px;grid-auto-rows:1fr}'
    + '.di8{position:relative;display:flex;align-items:center;justify-content:center;padding:0;font-size:16px;font-weight:450;color:var(--t);min-width:0}.di8.fs8{color:#75839A}.di8.pa8{color:#5C6A80}.di8 b{position:relative;z-index:1;font-weight:inherit;display:grid;place-items:center;width:34px;height:34px;border-radius:50%}'
    + '.di8.hj8 b{box-shadow:inset 0 0 0 1.500px var(--t)}.di8.eu8 b{background:var(--t);color:#0B1322;font-weight:600}.di8.ju8:after{content:"";position:absolute;bottom:2px;left:50%;width:5px;height:5px;margin-left:-2.500px;border-radius:50%;background:var(--br);z-index:2}'
    + '.di8 .fx8{position:absolute;left:0;right:0;top:50%;height:32px;margin-top:-16px;background:rgba(207,85,72,.26)}.fx8.a8{left:4px!important;border-radius:16px 0 0 16px}.fx8.z8{right:4px!important;border-radius:0 16px 16px 0}.fx8.a8.z8{border-radius:16px}'
    + '.di8 .st8{position:relative;z-index:1;display:flex;align-items:center;justify-content:center}.st8 .bd8{display:block;border-radius:27%;box-shadow:0 3px 7px rgba(0,0,0,.5);flex:none}.st8 .bd8+.bd8{margin-left:-3px;box-shadow:-2px 0 0 #16233A,0 3px 7px rgba(0,0,0,.5)}.di8 em{position:absolute;z-index:3;right:-6px;bottom:-7px;min-width:17px;height:17px;padding:0 3px;border-radius:9px;background:#0B1322;color:var(--t);font-style:normal;font-size:11px;line-height:17px;font-weight:600;text-align:center}.di8.fs8 .bd8{opacity:.5}.di8.to8 .st8,.di8.to8 b{animation:to8 .5s cubic-bezier(.3,1.700,.5,1)}'
    + '@keyframes to8{40%{transform:scale(1.280) rotate(-5deg)}}@keyframes cai8{0%{opacity:0;transform:translateY(-46px) rotate(-16deg) scale(1.500)}60%{opacity:1}100%{opacity:1;transform:none}}.cai8 .st8{animation:cai8 .55s cubic-bezier(.25,1.350,.45,1) both;animation-delay:calc(var(--i)*70ms + .1s)}'
    + '.pl8{margin:8px 4px 0;border-top:1px solid var(--ln);padding:11px 0 13px}.pl8>small{display:block;font-size:13px;line-height:17px;color:var(--c)}.pai8{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px -4px 0}.pai8 button{display:flex;align-items:center;gap:8px;height:48px;padding:0 8px;border-radius:14px;text-align:left;transition:opacity .2s,background .2s}.pai8 span{font-size:12px;line-height:14px;color:var(--c)}.pai8 span b{display:block;font-size:20px;line-height:22px;font-weight:550;letter-spacing:-.02em;color:var(--t)}.pai8 .on{background:rgba(200,220,250,.12)}.pai8.so8 button:not(.on){opacity:.45}.pai8 .bd8{border-radius:27%;flex:none}'
    + '.jt8{margin:9px 0 0;font-size:14px;line-height:19px;color:var(--c)}.jt8 b{color:var(--t);font-weight:500}'
    + '.ent8{position:absolute;inset:0;z-index:2;border-radius:22px;overflow:hidden;pointer-events:none}.ent8>.fol8{box-shadow:none;height:100%;box-sizing:border-box}.rolo8{position:absolute;z-index:3;left:-5px;right:-5px;top:0;height:46px;border-radius:12px/23px;background:linear-gradient(#0E182B,#33486E 22%,#4B638D 38%,#223354 66%,#0C1526);box-shadow:0 16px 22px -4px rgba(0,0,0,.6);pointer-events:none}'
    + '.ls8{margin-top:22px}.ls8 h3{margin:0 0 2px;font-size:19px;line-height:25px;font-weight:500;letter-spacing:-.01em;color:var(--t)}.ln8{display:flex;align-items:center;gap:13px;min-height:58px;width:100%;padding:8px 0;text-align:left;font-size:16px;line-height:20px;color:var(--t)}.ln8+.ln8{border-top:1px solid var(--ln)}.ln8 .bd8,.ln8 .ic8{flex:none;width:32px;height:32px}.ln8 div{flex:1;min-width:0;font-weight:500}.ln8 small{display:block;font-size:13.500px;line-height:18px;color:var(--c);font-weight:400}.gr9{display:flex;flex:none}.gr9 .bd8{width:22px!important;height:22px!important}.ic8{display:grid;place-items:center;border-radius:9px;background:#1A2840;color:var(--br);font-size:15px;font-weight:600}.ic8.eu8{background:var(--t);color:#0B1322}.nd8{margin:6px 0 0;font-size:15px;line-height:21px;color:var(--c)}'
    + '.ab8{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin:16px 0 14px;padding:8px 14px;border-radius:18px;background:var(--s2);color:var(--t);font-size:16px;line-height:20px;font-weight:500;text-align:left}.ab8 span{flex:1}.ab8 small{display:block;font-size:13.500px;line-height:18px;font-weight:400;color:var(--c)}.ab8 .mi8{display:grid;grid-template-columns:repeat(4,7px);gap:2.500px;flex:none}.mi8 i{height:9px;border-radius:2px;background:rgba(200,220,250,.28)}'
    + '.an8{position:fixed;inset:0;z-index:95;overflow:auto;background:linear-gradient(#0B1322,#060A13 70%);color:var(--t);padding:calc(8px + env(safe-area-inset-top)) 20px calc(28px + env(safe-area-inset-bottom));pointer-events:auto;-webkit-user-select:none;user-select:none;font-variant-numeric:tabular-nums}.an8>div{max-width:430px;margin:0 auto}.tp8{display:flex;align-items:center;height:50px;gap:4px}.tp8 h1{flex:1;margin:0;font-size:30px;font-weight:550;letter-spacing:-.03em;line-height:36px}.tp8 button{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;background:var(--s2);color:var(--t);margin-left:6px}'
    + '.an8 .pai8{margin:4px -4px 0}.an8 .jt8{margin:8px 0 0}.ms8{display:grid;grid-template-columns:repeat(3,1fr);gap:15px 17px;margin-top:15px}.mm8{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;text-align:left;padding:0;color:var(--t);border-radius:8px;min-width:0}.mm8:active{opacity:.6}.mm8>span{display:flex;justify-content:space-between;align-items:baseline;font-size:15px;line-height:20px;font-weight:550;padding:0 2px 3px}.mm8>span em{font-style:normal;font-size:12px;font-weight:450;color:var(--c);letter-spacing:-.01em}.mm8>span em b{font-size:14px;font-weight:600;color:var(--t)}.mg8{display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:15px;font-size:10px;line-height:15px;text-align:center;font-weight:500;color:#C9D4E4}.mg8 i{font-style:normal;border-radius:4px;height:14px;line-height:14px;margin:0 .5px}.mg8 .f{color:#6B7990}.mg8 .h{color:#fff;font-weight:650}.mg8 .h.f{opacity:.55}.mg8 .t{box-shadow:inset 0 0 0 1px var(--t)}'
    + '.an8 .di{white-space:normal;margin-top:22px;font-size:12px;line-height:17px;color:var(--c);text-align:center}.an8 h2{margin:28px 0 0;font-size:19px;line-height:25px;font-weight:500}.an8 .ln8 em{font-style:normal;font-size:14px;color:var(--c);white-space:nowrap}'
    + '@media(max-width:350px){.gr8{height:240px}.pai8 span b{font-size:18px}.pai8 button{gap:6px;padding:0 5px}.ms8{gap:14px 11px}.mg8{font-size:9px}}@media(min-width:760px){.an8>div{max-width:820px}.ms8{grid-template-columns:repeat(4,1fr);gap:26px 34px}.mg8{grid-auto-rows:21px;font-size:13px}.mg8 i{height:20px;line-height:20px}}'
    + '@media(prefers-reduced-motion:reduce){.cai8 .st8,.di8.to8 .st8,.di8.to8 b{animation:none}}';
  function estilo(el) { var r = el.getRootNode(), h = r.head || r; if (!h.querySelector('#css8')) { var s = document.createElement('style'); s.id = 'css8'; s.textContent = CSS; h.appendChild(s); } }

  // ---------- a folhinha do mês ----------
  function placar(y, m, o, inteiro) {
    var de = m == null ? iso(y, 0, 1) : iso(y, m, 1), ate = m == null ? iso(y, 11, 31) : iso(y, m, dias(y, m)); if (!inteiro && o.hoje > de && o.hoje <= ate) de = o.hoje;
    var n = {}; PS.forEach(function (p) { n[p] = p === 'CN' && !F.temChina(y) ? null : F.uteis(de, ate, p); }); n.dois = F.uteis(de, ate, ['BR', 'US']); return n;
  }
  function paises(n) { return '<div class="pai8' + (E.p ? ' so8' : '') + '">' + PS.map(function (p) { return '<button data-p8="' + p + '" class="' + (E.p === p ? 'on' : '') + '" aria-pressed="' + (E.p === p) + '" aria-label="' + NOME[p] + ', ' + n[p] + ' dias úteis">' + band(p, 26) + '<span><b>' + (n[p] == null ? '...' : n[p]) + '</b>' + NOME[p] + '</span></button>'; }).join('') + '</div>'; }
  function dois(n) { return '<p class="jt8"><b>' + n.dois + (n.dois === 1 ? ' dia' : ' dias') + '</b> com Brasil e EUA abertos juntos</p>'; }
  function vistos(d) { return doDia(d).filter(function (f) { return !E.p || f.pais === E.p; }); }
  function celula(y, m, d, o, k) {
    var x = iso(y, m, d), fs = vistos(x), long = fs.filter(function (f) { return f.fim > f.ini && f.pais === 'CN'; })[0], w = sem(x), c = 'di8' + (fds(x) ? ' fs8' : '') + (x < o.hoje ? ' pa8' : '') + (x === o.hoje ? ' hj8' : '') + (o.marcas[x] ? ' eu8' : '') + (o.juros[x] && !E.p ? ' ju8' : ''), s = '';
    if (long) s += '<i class="fx8' + (x === long.ini || !w || d === 1 ? ' a8' : '') + (x === long.fim || w === 6 || d === dias(y, m) ? ' z8' : '') + '"></i>';
    var bs = fs.filter(function (f) { return f !== long || x === f.ini || d === 1; }), t = bs.length > 2 ? 17 : bs.length > 1 ? 22 : 29;
    if (bs.length) k.i++;
    var nomes = doDia(x).map(function (f) { return f.nome + ', ' + NOME[f.pais]; }).concat(o.marcas[x] || [], o.juros[x] ? 'Decisão de juros, ' + o.juros[x] : []).join('; ');
    return '<button class="' + c + '" data-d8="' + x + '" aria-label="' + d + ' de ' + MES[m].toLowerCase() + (nomes ? ': ' + nomes : '') + '"' + (bs.length ? ' style="--i:' + (k.i - 1) + '"' : '') + '>' + s + (bs.length && !o.marcas[x] ? '<span class="st8">' + bs.map(function (f) { return band(f.pais, t); }).join('') + '<em>' + d + '</em></span>' : '<b>' + d + '</b>') + '</button>';
  }
  function miolo(y, m, o) {
    var s = '', v = sem(iso(y, m, 1)), k = { i: 0 }, n = placar(y, m, o), agora = o.hoje.slice(0, 7) === iso(y, m, 1).slice(0, 7), antes = agora, depois = m === 11 && y >= fimDe(o.hoje);
    for (var d = 1; d <= dias(y, m); d++) s += celula(y, m, d, o, k); 
    return '<div class="cab8"><h2>' + MES[m] + ' <span>' + y + '</span></h2><button data-v8="-1" aria-label="Mês anterior"' + (antes ? ' disabled' : '') + '>' + seta(-1) + '</button><button data-v8="1" aria-label="Próximo mês"' + (depois ? ' disabled' : '') + '>' + seta(1) + '</button></div>'
      + '<div class="sem8" aria-hidden="true">' + S1.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="gr8">' + (v ? '<span style="grid-column:span ' + v + '"></span>' : '') + s + '</div>'
      + '<div class="pl8"><small>' + (agora ? 'Dias úteis que restam em ' + MES[m].toLowerCase() : 'Dias úteis em ' + MES[m].toLowerCase()) + '</small>' + paises(n) + dois(n) + '</div>';
  }
  function quando(f) { var a = +f.ini.slice(8), b = +f.fim.slice(8), ma = f.ini.slice(5, 7), mb = f.fim.slice(5, 7); return f.ini === f.fim ? SEM[sem(f.ini)] + ', ' + a : 'De ' + a + (ma !== mb ? '/' + ma : '') + ' a ' + b + (ma !== mb ? '/' + mb : ''); }
  function efeito(f) {
    if (fds(f.ini) && f.ini === f.fim) return 'cai no fim de semana';
    if (f.pais === 'BR') return f.ini === f.fim ? 'sem câmbio no Brasil' : '2 dias sem câmbio no Brasil';
    if (f.pais === 'US') return 'bancos dos EUA fechados';
    var n = Math.round((Date.parse(f.fim) - Date.parse(f.ini)) / 864e5) + 1; return n > 1 ? 'China parada por ' + n + ' dias' : 'China parada';
  }
  // o mesmo feriado em mais de um país vira uma linha só (Ano-Novo, Natal)
  function junta(L) { var j = []; L.forEach(function (f) { var nome = f.nome === 'Confraternização Universal' ? 'Ano-Novo' : f.nome, u = j.filter(function (x) { return x.nome === nome && x.ini === f.ini; })[0]; if (u) u.fs.push(f); else j.push({ nome: nome, ini: f.ini, fs: [f] }); }); j.forEach(function (u) { u.fs.sort(function (a, b) { return PS.indexOf(a.pais) - PS.indexOf(b.pais); }); }); return j; }
  function linhaDe(u, tam) {
    var f = u.fs[0], k = u.fs.length, cn = u.fs.filter(function (x) { return x.fim > x.ini; })[0], d1 = { ini: f.ini, fim: f.ini };
    return { i: k > 1 ? '<span class="st8 gr9">' + u.fs.map(function (x) { return band(x.pais, 22); }).join('') + '</span>' : band(f.pais, tam), t: u.nome,
      s: k === 1 ? efeito(f) : fds(f.ini) && !cn ? 'cai no fim de semana' : k === 3 ? 'os três países parados' + (cn ? ', China até dia ' + +cn.fim.slice(8) : '') : u.fs.map(function (x) { return NOME[x.pais]; }).join(', ').replace(/, (?=[^,]*$)/, ' e ') + ' parados' + (cn && k > 1 ? ', China até dia ' + +cn.fim.slice(8) : ''), q: quando(k > 1 ? d1 : f), fim: k > 1 ? f.ini : f.fim };
  }
  function itens(y, m, o) {
    var a = iso(y, m, 1), z = iso(y, m, dias(y, m)), L = [];
    junta(F.entre(a, z).filter(function (f) { return !E.p || f.pais === E.p; })).forEach(function (u) { var l = linhaDe(u, 32); L.push({ d: u.ini < a ? a : u.ini, i: l.i, t: l.t, s: l.q + ', ' + l.s }); });
    if (!E.p) { Object.keys(o.juros).forEach(function (d) { if (d >= a && d <= z) L.push({ d: d, i: '<i class="ic8" style="font-style:normal">%</i>', t: 'Decisão de juros', s: SEM[sem(d)] + ', ' + +d.slice(8) + ', ' + o.juros[d] }); });
      Object.keys(o.marcas).forEach(function (d) { if (d >= a && d <= z) L.push({ d: d, i: '<i class="ic8 eu8" style="font-style:normal">' + +d.slice(8) + '</i>', t: o.marcas[d], s: SEM[sem(d)] + ', ' + +d.slice(8) }); }); }
    if (!E.p || E.p === 'CN') F.repoe(y).forEach(function (d) { if (d >= a && d <= z) L.push({ d: d, i: band('CN', 32), t: 'China trabalha no ' + SEM[sem(d)].toLowerCase(), s: 'Dia ' + +d.slice(8) + ', para compensar o feriado' }); });
    return L.filter(function (x) { return x.d >= o.hoje || y + '-' + dd(m + 1) !== o.hoje.slice(0, 7); }).sort(function (p, q) { return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; });
  }
  function lista(y, m, o) { var L = itens(y, m, o); return '<h3>' + 'Em ' + MES[m].toLowerCase() + '</h3>' + (L.length ? L.map(function (x) { return '<button class="ln8" data-l8="' + x.d + '">' + x.i + '<div>' + x.t + '<small>' + x.s + '</small></div></button>'; }).join('') : '<p class="nd8">Nenhum feriado' + (E.p ? ' ' + { BR: 'no Brasil', US: 'nos EUA', CN: 'na China' }[E.p] : ' nos três países') + ' até o fim do mês.</p>'); }

  function folha(el, o) {
    estilo(el); o.marcas = o.marcas || {}; o.juros = o.juros || {};
    var h = o.hoje; if (!E.y || iso(E.y, E.m, 28) < h.slice(0, 8) + '01') { E.y = +h.slice(0, 4); E.m = +h.slice(5, 7) - 1; }
    var A = ano(h);
    el.innerHTML = '<div class="cal8" role="group" aria-label="Calendário de feriados"><div class="arg8" aria-hidden="true">' + new Array(12).join('<i></i>') + '</div><div class="fol8" id="fol8"></div></div><div class="ls8" id="ls8" aria-live="polite"></div>'
      + '<button class="ab8" data-a8><span class="mi8" style="flex:none" aria-hidden="true">' + new Array(13).join('<i></i>') + '</span><span>Ver ' + A + ' inteiro<small>Feriados e dias úteis mês a mês</small></span>' + seta(1) + '</button>';
    var q = function (s) { return el.querySelector(s); }, fo = q('#fol8'), ocupado = 0;
    function pinta(cai) { fo.innerHTML = miolo(E.y, E.m, o); q('#ls8').innerHTML = lista(E.y, E.m, o); fo.classList.toggle('cai8', !!cai && !o.calmo); }
    // a folha vira como num calendário de parede: enrola para cima quando avança e desenrola quando volta
    function vira(n) {
      if (ocupado) return; var m = E.m + n, y = E.y; if (m > 11) { m = 0; y++; } if (m < 0) { m = 11; y--; }
      if (iso(y, m, 28) < h.slice(0, 8) + '01' || y > fimDe(h)) return; if (o.conta) o.conta('calendario/mes');
      var velha = fo.innerHTML, H; E.y = y; E.m = m; if (o.calmo || !fo.animate) return pinta(1);
      ocupado = 1; var ent = document.createElement('div'), ro = document.createElement('div'); ent.className = 'ent8'; ro.className = 'rolo8'; H = fo.offsetHeight;
      if (n > 0) { ent.innerHTML = '<div class="fol8">' + velha + '</div>'; pinta(1); } else { var g = E; ent.innerHTML = '<div class="fol8">' + miolo(g.y, g.m, o) + '</div>'; q('#ls8').innerHTML = lista(g.y, g.m, o); }
      ent.style.height = H + 'px'; ent.setAttribute('aria-hidden', 'true'); ent.inert = true; fo.append(ent, ro);
      var c = [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], r = [{ transform: 'translateY(' + (H - 24) + 'px) scaleY(.35)', opacity: 0 }, { transform: 'translateY(' + H * .72 + 'px) rotate(-1.600deg)', opacity: 1, offset: .22 }, { transform: 'translateY(' + H * .3 + 'px) rotate(1.200deg)', opacity: 1, offset: .68 }, { transform: 'translateY(-8px) scaleY(.5)', opacity: 0 }], t = { duration: 620, easing: 'cubic-bezier(.45,.05,.35,1)', direction: n > 0 ? 'normal' : 'reverse', fill: 'both' };
      ent.animate(c, t); var an = ro.animate(r, t), fim = function () { if (!ocupado) return; ocupado = 0; if (n > 0) { ent.remove(); ro.remove(); } else pinta(0); }; an.onfinish = fim; setTimeout(fim, 900);
    }
    function toca(d) { [].forEach.call(fo.querySelectorAll('[data-d8="' + d + '"]'), function (b) { b.classList.remove('to8'); void b.offsetWidth; b.classList.add('to8'); }); }
    var ini = null, moveu = 0;
    fo.addEventListener('pointerdown', function (e) { ini = { x: e.clientX, y: e.clientY }; moveu = 0; });
    fo.addEventListener('pointerup', function (e) { if (!ini) return; var dx = e.clientX - ini.x, dy = e.clientY - ini.y; ini = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) { moveu = 1; setTimeout(function () { moveu = 0; }, 60); vira(dx < 0 ? 1 : -1); } });
    fo.addEventListener('pointercancel', function () { ini = null; });
    el.onclick = function (e) {
      if (moveu) return; var b = e.target.closest('button'); if (!b) return; var z = b.dataset;
      if (z.v8) return vira(+z.v8);
      if (z.p8) { E.p = E.p === z.p8 ? null : z.p8; pinta(1); return; }
      if ('a8' in z) { if (o.conta) o.conta('calendario/ano'); return telaAno(el.getRootNode(), Object.assign({}, o, { abre: function (y, m) { E.y = y; E.m = m; pinta(1); var r = q('.cal8'); if (r.scrollIntoView) r.scrollIntoView({ block: 'start' }); }, fechou: function () { pinta(0); var x = q('[data-a8]'); if (x) x.focus({ preventScroll: true }); } })); }
      if (z.d8) { toca(z.d8); var alvo = [].filter.call(el.querySelectorAll('[data-l8]'), function (l) { return doDia(z.d8).some(function (f) { return f.ini <= z.d8 && l.dataset.l8 <= z.d8 && (l.dataset.l8 >= f.ini || l.dataset.l8.slice(8) === '01'); }) || l.dataset.l8 === z.d8; })[0]; if (o.diz) o.diz(frase(z.d8, o)); if (alvo && alvo.animate && !o.calmo) alvo.animate([{ background: 'rgba(200,220,250,.16)' }, { background: 'transparent' }], { duration: 1100 }); return; }
      if (z.l8) toca(z.l8);
    };
    pinta(1);
    return { vira: vira };
  }
  // o que o dia tem, numa frase
  function frase(d, o) {
    var f = PS.filter(function (p) { return !(p === 'CN' && !F.temChina(+d.slice(0, 4))) && !F.util(d, p); }), t = SEM[sem(d)] + ', ' + +d.slice(8) + '/' + d.slice(5, 7) + ': ';
    if (o.marcas[d]) return t + o.marcas[d].toLowerCase() + '.'; if (f.length === 3) return t + 'os três países parados.'; if (fds(d) && f.length < 3) return t + 'China trabalha para compensar.';
    return t + (f.length ? f.map(function (p) { return NOME[p]; }).join(' e ') + (f.length > 1 || f[0] === 'US' ? ' parados' : ' parado').replace('parado', f[0] === 'CN' && f.length === 1 ? 'parada' : 'parado') + '.' : 'dia útil nos três países.');
  }

  // ---------- o ano inteiro numa tela ----------
  function fundo(fs) { var c = fs.map(function (f) { return COR[f.pais]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), n = c.length; return n === 1 ? c[0] : 'linear-gradient(115deg,' + c.map(function (x, i) { return x + ' ' + (i * 100 / n) + '% ' + ((i + 1) * 100 / n) + '%'; }).join(',') + ')'; }
  function mini(y, m, o) {
    var s = '', v = sem(iso(y, m, 1)); for (var d = 1; d <= dias(y, m); d++) { var x = iso(y, m, d), fs = vistos(x), c = (fds(x) ? 'f ' : '') + (fs.length ? 'h ' : '') + (x === o.hoje ? 't' : ''); s += '<i' + (c ? ' class="' + c.trim() + '"' : '') + (fs.length ? ' style="background:' + fundo(fs) + '"' : '') + '>' + d + '</i>'; }
    return '<button class="mm8" data-m8="' + m + '"><span>' + MES[m].slice(0, 3) + '<em><b>' + F.uteis(iso(y, m, 1), iso(y, m, dias(y, m)), E.p || 'BR') + '</b> úteis</em></span><div class="mg8">' + (v ? '<i style="grid-column:span ' + v + '"></i>' : '') + s + '</div></button>';
  }
  function telaAno(r, o) {
    var y = ano(o.hoje), T = document.createElement('div'); T.className = 'an8'; T.setAttribute('role', 'dialog'); T.setAttribute('aria-modal', 'true'); T.setAttribute('aria-label', 'Calendário de ' + y);
    function pinta() {
      var n = placar(y, null, o, 1), q = E.p || 'BR', s = ''; for (var m = 0; m < 12; m++) s += mini(y, m, o);
      var L = F.entre(iso(y, 0, 1), iso(y, 11, 31)).filter(function (f) { return !E.p || f.pais === E.p; });
      T.innerHTML = '<div><div class="tp8"><h1>' + y + '</h1><button data-e8 aria-label="Compartilhar o calendário">' + ENV + '</button><button data-x8 aria-label="Fechar"><svg width="15" height="15" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" aria-hidden="true"><path d="M2.500 2.500l7 7M9.500 2.500l-7 7"/></svg></button></div>' + paises(n)
        + '<p class="jt8">Em cada mês, os <b>dias úteis ' + { BR: 'do Brasil', US: 'dos EUA', CN: 'da China' }[q] + '</b></p><div class="ms8">' + s + '</div><h2>Todas as datas</h2>'
        + junta(L).map(function (u) { var l = linhaDe(u, 32); return '<div class="ln8">' + l.i + '<div>' + l.t + '<small>' + (l.fim === u.ini ? SEM[sem(u.ini)] : SEM[sem(u.ini)] + ' a ' + SEM[sem(l.fim)].toLowerCase()) + ', ' + l.s + '</small></div><em>' + dd(+u.ini.slice(8)) + '/' + u.ini.slice(5, 7) + (l.fim !== u.ini ? ' a ' + l.fim.slice(8) + '/' + l.fim.slice(5, 7) : '') + '</em></div>'; }).join('')
        + '<div class="di">Brasil: dias sem expediente bancário. EUA: calendário do Federal Reserve. China: calendário oficial, com os fins de semana em que ela trabalha para compensar. Conteúdo informativo.</div></div>';
    }
    function fecha() { document.removeEventListener('keydown', tecla, true); if (o.fechou) o.fechou(); if (o.calmo || !T.animate) return T.remove(); T.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 200, fill: 'both' }).onfinish = function () { T.remove(); }; }
    function tecla(e) { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } }
    T.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var z = b.dataset;
      if (z.p8) { E.p = E.p === z.p8 ? null : z.p8; var s = T.scrollTop; pinta(); T.scrollTop = s; }
      else if ('x8' in z) fecha();
      else if ('e8' in z) { if (o.conta) o.conta('calendario/enviou'); enviar('ano', y, 0, o); }
      else if (z.m8 && iso(y, +z.m8, 28) >= o.hoje.slice(0, 8) + '01') { fecha(); if (o.abre) o.abre(y, +z.m8); }
    };
    estilo(r.host ? r.querySelector('*') : document.body); (r.host ? r : document.body).appendChild(T); pinta(); document.addEventListener('keydown', tecla, true); T.tabIndex = -1; T.style.outline = 'none'; T.focus({ preventScroll: true });
    if (!o.calmo && T.animate) { T.animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1)' }); [].forEach.call(T.querySelectorAll('.mm8'), function (b, i) { b.animate([{ opacity: 0, transform: 'translateY(14px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 60 + i * 28, easing: 'cubic-bezier(.25,1.300,.45,1)', fill: 'backwards' }); }); }
    return { fecha: fecha };
  }

  // ---------- a imagem de compartilhar (1080x1920, 250 px livres em cima e embaixo) ----------
  function img(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function svgImg(s) { return img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)); }
  function spotDorme() { try { var D = raizJ.SpotDesenho, sv = new DOMParser().parseFromString(D.svg('ca-'), 'image/svg+xml').documentElement; D.aplicar(sv, 'ca-', { olhos: 'sleep', etiqueta: null, legenda: '' }); return svgImg(new XMLSerializer().serializeToString(sv)); } catch (e) { return Promise.resolve(null); } }
  function imagem(tipo, y, m, o) {
    o = o || {}; return Promise.all(PS.map(function (p) { return svgImg(band(p, 96, 1)); }).concat(img(o.marca || 'imagens/agora/marca-mesa.png'), spotDorme(), document.fonts ? Promise.all(['500 30px ManropeV', '600 30px ManropeV'].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : 0)).then(function (R) {
      var c = document.createElement('canvas'), W = c.width = 1080, X = 68, x = c.getContext('2d'); c.height = 1920; var B = { BR: R[0], US: R[1], CN: R[2] };
      var g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#101B30'); g.addColorStop(1, '#060A13'); x.fillStyle = g; x.fillRect(0, 0, W, 1920);
      function T(t, a, b, tam, cor, peso, al) { x.font = (peso || 500) + ' ' + tam + 'px ManropeV,Manrope,system-ui,sans-serif'; x.fillStyle = cor; x.textAlign = al || 'left'; x.fillText(t, a, b); return x.measureText(t).width; }
      var w = T(String(y), X, 340, 104, '#F3F6FB', 600); T('Feriados e', X + w + 30, 296, 34, '#A3AFC0'); T('dias úteis', X + w + 30, 338, 34, '#A3AFC0');
      var n = placar(y, null, { hoje: '0' }, 1), cw = (W - 2 * X) / 3; PS.forEach(function (p, i) { var a = X + i * cw; x.drawImage(B[p], a, 384, 72, 72); T(String(n[p]), a + 90, 420, 44, '#F3F6FB', 600); T(NOME[p], a + 90, 454, 26, '#A3AFC0'); });
      var gx = 46, mw = (W - 2 * X - 2 * gx) / 3, cx = mw / 7, rh = 34, Y0 = 516, MH = 274;
      for (var k = 0; k < 12; k++) {
        var a = X + (k % 3) * (mw + gx), b = Y0 + Math.floor(k / 3) * MH, v = sem(iso(y, k, 1)); T(MES[k], a + 4, b + 22, 29, '#F3F6FB', 600); var ut = T(' úteis', a + mw - 4, b + 22, 22, '#A3AFC0', 500, 'right'); T(String(F.uteis(iso(y, k, 1), iso(y, k, dias(y, k)), 'BR')), a + mw - 4 - ut, b + 22, 28, '#F3F6FB', 600, 'right');
        for (var d = 1; d <= dias(y, k); d++) {
          var z = iso(y, k, d), fs = doDia(z), q = v + d - 1, px = a + (q % 7) * cx, py = b + 38 + Math.floor(q / 7) * rh, f = fds(z);
          if (fs.length) { x.save(); x.globalAlpha = f ? .55 : 1; x.beginPath(); if (x.roundRect) x.roundRect(px + 2, py + 1, cx - 4, rh - 3, 9); else x.rect(px + 2, py + 1, cx - 4, rh - 3); x.clip(); var cs = fs.map(function (h) { return COR[h.pais]; }).filter(function (h, i, l) { return l.indexOf(h) === i; }); cs.forEach(function (h, i) { x.fillStyle = h; x.fillRect(px + i * cx / cs.length, py, cx / cs.length + 1, rh); }); x.restore(); }
          T(String(d), px + cx / 2, py + 24.5, 22, fs.length ? '#fff' : f ? '#66748B' : '#CFD9E8', fs.length ? 600 : 500, 'center');
        }
      }
      if (R[3]) { var lh = 58; x.drawImage(R[3], X, 1624, lh * R[3].width / R[3].height, lh); } T('Em cada mês, dias úteis do Brasil', W / 2 + 10, 1650, 25, '#A3AFC0', 500, 'center'); T('@mesadecambio_', W / 2 + 10, 1684, 25, '#F3F6FB', 500, 'center');
      if (R[4]) x.drawImage(R[4], W - X - 128, 1600, 128, 128 * R[4].height / R[4].width);
      return c;
    });
  }
  function enviar(tipo, y, m, o) {
    return imagem(tipo, y, m, o).then(function (c) { return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); }).then(function (b) {
      var f = new File([b], 'calendario-cambio-' + y + '.png', { type: 'image/png' }), t = 'Feriados e dias úteis de ' + y + ' no Brasil, nos EUA e na China. Está no app Spot: https://app.mesadecambio.com.br/baixar';
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], text: t }).catch(function () {});
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  }
  raizJ.SpotCalendario = { folha: folha, ano: telaAno, imagem: imagem, enviar: enviar, frase: frase, estado: E, zera: function () { E.y = 0; E.p = null; } };
})(typeof window !== 'undefined' ? window : globalThis);
