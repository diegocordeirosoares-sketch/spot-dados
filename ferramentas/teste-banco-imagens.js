const { chromium, devices } = require('playwright');
// 14/12 (Diego): banco de imagens por tipo de card e imagens próprias da decisão do Copom (Meta Selic) e do Focus.
// 1) cada pasta de app/imagens/banco tem exatamente as fotos que o app conta (BANCO em painel.js);
// 2) enviar o cartão do Copom abre com a imagem da Meta Selic (número igual ao juros.json); o Focus abre com o quadro do Focus;
// 3) número do cartão diferente do oficial: não sai a imagem própria (sem contradição).
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), FIX = path.join(__dirname, 'fixtures'); let falhas = 0;
const ok = (c, m) => { if (!c) falhas++; console.log(c ? 'ok' : 'FALHOU', m); };
const pj = fs.readFileSync(path.join(R, 'app', 'painel.js'), 'utf8'), m = /var BANCO = (\{[^}]+\})/.exec(pj);
const BANCO = m ? Function('return ' + m[1])() : {};
ok(Object.keys(BANCO).length >= 14, 'tipos no banco: ' + Object.keys(BANCO).join(', '));
Object.keys(BANCO).forEach(t => { const d = path.join(R, 'app', 'imagens', 'banco', t), fsx = fs.existsSync(d) ? fs.readdirSync(d).filter(f => /^\d\d\.jpg$/.test(f)) : []; ok(fsx.length === BANCO[t], t + ': ' + fsx.length + ' fotos (app conta ' + BANCO[t] + ')'); });
async function abrir(b, hoje, agora, juros) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego-2026-12-11.json' : hoje; r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n), 'utf8') }); });
  if (juros) await ctx.route(/\/juros\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(juros) }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ status: 503, body: '' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date(agora) });
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-convite-avisos', '{"n":9,"fim":1}'); localStorage.setItem('spot-convite-perfil', '{"n":9}'); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(8000);
  await p.click('#t-mesa'); await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__q = []; ['selic', 'focus'].forEach(nm => { const o = SpotCartaoImagem[nm]; SpotCartaoImagem[nm] = function (info) { window.__q.push({ nm, info: JSON.parse(JSON.stringify(Object.assign({}, info, { focus: info.focus ? { data: info.focus.data } : undefined }))) }); return o.apply(this, arguments); }; }); });
  return { p, ctx };
}
const enviar1 = (p, re, soLinha) => p.evaluate(([re, soLinha]) => { const c = !soLinha && [...document.querySelectorAll('.mesa-cards .mc')].find(x => new RegExp(re).test((x.querySelector('.mc-cab b') || {}).textContent || '')); if (c) { c.querySelector('.mc-env').click(); return 'card'; } const li = [...document.querySelectorAll('.mesa-lista li')].find(l => new RegExp(re).test((l.querySelector('b') || {}).textContent || '')); if (li) { li.querySelector('.mc-env').click(); return 'linha'; } return ''; }, [re, soLinha]);
// 15/12 (Mesa nova): um dia por vez; se o cartão não está no dia aberto, volta pelos dias (‹) até achar
const enviar = async (p, re, soLinha) => {
  for (let i = 0; i < 12; i++) {
    const r = await enviar1(p, re, soLinha); if (r) return r;
    const foi = await p.evaluate(() => { const bt = document.querySelector('[data-mesa-ir][aria-label="Dia anterior"]'); if (!bt || bt.disabled) return false; bt.click(); return true; });
    if (!foi) return r; await p.waitForTimeout(400);
  }
};
(async () => {
  const b = await chromium.launch();
  const J = JSON.parse(fs.readFileSync(path.join(R, 'juros.json'), 'utf8'));
  let { p, ctx } = await abrir(b, 'hoje-2026-12-11.json', '2026-12-13T17:00:00-03:00');
  ok(await enviar(p, 'Decisão de juros no Brasil'), 'achou o cartão do Copom'); await p.waitForTimeout(4000);
  let q = await p.evaluate(() => window.__q);
  ok(q.length === 1 && q[0].nm === 'selic' && q[0].info.v === J.selic.v && q[0].info.data === '2026-12-09', 'Copom abre com a Meta Selic oficial: ' + JSON.stringify(q.map(x => [x.nm, x.info.v, x.info.data])));
  ok(q[0] && /banco\/copom\//.test((q[0].info.foto || {}).url || ''), 'Meta Selic com foto do Copom');
  const fotos = await p.evaluate(() => [...document.querySelectorAll('.cartao-seq img, .ilha-cartao img')].length);
  ok(fotos >= 1, 'folha de enviar mostrou a sequência (' + fotos + ' imagens)');
  await ctx.close();
  ({ p, ctx } = await abrir(b, 'hoje-2026-12-11.json', '2026-12-13T17:00:00-03:00', Object.assign({}, J, { selic: Object.assign({}, J.selic, { v: 14.25 }) })));
  await enviar(p, 'Decisão de juros no Brasil'); await p.waitForTimeout(4000);
  q = await p.evaluate(() => window.__q); ok(q.length === 0, 'número diferente do oficial: sem imagem da Meta Selic');
  await ctx.close();
  if (fs.existsSync(path.join(R, 'focus.json'))) {
    const FO = JSON.parse(fs.readFileSync(path.join(R, 'focus.json'), 'utf8'));
    ({ p, ctx } = await abrir(b, 'hoje-2026-12-14-pregao.json', FO.data.slice(0, 8) + String(+FO.data.slice(8) + 3).padStart(2, '0') + 'T12:00:00-03:00'));
    const ach = await enviar(p, '^Boletim Focus', true); await p.waitForTimeout(4000);
    q = await p.evaluate(() => window.__q);
    ok(!ach || (q.length === 1 && q[0].nm === 'focus'), 'Focus abre com o quadro do Focus (' + (ach || 'sem linha do Focus nesta data') + ')');
    await ctx.close();
  }
  await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0);
})();
