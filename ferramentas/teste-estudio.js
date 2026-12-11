// Estúdio editorial (10/12): Hoje com contadores, Planejamento com filtros, lista e lote, aprovar versão (separado de agendar),
// Modelos (favoritar, usar, rascunho anterior), Referências (5 imagens, inverter duas, guardar, reabrir na ordem), Criar no celular.
// Uso: PRONTOS=... REPO_EDICAO=... REPO_DADOS=... SAIDA=/tmp/x/ node ferramentas/teste-estudio.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js'); const fs = require('fs');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'es-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept());
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload(); await p.waitForTimeout(600);
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForSelector('#in-semana .pl-dia'); await p.waitForTimeout(1200);

  // Hoje
  if ((await p.$$eval('#hj-cont .hj-c', l => l.length)) !== 3) falhas.push('Hoje sem os 3 contadores');
  if (!(await p.textContent('#hj-tema')).includes('Tema da semana')) falhas.push('Hoje sem o tema da semana');
  const nPed = await p.$$eval('#in-pedidos .hj-ped', l => l.length); if (!nPed) falhas.push('Precisa de você vazio');
  await p.screenshot({ path: O + '01-hoje.png', fullPage: !fone });

  // Planejamento: filtro, lista, lote
  if (fone) await p.click('#pl-baixo a[href="#agenda"]'); else await p.click('#pl-menu a[href="#agenda"]');
  await p.waitForTimeout(700);
  if (!(await p.isVisible('#pj-tema'))) falhas.push('Planejamento sem o tema');
  const nIt = await p.$$eval('#pr-lista .it', l => l.length);
  await p.selectOption('#pj-sit', 'revisar'); await p.waitForTimeout(150);
  const vis = await p.$$eval('#pr-lista .it', l => l.filter(e => !e.hidden).map(e => e.dataset.sit));
  if (vis.some(s => s !== 'revisar')) falhas.push('filtro Para revisar mostrou ' + vis.join(','));
  await p.selectOption('#pj-sit', ''); await p.waitForTimeout(150);
  if ((await p.$$eval('#pr-lista .it', l => l.filter(e => !e.hidden).length)) !== nIt) falhas.push('tirar o filtro não voltou tudo');
  await p.click('#pj-modo [data-m="lista"]'); await p.waitForTimeout(200);
  if (!(await p.evaluate(() => document.body.classList.contains('pj-lista')))) falhas.push('Lista não ligou');
  await p.screenshot({ path: O + '02-lista.png', fullPage: !fone });
  await p.click('#pj-modo [data-m="semana"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: O + '02-planejamento.png', fullPage: !fone });
  if (!(await p.isVisible('#pj-revisar'))) falhas.push('sem o botão Revisar peças prontas');
  await p.click('#pj-revisar'); await p.waitForTimeout(300);
  if (!(await p.isVisible('#lote-dlg'))) falhas.push('lote não abriu');
  if (!(await p.isDisabled('#lote-ok'))) falhas.push('lote começou com seleção');
  const nLote = await p.$$eval('#lote-lista .lote-it', l => l.length);
  if (nLote < 2) falhas.push('lote com menos de 2 peças: ' + nLote);
  const ids = await p.$$eval('#lote-lista .lote-it a', l => l.slice(0, 2).map(a => a.getAttribute('href').split('/')[1]));
  await p.click('#lote-lista .lote-it >> nth=0'); await p.click('#lote-lista .lote-it >> nth=1');
  if ((await p.textContent('#lote-ok')) !== 'Aprovar 2 versões') falhas.push('botão do lote diz ' + await p.textContent('#lote-ok'));
  await p.screenshot({ path: O + '03-lote.png' });
  await p.click('#lote-ok'); await p.waitForTimeout(900);
  if (!reg.puts.some(c => c.startsWith('semana/aprovados.json'))) falhas.push('aprovar não gravou semana/aprovados.json');
  if (reg.puts.some(c => c.startsWith('ig/'))) falhas.push('aprovar mandou algo para a fila do Instagram');
  const apr = JSON.parse(reg.arquivos['semana/aprovados.json'].toString());
  if (!ids.every(i => apr[i] && apr[i].versao)) falhas.push('aprovados.json sem as duas versões');
  await p.waitForTimeout(400);
  const chips = await p.$$eval('#pr-lista .it', (l, ids) => l.filter(e => ids.includes(e.dataset.id)).map(e => e.querySelector('.chip').textContent), ids);
  if (!chips.every(c => c === 'Aprovado')) falhas.push('cartões aprovados mostram ' + chips.join(', '));

  // aprovar e desfazer no post aberto
  await p.goto(BASE + '#posts/' + ids[0]); await p.waitForTimeout(900);
  if (!(await p.isVisible('#bt-aprovar'))) falhas.push('post aberto sem Aprovar');
  if ((await p.textContent('#fc-estado')) !== 'Aprovado') falhas.push('post aberto diz ' + await p.textContent('#fc-estado'));
  await p.click('#bt-aprovar'); await p.waitForTimeout(700);
  if ((await p.textContent('#fc-estado')) === 'Aprovado') falhas.push('desfazer aprovação não mudou o selo');
  await p.click('#ab-voltar'); await p.waitForTimeout(300);

  // Modelos
  await p.goto(BASE + '#modelos'); await p.waitForTimeout(700);
  if ((await p.$$eval('#md-grade .md-it', l => l.length)) !== 13) falhas.push('Modelos sem os 13');
  await p.click('#md-grade .md-it[data-id="regra-mesa"] .md-fav'); await p.waitForTimeout(100);
  await p.click('#md-filtros [data-f="fav"]'); await p.waitForTimeout(100);
  if ((await p.$$eval('#md-grade .md-it', l => l.map(e => e.dataset.id).join())) !== 'regra-mesa') falhas.push('favoritos não filtrou');
  await p.click('#md-filtros [data-f="todos"]');
  await p.screenshot({ path: O + '04-modelos.png', fullPage: !fone });
  await p.click('#md-grade .md-it[data-id="conta-venda"] .md-usar'); await p.waitForTimeout(800);
  if ((await p.textContent('#fc-titulo')) !== 'Seu rascunho') falhas.push('modelo não abriu como rascunho');
  if ((await p.$$eval('#tira .mini:not(.novo)', l => l.length)) !== 5) falhas.push('modelo A conta da venda sem 5 páginas');
  await p.click('#ab-voltar'); await p.waitForTimeout(300);
  // Fase B: modelo com páginas novas, 18 desenhos para escolher e a dica de como preencher
  await p.goto(BASE + '#modelos'); await p.waitForTimeout(500);
  await p.click('#md-grade .md-it[data-id="numeros"] .md-usar'); await p.waitForTimeout(900);
  if ((await p.$$eval('#tira .mini:not(.novo)', l => l.length)) !== 4) falhas.push('modelo A conta em números sem 4 páginas');
  await p.locator('#tira .mini').nth(1).click(); await p.waitForTimeout(600);
  if ((await p.$$eval('#lays .lay', l => l.length)) !== 18) falhas.push('editor sem os 18 desenhos de página');
  if (!(await p.isVisible('#dica-pagina'))) falhas.push('torre de números sem a dica de preenchimento');
  if (!(await p.isVisible('#f-texto'))) falhas.push('torre de números sem o campo Texto');
  await p.screenshot({ path: O + '05-pagina-torre.png', fullPage: !fone });
  await p.click('#ab-voltar'); await p.waitForTimeout(300);
  await p.goto(BASE + '#modelos'); await p.waitForTimeout(500);
  await p.click('#md-grade .md-it[data-id="checklist"] .md-usar'); await p.waitForTimeout(800); // o primeiro modelo vira o rascunho anterior
  if ((await p.$$eval('#tira .mini:not(.novo)', l => l.length)) !== 3) falhas.push('modelo Checklist sem 3 páginas');
  await p.goto(BASE + '#modelos'); await p.waitForTimeout(500);
  if (!(await p.isVisible('#md-anterior'))) falhas.push('sem o botão do rascunho anterior');
  else { await p.click('#md-anterior'); await p.waitForTimeout(800); if ((await p.$$eval('#tira .mini:not(.novo)', l => l.length)) !== 4) falhas.push('rascunho anterior não voltou'); await p.click('#ab-voltar'); }

  // Referências: 5 imagens, inverter as duas primeiras, guardar, reabrir
  await p.goto(BASE + '#refs'); await p.waitForTimeout(700);
  const cores = ['#c0392b', '#27ae60', '#2980b9', '#f1c40f', '#8e44ad'];
  const arqs = await p.evaluate(async cores => {
    const out = [];
    for (let i = 0; i < cores.length; i++) { const c = document.createElement('canvas'); c.width = 60; c.height = 75; const x = c.getContext('2d'); x.fillStyle = cores[i]; x.fillRect(0, 0, 60, 75); out.push(c.toDataURL('image/png').split(',')[1]); }
    return out;
  }, cores);
  await p.setInputFiles('#rf-arq', arqs.map((d, i) => ({ name: 'pagina-' + (i + 1) + '.png', mimeType: 'image/png', buffer: Buffer.from(d, 'base64') })));
  await p.waitForTimeout(800);
  if ((await p.$$eval('#rf-pags .rf-pag', l => l.length)) !== 5) falhas.push('referência sem as 5 páginas');
  await p.click('#rf-pags .rf-pag >> nth=1 >> .rf-mv button >> nth=0'); await p.waitForTimeout(150);
  await p.fill('#rf-link', 'instagram.com/p/exemplo');
  await p.click('#rf-chips button >> nth=0'); await p.fill('#rf-nota', 'A capa abre com a pergunta');
  await p.screenshot({ path: O + '05-referencia-nova.png', fullPage: !fone });
  await p.click('#rf-salvar'); await p.waitForTimeout(2000);
  const info = Object.keys(reg.arquivos).filter(k => /^referencias\/[^/]+\/info\.json$/.test(k))[0];
  if (!info) falhas.push('referência não gravou info.json');
  else {
    const j = JSON.parse(reg.arquivos[info].toString()), pasta = info.replace('/info.json', '');
    if (j.arquivos.join() !== 'p01.jpg,p02.jpg,p03.jpg,p04.jpg,p05.jpg') falhas.push('arquivos: ' + j.arquivos.join());
    if (j.formato !== 'carrossel') falhas.push('5 páginas não viraram carrossel');
    if (j.link !== 'https://instagram.com/p/exemplo') falhas.push('link: ' + j.link);
    // a cor da página 1 guardada tem de ser a verde (era a 2a, foi para a 1a)
    const cor = await p.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return Array.from(x.getImageData(10, 10, 1, 1).data.slice(0, 3)); }, reg.arquivos[pasta + '/p01.jpg'].toString('base64'));
    if (!(cor[1] > 120 && cor[0] < 90)) falhas.push('página 1 guardada não é a que foi movida para o começo: ' + cor);
  }
  await p.reload(); await p.waitForTimeout(1500);
  if ((await p.$$eval('#rf-lista .rf-it', l => l.length)) !== 1) falhas.push('referência não aparece ao reabrir');
  await p.screenshot({ path: O + '06-referencias.png', fullPage: !fone });

  // Criar (celular) e Todas as áreas
  if (fone) {
    await p.goto(BASE + '#inicio'); await p.waitForTimeout(600);
    await p.click('#pl-baixo .pl-criar'); await p.waitForTimeout(200);
    if (!(await p.isVisible('#criar-dlg'))) falhas.push('Criar não abriu');
    await p.screenshot({ path: O + '07-criar.png' });
    await p.click('#criar-dlg [data-c="modelos"]'); await p.waitForTimeout(400);
    if ((await p.evaluate(() => location.hash)) !== '#modelos') falhas.push('Criar > modelo não foi para Modelos');
    await p.click('#pl-baixo a[href="#mais"]'); await p.waitForTimeout(300);
    if ((await p.$$eval('#sec-mais a', l => l.length)) < 11) falhas.push('Todas as áreas incompleta');
    await p.screenshot({ path: O + '08-mais.png' });
  }
  console.log(JSON.stringify({ modo, falhas, er }));
  await b.close();
})();
