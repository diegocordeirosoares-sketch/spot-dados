// 12/12 (Diego): no campo do alerta, digitar 600 gravava 60.00. O campo de taxa põe a vírgula sozinho e trava a faixa.
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-recados', JSON.stringify({ calar: 1, dia: new Date().toISOString().slice(0, 10), ja: {} })); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4000);
  await p.click('.fita-faixa .graf-alerta'); await p.waitForTimeout(800);
  const inp = p.locator('#alerta-valor');
  for (const [dig, quer] of [['600', '6,00'], ['5745', '5,745'], ['57450', '5,745'], ['6.00', '6,00'], ['5,7', '5,7'], ['60000', '6,000'], ['0600', '6,00']]) {
    await inp.click(); await inp.fill(''); await inp.pressSequentially(dig); ok(await inp.inputValue() === quer, 'digitou ' + dig + ' → ' + await inp.inputValue() + ' (esperado ' + quer + ')');
  }
  await inp.fill(''); await inp.pressSequentially('600'); await p.click('[data-passo="1"]'); ok(await inp.inputValue() === '6,01', '+ depois de 6,00 → ' + await inp.inputValue());
  await inp.fill(''); await inp.pressSequentially('900'); await p.click('#alerta-criar'); await p.waitForTimeout(300);
  ok(/entre R\$/.test(await p.textContent('#alerta-msg')), 'fora da faixa avisa: ' + await p.textContent('#alerta-msg'));
  const ta = await p.evaluate(() => getComputedStyle(document.querySelector('.cp-bt')).touchAction); ok(ta === 'manipulation', 'botão + sem zoom de toque duplo (' + ta + ')');
  const vp = await p.evaluate(() => document.querySelector('meta[name=viewport]').content); ok(/maximum-scale=1/.test(vp), 'viewport sem aproximar: ' + vp);
  console.log('falhas: ' + falhas); await b.close(); process.exit(falhas ? 1 : 0);
})();
