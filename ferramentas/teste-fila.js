// Fila do Instagram vista do servidor: Agendados no Início, aviso de repetido, cancelar e voltar, selo forte, "Já publiquei por fora".
// Uso: PRONTOS=... REPO_DADOS=... SAIDA=/tmp/x/ AGORA=2026-12-10T02:00:00-03:00 [ESPERA_REP=1] node ferramentas/teste-fila.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'fila-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  if (process.env.AGORA) await p.clock.setFixedTime(new Date(process.env.AGORA));
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept());
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload();
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForSelector('#in-agendados .fl-it'); await p.waitForTimeout(900);
  const ag = await p.$$eval('#in-agendados .fl-it', l => l.map(x => x.querySelector('.fl-quando').textContent + ' | ' + x.querySelector('b').textContent + ' | ' + ((x.querySelector('.fl-rep') || {}).textContent || '')));
  console.log(ag.join('\n'));
  await p.screenshot({ path: O + '01-inicio.png', fullPage: !fone });
  if (process.env.ESPERA_REP && !(await p.$('#in-agendados .fl-it.rep'))) falhas.push('não acusou o repetido');
  // agenda com selo forte
  await p.goto(BASE + '#agenda'); await p.waitForTimeout(900); await p.screenshot({ path: O + '02-agenda.png', fullPage: !fone });
  if (!(await p.$('.it.agendado .chip.ag'))) falhas.push('agenda sem selo Agendado forte');
  await p.goto(BASE + '#pub'); await p.waitForSelector('#pub-fila .fl-it'); await p.waitForTimeout(500); await p.screenshot({ path: O + '03-agendados.png', fullPage: !fone });
  // cancelar o último agendado
  const n0 = (await p.$$('#pub-fila .fl-it.agendado')).length;
  const bts = await p.$$('#pub-fila .fl-it.agendado .fl-cancelar'); await bts[bts.length - 1].click(); await p.waitForTimeout(900);
  const stc = reg.puts.filter(c => /^ig\/.*\/status\.json/.test(c));
  if (!stc.length) falhas.push('cancelar não gravou status.json');
  else if (JSON.parse(reg.dados[stc[0]]).estado !== 'cancelado') falhas.push('status não ficou cancelado');
  const n1 = (await p.$$('#pub-fila .fl-it.agendado')).length; if (n1 !== n0 - 1) falhas.push(`cancelar: ${n0} -> ${n1}`);
  await p.screenshot({ path: O + '04-cancelado.png', fullPage: !fone });
  // voltar para a fila
  const volta = (await p.$$('#pub-fila .fl-it.cancelado button.leve')).filter(Boolean);
  for (const v of volta) { if ((await v.textContent()) === 'Voltar para a fila') { await v.click(); await p.waitForTimeout(900); if (!(reg.deletes || []).length) falhas.push('voltar não apagou o status'); break; } }
  const n2 = (await p.$$('#pub-fila .fl-it.agendado')).length; if (n2 !== n0) falhas.push(`voltar: ${n1} -> ${n2}`);
  // abrir um post fora da fila e marcar "Já publiquei por fora"
  const outro = await p.evaluate(() => { const d = window.__dadosSemana(); const ag = window.MesaFila.itens().map(x => x.postId); return (d.posts.filter(x => ag.indexOf(x.id) < 0 && new Date(x.sugestao.quando) > new Date())[0] || {}).id; });
  await p.goto(BASE + '#posts/' + outro); await p.waitForTimeout(1500);
  if (!(await p.isVisible('#bt-manual'))) falhas.push('post sem o botão Já publiquei');
  await p.screenshot({ path: O + '05-post.png' });
  await p.click('#bt-manual'); await p.waitForTimeout(900);
  if (!reg.puts.includes('semana/manual.json')) falhas.push('Publiquei não gravou manual.json');
  const chip = await p.textContent('#fc-estado'); if (!/Publicado por você/.test(chip)) falhas.push('chip depois de marcar: ' + chip);
  await p.screenshot({ path: O + '06-post-marcado.png' });
  await p.goto(BASE + '#posts'); await p.waitForTimeout(700);
  await p.click('#ps-filtros button[data-f="agendado"]'); await p.waitForTimeout(400); await p.screenshot({ path: O + '07-posts-agendados.png', fullPage: !fone });
  if (!(await p.$('#ps-grade .pl-peca.agendado'))) falhas.push('Posts > Agendados vazio');
  await b.close();
  console.log('erros:', er.length ? er : 0, 'falhas:', falhas.length ? falhas : 0);
})();
