// 17/12 (Diego, app no Mac): a tela de boas-vindas não se ajustava quando ele mudava o tamanho da janela e cortava
// o rodapé ("Só quero acompanhar"). Agora ela se rearruma ao mudar a janela e, em janela baixa, o vão do $pot encolhe.
// No iPhone (402 x 777) nada muda: mesmo vão e mesmo tamanho do $pot.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FX = n => fs.readFileSync(path.join(__dirname, 'fixtures', n));
async function abrir(b, w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: FX('hoje-mesa-2026-12-17.json') }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: FX('diego-mesa-2026-12-17.json') }));
  await ctx.route(/awesomeapi|workers\.dev|goatcounter/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(3500); return p;
}
const medir = p => p.evaluate(() => { const R = e => e.getBoundingClientRect(), t = document.querySelector('.sr-tela.on'), sp = document.querySelector('.sr-spot');
  const bts = [...t.querySelectorAll('button,a')].filter(x => x.offsetParent);
  const corpo = sp && sp.querySelector('svg') ? R(sp.querySelector('svg')) : null;
  return { ih: innerHeight, iw: innerWidth, fimBts: Math.max(...bts.map(x => R(x).bottom)), n: bts.length, h1: R(t.querySelector('h1')).top, spot: sp ? { w: R(sp).width, cx: R(sp).left + R(sp).width / 2, b: corpo ? corpo.bottom : null } : null }; });
(async () => {
  const b = await chromium.launch();
  // Mac: janela grande e depois menor (a página do app no Mac fica com ~700 de altura)
  const p = await abrir(b, 1012, 1000);
  for (const [w, h] of [[820, 700], [1100, 760], [700, 700]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(1200);
    const m = await medir(p);
    ok(m.n >= 2 && m.fimBts <= m.ih - 4, 'janela ' + w + ' x ' + h + ': os dois botões cabem (fim ' + Math.round(m.fimBts) + ' de ' + m.ih + ')');
    ok(m.spot && Math.abs(m.spot.cx - m.iw / 2) < 4, 'janela ' + w + ' x ' + h + ': o $pot volta ao centro da tela');
    ok(m.spot && m.spot.b != null && m.spot.b <= m.h1 + 6, 'janela ' + w + ' x ' + h + ': o $pot não cobre o título (pé ' + Math.round(m.spot.b) + ', título ' + Math.round(m.h1) + ')');
  }
  // iPhone do Diego: igual ao aprovado
  const q = await abrir(b, 402, 777), m = await medir(q);
  ok(m.fimBts <= 777 - 4 && m.spot && Math.round(m.spot.w) === 236, 'iPhone 402 x 777: botões cabem e o $pot no tamanho de sempre (' + Math.round(m.spot && m.spot.w) + ')');
  await b.close(); console.log(falhas ? 'FALHAS: ' + falhas : 'TUDO CERTO'); process.exit(falhas ? 1 : 0);
})();
