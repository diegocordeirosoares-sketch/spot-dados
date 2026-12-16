// 09/12 (Diego): o $pot não pode cobrir informação. Parado em qualquer rolagem, em cada aba: ou está num vão livre,
// ou está menor, ou está apagado. Rolando, fica aceso.
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
(async () => { const b = await chromium.launch();
  for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: vp, serviceWorkers: 'block' });
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
    await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999');
      localStorage.setItem('spot-recados', JSON.stringify({ dia: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), calar: 1, ja: {} })); });
    await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
    const medir = () => p.evaluate(() => {
      const sw = document.querySelector('.sw'); if (!sw || !sw.classList.contains('solto')) return { solto: false };
      const bt = sw.querySelector('.sw-botao'), op = +getComputedStyle(bt).opacity;
      // área visível do desenho (casco + visor), sem a sombra
      const cas = sw.querySelector('.spot-casco').getBoundingClientRect();
      const pane = document.querySelector('.pane:not([hidden])'), rr = document.querySelector('#rolagem').getBoundingClientRect();
      const tw = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() && !n.parentNode.closest('.sw, svg, [hidden]') ? 1 : 3 });
      const rg = document.createRange(); let n, a = 0, quem = '';
      while ((n = tw.nextNode())) { rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (!r.width || r.bottom < rr.top || r.top > rr.bottom) continue; const ix = Math.min(cas.right, r.right) - Math.max(cas.left, r.left), iy = Math.min(cas.bottom, r.bottom) - Math.max(cas.top, r.top); if (ix > 0 && iy > 0) { a += ix * iy; quem = quem || n.textContent.trim().slice(0, 30); } } }
      return { solto: true, cobre: a / (cas.width * cas.height), op, mini: sw.classList.contains('mini'), quem };
    });
    for (const aba of ['agora', 'mesa']) {
      await p.click('#t-' + aba); await p.waitForTimeout(1200);
      const alt = await p.evaluate(() => document.querySelector('#rolagem').scrollHeight - document.querySelector('#rolagem').clientHeight);
      for (let k = 0; k <= 6; k++) {
        const y = Math.round(alt * k / 6);
        await p.evaluate((y) => { const r = document.querySelector('#rolagem'); r.scrollTop = y; r.dispatchEvent(new Event('scroll')); }, y);
        const rol = await p.evaluate(() => document.body.classList.contains('rolando-tela'));
        await p.waitForTimeout(1100);
        let m = await medir();
        // 12/12: a fala nova chega e o $pot sai de cima dela em seguida (uns 0,3 s); só conta se continuar cobrindo
        if (m.solto && m.cobre > 0.04 && m.op > 0.3) { await p.waitForTimeout(700); const m2 = await medir(); if (m2.solto && (m2.cobre <= 0.04 || m2.op <= 0.3)) { console.log('  ' + vp.height + ' ' + aba + ' ' + y + ': fala chegando, saiu de cima em 0,7 s'); m = m2; } }
        if (!m.solto) { console.log('  ' + vp.height + ' ' + aba + ' ' + y + ': no lugar dele (topo)'); continue; }
        ok(m.cobre <= 0.04 || m.op <= 0.3, vp.height + ' ' + aba + ' rolagem ' + y + ': cobre ' + (m.cobre * 100).toFixed(1) + '% opac ' + m.op + (m.mini ? ' menor' : '') + (m.quem ? ' (' + m.quem + ')' : ''));
        if (k === 3) ok(rol, 'rolando, o $pot fica aceso (classe rolando-tela)');
      }
    }
    await ctx.close();
  }
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
