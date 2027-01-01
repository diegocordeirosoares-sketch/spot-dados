/* A entrada do visual claro (31/12/2026, aprovada pelo Diego): três toques. 1, o lado (precisar ou receber); 2, o preço do alerta,
   já sugerido; 3, o "Permitir" do iPhone. Objetivo, valor e dia ficam para depois, um convite do $pot por visita.
   Só para a primeira vez, no celular com o visual claro. Trocar de objetivo e a tela larga continuam em lib/entrada-nova.js,
   que também dá a abertura em 3D, os estilos dela e os recados da conta. */
(function (raiz) {
  'use strict';
  var CALMO = false; try { CALMO = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) {}
  var FOTOS = 'imagens/entrada/', IMG = 'imagens/agora/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n3(v) { return (v + 1e-7).toFixed(3).replace('.', ','); }
  function mil3(v) { return Math.round(v * 1000) / 1000; }
  // o preço sugerido termina em zero ou cinco, como a pessoa falaria: 5,600, e não 5,603
  function redondo(v) { return Math.round(v * 200) / 200; }
  var CSS = [
    '.e4{--tx:#0B1F3B;--ap:#5A5F69;--bo:#F6F1E6;--ca:#FFFDF8;--sf:#EDE5D5;--de:#2F5D8C;--ct:#123A63;--am:#F9D34A;--fio:rgba(11,31,59,.13);--abre-fundo:linear-gradient(#0B1F3B,#123A63);background:var(--bo)!important;color:var(--tx)!important;color-scheme:light!important;font:450 16px/1.4 ManropeV,"Manrope E3",-apple-system,system-ui,sans-serif!important;word-spacing:0!important;font-feature-settings:"tnum"}',
    '.e4 .e4-gv{position:absolute;left:0;right:0;top:0;height:calc(env(safe-area-inset-top,0px) + 384px);background:linear-gradient(#0B1F3B,#123A63);overflow:hidden}.e4 .e4-gv svg{display:block}.e4 .e4-gv img{position:absolute;right:-48px;top:24px;width:255px;height:255px;opacity:.34;mix-blend-mode:screen;filter:grayscale(1);-webkit-mask:radial-gradient(closest-side at 54% 40%,#000 35%,transparent 100%);mask:radial-gradient(closest-side at 54% 40%,#000 35%,transparent 100%)}',
    '.e4 .e3-col{padding:env(safe-area-inset-top,0px) 20px 0;z-index:1}',
    '.e4 .e4-cab{flex:none;height:52px;display:flex;align-items:center;justify-content:space-between;color:#F0E6D3;font-size:14.5px;font-weight:600}.e4 .e4-cab img{height:30px;width:88px;object-fit:contain;object-position:left}.e4 .e4-volta{width:44px;height:44px;margin-left:-12px;display:grid;place-items:center;color:#fff}',
    '.e4 .e4-pas{flex:none;display:flex;gap:6px}.e4 .e4-pas div{flex:1;font-size:13px;line-height:18px;font-weight:550;color:rgba(255,255,255,.78)}.e4 .e4-pas i{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.25);margin-bottom:7px}.e4 .e4-pas .f i{background:#fff}.e4 .e4-pas .m i{background:linear-gradient(90deg,#fff 50%,rgba(255,255,255,.25) 50%)}.e4 .e4-pas .f,.e4 .e4-pas .m{color:#fff}.e4 .e4-pas .m{font-weight:650}',
    '.e4 .e4-meio{flex:1;min-height:0;display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;margin:0 -20px;padding:0 20px 8px}.e4 .e4-meio::-webkit-scrollbar{display:none}',
    '.e4 .e4-h{flex:none;position:relative}.e4 .e4-h h1,.e4 .e4-conv h1{font:400 44px/48px "Plex Serif Texto",Georgia,serif;letter-spacing:-.018em;word-spacing:0;color:#F6ECD9}.e4 .e4-h p{color:#E6DECF;font-size:16.5px;line-height:24px}.e4 .e4-p1 .e4-h{padding:clamp(16px,4.6vh,40px) 0 30px}.e4 .e4-p1 .e4-h p{padding:14px 112px 0 0}.e4 .e4-p2 .e4-h{padding:14px 0 16px}.e4 .e4-p2 .e4-h h1{font-size:30px;line-height:36px}.e4 .e4-p2 .e4-h p{margin-top:6px;font-size:15.5px;line-height:22px;text-wrap:balance;max-width:300px}',
    '.e4 .e4-pot{position:absolute;right:0;bottom:-10px;width:98px;z-index:3;pointer-events:none;filter:drop-shadow(0 8px 9px rgba(4,14,30,.4));animation:e4-vive 5.2s ease-in-out infinite;transform-origin:50% 90%}.e4 .e4-pot img{display:block;width:100%}@keyframes e4-vive{0%,100%{transform:none}30%{transform:translateY(-3px) rotate(-1.6deg)}65%{transform:translateY(-1px) rotate(1.6deg)}}',
    '.e4 .e4-q{flex:none;position:relative;background:var(--ca);border-radius:26px;box-shadow:0 6px 20px rgba(29,28,42,.09);padding:16px 14px 14px}.e4 .e4-q h2{font-size:18px;line-height:24px;font-weight:650;letter-spacing:-.015em;text-align:center;margin-bottom:14px}',
    '.e4 .e4-ld{display:grid;grid-template-columns:1fr 1fr;gap:10px}.e4 .e4-ld button{background:var(--sf);border-radius:20px;padding:16px 8px 15px;display:flex;flex-direction:column;align-items:center;font-size:17.5px;line-height:22px;font-weight:650;letter-spacing:-.015em;transition:transform .15s,box-shadow .15s}.e4 .e4-ld button:active,.e4 .e4-ld .on{transform:scale(.98);box-shadow:inset 0 0 0 2px var(--ct)}.e4 .e4-ld i{width:50px;height:50px;border-radius:16px;background:var(--ca);display:grid;place-items:center;margin-bottom:11px}.e4 .e4-ld small{font-size:14px;line-height:18px;font-weight:450;color:#4C5159;letter-spacing:0;margin-top:4px}.e4 .e4-ld small b{color:#007A32;font-weight:700}',
    '.e4 svg.k{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;display:block;flex:none}.e4 svg.k .d{stroke:var(--de)}.e4 svg.k .f{fill:var(--de);stroke:none}.e4 .e4-am svg.k .d{stroke:currentColor}.e4 .e4-am svg.k .f{fill:currentColor}',
    '.e4 .e4-pe{flex:none;padding:10px 0 calc(12px + env(safe-area-inset-bottom,0px))}.e4 .e4-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.e4 .e4-bt{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:52px;border-radius:26px;background:var(--ct);color:#fff;font-size:16.5px;font-weight:650;letter-spacing:-.01em}.e4 .e4-bt.sf{background:var(--sf);color:var(--tx);font-size:15.5px}.e4 .e4-bt.e4-am{background:var(--am);color:#14203A}.e4 .e4-bt.apagado{background:var(--sf);color:#6F6A5D}.e4 .e4-bt:active{transform:scale(.985)}.e4 .e4-lk{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin-top:4px;color:var(--de);font-size:15.5px;font-weight:600}',
    '.e4 .e4-gq{padding:15px 16px 16px;flex:1 1 372px;max-height:430px;min-height:290px;display:flex;flex-direction:column}.e4 .e4-tp{display:flex;justify-content:space-between;align-items:flex-end}.e4 .e4-tp small{display:block;font-size:14px;line-height:19px;color:var(--ap)}.e4 .e4-tp .n,.e4 .e4-tp input{display:block;font-size:42px;line-height:47px;font-weight:600;letter-spacing:-.035em;color:var(--tx)}.e4 .e4-tp .n{cursor:pointer;text-align:left}.e4 .e4-tp input{all:unset;width:170px;font-size:42px;line-height:47px;font-weight:600;letter-spacing:-.035em;box-shadow:0 2px 0 var(--ct);user-select:text;-webkit-user-select:text}.e4 .e4-tp div+div{text-align:right;padding-bottom:4px}.e4 .e4-tp div+div b{font-size:18px;line-height:22px;font-weight:650}',
    '.e4 .e4-g{flex:1 1 120px;min-height:104px;position:relative;margin:8px 0 12px;touch-action:none;cursor:ns-resize}.e4 .e4-g svg{position:absolute;inset:0;overflow:visible}.e4 .e4-er{min-height:19px;margin:-6px 0 6px;font-size:14px;line-height:19px;color:#D0142B}.e4 .e4-er:empty{display:none}',
    '.e4 .e4-ch{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.e4 .e4-ch button{height:54px;border-radius:18px;background:var(--sf);font-size:16px;line-height:20px;font-weight:650;letter-spacing:-.02em;display:flex;flex-direction:column;align-items:center;justify-content:center}.e4 .e4-ch small{font-size:12.5px;line-height:15px;font-weight:500;letter-spacing:0;color:#4C5159}.e4 .e4-ch .on{background:var(--am);color:#14203A}.e4 .e4-ch .on small{color:#14203A}.e4 .e4-nt{flex:none;text-align:center;font-size:14.5px;line-height:20px;color:var(--ap);margin-top:14px}',
    '.e4 .e4-conv{text-align:center;padding-top:clamp(14px,4.4vh,40px)}.e4 .e4-conv .e4-pot{position:static;margin:0 auto 18px;width:104px}.e4 .e4-conv h1{font-size:32px;line-height:38px;margin:0 0 6px}.e4 .e4-conv p{color:#E6DECF;font-size:16px;line-height:22px;margin-bottom:22px;text-wrap:balance}.e4 .e4-li{padding:6px 16px}.e4 .e4-li div{display:flex;align-items:center;gap:12px;min-height:56px;font-size:16px;font-weight:600;border-top:1px solid var(--fio)}.e4 .e4-li div:first-child{border:0}.e4 .e4-li i{width:36px;height:36px;border-radius:11px;background:var(--sf);display:grid;place-items:center;flex:none}.e4 .e4-li span{flex:1;text-align:left}.e4 .e4-li b{font-weight:600;font-size:15.5px}',
    '.e4 .e4-fo{position:absolute;inset:0;z-index:70;background:rgba(6,16,32,.56);display:flex;align-items:flex-end;justify-content:center;padding-bottom:var(--e4-tec,0px);animation:e3-ve .25s}.e4 .e4-fo>div{position:relative;width:100%;max-width:460px;max-height:calc(100% - 40px);overflow-y:auto;background:var(--ca);border-radius:34px 34px 0 0;padding:25px 20px calc(16px + env(safe-area-inset-bottom,0px));animation:e3-so .38s cubic-bezier(.2,.85,.25,1)}.e4 .e4-fo>div:before{content:"";position:absolute;top:10px;left:50%;width:38px;height:5px;margin-left:-19px;border-radius:3px;background:var(--sf)}',
    '.e4 .e4-ft{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:24px;line-height:30px;font-weight:650;letter-spacing:-.02em;margin-bottom:8px}.e4 .e4-x{width:44px;height:44px;border-radius:50%;background:var(--sf);display:grid;place-items:center;flex:none}.e4 .e4-fc p{font-size:15.5px;line-height:22px;color:var(--ap);margin-bottom:14px}.e4 .e4-fc p b{color:var(--tx);font-weight:650;overflow-wrap:anywhere}.e4 .e4-fc .e4-msg{color:#D0142B;font-size:14px;line-height:20px;margin:10px 0 0}.e4 .e4-msg:empty{display:none}.e4 .e4-fc .e4-bt{margin-top:18px}',
    '.e4 .e4-fc input:not([type=checkbox]){all:unset;box-sizing:border-box;display:block;width:100%;height:54px;border:1.5px solid rgba(11,31,59,.32);border-radius:17px;background:#fff;padding:0 16px;font-size:17px;font-weight:550;user-select:text;-webkit-user-select:text}.e4 .e4-fc input:not([type=checkbox]):focus{border-color:var(--ct);box-shadow:0 0 0 3px rgba(18,58,99,.13)}.e4 input::placeholder{color:#71757C!important;opacity:1}.e4 .e4-ac{display:flex;gap:12px;align-items:flex-start;margin-top:16px;font-size:14.5px;line-height:20px;color:var(--ap)}.e4 .e4-ac a{color:var(--de);font-weight:600;text-decoration:none}.e4 .e4-ac input{appearance:none;-webkit-appearance:none;flex:none;width:24px;height:24px;border:1.8px solid rgba(11,31,59,.45);border-radius:8px;background:#fff;display:grid;place-items:center}.e4 .e4-ac input:checked{background:var(--ct);border-color:var(--ct)}.e4 .e4-ac input:checked:after{content:"";width:6px;height:11px;margin-top:-3px;border:solid #fff;border-width:0 2.4px 2.4px 0;transform:rotate(45deg)}',
    '.e4 .e4-cx{position:relative;display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.e4 .e4-cx span{height:54px;border:1.5px solid rgba(11,31,59,.32);border-radius:17px;background:#fff;display:grid;place-items:center;font-size:24px;font-weight:650}.e4 .e4-cx span.aqui{border:2px solid var(--ct)}.e4 .e4-fc .e4-cx input.e4-cod{position:absolute;inset:0;opacity:0;border:0;letter-spacing:1em}',
    '.e4 .e3-perg{font-family:"Plex Serif Texto",Georgia,serif!important;font-weight:400!important;letter-spacing:-.018em!important;word-spacing:0!important;color:#F6ECD9}.e4 .e3-abre{background:linear-gradient(#0B1F3B,#123A63)!important}',
    '@media(max-height:700px){.e4 .e4-p1 .e4-h h1{font-size:38px;line-height:42px}.e4 .e4-p1 .e4-h p{font-size:15.5px;line-height:22px;padding-top:10px}.e4 .e4-pot{width:86px}.e4 .e4-p1 .e4-h{padding-bottom:24px}.e4 .e4-gv{height:348px}.e4 .e4-p2 .e4-h{padding:8px 0 12px}.e4 .e4-p2 .e4-h h1{font-size:27px;line-height:32px}.e4 .e4-gq{min-height:262px}.e4 .e4-nt{margin-top:9px}.e4 .e4-conv .e4-pot{width:84px;margin-bottom:10px}}',
    // telas grandes: o texto em linhas parecidas e, com altura sobrando, os botões perto da pergunta, e não lá no pé
    '@media(min-width:620px){.e4 .e4-h p{text-wrap:balance}}@media(min-width:620px) and (min-height:860px){.e4 .e4-meio{flex:0 1 auto!important;padding-bottom:44px!important}}',
    '@media(max-width:345px){.e4 .e4-ld button{font-size:15.5px}.e4 .e4-ch button{font-size:14.5px}.e4 .e4-ch small{font-size:11.5px}}',
    '@media(min-width:600px) and (min-height:900px){.e4 .e3-col{max-height:none}}'
  ].join('\n'), posto = false;
  function css() { SpotEntrada.css(); if (posto) return; posto = true; var s = document.createElement('style'); s.id = 'e4-estilo'; s.textContent = CSS; document.head.appendChild(s); }

  // op: agora() -> {cot, mes [números]}, alerta() -> {validar, salvar} ou null, avisos {ligar} ou null, salvar(p), aoTerminar(p, extra), aoEntrar(j), aoEvento(nome)
  function inicio(op) {
    css();
    var K = function (n, s) { return SpotClaro.k(n, s); }, rec = 0, alvo = 0, passo = 1, fechado = false, concluiu = false, des = null;
    function ev(x) { if (op.aoEvento) op.aoEvento('entrada/' + x); }
    var o = document.createElement('div'); o.className = 'e3 e4'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Boas-vindas do $pot');
    o.innerHTML = '<div class="e4-gv" aria-hidden="true">' + SpotClaro.LINHAS(Math.max(460, innerWidth, innerHeight), 460) + '<img src="' + IMG + 'franklin-mais.jpg" alt=""></div><div class="e3-col"><div class="e4-cab"></div><div class="e4-pas" aria-hidden="true"></div><div class="e4-meio"></div><div class="e4-pe"></div></div>';
    document.body.appendChild(o); document.body.classList.add('entrada4');
    var col = o.children[1], CA = col.children[0], PA = col.children[1], M = col.children[2], PE = col.children[3];
    [o, col].forEach(function (x) { x.addEventListener('scroll', function () { x.scrollTop = x.scrollLeft = 0; }); });
    var POT = '<div class="e4-pot" aria-hidden="true"><img src="' + FOTOS + 'spot-parado.webp" alt=""></div>';
    function moldura(n) {
      CA.innerHTML = (n > 1 ? '<button type="button" class="e4-volta" aria-label="Voltar">' + K('vo', 28) + '</button>' : '<img src="' + IMG + 'marca-mesa.png" alt="Mesa de Câmbio">') + '<span role="status">Passo ' + n + ' de 2</span>';
      PA.hidden = false; PA.innerHTML = ['Meu dólar', 'Alerta'].map(function (t, i) { return '<div class="' + (i < n - 1 ? 'f' : i === n - 1 ? 'm' : '') + '"><i></i>' + t + '</div>'; }).join('');
      if (n > 1) CA.firstChild.onclick = function () { p1(-1); };
    }
    function entra(d) { if (d && !CALMO) [M, PE].forEach(function (e) { if (e.animate) e.animate([{ transform: 'translateX(' + d * 36 + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.25,1)' }); }); }

    // ---------- toque 1: o lado ----------
    function p1(d) {
      passo = 1; des = null; moldura(1); M.className = 'e4-meio e4-p1'; M.scrollTop = 0;
      M.innerHTML = '<div class="e4-h"><h1>Quanto vale<br>um dólar?</h1><p>Depende do que você vai fazer com ele. Me conta e eu acompanho com você.</p>' + POT + '</div><section class="e4-q"><h2 id="e4-lt">De que lado você está?</h2><div class="e4-ld" role="group" aria-labelledby="e4-lt">' +
        '<button type="button" data-rec="0"><i>' + K('mala', 28) + '</i>Vou precisar<br>de dólar<small>Bom quando <b>cai</b></small></button><button type="button" data-rec="1"><i>' + K('nota', 28) + '</i>Vou receber<br>em dólar<small>Bom quando <b>sobe</b></small></button></div></section>';
      var conta = raiz.SpotPerfil && SpotPerfil.pedirCodigo && !SpotPerfil.logado();
      PE.innerHTML = '<div class="' + (conta ? 'e4-2' : '') + '"><button type="button" class="e4-bt sf" data-acomp>Só acompanhar</button>' + (conta ? '<button type="button" class="e4-bt sf" data-ja>Já uso o app</button>' : '') + '</div>';
      M.querySelectorAll('[data-rec]').forEach(function (b) { b.onclick = function () { b.classList.add('on'); if (rec !== +b.dataset.rec) alvo = 0; rec = +b.dataset.rec; ev('lado/' + (rec ? 'recebe' : 'precisa')); setTimeout(function () { if (!fechado) p2(1); }, CALMO ? 0 : 150); }; });
      PE.querySelector('[data-acomp]').onclick = function () { ev('so-acompanhar'); concluir('acompanha'); };
      if (conta) PE.querySelector('[data-ja]').onclick = folhaConta;
      entra(d);
    }

    // ---------- toque 2: o preço, já sugerido ----------
    function p2(d) {
      var A = op.alerta && op.alerta(), g0 = op.agora ? op.agora() : {}, T = g0.cot; if (!A || !(T > 0)) return concluir(rec ? 'recebe' : 'paga'); // sem o preço de agora não há o que sugerir: o convite vem depois
      passo = 2; moldura(2); M.className = 'e4-meio e4-p2'; M.scrollTop = 0;
      var sg = rec ? 1 : -1, at = [1, 2, 3].map(function (p) { return redondo(T * (1 + sg * p / 100)); }), erro = ''; if (!alvo) alvo = at[1];
      M.innerHTML = '<div class="e4-h"><h1>Que preço você espera?</h1><p>Eu fico olhando com você e aviso quando o dólar chegar.</p></div><section class="e4-q e4-gq"><div class="e4-tp"><div><small>Me avise em</small><button type="button" class="n" aria-label="Digitar o preço"></button></div><div><small>O dólar agora</small><b>' + n3(T) + '</b></div></div>' +
        '<div class="e4-g" role="slider" tabindex="0" aria-label="Preço do alerta" aria-valuemin="' + n3(T * .8) + '" aria-valuemax="' + n3(T * 1.2) + '"></div><p class="e4-er" role="status"></p><div class="e4-ch">' +
        at.map(function (t, i) { return '<button type="button" data-al="' + t + '">' + n3(t) + '<small>' + (i + 1) + '% ' + (rec ? 'acima' : 'abaixo') + '</small></button>'; }).join('') + '<button type="button" data-outro>Outro<small>digitar</small></button></div></section><p class="e4-nt">Dá para mudar quando quiser.</p>';
      PE.innerHTML = '<button type="button" class="e4-bt e4-am" data-al-ok>' + K('sino', 22) + '<span>Me avise nesse preço</span></button><button type="button" class="e4-lk" data-al-nao>Agora não</button>';
      var L = (g0.mes || []).filter(function (v) { return v > 0; }).slice(-22); if (L.length < 2) L = [T, T]; else L.push(T);
      var g = M.querySelector('.e4-g'), mn = Math.min.apply(null, L), mx = Math.max.apply(null, L), LO = Math.min(mn, at[2]) - T * .004, HI = Math.max(mx, at[2]) + T * .004;
      des = function () {
        var W = g.clientWidth, H = g.clientHeight, B = H - 24; if (!W || !H) return;
        var X = function (i) { return i / (L.length - 1) * (W - 62); }, Y = function (v) { return 14 + (HI - v) / (HI - LO) * (B - 28); }, t = Math.min(HI, Math.max(LO, alvo)), y = Y(t), yT = Y(T);
        var P = L.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
        g.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs><linearGradient id="e4g" x2="0" y2="1"><stop stop-color="#0B1F3B" stop-opacity=".16"/><stop offset="1" stop-color="#0B1F3B" stop-opacity="0"/></linearGradient></defs><path d="' + P + 'L' + X(L.length - 1) + ' ' + B + 'L0 ' + B + 'Z" fill="url(#e4g)"/><path d="' + P + '" fill="none" stroke="#0B1F3B" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + X(L.length - 1) + '" cy="' + yT + '" r="7.500" fill="#0B1F3B" opacity=".16"/><circle cx="' + X(L.length - 1) + '" cy="' + yT + '" r="4" fill="#0B1F3B"/>' +
          '<path d="M0 ' + y + 'H' + (W - 62) + '" stroke="#A67A00" stroke-width="1.600" stroke-dasharray="5 4"/><rect x="' + (W - 60) + '" y="' + (y - 14) + '" width="60" height="28" rx="14" fill="#F9D34A"/><text x="' + (W - 30) + '" y="' + (y + 5) + '" text-anchor="middle" font-size="14.500" font-weight="700" fill="#14203A">' + n3(alvo) + '</text>' +
          '<text x="0" y="' + (H - 3) + '" font-size="13" fill="#5A5F69">' + (L.length > 2 ? 'Último mês' : '') + '</text><text x="' + X(L.length - 1) + '" y="' + (H - 3) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#0B1F3B">agora</text></svg>';
      };
      function txt() {
        var n = M.querySelector('.e4-tp .n'); if (n) n.textContent = n3(alvo); M.querySelector('.e4-er').textContent = erro;
        M.querySelectorAll('[data-al]').forEach(function (b) { var on = +b.dataset.al === alvo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        M.querySelector('[data-outro]').classList.toggle('on', !at.some(function (t) { return t === alvo; })); g.setAttribute('aria-valuenow', alvo); g.setAttribute('aria-valuetext', n3(alvo)); des();
      }
      function poe(t) { alvo = mil3(t); erro = ''; txt(); }
      txt(); requestAnimationFrame(function () { if (des) des(); });
      M.querySelectorAll('[data-al]').forEach(function (b) { b.onclick = function () { poe(+b.dataset.al); }; });
      var on = false, mexe = function (e) { var r = g.getBoundingClientRect(), t = HI - (e.clientY - r.top - 14) / (r.height - 52) * (HI - LO); poe(redondo(Math.min(HI, Math.max(LO, t)))); };
      g.onpointerdown = function (e) { on = true; try { g.setPointerCapture(e.pointerId); } catch (x) {} mexe(e); }; g.onpointermove = function (e) { if (on) mexe(e); }; g.onpointerup = g.onpointercancel = function () { on = false; };
      g.onkeydown = function (e) { var k = { ArrowUp: .005, ArrowRight: .005, ArrowDown: -.005, ArrowLeft: -.005 }[e.key]; if (k) { e.preventDefault(); poe(alvo + k); } };
      function digitar() {
        var b = M.querySelector('.e4-tp .n'); if (!b) return M.querySelector('.e4-tp input').focus();
        var i = document.createElement('input'), antes = alvo; i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.placeholder = n3(alvo); i.setAttribute('aria-label', 'Preço do dólar'); i.setAttribute('data-al-dig', ''); b.replaceWith(i); i.focus();
        i.oninput = function () { // a vírgula entra sozinha depois do primeiro número
          var t = i.value.replace('.', ',').replace(/[^\d,]/g, ''); if (t.indexOf(',') < 0 && t.length > 1) t = t[0] + ',' + t.slice(1);
          var q = t.split(','); i.value = q[1] == null ? q[0] : q[0].slice(0, 2) + ',' + q[1].slice(0, 3); var v = parseFloat(i.value.replace(',', '.')); erro = ''; alvo = v >= 1 ? v : antes; txt();
        };
        i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } };
        i.onblur = function () { if (i.parentNode) i.replaceWith(b); erro = A.validar(alvo) || ''; txt(); };
      }
      M.querySelector('.e4-tp .n').onclick = M.querySelector('[data-outro]').onclick = digitar;
      var bt = PE.querySelector('[data-al-ok]'), nao = PE.querySelector('[data-al-nao]'); bt.onpointerdown = function (e) { e.preventDefault(); };
      bt.onclick = function () { // o pedido do iPhone sai deste toque: gravar e pedir vêm juntos, sem espera
        var i = M.querySelector('.e4-tp input'); if (i) i.blur(); erro = A.validar(alvo) || ''; if (erro) return txt();
        concluir(rec ? 'recebe' : 'paga', { A: A, t: alvo, bt: bt, nao: nao });
      };
      nao.onclick = function () { ev('alerta/agora-nao'); concluir(rec ? 'recebe' : 'paga'); };
      entra(d);
    }

    // ---------- fim ----------
    function concluir(lado, q) {
      if (concluiu) return; concluiu = true; var p = { lado: lado, objetivo: lado, valor: 0, data: '' }; if (op.salvar) op.salvar(p); ev('entrou/' + lado);
      if (!q) return convite(p, {});
      q.A.salvar(q.t); ev('alerta/anotou'); var A9 = 'Alerta ligado em ' + n3(q.t) + '.', foi = false;
      var ir = function (sim) { if (foi) return; foi = true; sair(p, { convite: 1, aviso: sim ? A9 : 'Alerta marcado em ' + n3(q.t) + '. Sem as notificações, ele só aparece com o app aberto.' }); };
      if (!op.avisos) return ir(!!(raiz.SpotAvisos && SpotAvisos.ligado() && SpotAvisos.situacao() === 'pode'));
      q.bt.disabled = true; q.bt.querySelector('span').textContent = 'Ligando o alerta…'; q.nao.textContent = 'Seguir sem as notificações'; q.nao.onclick = function () { ev('avisos/agora-nao'); ir(false); }; ev('avisos/ligar');
      var pd; try { pd = Promise.resolve(op.avisos.ligar()); } catch (e) { pd = Promise.reject(e); } pd.then(function () { ir(true); }, function () { ir(false); });
    }
    // quem não marcou preço também pode receber os avisos: a pergunta aparece uma vez, antes de entrar
    function convite(p, x, fim) {
      if (!op.avisos) return sair(p, x, fim); ev('convite'); x.convite = 1; des = null;
      CA.innerHTML = '<img src="' + IMG + 'marca-mesa.png" alt="Mesa de Câmbio">'; PA.hidden = true; PA.innerHTML = ''; M.className = 'e4-meio'; M.scrollTop = 0;
      M.innerHTML = '<div class="e4-conv">' + POT + '<h1>Posso te avisar?</h1><p role="status">Mando no celular, mesmo com o app fechado.</p></div><section class="e4-q e4-li"><div><i>' + K('livro', 24) + '</i><span>Abertura do dia</span><b>de manhã</b></div><div><i>' + K('onda', 24) + '</i><span>Áudio e vídeo da Mesa</span><b>quando sair</b></div><div><i>' + K('rel', 24) + '</i><span>Fechamento do dólar</span><b>às 17h</b></div></section>';
      PE.innerHTML = '<button type="button" class="e4-bt" data-cv-sim>Ligar os avisos</button><button type="button" class="e4-lk" data-cv-nao>Agora não</button>'; entra(1);
      var b = PE.firstChild, n = PE.lastChild, foi = false, ir = function (m) { if (foi) return; foi = true; if (m) x.aviso = m; sair(p, x, fim); };
      n.onclick = function () { ev('convite/agora-nao'); ir(); };
      b.onclick = function () { b.disabled = true; b.textContent = 'Ligando os avisos…'; n.textContent = 'Seguir sem os avisos'; ev('convite/ligar'); var q; try { q = Promise.resolve(op.avisos.ligar()); } catch (e) { q = Promise.reject(e); }
        q.then(function () { ir('Pronto. Os avisos estão ligados.'); }, function () { ir('Os avisos ficaram desligados. Para ligar, toque em Alertas, na Mesa.'); }); };
    }
    function sair(p, x, fim) {
      if (fechado) return; fechado = true; removeEventListener('resize', tamanho); if (raiz.visualViewport) visualViewport.removeEventListener('resize', teclado);
      o.classList.add('e3-sai'); document.body.classList.remove('entrada4'); setTimeout(function () { o.remove(); }, CALMO ? 0 : 440); setTimeout(function () { if (op.aoTerminar) op.aoTerminar(p || null, x || {}); if (fim) fim(); }, CALMO ? 0 : 300);
    }

    // ---------- "Já uso o app" ----------
    function folhaConta() {
      ev('ja-uso'); var mail = '', f = document.createElement('div'); f.className = 'e4-fo'; f.innerHTML = '<div role="dialog" aria-modal="true"><div class="e4-ft"><span></span><button type="button" class="e4-x" aria-label="Fechar">' + K('x', 22) + '</button></div><div class="e4-fc"></div></div>'; o.appendChild(f);
      var c = f.querySelector('.e4-fc'), tit = function (t) { f.querySelector('.e4-ft span').textContent = t; f.firstChild.setAttribute('aria-label', t); };
      f.onclick = function (e) { if (e.target === f) f.remove(); }; f.querySelector('.e4-x').onclick = function () { f.remove(); };
      function email() {
        tit('Entrar com o meu e-mail'); c.innerHTML = '<p>Seu valor, seus avisos e seu histórico voltam como estavam.</p><input type="email" inputmode="email" autocomplete="email" autocapitalize="none" enterkeyhint="send" placeholder="seu e-mail" aria-label="Seu e-mail" value="' + esc(mail) + '"><label class="e4-ac"><input type="checkbox"><span>Li e aceito os <a href="../termos/" target="_blank" rel="noopener">Termos de uso</a> e a <a href="../privacidade/" target="_blank" rel="noopener">Política de privacidade</a>.</span></label><p class="e4-msg" role="status"></p><button type="button" class="e4-bt" data-codigo>Receber o código</button>';
        var i = c.querySelector('[type=email]'), ac = c.querySelector('[type=checkbox]'), b = c.querySelector('[data-codigo]'), msg = c.querySelector('.e4-msg'), acende = function () { b.classList.toggle('apagado', !(ac.checked && i.value.trim())); }; acende();
        i.oninput = ac.onchange = function () { msg.textContent = ''; acende(); }; i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); b.click(); } };
        b.onclick = function () {
          mail = i.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(mail)) { msg.textContent = SpotEntrada.erroConta({ erro: 'email' }); return; }
          if (!ac.checked) { msg.textContent = SpotEntrada.erroConta({ erro: 'aceite' }); return; }
          b.disabled = true; b.textContent = 'Enviando…'; var volta = function (j) { msg.textContent = SpotEntrada.erroConta(j); b.disabled = false; b.textContent = 'Receber o código'; };
          SpotPerfil.pedirCodigo(mail).then(function (j) { if (j.ok) codigo(); else volta(j); }, function () { volta(null); });
        };
      }
      function codigo() {
        tit('Digite o código'); c.innerHTML = '<p>Mandei 6 números para <b>' + esc(mail) + '</b>.</p><div class="e4-cx">' + '<span></span>'.repeat(6) + '<input type="text" class="e4-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="Código de 6 números"></div><p class="e4-msg" role="status"></p><button type="button" class="e4-bt apagado" data-entrar>Entrar</button><div class="e4-2"><button type="button" class="e4-lk" data-outro-cod>Mandar outro código</button><button type="button" class="e4-lk" data-outro-mail>Trocar o e-mail</button></div>';
        var i = c.querySelector('input'), b = c.querySelector('[data-entrar]'), msg = c.querySelector('.e4-msg'), S = c.querySelectorAll('.e4-cx span'), pinta = function () { S.forEach(function (s, n) { s.textContent = i.value[n] || ''; s.className = n === Math.min(5, i.value.length) ? 'aqui' : ''; }); b.classList.toggle('apagado', i.value.length < 6); }; pinta(); i.focus();
        i.oninput = function () { i.value = i.value.replace(/\D/g, '').slice(0, 6); msg.textContent = ''; pinta(); if (i.value.length === 6) b.click(); };
        b.onclick = function () {
          if (b.disabled) return; if (i.value.length !== 6) { msg.textContent = 'O código tem 6 números.'; return; }
          b.disabled = true; b.textContent = 'Entrando…'; var volta = function (j) { msg.textContent = SpotEntrada.erroConta(j); b.disabled = false; b.textContent = 'Entrar'; i.value = ''; pinta(); i.focus(); };
          SpotPerfil.entrar(mail, i.value).then(function (j) { if (!j.ok) return volta(j); ev(j.restaurou ? 'ja-uso/voltou' : 'ja-uso/vazia'); f.remove();
            if (j.restaurou) convite(null, { entrou: true, aviso: 'Pronto. Trouxe o que estava guardado na sua conta.' }, function () { if (op.aoEntrar) op.aoEntrar(j); else location.reload(); }); else { p1(); PE.insertAdjacentHTML('afterbegin', '<p class="e4-nt" role="status" style="margin:0 0 10px">E-mail confirmado. Escolha o seu lado para começar.</p>'); } }, function () { volta(null); });
        };
        c.querySelector('[data-outro-cod]').onclick = function () { SpotPerfil.pedirCodigo(mail).then(function (j) { msg.textContent = j.ok ? 'Mandei outro código.' : SpotEntrada.erroConta(j); }, function () { msg.textContent = SpotEntrada.erroConta(null); }); };
        c.querySelector('[data-outro-mail]').onclick = email;
      }
      email();
    }

    function tamanho() { if (des) des(); }
    function teclado() { var vv = visualViewport, k = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)); o.style.setProperty('--e4-tec', (k > 120 ? k : 0) + 'px'); if (des) des(); }
    addEventListener('resize', tamanho); if (raiz.visualViewport) visualViewport.addEventListener('resize', teclado);
    try { localStorage.removeItem('spot-entrada-meio'); } catch (e) {}
    p1(0);
    if (!CALMO && op.abertura !== false && raiz.SpotAbertura) abrirCena(); else ev('comecar');
    // a pergunta da abertura vira o título e o $pot dela pousa em cima do quadro
    function abrirCena() {
      col.style.visibility = 'hidden'; var foi = false, H = M.querySelector('.e4-h h1'), sp = M.querySelector('.e4-pot'), vai = function () {
        if (foi || fechado) return; foi = true; sp.style.animation = 'none'; var a = o.getBoundingClientRect(), h = H.getBoundingClientRect(), s = sp.getBoundingClientRect(), cs = getComputedStyle(H); sp.style.animation = '';
        try { SpotAbertura.abrir({ modo: 'longa', alvo: o, base: FOTOS, destino: { x: s.left - a.left + s.width / 2, y: s.top - a.top + s.height * .5, larg: s.width * .78, titulo: { x: h.left - a.left, y: h.top - a.top, tamanho: parseFloat(cs.fontSize), linha: parseFloat(cs.lineHeight) }, esconder: [H, sp] }, aoSair: function (m) { acende(); ev('abertura/' + m); }, aoFim: function () {} }); } catch (e) { acende(); }
      };
      function acende() { col.style.visibility = ''; ev('comecar'); [CA, PA, M.querySelector('.e4-h p'), M.querySelector('.e4-q'), PE].forEach(function (e, i) { if (e && e.animate) e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 45, fill: 'backwards', easing: 'ease-out' }); }); }
      var l = document.fonts && document.fonts.load ? document.fonts.load('400 44px "Plex Serif Texto"') : Promise.resolve(); l.then(vai, vai); setTimeout(vai, 500);
    }
    return { fechar: function () { sair(null); } };
  }
  // só no celular e com o visual claro ligado; o resto continua na entrada de lib/entrada-nova.js
  // 01/01/2027: aprovada pelo Diego também para as telas grandes (Duo, iPad, Mac e computador)
  function vale() { return !!(raiz.SpotClaro && SpotClaro.quer() && raiz.SpotEntrada); }
  raiz.SpotEntradaClara = { inicio: inicio, vale: vale };
})(window);
