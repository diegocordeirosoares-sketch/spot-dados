const { chromium, devices } = require('playwright');
// 14/12 (Diego: "Você não entrou no Instagram" e imagens embaralhadas ao postar direto no Instagram).
// O Instagram arruma as imagens na ordem em que terminam de carregar; a capa com foto é bem maior e chegava por último.
// 1) "Postar nos Stories" manda UMA imagem por toque, na ordem capa, 2, 3, sem texto junto, e o botão diz qual é a próxima;
// 2) "Salvar para o feed" manda só as imagens 4:5 (sem texto), capa por último (fica como a mais nova da galeria),
//    e mostra como marcar na ordem dentro do Instagram;
// 3) "Enviar as N" (WhatsApp e outros) continua igual: as N imagens na ordem 1, 2, 3, com o texto e os links.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), FIX = path.join(__dirname, 'fixtures'); let falhas = 0;
const ok = (c, m) => { if (!c) falhas++; console.log(c ? 'ok' : 'FALHOU', m); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego-2026-12-11.json' : 'hoje-2026-12-11.json'; r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n), 'utf8') }); });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ status: 503, body: '' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-13T17:00:00-03:00') });
  await p.addInitScript(() => {
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-convite-avisos', '{"n":9,"fim":1}'); localStorage.setItem('spot-convite-perfil', '{"n":9}');
    window.__sh = []; window.__clip = [];
    navigator.canShare = () => true;
    navigator.share = d => { window.__sh.push({ text: d.text || '', files: (d.files || []).map(f => f.name) }); return Promise.resolve(); };
    try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__clip.push(t); return Promise.resolve(); } } }); } catch (e) {}
  });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(8000);
  await p.click('#t-mesa'); await p.waitForTimeout(2500);
  // primeiro cartão que vira sequência de 2 ou mais telas
  let n = 0;
  const tot = await p.evaluate(() => document.querySelectorAll('.mc-env').length);
  for (let i = 0; i < Math.min(tot, 8) && n < 2; i++) {
    await p.evaluate(i => document.querySelectorAll('.mc-env')[i].click(), i); await p.waitForTimeout(4500);
    n = await p.evaluate(() => document.querySelectorAll('.cartao-seq .cartao-um').length);
    if (n < 2) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); }
  }
  ok(n >= 2, 'achou um cartão com sequência (' + n + ' telas)');
  const st = await p.$('[data-cartao-stories]');
  ok(st && !(await st.getAttribute('data-cartao-ir')), 'Postar nos Stories tem ação própria (não manda as N de uma vez)');
  for (let k = 0; k < n; k++) {
    await p.click('[data-cartao-stories]'); await p.waitForTimeout(400);
    const u = await p.evaluate(() => window.__sh[window.__sh.length - 1]);
    ok(u && u.files.length === 1 && u.files[0].endsWith('-' + (k + 1) + '.png') && !u.text, 'Stories, toque ' + (k + 1) + ': só a imagem ' + (k + 1) + ', sem texto (' + JSON.stringify(u) + ')');
    const rot = (await p.textContent('[data-cartao-stories]')).trim();
    ok(k + 1 < n ? rot === 'Postar a imagem ' + (k + 2) + ' de ' + n : rot === 'Postar nos Stories', 'botão depois do toque ' + (k + 1) + ': "' + rot + '"');
  }
  ok(await p.evaluate(() => window.__clip.length === 1 && /\$pot/.test(window.__clip[0])), 'legenda copiada uma vez para colar');
  ok(/na ordem/.test(await p.textContent('.ig-dica')), 'aviso final dos Stories');
  await p.waitForSelector('[data-cartao-feed]:not([disabled])', { timeout: 15000 }).catch(() => {});
  await p.click('[data-cartao-feed]'); await p.waitForTimeout(400);
  const fd = await p.evaluate(() => window.__sh[window.__sh.length - 1]);
  ok(fd && fd.files.length >= 1 && fd.files.every(f => /-feed/.test(f)) && /-feed(-1)?\.png$/.test(fd.files[fd.files.length - 1]) && !fd.text, 'feed: imagens 4:5 sem texto, capa por último (' + JSON.stringify(fd) + ')');
  ok(/marque na ordem|escolha a imagem/.test(await p.textContent('.ig-dica')), 'feed: diz como marcar na ordem no Instagram');
  await p.click('[data-cartao-ir]:not([data-cartao-salvar])'); await p.waitForTimeout(400);
  const en = await p.evaluate(() => window.__sh[window.__sh.length - 1]);
  ok(en && en.files.length === n && en.files.every((f, i) => f.endsWith('-' + (i + 1) + '.png')) && /No iPhone:/.test(en.text), 'Enviar as ' + n + ': ordem 1..' + n + ' com o texto e os links');
  await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0);
})();
