// Editor de vídeo pela fala (11/12): exemplo abre com vídeo e 6 frases, prévia muda com o tempo, tocar anda,
// trocar o tipo redesenha, pedido escrito vai com tipo motion, salvar grava semana/planos/<id>.json.
// Uso: PRONTOS=/tmp/se/semana/prontos.json SAIDA=/tmp/x/ ESCALA=2 node ferramentas/teste-editor-video.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'ev-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(process.env.ESCALA || 1), timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept());
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload(); await p.waitForTimeout(600);
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForSelector('#in-semana .pl-dia'); await p.waitForTimeout(800);
  if (!fone && !(await p.$('#pl-menu a[href="#editor"]'))) falhas.push('menu sem Editor de vídeo');
  await p.evaluate(() => { location.hash = 'videos'; }); await p.waitForTimeout(600);
  if (!(await p.isVisible('.ev-chamada'))) falhas.push('Vídeo sem a chamada do editor');
  await p.click('.ev-chamada a'); await p.waitForTimeout(400);
  await p.selectOption('#ev-video', 'exemplo').catch(() => {}); await p.waitForTimeout(300);
  await p.evaluate(() => { location.hash = 'editor/exemplo'; }); await p.waitForSelector('.ev-fr'); await p.waitForTimeout(2500);
  const n = await p.$$eval('.ev-fr', l => l.length); if (n !== 6) falhas.push('exemplo com ' + n + ' frases');
  const temVideo = await p.evaluate(() => !!window.MesaEditorVideo.estado().video); if (!temVideo) falhas.push('exemplo sem vídeo de fundo');
  const sig = () => p.evaluate(() => { const c = document.querySelector('#ev-c').getContext('2d'); let s = 0; for (let y = 100; y < 1900; y += 60) for (let x = 60; x < 1060; x += 60) { const d = c.getImageData(x, y, 1, 1).data; s += d[0] * 3 + d[1] * 5 + d[2] * 7; } return s; });
  const fotos = [];
  for (const [i, t] of [[0, 2.6], [1, 5.6], [2, 9.2], [3, 12.2], [4, 15.4], [5, 18.2]]) {
    await p.evaluate(t => { const s = document.querySelector('#ev-scrub'); s.value = t; s.dispatchEvent(new Event('input')); }, t); await p.waitForTimeout(500);
    fotos.push(await sig());
    await p.locator('#ev-c').screenshot({ path: O + 'quadro-' + (i + 1) + '.png' });
  }
  if (new Set(fotos).size < 6) falhas.push('quadros iguais em frases diferentes');
  for (const t of [2.6, 5.6, 9.2, 12.2, 15.4]) { // com elemento em cima, a faixa de cima precisa ter desenho claro
    await p.evaluate(t => { const s = document.querySelector('#ev-scrub'); s.value = t; s.dispatchEvent(new Event('input')); }, t); await p.waitForTimeout(250);
    const claros = await p.evaluate(() => { const c = document.querySelector('#ev-c').getContext('2d'); let n = 0; for (let y = 120; y < 640; y += 8) for (let x = 80; x < 1000; x += 8) { const d = c.getImageData(x, y, 1, 1).data; if (d[0] + d[1] + d[2] > 450) n++; } return n; });
    if (claros < 40) falhas.push('motion não apareceu em ' + t + ' s');
  }
  await p.evaluate(t => { const s = document.querySelector('#ev-scrub'); s.value = 10.6; s.dispatchEvent(new Event('input')); }); await p.waitForTimeout(400);
  await p.screenshot({ path: O + '01-editor.png', fullPage: !fone });
  // tocar anda
  const t0 = await p.evaluate(() => window.MesaEditorVideo.estado().t); await p.click('#ev-play'); await p.waitForTimeout(1200); await p.click('#ev-play');
  const t1 = await p.evaluate(() => window.MesaEditorVideo.estado().t); if (!(t1 > t0 + 0.6)) falhas.push(`tocar não andou: ${t0} -> ${t1}`);
  // trocar o tipo da frase 6 para Número grande
  const antes = await sig();
  await p.selectOption('.ev-fr[data-i="5"] .ev-tipo', 'numero'); await p.waitForTimeout(300);
  await p.fill('.ev-fr[data-i="5"] [data-k="numero"]', '5,37'); await p.waitForTimeout(500);
  if ((await sig()) === antes) falhas.push('trocar o tipo não mudou a prévia');
  if (!/Mudanças/.test(await p.textContent('#ev-st'))) falhas.push('sem aviso de mudança');
  // pedido escrito
  await p.click('#ev-escrever'); await p.waitForTimeout(300);
  if (!/Motion do vídeo/.test(await p.textContent('#aj-titulo'))) falhas.push('pedido sem o título do motion');
  await p.fill('#aj-texto', 'Troque o gráfico por cartões.'); await p.screenshot({ path: O + '02-pedido.png' });
  await p.click('#aj-ok'); await p.waitForTimeout(900);
  const ped = reg.puts.find(c => c.startsWith('semana/pedidos/') && c.endsWith('.json'));
  if (!ped || JSON.parse(reg.arquivos[ped]).tipo !== 'motion') falhas.push('pedido sem tipo motion');
  if (!/Pedido enviado/.test(await p.textContent('#ev-ped'))) falhas.push('editor sem confirmação do pedido');
  // salvar num vídeo de verdade
  const vid = await p.$eval('#ev-video option:nth-child(2)', o => o.value).catch(() => null);
  if (vid) {
    await p.evaluate(v => { location.hash = 'editor/' + v; }, vid); await p.waitForTimeout(2500);
    if ((await p.$$eval('.ev-fr', l => l.length)) < 1) falhas.push('vídeo real sem frases');
    await p.locator('#ev-c').screenshot({ path: O + '03-video-real.png' });
    await p.click('#ev-salvar'); await p.waitForTimeout(900);
    const pl = reg.puts.find(c => c === 'semana/planos/' + vid + '.json');
    if (!pl || !JSON.parse(reg.arquivos[pl]).gerar) falhas.push('salvar não gravou o plano');
  }
  console.log(JSON.stringify({ modo, falhas, er })); await b.close();
})();
