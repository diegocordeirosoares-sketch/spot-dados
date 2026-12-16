// 09/12 (Diego): passando o dedo pelo gráfico (Dia e Semana), ao passar por um ponto de notícia, o texto de cima mostra a notícia;
// tocando no ponto, também.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const SERIE = process.env.SERIE_DIR || '/tmp/pv/tmp-serie-copia';
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => { const dia = new URL(r.request().url()).searchParams.get('dia'); const f = dia && path.join(SERIE, dia + '.json');
    r.fulfill({ contentType: 'application/json', body: f && fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '{"dia":"","pontos":[]}' }); });
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999');
    localStorage.setItem('spot-recados', JSON.stringify({ dia: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), calar: 1, ja: {} })); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5500);
  const texto = () => p.evaluate(() => (document.querySelector('#conversa') || {}).textContent.replace(/\s+/g, ' '));
  const arrastar = async () => {
    const r = await p.evaluate(() => { const f = document.querySelector('#fig').getBoundingClientRect(); return { x: f.left, y: f.top + f.height * 0.45, w: f.width }; });
    await p.mouse.move(r.x + 40, r.y); await p.mouse.down(); const vistos = new Set();
    for (let x = r.x + 40; x < r.x + r.w - 10; x += 4) { await p.mouse.move(x, r.y); const t = await texto(); if (/(Seg|Ter|Qua|Qui|Sex) \d{2}, \d+h|às \d+h\d+/.test(t)) vistos.add(t.slice(-120)); }
    await p.mouse.up(); return [...vistos];
  };
  // Semana
  await p.evaluate(() => [...document.querySelectorAll('.fita-seg button')].find(e => /Semana/.test(e.textContent)).click()); await p.waitForTimeout(1500);
  const nf = await p.evaluate(() => (window.ARR_FATOS = document.querySelectorAll('[data-sem-fato]').length));
  ok(nf > 0, 'Semana tem ' + nf + ' pontos de notícia');
  const antes = await texto();
  const vs = await arrastar(); console.log('  ' + vs.slice(0, 3).join('\n  '));
  ok(vs.length > 0 && vs.some(t => t !== antes), 'Semana: passar o dedo pelos pontos mostra a notícia em cima');
  await p.waitForTimeout(400);
  await p.evaluate(() => { const g = document.querySelector('[data-sem-fato="0"] .hit-zone'); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await p.waitForTimeout(400);
  const t1 = await texto(); ok(/seg|ter|qua|qui|sex|às/i.test(t1) && t1 !== antes, 'Semana: tocar no ponto mostra a notícia: ' + t1.slice(0, 110));
  await p.screenshot({ path: process.env.SHOT || '/tmp/pv/ponto-semana.png' });
  // Dia
  await p.evaluate(() => [...document.querySelectorAll('.fita-seg button')].find(e => /Dia/.test(e.textContent)).click()); await p.waitForTimeout(1500);
  const nd = await p.evaluate(() => document.querySelectorAll('#fig .market-point').length);
  if (nd) { const vd = await arrastar(); ok(vd.length > 0, 'Dia: passar o dedo pelos pontos mostra a notícia em cima'); }
  else console.log('  (Dia sem pontos de notícia agora)');
  // Dia de um pregão inteiro (08/12, 18h), para ter pontos de notícia
  const c2 = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await c2.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
  await c2.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => { const f = path.join(SERIE, '2026-12-08.json'); r.fulfill({ contentType: 'application/json', body: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '{"dia":"","pontos":[]}' }); });
  await c2.route(/\/hoje\.json/, r => r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(__dirname, '..', 'historico', 'hoje-2026-12-08.json'), 'utf8') }));
  const p2 = await c2.newPage(); await p2.clock.install({ time: new Date('2026-12-08T18:00:00-03:00') });
  await p2.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999'); localStorage.setItem('spot-recados', JSON.stringify({ dia: '2026-12-08', calar: 1, ja: {} })); });
  await p2.goto(process.env.APP || 'http://localhost:8765/app/'); await p2.waitForTimeout(6000);
  const n2 = await p2.evaluate(() => document.querySelectorAll('#fig .market-point').length); ok(n2 > 0, 'Dia de 08/12 tem ' + n2 + ' pontos');
  const r2 = await p2.evaluate(() => { const f = document.querySelector('#fig').getBoundingClientRect(); return { x: f.left, y: f.top + f.height * 0.6, w: f.width }; });
  const tx2 = () => p2.evaluate(() => (document.querySelector('#conversa') || {}).textContent.replace(/\s+/g, ' '));
  await p2.mouse.move(r2.x + 40, r2.y); await p2.mouse.down(); const vd = new Set();
  for (let x = r2.x + 40; x < r2.x + r2.w - 10; x += 4) { await p2.mouse.move(x, r2.y); const t = await tx2(); const m = /às \d+h\d*/.exec(t); if (m) vd.add(t.slice(-110)); }
  await p2.mouse.up(); console.log('  ' + [...vd].slice(0, 3).join('\n  '));
  ok(vd.size >= 2, 'Dia: passar o dedo mostra as notícias em cima (' + vd.size + ')');
  await p2.screenshot({ path: '/tmp/pv/ponto-dia.png' });
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
