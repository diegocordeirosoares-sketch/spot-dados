const { chromium, devices } = require('playwright');
const fs = require('fs'); fs.mkdirSync('/tmp/pv/W', { recursive: true });
// Teste do envio do cartão da Mesa como imagem: cada seta gera a imagem, o Enviar chama o compartilhar, Fechar fecha.
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
 await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6350', ask: '5.636', pctChange: '-1.28', high: '5.715', low: '5.63', create_date: '2026-12-07 13:20:00' } }) }));
 let SER = '{"dia":"","pontos":[]}'; try { SER = fs.readFileSync('/tmp/pv/serie-hoje.json', 'utf8'); } catch (e) {} await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? SER : '{}' }));
 const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
 await p.clock.install({ time: new Date('2026-12-07T14:20:00-03:00') });
 await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); navigator.canShare = () => true; navigator.share = () => { window.__compartilhou = (window.__compartilhou || 0) + 1; return Promise.resolve(); }; });
 await p.goto('http://localhost:8765/app/'); await p.waitForTimeout(8000);
 await p.click('#t-mesa'); await p.waitForTimeout(2500);
 await p.evaluate(() => { const c = document.querySelectorAll('.mc')[1]; c.parentNode.scrollLeft = c.offsetLeft - 20; }); await p.waitForTimeout(500);
 await p.screenshot({ path: '/tmp/pv/W/e-card.png' });
 await p.evaluate(() => { document.getElementById('rolagem').scrollTop = 180; }); await p.waitForTimeout(600);
 await p.screenshot({ path: '/tmp/pv/W/e-card2.png' });
 const n = await p.locator('[data-cartao-enviar]').count(); console.log('setas', n);
 for (let i = 0; i < n; i++) {
   await p.evaluate(i => document.querySelectorAll('[data-cartao-enviar]')[i].click(), i);
   await p.waitForSelector('.folha-cartao', { timeout: 8000 });
   await p.waitForTimeout(500);
   if (i === 0) { await p.screenshot({ path: '/tmp/pv/W/e-folha.png' }); await p.click('[data-cartao-ir]'); console.log('compartilhou', await p.evaluate(() => window.__compartilhou)); }
   const b64 = await p.evaluate(() => { const im = document.querySelector('.folha-cartao'); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png').split(',')[1]; });
   fs.writeFileSync('/tmp/pv/W/e-img-' + i + '.png', Buffer.from(b64, 'base64'));
   await p.click('[data-fechar]'); await p.waitForTimeout(500);
   console.log('fechou', await p.evaluate(() => !document.querySelector('#folha') || document.querySelector('#folha').hidden));
 }
 await b.close(); })();
