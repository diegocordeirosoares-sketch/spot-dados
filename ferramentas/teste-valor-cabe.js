// 19/12 (Diego, TestFlight): na entrada, o lado "Imóvel lá fora" tem texto longo e Compra/Venda. Com o valor digitado
// (R$ 850.000), o campo e a conta "Hoje R$ ... comprariam" iam para baixo da tela. Confere que a tela do valor cabe
// inteira no iPhone do Diego (402x777) e num pequeno (375x667), antes e depois do OK.
const { chromium, devices } = require('playwright');
const URL = process.env.APP || 'http://localhost:8765/app/';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const opc = (p, t) => p.evaluate((t) => { const o = [...document.querySelectorAll('.sr-opc')].find(x => x.textContent.trim().startsWith(t)); o.click(); }, t);
const fim = (p) => p.evaluate(() => { const t = document.querySelector('.sr-tela[data-t="2"]'); let f = 0, u = ''; t.querySelectorAll('*').forEach(e => { if (!e.children.length && e.offsetParent && (e.textContent.trim() || /INPUT|BUTTON/.test(e.tagName))) { const b = e.getBoundingClientRect().bottom; if (b > f) { f = b; u = e.textContent.trim().slice(0, 40); } } }); return { f: Math.round(f), u, alto: innerHeight }; });
(async () => { const b = await chromium.launch();
  for (const [w, h] of [[402, 777], [375, 667]]) {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: w, height: h }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
    await p.goto(URL); await p.waitForTimeout(4500);
    await p.click('[data-conhecer]').catch(() => p.mouse.click(195, 250)); await p.waitForTimeout(1500);
    await p.click('[data-pular-nome]'); await p.waitForTimeout(900); await p.click('[data-quem="pessoa"]'); await p.waitForTimeout(1500);
    await opc(p, 'Imóvel'); await p.waitForTimeout(400); await opc(p, 'Imóvel'); await p.waitForTimeout(3500);
    let r = await fim(p); ok(r.f <= r.alto, w + 'x' + h + ': Imóvel lá fora, tela do valor inteira (fim ' + r.f + ', tela ' + r.alto + ', "' + r.u + '")');
    await p.click('.sr-tela.on [data-m="BRL"]'); await p.fill('.sr-tela.on [data-dig]', '850000'); await p.waitForTimeout(400);
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(900);
    r = await fim(p); ok(r.f <= r.alto && /comprariam|US\$/.test(r.u), w + 'x' + h + ': com R$ 850.000 digitado, o campo e a conta em dólar aparecem (fim ' + r.f + ', tela ' + r.alto + ', "' + r.u + '")');
    await p.click('.sr-tela.on [data-dig-ok]'); await p.waitForTimeout(1200);
    r = await fim(p); ok(r.f <= r.alto, w + 'x' + h + ': depois do OK, data e botões na tela (fim ' + r.f + ', tela ' + r.alto + ', "' + r.u + '")');
    await ctx.close();
  }
  console.log(falhas ? 'FALHAS: ' + falhas : 'TUDO CERTO'); await b.close(); process.exit(falhas ? 1 : 0); })();
