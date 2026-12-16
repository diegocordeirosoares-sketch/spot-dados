const { chromium, devices } = require('playwright');
// 15/12 (Diego ficou preso na imagem em tela cheia ao compartilhar): no iPhone, "Salvar a imagem" era um link para a
// imagem com download, que abria a imagem por cima do app sem botão de voltar. Onde o aparelho compartilha arquivos,
// nenhum botão da folha pode levar para fora do app: salvar usa a folha do iPhone e o app continua na mesma página.
// Confere com imagem única (Viés para a abertura) e com sequência (Ata do Copom), na edição fixa de 15/12.
const fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures'); let falhas = 0;
const erro = m => { falhas++; console.log('FALHOU', m); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego' : 'hoje'; r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n + '-2026-12-15.json'), 'utf8') }); });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ status: 503, body: '' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => erro('erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-15T09:00:00-03:00') });
  await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); navigator.canShare = () => true; navigator.share = d => { window.__share = (window.__share || []).concat([d.files ? d.files.length : 0]); return Promise.resolve(); }; });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(7000);
  const url0 = p.url();
  await p.click('#t-mesa'); await p.waitForTimeout(2500);
  for (const alvo of [/Viés para a abertura · 15\/12/i, /Ata do Copom · resultado/i]) {
    const i = await p.evaluate(re => { const l = [...document.querySelectorAll('[data-mesa-enviar]')]; return l.findIndex(e => new RegExp(re, 'i').test((e.closest('li, .mi, article, div') || e).textContent)); }, alvo.source);
    if (i < 0) { erro('card não achado: ' + alvo); continue; }
    await p.evaluate(i => document.querySelectorAll('[data-mesa-enviar]')[i].click(), i);
    await p.waitForSelector('.folha-cartao, .pe-seq img', { timeout: 15000 }); // 15/12: Prévia de encaminhamento (.pe-seq) await p.waitForTimeout(800);
    const links = await p.$$eval('#folha a[download], #folha a[href^="blob:"]', l => l.map(a => a.textContent.trim()));
    if (links.length) erro(alvo + ': a folha tem link que abre a imagem por cima do app: ' + links.join(', '));
    const salvar = p.locator('#folha button', { hasText: /^Salvar/ });
    if (!(await salvar.count())) erro(alvo + ': sem o botão Salvar');
    else {
      await p.evaluate(() => { window.__share = []; }); await salvar.first().click(); await p.waitForTimeout(500);
      const sh = await p.evaluate(() => window.__share);
      if (!sh.length) erro(alvo + ': Salvar não abriu a folha de compartilhar'); else console.log('ok', alvo.source, 'salvar abre a folha com', sh[0], 'imagem(ns)');
    }
    if (p.url() !== url0) erro(alvo + ': o app saiu da página (' + p.url() + ')');
    await p.click('#folha [data-fechar]'); await p.waitForTimeout(400);
    if (!(await p.evaluate(() => !document.querySelector('#folha') || document.querySelector('#folha').hidden || !document.querySelector('#folha .folha-cartao, #folha .pe-seq img')))) erro(alvo + ': a folha não fechou');
  }
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
