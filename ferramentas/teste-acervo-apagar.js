// Gravações: aviso de vídeo enviado duas vezes, apagar gravação, perguntar antes de reenviar o mesmo arquivo, cancelar envio.
// Uso: PRONTOS=... REPO_EDICAO=(com duas gravações iguais) SAIDA=/tmp/x/ node ferramentas/teste-acervo-apagar.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js'); const fs = require('fs'); const path = require('path');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'grav-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  let responder = true, perguntas = [];
  p.on('dialog', d => { perguntas.push(d.message()); responder ? d.accept() : d.dismiss(); });
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload();
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForTimeout(800); await p.goto(BASE + '#acervo/videos');
  await p.waitForSelector('#av-lista .av-grav .av-nome'); await p.waitForTimeout(1500);
  await p.locator('#av-lista').scrollIntoViewIfNeeded();
  await p.screenshot({ path: O + '01-gravacoes.png', fullPage: !fone });
  const reps = await p.$$('#av-lista .av-rep'); if (reps.length !== 1) falhas.push('aviso de repetido: ' + reps.length);
  // apagar a cópia
  const card = await p.$('#av-lista .av-grav:has(.av-rep)'); const id = await card.getAttribute('data-id');
  await card.$eval('.av-apagar', x => x.click()); await p.waitForTimeout(1200);
  const ap = reg.apagados || []; if (!ap.some(x => x === `acervo/videos/${id}/info.json`) || !ap.some(x => x.includes(`${id}/trechos/`))) falhas.push('não apagou a pasta toda: ' + ap.slice(0, 4));
  if (ap.some(x => !x.startsWith(`acervo/videos/${id}/`))) falhas.push('apagou fora da pasta');
  if (await p.$(`#av-lista .av-grav[data-id="${id}"]`)) falhas.push('cartão continua na tela');
  // mandar de novo o mesmo arquivo: pergunta; dizendo não, nada sobe
  const info = JSON.parse(fs.readFileSync(path.join(process.env.REPO_EDICAO, 'acervo/videos', id, 'info.json')));
  const buf = Buffer.alloc(info.tamanho, 1);
  responder = false; perguntas = []; const n0 = reg.puts.length;
  await p.setInputFiles('#av-arquivo', { name: info.nome, mimeType: 'video/mp4', buffer: buf }); await p.waitForTimeout(1500);
  if (!perguntas.some(q => /já enviou/.test(q))) falhas.push('não perguntou do arquivo repetido');
  if (reg.puts.length !== n0) falhas.push('subiu mesmo dizendo não');
  // cancelar um envio no meio
  responder = true;
  await p.route('https://api.github.com/**/contents/acervo/videos/**', async r => { if (r.request().method() === 'PUT') await new Promise(x => setTimeout(x, 700)); return r.fallback(); });
  await p.setInputFiles('#av-arquivo', { name: 'outro.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(20 * 1048576, 2) });
  await p.waitForSelector('#av-parar', { state: 'visible' }); await p.screenshot({ path: O + '02-enviando.png' });
  await p.click('#av-parar'); await p.waitForTimeout(4000);
  const st = await p.textContent('#av-status'); if (!/Envio cancelado/.test(st)) falhas.push('status depois de cancelar: ' + st);
  const partes = reg.puts.filter(c => /outro|entrada\.p/.test(c) && !c.includes(id)).length; if (partes >= 3) falhas.push('não parou: ' + partes + ' partes');
  if (reg.puts.some(c => /info\.json$/.test(c))) falhas.push('gravou info.json de envio cancelado');
  await p.screenshot({ path: O + '03-cancelado.png' });
  await b.close();
  console.log('erros:', er.length ? er : 0, 'falhas:', falhas.length ? falhas : 0);
})();
