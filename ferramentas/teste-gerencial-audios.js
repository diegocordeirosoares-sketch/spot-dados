// 27/12/2026 (Diego: "posso colocar mais áudios no dia quando precisar"): o gerencial guarda todos os áudios do dia.
// Usa a tela de verdade com um GitHub simulado: publica dois, confere o arquivo gravado e tira do ar um de cada vez.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-gerencial-audios.js     FOTOS=pasta guarda as telas
const { chromium, devices } = require('playwright'), path = require('path'), fs = require('fs');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block' }), p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  // o dia já tem um áudio gravado pelo gerencial antigo, só com `audio`
  const site = 'http://localhost:8765/', M = { id: 'm1', url: site + 'audios/20261221-085924.m4a', titulo: 'Áudio da manhã', resumo: null, duracaoSeg: 159, em: '2026-12-21T09:00:29-03:00' };
  let D = { versao: 1, data: '2026-12-21', atualizadoEm: M.em, audio: M, textos: [{ id: 't1', tipo: 'expectativa', titulo: 'Expectativa', texto: 'x', criadoEm: '2026-12-21T07:01:00-03:00' }] }, n = 0; const gravados = [];
  await ctx.route('https://api.github.com/**', r => {
    const u = new URL(r.request().url()), arq = decodeURIComponent(u.pathname.split('/contents/')[1] || ''), J = (s, o) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (r.request().method() === 'PUT') { gravados.push(arq); const c = r.request().postDataJSON().content; if (arq === 'diego.json') D = JSON.parse(Buffer.from(c, 'base64').toString('utf8')); return J(200, { content: { sha: 's' + (++n) } }); }
    return arq === 'diego.json' ? J(200, { sha: 's' + n, content: b64(D) }) : J(404, { message: 'Not Found' });
  });
  await ctx.route(/localhost:8765\/audios\//, r => r.fulfill({ status: 200, contentType: 'audio/mp4', body: 'x' }));
  await p.clock.install({ time: new Date('2026-12-21T14:05:00-03:00') });
  await p.addInitScript(() => localStorage.setItem('spot-chave', 'chave-de-teste'));
  await p.goto(site + 'gerencial/?spot'); await p.fill('#senha1', 'senha-teste-1'); await p.fill('#senha2', 'senha-teste-1'); await p.click('#guardar-senha');
  await p.waitForSelector('#noar .linha'); const lista = () => p.$$eval('#noar .linha', l => l.map(e => e.querySelector('b').textContent + ' ' + e.querySelector('.h').textContent));
  ok((await lista()).some(x => /Áudio da manhã, 2:39 9h00/.test(x)), 'o áudio do dia antigo aparece: ' + (await lista()).join(' | '));
  const poe = async (tit, nome) => { await p.setInputFiles('#arquivo', { name: nome, mimeType: 'audio/mp4', buffer: Buffer.from('som') }); await p.waitForSelector('#previa:not([hidden])'); if (tit) await p.fill('#audio-titulo', tit); await p.click('#publicar-audio'); await p.waitForFunction(() => document.querySelector('#publicar-audio').textContent === 'Publicar no $pot' && document.querySelector('#previa').hidden); };
  await poe('Comentário sobre o Fed', 'fed.m4a');
  ok(D.audios.length === 2 && D.audios[0].id === 'm1' && D.audio.titulo === 'Comentário sobre o Fed' && D.audio.id === D.audios[1].id, 'o novo entra junto, e `audio` é o mais novo'); ok(D.textos.length === 1, 'os textos do dia não mudam');
  await p.clock.setSystemTime(new Date('2026-12-21T17:40:00-03:00')); await poe('', 'fim.m4a'); ok(D.audios.length === 3 && D.audio.titulo === 'Áudio do fechamento', 'o terceiro sai com o nome da hora: ' + D.audio.titulo);
  ok(/^3 no ar, último 17h4\d$/.test(await p.textContent('#audio-status')), 'o alto diz quantos: ' + await p.textContent('#audio-status'));
  if (process.env.FOTOS) { fs.mkdirSync(process.env.FOTOS, { recursive: true }); await p.evaluate(() => { document.querySelector('#msg').hidden = true; document.querySelector('#card-audio').scrollIntoView(); scrollBy(0, -60); }); await p.screenshot({ path: path.join(process.env.FOTOS, 'gerencial-gravar.png') }); await p.evaluate(() => { document.querySelector('#noar').scrollIntoView({ block: 'center' }); }); await p.screenshot({ path: path.join(process.env.FOTOS, 'gerencial-no-ar.png') }); }
  const tira = async re => { const bt = p.locator('#noar .linha', { hasText: re }).locator('[data-tirar]'); await bt.click(); await bt.click(); await p.waitForFunction(s => ![...document.querySelectorAll('#noar .linha b')].some(e => new RegExp(s).test(e.textContent)), re.source); };
  await tira(/Comentário sobre o Fed/); ok(D.audios.length === 2 && D.audio.titulo === 'Áudio do fechamento', 'tirar o do meio deixa os outros dois');
  await tira(/Áudio do fechamento/); ok(D.audios.length === 1 && D.audio.id === 'm1', 'tirar o mais novo faz o da manhã voltar a ser o principal');
  await tira(/Áudio da manhã/); ok(D.audios.length === 0 && D.audio === null, 'sem áudio, nada fica no ar'); ok((await p.textContent('#audio-status')) === '', 'e o alto limpa');
  ok(gravados.filter(x => /^audios\//.test(x)).length === 2, 'dois arquivos de som enviados'); ok(!erros.length, 'sem erro na tela: ' + erros.join(' | '));
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Áudios no gerencial: tudo certo'); process.exit(falhas ? 1 : 0);
})();
