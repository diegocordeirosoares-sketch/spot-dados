// Prova do Feed e do Reel + Capas de Reel (10/12). Regras: aba de prévia não muda destino; aprovar não cria pedido;
// agendar e publicar agora pedem confirmação; Reel leva capa e feed:false quando desmarcado; mudar uma capa não mexe nas outras.
// Uso: PRONTOS=/tmp/se/semana/prontos.json REPO_DADOS=/tmp/fxd SAIDA=/tmp/x/ node ferramentas/teste-prova.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'pv-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/';
const POST = process.env.POST || '2026-12-11-c2-esperar', VID = process.env.VID || 'v-2026-12-13-metade';
(async () => {
  const b = await chromium.launch(); const er = [], falhas = [], dialogos = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' };
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  p.on('dialog', d => { dialogos.push(d.message()); d.accept(); });
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload(); await p.waitForTimeout(600);
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForSelector('#in-semana .pl-dia'); await p.waitForTimeout(1000);
  const igPuts = () => reg.puts.filter(c => c.startsWith('ig/'));

  // ---------- Prova do Feed ----------
  await p.goto(BASE + '#posts/' + POST); await p.waitForTimeout(1200);
  if (!/Revisar e publicar/.test(await p.textContent('#ig-post'))) falhas.push('botão do post não diz Revisar e publicar');
  await p.click('#ig-post'); await p.waitForTimeout(800);
  if (!(await p.isVisible('#prova'))) falhas.push('Prova do Feed não abriu');
  const dest0 = await p.$$eval('#pv-dest input', l => l.map(i => i.dataset.d + ':' + i.checked).join(','));
  if ((await p.textContent('#pv-abas2 .sel')) !== 'Feed') falhas.push('Prova não abriu na aba Feed');
  const nSl = await p.evaluate(() => window.__post().slides.length);
  if (nSl > 1) { await p.click('.pv-seta.d'); await p.waitForTimeout(150); if (!(await p.textContent('.pv-cont')).startsWith('2/')) falhas.push('seta do carrossel não passou'); }
  await p.click('.pv-mais'); await p.waitForTimeout(150);
  if (!(await p.$('.pv-igleg.aberta'))) falhas.push('"mais" não abriu a legenda');
  await p.evaluate(() => document.querySelector('#prova').scrollTo(0, 0)); await p.screenshot({ path: O + '01-prova-feed.png' });
  await p.click('#pv-abas2 [data-a="story"]'); await p.waitForTimeout(300);
  if (!(await p.$('.pv-story .pv-z.t'))) falhas.push('Story sem faixa segura');
  await p.screenshot({ path: O + '02-prova-story.png' });
  await p.click('#pv-abas2 [data-a="perfil"]'); await p.waitForTimeout(300);
  if ((await p.$$eval('.pv-grade .pv-cel', l => l.length)) !== 9) falhas.push('grade do perfil sem 9 casas');
  await p.screenshot({ path: O + '03-prova-perfil.png' });
  await p.click('#pv-abas2 [data-a="feed"]'); await p.waitForTimeout(200);
  const dest1 = await p.$$eval('#pv-dest input', l => l.map(i => i.dataset.d + ':' + i.checked).join(','));
  if (dest0 !== dest1) falhas.push('olhar as abas mudou o destino: ' + dest0 + ' -> ' + dest1);
  // aprovar não envia
  const antesIg = igPuts().length;
  await p.click('#pv-aprovar'); await p.waitForTimeout(800);
  if (!reg.puts.some(c => c.startsWith('semana/aprovados.json'))) falhas.push('aprovar na prova não gravou aprovados.json');
  if (igPuts().length !== antesIg) falhas.push('aprovar na prova criou pedido no Instagram');
  if ((await p.textContent('#pv-versao')) !== 'Versão aprovada') falhas.push('prova não mostra Versão aprovada');
  // agendar
  await p.fill('#pv-dia', '2026-12-28'); await p.fill('#pv-hh', '12:15'); await p.waitForTimeout(150);
  const rot = await p.textContent('#pv-agendar');
  if (!/^Agendar (carrossel|post) para .*12h15/.test(rot)) falhas.push('botão agendar diz: ' + rot);
  await p.screenshot({ path: O + '04-prova-agendar.png', fullPage: false });
  const nd = dialogos.length;
  await p.click('#pv-agendar'); await p.waitForTimeout(2500);
  const conf = dialogos.slice(nd).join('\n');
  if (!/Agendar\?/.test(conf) || !/@diegocordeirosoares/.test(conf) || !/Versão: aprovada/.test(conf)) falhas.push('confirmação de agendar incompleta: ' + conf.replace(/\n/g, ' | '));
  if (!reg.pedido || reg.pedido.quando !== '2026-12-28T12:15:00-03:00') falhas.push('pedido sem o horário: ' + JSON.stringify(reg.pedido && reg.pedido.quando));
  if (reg.pedido && dest0.includes('feed:true') && reg.pedido.destinos.indexOf('feed') < 0) falhas.push('pedido sem Feed');
  if (await p.isVisible('#prova')) falhas.push('prova não fechou depois de agendar');

  // ---------- Capas de Reel ----------
  if (fone) { await p.goto(BASE + '#mais'); await p.waitForTimeout(400); await p.click('.mais-grade a[href="#capas"]'); }
  else await p.click('#pl-menu a[href="#capas"]');
  await p.waitForTimeout(500);
  await p.selectOption('#cp-video', VID); await p.waitForTimeout(3500);
  if ((await p.$$eval('#cp-opcoes .cp-op canvas', l => l.length)) !== 3) falhas.push('Capas sem as 3 opções');
  const tem = await p.evaluate(() => Array.from(document.querySelectorAll('#cp-opcoes canvas')).map(c => { const d = c.getContext('2d').getImageData(540, 1500, 1, 1).data; return d[0] + d[1] + d[2]; }));
  await p.screenshot({ path: O + '05-capas.png', fullPage: !fone });
  const pngA = await p.evaluate(() => document.querySelector('.cp-op[data-k="a"] canvas').toDataURL());
  await p.click('.cp-op[data-k="b"]'); await p.waitForTimeout(150);
  await p.fill('#cp-titulo', 'Título só da opção B'); await p.waitForTimeout(200);
  if ((await p.evaluate(() => document.querySelector('.cp-op[data-k="a"] canvas').toDataURL())) !== pngA) falhas.push('mudar a opção B mexeu na A');
  await p.click('#cp-vistas [data-v="grade"]'); await p.waitForTimeout(500);
  if ((await p.$$eval('.cp-fora', l => l.length)) !== 6) falhas.push('vista Grade sem as faixas de recorte');
  await p.screenshot({ path: O + '06-capas-grade.png', fullPage: !fone });
  await p.click('#cp-vistas [data-v="reel"]'); await p.click('.cp-op[data-k="a"]'); await p.waitForTimeout(300);
  await p.click('#cp-usar'); await p.waitForTimeout(1200);
  if (!reg.puts.includes('semana/capas/' + VID + '.jpg')) falhas.push('Usar esta capa não gravou no GitHub privado');
  if (reg.puts.some(c => c.startsWith('ig/') && c.includes('capa') && reg.puts.length && false)) {}
  if (!(await p.evaluate(id => !!localStorage.getItem('mesa-capa-' + id), VID))) falhas.push('capa não ficou no aparelho');

  // ---------- Prova do Reel ----------
  await p.goto(BASE + '#videos/' + VID); await p.waitForTimeout(1500);
  await p.click('#fv-publicar'); await p.waitForTimeout(2500);
  if (!(await p.isVisible('#prova'))) falhas.push('Prova do Reel não abriu');
  if ((await p.textContent('#pv-abas2 .sel')) !== 'Reel') falhas.push('Prova do Reel não abriu na aba Reel');
  if (!(await p.$('#pv-capa img'))) falhas.push('Prova do Reel sem a capa escolhida');
  if (!(await p.$('.pv-reel video[src]'))) falhas.push('Prova do Reel sem o vídeo');
  await p.click('#pv-dest input[data-d="feed"]'); await p.waitForTimeout(150);
  if (!/sem aparecer no Feed/.test(await p.textContent('#pv-resumo'))) falhas.push('resumo não diz que não aparece no Feed');
  await p.evaluate(() => document.querySelector('#prova').scrollTo(0, 0)); await p.screenshot({ path: O + '07-prova-reel.png' });
  await p.click('#pv-abas2 [data-a="perfil"]'); await p.waitForTimeout(400);
  await p.screenshot({ path: O + '08-prova-reel-perfil.png' });
  const n2 = dialogos.length; reg.pedido = null;
  await p.click('#pv-agora'); await p.waitForTimeout(4000);
  const conf2 = dialogos.slice(n2).join('\n');
  if (!/Publicar AGORA/.test(conf2)) falhas.push('publicar agora sem confirmação própria');
  if (!reg.pedido) falhas.push('Reel não criou pedido');
  else {
    if (reg.pedido.feed !== false) falhas.push('pedido do Reel sem feed:false');
    if (!reg.pedido.capa) falhas.push('pedido do Reel sem capa');
    if (reg.pedido.quando) falhas.push('publicar agora levou horário');
    if (!reg.puts.some(c => /^ig\/.*\/capa\.jpg/.test(c))) falhas.push('capa não subiu com o pedido');
  }
  console.log(JSON.stringify({ modo, falhas, erros: er, capasComFoto: tem, pedido: reg.pedido && { destinos: reg.pedido.destinos, feed: reg.pedido.feed, capa: reg.pedido.capa } }, null, 1));
  await b.close(); process.exit(falhas.length || er.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
