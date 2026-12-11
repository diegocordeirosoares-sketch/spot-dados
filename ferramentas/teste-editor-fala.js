// Editor de vídeo com a fala gravada do Diego (11/12, motion versão 2): abre a fala com o tempo de cada palavra,
// confere frases, celular 3D com a tela do app, trajeto, marca, nenhum corte de largura em vários tamanhos de tela.
// Uso: REPO_EDICAO=/tmp/raw PRONTOS=... SAIDA=/tmp/x/ ESCALA=2 node ferramentas/teste-editor-fala.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'evf-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/', ID = process.env.FALA || '20261211-diego-fala';
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(process.env.ESCALA || 1), timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(30000);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept());
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload(); await p.waitForTimeout(600);
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForSelector('#in-semana .pl-dia'); await p.waitForTimeout(600);
  await p.evaluate(() => { location.hash = 'editor'; }); await p.waitForSelector('.ev-fr'); await p.waitForTimeout(3000);
  const sel = await p.$eval('#ev-video', s => s.value); if (sel !== ID) falhas.push('editor não abriu na fala gravada (abriu ' + sel + ')');
  const n = await p.$$eval('.ev-fr', l => l.length); if (n !== 11) falhas.push('fala com ' + n + ' frases');
  const ir = t => p.evaluate(t => { const s = document.querySelector('#ev-scrub'); s.value = t; s.dispatchEvent(new Event('input')); }, t);
  const claros = (x0, y0, x1, y1) => p.evaluate(([x0, y0, x1, y1]) => { const c = document.querySelector('#ev-c').getContext('2d'); let n = 0; for (let y = y0; y < y1; y += 10) for (let x = x0; x < x1; x += 10) { const d = c.getImageData(x, y, 1, 1).data; if (d[0] + d[1] + d[2] > 420) n++; } return n; }, [x0, y0, x1, y1]);
  for (const [t, nome, area] of [[2.8, 'texto digitando', [80, 180, 1000, 900]], [6.2, 'número', [80, 400, 1000, 800]], [11.4, 'celular e cartões', [60, 100, 1060, 900]], [16.4, 'número 15 meses', [80, 400, 1000, 800]], [24.0, 'trajeto', [80, 120, 1000, 900]], [30.0, 'marca', [200, 380, 900, 760]]]) {
    await ir(t); await p.waitForTimeout(700);
    if (await claros(...area) < 30) falhas.push(nome + ' não apareceu em ' + t + ' s');
    await p.locator('#ev-c').screenshot({ path: O + 'quadro-' + String(t).replace('.', '_') + '.png' });
  }
  await ir(11.6); await p.waitForTimeout(700);
  const cel = await p.evaluate(() => { const c = document.querySelector('#ev-c').getContext('2d'); let n = 0; for (let y = 100; y < 860; y += 8) for (let x = 600; x < 1000; x += 8) { const d = c.getImageData(x, y, 1, 1).data; if (d[2] > d[0] + 20 && d[2] > 40) n++; } return n; });
  if (cel < 50) falhas.push('celular sem a tela do app');
  const largura = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (largura > 1) falhas.push('página mais larga que a tela (' + largura + ' px)');
  await p.screenshot({ path: O + '01-editor.png', fullPage: !fone });
  if (fone) { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); await p.screenshot({ path: O + '02-topo.png' }); await p.locator('.ev-fr').nth(3).scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: O + '03-frases.png' }); }
  if (!fone) for (const w of [768, 1024, 1280]) {
    await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(300);
    const l2 = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (l2 > 1) falhas.push('corte de largura em ' + w + ' px (' + l2 + ')');
    await p.screenshot({ path: O + 'largura-' + w + '.png' });
  }
  // trocar o tipo de uma frase para celular desenha o aparelho
  if (!fone) { await p.setViewportSize({ width: 1440, height: 900 }); await p.locator('.ev-fr').nth(4).locator('.ev-tipo').selectOption('celular'); await p.waitForTimeout(1500);
    if (!(await p.locator('.ev-fr').nth(4).locator('[data-k="tela"]').count())) falhas.push('campos do celular não apareceram'); }
  // estilos: 6 opções, escolher colagem traz suas gravações do Acervo e desenha o recorte em papel
  const ne = await p.$$eval('.ev-est', l => l.length); if (ne !== 6) falhas.push('estilos: ' + ne + ' opções');
  await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: O + '04-estilos.png' });
  for (const e of ['colagem', 'cortes', 'marca', 'stopmotion', 'boomerang', 'comercial']) {
    await p.click('.ev-est[data-e="' + e + '"]'); await p.waitForTimeout(2500);
    if (!(await p.$eval('.ev-est[data-e="' + e + '"]', b => b.classList.contains('sel')))) falhas.push('estilo ' + e + ' não ficou marcado');
    for (const t of [2.8, 6.2, 8.6, 19.5, 24.0]) { await ir(t); await p.waitForTimeout(600); await p.locator('#ev-c').screenshot({ path: O + 'estilo-' + e + '-' + String(t).replace('.', '_') + '.png' }); }
    if (e === 'colagem') {
      const pl = await p.evaluate(() => { const ap = document.querySelectorAll('.ev-tipo'); let n = 0; ap.forEach(s => { if (s.value === 'apoio') n++; }); return n; });
      if (pl < 1) falhas.push('colagem não colocou nenhuma gravação por cima');
      const fr = await p.evaluate(() => { const s = [...document.querySelectorAll('.ev-tipo')].findIndex(s => s.value === 'apoio'); return s; });
      if (fr >= 0) { const ini = await p.locator('.ev-fr').nth(fr).getAttribute('data-ini'); }
    }
  }
  console.log(modo, 'erros:', er.length ? er : 'nenhum'); console.log(modo, 'falhas:', falhas.length ? falhas : 'nenhuma');
  await b.close(); process.exit(falhas.length || er.length ? 1 : 0);
})();
