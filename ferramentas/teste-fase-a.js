// Fase A (11/12): menu do protótipo, Carrossel separado de Post, recusar versão com desfazer,
// número vazio ou de exemplo trava a publicação, capas sem faixa amarela.
// Uso: PRONTOS=/tmp/se/semana/prontos.json REPO_DADOS=/tmp/fxd SAIDA=/tmp/x/ node ferramentas/teste-fase-a.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'fa-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(process.env.ESCALA || 1), timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  let resposta = 'ficou longo demais'; p.on('dialog', d => d.type() === 'prompt' ? d.accept(resposta) : d.accept());
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload(); await p.waitForTimeout(600);
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForSelector('#in-semana .pl-dia'); await p.waitForTimeout(1000);
  const ir = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(600); };

  // menu na ordem do protótipo
  if (!fone) {
    const itens = await p.$$eval('#pl-menu a', l => l.map(a => a.textContent.replace(/\d+$/, '').trim()));
    const quer = ['Hoje', 'Planejamento', 'Modelos', 'Referências', 'Carrossel', 'Post', 'Vídeo', 'Capas de Reel', 'Acervo', 'Radar', 'Resultados', 'App $pot'];
    let k = 0; itens.forEach(t => { if (t === quer[k]) k++; }); if (k !== quer.length) falhas.push('menu fora da ordem: ' + itens.join(', '));
  } else {
    await ir('mais'); await p.screenshot({ path: O + '00-mais.png' });
    for (const r of ['carrossel', 'posts', 'acervo', 'radar', 'resultados']) if (!(await p.$(`.mais-grade a[href="#${r}"]`))) falhas.push('Todas as áreas sem ' + r);
  }

  // Carrossel só com carrosséis
  await ir('carrossel'); await p.click('#ps-filtros button[data-f="todos"]'); await p.waitForTimeout(300);
  const carr = await p.evaluate(() => [...document.querySelectorAll('#ps-grade .pl-peca canvas')].map(c => c.height));
  const ids = await p.evaluate(() => window.__itens().filter(x => x.p && window.__postDaSemana(x.p).slides.length > 1).map(x => x.id));
  if (carr.length !== ids.length || !ids.length) falhas.push(`Carrossel mostra ${carr.length} de ${ids.length}`);
  if (!/carross/i.test(await p.textContent('#pl-h1'))) falhas.push('título da tela Carrossel');
  await p.screenshot({ path: O + '01-carrossel.png', fullPage: !fone });

  // recusar: abre o primeiro carrossel, recusa, some da lista, aparece em Versões recusadas, desfaz
  await p.click('#ps-grade .pl-peca >> nth=0'); await p.waitForTimeout(700);
  const alvo = await p.evaluate(() => decodeURIComponent(location.hash.split('/').slice(1).join('/')));
  if (!(await p.isVisible('#bt-recusar'))) falhas.push('post aberto sem Recusar');
  await p.screenshot({ path: O + '02-post-aberto.png' });
  // pedir ajuste: escrever vem primeiro, falar como outra opção
  await p.click('#bt-ajuste'); await p.waitForTimeout(400);
  const ordem = await p.evaluate(() => { const t = document.querySelector('#aj-texto'), f = document.querySelector('#fl-caixa'); return !!(t && f && (t.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  if (!ordem) falhas.push('pedido de ajuste: caixa de texto não vem antes do microfone');
  await p.fill('#aj-texto', 'Troque a frase da página 2 por uma mais curta.');
  await p.screenshot({ path: O + '02b-pedir-ajuste.png' });
  await p.click('#aj-cancelar'); await p.waitForTimeout(200);
  await p.click('#bt-recusar'); await p.waitForTimeout(900);
  const rj = reg.puts.filter(c => c === 'semana/recusados.json').length;
  const rec = rj && JSON.parse(reg.arquivos['semana/recusados.json']);
  if (!rec || !rec[alvo] || rec[alvo].motivo !== 'ficou longo demais' || !rec[alvo].versao) falhas.push('recusa não gravada: ' + JSON.stringify(rec));
  if (await p.evaluate(() => document.body.classList.contains('v-aberto'))) falhas.push('depois de recusar continuou no post');
  await ir('carrossel'); await p.waitForTimeout(300);
  const agora = await p.evaluate(() => window.__itens().map(x => x.id));
  if (agora.includes(alvo)) falhas.push('recusado continua na lista');
  if (!(await p.$('.pl-recusados'))) falhas.push('sem Versões recusadas');
  await p.click('.pl-recusados summary'); await p.waitForTimeout(200);
  await p.screenshot({ path: O + '03-recusados.png', fullPage: !fone });
  await p.click('.pl-recusados .pl-rec >> nth=0 >> button.mini-bt'); await p.waitForTimeout(900);
  const rec2 = JSON.parse(reg.arquivos['semana/recusados.json']);
  if (rec2[alvo]) falhas.push('Desfazer não tirou a recusa');
  if (!(await p.evaluate(a => window.__itens().some(x => x.id === a), alvo))) falhas.push('Desfazer não devolveu à lista');

  // número vazio trava: modelo Fechamento da semana sai sem 0,00%
  await ir('modelos'); await p.click('#md-grade .md-it[data-id="fechamento"] .md-usar'); await p.waitForTimeout(900);
  const num = await p.evaluate(() => window.__post().slides[0].numero || '');
  if (/0,00/.test(num)) falhas.push('modelo ainda vem com 0,00%');
  await p.screenshot({ path: O + '04-sem-numero.png' });
  await p.click('#ig-post'); await p.waitForTimeout(900);
  const chk = await p.textContent('#pv-checa');
  if (!/[Ff]alta o número/.test(chk)) falhas.push('revisão não acusa número vazio: ' + chk);
  if (!(await p.$eval('#pv-agora', b => b.disabled))) falhas.push('Publicar agora liberado sem número');
  await p.screenshot({ path: O + '05-revisao-trava.png', fullPage: !fone });
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = window.__post().slides[0]; s.numero = '0,00%'; });
  const trava = await p.evaluate(() => window.__conferirSlides(window.__post()));
  if (!trava.some(t => /exemplo/.test(t))) falhas.push('0,00% não é barrado: ' + trava);
  const ok = await p.evaluate(() => { const s = window.__post().slides[0]; s.numero = '5,37'; s.fonte = 'Fonte: BCB'; s.antes = ''; return window.__conferirSlides(window.__post()); });
  if (ok.length) falhas.push('número certo ainda barrado: ' + ok);

  // capas: B sem faixa amarela no meio, C sem moldura
  await ir('capas'); await p.waitForTimeout(2500);
  await p.screenshot({ path: O + '06-capas.png', fullPage: !fone });
  const amarelo = await p.evaluate(() => {
    const c = document.querySelector('.cp-op[data-k="b"] canvas'); const x = c.getContext('2d');
    let n = 0; for (let y = 900; y < 1100; y += 2) { const d = x.getImageData(540, y, 1, 1).data; if (d[0] > 230 && d[1] > 160 && d[1] < 200 && d[2] < 40) n++; } return n;
  });
  if (amarelo) falhas.push('capa B ainda tem faixa amarela');
  const fino = await p.evaluate(() => { // traço da A: no máximo 4 px de altura
    const c = document.querySelector('.cp-op[data-k="a"] canvas'); const x = c.getContext('2d'); let n = 0;
    for (let y = 1100; y < 1300; y++) { const d = x.getImageData(90, y, 1, 1).data; if (d[0] > 230 && d[1] > 160 && d[1] < 200 && d[2] < 40) n++; } return n;
  });
  if (fino === 0 || fino > 4) falhas.push('traço amarelo da capa A com ' + fino + ' px');

  // Radar e Resultados abrem com texto honesto
  await ir('radar'); if (!(await p.isVisible('#sec-radar'))) falhas.push('Radar não abre'); await p.screenshot({ path: O + '07-radar.png' });
  await ir('resultados'); if (!/Indisponível/.test(await p.textContent('#sec-resultados'))) falhas.push('Resultados sem o aviso'); await p.screenshot({ path: O + '08-resultados.png' });
  await ir('videos'); if (!(await p.isVisible('.pl-ir-acervo'))) falhas.push('Vídeo sem o atalho para o Acervo'); await p.screenshot({ path: O + '09-video.png', fullPage: !fone });

  console.log(JSON.stringify({ modo, falhas, er })); await b.close();
})();
