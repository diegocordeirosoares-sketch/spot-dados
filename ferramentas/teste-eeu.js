// Teste do "E eu com isso?" na aba Vem aí e no O que mexeu (07/12, pedido do Diego):
// tocar abre a resposta no mesmo lugar (a tela não pula para o topo); o $pot não fica em cima de texto.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const PASTA = process.argv[2] || '/tmp/teste-eeu'; fs.mkdirSync(PASTA, { recursive: true });
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
(async () => { const b = await chromium.launch();
 for (const [nome, vp] of [['iphone', { width: 390, height: 844 }], ['se', { width: 375, height: 667 }]]) {
 const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: vp, deviceScaleFactor: 2, serviceWorkers: 'block' });
 await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6350', ask: '5.636', pctChange: '-1.28', high: '5.715', low: '5.630', create_date: '2026-12-07 15:30:00' } }) }));
 await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
 const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
 await p.clock.install({ time: new Date('2026-12-07T15:34:00-03:00') });
 await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); if (!sessionStorage.getItem('sem-perfil')) localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 })); });
 await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(6000);
 await p.click('#t-vem'); await p.waitForTimeout(1500);
 const bts = await p.locator('#p-vem [data-eeu]').count();
 ok(bts > 0, nome + ': Vem aí tem "E eu com isso?" (' + bts + ')');
 // rola até o último botão, toca e confere que a tela ficou no lugar
 for (const qual of ['first', 'last']) {
  const bt = p.locator('#p-vem [data-eeu]')[qual]();
  await bt.scrollIntoViewIfNeeded(); await p.evaluate(() => { document.querySelector('#rolagem').scrollTop += 120; }); await p.waitForTimeout(300);
  const antes = await bt.evaluate(e => ({ y: e.getBoundingClientRect().top, s: document.querySelector('#rolagem').scrollTop }));
  const chave = await bt.getAttribute('data-eeu');
  await bt.click(); await p.waitForTimeout(700);
  const depois = await p.evaluate(k => { const e = document.querySelector('#p-vem [data-eeu="' + k + '"]'); return { y: e.getBoundingClientRect().top, s: document.querySelector('#rolagem').scrollTop, aberto: !!(e.nextElementSibling && e.nextElementSibling.classList.contains('eeu')) }; }, chave);
  ok(depois.aberto, nome + ': resposta abriu (' + qual + ')');
  ok(Math.abs(depois.y - antes.y) < 4 && depois.s > 50, nome + ': tela ficou no lugar (botão em ' + Math.round(antes.y) + ' -> ' + Math.round(depois.y) + ', rolagem ' + Math.round(antes.s) + ' -> ' + Math.round(depois.s) + ')');
  if (qual === 'last') { await p.waitForTimeout(1500); await p.screenshot({ path: PASTA + '/' + nome + '-vem-aberto.png' }); }
  await p.locator('#p-vem [data-eeu="' + chave + '"]').click(); await p.waitForTimeout(500);
 }
 // botão evidente: texto claro (não apagado)
 const cor = await p.locator('#p-vem [data-eeu]').first().evaluate(e => getComputedStyle(e).color);
 const lum = (c => { const [r, g, b2] = c.match(/\d+/g).map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b2) / 255; })(cor);
 ok(lum > 0.6, nome + ': botão com texto claro (' + cor + ')');
 // $pot não cobre texto: no alto da Vem aí, depois de rolar e depois de abrir o E eu com isso
 for (const pos of [0, 400, 900, 'eeu']) {
  if (pos === 'eeu') { await p.evaluate(() => { document.querySelector('#rolagem').scrollTop = 700; }); await p.waitForTimeout(1500); await p.locator('#p-vem [data-eeu]').first().click(); } else await p.evaluate(y => { document.querySelector('#rolagem').scrollTop = y; }, pos);
  await p.waitForTimeout(1800);
  const cobre = await p.evaluate(() => {
   const s = document.querySelector('.sw'); if (!s) return 'sem $pot';
   const r = s.querySelector('svg').getBoundingClientRect(), op = +getComputedStyle(s).opacity;
   if (op < 0.45) return ''; // translúcido quando não acha espaço
   const tx = []; const w = document.createTreeWalker(document.querySelector('.pane:not([hidden])'), NodeFilter.SHOW_TEXT);
   while (w.nextNode()) { const n = w.currentNode; if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) { const ix = Math.min(q.right, r.right - 8) - Math.max(q.left, r.left + 8), iy = Math.min(q.bottom, r.bottom - 8) - Math.max(q.top, r.top + 8); if (ix > 4 && iy > 4) tx.push(n.textContent.trim().slice(0, 30)); } }
   return tx.slice(0, 3).join(' | ');
  });
  ok(cobre === '', nome + ': $pot não cobre texto com a tela em ' + pos + (cobre ? ' (cobre: ' + cobre + ')' : ''));
  if (pos === 0) await p.screenshot({ path: PASTA + '/' + nome + '-vem-topo.png' });
 }
 if (nome === 'iphone') {
  // sem o lado escolhido, o link "Me diga o seu lado" abre a escolha do lado (não o Perfil)
  await p.evaluate(() => { sessionStorage.setItem('sem-perfil', '1'); localStorage.removeItem('spot-perfil'); }); await p.reload(); await p.waitForTimeout(5000); await p.click('#t-vem'); await p.waitForTimeout(800);
  await p.locator('#p-vem [data-eeu]').first().click(); await p.waitForTimeout(500);
  await p.locator('[data-meu-lado]').first().click(); await p.waitForTimeout(1200);
  ok(await p.locator('.sr-ini').count() > 0, nome + ': "Me diga o seu lado" abre a escolha do lado');
 }
 await ctx.close(); }
 await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0); })();
