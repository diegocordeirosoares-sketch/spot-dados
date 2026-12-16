// 16/12 (Diego: cotação "mais rápida, como a investing.com", e sem o nome da fonte no app).
// No app, com o pregão aberto: a cotação vem do servidor do $pot (/dolar), muda na tela em até 15 s sem esperar
// a conferência do dia (1 min), não pergunta com o app escondido e o nome da fonte não aparece em nenhuma tela.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-cotacao-rapida-app.js
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
(async () => {
  const { chromium, devices } = require('playwright');
  const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-manha.json'), 'utf8'));
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  let taxa = '5.7425', min = 0, pedidos = [], hojeT = 0;
  await ctx.route('**/hoje.json*', r => { hojeT++; r.fulfill({ contentType: 'application/json', body: JSON.stringify(FIX) }); });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => { pedidos.push(Date.now()); r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: taxa, pctChange: '0.1', low: '5.70', high: '5.80', create_date: '2026-12-14 11:' + String(10 + min).padStart(2, '0') + ':05' } }) }); });
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  const nada = []; await ctx.route('**/economia.awesomeapi.com.br/**', r => { nada.push(r.request().url()); r.abort(); });
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: new Date('2026-12-14T11:10:00-03:00').getTime() });
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(3500);
  const preco = () => p.evaluate(() => (document.querySelector('#p-agora .preco') || {}).textContent || '');
  ok(/5,74/.test(await preco()), 'abre com a cotação do servidor: ' + await preco());
  taxa = '5.7811'; min = 1; const antes = hojeT;
  await p.clock.runFor(15500); await p.waitForTimeout(800);
  ok(/5,78/.test(await preco()), 'em 15 s a tela mostra a cotação nova: ' + await preco());
  ok(hojeT === antes, 'para a cotação nova não precisou baixar o dia de novo');
  const at = await p.evaluate(() => (document.querySelector('.atualizado') || {}).textContent || '');
  ok(/11[h:]11/.test(at) && !/min de atraso/.test(at), 'horário novo e sem "até 1 min de atraso": ' + at);
  const n1 = pedidos.length;
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.clock.runFor(46000); await p.waitForTimeout(500);
  ok(pedidos.length === n1, 'com o app escondido não pergunta a cotação (bateria)');
  const tudo = await p.evaluate(() => document.documentElement.innerText + ' ' + document.documentElement.innerHTML);
  ok(!/awesome/i.test(tudo), 'o nome da fonte não aparece no app');
  ok(!nada.length, 'o celular não pergunta mais à fonte direto');
  await b.close();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.log('ERRO', e); process.exit(1); });
