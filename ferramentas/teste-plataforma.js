// Plataforma do gerencial: menu, cada tela, abrir e voltar de cada post e vídeo, voltar do navegador, endereço colado e casos de erro.
// Uso: PRONTOS=... REPO_EDICAO=... SAIDA=/tmp/x/ node ferramentas/teste-plataforma.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js'); const fs = require('fs');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'pl-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
const dados = JSON.parse(fs.readFileSync(process.env.PRONTOS));
const ROTAS = ['inicio', 'agenda', 'modelos', 'refs', 'carrossel', 'posts', 'videos', 'capas', 'acervo', 'radar', 'resultados', 'acont', 'spot', 'pub', 'ajustes'];
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo' };
  async function nova() {
    const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
    p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
    const reg = { puts: [], leituras: 0 }; await mock(p, reg); return { ctx, p, reg };
  }
  async function senha(p) { await p.waitForSelector('#senha-in', { state: 'visible' }); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok'); }
  const hash = p => p.evaluate(() => location.hash);
  const aberto = p => p.evaluate(() => document.body.classList.contains('v-aberto'));
  async function menu(p, r) {
    if (!fone) return p.click(r === "ajustes" ? "#pl-ajustes" : `#pl-menu a[href="#${r}"]`);
    if (['inicio', 'agenda', 'spot'].includes(r)) return p.click(`#pl-baixo a[href="#${r}"]`);
    await p.click('#pl-baixo a[href="#mais"]'); await p.waitForTimeout(200); await p.click(`#sec-mais a[href="#${r}"]`);
  }

  // 1. abre no Início, sem senha lembrada: cartão "Abrir a semana"
  let { ctx, p } = await nova();
  await p.goto(BASE + '#inicio'); await mock.cofre(p);
  await p.evaluate(id => localStorage.setItem('mesa-ig-v1', JSON.stringify([{ id: '20261209-080000-story', postId: id, destinos: ['stories'], n: 1 }])), dados.posts[0].id);
  await p.reload(); await p.waitForTimeout(800);
  if (!(await p.isVisible('#in-abrir'))) falhas.push('Início sem o botão Abrir a semana');
  await p.click('#in-abrir'); await senha(p);
  await p.waitForSelector('#in-semana .pl-dia'); await p.waitForTimeout(800);
  await p.screenshot({ path: O + '01-inicio.png', fullPage: !fone });

  // 2. cada tela pelo menu
  for (const r of ROTAS) {
    await menu(p, r); await p.waitForTimeout(500);
    if ((await hash(p)) !== '#' + r) falhas.push(`menu ${r}: endereço ${await hash(p)}`);
    const h1 = await p.textContent('#pl-h1');
    if (r !== 'inicio' && !h1) falhas.push(`tela ${r} sem título`);
    const visivel = await p.evaluate(r => { const id = { modelos: 'sec-modelos', refs: 'sec-refs', inicio: 'sec-inicio', agenda: 'semana', posts: 'sec-posts', carrossel: 'sec-posts', videos: 'sec-vsem', acervo: 'sec-fotos', capas: 'sec-capas', radar: 'sec-radar', resultados: 'sec-resultados', acont: 'sec-acont', spot: 'sec-spot', pub: 'sec-pub', ajustes: 'sec-ajustes' }[r]; const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none'; }, r);
    if (!visivel) falhas.push(`tela ${r} não aparece`);
    const outras = await p.evaluate(r => ['sec-inicio', 'semana', 'sec-posts', 'sec-acont', 'sec-spot', 'sec-pub', 'sec-ajustes', 'sec-modelos', 'sec-refs', 'sec-vsem', 'sec-fotos', 'sec-videos', 'sec-radar', 'sec-resultados', 'sec-capas'].filter(id => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none'; }).length, r);
    if (outras > 1) falhas.push(`tela ${r}: ${outras} seções visíveis ao mesmo tempo`);
    await p.waitForTimeout(r === 'videos' || r === 'acervo' ? 1200 : 200);
    await p.screenshot({ path: O + '02-' + r + '.png' });
  }

  // 3. cada post pela grade de Posts (filtro Todos): abre, confere o título, volta pelo botão
  await menu(p, 'carrossel'); await p.waitForTimeout(300);
  await p.click('#ps-filtros button[data-f="todos"]'); await p.waitForTimeout(400);
  const nCarr = await p.$$eval('#ps-grade .pl-peca', l => l.length);
  const soCarr = await p.evaluate(() => [...document.querySelectorAll('#ps-grade .pl-peca')].every(b => /Carrossel|carrossel|slides|Tipo A|Tipo B|·/.test(b.textContent)));
  await menu(p, 'posts'); await p.waitForTimeout(300);
  await p.click('#ps-filtros button[data-f="todos"]'); await p.waitForTimeout(400);
  const nGrade = await p.$$eval('#ps-grade .pl-peca', l => l.length);
  const esperado = await p.evaluate(() => window.__itensTodos().filter(x => x.p).map(x => window.__postDaSemana(x.p).slides.length > 1));
  if (nCarr !== esperado.filter(Boolean).length) falhas.push(`Carrossel com ${nCarr} de ${esperado.filter(Boolean).length}`);
  if (nGrade !== esperado.filter(x => !x).length) falhas.push(`Post com ${nGrade} de ${esperado.filter(x => !x).length}`);
  if (nCarr + nGrade !== dados.posts.length) falhas.push(`Carrossel + Post = ${nCarr + nGrade} de ${dados.posts.length}`);
  void soCarr;
  for (let i = 0; i < nGrade; i++) {
    const tit = await p.$eval(`#ps-grade .pl-peca >> nth=${i}`, e => e.querySelector('b').textContent).catch(() => null);
    await p.click(`#ps-grade .pl-peca >> nth=${i}`); await p.waitForTimeout(500);
    if (!(await aberto(p))) { falhas.push(`post ${i} não abriu`); continue; }
    const t = await p.textContent('#fc-titulo'); if (t !== tit) falhas.push(`post ${i}: abriu "${t}" em vez de "${tit}"`);
    if (!(await hash(p)).startsWith('#posts/')) falhas.push(`post ${i}: endereço ${await hash(p)}`);
    if (i === 1) await p.screenshot({ path: O + '03-post-aberto.png' });
    const lab = await p.textContent('#ab-voltar'); if (!/Post|Carrossel/.test(lab)) falhas.push(`voltar diz "${lab}"`);
    await p.click('#ab-voltar'); await p.waitForTimeout(400);
    if ((await hash(p)) !== '#posts' || (await aberto(p))) falhas.push(`post ${i}: voltar foi para ${await hash(p)}`);
    if (!(await p.isVisible('#ps-grade'))) falhas.push(`post ${i}: grade sumiu depois de voltar`);
  }

  // 4. vídeos: prontos e para gravar
  await menu(p, 'videos'); await p.waitForTimeout(600);
  const nv = await p.$$eval('#pl-vsem .pl-peca', l => l.length);
  for (let i = 0; i < nv; i++) {
    await p.click(`#pl-vsem .pl-peca >> nth=${i}`); await p.waitForTimeout(700);
    if (!(await aberto(p))) { falhas.push(`vídeo ${i} não abriu`); continue; }
    if (i === 0) { await p.waitForTimeout(1200); await p.screenshot({ path: O + '04-video-aberto.png' }); }
    await p.click('#ab-voltar'); await p.waitForTimeout(400);
    if ((await hash(p)) !== '#videos') falhas.push(`vídeo ${i}: voltar foi para ${await hash(p)}`);
  }

  // 5. Início > item da semana > voltar do navegador; Esc fecha
  await menu(p, 'inicio'); await p.waitForTimeout(400);
  const mini = await p.$('#in-semana .pl-mini');
  if (mini) {
    await mini.click(); await p.waitForTimeout(500);
    if (!(await aberto(p))) falhas.push('item do Início não abriu');
    await p.goBack(); await p.waitForTimeout(500);
    if ((await hash(p)) !== '#inicio' || (await aberto(p))) falhas.push('voltar do navegador não voltou ao Início: ' + (await hash(p)));
    await (await p.$('#in-semana .pl-mini')).click(); await p.waitForTimeout(500);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    if ((await aberto(p)) || (await hash(p)) !== '#inicio') falhas.push('Esc não voltou ao Início');
  } else falhas.push('Início sem itens da semana');

  // 6. botões que levam a outras telas
  await p.click('#in-pedidos a.mini-bt >> nth=0'); await p.waitForTimeout(500);
  if (!(await aberto(p)) && !(await hash(p)).startsWith('#posts')) falhas.push('botão do primeiro cartão do Início não levou a lugar nenhum');
  if (await aberto(p)) { await p.click('#ab-voltar'); await p.waitForTimeout(300); }
  await menu(p, 'agenda'); await p.waitForTimeout(400);
  const nAg = await p.$$eval('#pr-lista .it', l => l.length); if (!nAg) falhas.push('agenda vazia');
  await p.click(fone ? '#pr-lista .dia.sel-m .it' : '#pr-lista .it'); await p.waitForTimeout(500);
  if (!(await aberto(p))) falhas.push('item da agenda não abriu');
  const labA = await p.textContent('#ab-voltar'); if (!/Planejamento/.test(labA)) falhas.push(`voltar da agenda diz "${labA}"`);
  await p.click('#ab-voltar'); await p.waitForTimeout(300);
  if ((await hash(p)) !== '#agenda') falhas.push('voltar da agenda foi para ' + (await hash(p)));
  if (fone) { await p.click('#pl-baixo .pl-criar'); await p.waitForTimeout(200); await p.click('#criar-dlg [data-c="post"]'); } else await p.click('#nv-post');
  await p.waitForTimeout(600);
  if (!(await aberto(p))) falhas.push('Novo post não abriu');
  await p.click('#ab-voltar'); await p.waitForTimeout(300);
  if (await aberto(p)) falhas.push('voltar do Novo post não fechou');
  if (fone) { await p.click('#pl-baixo .pl-criar'); await p.waitForTimeout(200); await p.click('#criar-dlg [data-c="video"]'); } else await p.click('#nv-video');
  await p.waitForTimeout(600);
  if (!(await p.isVisible('#ed-enviar'))) falhas.push('Novo vídeo não abriu o modo vídeo');
  if ((await hash(p)) !== '#videos/novo') falhas.push('Novo vídeo foi para ' + (await hash(p)));
  await p.click('#ab-voltar'); await p.waitForTimeout(300);
  if (await aberto(p)) falhas.push('voltar do Novo vídeo não fechou');
  await ctx.close();

  // 7. endereço colado direto num post (página nova, sem senha lembrada)
  ({ ctx, p } = await nova());
  await p.goto(BASE); await mock.cofre(p);
  const alvo = dados.posts[2].id;
  await p.goto(BASE + '#posts/' + alvo); await p.reload(); await p.waitForTimeout(800);
  const bt = await p.$('#ps-grade button'); if (!bt) falhas.push('endereço direto: sem botão para abrir');
  else { await bt.click(); await senha(p); await p.waitForTimeout(1500); }
  if (!(await aberto(p)) || (await p.textContent('#fc-titulo')) !== dados.posts[2].titulo) falhas.push('endereço direto não abriu o post');
  if (await aberto(p)) { await p.click('#ab-voltar'); await p.waitForTimeout(400); }
  if ((await hash(p)) !== '#posts') falhas.push('endereço direto: voltar foi para ' + (await hash(p)));
  // endereço que não existe
  await p.evaluate(() => location.hash = 'nada-disso'); await p.waitForTimeout(400);
  if ((await p.evaluate(() => document.body.dataset.r)) !== 'inicio') falhas.push('endereço errado não caiu no Início');
  await ctx.close();

  console.log(JSON.stringify({ modo, posts: nGrade, videos: nv, falhas, er }));
  await b.close();
})();
