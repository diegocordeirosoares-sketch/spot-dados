const { chromium, devices } = require('playwright');
const fs = require('fs');
// Teste (07/12): textos do Diego na Linha do tempo têm a seta de enviar; o toque não muda a seleção e gera o cartão 1080 de largura.
const PASTA = process.argv[2] || '/tmp/teste-texto'; fs.mkdirSync(PASTA, { recursive: true }); let falhas = 0;
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport:{width:390,height:844}, deviceScaleFactor:2, serviceWorkers:'block' });
 await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6910', ask: '5.692', pctChange: '-0.30', high: '5.715', low: '5.630', create_date: '2026-12-07 18:30:00' } }) }));
 await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType:'application/json', body:'{"dia":"","pontos":[]}' }));
 const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
 await p.clock.install({ time: new Date('2026-12-07T18:38:00-03:00') });
 await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto','1'); localStorage.setItem('spot-apelido-perguntou','1'); localStorage.setItem('spot-perfil-perguntou','1'); localStorage.setItem('spot-instalar-fechado','9999999999999'); localStorage.setItem('spot-usou','{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({lado:'paga',objetivo:'paga',valor:50000})); });
 await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(6000);
 await p.click('#t-mexeu'); await p.waitForTimeout(1500);
 const n = await p.locator('[data-texto-enviar]').count(); if (!n) { falhas++; console.log('FALHA sem seta nos textos do Diego'); } else console.log('ok setas', n);
 await p.screenshot({ path: PASTA + '/1-mexeu.png' });
 const ids = await p.$$eval('[data-texto-enviar]', l => l.map(e => e.dataset.textoEnviar));
 let i = 0;
 for (const id of ids.slice(0, 4)) {
   const sel0 = await p.evaluate(() => document.querySelector('.ev-mexeu.sel')?.dataset.ev);
   await p.locator('[data-texto-enviar="' + id + '"]').click(); await p.waitForTimeout(2500);
   const sel1 = await p.evaluate(() => document.querySelector('.ev-mexeu.sel')?.dataset.ev);
   if (sel0 !== sel1) { falhas++; console.log('FALHA seleção mudou'); }
   const src = await p.getAttribute('.folha-cartao', 'src');
   const png = await p.evaluate(() => { const im = document.querySelector('.folha-cartao'); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png'); }).catch(e => { console.log('erro', e.message); return null; });
   const tam = await p.evaluate(() => { const im = document.querySelector('.folha-cartao'); return im ? [im.naturalWidth, im.naturalHeight] : [0, 0]; }); if (tam[0] !== 1080 || tam[1] < 1350) { falhas++; console.log('FALHA tamanho', tam); } else console.log('ok cartão', id, tam.join('x'));
   if (png) fs.writeFileSync(PASTA + '/cartao-' + (++i) + '.png', Buffer.from(png.split(',')[1], 'base64'));
   if (i === 1) await p.screenshot({ path: PASTA + '/2-folha.png' });
   await p.click('#folha [data-fechar]'); await p.waitForTimeout(500);
 }
 await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0); })();
