// 30/12/2026: na Agora nova o lembrete do $pot ("Posso te avisar no celular?") aparecia no canto de cima, sem o $pot. O balão tem de
// ficar encostado no $pot que se vê, do iPhone pequeno à tela larga, sem sair da tela, e devolver o $pot ao fechar.
// Uso: servidor em http://localhost:8765 e node ferramentas/teste-lembrete-spot.js (FOTOS=pasta guarda as fotos)
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const mede = p => p.evaluate(() => {
  const R = e => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width }; }, r = document.querySelector('#ag5').shadowRoot, L = r.querySelector('#larga');
  const v = [L && L.shadowRoot && L.shadowRoot.querySelector('.sp svg'), ...r.querySelectorAll('#sp svg,.sp3 svg')].filter(e => e && e.getBoundingClientRect().width > 20 && e.getBoundingClientRect().left >= -4 && e.getBoundingClientRect().right <= innerWidth + 4)[0];
  const b = document.querySelector('.sp-lemb'), c = document.querySelector('.rc-spot'); return { spot: v && R(v), vis: v && getComputedStyle(v).visibility, b: b && R(b), c: c && R(c), W: innerWidth, H: innerHeight };
});
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[375, 667], [393, 852], [440, 956], [820, 1180], [1280, 800]]) for (const conta of [false, true]) {
    const n = w + 'x' + h + (conta ? ' com valor' : ' só acompanha'), { p, ctx } = await abrir(b, [w, h], { conta, espera: 2500 }), a = await mede(p);
    ok(a.spot && a.vis === 'visible', n + ': o $pot está na tela');
    const abriu = await p.evaluate(() => { localStorage.setItem('spot-lembretes', '{}'); return SpotLembretes.mostrar(); }); await p.waitForTimeout(700); const m = await mede(p);
    if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + '/lembrete-' + w + (conta ? '-valor' : '') + '.png' });
    ok(abriu && m.b && m.b.l >= 8 && m.b.r <= m.W - 8 && m.b.t >= 8 && m.b.b <= m.H - 8, n + ': o balão cabe na tela');
    ok(m.c && a.spot && Math.abs(m.c.l - a.spot.l) < 14 && Math.abs(m.c.t - a.spot.t) < 14 && m.c.w > 30 && m.vis === 'hidden', n + ': o $pot que fala está onde ele fica, e só um aparece');
    const dx = Math.max(m.b.l - m.c.r, m.c.l - m.b.r, 0), dy = Math.max(m.b.t - m.c.b, m.c.t - m.b.b, 0); ok(dx + dy > 0 && dx + dy < 40, n + `: o balão fica ao lado dele, sem cobrir (${Math.round(dx)}, ${Math.round(dy)})`);
    await p.click('[data-lb-nao]'); await p.waitForTimeout(700); const f = await mede(p); ok(!f.b && f.vis === 'visible', n + ': Agora não fecha e o $pot volta'); ok(!p.erros.length, n + ': sem erro ' + p.erros); await ctx.close();
  }
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
