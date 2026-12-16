const { chromium, devices } = require('playwright');
const modo = 'todos', saida = 'x'; let falhas = 0;
// Teste do arraste na linha do gráfico: rodar antes de cada subida (servidor em 8765).
// Usa /tmp/pv/serie-hoje.json se existir.
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block', recordVideo: saida.endsWith('.webm') ? { dir: '/tmp/pv/vid', size: { width: 390, height: 844 } } : undefined });
 await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6480', ask: '5.649', pctChange: '-1.05', high: '5.715', low: '5.645', create_date: '2026-12-07 11:16:00' } }) }));
 let SER = '{"dia":"","pontos":[]}'; try { SER = require('fs').readFileSync('/tmp/pv/serie-hoje.json', 'utf8'); } catch (e) {} await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? SER : '{}' }));
 const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
 await p.clock.install({ time: new Date('2026-12-07T11:18:00-03:00') });
 await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 })); localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 5.732, dir: 'acima' }])); });
 await p.goto((process.env.APP || 'http://localhost:8765/app/')); await p.waitForTimeout(9000);
 const modos = modo === 'todos' ? ['dia', 'semana', 'mes', 'ano'] : [modo];
 for (const m of modos) {
   if (m !== 'dia') { await p.click('[data-fita="' + m + '"]').catch(async () => { await p.click('text=' + { semana: 'Semana', mes: 'Mês', ano: 'Ano' }[m]); }); await p.waitForTimeout(2500); }
   const r = await p.evaluate(() => { const b = document.getElementById('fig').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
   const y = r.y + r.h * 0.6, cdp = await ctx.newCDPSession(p);
   const toque = async (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
   await toque('touchStart', r.x + 30); await p.waitForTimeout(80);
   const passos = 40;
   for (let k = 0; k <= passos; k++) { await toque('touchMove', r.x + 30 + (r.w - 50) * (k / passos)); await p.waitForTimeout(45); if (k === 22 && saida.endsWith('.png')) { await p.screenshot({ path: saida.replace('.png', '-' + m + '.png') }); } }
   for (let k = passos; k >= 10; k -= 2) { await toque('touchMove', r.x + 30 + (r.w - 50) * (k / passos)); await p.waitForTimeout(40); }
   const info = await p.evaluate(() => { const i = document.querySelector('.arr-info'); return i ? i.textContent : null; });
   await toque('touchEnd'); await p.waitForTimeout(400);
   const limpo = await p.evaluate(() => !document.querySelector('.arr-guia') && !document.querySelector('.arr-info') && !document.querySelector('#folha'));
   console.log(m, 'info:', info, 'limpo:', limpo); if (!info || !limpo) falhas++;
   await p.waitForTimeout(700);
 }
 await ctx.close(); await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0); })();
