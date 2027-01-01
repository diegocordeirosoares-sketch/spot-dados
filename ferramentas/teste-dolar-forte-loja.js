// 31/12 (Diego: "Aceitar dólar acima 3%"): também na tela da loja, o preço de um dia forte entra quando se confirma (variação da
// fonte, leitura anterior ou linha do dia do servidor). Número solto e absurdo continuam fora. O alerta batido aparece com o preço novo.
// Rodar: (python3 -m http.server 8765 &) ; node ferramentas/teste-dolar-forte-loja.js
const fs = require('fs'), path = require('path'), { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-manha.json'), 'utf8')), REF = FIX.cotacao.valor || FIX.cotacao.fechamentoAnterior;
const br = x => x.toFixed(4).slice(0, 4).replace('.', ',');
(async () => {
  const b = await chromium.launch();
  async function abre(o) {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), J = x => ({ contentType: 'application/json', body: JSON.stringify(x) });
    await ctx.route('**/hoje.json*', r => r.fulfill(J(FIX)));
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => o.preco ? r.fulfill(J({ USDBRL: { bid: String(o.preco), pctChange: o.pct, low: '5.5', high: '6.2', create_date: '2026-12-14 11:10:05' } })) : r.abort());
    await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill(J({ dia: o.serie ? '2026-12-14' : '', pontos: (o.serie || []).map(([h, v]) => ({ em: '2026-12-14T' + h + ':00-03:00', valor: v })) })));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-14T11:10:20-03:00').getTime() });
    await p.addInitScript(l => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); for (const k in l) localStorage.setItem(k, JSON.stringify(l[k])); }, o.ls || {});
    await p.goto(process.env.APP || 'http://localhost:8765/app/');
    await p.waitForFunction(() => /\d,\d\d/.test((document.querySelector('#p-agora .preco') || {}).textContent || ''), null, { timeout: 30000 }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ preco: document.querySelector('#p-agora .preco').textContent, alertas: JSON.parse(localStorage.getItem('spot-alertas') || '[]').length })); await ctx.close(); return r;
  }
  const alto = +(REF * 1.05).toFixed(4), baixo = +(REF * .95).toFixed(4), louco = +(REF * 1.3).toFixed(4);
  const antes = x => ({ 'spot-viva': { data: '2026-12-14', valor: x, variacaoPct: null, observadoEm: '2026-12-14T11:05:00-03:00', fonte: 'Dólar à vista', pontos: [{ em: '2026-12-14T11:05:00-03:00', valor: x }] } });
  const al = { 'spot-alertas': [{ valor: +(REF * 1.04).toFixed(2), dir: 'acima', criadoEm: Date.parse('2026-12-14T09:00:00-03:00') }] };
  for (const [nm, o, sim] of [
    ['sobe 5% e a variação da fonte confirma', { preco: alto, pct: '5.0' }, alto], ['cai 5% e a leitura anterior confirma', { preco: baixo, ls: antes(baixo) }, baixo],
    ['sem a fonte, a linha do servidor confirma', { serie: [['11:00', alto], ['11:05', alto]] }, alto], ['um número solto', { preco: alto, pct: '0.2' }, 0],
    ['30% é erro, mesmo confirmado', { preco: louco, pct: '30', ls: antes(louco) }, 0]]) {
    const { preco } = await abre(o); ok(sim ? preco.includes(br(sim)) : !preco.includes(br(alto)) && !preco.includes(br(louco)), nm + ': ' + preco);
  }
  ok((await abre({ preco: alto, pct: '5.0', ls: al })).alertas === 0, 'o alerta bate com o preço do dia forte');
  ok((await abre({ preco: alto, pct: '0.2', ls: al })).alertas === 1, 'um número solto não bate o alerta');
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
