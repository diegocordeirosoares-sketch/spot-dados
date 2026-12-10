// Editar com IA: guardar a chave cifrada, criar, pedir de novo a partir do resultado, usar no slide, chave lida em outra visita.
// A OpenAI é simulada (devolve uma foto fixa). Uso: PRONTOS=... REPO_EDICAO=... SAIDA=/tmp/x/ FOTO=um.jpg node ferramentas/teste-ia.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js'); const fs = require('fs');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'ia-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
const FOTO = fs.readFileSync(process.env.FOTO).toString('base64');
const CHAVE = 'sk-proj-TESTE' + 'x'.repeat(40);
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept());
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  const pedidos = [];
  await p.route('https://api.openai.com/**', async r => {
    const corpo = JSON.parse(r.request().postData()); pedidos.push({ url: r.request().url(), auth: r.request().headers().authorization, corpo });
    await new Promise(x => setTimeout(x, 400));
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ data: [{ b64_json: FOTO }] }) });
  });
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload();
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok'); await p.waitForTimeout(800);
  const id = process.env.POST || await p.evaluate(() => window.__dadosSemana().posts.filter(x => x.post.slides.some(s => s.imagem))[0].id);
  await p.goto(BASE + '#posts/' + id); await p.waitForTimeout(1500);
  await p.click('#bt-ia'); await p.waitForSelector('#ia-sem-chave', { state: 'visible' });
  await p.screenshot({ path: O + '01-chave.png' });
  await p.fill('#ia-chave', 'errada'); await p.click('#ia-chave-ok'); if (!(await p.isVisible('#ia-chave-erro'))) falhas.push('aceitou chave errada');
  await p.fill('#ia-chave', CHAVE); await p.click('#ia-chave-ok'); await p.waitForSelector('#ia-corpo', { state: 'visible' });
  const sec = reg.arquivos['segredos/openai.json']; if (!sec) falhas.push('não guardou a chave');
  else if (sec.toString().includes('TESTE')) falhas.push('chave guardada sem cifrar');
  await p.screenshot({ path: O + '02-vazio.png' });
  await p.fill('#ia-pedido', 'deixe o fundo mais escuro'); await p.click('#ia-gerar');
  await p.waitForTimeout(150); await p.screenshot({ path: O + '03-criando.png' });
  await p.waitForSelector('#ia-grande img');
  if (!pedidos[0] || !/edits$/.test(pedidos[0].url) || !pedidos[0].corpo.images || pedidos[0].auth !== 'Bearer ' + CHAVE) falhas.push('primeiro pedido errado: ' + JSON.stringify(pedidos[0] && { u: pedidos[0].url, i: !!pedidos[0].corpo.images }));
  if (!/Não escreva nenhum texto/.test(pedidos[0].corpo.prompt)) falhas.push('pedido sem a regra de não escrever texto');
  await p.click('#ia-continuar'); await p.fill('#ia-pedido', 'agora tire o copo da mesa'); await p.click('#ia-gerar');
  await p.waitForFunction(() => document.querySelectorAll('#ia-tentativas .ia-t').length === 2);
  if (pedidos[1].corpo.images[0].image_url.slice(0, 60) !== 'data:image/jpeg;base64,' + FOTO.slice(0, 37)) falhas.push('segundo pedido não partiu do resultado');
  await p.waitForTimeout(300); await p.screenshot({ path: O + '04-duas.png' });
  // sem imagem de partida
  await p.click('#ia-sem-base'); await p.fill('#ia-pedido', 'mesa de operações de câmbio ao entardecer'); await p.click('#ia-gerar');
  await p.waitForFunction(() => document.querySelectorAll('#ia-tentativas .ia-t').length === 3);
  if (!/generations$/.test(pedidos[2].url)) falhas.push('criar do zero não usou generations');
  const antes = await p.evaluate(() => window.__post().slides[window.__slideAtual()].imagem.slice(0, 80));
  await p.click('#ia-usar'); await p.waitForTimeout(800);
  const depois = await p.evaluate(() => window.__post().slides[window.__slideAtual()].imagem.slice(0, 80));
  if (antes === depois || !/^data:image\/jpeg/.test(depois)) falhas.push('não trocou a foto do slide');
  if (!reg.puts.some(c => /^acervo\/fotos\//.test(c))) falhas.push('não guardou em Suas fotos');
  await p.screenshot({ path: O + '05-no-slide.png' });
  // outra visita: a chave é lida do GitHub, sem pedir de novo
  await p.reload(); await p.waitForTimeout(1500); await p.goto(BASE + '#posts/' + id); await p.waitForTimeout(1500);
  await p.click('#bt-ia'); await p.waitForTimeout(1200);
  if (await p.isVisible('#ia-sem-chave')) falhas.push('pediu a chave de novo');
  // erro de crédito
  await p.unroute('https://api.openai.com/**');
  await p.route('https://api.openai.com/**', r => r.fulfill({ status: 429, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { message: 'You exceeded your current quota' } }) }));
  await p.fill('#ia-pedido', 'teste'); await p.click('#ia-gerar'); await p.waitForSelector('#ia-erro', { state: 'visible' });
  const msg = await p.textContent('#ia-erro'); if (!/sem crédito/.test(msg)) falhas.push('erro de crédito: ' + msg);
  await p.screenshot({ path: O + '06-erro.png' });
  await b.close();
  console.log('erros:', er.length ? er : 0, 'falhas:', falhas.length ? falhas : 0);
})();
