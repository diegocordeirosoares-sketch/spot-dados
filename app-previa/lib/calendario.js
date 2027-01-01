/* Calendário do câmbio (27/12/2026, pedido do Diego): os feriados de Brasil, EUA, China e Europa e as decisões de juros (Copom, Fed e BCE), num lugar só dele.
 * 29/12, padrão único do app: a grade do mês num quadro, com as bandeiras; embaixo, a mesma linha de lista das outras telas (bandeira, nome, o que muda para o cliente, dia).
 * Azul cheio = dia sem câmbio no Brasil. Verde e vermelho não entram aqui: no app eles são só do dólar. As datas de feriado vêm de lib/feriados.js.
 * SpotCalendario.folha(el, o)   o mês; o = { hoje, juros: { 'AAAA-MM-DD': ['BR', 'US', 'EU'] }, taxas: { BR: '13,75%' }, calmo, diz, conta }
 * SpotCalendario.ano(raiz, o)   os doze meses, por cima de tudo
 * SpotCalendario.imagem(tipo, y, m, o)  a imagem de compartilhar, 1080x1920; tipo 'mes', 'ano' ou 'nomes' */
(function (raizJ) {
  'use strict';
  var F = raizJ.SpotFeriados, PS = ['BR', 'US', 'CN', 'EU'], NOME = { BR: 'Brasil', US: 'EUA', CN: 'China', EU: 'Europa' }, COR = { BR: '#2E8F5E', US: '#3F76C4', CN: '#C94B3F', EU: '#15808F' }, AZ = '#6FA8DC', SEMC = '#40587F', LA = 'rgba(200,220,250,.13)';
  var BC = { BR: 'Copom', US: 'Fed', EU: 'BCE' };
  var MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], S1 = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  var E = { y: 0, m: 0, fora: {} }; // mês à vista e lugares desligados
  function dd(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + dd(m + 1) + '-' + dd(d); }
  function soma(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function sem(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
  function dias(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  function fds(d) { var w = sem(d); return w === 0 || w === 6; }
  // cada dia só é calculado uma vez
  var G = {}; function doDia(d) {
    var y = +d.slice(0, 4); if (!G[y]) { G[y] = {}; F.entre(y + '-01-01', y + '-12-31', 1).forEach(function (f) { for (var x = f.ini; x <= f.fim; x = soma(x, 1)) (G[y][x] = G[y][x] || []).push(f); }); Object.keys(G[y]).forEach(function (k) { G[y][k].sort(function (a, b) { return PS.indexOf(a.pais) - PS.indexOf(b.pais); }); }); }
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
  DES.EU = '<path fill="#039" d="M0 0h24v24H0z"/>' + Array.from({ length: 12 }, function (_, i) { return estrela(12 + 7.6 * Math.cos(i * Math.PI / 6), 12 + 7.6 * Math.sin(i * Math.PI / 6), 1.9); }).join('').replace(/#FFDE00/g, '#FFCC00');
  var nb = 0; function band(p, w, sozinha) { var id = 'cb' + (++nb), r = 6.5; return '<svg' + (sozinha ? ' xmlns="http://www.w3.org/2000/svg"' : ' class="bd8"') + ' viewBox="0 0 24 24" width="' + w + '" height="' + w + '" aria-hidden="true"><clipPath id="' + id + '"><rect width="24" height="24" rx="' + r + '"/></clipPath><g clip-path="url(#' + id + ')">' + DES[p] + '</g></svg>'; }
  function seta(a) { return '<svg width="18" height="18" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (a < 0 ? 'M7.500 2.500 4 6l3.500 3.500' : 'M4.500 2.500 8 6 4.500 9.500') + '"/></svg>'; }
  var GRD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + [3, 10, 17].map(function (x) { return [3, 10, 17].map(function (y) { return '<rect x="' + x + '" y="' + y + '" width="4.500" height="4.500" rx="1.300"/>'; }).join(''); }).join('') + '</svg>';
  var ENV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14.500V3.500M8 7l4-3.800L16 7M6.500 11H5.500A1.500 1.500 0 0 0 4 12.500v6A1.500 1.500 0 0 0 5.500 20h13a1.500 1.500 0 0 0 1.500-1.500v-6a1.500 1.500 0 0 0-1.500-1.500h-1"/></svg>';

  var CSS = ':where(.nm,.an8,.cav8) button{margin:0;border:0;background:none;box-shadow:none;color:inherit;font:inherit;letter-spacing:inherit;cursor:pointer;-webkit-appearance:none;appearance:none}.nm{padding-top:12px;-webkit-user-select:none;user-select:none}.nm q{quotes:none;font-weight:400;color:var(--c)}.nm .bd8,.an8 .bd8,.cav8 .bd8{display:block;flex:none;border-radius:50%;overflow:hidden}.si8{flex:none;color:#7F90A8}.si8.on{color:#EFC55E}'
    // o quadro do mês
    + '.nm-q{border-radius:22px;padding:6px 16px 2px;background:var(--vidro);box-shadow:var(--solto);touch-action:pan-y}.nm-q header{display:flex;align-items:center}.nm-q header h2{flex:1;margin:0;font-size:24px;line-height:44px;font-weight:550;letter-spacing:-.025em;color:var(--t)}.nm-q header button{width:44px;height:44px;display:grid;place-items:center;color:var(--t)}.nm-q header button:last-child{margin-right:-12px}.nm-q button:disabled{opacity:.25}'
    + '.nm-w,.nm-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center}.nm-w{margin:0 0 2px;font-size:12px;line-height:16px;color:#B2BFD6}.nm-g{grid-auto-rows:37px;margin:0 -6px}.nm-g button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;padding:0;border-radius:12px;font-size:15px;color:#C3CEDD}.nm-g .f{color:#7E8CA1}.nm-g .p{opacity:.4}.nm-g b{font-weight:400;line-height:18px}.nm-g .k b{color:var(--t);font-weight:700;font-size:16px}.nm-g .b{background:'+SEMC+'}.nm-g .h{box-shadow:inset 0 0 0 1.500px rgba(214,230,255,.45)}'
    + '.nm-g span{position:relative;z-index:1;display:flex;align-items:center;gap:2px}.nm-g .bd8{box-shadow:0 0 0 1.500px #1B2A45}.nm-g .b .bd8{box-shadow:0 0 0 1.500px '+SEMC+'}.nm-g .bd8+.bd8{margin-left:-5px}.nm-g em{font-style:normal;font-size:12px;line-height:16px;font-weight:700;color:#C3CEDD}.nm-g small{margin-left:2px;font-size:12px;line-height:14px;font-weight:600;color:var(--t)}.nm-g u{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(200,220,250,.34)}.nm-g u.a{left:8px}.nm-g u.z{right:8px}'
    + '.nm-f{display:flex;justify-content:space-between;margin-top:6px;border-top:1px solid rgba(200,220,250,.1)}.nm-f button{display:flex;align-items:center;gap:8px;min-height:46px;font-size:14px;font-weight:500;color:#A9C9EA}.nm-f svg{width:18px;height:18px}'
    // a lista solta
    + '.nm-s{display:flex;align-items:center;margin:20px 0 0;min-height:44px;font-size:18px;line-height:24px;font-weight:550;letter-spacing:-.015em;color:var(--t)}.nm-s button{margin-left:auto;min-height:44px;padding-left:20px;font-size:14px;font-weight:400;letter-spacing:0;color:#A9C9EA}.nm-r{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:0;text-align:left;color:var(--t)}.nm-r+.nm-r{border-top:1px solid rgba(200,220,250,.1)}.nm-r.p{opacity:.45}.nm-r>span{flex:none;position:relative;width:32px;height:32px;display:grid;place-items:center}.nm-r .n2 .bd8{position:absolute;left:0;top:0}.nm-r .n2 .bd8+.bd8{left:11px;top:11px;box-shadow:0 0 0 2px #0B1322}.nm-r>div{flex:1;min-width:0}.nm-r div b{display:block;font-size:16px;line-height:21px;font-weight:500}.nm-r small{display:block;font-size:14px;line-height:19px;font-weight:400;color:#B2BFD6}.nm-r em{font-style:normal;text-align:right;white-space:nowrap;font-size:16px;line-height:21px;font-weight:500}.nm-r>i{display:flex;width:16px;margin-left:-4px;color:#B2BFD6}.nm-r>i svg{width:16px;height:16px}.nm-r>.si8{margin:0 -1px 0 -5px}.nm-lg{display:none}.nm-n{margin:0;padding:12px 0 22px;font-size:14px;line-height:19px;color:#B2BFD6}'
    + '.ch8{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 10px}.ch8 button{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;height:44px;border-radius:22px;background:rgba(5,10,20,.32);color:#B2BFD6;font-size:14px;font-weight:500;letter-spacing:-.01em}.ch8 .on{background:rgba(214,230,255,.2);color:var(--t)}'
    // o ano
    + '.an8{position:fixed;inset:0;z-index:95;overflow:auto;background:var(--ceu-app);color:var(--t);padding:calc(8px + env(safe-area-inset-top)) 20px calc(28px + env(safe-area-inset-bottom));pointer-events:auto;-webkit-user-select:none;user-select:none;font-variant-numeric:tabular-nums}.an8>div{max-width:430px;margin:0 auto}.tp8{display:flex;align-items:center;height:56px}.tp8 h1{flex:1;min-width:0;margin:0;font-size:24px;font-weight:550;letter-spacing:-.03em;line-height:27px;white-space:nowrap}.tp8 h1 small{display:block;font-size:14px;line-height:19px;font-weight:400;letter-spacing:0;color:#B2BFD6}.tp8 button{position:relative;width:36px;height:36px;margin-left:10px;display:grid;place-items:center;border-radius:50%;background:rgba(214,230,255,.12);color:var(--t)}.tp8 button:after{content:"";position:absolute;inset:-5px}'
    + '.lg8{display:flex;justify-content:center;gap:8px 16px;margin:12px 0 0;font-size:13px;line-height:18px;color:#B2BFD6;white-space:nowrap}.lg8 span{display:flex;align-items:center;gap:7px}.lg8 i{width:18px;height:18px;border-radius:6px;font:700 11px/18px ManropeV,Manrope,sans-serif;text-align:center;color:#A9C9EA}.lg8 .v{box-shadow:inset 0 0 0 1.500px '+AZ+'}'
    + '.ms8{display:grid;grid-template-columns:repeat(3,1fr);gap:15px 17px;margin-top:15px}.mm8{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;text-align:left;padding:0;color:var(--t);border-radius:8px;min-width:0}.mm8:active{opacity:.6}.mm8>span{display:flex;justify-content:space-between;align-items:baseline;font-size:15px;line-height:20px;font-weight:550;padding:0 2px 3px}.mm8>span em{font-style:normal;font-size:12px;font-weight:400;color:#9BA9C3;letter-spacing:-.02em}.mg8{display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:15px;font-size:10px;line-height:15px;text-align:center;font-weight:500;color:#C9D4E4}.mg8 i{font-style:normal;border-radius:4px;height:14px;line-height:14px;margin:0 .5px}.mg8 .f{color:#6B7990}.mg8 .h{color:#fff;font-weight:650}.mg8 .j{color:#fff;font-weight:650;box-shadow:inset 0 0 0 1.250px '+AZ+'}.mg8 .t{box-shadow:inset 0 0 0 1px var(--t)}'
    + '.an8 h2{margin:28px 0 0;font-size:18px;line-height:24px;font-weight:550;letter-spacing:-.015em}.jl8{display:flex;align-items:flex-start;gap:14px;padding:12px 0;font-size:14px;line-height:20px;color:#B2BFD6}.jl8+.jl8{border-top:1px solid rgba(200,220,250,.1)}.jl8 .bd8{margin:4px 2px 0}.jl8 b{display:block;color:var(--t);font-weight:500;font-size:16px;line-height:21px}.ut8{margin:26px 0 0;padding:13px 0 0;border-top:1px solid rgba(200,220,250,.1);font-size:14px;line-height:20px;color:#B2BFD6}.ut8 p{margin:0;display:flex;flex-wrap:wrap;gap:2px 14px}.ut8 b{color:var(--t);font-weight:500}.ut8 p span{white-space:nowrap}.an8 .di{white-space:normal;margin-top:22px;font-size:12px;line-height:17px;color:#B2BFD6;text-align:center}'
    // a folha do dia, com o aviso
    + '.cl9 small{margin-left:4px;font-size:14px;font-weight:400;color:#C3CEDD}.uv9{border-top:1px solid rgba(200,220,250,.1);padding:14px 0 16px}.uv9>b{display:block;font-size:16px;line-height:21px;font-weight:500}.uv9>div{display:flex;justify-content:space-between;gap:12px;margin-top:8px}.uv9 span{font-size:17px;line-height:23px;font-weight:550}.uv9 small{display:block;font-size:14px;line-height:19px;font-weight:400;color:#C3CEDD}.uv9 em{font-style:normal;white-space:nowrap}.uv9 .up{color:#EE7C7C}.uv9 .dn{color:#79D9A0}'
    + '.cav8{position:fixed;inset:0;z-index:96;background:rgba(4,7,14,.66);pointer-events:auto;display:flex;align-items:flex-end;justify-content:center;font-variant-numeric:tabular-nums}.cav8 section{width:100%;max-width:460px;max-height:calc(100% - 24px - env(safe-area-inset-top));overflow:auto;box-sizing:border-box;padding:18px 20px calc(22px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:linear-gradient(#263A61,#14203A);color:var(--t);box-shadow:0 -18px 40px rgba(0,0,0,.55),inset 0 1px 0 rgba(200,220,250,.14);outline:none}.cav8 header{display:flex;align-items:flex-start;gap:13px;margin-bottom:12px}.cav8 header div{flex:1;min-width:0}.cav8 h3{margin:0;font-size:24px;line-height:30px;padding:3px 0;font-weight:550;letter-spacing:-.025em}.cav8 header small{display:block;font-size:14px;line-height:19px;color:#C3CEDD}.cav8 header button{position:relative;width:36px;height:36px;display:grid;place-items:center;border-radius:50%;background:rgba(214,230,255,.12);color:var(--t)}.cav8 header button:after{content:"";position:absolute;inset:-5px}'
    + '.cl9{display:flex;align-items:center;gap:9px;margin:0;min-height:44px;border-top:1px solid rgba(200,220,250,.1);font-size:16px}.cl9 span{flex:1}.cl9 em{display:flex;gap:5px;font-style:normal;color:#C3CEDD}.cl9 b{color:var(--t);font-weight:500}.re8{border-top:1px solid rgba(200,220,250,.1);padding:14px 0 16px;font-size:14px;line-height:20px;color:#C3CEDD}.re8 b{display:block;font-size:16px;line-height:21px;font-weight:500;color:var(--t)}.re8 p{margin:2px 0 0}.co8{border-top:1px solid rgba(200,220,250,.1);padding-top:14px}.co8 h4{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:18px;line-height:24px;font-weight:550}.cg8{display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));padding:4px;border-radius:16px;background:rgba(5,10,20,.32)}.cg8 button{min-height:44px;padding:5px 6px;border-radius:12px;color:#C3CEDD;font-size:14px;line-height:17px;font-weight:500;text-align:center}.cg8 [aria-checked=true]{background:rgba(214,230,255,.2);color:var(--t)}.cq8{margin:12px 0 0;font-size:14px;line-height:20px;color:#C3CEDD;text-align:center}.cb8{display:block;text-align:center;width:100%;height:48px;margin-top:12px;border-radius:24px;background:#2F6BA8;color:#fff;font-size:16px;font-weight:550}.cb8.cn9{background:none;color:#A9C9EA;font-weight:500}.cb8:disabled{opacity:.6}'
    + '@media(max-width:350px){.nm-q{padding:6px 12px 2px}.nm-g span{gap:1px}.nm-g .bd8{width:13px;height:13px}.nm-g em{font-size:11px}.nm-r{gap:10px;padding:8px 0}.tp8 h1{font-size:20px}.ch8{gap:4px}.ch8 button{font-size:12px;gap:4px;letter-spacing:-.02em}.ch8 .bd8{width:15px;height:15px}.lg8{gap:6px 10px;flex-wrap:wrap}.ms8{gap:14px 11px}.mg8{font-size:9px}.mm8>span em{letter-spacing:-.05em}}'
    // tela larga (iPad, Duo aberto, computador): o quadro à esquerda, a lista à direita
    + '.la8 .nm{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:0 44px;align-items:start}.la8 .nm-g{grid-auto-rows:62px}.la8 .nm-g button{font-size:17px}.la8 .nm-s{margin-top:4px}@media(min-width:760px){.an8>div{max-width:820px}.ms8{grid-template-columns:repeat(4,1fr);gap:26px 34px}.mg8{grid-auto-rows:21px;font-size:13px}.mg8 i{height:20px;line-height:20px}.an8 .ch8{max-width:460px}.an8 .lg8{justify-content:flex-start}}';
  function estilo(el) { var r = el.getRootNode(), h = r.head || r; if (!h.querySelector('#css8')) { var s = document.createElement('style'); s.id = 'css8'; s.textContent = CSS; h.appendChild(s); } }

  // ---------- os lugares e o que cada dia tem ----------
  function uteisDe(y, m, p) { var x = F.uteis(iso(y, m == null ? 0 : m, 1), m == null ? iso(y, 11, 31) : iso(y, m, dias(y, m)), p); return p === 'CN' && !F.temChina(y) ? null : x; }
  // os lugares marcados: todos no começo; cada toque liga ou desliga um, e o último não sai
  function ve(p) { return !E.fora[p]; }
  function marcados(l) { return l.filter(ve); }
  function troca(p, o) { if (ve(p) && marcados(PS).length === 1) { if (o.diz) o.diz('Deixe pelo menos um marcado.'); return false; } if (ve(p)) E.fora[p] = 1; else delete E.fora[p]; return true; }
  function chips() { return '<div class="ch8" role="group" aria-label="Lugares que aparecem no calendário">' + PS.map(function (p) { return '<button data-p8="' + p + '" class="' + (ve(p) ? 'on' : '') + '" aria-pressed="' + ve(p) + '">' + band(p, 18) + NOME[p] + '</button>'; }).join('') + '</div>'; }
  function vistos(d) { return doDia(d).filter(function (f) { return ve(f.pais); }); }
  function jurosDe(d, o) { return (o.juros[d] || []).filter(function (p) { return ve(p); }); }
  function efeito(f) { return fds(f.ini) && f.ini === f.fim ? 'cai no fim de semana' : f.pais !== 'BR' ? 'crédito lá pode atrasar' : f.ini === f.fim ? 'sem câmbio no Brasil' : '2 dias sem câmbio'; }
  // o mesmo feriado em mais de um país vira uma linha só (Ano-Novo, Natal)
  function junta(L) { var j = []; L.forEach(function (f) { var nome = f.nome === 'Confraternização Universal' ? 'Ano-Novo' : f.nome, u = j.filter(function (x) { return x.nome === nome && x.ini === f.ini; })[0]; if (u) u.fs.push(f); else j.push({ nome: nome, ini: f.ini, fs: [f] }); }); j.forEach(function (u) { u.fs.sort(function (a, b) { return PS.indexOf(a.pais) - PS.indexOf(b.pais); }); }); return j; }
  function linhaDe(u) {
    var f = u.fs[0], k = u.fs.length, cn = u.fs.filter(function (x) { return x.fim > x.ini && x.pais === 'CN'; })[0];
    return { ps: u.fs.map(function (x) { return x.pais; }), t: u.nome, fim: k > 1 ? f.ini : f.fim, s: k === 1 ? efeito(f) : fds(f.ini) && !cn ? 'cai no fim de semana' : (cn ? 'China até dia ' + +cn.fim.slice(8) : k === 4 ? 'todos parados' : k === 3 ? 'os três parados' : 'os dois parados') };
  }
  var CLARO = { 'Martin Luther King Jr.': 'Dia de Martin Luther King', Qingming: 'Qingming, o finados chinês' };
  function claro(t) { return CLARO[t] || t; }
  var ABR = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function maius(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  // o que o mês tem, para a imagem de compartilhar
  function itens(y, m, o) {
    var a = iso(y, m, 1), z = iso(y, m, dias(y, m)), fe = junta(F.entre(a, z, 1)).map(function (u) { var l = linhaDe(u); return { d: u.ini < a ? a : u.ini, fim: l.fim > z ? z : l.fim, ps: l.ps, t: l.t, efeito: l.s.charAt(0).toUpperCase() + l.s.slice(1) }; }), ju = [];
    Object.keys(o.juros).sort().forEach(function (d) { if (d >= a && d <= z) ju.push({ d: d, ps: o.juros[d] }); });
    return { fe: fe.sort(function (p, q) { return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; }), ju: ju };
  }

  // ---------- me avise (29/12, Diego: "se o usuário quiser, deixe ele marcar de avisar ele") ----------
  // guardado no aparelho e marcado no próprio iPhone (ponte "lembrete"), chega às 9h com o app fechado. Um aviso por dia do calendário
  var KA = 'spot-cal-avisos', QD = [['util', 'Um dia útil antes'], ['semana', 'Uma semana antes'], ['dia', 'No dia']];
  function avisos() { try { return JSON.parse(localStorage.getItem(KA)) || {}; } catch (e) { return {}; } }
  function diaDoAviso(d, q) { var x = d; if (q === 'semana') return soma(d, -7); if (q === 'util') do x = soma(x, -1); while (!F.util(x, 'BR')); return x; }
  function sino(on, w) { return '<svg class="si8' + (on ? ' on' : '') + '" width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 4.500 1.500 6 2 6.800H4C4.500 16 6 14.500 6 10Z"/><path fill="none" d="M10 20a2.200 2.200 0 0 0 4 0"/></svg>'; }
  function doQue(d, o) { // nomes, lugares e o que muda, para o cartão do dia e para o texto do aviso
    var fs = vistos(d), js = jurosDe(d, o), n = junta(fs.map(function (f) { return Object.assign({}, f, { ini: d }); })).map(function (u) { return claro(u.nome); }), ps = fs.map(function (f) { return f.pais; }).filter(function (p, i, a) { return a.indexOf(p) === i; });
    return { fs: fs, js: js, nomes: n, ps: ps };
  }
  function dm(d) { return SEM[sem(d)].toLowerCase() + ', ' + d.slice(8) + '/' + d.slice(5, 7); }
  function volta(d, p) { do d = soma(d, 1); while (!F.util(d, p) || fds(d)); return d; }
  // 29/12 (Diego): feriado lá fora não para a operação do cliente, mas atrasa o crédito no exterior. Devolve [frase forte, complemento]
  function recado(d, o) {
    var x = doQue(d, o), br = x.ps.indexOf('BR') >= 0 && !fds(d), fora = x.ps.filter(function (p) { return p !== 'BR'; });
    if (!x.ps.length) return ['O dólar pode oscilar mais', x.js.map(function (p) { return BC[p] + (o.taxas[p] ? ', hoje em ' + o.taxas[p].replace(',00 a', ' a') : ''); }).join('. ') + '.'];
    if (fds(d) && x.fs.every(function (f) { return f.ini === f.fim; })) return ['Cai no fim de semana', 'Não muda os dias de câmbio.'];
    if (br) return ['Sem câmbio no Brasil', 'Volta na ' + dm(volta(d, 'BR')) + '.' ];
    var cn = x.fs.filter(function (f) { return f.pais === 'CN' && f.fim > f.ini; })[0];
    if (cn && fds(d)) fora = ['CN'];
    return ['Crédito ' + eLista(fora.map(function (p) { return EM[p]; })) + ' pode atrasar', (fds(d) ? '' : 'Aqui, câmbio normal. ') + (cn ? 'Lá, o feriado vai até ' + dm(cn.fim) + '.' : 'Lá, o dinheiro pode cair só na ' + dm(volta(d, fora[0])) + '.')];
  }
  function eLista(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; }
  var EM = { BR: 'no Brasil', US: 'nos EUA', CN: 'na China', EU: 'na Europa' };
  // 31/12 (textos aprovados pelo Diego, com e sem nome): de = o dia em que a frase aparece. {I} e {V} são o lugar do nome (lib/lembretes.js)
  function textoAviso(d, de, o) {
    var x = doQue(d, o), n = Math.round((Date.parse(d) - Date.parse(de)) / 864e5), fim = fds(d), nomes = eLista(x.nomes), t = '';
    var q = n <= 0 ? 'hoje' : n === 1 ? 'amanhã' : dm(d) + ',', fora = x.ps.filter(function (p) { return p !== 'BR'; }), br = x.ps.indexOf('BR') >= 0;
    var cn = x.fs.filter(function (f) { return f.pais === 'CN' && f.fim > f.ini; })[0], saem = function () { return eLista(x.js.map(function (p) { return 'do ' + BC[p]; })); };
    if (br && !fim) {
      var nb = claro(junta(x.fs.filter(function (f) { return f.pais === 'BR'; }))[0].nome);
      t = q + ' é ' + nb + ' e não tem câmbio no Brasil{V}. ' + (n <= 0 ? '' : n === 1 ? 'O que for para esta semana pode ser programado hoje. ' : 'Se você tem operação perto dessa data, dá para programar antes. ') + 'Volta na ' + dm(volta(d, 'BR')) + '.' + (fora.length ? ' Também é feriado ' + eLista(fora.map(function (p) { return EM[p]; })) + '.' : '');
    } else if (x.ps.length && fim && !cn) t = '{I}' + q + ' é feriado ' + eLista(x.ps.map(function (p) { return EM[p]; })) + ': ' + nomes + '. Cai no fim de semana e não muda os dias de câmbio.';
    else if (x.ps.length) {
      var v = fora.map(function (p) { return volta(d, p); }).sort().pop(), perto = (Date.parse(v) - Date.parse(d)) / 864e5 < 7;
      t = '{I}' + q + ' é feriado ' + eLista(x.ps.map(function (p) { return EM[p]; })) + '. ' + (fim ? '' : 'Aqui o câmbio é normal, mas ') + (cn ? 'na China o feriado vai até ' + dm(cn.fim) + ', e o dinheiro pode demorar a cair lá.' : 'o dinheiro pode cair lá só na ' + (perto ? SEM[sem(v)].toLowerCase() : dm(v)) + '.');
      t = t.replace(/\. (na|o) /, function (m) { return '. ' + m.charAt(2).toUpperCase() + m.slice(3); });
    }
    if (x.js.length) t += t ? ' Saem também os juros ' + saem() + '.' : q + ' saem os juros ' + saem() + '{V}. O dólar pode oscilar mais perto da decisão.';
    return t;
  }
  function marcaAviso(d, q, o) {
    var N = raizJ.SpotNativo, A = avisos(), guarda = function () { if (q) A[d] = q; else delete A[d]; try { localStorage.setItem(KA, JSON.stringify(A)); } catch (e) {} return true; };
    if (!N || !N.pedir) return Promise.resolve(false);
    if (!q) return SpotAviso9.tira('cal-' + d).then(guarda, guarda);
    return SpotAviso9.marca('cal-' + d, diaDoAviso(d, q), textoAviso(d, diaDoAviso(d, q), o)).then(function (r) {
      if (!r || !r.ok) return false; // o iPhone responde ok mesmo quando a pessoa acaba de negar a permissão: confere antes de dizer que combinou
      return N.pedir('avisos-estado').then(function (e) { if (e && e.estado === 'negado') { SpotAviso9.tira('cal-' + d).catch(function () {}); return false; } return guarda(); }, guarda);
    }, function () { return false; });
  }
  function porExtenso(d) { return SEM[sem(d)].toLowerCase() + ', ' + +d.slice(8) + ' de ' + MES[+d.slice(5, 7) - 1].toLowerCase(); }
  // aviso de dia que já passou sai da memória
  function limpaAvisos(hoje) { var A = avisos(), n = 0; Object.keys(A).forEach(function (d) { if (d < hoje) { delete A[d]; n++; } }); if (n) try { localStorage.setItem(KA, JSON.stringify(A)); } catch (e) {} }
  // 31/12 (Diego marcou o Ano-Novo "um dia útil antes, às 9h" e não chegou): a cada abertura o app remarca no iPhone os avisos que
  // ainda vão chegar (o mesmo aviso substitui o antigo, nunca sai em dobro). E, se o app abrir depois das 9h do dia do aviso, a
  // frase aparece também na tela, uma vez: a pessoa fica sabendo mesmo que o iPhone tenha silenciado ou atrasado o aviso.
  var KD = 'spot-cal-ditos';
  function confereAvisos(o) {
    var N = raizJ.SpotNativo, A = avisos(), ds = Object.keys(A).filter(function (d) { return d >= o.hoje; }).sort(), dito = {}, fala = null;
    if (!N || !N.pedir || !ds.length) return Promise.resolve(null);
    try { dito = JSON.parse(localStorage.getItem(KD)) || {}; } catch (e) {}
    ds.forEach(function (d) { var q = A[d], quando = diaDoAviso(d, q), ch = d + q; if (!fala && dito[ch] !== 1 && (quando < o.hoje || (quando === o.hoje && o.hora >= 9))) { dito[ch] = 1; fala = SpotAviso9.escreve(textoAviso(d, o.hoje, o), ''); } });
    Object.keys(dito).forEach(function (k) { if (k.slice(0, 10) < o.hoje) delete dito[k]; }); try { localStorage.setItem(KD, JSON.stringify(dito)); } catch (e) {}
    return N.pedir('avisos-estado').then(function (e) {
      if (!e || e.estado !== 'liberado') return fala;
      return Promise.all(ds.map(function (d) { var q = A[d], quando = diaDoAviso(d, q); return quando > o.hoje || (quando === o.hoje && o.hora < 9) ? SpotAviso9.marca('cal-' + d, quando, textoAviso(d, quando, o)) : null; })).then(function () { return fala; });
    }).catch(function () { return fala; });
  }
  // 31/12 (Diego, na Agenda: "só levar para o calendário agrega pouco, pois ele já está vendo a data"): a folha do dia conta o que a linha
  // não conta. Nos juros: a hora de cada decisão em Brasília, quando o dólar sente e como ele andou na última vez. Nunca o que vai acontecer
  var HJ = { US: ['America/New_York', 14, 0], EU: ['Europe/Berlin', 14, 15] };
  function horaJuros(d, p) { // a hora de lá em Brasília, já com o horário de verão de cada lugar; o Copom sai a partir das 18h30
    if (p === 'BR') return '18h30'; var z = HJ[p], t = Date.parse(d + 'T' + dd(z[1]) + ':' + dd(z[2]) + ':00Z'), la = +new Intl.DateTimeFormat('en-US', { timeZone: z[0], hour: 'numeric', hourCycle: 'h23' }).format(new Date(t));
    var b = new Date(t + (z[1] - la) * 36e5 - 3 * 36e5); return b.getUTCHours() + 'h' + (b.getUTCMinutes() ? dd(b.getUTCMinutes()) : '');
  }
  function sente(js) {
    var br = js.indexOf('BR') >= 0, us = js.indexOf('US') >= 0;
    return br && us ? 'O Fed sai com o câmbio aberto e o dólar pode reagir na hora. O Copom sai depois do fechamento, e o efeito aparece às 9h do dia seguinte.' : br ? 'Sai com o câmbio já fechado. O efeito no dólar aparece às 9h do dia seguinte.' : us ? 'Sai com o câmbio aberto. O dólar pode reagir na hora.' : 'Mexe primeiro com o euro. O dólar aqui pode acompanhar.';
  }
  // a PTAX sai no começo da tarde, antes do Fed e do Copom: o efeito é a diferença entre a do dia e a do dia útil seguinte
  function ultimaVez(d, js, o) {
    var A = o.antes || {}, P = o.ptax || [], l = js.map(function (p) { return (A[p] || []).concat(Object.keys(o.juros).filter(function (x) { return o.juros[x].indexOf(p) >= 0; })).filter(function (x) { return x < d && x < o.hoje; }).sort().pop() || ''; });
    if (js.indexOf('EU') >= 0 || !l[0] || l.some(function (x) { return x !== l[0]; })) return ''; // decisões em dias diferentes não cabem numa comparação só
    for (var i = 0; i < P.length - 1; i++) if (P[i].d === l[0] && dist9(P[i].d, P[i + 1].d) < 6) break; if (i >= P.length - 1) return '';
    var a = P[i], b = P[i + 1], v = (b.v / a.v - 1) * 100, n = function (x) { return x.toFixed(3).replace('.', ','); }, q = function (x) { return x.slice(8) + '/' + x.slice(5, 7); };
    return '<div class="uv9"><b>Como foi na última vez</b><div><span><small>PTAX de ' + q(a.d) + '</small>' + n(a.v) + '</span><span><small>No dia seguinte</small>' + n(b.v) + '</span><span><small>Variação</small><em class="' + (Math.abs(v) < .005 ? '' : v > 0 ? 'up' : 'dn') + '">' + (Math.abs(v) < .005 ? '' : v > 0 ? '▲ ' : '▼ ') + Math.abs(v).toFixed(2).replace('.', ',') + '%</em></span></div></div>';
  }
  function dist9(a, b) { return (Date.parse(b) - Date.parse(a)) / 864e5; }
  function cartaoDia(r, d, o, mudou) {
    var x = doQue(d, o), tem = avisos()[d], ops = QD.filter(function (q) { return diaDoAviso(d, q[0]) > o.hoje; }), esc = tem || (ops[0] || [])[0], V = document.createElement('div'); V.className = 'cav8';
    function sem1() { return '<p class="cq8">O aviso funciona no app do iPhone.</p>'; }
    function pinta() {
      V.innerHTML = '<section tabindex="-1" role="dialog" aria-modal="true" aria-label="' + porExtenso(d) + '"><header>' + '<div><h3>' + (x.nomes.length ? eLista(x.nomes) : x.js.length > 1 ? 'Decisões de juros' : x.js[0] === 'EU' ? 'Juros da Europa' : 'Decisão de juros') + '</h3><small>' + maius(porExtenso(d)) + '</small></div><button data-cx="x" aria-label="Fechar"><svg width="15" height="15" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" aria-hidden="true"><path d="M2.500 2.500l7 7M9.500 2.500l-7 7"/></svg></button></header>'
        + (x.js.length ? x.js.map(function (p) { return '<p class="cl9">' + band(p, 20) + '<span>' + BC[p] + ' <small>' + (/^1h/.test(horaJuros(d, p)) ? 'à ' : 'às ') + horaJuros(d, p) + '</small></span>' + (o.taxas[p] ? '<em>hoje <b>' + o.taxas[p].replace(',00 a', ' a') + '</b></em>' : '') + '</p>'; }).join('') : '')
        + (x.ps.length ? '<div class="re8"><b>' + recado(d, o)[0] + '</b><p>' + recado(d, o)[1] + '</p></div>' : '')
        + (x.js.length && !x.ps.length ? '<div class="re8"><b>O dólar pode oscilar mais</b><p>' + sente(x.js) + '</p></div>' + ultimaVez(d, x.js, o) : '')
        + (!raizJ.SpotNativo ? sem1() : !ops.length ? '' : '<div class="co8"><h4>' + sino(!!tem, 20) + (tem ? 'Aviso marcado' : 'Me avise') + '</h4><div class="cg8" role="radiogroup" aria-label="Quando avisar">' + ops.map(function (q) { return '<button role="radio" data-cq="' + q[0] + '" aria-checked="' + (esc === q[0]) + '">' + q[1] + '</button>'; }).join('') + '</div><p class="cq8">' + maius(porExtenso(diaDoAviso(d, esc))) + ', às 9h</p>'
          + (tem && tem === esc ? '<button class="cb8 cn9" data-cx="tira">Tirar o aviso</button>' : '<button class="cb8" data-cx="ok">' + (tem ? 'Mudar o aviso' : 'Me avisar') + '</button>') + '</div>') + (o.verMes ? '<button class="cb8 cn9" data-cx="mes">Ver no calendário</button>' : '') + '</section>';
    }
    function fecha() { document.removeEventListener('keydown', tec, true); if (o.calmo || !V.animate) return V.remove(); V.firstChild.animate([{ transform: 'none' }, { transform: 'translateY(105%)' }], { duration: 200, easing: 'ease-in', fill: 'both' }); V.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 210, fill: 'both' }).onfinish = function () { V.remove(); }; }
    function tec(e) { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } }
    V.onclick = function (e) {
      if (e.target === V) return fecha(); var b = e.target.closest('button'); if (!b) return; if (b.dataset.cq) { esc = b.dataset.cq; return pinta(); } if (b.dataset.cx === 'x') return fecha(); if (b.dataset.cx === 'mes') { fecha(); return o.verMes(); }
      var q = b.dataset.cx === 'ok' ? esc : null; b.disabled = true; marcaAviso(d, q, o).then(function (ok) { if (ok) { if (o.conta) o.conta('calendario/' + (q ? 'avisar' : 'tirou-aviso')); if (o.diz) o.diz(q ? 'Combinado. Aviso você em ' + diaDoAviso(d, q).slice(8) + '/' + diaDoAviso(d, q).slice(5, 7) + ', às 9h.' : 'Aviso tirado.'); fecha(); mudou(); } else { b.disabled = false; if (o.diz) o.diz('Libere os avisos do Spot nos Ajustes do iPhone.'); } });
    };
    pinta(); (r.host ? r : document.body).appendChild(V); V.firstChild.focus({ preventScroll: true }); document.addEventListener('keydown', tec, true); if (!o.calmo && V.animate) { V.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }); V.firstChild.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
  }

  // ---------- o mês ----------
  var viva = null; // o calendário que está na tela
  function nomeDia(d, o) { var x = doQue(d, o); return x.nomes.concat(x.js.length ? [(x.nomes.length ? 'juros do ' : 'Juros: ') + eLista(x.js.map(function (p) { return BC[p]; }))] : []).join(' e ').replace(/ \(.*?\)/, ''); }
  function nums(d, f) { return +d.slice(8) + (f !== d ? ' a ' + +f.slice(8) : ''); }
  function semana3(d, f) { return ABR[sem(d)] + (f !== d ? ' a ' + ABR[sem(f)] : ''); }
  // a linha de lista do app: bandeira, nome, o que muda para o cliente, dia. A mesma no mês e no ano
  function linhas(a, z, o, juros, noAno) {
    var T = {}, A = avisos();
    F.entre(a, z, 1).filter(function (f) { return ve(f.pais); }).forEach(function (f) { var i = f.ini < a ? a : f.ini, u = f.fim > z ? z : f.fim, n = claro(f.nome === 'Confraternização Universal' ? 'Ano-Novo' : f.nome).replace(/ \(.*\)|^Dia de (?=Martin)|, o finados.*/g, ''), w = [], d; for (d = i; d <= u; d = soma(d, 1)) if (!fds(d)) w.push(d);
      var k = i + n + w.join(), g = T[k] = T[k] || { d: i, f: u, n: n, b: [], s: !w.length }; g.b.push(f.pais); if (u < g.f) g.f = u; });
    if (juros) Object.keys(o.juros).forEach(function (d) { var j = jurosDe(d, o); if (d >= a && d <= z && j.length) T[d + '~'] = { d: d, f: d, n: 'Juros: ' + eLista(j.map(function (p) { return BC[p]; })), b: j, j: 1 }; });
    return Object.keys(T).sort().filter(function (k) { return noAno || T[k].f >= o.hoje; }).map(function (k) { var x = T[k], b = PS.filter(function (p) { return x.b.indexOf(p) >= 0; }), n = b.length;
      return '<button class="nm-r' + (x.f < o.hoje ? ' p' : '') + '" data-c9="' + x.d + '"><span class="n' + Math.min(n, 2) + '">' + b.slice(0, 2).map(function (p) { return band(p, n > 1 ? 21 : 28); }).join('') + '</span><div><b>' + x.n + '</b><small>' + (x.j ? 'Dólar pode oscilar mais' : x.s ? 'Cai no fim de semana' : b[0] === 'BR' ? (n > 2 ? 'Sem câmbio no Brasil e lá fora' : 'Sem câmbio no Brasil') : 'Crédito ' + (n > 1 ? 'lá fora' : EM[b[0]]) + ' pode atrasar') + '</small></div><em>' + nums(x.d, x.f) + '<small>' + (noAno ? MES[+x.d.slice(5, 7) - 1].slice(0, 3).toLowerCase() : semana3(x.d, x.f)) + '</small></em>' + (A[x.d] ? sino(1, 18) : '<i>' + seta(1) + '</i>') + '</button>'; }).join('');
  }
  function folha(el, o) {
    estilo(el); o.juros = o.juros || {}; o.taxas = o.taxas || {}; limpaAvisos(o.hoje);
    var h = o.hoje, r = el.getRootNode();
    // 31/12: a página às vezes refaz o calendário (chega um dado novo). Se isso acontecia com a folha do dia aberta, ela atualizava
    // o calendário antigo, já fora da tela: o aviso ficava marcado e o sino não aparecia, e "Escolher países" fechava sozinho
    function repinta() { (el.isConnected ? pinta : viva || pinta)(); }
    function cabe(y, m) { return iso(y, m, 28) >= h.slice(0, 8) + '01' && y <= fimDe(h); }
    function doMes() { return linhas(iso(E.y, E.m, 1), iso(E.y, E.m, dias(E.y, E.m)), o, 1); }
    if (!E.y || !cabe(E.y, E.m)) { E.y = +h.slice(0, 4); E.m = +h.slice(5, 7) - 1;
      // na última semana, sem mais nada marcado, já abre no mês seguinte
      if ((E.y < fimDe(h) || E.m < 11) && dias(E.y, E.m) - +h.slice(8) < 7 && !doMes()) { E.m++; if (E.m > 11) { E.m = 0; E.y++; } } }
    el.classList.add('cal9'); el.innerHTML = '<div class="nm"><section class="nm-q" aria-label="Calendário de feriados"></section><section class="nm-d"></section></div>';
    var Q = el.querySelector('.nm-q'), D = el.querySelector('.nm-d');
    function grade() {
      var y = E.y, m = E.m, v = sem(iso(y, m, 1)), g = '';
      for (var d = 1; d <= dias(y, m); d++) {
        // feriado longo da China: a bandeira no primeiro dia e um fio até o último
        var x = iso(y, m, d), q = doQue(x, o), cn = q.fs.filter(function (f) { return f.pais === 'CN' && f.fim > f.ini; })[0], ps = q.ps.filter(function (p) { return p !== 'CN' || !cn || x === cn.ini || d === 1; }), n = ps.length + q.js.length;
        g += '<button data-g9="' + x + '" class="' + (fds(x) ? 'f' : '') + (q.ps.indexOf('BR') >= 0 && !fds(x) ? ' b' : q.ps.length ? ' l' : q.js.length ? ' ju' : '') + (n || cn ? ' k' : '') + (x < h ? ' p' : '') + (x === h ? ' h' : '') + '" aria-label="' + d + ' de ' + MES[m].toLowerCase() + (x === h ? ', hoje' : '') + (n || cn ? ': ' + nomeDia(x, o) : '') + '"><b>' + d + '</b>'
          + (n ? '<span>' + ps.slice(0, 2).map(function (p) { return band(p, 15); }).join('') + (ps.length > 2 ? '<small>+' + (ps.length - 2) + '</small>' : '') + (q.js.length ? '<em>%</em>' + q.js.map(function (p) { return band(p, 14); }).join('') : '') + '</span>' : '') + (cn ? '<u class="' + (x === cn.ini || !sem(x) || d === 1 ? 'a' : '') + (x === cn.fim || sem(x) === 6 || d === dias(y, m) ? ' z' : '') + '"></u>' : '') + '</button>';
      }
      return '<div class="nm-w" aria-hidden="true">' + S1.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="nm-g">' + (v ? '<s style="grid-column:span ' + v + '"></s>' : '') + g + '</div>';
    }
    function pinta() {
      var y = E.y, m = E.m;
      Q.innerHTML = '<header><h2 aria-live="polite">' + MES[m] + ' <q>' + y + '</q></h2><button data-x9="-1" aria-label="Mês anterior"' + (cabe(m ? y : y - 1, m ? m - 1 : 11) ? '' : ' disabled') + '>' + seta(-1) + '</button><button data-x9="1" aria-label="Próximo mês"' + (cabe(m < 11 ? y : y + 1, (m + 1) % 12) ? '' : ' disabled') + '>' + seta(1) + '</button></header>' + grade()
        + '<div class="nm-lg" aria-hidden="true"><span><i class="b"></i>Sem câmbio</span><span><i class="l"></i>Crédito pode atrasar</span><span><i class="ju"></i>Juros</span></div><div class="nm-f"><button data-a9>' + GRD + 'Ver o ano</button><button data-e9>' + ENV + 'Compartilhar</button></div>';
      D.innerHTML = '<h2 class="nm-s">Neste mês<button data-pp="1" aria-expanded="' + !!E.paises + '">' + (E.paises ? 'Pronto' : 'Escolher países') + '</button></h2>' + (E.paises ? chips() : '') + '<div class="nm-l">' + (doMes() || '<p class="nm-n">Nenhum feriado nem decisão de juros' + (h.slice(0, 7) === iso(y, m, 1).slice(0, 7) ? ' até o fim do mês' : '') + '.</p>') + '</div>';
    }
    function anda(n) {
      var m = E.m + n, y = E.y; if (m > 11) { m = 0; y++; } if (m < 0) { m = 11; y--; } if (!cabe(y, m)) return; if (o.conta) o.conta('calendario/mes'); E.y = y; E.m = m; pinta();
      if (!o.calmo && Q.animate) [Q.querySelector('.nm-g'), D].forEach(function (x) { x.animate([{ opacity: 0, transform: 'translateX(' + n * 22 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
    }
    // arrastar o mês para o lado também troca; o toque que fecha o arrasto não abre o dia
    var ini = null, moveu = 0;
    Q.addEventListener('pointerdown', function (e) { ini = { x: e.clientX, y: e.clientY }; moveu = 0; });
    Q.addEventListener('pointercancel', function () { ini = null; });
    Q.addEventListener('pointerup', function (e) { if (!ini) return; var dx = e.clientX - ini.x, dy = e.clientY - ini.y; ini = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) { moveu = 1; setTimeout(function () { moveu = 0; }, 60); anda(dx < 0 ? 1 : -1); } });
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b || moveu) return; var z = b.dataset, d = z.c9 || z.g9;
      if (z.x9) return anda(+z.x9); if (z.pp) { E.paises = !E.paises; return pinta(); } if (z.p8) { if (troca(z.p8, o)) pinta(); return; }
      if (d) { var q = doQue(d, o); return q.ps.length || q.js.length ? cartaoDia(r, d, o, repinta) : o.diz && o.diz(frase(d, o)); }
      if ('e9' in z) { if (o.conta) o.conta('calendario/enviou'); return enviar('mes', E.y, E.m, o); }
      if ('a9' in z) { if (o.conta) o.conta('calendario/ano'); return telaAno(r, Object.assign({}, o, { abre: function (y, m) { E.y = y; E.m = m; repinta(); }, fechou: function () { repinta(); var x = Q.querySelector('[data-a9]'); if (x) x.focus({ preventScroll: true }); } })); }
    };
    pinta(); viva = pinta;
  }
  // o que o dia tem, numa frase
  function frase(d, o) {
    var f = PS.filter(function (p) { return !(p === 'CN' && !F.temChina(+d.slice(0, 4))) && !F.util(d, p); }), j = (o.juros || {})[d], t = SEM[sem(d)] + ', ' + +d.slice(8) + '/' + d.slice(5, 7) + ': ', nm = [];
    doDia(d).forEach(function (x) { var n = x.nome === 'Confraternização Universal' ? 'Ano-Novo' : x.nome; if (nm.indexOf(n) < 0) nm.push(n); });
    if (j) return t + 'decisão de juros, ' + j.map(function (p) { return BC[p] + ' (' + NOME[p] + ')'; }).join(' e ') + '.';
    if (nm.length) return t + nm.join(' e ') + (f.length === PS.length ? ', os quatro parados.' : ', ' + (f.map(function (p) { return NOME[p]; }).join(' e ') + (f.length > 1 || f[0] === 'US' ? ' parados.' : f[0] === 'CN' || f[0] === 'EU' ? ' parada.' : ' parado.')));
    if (fds(d)) return t + (f.length < PS.length ? 'China trabalha para compensar.' : 'fim de semana.'); return t + 'dia útil nos quatro lugares.';
  }

  // ---------- o ano inteiro ----------
  function fundo(fs) { return fs.some(function (f) { return f.pais === 'BR' && !fds(f.ini); }) ? SEMC : LA; }
  function datasDe(p, y, o) { return Object.keys(o.juros).sort().filter(function (d) { return +d.slice(0, 4) === y && o.juros[d].indexOf(p) >= 0; }).map(function (d) { return d.slice(8) + '/' + d.slice(5, 7); }).join(', '); }
  function mini(y, m, o) {
    var s = '', v = sem(iso(y, m, 1)); for (var d = 1; d <= dias(y, m); d++) { var x = iso(y, m, d), fs = vistos(x), js = jurosDe(x, o), c = (fds(x) ? 'f ' : '') + (fs.length ? 'h ' : '') + (js.length ? 'j ' : '') + (x === o.hoje ? 't' : ''); s += '<i' + (c ? ' class="' + c.trim() + '"' : '') + (fs.length ? ' style="background:' + (fundo(fs) === SEMC ? 'var(--semc8,' + SEMC + ')' : 'var(--la8,' + LA + ')') + '"' + (fundo(fs) === SEMC ? ' data-sc' : '') : '') + '>' + d + '</i>'; }
    return '<button class="mm8" data-m8="' + m + '"><span>' + MES[m].slice(0, 3) + '<em>' + uteisDe(y, m, marcados(PS)[0] || 'BR') + ' úteis</em></span><div class="mg8">' + (v ? '<i style="grid-column:span ' + v + '"></i>' : '') + s + '</div></button>';
  }
  function telaAno(r, o) {
    var y = ano(o.hoje), T = document.createElement('div'); T.className = 'an8'; T.setAttribute('role', 'dialog'); T.setAttribute('aria-modal', 'true'); T.setAttribute('aria-label', 'Calendário de ' + y);
    function pinta() {
      var q = marcados(PS)[0] || 'BR', s = ''; for (var m = 0; m < 12; m++) s += mini(y, m, o);
      T.innerHTML = '<div><div class="tp8"><h1>Calendário do câmbio<small>' + y + '</small></h1><button data-e8 aria-label="Compartilhar o calendário">' + ENV + '</button><button data-x8 aria-label="Fechar"><svg width="15" height="15" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" aria-hidden="true"><path d="M2.500 2.500l7 7M9.500 2.500l-7 7"/></svg></button></div>' + chips() + '<div class="lg8"><span><i style="background:var(--semc8,' + SEMC + ')"></i>Sem câmbio</span><span><i style="background:var(--la8,' + LA + ')"></i>Crédito pode atrasar</span><span><i class="v">%</i>Juros</span></div>' + '<div class="ms8">' + s + '</div>'
        + (!marcados(PS).length ? '' : '<h2>Feriados</h2><div class="nm-l">' + linhas(iso(y, 0, 1), iso(y, 11, 31), o, 0, 1) + '</div>')
        + (!marcados(['BR', 'US', 'EU']).length ? '' : '<h2>Decisões de juros</h2><div class="nm-l">' + ['BR', 'US', 'EU'].filter(ve).map(function (p) { return '<div class="jl8">' + band(p, 28) + '<div><b>' + BC[p] + ', ' + NOME[p] + (o.taxas[p] ? '. Hoje em ' + o.taxas[p].replace(',00 a', ' a') : '') + '</b>' + datasDe(p, y, o) + '</div></div>'; }).join('') + '</div>')
        + '<div class="ut8"><p><span>Dias úteis no ano</span>' + PS.map(function (p) { return '<span>' + NOME[p] + ' <b>' + uteisDe(y, null, p) + '</b></span>'; }).join('') + '</p><p>Em cada mês, os dias úteis ' + { BR: 'do Brasil', US: 'dos EUA', CN: 'da China', EU: 'da Europa' }[q] + '.</p></div>'
        + '<div class="di">Brasil: dias sem expediente bancário. EUA: calendário do Federal Reserve. China: calendário oficial, com os fins de semana em que ela trabalha para compensar. Europa: dias em que o sistema de pagamentos do Banco Central Europeu fecha. Conteúdo informativo.</div></div>';
    }
    function fecha() { document.removeEventListener('keydown', tecla, true); if (o.fechou) o.fechou(); if (o.calmo || !T.animate) return T.remove(); T.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 200, fill: 'both' }).onfinish = function () { T.remove(); }; }
    function tecla(e) { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } }
    T.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var z = b.dataset;
      if (z.p8) { if (!troca(z.p8, o)) return; var s = T.scrollTop; pinta(); T.scrollTop = s; }
      else if (z.c9) cartaoDia(r, z.c9, o, function () { var s = T.scrollTop; pinta(); T.scrollTop = s; });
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
  // 31/12 (Diego): "A tela azul que vai para o post do compartilhamento prefiro que mude. Acho que ficou melhor no estilo que o usuário vê no app":
  // alto marinho com as linhas finas, quadros claros, azul marinho = sem câmbio no Brasil, areia = feriado só lá fora, contorno = juros
  function imagem(tipo, y, m, o) {
    o = Object.assign({ juros: {}, taxas: {}, hoje: '0' }, o || {}); // a imagem leva sempre todos os lugares
    var it = tipo === 'mes' ? itens(y, m, o) : null, ju = o.juros;
    return Promise.all(PS.map(function (p) { return svgImg(band(p, 96, 1)); }).concat(img(o.marca || 'imagens/agora/marca-mesa.png'), spotDorme(), document.fonts ? Promise.all(['500 30px ManropeV', '700 30px ManropeV'].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : 0)).then(function (R) {
      var c = document.createElement('canvas'), W = c.width = 1080, X = 68, x = c.getContext('2d'), B = {}; c.height = 1920; PS.forEach(function (p, i) { B[p] = R[i]; });
      var TX = '#0B1F3B', AP = '#5A5F69', DE = '#2F5D8C', CR = '#F6ECD9', AL = tipo === 'mes' ? 840 : 760;
      x.fillStyle = '#F6F1E6'; x.fillRect(0, 0, W, 1920); var g = x.createLinearGradient(0, 0, W, AL); g.addColorStop(0, '#0B1F3B'); g.addColorStop(1, '#123A63'); x.fillStyle = g; x.fillRect(0, 0, W, AL);
      x.save(); x.beginPath(); x.rect(0, 0, W, AL); x.clip(); x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 2; for (var gl = 0; gl < AL + 40; gl += 17) { x.beginPath(); for (var gx0 = 0; gx0 <= W; gx0 += 30) x.lineTo(gx0, gl + 11 * Math.sin(gx0 / 95 + gl / 70)); x.stroke(); } x.restore();
      function T(t, a, b, tam, cor, peso, al) { x.font = (peso || 500) + ' ' + tam + 'px ManropeV,Manrope,system-ui,sans-serif'; x.fillStyle = cor; x.textAlign = al || 'left'; x.fillText(t, a, b); return x.measureText(t).width; }
      function caixa(a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
      function semCambio(ps) { return ps.indexOf('BR') >= 0; }
      function cheio(ps, a, b, w, h, r) { x.fillStyle = semCambio(ps) ? '#123A63' : '#E3D7BD'; caixa(a, b, w, h, r); x.fill(); }
      function letra(ps) { return ps.length && semCambio(ps) ? '#fff' : TX; }
      function quadro(a, b, w, h) { x.save(); x.shadowColor = 'rgba(29,28,42,.13)'; x.shadowBlur = 44; x.shadowOffsetY = 14; x.fillStyle = '#FFFDF8'; caixa(a, b, w, h, 54); x.fill(); x.restore(); }
      function risco(a, b, w, h, r, l) { x.strokeStyle = DE; x.lineWidth = l; caixa(a + l / 2, b + l / 2, w - l, h - l, r); x.stroke(); }
      function dePais(fs) { return fs.map(function (f) { return f.pais; }).filter(function (p, i, l) { return l.indexOf(p) === i; }); }
      // 28/12 (Diego): a marca no alto à esquerda, o nome do calendário e o mês; embaixo, só o @
      if (R[4]) x.drawImage(R[4], X, 250, 92 * R[4].width / R[4].height, 92); if (R[5]) x.drawImage(R[5], W - X - 112, 232, 112, 112 * R[5].height / R[5].width);
      T('Calendário do câmbio', X, 426, 80, CR, 600); T(tipo === 'mes' ? MES[m] + ' de ' + y : tipo === 'nomes' ? 'Feriados de ' + y : String(y), X, 492, 48, '#A9C9EA');
      T(tipo === 'mes' ? uteisDe(y, m, 'BR') + ' dias úteis no Brasil' : tipo === 'nomes' ? '' : uteisDe(y, null, 'BR') + ' dias úteis no Brasil', W - X, 490, 30, '#D5DDE9', 500, 'right');
      // a legenda diz o que é cada cor
      function chave(yy) { var lx = X; [['Feriado no Brasil', ['BR']], ['Feriado lá fora', ['US']]].concat(tipo === 'nomes' ? [] : [['Decisão de juros', 0]]).forEach(function (l) { if (l[1]) cheio(l[1], lx, yy - 28, 36, 36, 11); else risco(lx, yy - 28, 36, 36, 11, 4); lx += 48 + T(l[0], lx + 48, yy, 29, AP) + 34; }); }
      function caixaData(d, fim, ps, jr, a, b, w, h) { if (jr) risco(a, b, w, h, 16, 3); else cheio(ps, a, b, w, h, 16); var n = +d.slice(8), dois = fim && fim !== d; T(dois ? n + ' a ' + +fim.slice(8) : String(n), a + w / 2, b + h / 2 + 2, dois ? 28 : 34, jr ? TX : letra(ps), 700, 'center'); T(dois ? ABR[sem(d)] + ' a ' + ABR[sem(fim)] : ABR[sem(d)], a + w / 2, b + h - 11, dois ? 17 : 20, jr ? TX : letra(ps), 500, 'center'); }
      // 29/12 (Diego): "não informa que Martin Luther King e Ano-Novo são feriados". O título vem antes dos nomes, e cada nome diz o que muda
      function legenda(y0, y1) {
        var fe = it.fe, ju2 = it.ju;
        var XJ = 716, tem = ju2.length, n = Math.max(fe.length, ju2.length, 1), h = Math.min(94, (y1 - y0 - 58) / n), al = Math.min(76, h - 8); quadro(40, y0 - 34, W - 80, 34 + 56 + n * h + 18);
        T('Feriados', X, y0 + 26, 34, TX, 650); if (!fe.length) T('Nenhum neste mês', X, y0 + 98, 30, AP);
        fe.forEach(function (l, i) { var yy = y0 + 56 + i * h, w = 104, t = claro(l.t), tam = 32; caixaData(l.d, l.fim, l.ps, 0, X, yy, w, al); x.font = '600 32px ManropeV'; while (x.measureText(t).width > (tem ? XJ - 40 : W - X) - X - w - 18 && tam > 24) x.font = '600 ' + (--tam) + 'px ManropeV'; T(t, X + w + 18, yy + al / 2 - 4, tam, TX, 600); var bx = X + w + 18; l.ps.forEach(function (p) { x.drawImage(B[p], bx, yy + al / 2 + 8, 28, 28); bx += 34; }); T(l.ps.length > 1 && !(l.ps.length === 4) ? eLista(l.ps.map(function (p) { return NOME[p]; })) : l.ps.length === 4 ? 'Todos parados' : l.efeito, bx + 4, yy + al / 2 + 32, 25, AP); });
        if (tem) { T('Decisões de juros', XJ, y0 + 26, 34, TX, 650); ju2.forEach(function (l, i) { var yy = y0 + 56 + i * h, w = 86; caixaData(l.d, '', l.ps, 1, XJ, yy, w, al); T(eLista(l.ps.map(function (p) { return BC[p]; })), XJ + w + 16, yy + al / 2 - 4, 31, TX, 600); var bx = XJ + w + 16; l.ps.forEach(function (p) { x.drawImage(B[p], bx, yy + al / 2 + 8, 28, 28); bx += 34; }); }); }
      }
      var k, a, b, v, d, z, fs, js, q, f, ps;
      if (tipo === 'mes') {
        var sm = Math.ceil((sem(iso(y, m, 1)) + dias(y, m)) / 7), cw = (W - 2 * X) / 7, ch = Math.min(96, 540 / sm), Y = 640; quadro(40, Y - 78, W - 80, 78 + sm * ch + 74); chave(Y + sm * ch + 40); S1.forEach(function (t, i) { T(t, X + cw * (i + .5), Y - 26, 27, AP, 500, 'center'); }); v = sem(iso(y, m, 1));
        for (d = 1; d <= dias(y, m); d++) { z = iso(y, m, d); fs = doDia(z); js = ju[z] || []; q = v + d - 1; a = X + (q % 7) * cw + 5; b = Y + Math.floor(q / 7) * ch; ps = dePais(fs); if (ps.length) cheio(ps, a, b, cw - 10, ch - 10, 26); if (js.length) risco(a, b, cw - 10, ch - 10, 26, 4);
          var bs = ps.concat(js), n = bs.length, t = 26, lar = n * (t + 4) - 4 + (js.length ? 26 : 0), bx = a + (cw - 10 - lar) / 2; T(String(d), a + (cw - 10) / 2, b + (n ? 41 : 56), 36, n ? (ps.length ? letra(ps) : TX) : fds(z) ? '#8A8F98' : TX, n ? 700 : 500, 'center');
          ps.forEach(function (p) { x.drawImage(B[p], bx, b + 49, t, t); bx += t + 4; }); if (js.length) { T('%', bx, b + 71, 24, ps.length ? letra(ps) : TX, 700); bx += 26; js.forEach(function (p) { x.drawImage(B[p], bx, b + 49, t, t); bx += t + 4; }); } }
        legenda(Y + sm * ch + 74 + 26 + 34, 1640);
      } else if (tipo === 'nomes') {
        quadro(40, 540, W - 80, 1102); chave(596);
        // o ano vai em duas imagens: os doze meses e esta, com o nome de cada feriado
        var N = junta(F.entre(iso(y, 0, 1), iso(y, 11, 31), 1)).map(function (u) { var l = linhaDe(u); return { d: u.ini, fim: l.fim, t: claro(u.nome).replace(/ \(.*\)/, ''), ps: l.ps }; }), meio = Math.ceil(N.length / 2), nh = Math.min(76, 1010 / meio), wc = (W - 2 * X - 36) / 2;
        N.forEach(function (l, i) { var xx = X + (i < meio ? 0 : wc + 36), yy = 616 + (i % meio) * nh, al = nh - 10, w = 92, tam = 27, dois = l.fim !== l.d, xt = xx + w + 14; cheio(l.ps, xx, yy, w, al, 14); T(+l.d.slice(8) + (dois ? ' a ' + +l.fim.slice(8) : ''), xx + w / 2, yy + al / 2 + 2, dois ? 24 : 29, letra(l.ps), 700, 'center'); T(MES[+l.d.slice(5, 7) - 1].slice(0, 3).toLowerCase(), xx + w / 2, yy + al - 9, 19, letra(l.ps), 500, 'center'); x.font = '600 27px ManropeV'; while (x.measureText(l.t).width > wc - w - 14 && tam > 20) x.font = '600 ' + (--tam) + 'px ManropeV'; T(l.t, xt, yy + al / 2 - 4, tam, TX, 600); l.ps.forEach(function (p) { x.drawImage(B[p], xt, yy + al / 2 + 5, 24, 24); xt += 29; }); T(fds(l.d) && !dois ? 'fim de semana' : ABR[sem(l.d)] + (dois ? ' a ' + ABR[sem(l.fim)] : ''), xt + 4, yy + al / 2 + 25, 22, AP); });
      } else {
        quadro(40, 540, W - 80, 1102); chave(596); var gx = 46, mw = (W - 2 * X - 2 * gx) / 3, cx = mw / 7, rh = 33, Y0 = 640, MH = 248;
        for (k = 0; k < 12; k++) {
          a = X + (k % 3) * (mw + gx); b = Y0 + Math.floor(k / 3) * MH; v = sem(iso(y, k, 1)); T(MES[k], a + 4, b + 22, 29, TX, 650);
          for (d = 1; d <= dias(y, k); d++) { z = iso(y, k, d); fs = doDia(z); js = ju[z] || []; q = v + d - 1; var px = a + (q % 7) * cx + 1.5, py = b + 38 + Math.floor(q / 7) * rh; f = fds(z); ps = dePais(fs); if (ps.length) cheio(ps, px, py, cx - 3, rh - 3, 9); if (js.length) risco(px, py, cx - 3, rh - 3, 9, 3); T(String(d), px + (cx - 3) / 2, py + 24, 22, ps.length ? letra(ps) : js.length ? TX : f ? '#8A8F98' : TX, ps.length || js.length ? 700 : 500, 'center'); }
        }
      }
      T('@mesadecambio_', W / 2, 1690, 28, AP, 600, 'center');
      return c;
    });
  }
  function enviar(tipo, y, m, o) {
    // o ano vai em duas imagens: os doze meses e o nome de cada feriado
    return Promise.all((tipo === 'ano' ? ['ano', 'nomes'] : [tipo]).map(function (k) { return imagem(k, y, m, o).then(function (c) { return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); }).then(function (b) { return new File([b], 'calendario-cambio-' + y + (k === 'mes' ? '-' + dd(m + 1) : k === 'nomes' ? '-feriados' : '') + '.png', { type: 'image/png' }); }); })).then(function (fs) {
      var t = 'Calendário do câmbio: feriados no Brasil, nos EUA, na China e na Europa e decisões de juros de ' + (tipo === 'mes' ? MES[m].toLowerCase() + ' de ' : '') + y + '. Está no app Spot: https://app.mesadecambio.com.br/baixar';
      if (navigator.canShare && navigator.canShare({ files: fs })) return navigator.share({ files: fs, text: t }).catch(function () {});
      fs.forEach(function (f) { var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); });
    });
  }
  // a folha de um dia, por cima da tela em que a pessoa está (Agenda)
  function dia(r, d, o, mudou) { o.juros = o.juros || {}; o.taxas = o.taxas || {}; estilo(r.host ? r.firstElementChild : document.body); var x = doQue(d, o); if (!x.ps.length && !x.js.length) return false; cartaoDia(r, d, o, mudou || function () {}); return true; }
  raizJ.SpotCalendario = { dia: dia, horaJuros: horaJuros, textoAviso: textoAviso, confereAvisos: confereAvisos, bandeira: band, folha: folha, ano: telaAno, imagem: imagem, enviar: enviar, frase: frase, estado: E, zera: function () { E.y = 0; E.fora = {}; } };
})(typeof window !== 'undefined' ? window : globalThis);
