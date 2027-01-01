// 31/12/2026 (Diego, com fotos de outros apps): "eles têm um espaçamento na parte inferior entre o limite do app e a barra". No aparelho a
// nossa barra ficava em cima de uma faixa preta. Aqui: com os 34 pontos de baixo do iPhone a página vai até a borda e a barra para a 21;
// sem eles (Android, navegador) sobra o respiro pequeno. A medida no iPhone simulado é a do .github/workflows/pe-iphone.yml.
const { chromium } = require('playwright'), { abrir, aba } = require('./agora-nova-cenario.js'), fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const mede = p => p.evaluate(() => { const s = document.querySelector('#ag5').shadowRoot, r = e => e.getBoundingClientRect(), b = r(s.querySelector('#nvc .tb')), f = r(s.querySelector('#nvc .fimc'));
  return { barra: Math.round(innerHeight - b.bottom), app: Math.round(innerHeight - r(s.querySelector('.app')).bottom), topo: b.top, fim: Math.round(innerHeight - f.bottom), lados: Math.round(b.left), alto: innerHeight }; });
// no fim da rolagem, a última linha de texto da aba tem de ficar acima da barra
const ultima = p => p.evaluate(() => { const s = document.querySelector('#ag5').shadowRoot, roda = [...s.querySelectorAll('*'), ...document.querySelectorAll('body *')].filter(e => e.scrollHeight > e.clientHeight + 4 && e.getClientRects().length && /auto|scroll/.test(getComputedStyle(e).overflowY)); roda.forEach(e => { e.scrollTop = 1e6; });
  const topo = s.querySelector('#nvc .tb').getBoundingClientRect().top; let f = 0; const anda = r => { const w = document.createTreeWalker(r, 4); for (let n; (n = w.nextNode());) { if (!n.data.trim() || n.parentElement.closest('#nvc,script,style')) continue; const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if (q.width && q.height && q.top < innerHeight && getComputedStyle(n.parentElement).visibility === 'visible') f = Math.max(f, q.bottom); } }; anda(s); anda(document.body); return Math.round(topo - f); });
(async () => {
  const b = await chromium.launch();
  // 01/01/2027: no Pro Max (440) a tela parava em 430 e sobrava uma faixa de 5 pontos de cada lado; agora vai de ponta a ponta, com os mesmos 20 dos outros
  for (const [t, pe, quer, lado] of [[[402, 812], 34, 21, 20], [[440, 894], 34, 21, 20], [[375, 647], 0, 4, 16], [[402, 777], 0, 8, 20]]) {
    const { p, ctx } = await abrir(b, t, { pe, nome: 'Diego', conta: true, alertas: [5.6], calmo: 1 }); const m = await mede(p), n = t + ' com ' + pe + ' embaixo: ';
    ok(m.barra === quer && m.lados === lado, n + 'barra a ' + m.barra + ' da borda e ' + m.lados + ' dos lados'); ok(m.app === 0 && m.fim <= 0, n + 'a página e o esfumado vão até a borda (' + m.app + ', ' + m.fim + ')');
    for (const a of ['Agora', 'Notícias', 'Mesa', 'Agenda', 'Plano']) { if (a !== 'Agora') await aba(p, a); await p.waitForTimeout(300); const v = await ultima(p); ok(v >= 4, n + a + ', o fim da lista fica acima da barra (' + v + ')'); }
    ok(!p.erros.length, 'sem erro na tela ' + p.erros.join()); await ctx.close();
  }
  await b.close();
  const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), nav = le('ios/Spot/Navegador.swift'), raiz = le('ios/Spot/SpotApp.swift');
  ok(/case "borda":\s+irAteABorda/.test(nav) && /viewport-fit=cover/.test(nav) && /nav\.ateABorda \? \.bottom : \[\]/.test(raiz) && /pedir\('borda',\{pode:on\}\)\.catch/.test(le('app-previa/lib/claro.js')), 'no iPhone, a página pede para ir até a borda e o app obedece');
  const loja = fs.readdirSync(path.join(__dirname, '../app'), { recursive: true }).filter(f => /\.js$/.test(f) && /pedir\('borda'/.test(le(path.join('app', f)))); ok(!loja.length, 'o app da loja não pede: nada muda nele');
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
