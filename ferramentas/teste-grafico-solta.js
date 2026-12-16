// 12/12 (Diego): depois de passar o dedo no gráfico (ou tocar num ponto), ficavam duas taxas no gráfico parado.
// Ao soltar, some a etiqueta do arraste; a do ponto tocado some em 7 s. Parado, só a taxa de agora.
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
  // Edição fixa de sexta 11/12 (5 pontos na linha). O hoje.json da raiz muda todo dia e, na manhã de segunda, vem sem linha.
  const FIX = require('path').join(__dirname, 'fixtures', 'hoje-2026-12-11.json');
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: require('fs').readFileSync(FIX, 'utf8') }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-recados', JSON.stringify({ calar: 1, dia: new Date().toISOString().slice(0, 10), ja: {} })); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4000);
  const tags = () => p.evaluate(() => [...document.querySelectorAll('#fig .tag-valor')].filter(t => t.getBoundingClientRect().width).length);
  const fig = await p.locator('#fig').boundingBox();
  const y = fig.y + fig.height / 2;
  await p.mouse.move(fig.x + 30, y); await p.mouse.down(); for (let x = 30; x < fig.width - 20; x += 12) await p.mouse.move(fig.x + x, y); await p.mouse.up();
  await p.mouse.click(fig.x + fig.width * 0.4, y); // clique atrasado depois do arraste
  await p.waitForTimeout(600);
  ok(!(await p.$('.arr-info')), 'soltou: some a etiqueta do arraste');
  const pt = await p.$('#fig .market-point'); if (pt) { await pt.click({ force: true }); await p.waitForTimeout(500); ok(await tags() <= 2, 'tocou num ponto: etiqueta do ponto aparece'); }
  await p.waitForTimeout(7800);
  // 15/12 (Diego, Agora nova): parado, o gráfico não mostra a taxa fixa no quadrinho branco (ela já está no topo).
  const nova = await p.evaluate(() => document.body.classList.contains('ag2'));
  ok(await tags() === (nova ? 0 : 1), 'parado: ' + (nova ? 'nenhuma taxa fixa' : 'só uma taxa') + ' no gráfico (' + await tags() + ')');
  console.log('falhas: ' + falhas); await b.close(); process.exit(falhas ? 1 : 0);
})();
