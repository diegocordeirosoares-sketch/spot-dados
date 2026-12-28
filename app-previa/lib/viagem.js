/* Plano de quem vai viajar (28/12/2026, pedido do Diego: "deixar mais visual, lúdico e interativo").
 * Três peças que se mexem: o bilhete (quanto, quando e quanto dá por dia), a compra em etapas (arrasta de 1 a 6 vezes, arranca a folhinha
 * de cada compra e o avião anda) e o passaporte (a checklist vira carimbo). Tudo é marcação da própria pessoa: o app não compra nada.
 * SpotViagem.monta(el, o): ver a montagem do objeto o em agora-nova.js (plano da viagem). SpotViagem.faixa(pts, janela, n) faz a conta do ano. */
(function (raizJ) {
  'use strict';
  var F = raizJ.SpotFeriados, M3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], S3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function soma(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function entre(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  function util(d) { return F.util(d, 'BR') && F.util(d, 'US'); }
  function mil(v) { return Math.round(v).toLocaleString('pt-BR'); }
  function br(d) { return d.slice(8) + '/' + d.slice(5, 7); }

  // datas das compras que faltam: espalhadas de hoje até 3 dias úteis antes da viagem, só em dia de banco aberto aqui e nos EUA
  function datas(hoje, venc, n) {
    var fim = venc, k = 3, out = [], T, i, d; while (k && fim > hoje) { fim = soma(fim, -1); if (util(fim)) k--; }
    T = Math.max(0, entre(hoje, fim));
    for (i = 0; i < n; i++) { d = soma(hoje, Math.round((i + .5) * T / n)); while (!util(d) || out.indexOf(d) >= 0) { d = soma(d, 1); } out.push(d); }
    return out.sort();
  }
  // no último ano, em janelas do tamanho do prazo da pessoa: a distância entre comprar cada parte no melhor e no pior dia dela
  function faixa(pts, janela, n) {
    var J = Math.max(n, Math.min(janela, Math.floor(pts.length / 2))), tot = 0, q = 0, s, i, j; if (pts.length < 40 || J < n) return null;
    for (s = 0; s + J <= pts.length; s += 2) { var x = 0; for (i = 0; i < n; i++) { var a = 1e9, b = 0; for (j = s + Math.floor(i * J / n); j < s + Math.floor((i + 1) * J / n); j++) { a = Math.min(a, pts[j]); b = Math.max(b, pts[j]); } x += b - a; } tot += x / n; q++; }
    return tot / q;
  }

  var I = function (p) { return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var AV = '<path d="M21.500 12c0-.9-1.200-1.500-2.600-1.500h-4.600L9.200 3.500H7.300l2.500 7H5.500L3.700 8.300H2.300L3.500 12l-1.200 3.700h1.400l1.800-2.200h4.300l-2.500 7h1.900l5.100-7h4.600c1.400 0 2.600-.6 2.600-1.500Z"/>';
  var IC = {
    passaporte: '<rect x="5" y="3" width="14" height="18" rx="2.500"/><circle cx="12" cy="10.500" r="3.500"/><path d="M8.500 10.500h7M12 7c-1.600 2.200-1.600 4.800 0 7 1.600-2.200 1.600-4.800 0-7M9 17.500h6"/>', quanto: '<path d="M4 7.500A2.500 2.500 0 0 1 6.500 5H17v3M4 7.500V17a2.500 2.500 0 0 0 2.500 2.500H20V8H4.500M16 13.700h.1"/>',
    etapas: '<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5ZM10 20.500c1 .9 3 .9 4 0"/>', iof: '<rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M8.500 7.500h7M8.500 12h.1M12 12h.1M15.500 12h.1M8.500 16h.1M12 16h.1M15.500 16h.1"/>',
    carregar: '<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18M6.500 14.500h4"/>', banco: '<path d="M4 9.500 12 4l8 5.500ZM6 12.500V17M10 12.500V17M14 12.500V17M18 12.500V17M4 20h16"/>', embarque: '<rect x="5.500" y="8" width="13" height="12" rx="2.500"/><path d="M9.500 8V4h5v4M9.500 11.500v5M14.500 11.500v5M8 20v1.200M16 20v1.200"/>',
    especie: '<rect x="2.500" y="7" width="19" height="10.500" rx="2"/><circle cx="12" cy="12.200" r="2.600"/><path d="M6 12.200h.1M18 12.200h.1"/>', bloqueio: '<path d="M8.500 4 6 4.500C4 6 5 11 9 15s9 5 10.500 3l.5-2.500-4-2-1.800 1.500c-2-.8-3.800-2.600-4.700-4.700L11 8Z"/>', aeroporto: AV,
    moeda: '<rect x="6" y="3" width="12" height="18" rx="2.500"/><path d="M9 6.500h6v3.500H9zM9.500 13.500h.1M12 13.500h.1M14.500 13.500h.1M9.500 17h.1M12 17h.1M14.500 17h.1"/>', compr: '<path d="M6 3.500h12V21l-2-1.500L14 21l-2-1.500L10 21l-2-1.500L6 21ZM9 8h6M9 12h6"/>'
  };
  var CK = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 8.400 2.600 2.600L12 5.600"/></svg>';

  var CSS = '.vg7{-webkit-user-select:none;user-select:none}.vg7 button{font-family:inherit}'
    // bilhete
    + '.bi7{position:relative;margin-top:26px;filter:drop-shadow(0 18px 26px rgba(0,0,0,.45))}.bi7>div{position:relative;background:#16233A}'
    + '.bc7{border-radius:24px 24px 0 0;overflow:hidden;-webkit-mask:radial-gradient(circle 11px at 0 100%,#0000 97%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 11px at 100% 100%,#0000 97%,#000) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 100%,#0000 97%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 11px at 100% 100%,#0000 97%,#000) 100% 0/51% 100% no-repeat}'
    + '.bd7{border-radius:0 0 24px 24px;-webkit-mask:radial-gradient(circle 11px at 0 0,#0000 97%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 11px at 100% 0,#0000 97%,#000) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 0,#0000 97%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 11px at 100% 0,#0000 97%,#000) 100% 0/51% 100% no-repeat;padding:15px 18px 16px;display:flex;align-items:center;gap:12px}.bd7:before{content:"";position:absolute;left:20px;right:20px;top:-1px;border-top:2px dashed rgba(200,220,250,.28)}'
    + '.ft7{display:block;position:relative;width:100%;height:206px;text-align:left;color:var(--t);background:#16233A center 30%/cover no-repeat}.ft7:after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(22,35,58,.12),rgba(22,35,58,.2) 35%,#16233A 96%)}.ft7>span{position:absolute;z-index:1;left:18px;right:18px}.ft7 .pn9{bottom:34px;text-shadow:0 2px 14px rgba(10,16,30,.7)}.ft7 .pd9{bottom:6px;color:#C9D4E4}'
    + '.ro7{padding:12px 18px 0}.tr7{position:relative;height:30px;margin:0 10px}.tr7:before,.tr7 i{content:"";position:absolute;left:0;top:14px;height:2px}.tr7:before{right:0;background:repeating-linear-gradient(90deg,rgba(200,220,250,.34) 0 5px,transparent 5px 11px)}.tr7 i{width:100%;background:#6FA8DC;transform-origin:0 50%;transform:scaleX(var(--v));transition:transform .9s cubic-bezier(.4,0,.2,1)}.tr7 em{position:absolute;top:9px;width:12px;height:12px;border-radius:50%;background:#16233A;box-shadow:inset 0 0 0 2px #6FA8DC}.tr7 em:first-of-type{left:-6px}.tr7 em:last-of-type{right:-6px}'
    + '.tr7 b{position:absolute;left:0;top:0;width:100%;transform:translateX(calc(var(--v)*100%));transition:transform .9s cubic-bezier(.4,0,.2,1);pointer-events:none}.tr7 b svg{display:block;width:30px;height:30px;margin-left:-15px;fill:#F3F6FB;stroke:#16233A;stroke-width:1.500;paint-order:stroke}.pt7{display:flex;justify-content:space-between;font-size:13px;line-height:17px;color:var(--c)}'
    + '.va7{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:14px 18px 20px}.va7 small,.bd7 small{display:block;font-size:13px;line-height:17px;color:var(--c)}.va7 b{display:block;font-size:22px;line-height:28px;font-weight:550;letter-spacing:-.03em;white-space:nowrap}'
    + '.bd7>div{flex:1;min-width:0}.bd7 b{font-size:22px;line-height:28px;font-weight:550;letter-spacing:-.03em;white-space:nowrap}.bd7 b+span{display:block;font-size:14px;line-height:18px;color:var(--c);white-space:nowrap}.st7{display:flex;align-items:center;gap:2px;border-radius:24px;background:#0F1A2C;padding:2px}.st7 button{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:var(--t);font-size:24px;line-height:1}.st7 button:active{background:rgba(200,220,250,.12)}.st7 span{min-width:46px;text-align:center;font-size:17px;line-height:18px;font-weight:600}.st7 span small{font-size:11.500px;line-height:13px;font-weight:400}'
    + '.pc7{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;margin-top:14px;padding:9px 14px;border-radius:18px;background:var(--s1);color:var(--t);text-align:left;font-size:15px;line-height:20px;font-weight:500}.pc7 span{flex:1}.pc7 small{display:block;font-size:13.500px;line-height:18px;font-weight:400;color:var(--c)}.pc7>svg:last-child{color:var(--c)}.pc7>svg:first-child{color:#A9C9EA;flex:none}'
    // etapas
    + '.et7{margin-top:32px}.et7 h2,.pa7 h2{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0;font-size:20px;line-height:26px;font-weight:500;letter-spacing:-.01em}.et7 h2 span,.pa7 h2 span{font-size:14px;font-weight:450;color:var(--c);white-space:nowrap}.et7>p{margin:3px 0 0;font-size:15px;line-height:21px;color:var(--c)}'
    + '.rg7{position:relative;margin:12px 0 0;padding:0 2px}.rg7 input{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:0;background:none;touch-action:pan-y;cursor:grab}.rg7 input::-webkit-slider-runnable-track{height:10px;border-radius:5px;background:linear-gradient(90deg,#6FA8DC var(--g),#1A2840 var(--g))}.rg7 input::-webkit-slider-thumb{-webkit-appearance:none;width:40px;height:40px;margin-top:-15px;border-radius:50%;background:#F3F6FB url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%230B1322\' stroke-width=\'1.800\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'m9.500 8.500-3.500 3.500 3.500 3.500M14.500 8.500l3.500 3.500-3.500 3.500\'/%3E%3C/svg%3E") center/22px no-repeat;box-shadow:0 4px 12px rgba(0,0,0,.5)}.rg7 input::-moz-range-track{height:10px;border-radius:5px;background:linear-gradient(90deg,#6FA8DC var(--g),#1A2840 var(--g))}.rg7 input::-moz-range-thumb{width:40px;height:40px;border:0;border-radius:50%;background:#F3F6FB}'
    + '.nu7{display:flex;justify-content:space-between;padding:0 6px;font-size:14px;line-height:18px;color:var(--c)}.nu7 span{width:30px;text-align:center}.nu7 .on{color:var(--t);font-weight:650}'
    + '.fo7{display:flex;justify-content:center;align-items:flex-end;gap:8px;min-height:190px;margin-top:8px}.fo7 button{position:relative;flex:1 1 0;min-width:0;max-width:104px;padding:0;color:var(--t);text-align:center;display:flex;flex-direction:column;align-items:center;-webkit-tap-highlight-color:transparent}'
    + '.fl7{position:relative;width:100%;max-width:74px;border-radius:12px;background:#1A2840;box-shadow:0 3px 0 -1px #111C30,0 8px 16px -6px rgba(0,0,0,.7);overflow:hidden;transform-origin:50% 0}.fl7 u{display:block;text-decoration:none;font-size:12px;line-height:19px;font-weight:600;background:#33486E;color:#DCE7F6}.fl7 b{display:block;font-size:25px;line-height:30px;font-weight:600;letter-spacing:-.03em;padding-top:3px}.fl7 small{display:block;font-size:12px;line-height:14px;padding-bottom:7px;color:var(--c)}.px7 .fl7{background:#F3F6FB;color:#0B1322}.px7 .fl7 u{background:#2F6BA8;color:#fff}.px7 .fl7 small{color:#46546A}'
    + '.ok7 .fl7{background:transparent;box-shadow:inset 0 0 0 1.500px #6FA8DC;color:#A9C9EA}.ok7 .fl7 u{background:none;color:#A9C9EA}.ok7 .fl7 b{height:30px;display:grid;place-items:center}.ok7 .fl7 b svg{width:26px;height:26px}.ok7 .fl7 small{color:#A9C9EA}'
    + '.mo7{position:relative;width:100%;max-width:92px;height:var(--h);margin-top:12px}.mo7 i{position:absolute;left:0;right:0;bottom:calc(var(--k)*6px);aspect-ratio:2.380;background:url(imagens/agora/nota100.jpg) center/cover;border-radius:2px;transform:perspective(220px) rotateX(48deg) rotate(var(--r));transform-origin:50% 100%;box-shadow:0 2px 0 rgba(90,105,100,.9),0 4px 4px rgba(0,0,0,.45);filter:brightness(.62) saturate(.7);transition:filter .5s}.ok7 .mo7 i{filter:none}.px7 .mo7 i{filter:brightness(.82)}'
    + '.fo7 .q7{margin-top:7px;font-size:13px;line-height:17px;font-weight:500;color:var(--c);white-space:nowrap}.q7 small{display:block;font-size:11.500px;line-height:13px;font-weight:400}.px7 .q7,.ok7 .q7{color:var(--t)}.bt7{display:flex;align-items:center;justify-content:center;width:100%;height:48px;margin-top:14px;border-radius:24px;background:#2F6BA8;color:#fff;font-size:16px;font-weight:550}.bt7:active{transform:scale(.98)}.me7{margin:10px 0 0;font-size:14px;line-height:20px;color:var(--c);text-align:center}.me7 b{color:var(--t);font-weight:500}'
    + '.cp7{margin-top:18px;padding:16px 16px 14px;border-radius:20px;background:var(--s1)}.cp7>b{display:block;font-size:16px;line-height:21px;font-weight:500}.li7{display:grid;grid-template-columns:62px 1fr auto;align-items:center;gap:10px;margin-top:11px;font-size:14px;color:var(--c)}.li7 i{height:14px;border-radius:7px;background:#46587A;transform-origin:0 50%;transform:scaleX(var(--v));transition:transform .5s cubic-bezier(.3,1.300,.5,1)}.li7 span:last-child{min-width:68px;text-align:right;font-size:16px;font-weight:550;color:var(--t);white-space:nowrap}.li7.e i{background:#6FA8DC}.li7.e span:first-child{color:var(--t)}.cp7 p{margin:12px 0 0;font-size:13px;line-height:18px;color:var(--c)}'
    // passaporte
    + '.pa7{margin-top:34px}.pg7{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:12px -20px 0;padding:0 20px 4px;scroll-padding:0 20px;scrollbar-width:none}.pg7::-webkit-scrollbar{display:none}.pg7>section{position:relative;flex:0 0 calc(100% - 22px);scroll-snap-align:start;box-sizing:border-box;display:flex;flex-direction:column;padding:16px 14px 14px;border-radius:8px 22px 22px 8px;background:#14213A;box-shadow:inset 9px 0 12px -8px rgba(0,0,0,.6),inset 0 0 0 1px rgba(200,220,250,.09);overflow:hidden}'
    + '.pg7>section:before{content:"";position:absolute;inset:0;opacity:.5;background:repeating-radial-gradient(circle at 78% 112%,transparent 0 9px,rgba(111,168,220,.1) 9px 10px),repeating-radial-gradient(circle at 12% -20%,transparent 0 13px,rgba(200,220,250,.06) 13px 14px)}.pg7 header{position:relative;display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:17px;line-height:22px;font-weight:550;padding:0 4px}.pg7 header small{font-size:13.500px;font-weight:400;color:var(--c)}'
    + '.gc7{position:relative;flex:1;display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.gc7 button{position:relative;min-height:142px;padding:12px 10px;border-radius:16px;border:1.500px dashed rgba(200,220,250,.24);color:var(--t);text-align:left;display:flex;flex-direction:column;min-width:0}.gc7 button.l{grid-column:1/-1;min-height:112px}.gc7 button>svg{color:#A9C9EA;flex:none}.gc7 b{margin-top:8px;font-size:15px;line-height:19px;font-weight:550}.gc7 small{margin-top:3px;font-size:13px;line-height:17px;color:var(--c)}.gc7 button:active{background:rgba(200,220,250,.06)}'
    + '.gc7 .p7{border:1.500px solid #6FA8DC;background:rgba(111,168,220,.12)}.gc7 u{text-decoration:none;font-size:12.500px;line-height:16px;font-weight:600;color:#A9C9EA;margin-bottom:7px;white-space:nowrap}'
    + '.gc7 button.k{align-items:center;justify-content:center;border-color:transparent;padding:4px}.ca7{display:flex;flex-direction:column;align-items:center;justify-content:center;width:122px;height:122px;border-radius:50%;box-sizing:border-box;padding:8px;color:#9CC6EE;border:2.500px solid currentColor;outline:1px solid currentColor;outline-offset:-7px;transform:rotate(var(--r));text-align:center;mix-blend-mode:screen;opacity:.95}.ca7.q{width:134px;height:96px;border-radius:12px}.ca7.o{width:138px;height:98px;border-radius:50%}.ca7 svg{width:22px;height:22px}.ca7 b{margin:3px 0 0;font-size:13px;line-height:15px;font-weight:700;max-width:100px}.ca7 small{margin:2px 0 0;font-size:11.500px;line-height:14px;font-weight:600;color:inherit;letter-spacing:.02em}'
    + '.gc7 .n7 .ca7{animation:ca7 .42s cubic-bezier(.3,.1,.3,1) both}@keyframes ca7{0%{opacity:0;transform:rotate(calc(var(--r) - 14deg)) scale(2.300)}55%{opacity:1;transform:rotate(var(--r)) scale(.92)}100%{transform:rotate(var(--r)) scale(1)}}.dz7{display:flex;justify-content:center;gap:7px;margin-top:10px}.dz7 i{width:7px;height:7px;border-radius:4px;background:#33486E;transition:width .25s,background .25s}.dz7 .on{width:20px;background:#6FA8DC}'
    + '@media(max-width:350px){.ft7 .sm7{display:none}.et7 h2,.pa7 h2{font-size:18px}.ft7{height:186px}.va7 b,.bd7 b{font-size:19px}.fo7{gap:5px}.fl7 b{font-size:21px}.gc7{gap:8px}.gc7 button{padding:10px 8px}.ca7{width:106px;height:106px}.ca7.q,.ca7.o{width:112px;height:92px}.li7{grid-template-columns:54px 1fr auto;gap:8px}.fo7 .q7{font-size:12px;letter-spacing:-.02em}}'
    + '@media(prefers-reduced-motion:reduce){.vg7 *{animation:none!important;transition:none!important}}';

  function monta(el, o) {
    var raiz = el.getRootNode(), h = raiz.head || raiz; if (!h.querySelector('#css7')) { var s = document.createElement('style'); s.id = 'css7'; s.textContent = CSS; h.appendChild(s); }
    var E = Object.assign({ n: 4, dv: 10, ok: [], ds: [], venc: '' }, o.est || {}), pts = (o.ano || []).map(function (x) { return x.v; }), US = o.moeda !== 'BRL', $ = function (q) { return el.querySelector(q); };
    var un = function (v) { return (US ? 'USD ' : 'R$ ') + mil(v); };
    var curto = function (v) { return E.n > 4 || mil(v).length > 6 ? '<small>' + (US ? 'USD' : 'R$') + '</small>' + mil(v) : un(v); };
    function feito() { return Math.min(o.valor, E.ok.reduce(function (a, x) { return a + x.v; }, 0)); }
    function tudo() { return o.valor - feito() < 1; }
    function lim() { return Math.max(E.ok.length + (tudo() ? 0 : 1), Math.min(6, E.ok.length + o.uteis)); }
    function acerta(novo) { // as datas ficam guardadas; só se refazem quando mudam as vezes, a viagem ou quando a próxima já passou
      if (E.ok.length && tudo()) E.n = E.ok.length; else E.n = Math.max(E.ok.length + 1, Math.min(E.n, lim()));
      var f = E.n - E.ok.length; if (novo || E.venc !== o.venc || E.ds.length !== f || E.ds[0] < o.hoje) { E.ds = f > 0 ? datas(o.hoje, o.venc, f) : []; E.venc = o.venc; }
    }
    function guarda() { o.grava({ n: E.n, dv: E.dv, ok: E.ok, ds: E.ds, venc: E.venc }); }
    acerta();
    function parte() { return E.n > E.ok.length ? (o.valor - feito()) / (E.n - E.ok.length) : 0; }
    function outra(v) { return US ? 'R$ ' + mil(v * o.preco) : 'USD ' + mil(v / o.preco); }

    function bilhete() {
      return '<div class="bi7"><div class="bc7"><button class="ft7" id="plv" style="background-image:url(' + o.IMG + 'obj-aeroporto.jpg)"><span class="pn9">' + o.dias + '<small>' + (o.dias === 1 ? 'dia' : 'dias') + ' até a viagem</small></span><span class="pd9"><span>' + o.quando + '</span><em>Mudar</em></span></button>'
        + '<div class="ro7"><div class="tr7"><i></i><em></em><em></em><b><svg viewBox="0 0 24 24" aria-hidden="true">' + AV + '</svg></b></div><div class="pt7"><span id="pt7"></span><span>' + br(o.venc) + '</span></div></div>'
        + '<div class="va7"><div><small>Para levar</small><b>' + un(o.valor) + '</b></div><div><small>' + (US ? 'Custa hoje' : 'Compra hoje') + '</small><b id="cu7">' + outra(o.valor) + '</b></div></div></div>'
        + '<div class="bd7"><div><small>Dá por dia</small><b id="pd7"></b><span id="pr7"></span></div><div class="st7" style="flex:none" role="group" aria-label="Dias de viagem"><button data-dv="-1" aria-label="Um dia a menos">−</button><span id="dv7"></span><button data-dv="1" aria-label="Um dia a mais">+</button></div></div></div>'
        + (o.ate ? '<button class="pc7" data-cal>' + I('<rect x="4" y="5" width="16" height="15.500" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>') + '<span>' + o.ate + '<small>Ver no calendário</small></span>' + o.IR + '</button>' : '');
    }
    function dia() { var v = o.valor / E.dv; $('#pd7').textContent = un(v); $('#pr7').textContent = outra(v); $('#dv7').innerHTML = E.dv + '<small>' + (E.dv === 1 ? 'dia' : 'dias') + '</small>'; $('[data-dv="-1"]').disabled = E.dv <= 1; }
    function rota() { var v = feito() / o.valor; $('.tr7').style.setProperty('--v', v); $('#pt7').textContent = v ? Math.round(v * 100) + '% dos dólares na mão' : 'Hoje'; }

    function etapas() {
      if (o.uteis < 2 && !E.ok.length) return '';
      return '<section class="et7"><h2>Comprar em etapas<span id="vz7"></span></h2><p>Arraste e veja como fica em mais vezes.</p><div class="rg7"><input type="range" min="1" max="6" step="1" id="rg7" aria-label="Em quantas vezes comprar"></div><div class="nu7" aria-hidden="true">' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<span>' + i + '</span>'; }).join('') + '</div><div class="fo7" id="fo7"></div><div id="ac7"></div><div class="cp7" id="cp7"></div></section>';
    }
    function pilha(q) { var s = '', k; for (k = 0; k < q; k++) s += '<i style="--k:' + k + ';--r:' + ((k * 37 % 7) - 3) * .9 + 'deg"></i>'; return '<span class="mo7" style="--h:' + (34 + q * 6) + 'px" aria-hidden="true">' + s + '</span>'; }
    function folhas(anima) {
      var c = $('#fo7'); if (!c) return; var p = parte(), q = Math.max(2, Math.min(9, Math.round(15 / E.n))), n = E.ok.length;
      c.innerHTML = E.ok.map(function (x, i) { return '<button class="ok7" data-ok="' + i + '" aria-label="Compra ' + (i + 1) + ', feita em ' + br(x.em) + ', ' + un(x.v) + '. Desmarcar"><span class="fl7"><u>' + br(x.em) + '</u><b>' + CK + '</b><small>feita</small></span>' + pilha(q) + '<span class="q7">' + curto(x.v) + '</span></button>'; }).join('')
        + E.ds.map(function (d, i) { return '<button class="' + (i ? '' : 'px7') + '" data-et="' + i + '" aria-label="Compra ' + (n + i + 1) + ', ' + br(d) + ', ' + un(p) + '"><span class="fl7"><u>' + M3[+d.slice(5, 7) - 1] + '</u><b>' + +d.slice(8) + '</b><small>' + S3[new Date(d + 'T12:00:00Z').getUTCDay()] + '</small></span>' + pilha(q) + '<span class="q7">' + curto(p) + '</span></button>'; }).join('');
      var r = $('#rg7'); r.value = E.n; r.style.setProperty('--g', 'calc(20px + (100% - 40px)*' + (E.n - 1) / 5 + ')'); r.setAttribute('aria-valuetext', E.n + (E.n === 1 ? ' vez' : ' vezes')); $('#vz7').textContent = E.n + (E.n === 1 ? ' vez' : ' vezes'); [].forEach.call(el.querySelectorAll('.nu7 span'), function (x, i) { x.className = i + 1 === E.n ? 'on' : ''; });
      var med = n ? E.ok.reduce(function (a, x) { return a + x.v * (US ? x.t : 1); }, 0) / E.ok.reduce(function (a, x) { return a + (US ? x.v : x.v / x.t); }, 0) : 0;
      $('#ac7').innerHTML = (E.ds.length ? '<button class="bt7" data-fiz>Já comprei a ' + (n + 1) + 'ª parte</button>' : '<p class="me7"><b>Tudo comprado.</b> Agora é cuidar do passaporte.</p>') + (n ? '<p class="me7">Dólar médio nos dias em que você marcou: <b>' + o.n3(med) + '</b></p>' : '');
      compara(); if (anima && !o.calmo && c.animate) [].forEach.call(c.children, function (b, i) { b.firstChild.animate([{ transform: 'translateY(-14px) rotate(' + (i % 2 ? 5 : -5) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: i * 35, easing: 'cubic-bezier(.25,1.500,.45,1)', fill: 'backwards' }); [].forEach.call(b.querySelectorAll('.mo7 i'), function (m, k) { m.animate([{ translate: '0 -60px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 260, delay: 60 + i * 35 + k * 28, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }); }); });
    }
    var F1; function compara() {
      var c = $('#cp7'), dolar = US ? o.valor : o.valor / o.preco, a = F1 = F1 || faixa(pts, o.uteis, 1), b = faixa(pts, o.uteis, E.n); if (!a || !b) { c.hidden = true; return; }
      var li = function (n, v, e) { return '<div class="li7' + (e ? ' e' : '') + '"><span>' + n + (n === 1 ? ' vez' : ' vezes') + '</span><i style="--v:' + v / a + '"></i><span>R$ ' + mil(Math.round(v * dolar / 10) * 10) + '</span></div>'; };
      if (!c.firstChild) c.innerHTML = '<b>Quanto o dia da compra pesou no último ano</b><div id="l1"></div><div id="l2"></div><p>É a diferença entre comprar no melhor e no pior dia, em períodos como o seu, pela taxa oficial do Banco Central (PTAX). Mostra o que já aconteceu, não é previsão.</p>';
      $('#l1').innerHTML = li(1, a, E.n === 1); var l2 = $('#l2'); if (!l2.firstChild) l2.innerHTML = li(E.n, b, 1); else { var t = document.createElement('div'); t.innerHTML = li(E.n, b, 1); l2.firstChild.children[0].textContent = t.firstChild.children[0].textContent; l2.firstChild.children[2].textContent = t.firstChild.children[2].textContent; l2.firstChild.children[1].style.setProperty('--v', b / a); } l2.hidden = E.n === 1;
    }

    // ---------- passaporte ----------
    var novo = null, FM = ['', ' q', ' o'];
    function paginas() {
      var P = o.fases(), px = (o.itens().filter(function (x) { return !x.ok; })[0] || {}).k; return P.map(function (f) { var L = f.itens, n = L.filter(function (i) { return i.ok; }).length;
        return '<section aria-label="' + f.nome + '"><header>' + f.nome + '<small>' + f.quando + '</small></header><div class="gc7">' + L.map(function (i, j) { var x = i.t.split('|'), g = L.length < 3 || L.length % 2 && j === L.length - 1 ? ' l' : '', z = o.ordem(i.k);
          return i.ok ? '<button class="k' + g + (novo === i.k ? ' n7' : '') + '" data-ck="' + i.k + '" role="checkbox" aria-checked="true" aria-label="' + x[0] + ', feito"><span class="ca7' + FM[z % 3] + '" style="--r:' + [-9, 6, -5, 8, -7][z % 5] + 'deg">' + I(IC[i.k] || IC.compr) + '<b>' + x[0] + '</b><small>feito</small></span></button>'
            : '<button class="' + (g + (i.k === px ? ' p7' : '')).trim() + '" data-ck="' + i.k + '" role="checkbox" aria-checked="false">' + (i.k === px ? '<u>Próximo passo</u>' : '') + I(IC[i.k] || IC.compr) + '<b>' + x[0] + '</b><small>' + x[1] + '</small></button>'; }).join('') + '</div></section>'; }).join('');
    }
    function pontos() { var g = $('.pg7'), w = g.firstChild ? g.firstChild.offsetWidth + 12 : 1, i = Math.min(g.children.length - 1, Math.round(g.scrollLeft / w)); if (g.scrollLeft + g.clientWidth >= g.scrollWidth - 4) i = g.children.length - 1; [].forEach.call(el.querySelectorAll('.dz7 i'), function (d, j) { d.className = i === j ? 'on' : ''; }); }
    function vaiPg(i, suave) { var g = $('.pg7'), s = g.children[i]; if (s) g.scrollTo({ left: s.offsetLeft - g.firstChild.offsetLeft, behavior: suave && !o.calmo ? 'smooth' : 'auto' }); }
    function vez() { var P = o.fases(), i = P.findIndex(function (f) { return f.itens.some(function (x) { return !x.ok; }); }); return i < 0 ? 0 : i; }
    function passa() { var g = $('.pg7'), s = g.scrollLeft, n = o.itens(); g.innerHTML = paginas(); g.scrollLeft = s; $('#np7').textContent = n.filter(function (x) { return x.ok; }).length + ' de ' + n.length + ' carimbos'; novo = null; }

    el.innerHTML = '<div class="co9 vg7 e7">' + bilhete() + '</div><div class="co9 vg7 d7">' + etapas() + '<section class="pa7"><h2>Passaporte da viagem<span id="np7"></span></h2><div class="pg7"></div><div class="dz7" aria-hidden="true">' + o.fases().map(function () { return '<i></i>'; }).join('') + '</div></section></div>';
    dia(); rota(); folhas(0); passa(); requestAnimationFrame(function () { if (!$('.pg7')) return; vaiPg(vez()); pontos(); }); $('.pg7').addEventListener('scroll', pontos, { passive: true });
    if ($('#rg7')) $('#rg7').oninput = function (e) { var v = Math.max(E.ok.length + (tudo() ? 0 : 1), Math.min(+e.target.value, lim())); if (v === E.n) { e.target.value = v; return; } E.n = v; acerta(1); folhas(1); guarda(); };
    var ocupado = 0;
    function compra() {
      if (ocupado || !E.ds.length) return; var b = $('.px7'), f = b && b.querySelector('.fl7');
      var fim = function () { ocupado = 0; E.ok.push({ v: parte(), t: o.preco, em: o.hoje }); E.ds.shift(); acerta(); guarda(); folhas(0); rota(); if (o.conta) o.conta('viagem/comprou'); o.diz(tudo() ? 'Todos os dólares da viagem na mão.' : 'Marcado. Próxima em ' + br(E.ds[0]) + '.'); };
      if (o.calmo || !f || !f.animate) return fim(); ocupado = 1; // arranca a folhinha
      f.animate([{ transform: 'none', opacity: 1 }, { transform: 'rotate(-7deg) translate(-3px,2px)', opacity: 1, offset: .25 }, { transform: 'translate(38px,120px) rotate(34deg)', opacity: 0 }], { duration: 460, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' }); setTimeout(fim, 450);
    }
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b || !el.contains(b)) return; var z = b.dataset;
      if (b.id === 'plv') return o.mudar(b); if ('cal' in z) return o.calendario();
      if (z.dv) { E.dv = Math.max(1, Math.min(365, E.dv + +z.dv)); dia(); guarda(); return; }
      if ('fiz' in z || z.et === '0') return compra();
      if (z.et) return o.diz('Sugestão: ' + br(E.ds[+z.et]) + ', ' + un(parte()) + '.');
      if (z.ok != null && z.ok !== '') { E.ok.splice(+z.ok, 1); acerta(1); guarda(); folhas(0); rota(); return o.diz('Compra desmarcada.'); }
      if (z.ck) { var it = o.itens().filter(function (x) { return x.k === z.ck; })[0]; if (it.a) { if (it.ok) return o.diz('Este o $pot carimba sozinho enquanto o alerta existir.'); return o.alerta(b); }
        novo = it.ok ? null : z.ck; o.marca(z.ck, !it.ok); passa(); if (!it.ok) { var f = o.fases(), i = f.findIndex(function (x) { return x.itens.some(function (y) { return y.k === z.ck; }); }); if (f[i].itens.every(function (y) { return y.ok; })) { o.diz('Página completa.'); setTimeout(function () { if ($('.pg7')) vaiPg(vez(), 1); }, 750); } } }
    };
  }
  raizJ.SpotViagem = { monta: monta, faixa: faixa, datas: datas };
})(typeof window !== 'undefined' ? window : globalThis);
