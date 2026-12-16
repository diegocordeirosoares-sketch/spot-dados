// Fotos da Google Play (Android 360x640 @3 = 1080x1920) do app servido em localhost:8765. Uso: node ferramentas/fotos-loja-android.js <pasta>
const { chromium } = require('playwright');
const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
  await ctx.route('https://mesadecambio.goatcounter.com/**', r => r.abort());
  
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('ERRO', e.message));
  await p.addInitScript(() => {
    localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 }));
    localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 6.20, dir: 'acima', criadoEm: Date.now() }]));
  });
  await p.goto('http://localhost:8765/app/'); await p.waitForTimeout(5000);
  await p.screenshot({ path: OUT + '/a-agora.png' });
  await p.evaluate(() => { const r = document.getElementById('rolagem') || document.scrollingElement; r.scrollBy(0, 560); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/b-agora-rolado.png' });
  await p.evaluate(() => { const r = document.getElementById('rolagem') || document.scrollingElement; r.scrollTo(0, 0); });
  const tabs = await p.$$('.doca .tabbar [role=tab]');
  if (tabs[1]) { await tabs[1].click(); await p.waitForTimeout(2500); await p.screenshot({ path: OUT + '/c-mesa.png' }); }
  if (tabs[0]) { await tabs[0].click(); await p.waitForTimeout(800); }
  const s = await p.$('[data-fita="semana"]'); if (s) { await s.click(); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/d-semana.png' }); }
  const al = await p.$('#t-alertas'); if (al) { await al.click(); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/e-alertas.png' }); }
  await b.close();
})();
