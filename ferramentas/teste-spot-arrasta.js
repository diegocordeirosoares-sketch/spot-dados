// 30/12/2026 (Diego: "não estou conseguindo mover o spot na tela mais"): na Agora nova o $pot ficou preso; em Notícias e na Agenda só andava segurando, e ficava miúdo e apagado.
// Agora ele vai com o dedo nas quatro abas, fica no mesmo lugar em todas (e ao reabrir), nunca pousa em cima de texto, número ou botão, e volta para casa se largado no lugar dele.
// Uso: servidor em http://localhost:8765 e node ferramentas/teste-spot-arrasta.js
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const O = { nome: 'Diego', conta: true, alertas: [5.6], foto: 1, espera: 2500 };
(async () => {
  const b = await chromium.launch();
  const roda = async (t, extra) => {
    const { p, ctx } = await abrir(b, t, { ...O, ...extra }), cdp = await ctx.newCDPSession(p), N = t[0] + (extra && extra.calmo ? ' calmo' : ''), ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + N + ': ' + m); if (!c) falhas++; };
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const arrasta = async (q, x2, y2) => { const x = q.x + q.w / 2, y = q.y + q.h / 2; await T('touchStart', x, y); for (let i = 1; i <= 16; i++) { await T('touchMove', x + (x2 - x) * i / 16, y + (y2 - y) * i / 16); await p.waitForTimeout(18); } const v = await onde(); await T('touchEnd'); await p.waitForTimeout(900); return v; };
    // onde ele está, de que tamanho, se está aceso e quanto cobre de texto e de botão
    const onde = () => p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, cx = e => { if (!e) return null; const q = e.getBoundingClientRect(); return q.width ? { x: q.left, y: q.top, w: q.width, h: q.height } : null; };
      const s7 = cx(r.querySelector('#sp7')), sw = cx(document.querySelector('.sw-botao')), sp = cx(r.querySelector('#sp')), sp3 = cx(r.querySelector('#sp3')), e = s7 ? r.querySelector('#sp7') : document.querySelector('.sw-botao'), a = s7 || sw || {};
      const L = s7 ? SpotVida.caixas([r.querySelector('#app')], '#sp,#sp7,#sp3,#fala,.mx,.veu,.vid9,#av') : SpotVida.caixas([document.querySelector('.pane:not([hidden])')], '.sw'); let c = 0, bt = 0;
      L.forEach(k => { const ix = Math.min(a.x + a.w, k[2]) - Math.max(a.x, k[0]), iy = Math.min(a.y + a.h, k[3]) - Math.max(a.y, k[1]); if (ix > 0 && iy > 0) { const z = ix * iy / (a.w * a.h); c += z; if (k[4] > 1) bt += z; } });
      return { ...a, solto: !!s7, op: +getComputedStyle(e).opacity, cobre: c, botao: bt, sp, sp3, dentro: a.x >= 0 && a.x + a.w <= innerWidth && a.y >= 0 && a.y + a.h < innerHeight - 60, pos: localStorage.getItem('spot-pos') }; });
    const aba = async i => { await p.evaluate(i => document.querySelector('#ag5').shadowRoot.querySelectorAll('#nav button')[i].click(), i); await p.waitForTimeout(1300); };
    const livre = (q, onde) => ok(q.dentro && q.op === 1 && q.cobre < .2 && q.botao < .06, `${onde}: inteiro na tela, aceso e sem cobrir informação (texto ${q.cobre.toFixed(2)}, botão ${q.botao.toFixed(2)})`);
    let q = await onde(); ok(!q.solto && q.sp, 'antes de mexer, ele está no lugar dele');
    const casa = q.sp, ar = await arrasta(q.sp, 130, t[1] * .6); ok(ar.solto && Math.abs(ar.x + ar.w / 2 - 130) < 12 && Math.abs(ar.y + ar.h / 2 - t[1] * .6) < 12, 'Agora: ele vai com o dedo, sem segurar antes');
    q = await onde(); ok(q.solto && q.pos, 'Agora: solto, ele fica'); livre(q, 'Agora');
    ok(await p.evaluate(() => !document.querySelector('#ag3-st') && document.querySelector('#ag5').shadowRoot.querySelector('#nav button').classList.contains('on')), 'arrastar não abre nada'); const pos = q.pos;
    await aba(1); q = await onde(); ok(q.w > 55 && q.w < 70, `Notícias: o mesmo tamanho (${Math.round(q.w)}px)`); livre(q, 'Notícias'); ok(await p.evaluate(() => { const F = [document.querySelector('.sw .spot-n'), document.querySelector('.sw-botao svg')].filter(e => e && e.getBoundingClientRect().width).map(e => e.getBoundingClientRect()), L = SpotVida.caixas([document.querySelector('.pane:not([hidden])')], '.sw'); return F.every(f => L.reduce((s, k) => s + Math.max(0, Math.min(f.right, k[2]) - Math.max(f.left, k[0])) * Math.max(0, Math.min(f.bottom, k[3]) - Math.max(f.top, k[1])), 0) / (f.width * f.height) < .2); }), 'Notícias: o número dele também não cobre letra');
    await arrasta(q, t[0] * .62, t[1] * .7); q = await onde(); ok(q.pos !== pos, 'Notícias: um arrastar rápido muda ele de lugar'); livre(q, 'Notícias, depois de mover');
    await aba(3); livre(await onde(), 'Agenda'); await aba(4); q = await onde(); ok(q.solto, 'Plano: ele está solto também'); livre(q, 'Plano'); const p2 = q.pos;
    await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ag5')); await p.waitForTimeout(4500); q = await onde(); ok(q.solto && q.pos === p2, 'fechou e abriu: ele continua onde a pessoa deixou'); livre(q, 'ao reabrir');
    const fala = await p.evaluate(() => document.querySelectorAll('#p-mesa .nv').length); await p.touchscreen.tap(q.x + q.w / 2, q.y + q.h / 2); await p.waitForTimeout(1600);
    ok(fala > 0 && await p.evaluate(() => { const e = document.querySelector('#p-mesa .nv'); return !!document.querySelector('#ag3-st') || !!e && e.getBoundingClientRect().width > 0; }), 'um toque nele continua abrindo a novidade');
    await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ag5')); await p.waitForTimeout(4500); await aba(0); q = await onde();
    await arrasta(q, casa.x + casa.w / 2, casa.y + casa.h / 2); q = await onde(); ok(!q.solto && q.sp && !q.pos, 'largado no lugar dele, ele volta para casa');
    ok(!p.erros.length, 'sem erro na página ' + p.erros); await ctx.close();
  };
  // 30/12: com o mercado aberto, o ponto de agora respira na linha. O $pot parado num vão não pode ficar pulando por causa disso
  const quieto = async y => { const { p, ctx } = await abrir(b, [375, 667], { ...O, ls: { 'spot-pos': { x: .62, y } } }); await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelectorAll('#nav button')[1].click()); await p.waitForTimeout(1200); await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelectorAll('#nav button')[0].click()); await p.waitForTimeout(1500);
    const L = await p.evaluate(async () => { const r = document.querySelector('#ag5').shadowRoot, s = r.querySelector('#sp7'), L = new Set(); for (let i = 0; i < 90; i++) { L.add(Math.round(parseFloat(s.style.left)) + ',' + Math.round(parseFloat(s.style.top))); await new Promise(k => setTimeout(k, 70)); } return [getComputedStyle(r.querySelector('.hl9') || s).animationName, ...L]; });
    const c = L.length === 2 && L[0] === 'hl9'; console.log((c ? 'ok    ' : 'FALHA ') + `solto na altura ${y}, com o mercado aberto, ele fica quieto: ${L.join(' | ')}`); if (!c) falhas++; await ctx.close(); };
  await Promise.all([.45, .6, .7].map(quieto));
  await Promise.all([roda([402, 874]), roda([375, 667])]); await Promise.all([roda([320, 568]), roda([440, 956], { calmo: true })]); await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'TUDO CERTO'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
