// 17/12 (Diego): o valor simulado no "Fazer a conta" (ex.: US$ 1 milhão) não aparecia em lugar nenhum como conta.
// Agora o botão "Anotar como conta" abre a Nova conta do Meu dólar já com o tipo, o valor e a moeda; a pessoa põe a data
// e a conta entra na lista de vencimentos (spot-vencs). Exportação vira "Receber"; em reais continua em reais.
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FX = n => fs.readFileSync(path.join(__dirname, 'fixtures', n));
const SHOT = process.env.SHOT;
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 777 }, deviceScaleFactor: SHOT ? 2 : 1, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: FX('hoje-mesa-2026-12-17.json') }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: FX('diego-mesa-2026-12-17.json') }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-17T15:10:00-03:00').getTime() });
  await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 }));
    const em = Date.now() - 4 * 864e5;
    localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'importacao', valor: 0, cotAnotada: 5.79, em }));
    localStorage.setItem('spot-vencs', JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 100000, data: '2027-01-01', desc: '', cotAnotada: 5.79, em }])); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.clock.runFor(4000); await p.waitForTimeout(200); }
  const ev = async (js, w = 700) => { await p.evaluate(js); await p.waitForTimeout(w); };
  const vencs = () => p.evaluate(() => JSON.parse(localStorage.getItem('spot-vencs') || '[]'));
  const abrirCalc = async () => { await ev("document.querySelector('#t-meu').click()", 1200); await ev("document.querySelector('#p-meu [data-calc]').click()", 1000); };

  // 1) importação de US$ 1 milhão
  await abrirCalc();
  ok(await p.$('#calc-anotar'), 'o Fazer a conta tem o botão "Anotar como conta"');
  await p.fill('#calc-valor', '1.000.000'); await p.waitForTimeout(300);
  await ev("document.querySelector('[data-tipo=\"importacao\"]').click()", 300);
  const vis = await p.evaluate(() => { const r = document.querySelector('#calc-anotar').getBoundingClientRect(); return r.bottom <= innerHeight && r.height > 30; });
  ok(vis, 'o botão aparece na folha sem rolar');
  if (SHOT) await p.screenshot({ path: SHOT + '-1.png' });
  await ev("document.querySelector('#calc-anotar').click()", 1200);
  const form = await p.evaluate(() => { const f = document.querySelector('.md-nova'); if (!f) return null; return { valor: f.querySelector('#f-valor').value, cur: f.querySelector('#f-valor').dataset.cur, tipo: (f.querySelector('[data-f-tipo].on') || {}).dataset?.fTipo, data: f.querySelector('#f-data').value }; });
  ok(form, 'abre a Nova conta do Meu dólar');
  ok(form && form.valor === '1.000.000' && form.cur === 'USD', 'valor e moeda da simulação já preenchidos (' + (form && form.valor + ' ' + form.cur) + ')');
  ok(form && form.tipo === 'pagar', 'importação vira "Pagar ou enviar" (' + (form && form.tipo) + ')');
  ok(form && !form.data, 'a data fica para a pessoa escolher');
  await p.evaluate(() => { const i = document.querySelector('#f-data'); i.value = '2027-03-15'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  if (SHOT) await p.screenshot({ path: SHOT + '-2.png' });
  await ev("document.querySelector('#f-ok').click()", 900);
  let l = await vencs(), nova = l.find(x => x.id !== 'v1');
  ok(nova && nova.valor === 1000000 && nova.tipo === 'pagar' && nova.lado === 'paga' && nova.data === '2027-03-15' && !nova.moeda, 'a conta de US$ 1 milhão entra nos vencimentos com a data');
  ok(l.find(x => x.id === 'v1'), 'a conta que já existia continua');
  if (SHOT) await p.screenshot({ path: SHOT + '-3.png' });
  await ev("document.querySelector('[data-fechar]') && document.querySelector('[data-fechar]').click()", 600);
  const topo = await p.evaluate(() => (document.querySelector('#p-meu .mu-hero') || {}).textContent || '');
  ok(/100 mil/.test(topo), 'o Meu dólar segue mostrando a que vence primeiro (100 mil de 01/01)');

  // 2) exportação em reais vira "Receber" em reais; Cancelar não deixa o valor preso para a próxima Nova conta
  await ev("document.querySelector('[data-fechar]') && document.querySelector('[data-fechar]').click()", 400);
  await ev("document.querySelector('#t-agora').click()", 600);
  await abrirCalc();
  await ev("document.querySelector('[data-tipo=\"exportacao\"]').click()", 300);
  await ev("document.querySelector('[data-moeda-bt][data-m=\"BRL\"]').click()", 300);
  await p.fill('#calc-valor', '500.000'); await p.waitForTimeout(300);
  await ev("document.querySelector('#calc-anotar').click()", 1200);
  const f2 = await p.evaluate(() => { const f = document.querySelector('.md-nova'); return f && { valor: f.querySelector('#f-valor').value, cur: f.querySelector('#f-valor').dataset.cur, tipo: (f.querySelector('[data-f-tipo].on') || {}).dataset?.fTipo }; });
  ok(f2 && f2.tipo === 'receber' && f2.cur === 'BRL' && f2.valor === '500.000', 'exportação em reais abre como "Receber" em R$ 500.000 (' + JSON.stringify(f2) + ')');
  await ev("document.querySelector('.md-nova [data-md-form=\"\"]').click()", 500);
  await ev("document.querySelector('[data-md-form=\"venc\"]') && document.querySelector('[data-md-form=\"venc\"]').click()", 500);
  const f3 = await p.evaluate(() => { const f = document.querySelector('.md-nova #f-valor'); return f ? f.value : null; });
  ok(f3 === '' || f3 === null, 'depois de Cancelar, a próxima Nova conta abre vazia');
  ok((await vencs()).length === 2, 'Cancelar não anota nada');
  await b.close(); console.log(falhas ? 'FALHAS: ' + falhas : 'TUDO CERTO'); process.exit(falhas ? 1 : 0);
})();
