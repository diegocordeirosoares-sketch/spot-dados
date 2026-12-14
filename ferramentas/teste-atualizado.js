// "Atualizado às" do topo (09/12, bug do Diego): sem a AwesomeAPI o app mostrava o fechamento da véspera
// como se fosse de hoje ("Atualizado às 17h00"). Agora: AwesomeAPI (até 1 min), servidor (até 5 min) ou "Fechamento de dd/mm".
const { chromium, devices } = require('playwright');
// 14/12: hoje.json fixo (sexta 11/12, fechou 17h). O da raiz muda todo dia e derrubava o teste (regra 8 do QUALIDADE.md)
const FIX = require('fs').readFileSync(require('path').join(__dirname, 'fixtures/hoje-2026-12-11.json'), 'utf8');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const AGORA = new Date('2026-12-09T10:15:00-03:00').getTime();
const serie = { dia: '2026-12-09', pontos: [{ em: '2026-12-09T09:00:00-03:00', valor: 5.712 }, { em: '2026-12-09T09:40:00-03:00', valor: 5.715 }, { em: '2026-12-09T10:10:00-03:00', valor: 5.6861 }] };
const awe = { USDBRL: { bid: '5.6933', pctChange: '-0.3', low: '5.68', high: '5.717', create_date: '2026-12-09 10:14:30' } };
async function abrir(b, modo, foto) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: FIX }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => modo === 'awe' ? r.fulfill({ contentType: 'application/json', body: JSON.stringify(awe) }) : r.fulfill({ status: 429, body: '{}' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(modo === 'nada' ? { dia: '', pontos: [] } : serie) }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: AGORA });
  await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1}'); localStorage.setItem('spot-apelido', 'diego'); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
  const t = await p.evaluate(() => { const e = document.querySelector('.atualizado'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
  if (foto) await p.screenshot({ path: foto, clip: { x: 0, y: 0, width: 390, height: 300 } });
  await ctx.close(); return t;
}
(async () => { const b = await chromium.launch(), F = process.env.FOTOS;
  let t = await abrir(b, 'awe', F && F + '/a.png'); ok(/Atualizado às 10h14/.test(t) && /10h14,? ?até 1 min de atraso/.test(t), 'AwesomeAPI: ' + t);
  t = await abrir(b, 'servidor', F && F + '/b.png'); ok(/Atualizado às 10h10/.test(t) && /10h10,? ?até 5 min de atraso/.test(t), 'sem AwesomeAPI, vem do servidor: ' + t);
  t = await abrir(b, 'nada', F && F + '/c.png'); ok(/^Fechou às 17h00,? ?de \d{2}\/\d{2}, sem a de hoje/.test(t) && !/Atualizado/.test(t), 'sem nenhum, diz que é o fechamento: ' + t);
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
