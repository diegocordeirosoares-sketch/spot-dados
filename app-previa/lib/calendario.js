/* Calendário do câmbio (27/12/2026, pedido do Diego): os feriados de Brasil, EUA e China e as decisões de juros (Copom, Fed e BCE), num lugar só dele.
 * Hierarquia (2ª versão): primeiro QUAIS dias têm feriado (quadrado cheio, na cor do país), depois ONDE sai decisão de juros (contorno, % e bandeira),
 * e só então quantos dias úteis o mês tem. O plano da pessoa não entra aqui. As datas de feriado vêm de lib/feriados.js.
 * SpotCalendario.folha(el, o)   a folhinha; o = { hoje, juros: { 'AAAA-MM-DD': ['BR', 'US', 'EU'] }, taxas: { BR: '13,75%' }, calmo }
 * SpotCalendario.ano(raiz, o)   os doze meses abertos, por cima de tudo
 * SpotCalendario.imagem(tipo, y, m, o)  a imagem de compartilhar, 1080x1920; tipo 'mes' ou 'ano' */
(function (raizJ) {
  'use strict';
  var F = raizJ.SpotFeriados, PS = ['BR', 'US', 'CN', 'EU'], NOME = { BR: 'Brasil', US: 'EUA', CN: 'China', EU: 'Europa' }, COR = { BR: '#2E8F5E', US: '#3F76C4', CN: '#C94B3F', EU: '#15808F' }, TODOS = PS, AZ = '#6FA8DC';
  var BC = { BR: 'Copom', US: 'Fed', EU: 'BCE' }, TX = { BR: 'Selic', US: 'Juros dos EUA', EU: 'Juros da Europa' };
  var MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], S1 = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  var E = { y: 0, m: 0, fora: {}, d: null, v: 'mes', s: null }; // mês à vista, lugares desligados, dia tocado, Mês ou Ano e o mês aberto no ano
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
  var ENV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14.500V3.500M8 7l4-3.800L16 7M6.500 11H5.500A1.500 1.500 0 0 0 4 12.500v6A1.500 1.500 0 0 0 5.500 20h13a1.500 1.500 0 0 0 1.500-1.500v-6a1.500 1.500 0 0 0-1.500-1.500h-1"/></svg>';

  var GRD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + [3, 10, 17].map(function (x) { return [3, 10, 17].map(function (y) { return '<rect x="' + x + '" y="' + y + '" width="4.500" height="4.500" rx="1.300"/>'; }).join(''); }).join('') + '</svg>';
  // até onde a tela vai, sem rolar: o alto da barra de abas ou o fim da janela. Devolve quanto falta (negativo) ou sobra (positivo) até o fim do elemento
  function sobraTela(fim) { var n = fim.getRootNode().querySelector('#nav'), c = n && n.getBoundingClientRect(), p = c && c.width > c.height && c.height ? c.top - 14 : innerHeight - 10, s = fim, y = 0; while ((s = s.parentNode || s.host)) if (s.scrollTop) y += s.scrollTop; return p - fim.getBoundingClientRect().bottom - y; }

  var CSS = '.cal8{position:relative;margin:2px 0 0;padding-top:13px;-webkit-user-select:none;user-select:none}'
    + '.fol8{position:relative;border-radius:22px;background:linear-gradient(#1D2C47,#142036 38%,#111C30);box-shadow:inset 0 1px 0 rgba(200,220,250,.16),inset 0 0 0 1px rgba(200,220,250,.07),0 5px 0 -1px #0D1627,0 6px 0 0 rgba(200,220,250,.09),0 22px 34px -14px rgba(0,0,0,.75);padding:24px 12px 0;touch-action:pan-y}'
    + '.arg8{position:absolute;z-index:4;left:26px;right:26px;top:4px;display:flex;justify-content:space-between;pointer-events:none}.arg8 i{width:5px;height:22px;border-radius:3px;background:linear-gradient(90deg,#6E7C92,#E6EDF8 45%,#7F8DA3);box-shadow:0 2px 2px rgba(0,0,0,.45);position:relative}.arg8 i:after{content:"";position:absolute;left:-2.500px;bottom:-4px;width:10px;height:10px;border-radius:50%;background:#070D18;z-index:-1;box-shadow:0 1px 0 rgba(200,220,250,.16)}'
    + '.cab8{display:flex;align-items:center;height:44px;padding-left:6px}.cab8 h2{flex:1;margin:0;font-size:21px;line-height:26px;font-weight:550;letter-spacing:-.02em;color:var(--t)}.cab8 h2 span{color:var(--c);font-weight:400}.cab8 button{width:44px;height:44px;display:grid;place-items:center;color:var(--t);border-radius:50%}.cab8 button:disabled{opacity:.25}.cab8 button:active{background:rgba(200,220,250,.1)}'
    // Mês ou Ano (28/12, ideia do Diego): no ano, cada mês mostra os próprios dias; tocar abre os detalhes logo abaixo da fileira
    + '.tt8{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}.tt8 h2{margin:0;font-size:20px;line-height:26px;font-weight:550;letter-spacing:-.02em;color:var(--t);white-space:nowrap}.sg8{display:flex;flex:none;margin:-2px 0;border-radius:22px;background:var(--s1);box-shadow:inset 0 0 0 1px var(--ln)}.sg8 button{min-width:56px;height:44px;padding:4px;font-size:14px;font-weight:500;color:var(--c)}.sg8 span{display:grid;place-items:center;height:36px;padding:0 12px;border-radius:18px}.sg8 [aria-checked=true]{color:#fff}.sg8 [aria-checked=true] span{background:#2F6BA8}'
    + '.yr8{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));grid-auto-rows:minmax(min-content,auto);gap:8px;margin:14px 0 0}.bx8{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px}.bx8 button{display:flex;align-items:center;justify-content:center;gap:8px;height:44px;border-radius:22px;background:var(--s2);color:var(--t);font-size:14px;font-weight:500}.bx8 svg{width:18px;height:18px}.yr8 .lg8{gap:14px!important}.yr8.mi8{gap:6px;margin-top:8px}.mi8 .my8{padding:5px 8px 6px}.yr8 .lg8{grid-column:1/-1;margin:2px 0 0;font-size:12.500px;white-space:nowrap}'
    + '.my8{position:relative;display:flex;flex-direction:column;min-width:0;min-height:var(--ch,96px);padding:7px 8px 8px;border-radius:16px;background:linear-gradient(#1A2840,#142036);box-shadow:inset 0 1px 0 rgba(200,220,250,.12);color:var(--t);text-align:left;transition:background .2s}.my8>b{display:block;font-size:14px;line-height:17px;font-weight:600;letter-spacing:-.01em}.my8[aria-expanded=true]{background:#2A4A73;box-shadow:inset 0 0 0 1.500px '+AZ+'}.my8.pa8{opacity:.45}.my8:active{transform:scale(.98)}'
    + '.dy8{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 4px;margin-top:5px}.dy8 i{height:21px;border-radius:7px;display:grid;place-items:center;font-style:normal;font-size:13px;line-height:21px;font-weight:650;color:#fff;letter-spacing:-.02em;white-space:nowrap}.dy8 .w{grid-column:span 2}.dy8 .v{color:#C9DDF3;box-shadow:inset 0 0 0 1.500px '+AZ+'}.dy8 .h.v{color:#fff}.dy8 .o{color:var(--c);font-size:12px}.my8 small{margin-top:7px;font-size:12px;line-height:15px;color:var(--c)}'
    + '.py8{position:absolute;z-index:5;left:0;right:0;top:var(--y);padding:12px 14px 12px;border-radius:20px;background:#22344F;box-shadow:0 0 0 1px rgba(111,168,220,.5),0 18px 40px rgba(0,0,0,.65)}.py8:before{content:"";position:absolute;left:var(--x);top:-7px;width:14px;height:14px;margin-left:-7px;transform:rotate(45deg);border-radius:3px 0 0 0;background:#22344F;box-shadow:-1px -1px 0 rgba(111,168,220,.5)}.py8.ci8:before{top:auto;bottom:-7px;transform:rotate(225deg)}.py8 h4{margin:0 0 4px;font-size:16px;line-height:21px;font-weight:550;color:var(--t)}.ly8{display:flex;align-items:center;gap:11px;min-height:42px;font-size:15px;line-height:19px;color:var(--t)}.ly8+.ly8{border-top:1px solid var(--ln)}.ly8 i{flex:none;min-width:36px;height:28px;padding:0 7px;border-radius:9px;display:grid;place-items:center;font-style:normal;font-size:14px;font-weight:650;color:#fff;white-space:nowrap;box-sizing:border-box}.ly8 i.v{box-shadow:inset 0 0 0 1.500px '+AZ+'}.ly8>span{flex:1;min-width:0}.ly8 em{display:flex;gap:4px;font-style:normal}.py8 footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;font-size:14px;line-height:19px;color:var(--c)}.py8 footer b{color:var(--t);font-weight:550}.py8 footer button{flex:none;height:44px;padding:0 14px 0 18px;border-radius:22px;background:#2F6BA8;color:#fff;font-size:15px;font-weight:550;display:flex;align-items:center;gap:6px}'
    + '.cal9 [hidden]{display:none!important}.sem8,.gr8{display:grid;grid-template-columns:repeat(7,1fr)}.sem8{font-size:12px;line-height:16px;color:var(--c3);text-align:center;padding:2px 0 4px}.gr8{position:relative;z-index:0;isolation:isolate;height:264px;grid-auto-rows:1fr}'
    + '.fol8{padding:16px 12px 8px}.gr8{height:auto!important;grid-auto-rows:var(--rh,44px)!important;gap:2px 0}'
    + '.di8{position:relative;display:flex;align-items:stretch;justify-content:center;padding:0 2px;font-size:16px;font-weight:450;color:#C3CEDD;min-width:0}.di8.fs8{color:#75839A}.di8.pa8{opacity:.42}'
    + '.di8>b{position:relative;z-index:1;width:100%;font-weight:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:12px;line-height:18px}.di8 b>span{display:flex;align-items:center;gap:1.500px;height:13px}.di8 b .bd8{display:block;flex:none;border-radius:27%}'
    + '.di8.fe8>b{color:#fff;font-size:18px;font-weight:700;box-shadow:0 5px 10px -4px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.22)}.di8.fe8.fs8>b{opacity:.86}.di8.fe8 .bd8{box-shadow:0 0 0 1px rgba(255,255,255,.55)}'
    + '.di8.ju8:not(.fe8)>b{color:var(--t);font-weight:600;box-shadow:inset 0 0 0 1.500px '+AZ+'}.di8.ju8.fe8>b{outline:1.500px solid '+AZ+';outline-offset:1px}.di8 em{font-style:normal;font-size:12px;line-height:13px;font-weight:700;color:#A9C9EA;margin-right:0}'
    + '.di8.hj8>b:after{content:"";position:absolute;bottom:3px;width:16px;height:2px;border-radius:1px;background:var(--t)}.di8.ap8{opacity:.28}'
    + '.di8 .fx8{position:absolute;left:0;right:0;top:0;bottom:0;background:'+COR.CN+';opacity:.5}.fx8.a8{left:2px!important;border-radius:12px 0 0 12px}.fx8.z8{right:2px!important;border-radius:0 12px 12px 0}.fx8.a8.z8{border-radius:12px}.di8.cn8>b{color:#fff;font-weight:650}'
    + '.di8.to8>b{animation:to8 .5s cubic-bezier(.3,1.700,.5,1)}@keyframes to8{40%{transform:scale(1.180) rotate(-4deg)}}@keyframes cai8{0%{opacity:0;transform:translateY(-40px) rotate(-12deg) scale(1.400)}60%{opacity:1}100%{opacity:1;transform:none}}.cai8 .mk8>b{animation:cai8 .5s cubic-bezier(.25,1.350,.45,1) both;animation-delay:calc(var(--i)*60ms + .08s)}'
    + '.ch8{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 8px}.ch8 button{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;height:40px;border-radius:20px;background:var(--s2);color:var(--t);font-size:13.500px;font-weight:500;transition:opacity .2s}.ch8 button:not(.on){opacity:.45;background:none;box-shadow:inset 0 0 0 1px var(--ln)}.ch8 .on{box-shadow:inset 0 0 0 1.500px '+AZ+'}'
    + '.lg8{display:flex;justify-content:center;gap:20px;margin:12px 0 0;font-size:13px;line-height:18px;color:var(--c)}.lg8 span{display:flex;align-items:center;gap:7px}.lg8 i{width:18px;height:18px;border-radius:6px;font:700 11px/18px ManropeV,Manrope,sans-serif;text-align:center;color:#A9C9EA}.lg8 i:not(.v){background:linear-gradient(115deg,'+COR.BR+' 33%,'+COR.US+' 33% 66%,'+COR.CN+' 66%)}.lg8 .v{box-shadow:inset 0 0 0 1.500px '+AZ+'}'
    + '.ut8{margin:26px 0 0;padding:13px 0 0;border-top:1px solid var(--ln);font-size:14px;line-height:20px;color:var(--c)}.ut8 p{margin:0;display:flex;flex-wrap:wrap;gap:2px 14px}.ut8 b{color:var(--t);font-weight:500}.ut8 p span{white-space:nowrap}.ls8 .ut8{margin-top:6px;padding-top:7px;font-size:13px;line-height:18px}'
    + '.ent8{position:absolute;inset:0;z-index:2;border-radius:22px;overflow:hidden;pointer-events:none}.ent8>.fol8{box-shadow:none;height:100%;box-sizing:border-box}.rolo8{position:absolute;z-index:3;left:-5px;right:-5px;top:0;height:46px;border-radius:12px/23px;background:linear-gradient(#0E182B,#33486E 22%,#4B638D 38%,#223354 66%,#0C1526);box-shadow:0 16px 22px -4px rgba(0,0,0,.6);pointer-events:none}'
    // 28/12 (Diego): o mês, os feriados e os juros cabem numa tela só; os feriados de um lado, os juros do outro
    + '.cl8{display:grid;align-items:start;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:0 12px;margin-top:15px}.cl8>:only-child{grid-column:1/-1}.ls8 h3{margin:0 0 3px;font-size:15px;line-height:20px;font-weight:550;letter-spacing:-.01em;color:var(--t);white-space:nowrap}.ln8{display:flex;align-items:center;gap:9px;min-height:64px;width:100%;padding:7px 0;text-align:left;font-size:16px;line-height:20px;color:var(--t)}.ln8+.ln8{border-top:1px solid var(--ln)}.ln8>div{flex:1;min-width:0;font-weight:500}.ln8 small{display:flex;align-items:center;flex-wrap:wrap;gap:2px 5px;margin-top:3px;font-size:13.500px;line-height:18px;color:var(--c);font-weight:400}.ln8 .bd8{border-radius:27%;flex:none}.ls8 .ln8{min-height:var(--lh,44px);padding:2px 0;font-size:14px;line-height:17px;letter-spacing:-.015em}.ls8 .ln8+.ln8{border:0}.ml8 .ls8 .ln8{padding:1px 0;line-height:16px}.ml8 .ls8 .ln8 small{margin-top:0;line-height:14px}.ml8 .ls8 .dt8{height:28px;font-size:15px;line-height:15px}.ml8 .ls8 .dt8.lo8{font-size:12px}.ml8 .ls8 .dt8 u{line-height:10px}.ls8 .ln8 .lg{font-size:13px;letter-spacing:-.035em}.la8 .ls8 .ln8 .lg{font-size:16px;letter-spacing:-.015em}.jt8 .di8.fe8>b,.jt8 .di8.ju8>b{gap:0;font-size:15px;line-height:15px;border-radius:10px}.jt8 .di8 b .bd8{width:11px;height:11px}.jt8 .di8 b>span{height:11px}.di8 b .q8 .bd8,.jt8 .di8 b .q8 .bd8{width:8.500px;height:8.500px}.jt8 .fx8{border-radius:0}.jt8 .fx8.a8{border-radius:10px 0 0 10px}.jt8 .fx8.z8{border-radius:0 10px 10px 0}.jt8 .fx8.a8.z8{border-radius:10px}.jt8 .di8 em{font-size:11px;line-height:11px}.ls8 .ln8 small{margin-top:1px;gap:0 4px;font-size:12px;line-height:15px;letter-spacing:-.01em;flex-wrap:nowrap;white-space:nowrap}.ls8 .ln8 small b{color:var(--t);font-weight:550}.ls8 .ln8 small .bd8{width:13px;height:13px}.ls8 .ln8>div>.bd8{display:inline-block;width:14px;height:14px;margin-left:6px;vertical-align:-2px}'
    + '.dt8{flex:none;width:54px;height:50px;border-radius:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:21px;line-height:23px;font-weight:650;letter-spacing:-.03em;box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}.dt8.lo8{font-size:17px}.dt8 u{text-decoration:none;font-size:11.500px;line-height:13px;font-weight:550;letter-spacing:0;opacity:.92}.dt8.v{color:var(--t);box-shadow:inset 0 0 0 1.500px '+AZ+'}.dt8.x{background:var(--s2);box-shadow:none;color:var(--c)}.ls8 .dt8{width:40px;height:34px;border-radius:10px;font-size:16px;line-height:17px}.ls8 .dt8.lo8{font-size:12.500px}.ls8 .dt8 u{font-size:10.500px;line-height:11px}.ls8 .dt8.lo8 u{font-size:9.500px;letter-spacing:-.03em}'
    + '.nd8{margin:2px 0 0;font-size:14px;line-height:19px;color:var(--c)}'
    + '.jl8{display:flex;align-items:flex-start;gap:12px;padding:12px 0;font-size:15px;line-height:22px;color:var(--c)}.jl8+.jl8{border-top:1px solid var(--ln)}.jl8 .bd8{flex:none;margin-top:2px}.jl8 b{display:block;color:var(--t);font-weight:500;font-size:16px}'
    + '.an8{position:fixed;inset:0;z-index:95;overflow:auto;background:linear-gradient(#0B1322,#060A13 70%);color:var(--t);padding:calc(8px + env(safe-area-inset-top)) 20px calc(28px + env(safe-area-inset-bottom));pointer-events:auto;-webkit-user-select:none;user-select:none;font-variant-numeric:tabular-nums}.an8>div{max-width:430px;margin:0 auto}.tp8{display:flex;align-items:center;height:50px;gap:4px}.tp8{height:56px!important}.tp8 h1{flex:1;min-width:0;margin:0;font-size:22px;font-weight:550;letter-spacing:-.03em;line-height:27px;white-space:nowrap}.tp8 h1 small{display:block;font-size:17px;line-height:21px;font-weight:500;letter-spacing:0;color:#A9C9EA}.tp8 button{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;background:var(--s2);color:var(--t);margin-left:6px}'
    + '.an8 .ch8{margin:4px 0 0}.ms8{display:grid;grid-template-columns:repeat(3,1fr);gap:15px 17px;margin-top:15px}.mm8{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;text-align:left;padding:0;color:var(--t);border-radius:8px;min-width:0}.mm8:active{opacity:.6}.mm8>span{display:flex;justify-content:space-between;align-items:baseline;font-size:15px;line-height:20px;font-weight:550;padding:0 2px 3px}.mm8>span em{font-style:normal;font-size:11.500px;font-weight:400;color:var(--c3);letter-spacing:-.01em}.mg8{display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:15px;font-size:10px;line-height:15px;text-align:center;font-weight:500;color:#C9D4E4}.mg8 i{font-style:normal;border-radius:4px;height:14px;line-height:14px;margin:0 .5px}.mg8 .f{color:#6B7990}.mg8 .h{color:#fff;font-weight:650}.mg8 .h.f{opacity:.7}.mg8 .j{color:#fff;font-weight:650;box-shadow:inset 0 0 0 1.250px '+AZ+'}.mg8 .t{box-shadow:inset 0 0 0 1px var(--t)}'
    + '.an8 .di{white-space:normal;margin-top:22px;font-size:12px;line-height:17px;color:var(--c);text-align:center}.an8 h2{margin:28px 0 0;font-size:19px;line-height:25px;font-weight:500}.an8 .ln8 em{font-style:normal;font-size:14px;color:var(--c);white-space:nowrap}'
    + '@media(max-width:350px){.ls8 h3{font-size:13px;letter-spacing:-.03em}.cl8{gap:0 8px}.ls8 .ln8{gap:6px;font-size:13px}.ls8 .ln8 .lg{font-size:11.500px}.ls8 .ln8 small{font-size:11px;letter-spacing:-.03em}.ls8 .dt8{width:34px}.yr8 .lg8{gap:4px 12px!important;flex-wrap:wrap}.gr8{grid-auto-rows:44px!important}.tt8 h2{font-size:17px}.sg8 button{min-width:48px}.sg8 span{padding:0 8px}.yr8{gap:6px}.my8{padding:8px 6px 8px}.dy8{gap:3px}.dy8 i{font-size:12px}.ly8{font-size:14px}.ch8{gap:4px}.ch8 button{font-size:12px;gap:4px;letter-spacing:-.02em}.ch8 .bd8{width:15px;height:15px}.di8 b .bd8{width:10px;height:10px}.di8.ju8 em{font-size:9px}.di8.ju8 b .bd8{width:9px;height:9px}.di8{padding:0 1px!important}.fol8{padding-left:7px!important;padding-right:7px!important}.ln8 .tx8{font-size:16px}.ms8{gap:14px 11px}.mg8{font-size:9px}}@media(min-width:760px){.an8>div{max-width:820px}.ms8{grid-template-columns:repeat(4,1fr);gap:26px 34px}.mg8{grid-auto-rows:21px;font-size:13px}.mg8 i{height:20px;line-height:20px}}'
    + '.cal9.la8{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:0 44px;align-items:start}.la8>.tt8,.la8>.yr8{grid-column:1/-1}.la8>.yr8{margin-top:4px;gap:12px}.la8 .my8{padding:12px 14px}.la8 .dy8{grid-template-columns:repeat(6,1fr)}.la8>#ch8{grid-column:1/-1;max-width:460px}.la8>.cal8{grid-column:1;grid-row:3}.la8>.ls8{grid-column:2;grid-row:3/span 2}.la8 .gr8{grid-auto-rows:62px!important}.la8 .cl8{grid-template-columns:1fr;gap:22px}.la8 .ls8 h3{font-size:19px;line-height:25px}.la8 .ls8 .ln8{min-height:56px;font-size:16px;line-height:20px}.la8 .ls8 .ln8 small{font-size:13.500px;line-height:18px}.la8 .ls8 .dt8{width:54px;height:46px;font-size:20px;line-height:21px}.la8 .ls8 .dt8.lo8{font-size:16px}.la8 .ls8 .dt8 u,.la8 .ls8 .dt8.lo8 u{font-size:11.500px;line-height:13px}@media(prefers-reduced-motion:reduce){.cai8 .mk8>b,.di8.to8>b{animation:none}}';
  function estilo(el) { var r = el.getRootNode(), h = r.head || r; if (!h.querySelector('#css8')) { var s = document.createElement('style'); s.id = 'css8'; s.textContent = CSS; h.appendChild(s); } }

  // ---------- a visão do ano ----------
  // o que o mês tem, dia a dia: feriados (juntos quando caem no mesmo dia) e decisões de juros; feriado com juros no mesmo dia é um item só
  function marcas(y, m, o) {
    var a = iso(y, m, 1), z = iso(y, m, dias(y, m)), L = [];
    junta(F.entre(a, z, 1).filter(function (f) { return ve(f.pais); })).forEach(function (u) { var fim = u.fs.reduce(function (x, f) { return f.fim > x ? f.fim : x; }, u.ini), i = u.ini < a ? a : u.ini; fim = fim > z ? z : fim;
      // Ano-Novo de todos: o dia comum e, quando a China segue parada, o resto na faixa dela
      L.push({ d: i, fim: u.fs.length > 1 ? i : fim, fs: u.fs, t: u.nome, ps: u.fs.map(function (f) { return f.pais; }) }); if (u.fs.length > 1 && fim > i) L.push({ d: soma(i, 1), fim: fim, fs: u.fs.filter(function (f) { return f.fim > f.ini; }), t: 'China segue parada', ps: ['CN'] }); });
    Object.keys(o.juros).forEach(function (d) { if (d < a || d > z) return; var j = jurosDe(d, o); if (!j.length) return; var q = L.filter(function (x) { return x.d === d && x.fim === d; })[0]; if (q) q.j = j; else L.push({ d: d, fim: d, j: j, ps: j }); });
    return L.sort(function (p, q) { return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; });
  }
  function dia8(x) { var a = +x.d.slice(8), b = +x.fim.slice(8); return a === b ? '' + a : a + (b - a > 1 ? ' a ' : ' e ') + b; }
  function chip8(x, k) { return '<i class="' + (x.fs ? 'h' : '') + (x.j ? ' v' : '') + (k && x.fim !== x.d ? ' w' : '') + '"' + (x.fs ? ' style="background:' + fundo(x.fs) + '"' : '') + '>' + dia8(x) + '</i>'; }
  function cartaoAno(y, m, o) {
    var L = marcas(y, m, o), v = 0, h = '', fica = 0, p = marcados(PS)[0] || 'BR', n = uteisDe(y, m, p); L.forEach(function (x, i) { var w = x.fim !== x.d ? 2 : 1; if (v % 3 === 2 && w === 2) v++; if (v + w > 6 || fica) { fica++; return; } v += w; h += chip8(x, 1); });
    return '<button class="my8' + (iso(y, m, 28) < o.hoje.slice(0, 8) + '01' ? ' pa8' : '') + '" data-y8="' + m + '" aria-expanded="' + (E.s === m) + '" aria-label="' + MES[m] + ', ' + (L.length ? L.map(function (x) { return dia8(x) + ', ' + (x.t || 'juros'); }).join('; ') : 'sem feriado nem juros') + '"><b>' + MES[m] + '</b><span class="dy8">' + h + (fica ? '<i class="o">+' + fica + '</i>' : '') + '</span><small style="margin-top:auto;padding-top:4px">' + (n == null ? '' : n + ' dias úteis') + '</small></button>';
  }
  function painelAno(y, m, o) {
    var L = marcas(y, m, o), us = (marcados(PS).length ? marcados(PS) : PS).map(function (p) { return NOME[p] + ' <b>' + uteisDe(y, m, p) + '</b>'; });
    return '<section class="py8" aria-live="polite"><h4>' + MES[m] + ' em destaque</h4>' + (L.length ? L.map(function (x) { return '<div class="ly8">' + chip8(x) + '<span>' + (x.t || '') + (x.j ? (x.t ? ' e juros: ' : 'Juros: ') + x.j.map(function (p) { return BC[p]; }).join(' e ') : '') + '</span><em>' + x.ps.map(function (p) { return band(p, 18); }).join('') + '</em></div>'; }).join('') : '<p class="nd8">Nenhum feriado nem decisão de juros nos lugares marcados.</p>')
      + '<footer><span>Dias úteis<br>' + us.join(', ') + '</span><button data-o8="' + m + '">Abrir mês' + seta(1) + '</button></footer></section>';
  }
  function anoAberto(y, n, o) {
    var h = ''; for (var m = 0; m < 12; m++) h += cartaoAno(y, m, o);
    return h + LEG.replace('</div>', '<span>Dias úteis ' + { BR: 'do Brasil', US: 'dos EUA', CN: 'da China', EU: 'da Europa' }[marcados(PS)[0] || 'BR'] + '</span></div>') + '<div class="bx8"><button data-a8>' + GRD + 'Ver dia a dia</button><button data-e8>' + ENV + 'Compartilhar</button></div>' + (E.s != null && E.s >= 0 ? painelAno(y, E.s, o) : '');
  }

  // ---------- a folhinha do mês ----------
  function uteisDe(y, m, p) { var x = F.uteis(iso(y, m == null ? 0 : m, 1), m == null ? iso(y, 11, 31) : iso(y, m, dias(y, m)), p); return p === 'CN' && !F.temChina(y) ? null : x; }
  // os lugares marcados: todos no começo; cada toque liga ou desliga um, e o último não sai
  function ve(p) { return !E.fora[p]; }
  function marcados(l) { return l.filter(ve); }
  function troca(p, o) { if (ve(p) && marcados(TODOS).length === 1) { if (o.diz) o.diz('Deixe pelo menos um marcado.'); return false; } if (ve(p)) E.fora[p] = 1; else delete E.fora[p]; return true; }
  function ondeF() { var l = marcados(PS).map(function (p) { return { BR: 'no Brasil', US: 'nos EUA', CN: 'na China', EU: 'na Europa' }[p]; }); return l.length === PS.length ? ' nos quatro lugares' : ' ' + l.join(' nem '); }
  function ondeJ() { var l = marcados(['BR', 'US', 'EU']); return l.length === 1 ? ' do ' + BC[l[0]] : ''; }
  function chips() { return '<div class="ch8" role="group" aria-label="Lugares que aparecem no calendário">' + TODOS.map(function (p) { return '<button data-p8="' + p + '" class="' + (ve(p) ? 'on' : '') + '" aria-pressed="' + ve(p) + '">' + band(p, 18) + NOME[p] + '</button>'; }).join('') + '</div>'; }
  var LEG = '<div class="lg8"><span><i></i>Feriado</span><span><i class="v">%</i>Decisão de juros</span></div>';
  function vistos(d) { return doDia(d).filter(function (f) { return ve(f.pais); }); }
  function jurosDe(d, o) { return (o.juros[d] || []).filter(function (p) { return ve(p); }); }
  function celula(y, m, d, o, k) {
    var x = iso(y, m, d), fs = vistos(x), long = fs.filter(function (f) { return f.fim > f.ini && f.pais === 'CN'; })[0], js = jurosDe(x, o), w = sem(x), s = '';
    if (long) s = '<i class="fx8' + (x === long.ini || !w || d === 1 ? ' a8' : '') + (x === long.fim || w === 6 || d === dias(y, m) ? ' z8' : '') + '"></i>';
    // feriado de vários dias: o primeiro é cheio, com a bandeira; os outros seguem na faixa da mesma cor
    var bs = fs.filter(function (f) { return f !== long || x === f.ini || d === 1; }), c = 'di8' + (fds(x) ? ' fs8' : '') + (x < o.hoje ? ' pa8' : '') + (x === o.hoje ? ' hj8' : '') + (bs.length ? ' fe8' : long ? ' cn8' : '') + (js.length ? ' ju8' : '');
    if (bs.length || js.length) { k.i++; c += ' mk8'; }
    var nomes = doDia(x).map(function (f) { return f.nome + ', ' + NOME[f.pais]; }).concat((o.juros[x] || []).map(function (p) { return 'decisão de juros do ' + BC[p] + ', ' + NOME[p]; })).join('; '), n = bs.length + js.length, t = n > 3 ? 9 : n > 2 || n > 1 && js.length ? 11 : 13;
    return '<button class="' + c + '" data-d8="' + x + '" aria-label="' + d + ' de ' + MES[m].toLowerCase() + (nomes ? ': ' + nomes : '') + '" style="--i:' + (k.i - 1) + '">' + s + '<b' + (bs.length ? ' style="background:' + fundo(bs) + '"' : '') + '>' + d + (n ? '<span' + (n > 3 ? ' class="q8"' : '') + '>' + bs.map(function (f) { return band(f.pais, t); }).join('') + (js.length ? '<em>%</em>' + js.map(function (p) { return band(p, t); }).join('') : '') + '</span>' : '') + '</b></button>';
  }
  function miolo(y, m, o) {
    var s = '', v = sem(iso(y, m, 1)), k = { i: 0 }, antes = o.hoje.slice(0, 7) === iso(y, m, 1).slice(0, 7), depois = m === 11 && y >= fimDe(o.hoje);
    for (var d = 1; d <= dias(y, m); d++) s += celula(y, m, d, o, k);
    return '<div class="cab8"><h2>' + MES[m] + ' <span>' + y + '</span></h2><button data-s8 aria-label="Compartilhar este mês">' + ENV + '</button><button data-v8="-1" aria-label="Mês anterior"' + (antes ? ' disabled' : '') + '>' + seta(-1) + '</button><button data-v8="1" aria-label="Próximo mês"' + (depois ? ' disabled' : '') + '>' + seta(1) + '</button></div>'
      + '<div class="sem8" aria-hidden="true">' + S1.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="gr8">' + (v ? '<span style="grid-column:span ' + v + '"></span>' : '') + s + '</div>' + '';
  }
  function quando(f) { var a = +f.ini.slice(8), b = +f.fim.slice(8), ma = f.ini.slice(5, 7), mb = f.fim.slice(5, 7); return f.ini === f.fim ? SEM[sem(f.ini)] + ', ' + a : 'De ' + a + (ma !== mb ? '/' + ma : '') + ' a ' + b + (ma !== mb ? '/' + mb : ''); }
  function efeito(f) {
    if (fds(f.ini) && f.ini === f.fim) return 'cai no fim de semana';
    if (f.pais === 'BR') return f.ini === f.fim ? 'sem câmbio no Brasil' : '2 dias sem câmbio';
    if (f.pais === 'US') return 'bancos fechados'; if (f.pais === 'EU') return 'euro não liquida';
    var n = Math.round((Date.parse(f.fim) - Date.parse(f.ini)) / 864e5) + 1; return n > 1 ? 'parada por ' + n + ' dias' : 'tudo parado';
  }
  // o mesmo feriado em mais de um país vira uma linha só (Ano-Novo, Natal)
  function junta(L) { var j = []; L.forEach(function (f) { var nome = f.nome === 'Confraternização Universal' ? 'Ano-Novo' : f.nome, u = j.filter(function (x) { return x.nome === nome && x.ini === f.ini; })[0]; if (u) u.fs.push(f); else j.push({ nome: nome, ini: f.ini, fs: [f] }); }); j.forEach(function (u) { u.fs.sort(function (a, b) { return PS.indexOf(a.pais) - PS.indexOf(b.pais); }); }); return j; }
  function linhaDe(u) {
    var f = u.fs[0], k = u.fs.length, cn = u.fs.filter(function (x) { return x.fim > x.ini && x.pais === 'CN'; })[0], d1 = { ini: f.ini, fim: f.ini };
    return { ps: u.fs.map(function (x) { return x.pais; }), t: u.nome, q: quando(k > 1 ? d1 : f), fim: k > 1 ? f.ini : f.fim,
      s: k === 1 ? efeito(f) : fds(f.ini) && !cn ? 'cai no fim de semana' : (cn ? 'China até dia ' + +cn.fim.slice(8) : k === 4 ? 'todos parados' : k === 3 ? 'os três parados' : 'os dois parados') };
  }
  var ABR = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function data8(d, fim, cls, bg) { var a = +d.slice(8), b = fim && fim !== d ? +fim.slice(8) : 0; return '<span class="dt8' + (cls ? ' ' + cls : '') + (b ? ' lo8' : '') + '"' + (bg ? ' style="background:' + bg + '"' : '') + '>' + a + (b ? ' a ' + b : '') + '<u>' + ABR[sem(d)] + (b ? ' a ' + ABR[sem(fim)] : '') + '</u></span>'; }
  function itens(y, m, o) {
    var a = iso(y, m, 1), z = iso(y, m, dias(y, m)), fe = [], ju = [];
    if (marcados(PS).length) junta(F.entre(a, z, 1).filter(function (f) { return ve(f.pais); })).forEach(function (u) { var l = linhaDe(u); if (l.fim >= o.hoje) fe.push({ d: u.ini, h: data8(u.ini < a ? a : u.ini, l.fim > z ? z : l.fim, '', fundo(u.fs)), t: l.t, s: l.ps.map(function (p) { return band(p, 15); }).join('') + (l.s.charAt(0).toUpperCase() + l.s.slice(1)) }); });
    if (ve('CN')) F.repoe(y).forEach(function (d) { if (d >= a && d <= z && d >= o.hoje) fe.push({ d: d, h: data8(d, '', 'x'), t: 'China trabalha', s: band('CN', 15) + 'Para compensar' }); });
    Object.keys(o.juros).sort().forEach(function (d) { if (d >= a && d <= z && d >= o.hoje) jurosDe(d, o).forEach(function (p) { ju.push({ d: d, h: data8(d, '', 'v'), t: BC[p] + band(p, 15), s: o.taxas[p] ? 'hoje <b>' + o.taxas[p].replace(',00 a', ' a') + '</b>' : NOME[p] }); }); });
    var c = function (p, q) { return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; }; return { fe: fe.sort(c), ju: ju.sort(c) };
  }
  function linhas(L) { return L.map(function (x) { return '<button class="ln8" data-l8="' + x.d + '">' + x.h + '<div' + (x.t.length > 21 ? ' class="lg"' : '') + '>' + x.t.replace(/ \(.*\)/, '') + '<small>' + x.s + '</small></div>' + '</button>'; }).join(''); }
  function lista(y, m, o) {
    var L = itens(y, m, o), resto = o.hoje.slice(0, 7) === iso(y, m, 1).slice(0, 7) ? ' até o fim do mês' : ' em ' + MES[m].toLowerCase(), us = marcados(PS).length ? marcados(PS) : PS;
    return '<div class="cl8">' + (!marcados(PS).length ? '' : '<section><h3>Feriados</h3>' + (linhas(L.fe) || '<p class="nd8">Nenhum' + ondeF() + resto + '.</p>') + '</section>')
      + (!marcados(['BR', 'US', 'EU']).length ? '' : '<section><h3>Decisões de juros</h3>' + (linhas(L.ju) || '<p class="nd8">Nenhuma' + ondeJ() + resto + '.</p>') + '</section>') + '</div>'
      + '<div class="ut8"><p><span>Dias úteis</span>' + us.map(function (p) { var n = uteisDe(y, m, p); return n == null ? '' : '<span>' + NOME[p] + ' <b>' + n + '</b></span>'; }).join('') + '</p></div>';
  }

  function folha(el, o) {
    estilo(el); o.juros = o.juros || {}; o.taxas = o.taxas || {};
    var h = o.hoje; if (!E.y || iso(E.y, E.m, 28) < h.slice(0, 8) + '01') { E.y = +h.slice(0, 4); E.m = +h.slice(5, 7) - 1;
      // na última semana, sem mais nada marcado, já abre no mês seguinte
      if (E.y < fimDe(h) || E.m < 11) { var pr = itens(E.y, E.m, o); if (dias(E.y, E.m) - +h.slice(8) < 7 && !pr.fe.concat(pr.ju).length) { E.m++; if (E.m > 11) { E.m = 0; E.y++; } } } }
    var A = ano(h);
    el.classList.add('cal9'); el.innerHTML = '<div class="tt8"><h2 id="ti8"></h2><div class="sg8" role="radiogroup" aria-label="Ver por"><button role="radio" data-w8="mes"><span>Mês</span></button><button role="radio" data-w8="ano"><span>Ano</span></button></div></div><div id="ch8">' + chips() + '</div><div class="yr8" id="yr8"></div><div class="cal8" role="group" aria-label="Calendário de feriados"><div class="arg8" aria-hidden="true">' + new Array(12).join('<i></i>') + '</div><div class="fol8" id="fol8"></div></div><div class="ls8" id="ls8" aria-live="polite"></div>';
    var q = function (s) { return el.querySelector(s); }, fo = q('#fol8'), ocupado = 0;
    function pintaAno(anima) {
      var n = el.classList.contains('la8') ? 4 : 3, g = q('#yr8'); if (E.s == null) E.s = -1; g.style.setProperty('--n', n); g.innerHTML = anoAberto(A, n, o); cabeAno(g); var pn = g.querySelector('.py8'), c = q('[data-y8="' + E.s + '"]');
      if (pn && c) { var cima = Math.floor(E.s / n) >= Math.ceil(12 / n / 2); pn.classList.toggle('ci8', cima); pn.style.setProperty('--x', c.offsetLeft + c.offsetWidth / 2 + 'px'); pn.style.setProperty('--y', (cima ? c.offsetTop - pn.offsetHeight - 10 : c.offsetTop + c.offsetHeight + 10) + 'px'); }
      if (!anima || o.calmo || !g.animate) return; if (anima === 2) return [].forEach.call(g.querySelectorAll('.my8'), function (b, i) { b.animate([{ opacity: 0, transform: 'translateY(12px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 22, easing: 'cubic-bezier(.25,1.300,.45,1)', fill: 'backwards' }); });
      if (pn) pn.animate([{ opacity: 0, transform: 'translateY(' + (cima ? 10 : -10) + 'px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.9,.3,1)' });
    }
    // os cartões do ano e as linhas da folha usam a altura que a tela tem; em tela larga fica no tamanho cheio
    function cabeAno(g) { g.style.removeProperty('--ch'); g.classList.remove('mi8'); if (el.classList.contains('la8')) return; var c = g.querySelector('.my8'), s = sobraTela(g); g.classList.toggle('mi8', s < 0); if (s < 0) s = sobraTela(g); if (c) g.style.setProperty('--ch', Math.max(80, Math.min(128, c.offsetHeight + Math.floor(s / 4))) + 'px'); }
    function cabeMes() { var g = q('.gr8'), l = q('#ls8'); el.style.removeProperty('--rh'); el.style.removeProperty('--lh'); el.classList.remove('ml8'); if (!g || el.classList.contains('la8')) return; var n = Math.round((g.offsetHeight + 2) / 46), k = Math.floor(sobraTela(l) / n); ['36px', '32px'].forEach(function (h) { if (44 + k < 31) { el.classList.toggle('ml8', h === '32px'); el.style.setProperty('--lh', h); k = Math.floor(sobraTela(l) / n); } }); k = Math.max(28, Math.min(50, 44 + k)); g.classList.toggle('jt8', k < 42); el.style.setProperty('--rh', k + 'px'); }
    function modo() { var an = E.v === 'ano'; q('#ti8').textContent = an ? 'Calendário ' + A : 'Calendário do câmbio'; el.dataset.v = E.v; [].forEach.call(el.querySelectorAll('[data-w8]'), function (b) { b.setAttribute('aria-checked', b.dataset.w8 === E.v); }); q('#yr8').hidden = !an; q('.cal8').hidden = q('#ls8').hidden = an; }
    function pinta(cai) { modo(); if (E.v === 'ano') { q('#ch8').innerHTML = chips(); return pintaAno(cai === 2 ? 2 : 0); }
      q('#ch8').innerHTML = chips(); fo.innerHTML = miolo(E.y, E.m, o); q('#ls8').innerHTML = lista(E.y, E.m, o); cabeMes(); fo.classList.toggle('cai8', !!cai && !o.calmo); }
    // a folha vira como num calendário de parede: enrola para cima quando avança e desenrola quando volta
    function vira(n) {
      if (ocupado) return; var m = E.m + n, y = E.y; if (m > 11) { m = 0; y++; } if (m < 0) { m = 11; y--; }
      if (iso(y, m, 28) < h.slice(0, 8) + '01' || y > fimDe(h)) return; if (o.conta) o.conta('calendario/mes');
      var velha = fo.innerHTML, H; E.y = y; E.m = m; if (o.calmo || !fo.animate) return pinta(1);
      ocupado = 1; var ent = document.createElement('div'), ro = document.createElement('div'); ent.className = 'ent8'; ro.className = 'rolo8'; H = fo.offsetHeight;
      if (n > 0) { ent.innerHTML = '<div class="fol8">' + velha + '</div>'; pinta(1); } else { var g = E; ent.innerHTML = '<div class="fol8">' + miolo(g.y, g.m, o) + '</div>'; q('#ls8').innerHTML = lista(g.y, g.m, o); cabeMes(); }
      ent.style.height = H + 'px'; ent.setAttribute('aria-hidden', 'true'); ent.inert = true; fo.append(ent, ro);
      var c = [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], r = [{ transform: 'translateY(' + (H - 24) + 'px) scaleY(.35)', opacity: 0 }, { transform: 'translateY(' + H * .72 + 'px) rotate(-1.600deg)', opacity: 1, offset: .22 }, { transform: 'translateY(' + H * .3 + 'px) rotate(1.200deg)', opacity: 1, offset: .68 }, { transform: 'translateY(-8px) scaleY(.5)', opacity: 0 }], t = { duration: 620, easing: 'cubic-bezier(.45,.05,.35,1)', direction: n > 0 ? 'normal' : 'reverse', fill: 'both' };
      ent.animate(c, t); var an = ro.animate(r, t), fim = function () { if (!ocupado) return; ocupado = 0; if (n > 0) { ent.remove(); ro.remove(); } else pinta(0); }; an.onfinish = fim; setTimeout(fim, 900);
    }
    function abreMes(y, m) { if (iso(y, m, 28) < h.slice(0, 8) + '01') return o.diz && o.diz('Esse mês já passou.'); E.v = 'mes'; E.y = y; E.m = m; pinta(1); var r = q('.tt8'); if (r.scrollIntoView) r.scrollIntoView({ block: 'center' }); }
    function toca(d) { [].forEach.call(fo.querySelectorAll('[data-d8="' + d + '"]'), function (b) { b.classList.remove('to8'); void b.offsetWidth; b.classList.add('to8'); }); }
    var ini = null, moveu = 0;
    fo.addEventListener('pointerdown', function (e) { ini = { x: e.clientX, y: e.clientY }; moveu = 0; });
    fo.addEventListener('pointerup', function (e) { if (!ini) return; var dx = e.clientX - ini.x, dy = e.clientY - ini.y; ini = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) { moveu = 1; setTimeout(function () { moveu = 0; }, 60); vira(dx < 0 ? 1 : -1); } });
    fo.addEventListener('pointercancel', function () { ini = null; });
    el.onclick = function (e) {
      if (moveu) return; var b = e.target.closest('button'), foraP = E.v === 'ano' && E.s >= 0 && !e.target.closest('.py8'); if (!b || foraP && b.dataset.y8 == null) { if (foraP) { E.s = -1; pintaAno(0); } if (!b || 'a8' in b.dataset === false && 'e8' in b.dataset === false && !b.dataset.w8 && !b.dataset.p8) return; } var z = b.dataset;
      if (z.w8) { if (E.v === z.w8) return; E.v = z.w8; if (E.v === 'ano') { E.s = null; if (o.conta) o.conta('calendario/visao-ano'); } return pinta(2); }
      if (z.y8) { E.s = E.s === +z.y8 ? -1 : +z.y8; pintaAno(1); var pn = q('.py8'); if (pn && sobraTela(pn) < 0 && pn.scrollIntoView) { pn.style.scrollMarginBottom = '96px'; pn.scrollIntoView({ block: 'nearest', behavior: o.calmo ? 'auto' : 'smooth' }); } var ab = q('[data-y8="' + z.y8 + '"]'); if (ab) ab.focus({ preventScroll: true }); return; }
      if (z.o8) return abreMes(A, +z.o8);
      if ('e8' in z) { if (o.conta) o.conta('calendario/enviou'); return enviar('ano', A, 0, o); }
      if (z.v8) return vira(+z.v8);
      if ('s8' in z) { if (o.conta) o.conta('calendario/enviou-mes'); return enviar('mes', E.y, E.m, o); }
      if (z.p8) { if (troca(z.p8, o)) pinta(1); return; }
      if ('a8' in z) { if (o.conta) o.conta('calendario/ano'); return telaAno(el.getRootNode(), Object.assign({}, o, { abre: abreMes, fechou: function () { pinta(0); var x = q('[data-a8]'); if (x) x.focus({ preventScroll: true }); } })); }
      if (z.d8) { toca(z.d8); var alvo = [].filter.call(el.querySelectorAll('[data-l8]'), function (l) { return doDia(z.d8).some(function (f) { return f.ini <= z.d8 && l.dataset.l8 <= z.d8 && (l.dataset.l8 >= f.ini || l.dataset.l8.slice(8) === '01'); }) || l.dataset.l8 === z.d8; })[0]; if (o.diz) o.diz(frase(z.d8, o)); if (alvo && alvo.animate && !o.calmo) alvo.animate([{ background: 'rgba(200,220,250,.16)' }, { background: 'transparent' }], { duration: 1100 }); return; }
      if (z.l8) toca(z.l8);
    };
    pinta(1);
    return { vira: vira, mes: function () { return [E.y, E.m]; } };
  }
  // o que o dia tem, numa frase
  function frase(d, o) {
    var f = PS.filter(function (p) { return !(p === 'CN' && !F.temChina(+d.slice(0, 4))) && !F.util(d, p); }), j = (o.juros || {})[d], t = SEM[sem(d)] + ', ' + +d.slice(8) + '/' + d.slice(5, 7) + ': ', nm = [];
    doDia(d).forEach(function (x) { var n = x.nome === 'Confraternização Universal' ? 'Ano-Novo' : x.nome; if (nm.indexOf(n) < 0) nm.push(n); });
    if (j) return t + 'decisão de juros, ' + j.map(function (p) { return BC[p] + ' (' + NOME[p] + ')'; }).join(' e ') + '.';
    if (nm.length) return t + nm.join(' e ') + (f.length === PS.length ? ', os quatro parados.' : ', ' + (f.map(function (p) { return NOME[p]; }).join(' e ') + (f.length > 1 || f[0] === 'US' ? ' parados.' : f[0] === 'CN' || f[0] === 'EU' ? ' parada.' : ' parado.')));
    if (fds(d)) return t + (f.length < PS.length ? 'China trabalha para compensar.' : 'fim de semana.'); return t + 'dia útil nos quatro lugares.';
  }

  // ---------- o ano inteiro numa tela ----------
  function fundo(fs) { var c = fs.map(function (f) { return COR[f.pais]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), n = c.length; return n === 1 ? c[0] : 'linear-gradient(115deg,' + c.map(function (x, i) { return x + ' ' + (i * 100 / n) + '% ' + ((i + 1) * 100 / n) + '%'; }).join(',') + ')'; }
  function datasDe(p, y, o) { return Object.keys(o.juros).sort().filter(function (d) { return +d.slice(0, 4) === y && o.juros[d].indexOf(p) >= 0; }).map(function (d) { return d.slice(8) + '/' + d.slice(5, 7); }).join(', '); }
  function mini(y, m, o) {
    var s = '', v = sem(iso(y, m, 1)); for (var d = 1; d <= dias(y, m); d++) { var x = iso(y, m, d), fs = vistos(x), js = jurosDe(x, o), c = (fds(x) ? 'f ' : '') + (fs.length ? 'h ' : '') + (js.length ? 'j ' : '') + (x === o.hoje ? 't' : ''); s += '<i' + (c ? ' class="' + c.trim() + '"' : '') + (fs.length ? ' style="background:' + fundo(fs) + '"' : '') + '>' + d + '</i>'; }
    return '<button class="mm8" data-m8="' + m + '"><span>' + MES[m].slice(0, 3) + '<em>' + uteisDe(y, m, marcados(PS)[0] || 'BR') + ' úteis</em></span><div class="mg8">' + (v ? '<i style="grid-column:span ' + v + '"></i>' : '') + s + '</div></button>';
  }
  function telaAno(r, o) {
    var y = ano(o.hoje), T = document.createElement('div'); T.className = 'an8'; T.setAttribute('role', 'dialog'); T.setAttribute('aria-modal', 'true'); T.setAttribute('aria-label', 'Calendário de ' + y);
    function pinta() {
      var q = marcados(PS)[0] || 'BR', s = ''; for (var m = 0; m < 12; m++) s += mini(y, m, o);
      var L = F.entre(iso(y, 0, 1), iso(y, 11, 31), 1).filter(function (f) { return ve(f.pais); });
      T.innerHTML = '<div><div class="tp8"><h1>Calendário do câmbio<small>' + y + '</small></h1><button data-e8 aria-label="Compartilhar o calendário">' + ENV + '</button><button data-x8 aria-label="Fechar"><svg width="15" height="15" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" aria-hidden="true"><path d="M2.500 2.500l7 7M9.500 2.500l-7 7"/></svg></button></div>' + chips() + LEG + '<div class="ms8">' + s + '</div>'
        + (!marcados(PS).length ? '' : '<h2>Feriados</h2>' + junta(L).map(function (u) { var l = linhaDe(u); return '<div class="ln8">' + data8(u.ini, l.fim, '', fundo(u.fs)) + '<div>' + l.t + '<small>' + l.ps.map(function (p) { return band(p, 15); }).join('') + (l.s.charAt(0).toUpperCase() + l.s.slice(1)) + '</small></div><em>' + MES[+u.ini.slice(5, 7) - 1].toLowerCase() + '</em></div>'; }).join(''))
        + (!marcados(['BR', 'US', 'EU']).length ? '' : '<h2>Decisões de juros</h2>' + ['BR', 'US', 'EU'].filter(ve).map(function (p) { return '<div class="jl8">' + band(p, 26) + '<div><b>' + BC[p] + ', ' + NOME[p] + (o.taxas[p] ? '. Hoje em ' + o.taxas[p] : '') + '</b>' + datasDe(p, y, o) + '</div></div>'; }).join(''))
        + '<div class="ut8"><p><span>Dias úteis no ano</span>' + PS.map(function (p) { return '<span>' + NOME[p] + ' <b>' + uteisDe(y, null, p) + '</b></span>'; }).join('') + '</p><p>Em cada mês, os dias úteis ' + { BR: 'do Brasil', US: 'dos EUA', CN: 'da China', EU: 'da Europa' }[q] + '.</p></div>'
        + '<div class="di">Brasil: dias sem expediente bancário. EUA: calendário do Federal Reserve. China: calendário oficial, com os fins de semana em que ela trabalha para compensar. Europa: dias em que o sistema de pagamentos do Banco Central Europeu fecha. Conteúdo informativo.</div></div>';
    }
    function fecha() { document.removeEventListener('keydown', tecla, true); if (o.fechou) o.fechou(); if (o.calmo || !T.animate) return T.remove(); T.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 200, fill: 'both' }).onfinish = function () { T.remove(); }; }
    function tecla(e) { if (e.key === 'Escape') { e.stopPropagation(); fecha(); } }
    T.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var z = b.dataset;
      if (z.p8) { if (!troca(z.p8, o)) return; var s = T.scrollTop; pinta(); T.scrollTop = s; }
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
    o = Object.assign({ juros: {}, taxas: {}, hoje: '0' }, o || {}); var guarda = E.fora; E.fora = {}; // a imagem leva sempre todos os lugares
    var it = tipo === 'mes' ? itens(y, m, Object.assign({}, o, { hoje: '0' })) : null, ju = o.juros; E.fora = guarda;
    return Promise.all(TODOS.map(function (p) { return svgImg(band(p, 96, 1)); }).concat(img(o.marca || 'imagens/agora/marca-mesa.png'), spotDorme(), document.fonts ? Promise.all(['500 30px ManropeV', '700 30px ManropeV'].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : 0)).then(function (R) {
      var c = document.createElement('canvas'), W = c.width = 1080, X = 68, x = c.getContext('2d'), B = {}; c.height = 1920; TODOS.forEach(function (p, i) { B[p] = R[i]; });
      var g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#101B30'); g.addColorStop(1, '#060A13'); x.fillStyle = g; x.fillRect(0, 0, W, 1920);
      function T(t, a, b, tam, cor, peso, al) { x.font = (peso || 500) + ' ' + tam + 'px ManropeV,Manrope,system-ui,sans-serif'; x.fillStyle = cor; x.textAlign = al || 'left'; x.fillText(t, a, b); return x.measureText(t).width; }
      function caixa(a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
      function cheio(ps, a, b, w, h, r) { x.save(); caixa(a, b, w, h, r); x.clip(); ps.forEach(function (p, i) { x.fillStyle = COR[p]; x.fillRect(a + i * w / ps.length, b, w / ps.length + 1, h); }); x.restore(); }
      function risco(a, b, w, h, r, l) { x.strokeStyle = AZ; x.lineWidth = l; caixa(a + l / 2, b + l / 2, w - l, h - l, r); x.stroke(); }
      function dePais(fs) { return fs.map(function (f) { return f.pais; }).filter(function (p, i, l) { return l.indexOf(p) === i; }); }
      // 28/12 (Diego): a marca no alto à esquerda, o nome do calendário e o mês; embaixo, só o @
      if (R[4]) x.drawImage(R[4], X, 250, 92 * R[4].width / R[4].height, 92); if (R[5]) x.drawImage(R[5], W - X - 112, 232, 112, 112 * R[5].height / R[5].width);
      T('Calendário do câmbio', X, 436, 82, '#F3F6FB', 600); T(tipo === 'mes' ? MES[m] + ' de ' + y : String(y), X, 500, 48, '#A9C9EA');
      T(tipo === 'mes' ? uteisDe(y, m, 'BR') + ' dias úteis no Brasil' : uteisDe(y, null, 'BR') + ' dias úteis no Brasil', W - X, 498, 30, '#A3AFC0', 500, 'right');
      // a legenda diz o que é cada cor antes dos meses
      var lx = X; PS.forEach(function (p) { cheio([p], lx, 542, 40, 40, 12); lx += 54 + T(NOME[p], lx + 54, 573, 30, '#F3F6FB') + 26; }); risco(lx, 542, 40, 40, 12, 3); T('%', lx + 20, 571, 22, '#A9C9EA', 700, 'center'); T('Decisão de juros', lx + 54, 573, 30, '#F3F6FB');
      var k, a, b, v, d, z, fs, js, q, f, ps;
      if (tipo === 'mes') {
        var cw = (W - 2 * X) / 7, ch = 96, Y = 672; S1.forEach(function (t, i) { T(t, X + cw * (i + .5), 640, 26, '#8E9BB0', 500, 'center'); }); v = sem(iso(y, m, 1));
        for (d = 1; d <= dias(y, m); d++) { z = iso(y, m, d); fs = doDia(z); js = ju[z] || []; q = v + d - 1; a = X + (q % 7) * cw + 5; b = Y + Math.floor(q / 7) * ch; ps = dePais(fs); if (ps.length) cheio(ps, a, b, cw - 10, ch - 10, 20); if (js.length) risco(a, b, cw - 10, ch - 10, 20, 4);
          var bs = ps.concat(js), n = bs.length, t = 26, lar = n * (t + 4) - 4 + (js.length ? 26 : 0), bx = a + (cw - 10 - lar) / 2; T(String(d), a + (cw - 10) / 2, b + (n ? 44 : 56), 36, n ? '#fff' : fds(z) ? '#66748B' : '#CFD9E8', n ? 700 : 500, 'center');
          ps.forEach(function (p) { x.drawImage(B[p], bx, b + 53, t, t); bx += t + 4; }); if (js.length) { T('%', bx, b + 75, 24, '#A9C9EA', 700); bx += 26; js.forEach(function (p) { x.drawImage(B[p], bx, b + 53, t, t); bx += t + 4; }); } }
        // uma linha por data: o nome e as bandeiras; os dias em que a China compensa ficam só no app
        var L = it.fe.filter(function (l) { return doDia(l.d).length; }).map(function (l) { return { d: l.d, t: l.t, p: dePais(doDia(l.d)) }; });
        Object.keys(ju).filter(function (z) { return z.slice(0, 7) === iso(y, m, 1).slice(0, 7); }).forEach(function (z) { var q = ju[z]; L.push({ d: z, t: 'Juros: ' + q.map(function (p) { return BC[p]; }).join(' e '), p: q, j: 1 }); });
        L.sort(function (p, q) { return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; });
        var y0 = Y + Math.ceil((v + dias(y, m)) / 7) * ch + 30, h = Math.min(74, (1612 - y0) / Math.max(1, L.length)); L.forEach(function (l, i) { var yy = y0 + i * h, al = Math.min(56, h - 10), bx = W - X; if (l.j) risco(X, yy, 78, al, 16, 3); else cheio(l.p, X, yy, 78, al, 16); T(String(+l.d.slice(8)), X + 39, yy + al / 2 + 12, 34, '#fff', 700, 'center'); T(l.t, X + 104, yy + al / 2 + 12, 33, '#F3F6FB', 500); l.p.slice().reverse().forEach(function (p) { bx -= 36; x.drawImage(B[p], bx, yy + al / 2 - 18, 36, 36); bx -= 8; }); });
      } else {
        var gx = 46, mw = (W - 2 * X - 2 * gx) / 3, cx = mw / 7, rh = 33, Y0 = 632, MH = 252;
        for (k = 0; k < 12; k++) {
          a = X + (k % 3) * (mw + gx); b = Y0 + Math.floor(k / 3) * MH; v = sem(iso(y, k, 1)); T(MES[k], a + 4, b + 22, 29, '#F3F6FB', 600);
          for (d = 1; d <= dias(y, k); d++) { z = iso(y, k, d); fs = doDia(z); js = ju[z] || []; q = v + d - 1; var px = a + (q % 7) * cx + 1.5, py = b + 38 + Math.floor(q / 7) * rh; f = fds(z); ps = dePais(fs); if (ps.length) cheio(ps, px, py, cx - 3, rh - 3, 9); if (js.length) risco(px, py, cx - 3, rh - 3, 9, 3); T(String(d), px + (cx - 3) / 2, py + 24, 22, ps.length || js.length ? '#fff' : f ? '#5C6A80' : '#B9C5D6', ps.length || js.length ? 700 : 500, 'center'); }
        }
      }
      T('@mesadecambio_', W / 2, 1668, 28, '#F3F6FB', 500, 'center');
      return c;
    });
  }
  function enviar(tipo, y, m, o) {
    return imagem(tipo, y, m, o).then(function (c) { return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); }).then(function (b) {
      var f = new File([b], 'calendario-cambio-' + y + (tipo === 'mes' ? '-' + dd(m + 1) : '') + '.png', { type: 'image/png' }), t = 'Calendário do câmbio: feriados no Brasil, nos EUA e na China e decisões de juros de ' + (tipo === 'mes' ? MES[m].toLowerCase() + ' de ' : '') + y + '. Está no app Spot: https://app.mesadecambio.com.br/baixar';
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], text: t }).catch(function () {});
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  }
  raizJ.SpotCalendario = { folha: folha, ano: telaAno, imagem: imagem, enviar: enviar, frase: frase, estado: E, zera: function () { E.y = 0; E.fora = {}; E.v = 'mes'; E.s = null; }, marcas: marcas, sobraTela: sobraTela };
})(typeof window !== 'undefined' ? window : globalThis);
