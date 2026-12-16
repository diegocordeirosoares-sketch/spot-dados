// 09/12 (Diego): a Semana pulou a terça e começou na quinta anterior. Deve ir de segunda a sexta da semana, sem faltar dia,
// mesmo quando o arquivo de ontem ainda não saiu (o app monta o dia com a linha do servidor e busca de novo depois).
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const SERIE = process.env.SERIE_DIR || '/tmp/pv/tmp-serie-copia';
(async () => { const b = await chromium.launch();
  const rodar = async (semArquivoOntem) => {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
    let arquivo = !semArquivoOntem;
    await ctx.route(/historico\/hoje-2026-12-08\.json/, r => arquivo ? r.continue() : r.fulfill({ status: 404, body: '' }));
    await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => {
      const dia = new URL(r.request().url()).searchParams.get('dia'); const f = dia && path.join(SERIE, dia + '.json');
      r.fulfill({ contentType: 'application/json', body: f && fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '{"dia":"","pontos":[]}' });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999');
      localStorage.setItem('spot-recados', JSON.stringify({ dia: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), calar: 1, ja: {} })); });
    await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
    await p.evaluate(() => [...document.querySelectorAll('.fita-seg button')].find(e => /Semana/.test(e.textContent)).click()); await p.waitForTimeout(1500);
    const cols = () => p.evaluate(() => [...document.querySelectorAll('.fita .fl-sem, .fita [class*="sem-"] small, .fita .fs-dia')].map(e => e.textContent.trim()));
    const svgTxt = () => p.evaluate(() => [...document.querySelectorAll('.fita .fita-dia small')].map(t => t.textContent.trim()));
    return { p, ctx, cols, svgTxt, chegar: () => { arquivo = true; } };
  };
  let r = await rodar(false); let d = await r.svgTxt(); console.log('dias:', d.join(' | '));
  ok(/^SEG 07/i.test(d[0] || ''), 'Semana começa na segunda 07'); ok(d.some(x => /^TER 08/i.test(x)), 'tem a terça 08'); ok(!d.some(x => /^(QUI 03|SEX 04)/i.test(x)), 'sem dias da semana passada');
  await r.p.screenshot({ path: process.env.SHOT || '/tmp/pv/semana-ok.png' });
  await r.p.click('#t-mesa'); await r.p.waitForTimeout(1200);
  const cab = await r.p.evaluate(() => document.querySelector('.mesa-so-semana').textContent.trim());
  ok(/^Semana 07\/12 a/.test(cab), 'Mesa: semana começa na segunda (' + cab + ')'); await r.ctx.close();
  r = await rodar(true); d = await r.svgTxt(); console.log('sem arquivo de ontem:', d.join(' | '));
  ok(/^SEG 07/i.test(d[0] || '') && d.some(x => /^TER 08/i.test(x)), 'sem o arquivo de ontem, a terça vem da linha do servidor');
  await r.ctx.close(); await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
