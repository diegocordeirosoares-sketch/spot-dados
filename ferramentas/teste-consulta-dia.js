// Consulta ao longo do dia (18/12, Diego, prints do TestFlight de 17/12):
// "Não precisa mostrar minhas fontes e horários. Em fechamento dê a opção de escolher outras datas. Durante o dia,
// quando sair as novas taxas, vai atualizando (PTAX tem 4 parciais até a final, dólar e euro). Fechamento da manhã
// deve ter o nome Fechamento. Termômetro da manhã deve ser No Radar e ir atualizando ao longo do dia."
// Confere: (1) servidor monta PTAX parcial/final e radar com a fonte simulada; (2) no app (prévia), às 11h30 de 17/12:
// título "Fechamento", sem fontes e horários, sem "Agenda do Câmbio", "No Radar" com o preço do momento,
// "PTAX de hoje" na 2ª parcial; trocar a data mostra o fechamento guardado; (3) servidor fora: números da manhã.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-consulta-dia.js
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FIX = fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-17.json'), 'utf8');
const BC = (moeda) => ({ value: [
  { cotacaoCompra: moeda === 'USD' ? 5.7685 : 6.1625, cotacaoVenda: moeda === 'USD' ? 5.7691 : 6.1643, dataHoraCotacao: '2026-12-16 13:08:00.1', tipoBoletim: 'Fechamento PTAX' },
  { cotacaoCompra: 5.7, cotacaoVenda: moeda === 'USD' ? 5.7241 : 6.1357, dataHoraCotacao: '2026-12-17 10:05:13.1', tipoBoletim: 'Abertura' },
  { cotacaoCompra: 5.7, cotacaoVenda: moeda === 'USD' ? 5.7336 : 6.1355, dataHoraCotacao: '2026-12-17 11:02:22.1', tipoBoletim: 'Intermediário' }] });
const YH = { EWZ: [29.6, 2.85], EEM: [57.53, 3.01], 'DX-Y.NYB': [106.01, -0.03], '^TNX': [4.97, 0.4], 'NQ=F': [27504, -0.59] };
const t0 = Date.parse('2026-12-17T14:30:00Z') / 1000;
function fonte(url) {
  url = decodeURIComponent(url);
  if (/olinda/.test(url)) return new Response(JSON.stringify(BC(/'USD'/.test(url) ? 'USD' : 'EUR')));
  const m = url.match(/chart\/([^?]+)/); const y = m && YH[m[1]];
  if (y) return new Response(JSON.stringify({ chart: { result: [{ meta: { regularMarketPrice: y[0], regularMarketChangePercent: y[1], chartPreviousClose: y[0] / (1 + y[1] / 100), regularMarketTime: t0 - 60, currentTradingPeriod: { regular: { start: t0 - 3600, end: t0 + 20000 } } } }] } }));
  return new Response('{}', { status: 404 });
}

(async () => {
  // 1) servidor
  const { montarConsulta, montarPtax } = await import('../worker/src/consulta.js');
  const c = await montarConsulta(new Date('2026-12-17T14:30:00Z'), async (u) => fonte(u));
  const u = c.ptax.USD.boletins;
  ok(c.dia === '2026-12-17', 'servidor: dia de Brasília (' + c.dia + ')');
  ok(u.length === 2 && u[1].tipo === 'parcial' && u[1].n === 2 && u[1].venda === 5.7336, 'servidor: PTAX dólar na 2ª parcial 5,7336');
  ok(c.ptax.USD.anterior && c.ptax.USD.anterior.venda === 5.7691, 'servidor: PTAX final de ontem para a variação');
  ok(c.ptax.EUR.boletins[0].venda === 6.1357, 'servidor: PTAX euro');
  const ewz = c.radar.find((x) => x.id === 'ewz'), tn = c.radar.find((x) => x.id === 'ust10');
  ok(ewz && ewz.valor === 29.6 && ewz.estado === 'aberto', 'servidor: EWZ ao vivo com pregão aberto');
  ok(tn && tn.variacaoPct === null, 'servidor: Treasury sem variação em % (igual à manhã)');
  ok(!JSON.stringify(c).match(/yahoo|banco central|olinda/i), 'servidor: resposta sem nome de fonte');
  const fin = montarPtax(BC('USD').value.concat([{ cotacaoCompra: 5.72, cotacaoVenda: 5.7256, dataHoraCotacao: '2026-12-17 13:10:25.4', tipoBoletim: 'Fechamento PTAX' }]), '2026-12-17');
  ok(fin.boletins[fin.boletins.length - 1].tipo === 'final', 'servidor: depois da final, o último boletim é a PTAX final');
  const fora = await montarConsulta(new Date('2026-12-17T14:30:00Z'), async () => { throw new Error('fora'); });
  ok(fora.ptax.USD === null && fora.radar.length === 0, 'servidor: fonte fora não derruba a resposta');

  // 2) app
  const { chromium, devices } = require('playwright');
  const b = await chromium.launch();
  async function abrir(consulta) {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.ESCALA || 1), serviceWorkers: 'block' });
    await ctx.route(/\/hoje\.json/, r => r.fulfill({ contentType: 'application/json', body: FIX }));
    await ctx.route('https://economia.awesomeapi.com.br/**', r => r.abort());
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.7310', pctChange: '-0.78', low: '5.71', high: '5.78', create_date: '2026-12-17 11:30:00' } }) }));
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/consulta*', r => consulta ? r.fulfill({ contentType: 'application/json', body: JSON.stringify(consulta) }) : r.fulfill({ status: 503, body: '{}' }));
    await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar|consulta)/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-17T11:30:00-03:00').getTime() });
    await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); });
    await p.goto(process.env.APP || 'http://localhost:8765/app-previa/'); await p.waitForTimeout(3500);
    await p.evaluate(() => { const b = document.querySelector('[data-ir-consulta]'); if (b) b.click(); });
    await p.waitForTimeout(1500);
    if (!(await p.evaluate(() => { const x = document.getElementById('p-consulta'); return x && !x.hidden; }))) {
      await p.evaluate(() => { const b = document.querySelector('[data-ir="consulta"]'); if (b) b.click(); }); await p.waitForTimeout(1500);
    }
    return { p, ctx };
  }
  const { p, ctx } = await abrir(c);
  const r = await p.evaluate(() => {
    const pn = document.getElementById('p-consulta'), tx = pn ? pn.innerText : '';
    const h2 = [...pn.querySelectorAll('.sec-h h2')].map(e => e.textContent);
    const lin = (n) => { const l = [...pn.querySelectorAll('.lin')].find(e => e.querySelector('b') && e.querySelector('b').textContent.trim().indexOf(n) === 0); return l ? l.innerText.replace(/\s+/g, ' ') : ''; };
    return { aberta: !pn.hidden, h2, tx, ewz: lin('EWZ'), ptaxHoje: [...pn.querySelectorAll('#ptax-hoje + .linhas .lin')].map(e => e.innerText.replace(/\s+/g, ' ')), sel: !!pn.querySelector('[data-fech-dia]'), volta: !!pn.querySelector('.sub-volta') };
  });
  ok(r.aberta, 'app: Consulta aberta');
  ok(r.h2[0] === 'Fechamento', 'app: título "Fechamento" (' + r.h2.join(' | ') + ')');
  ok(r.h2.includes('No Radar') && !/Termômetros da manhã/.test(r.tx), 'app: "No Radar" no lugar de "Termômetros da manhã"');
  ok(!/Fontes e horários|Yahoo|InfoMoney|Banco Central/.test(r.tx), 'app: sem fontes e horários');
  ok(!/Agenda do Câmbio/.test(r.tx), 'app: sem o rótulo "Agenda do Câmbio"');
  ok(/29,60/.test(r.ewz) && /Pregão de hoje/.test(r.ewz), 'app: EWZ com o preço do momento: ' + r.ewz);
  ok(r.ptaxHoje.length === 2 && /5,7336/.test(r.ptaxHoje[0]) && /Parcial 2 de 4/.test(r.ptaxHoje[0]), 'app: PTAX de hoje na 2ª parcial: ' + r.ptaxHoje.join(' / '));
  ok(/[-−]0,62%/.test(r.ptaxHoje[0]), 'app: variação da PTAX sobre a final de ontem');
  ok(r.sel, 'app: data do fechamento dá para trocar');
  ok(r.volta, 'app: botão Voltar continua depois de atualizar');
  if (process.env.PREVIA) await p.screenshot({ path: process.env.PREVIA + '/1-consulta-11h30.png', fullPage: false });
  if (process.env.PREVIA) { await p.evaluate(() => document.getElementById('termometros').scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({ path: process.env.PREVIA + '/2-no-radar.png' }); }
  const opc = await p.evaluate(() => [...document.querySelectorAll('[data-fech-dia] option')].map(o => o.value));
  ok(opc.length >= 5 && opc[0] === '2026-12-16', 'app: datas guardadas para escolher (' + opc.length + ', a primeira ' + opc[0] + ')');
  await p.selectOption('[data-fech-dia]', '2026-12-10'); await p.waitForTimeout(400);
  const r2 = await p.evaluate(() => ({ t: document.querySelector('#p-consulta .fech-data span').textContent, l: document.querySelector('#p-consulta .linhas .lin').innerText.replace(/\s+/g, ' ') }));
  ok(/10 dez/.test(r2.t) && /10\/12/.test(r2.l), 'app: escolher 10/12 mostra o fechamento de 10/12: ' + r2.l);
  if (process.env.PREVIA) { await p.evaluate(() => document.getElementById('rolagem').scrollTop = 0); await p.waitForTimeout(200); await p.screenshot({ path: process.env.PREVIA + '/3-fechamento-10-12.png' }); }
  await ctx.close();
  // 3) servidor fora: números da manhã, sem PTAX de hoje
  const s = await abrir(null);
  const r3 = await s.p.evaluate(() => { const pn = document.getElementById('p-consulta'); return { ptax: !!pn.querySelector('#ptax-hoje'), tx: pn.innerText }; });
  ok(!r3.ptax && /28,78/.test(r3.tx), 'servidor fora: tela fica com os números da manhã');
  await s.ctx.close(); await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
