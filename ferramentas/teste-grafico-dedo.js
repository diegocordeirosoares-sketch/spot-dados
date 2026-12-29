// 28/12/2026 (Diego): "ao mover o gráfico não está fazendo barulho e não consegui arrastar para ver as outras taxas" e "o gráfico da semana ficou estranho".
// Arrasta com o dedo de verdade (toque, não mouse) e confere taxa, hora, tique e que nada abre; e a Semana na segunda antes da abertura.
const { chromium } = require('playwright'), { abrir, periodo } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const R = (p, f, a) => p.evaluate(([f, a]) => (new Function('r', 'a', 'return ' + f))(document.querySelector('#ag5').shadowRoot, a), [f, a]);
(async () => { const b = await chromium.launch();
  for (const [sel, o, n] of [['#sog', {}, 'quem só acompanha'], ['#sov', { conta: true }, 'com valor anotado']]) {
    const { p, ctx } = await abrir(b, [402, 777], Object.assign({ nome: 'Diego', calmo: 1, hora: '14:25', alertas: [5.611], analise: 'Quinta queda seguida do dólar, de novo pequena.' }, o)), c = await ctx.newCDPSession(p);
    await p.evaluate(() => { window.TQ = 0; window.spotTique = () => window.TQ++; });
    const q = await R(p, '(e=>[e.left,e.top,e.width,e.height])(r.querySelector(a).getBoundingClientRect())', sel), y = q[1] + q[3] / 2, X = f => q[0] + q[2] * f;
    const T = (type, x, yy) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }), le = () => R(p, '(e=>e?e.textContent.trim():"")(r.querySelector(a+" .le9"))', sel);
    await T('touchStart', X(.1), y); const lidas = []; for (let f = .12; f < .6; f += .04) { await T('touchMove', X(f), y); lidas.push(await le()); }
    const difs = new Set(lidas.filter(Boolean)); ok(difs.size >= 4 && [...difs].every(t => /^R\$ \d,\d{3} \S/.test(t)), n + ': o dedo mostra taxa e hora de cada ponto: ' + [...difs].slice(0, 3).join(' | '));
    ok(await p.evaluate(() => window.TQ) >= difs.size, n + ': faz o tique a cada ponto');
    const cabe = await R(p, '(g=>{const k=g.getBoundingClientRect(),t=g.querySelector("text").getBoundingClientRect(),w=r.querySelector(a).getBoundingClientRect();return k.left>=w.left-1&&k.right<=w.right+1&&t.left>=k.left+4&&t.right<=k.right-4})(r.querySelector(a+" .le9 rect").parentNode)', sel).catch(() => false); ok(cabe, n + ': etiqueta inteira dentro do gráfico');
    await T('touchEnd'); await p.waitForTimeout(600); ok(!await le() && !await R(p, '!!r.querySelector(".mi")') && await R(p, '!!r.querySelector(a).offsetHeight', sel), n + ': ao soltar a etiqueta some, nada abre e a aba não troca');
    await T('touchStart', X(.4), y); for (let i = 1; i < 8; i++) await T('touchMove', X(.4), y - i * 12); ok(!await le(), n + ': para cima ou para baixo não lê, a tela rola'); await T('touchEnd'); await p.waitForTimeout(300);
    if (o.conta) { await p.touchscreen.tap(X(.4), y); await p.waitForTimeout(700); ok(await R(p, '!r.querySelector(".mi")&&!!r.querySelector("#g svg").getClientRects().length&&r.querySelector("#fl2").getBoundingClientRect().top<innerHeight/2'), n + ': o toque parado abre o gráfico grande'); }
    ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close(); }
  { // segunda 28/12, 7h06: o último preço é de 23/12 e ainda não há linha nesta semana
    const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1, dia: '2026-12-28', hora: '07:06', mexe: F => { F.edicao.data = '2026-12-28'; F.serie = [{ em: '2026-12-23T17:00:00-03:00', valor: 5.649 }]; } });
    await periodo(p, 1); await p.waitForTimeout(500); const s = await R(p, '({t:r.querySelector("#sog").textContent,pts:(r.querySelector("#sog").dd9||{V:[]}).V.length})');
    ok(s.pts > 30 && !/28\/12/.test(s.t), 'Semana na segunda cedo mostra a semana anterior, com linha de verdade: ' + JSON.stringify(s)); ok(!p.erros.length, 'segunda cedo: sem erro ' + p.erros.join(' | ')); await ctx.close(); }
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0); })();
