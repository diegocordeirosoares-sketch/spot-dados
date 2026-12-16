const { chromium, devices } = require('playwright');
const fs = require('fs');
const saida = process.argv[2] || '/tmp/teste-mesa.png'; let falhas = 0;
// Teste dos cartões da Mesa: todo cartão mostra a foto carregada.
// 14/12 (Diego): a foto vem do banco de imagens do tipo do cartão (app/imagens/banco/<tipo>/): touro no "Por que o dólar subiu",
// urso e gráficos de queda no "caiu", amanhecer na expectativa, Copom, Fed, payroll, CPI e país nos resultados.
const TIPO = c => /expectativa$/.test(c.eti) ? ['expectativa'] : /fechamento$/.test(c.eti) ? ['fechamento'] : /^Por que o d[óo]lar/i.test(c.tit) ? (/^\+/.test(c.num) ? ['subiu'] : /^[−-]/.test(c.num) ? ['caiu'] : ['destaque']) : /destaque do dia|· hoje ·/.test(c.eti) ? ['destaque', 'nova-york', 'china'] : /resultado| · (EUA|Brasil|China)$/.test(c.eti) ? (/copom|selic/i.test(c.tit) ? ['copom'] : /\bfed\b/i.test(c.tit) ? ['fed'] : /payroll/i.test(c.tit) ? ['payroll'] : /cpi|pce/i.test(c.tit) ? ['cpi'] : /EUA/.test(c.eti) ? ['dado-eua'] : /China/.test(c.eti) ? ['dado-china'] : ['dado-brasil']) : null;
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
 await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6480', ask: '5.649', pctChange: '-1.05', high: '5.715', low: '5.645', create_date: '2026-12-07 11:16:00' } }) }));
 let SER = '{"dia":"","pontos":[]}'; try { SER = fs.readFileSync('/tmp/pv/serie-hoje.json', 'utf8'); } catch (e) {} await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? SER : '{}' }));
 const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
 await p.clock.install({ time: new Date('2026-12-07T11:18:00-03:00') });
 await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 })); });
 await p.goto((process.env.APP || 'http://localhost:8765/app/')); await p.waitForTimeout(8000);
 await p.click('#t-mesa'); await p.waitForTimeout(2500);
 const __R = await p.evaluate(async () => { const out = []; for (const c of document.querySelectorAll('.mc')) { const f = c.querySelector('.mc-foto'); let ok = null; if (f) { const u = getComputedStyle(f).backgroundImage.slice(5, -2); ok = await new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = u; }); } out.push({ video: c.classList.contains('mc-video'), eti: c.querySelector('.mc-eti')?.textContent || '', tit: c.querySelector('.mc-cab b')?.textContent || '', num: c.querySelector('.mc-atual strong')?.textContent || '', foto: ok, url: f ? f.style.backgroundImage : '' }); } return out; });
 const cs = __R; if (!cs.length) { falhas++; console.log('FALHOU nenhum cartão'); }
 cs.forEach(c => { if (c.video) return; const m = /imagens\/banco\/([\w-]+)\//.exec(c.url), tp = TIPO(c); const bom = c.foto > 100 && !!m && (!tp || tp.indexOf(m[1]) >= 0); if (!bom) falhas++; console.log(bom ? 'ok' : 'FALHOU', c.eti, '|', c.tit.slice(0, 40), '| foto', c.foto, '|', m ? m[1] : c.url, '| esperado', tp); });
 await p.screenshot({ path: saida });
 const n = await p.locator('.mc').count();
 for (let i = 1; i < n; i++) { await p.evaluate(i => { const c = document.querySelectorAll('.mc')[i]; c.parentNode.scrollLeft = c.offsetLeft - 20; }, i); await p.waitForTimeout(400); await p.screenshot({ path: saida.replace('.png', '-' + i + '.png') }); }
 await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0); })();
