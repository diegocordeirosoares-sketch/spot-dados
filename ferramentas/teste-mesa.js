const { chromium, devices } = require('playwright');
const fs = require('fs');
const saida = process.argv[2] || '/tmp/teste-mesa.png'; let falhas = 0;
// Teste dos cartões da Mesa: todo dia que tem foto em fotos/mesa.json mostra a foto carregada, com crédito da Agência Brasil.
const MESA = JSON.parse(fs.readFileSync(require('path').join(__dirname, '..', 'fotos', 'mesa.json'), 'utf8')).dias;
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
 await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6480', ask: '5.649', pctChange: '-1.05', high: '5.715', low: '5.645', create_date: '2026-12-07 11:16:00' } }) }));
 let SER = '{"dia":"","pontos":[]}'; try { SER = fs.readFileSync('/tmp/pv/serie-hoje.json', 'utf8'); } catch (e) {} await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? SER : '{}' }));
 const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
 await p.clock.install({ time: new Date('2026-12-07T11:18:00-03:00') });
 await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 })); });
 await p.goto((process.env.APP || 'http://localhost:8765/app/')); await p.waitForTimeout(8000);
 await p.click('#t-mesa'); await p.waitForTimeout(2500);
 const __R = await p.evaluate(async () => { const out = []; for (const c of document.querySelectorAll('.mc')) { const f = c.querySelector('.mc-foto'); let ok = null; if (f) { const u = getComputedStyle(f).backgroundImage.slice(5, -2); ok = await new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = u; }); } out.push({ dia: c.dataset.mesaDia || '', dado: / · \d\dH\d\d/.test(c.querySelector('.mc-eti')?.textContent || ''), eti: c.querySelector('.mc-eti')?.textContent, foto: ok, cred: c.querySelector('.mc-cred')?.textContent || '' }); } return out; });
 const cs = __R; if (!cs.some(c => c.foto > 100 && c.cred)) { falhas++; console.log('FALHOU nenhum cartão com foto'); } cs.forEach(c => { const deve = c.dia && (c.dado ? Object.keys(MESA).some(k => k.startsWith(c.dia + ':')) : MESA[c.dia]); const bom = !deve || (c.foto > 100 && /\/Agência Brasil$/.test(c.cred)); if (!bom) falhas++; console.log(bom ? 'ok' : 'FALHOU', c.eti, '| foto', c.foto, '|', c.cred); });
 await p.screenshot({ path: saida });
 const n = await p.locator('.mc').count();
 for (let i = 1; i < n; i++) { await p.evaluate(i => { const c = document.querySelectorAll('.mc')[i]; c.parentNode.scrollLeft = c.offsetLeft - 20; }, i); await p.waitForTimeout(400); await p.screenshot({ path: saida.replace('.png', '-' + i + '.png') }); }
 await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0); })();
