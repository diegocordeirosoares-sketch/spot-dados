// Testes de regressão da auditoria de 13/12/2026 (rodar antes de cada subida, junto com os outros):
//   (cd <repo> && python3 -m http.server 8765 &) ; node ferramentas/teste-auditoria.js
// Cada caso reproduz um erro achado na auditoria e confere que ele não volta. Relógio, fuso e fontes são simulados.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.APP || 'http://localhost:8765/app/';
// Edição fixa de sexta 11/12 (ferramentas/fixtures). Não ler o hoje.json da raiz: os robôs trocam ele todo dia
// e os casos abaixo deixavam de testar o que dizem (14/12: a edição de segunda quebrou o caso do sábado).
const HOJE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hoje-2026-12-11.json'), 'utf8'));
const SEG_MANHA = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hoje-2026-12-14-manha.json'), 'utf8')); // edição real da manhã de segunda 14/12
let falhas = 0, ok = 0;
const conta = (c, nome, extra) => { if (c) { ok++; console.log('ok', nome); } else { falhas++; console.log('FALHOU:', nome, extra || ''); } };

async function abrir(b, o) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: o.tz || 'America/Sao_Paulo' });
  await ctx.route('**/economia.awesomeapi.com.br/**', (r) => {
    if (o.awe === 'pendura') return; // nunca responde (rede presa)
    if (!o.awe) return r.fulfill({ status: 429, body: '{}' });
    return r.fulfill({ contentType: 'application/json', body: JSON.stringify(o.awe) });
  });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o.serie || { dia: '', pontos: [] }) }));
  await ctx.route('**/mesadecambio.goatcounter.com/**', (r) => r.fulfill({ status: 204, body: '' }));
  if (o.hoje === undefined) o.hoje = HOJE; // sempre a edição fixa, nunca a do dia
  await ctx.route(/\/hoje\.json/, (r) => typeof o.hoje === 'number' ? r.fulfill({ status: o.hoje, body: '' }) : r.fulfill({ contentType: 'application/json', body: JSON.stringify(o.hoje) }));
  const p = await ctx.newPage(); const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  await p.clock.install({ time: new Date(o.agora).getTime() });
  await p.addInitScript((ls) => {
    if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach((k) => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1}');
    localStorage.setItem('spot-recados', JSON.stringify({ dia: new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10), calar: true, ja: {}, n: 0, ult: 0 }));
    for (const k in (ls || {})) localStorage.setItem(k, ls[k]);
  }, o.ls || {});
  await p.goto(BASE); await p.waitForTimeout(o.espera || 5000);
  return { ctx, p, erros };
}
// 15/12 (Agora nova): a variação "sobre sexta" fica junto do preço (.ag2-preco), não mais na linha do Atualizado.
const AT = '.atualizado, #p-agora .ag2-preco .sr', PRECO = '#p-agora .preco, #p-agora .ag2-preco b';
const txt = (p, sel) => p.evaluate((s) => Array.from(document.querySelectorAll(s)).map((e) => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '), sel);

(async () => {
  // ---------- regras puras (sem navegador) ----------
  require('../app/lib/spot-logica.js'); const L = globalThis.SpotLogica;
  let errados = 0;
  for (let a = 50000; a <= 60000; a++) {
    const ant = a / 10000;
    for (const alvo of [0.3, 0.7, -0.3, -0.7]) {
      const val = Math.round(ant * (1 + alvo / 100) * 10000) / 10000;
      if ((Math.round(val * 1e4) - a) * 1000 !== Math.round(alvo * 10) * a) continue;
      const f = L.faixa(L.variacao({ valor: val, fechamentoAnterior: ant })), esp = Math.abs(alvo) === 0.3 ? 'lateral' : alvo > 0 ? 'alta' : 'queda';
      if (f !== esp) errados++;
    }
  }
  conta(errados === 0, 'faixas: variação exata de 0,30% e 0,70% fica do lado certo (' + errados + ' erros)');
  conta(L.fmt.pctLimite(0.3035) !== '0,30%', 'número logo acima de 0,30% não aparece como "0,30%" (' + L.fmt.pctLimite(0.3035) + ')');
  conta(L.fmt.pctLimite(0.7000000000000117) === '0,70%' && L.faixa(0.7000000000000117) === 'alta', '0,70% com ruído de conta é alta comum e aparece como 0,70%');

  const b = await chromium.launch();
  // ---------- P0: segunda de manhã com a edição de sexta ainda no ar ----------
  {
    const awe = { USDBRL: { bid: '5.7615', pctChange: '0.2', low: '5.748', high: '5.765', create_date: '2026-12-14 07:39:00' } };
    const { p, ctx, erros } = await abrir(b, { agora: '2026-12-14T07:40:00-03:00', awe });
    const at = await txt(p, AT), cv = await txt(p, '#conversa');
    conta(/sobre sexta/.test(at) && /alta/.test(at), 'segunda com AwesomeAPI: alta "sobre sexta"', at);
    conta(!/5,7820/.test(cv) && !/quinta/i.test(cv), 'segunda: o $pot não fala do fechamento de quinta', cv);
    conta(!erros.length, 'segunda: sem erro na página', erros.join(' | '));
    await ctx.close();
  }
  {
    const serie = { dia: '2026-12-14', pontos: [{ em: '2026-12-14T09:00:00-03:00', valor: 5.752 }, { em: '2026-12-14T09:25:00-03:00', valor: 5.7615 }] };
    const { p, ctx } = await abrir(b, { agora: '2026-12-14T09:30:00-03:00', serie });
    const at = await txt(p, AT);
    conta(/alta de 0,20% sobre sexta/.test(at), 'segunda só com o servidor: alta de 0,20% sobre sexta (antes: queda de 0,35% sobre quinta)', at);
    await ctx.close();
  }
  // ---------- P0: alerta não dispara com taxa velha ----------
  {
    const hoje = JSON.parse(JSON.stringify(HOJE)); hoje.serie = hoje.serie.slice(0, 1); hoje.cotacao.valor = 5.747; hoje.cotacao.observadoEm = '2026-12-11T09:04:00-03:00';
    const o = { agora: '2026-12-11T14:00:00-03:00', hoje, awe: { USDBRL: { bid: '5.80', pctChange: '0.31', low: '5.74', high: '5.81', create_date: '2026-12-11 13:59:30' } },
      ls: { 'spot-alertas': JSON.stringify([{ valor: 5.76, dir: 'abaixo', criadoEm: new Date('2026-12-11T13:00:00-03:00').getTime() }]) } };
    const { p, ctx } = await abrir(b, o);
    await ctx.unroute('**/economia.awesomeapi.com.br/**'); await ctx.route('**/economia.awesomeapi.com.br/**', (r) => r.fulfill({ status: 429, body: '{}' }));
    await p.clock.runFor(61000); await p.waitForTimeout(3000);
    const al = await p.evaluate(() => localStorage.getItem('spot-alertas')), at = await txt(p, AT);
    conta(/5\.76/.test(al || ''), 'fontes caem às 14h01: o alerta "abaixo de 5,76" continua (antes disparava com o 5,747 das 9h04)', al);
    conta(!/Fechou às 9h04/.test(at), 'fontes caem no meio do pregão: não diz "Fechou às 9h04"', at);
    await ctx.close();
  }
  // ---------- segunda antes das 9h com a edição da manhã (valor = fechamento de sexta, linha vazia) ----------
  {
    const { p, ctx, erros } = await abrir(b, { agora: '2026-12-14T07:00:00-03:00', hoje: SEG_MANHA });
    const at = await txt(p, AT), ag = await txt(p, PRECO), fig = await txt(p, '#fig');
    conta(!erros.length && /Fechou às 17h00/.test(at) && /11\/12/.test(at) && !/Atualizado/.test(at) && /5,750/.test(ag) && /começa às 9h/.test(fig), 'segunda 7h, edição da manhã: fechamento de sexta e "a linha do dia começa às 9h"', at + ' ' + ag + ' ' + fig.slice(0, 80) + ' ' + erros.join(';'));
    await ctx.close();
  }
  // ---------- sábado: a sexta não é "hoje" nem "Dólar agora" ----------
  {
    const { p, ctx } = await abrir(b, { agora: '2026-12-12T10:00:00-03:00', espera: 7000 });
    const pe = await txt(p, '#p-mesa .mc-pe small, #p-mesa .mesa-dia > span:first-child');
    conta(!/Dólar agora/.test(pe) && !/· hoje/.test(pe), 'sábado: a Mesa não chama a sexta de "hoje"/"Dólar agora"', pe.slice(0, 200));
    await ctx.close();
  }
  // ---------- revisão: no sábado vale o fechamento real de sexta, sem "sem a de hoje" ----------
  {
    const { p, ctx } = await abrir(b, { agora: '2026-12-12T10:00:00-03:00', awe: { USDBRL: { bid: '5.7489', pctChange: '-0.6', low: '5.74', high: '5.79', create_date: '2026-12-11 17:59:00' } } });
    const at = await txt(p, AT), ag = await txt(p, PRECO);
    conta(/Fechou às 17h59/.test(at) && /sexta, 11\/12/.test(at) && !/sem a de hoje|Atualizado/.test(at) && /5,7489/.test(ag), 'sábado: "Fechou às 17h59 de sexta, 11/12" com o fechamento real', at + ' ' + ag);
    await ctx.close();
  }
  // ---------- cotação de outro dia não é "ao vivo" ----------
  {
    const { p, ctx } = await abrir(b, { agora: '2026-12-11T11:30:00-03:00', awe: { USDBRL: { bid: '5.74', pctChange: '0.1', low: '5.7', high: '5.8', create_date: '2026-12-09 17:00:00' } } });
    const at = await txt(p, AT);
    conta(!/Atualizado/.test(at), 'AwesomeAPI de 2 dias atrás não vira "Atualizado às"', at);
    await ctx.close();
  }
  // ---------- valor estranho da AwesomeAPI não quebra a tela ----------
  {
    const { p, ctx, erros } = await abrir(b, { agora: '2026-12-11T11:30:00-03:00', awe: { USDBRL: { bid: 'abc', pctChange: 'x', low: null, high: null, create_date: '2026-12-11 11:29:30' } } });
    const ag = await txt(p, '#p-agora');
    conta(/R\$\s*5,7/.test(ag) && !/NaN|undefined|Dado indisponível/.test(ag) && !erros.length, 'AwesomeAPI com bid "abc": fica a taxa da edição, sem NaN', ag.slice(0, 120));
    await ctx.close();
  }
  // ---------- hoje.json sem "cotacao": sem tela em branco ----------
  {
    const hoje = JSON.parse(JSON.stringify(HOJE)); delete hoje.cotacao;
    const { p, ctx, erros } = await abrir(b, { agora: '2026-12-11T11:30:00-03:00', hoje });
    const ag = await txt(p, '#p-agora');
    conta(!erros.length && ag.length > 40 && !/R\$\s*5,587/.test(ag), 'hoje.json sem cotacao e sem nada guardado: mensagem clara, sem erro e sem o exemplo de 02/12', ag.slice(0, 120));
    await ctx.close();
  }
  {
    const { p, ctx } = await abrir(b, { agora: '2026-12-11T11:30:00-03:00', hoje: 404 });
    const ag = await txt(p, '#p-agora');
    conta(/Não consegui carregar/.test(ag) && /Tentar de novo/.test(ag), 'primeira abertura sem hoje.json: diz que não carregou (antes mostrava 02/12 como se fosse hoje)', ag.slice(0, 120));
    await ctx.close();
  }
  // ---------- rede presa: o dia guardado aparece em até 4 s ----------
  {
    const { p, ctx } = await abrir(b, { agora: '2026-12-11T11:30:00-03:00', awe: { USDBRL: { bid: '5.7480', pctChange: '-0.6', low: '5.73', high: '5.76', create_date: '2026-12-11 11:29:30' } }, espera: 4000 });
    await ctx.unroute('**/economia.awesomeapi.com.br/**'); await ctx.route('**/economia.awesomeapi.com.br/**', () => {});
    const t0 = Date.now(); await p.reload(); let apareceu = false;
    for (let i = 0; i < 12; i++) { await p.waitForTimeout(500); if (/R\$\s*\d/.test(await txt(p, '#p-agora'))) { apareceu = true; break; } }
    conta(apareceu, 'AwesomeAPI presa com o dia guardado: o preço aparece em até 6 s (antes: nunca)', (Date.now() - t0) + ' ms');
    await ctx.close();
  }
  // ---------- sem conexão no meio do pregão ----------
  {
    const { p, ctx } = await abrir(b, { agora: '2026-12-11T11:30:00-03:00', awe: { USDBRL: { bid: '5.7480', pctChange: '-0.6', low: '5.73', high: '5.76', create_date: '2026-12-11 11:29:30' } } });
    await ctx.route('**/*', (x) => x.abort('internetdisconnected'));
    await p.clock.runFor(3600 * 1000); await p.waitForTimeout(3000);
    const at = await txt(p, AT);
    conta(/Última taxa às 11h29/.test(at) && /sem conexão/.test(at), '1 h sem conexão: "Última taxa às 11h29, sem conexão" (antes: "Atualizado às 11h29")', at);
    await ctx.close();
  }
  // ---------- fuso do aparelho não muda nada ----------
  {
    const r = [];
    for (const tz of ['America/Sao_Paulo', 'America/New_York', 'Asia/Tokyo']) { const { p, ctx } = await abrir(b, { agora: '2026-12-11T15:00:00-03:00', tz, awe: { USDBRL: { bid: '5.7480', pctChange: '-0.6', low: '5.73', high: '5.76', create_date: '2026-12-11 14:59:30' } } }); r.push(await txt(p, AT)); await ctx.close(); }
    conta(r[0] === r[1] && r[1] === r[2], 'aparelho em São Paulo, Nova York ou Tóquio: mesmo horário de Brasília', r.join(' / '));
  }
  await b.close();
  console.log('ok:', ok, 'falhas:', falhas);
  process.exit(falhas ? 1 : 0);
})();
