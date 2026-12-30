// 20/12 (Diego aprovou a Agora "mista" escura, v3): confere, em iPhone SE, 16 e 16 Pro Max (área segura): no alto a data e a
// foto do Diego (Falar com a Mesa); "Por que mexeu?" com a MESMA conversa do Entenda e o $pot pequeno ao lado; taxa menor
// (sem "sobre ontem"); a taxa do momento numa etiqueta no eixo direito, na altura do último preço; um cartão largo do Meu
// objetivo; no iPhone 16 tudo acima da barra sem rolar; Dia/Semana/Mês/Ano, Selic e Fed só no +; "Anotar alerta" sem alerta;
// 20/12 tarde (Diego): "Por que mexeu?" mostra o texto do porquê (Lá fora / Aqui) sem seta; embaixo o Entenda sem título,
// com a seta que abre os Stories do dia em tela cheia (Mesa e depois Agenda); a folha solta da Mesa saiu; dado novo leva o $pot pequeno
// para o lado do ponto e depois ao título, e o toque marca como visto; spot-agora = 'v2' volta à Agora anterior; tom.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-agora-nova.js
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
(async () => {
  const { chromium } = require('playwright');
  const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-pregao.json'), 'utf8'));
  FIX.serie = [];
  FIX.agenda.push({ id: 'conf-eua', tipo: 'dados-eua', em: '2026-12-14T12:00:00-03:00', titulo: 'Confiança do consumidor nos EUA', nomeCurto: 'Confiança EUA',
    resultado: { frase: 'Veio abaixo do esperado', em: '2026-12-14T12:00:00-03:00', fonte: 'Conference Board' } });
  // linha do dia de 5 em 5 min (9h às 15h40), como o servidor do $pot entrega
  const pontos = []; for (let i = 0; i <= 80; i++) { const m = 540 + i * 5, t = i / 80;
    pontos.push({ em: '2026-12-14T' + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + ':00-03:00', valor: +(5.75 + 0.016 * Math.sin(Math.min(t, .45) / .45 * Math.PI / 2) - (t > .45 ? 0.02 * (t - .45) / .55 : 0)).toFixed(4) }); }
  const SER = { dia: '2026-12-14', pontos }, U = pontos[pontos.length - 1];
  const b = await chromium.launch();
  let DG = null;
  async function abrir(w, h, ls) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(FIX) }));
    await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: /serie(\?|$)/.test(r.request().url()) && !/dia=/.test(r.request().url()) ? JSON.stringify(SER) : '{"dia":"","pontos":[]}' }));
    await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: String(U.valor), create_date: '2026-12-14 15:40:00', pctChange: '-0.05', low: '5.744', high: '5.768' } }) }));
    if (DG) await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(DG) }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-14T15:40:00-03:00').getTime() });
    await p.addInitScript(ls => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
      Object.keys(ls).forEach(k => localStorage.setItem(k, ls[k])); }, ls);
    await p.goto(APP); await p.waitForTimeout(2600);
    return { p, ctx };
  }
  const conta = JSON.stringify([{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.52, em: Date.parse('2026-12-10T12:00:00-03:00') }]);
  const medir = p => p.evaluate(() => {
    const q = s => document.querySelector(s);
    const rol = q('#rolagem'), doca = q('.tabs-wrap.doca .tabbar'), sw = q('.sw .sw-botao'), pt = q('#fig .agora-pt'), fim = q('#p-agora .rodape'), tag = q('#p-agora .ag3-tag'), fig = q('#fig');
    const vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    return { ag3: document.body.classList.contains('ag3'), falar: vis(q('.popup-header .cab-falar[data-quem]')), eu: vis(q('.popup-header .cab-eu')) ? q('.cab-eu').textContent.trim() : '', quando: (q('#p-agora .ag4-quando') || {}).textContent || '', diaVis: vis(q('.popup-header .cab-dia')),
      dia: (q('.cab-dia') || {}).textContent || '', pq: (q('#p-agora .ag3-pq-h') || {}).textContent || '', conversa: !!q('#p-agora .ag3-ent #conversa'), setaPq: !!q('#p-agora [data-ag3-dia]'), ir: !!q('#p-agora .ag3-pq-h [data-ag3-mesa]') && !q('#p-agora .ag3-ent [data-ag3-mesa]'), mot: (q('#p-agora .ag3-pq-t') || {}).innerText || '', entTit: /Entenda o movimento/i.test((q('#p-agora .ag3-ent') || {}).innerText || ''),
      conv: (q('#conversa .cv-txt') || {}).textContent || '', rot: ((q('#conversa .cv-rot') || {}).textContent || '').trim().toLowerCase(),
      preco: (q('.ag3-n') || {}).textContent || '', precoPx: q('.ag3-n') ? parseFloat(getComputedStyle(q('.ag3-n')).fontSize) : 0, rsPx: q('.ag3-n small') ? parseFloat(getComputedStyle(q('.ag3-n small')).fontSize) : 0,
      obj: (q('.ag3-obj') || {}).innerText || '', objs: document.querySelectorAll('#p-agora .ag3-obj').length,
      velhos: document.querySelectorAll('#p-agora .ag2-cards').length,
      seg: q('#p-agora .fita-seg') ? getComputedStyle(q('#p-agora .fita-seg')).display : 'sem', juros: q('#p-agora .ag3-juros') ? getComputedStyle(q('#p-agora .ag3-juros')).display : 'sem',
      anotar: /Anotar alerta/.test((q('#p-agora .ag4-al') || {}).textContent || ''), candle: vis(q('#p-agora .ag4-al svg')), slotR: q('#spot-slot') && q('#spot-slot').getBoundingClientRect(), sw: sw && sw.getBoundingClientRect(), pt: pt && pt.getBoundingClientRect(), slot: !!(sw && sw.closest('.popup-header .ag3-slot')),
      tag: vis(tag) ? Object.assign(tag.getBoundingClientRect().toJSON(), { t: tag.textContent }) : null, figR: fig && fig.getBoundingClientRect().right,
      dentroGraf: [...document.querySelectorAll('#fig text')].filter(t => /^agora/i.test(t.textContent)).length,
      rola: rol.scrollHeight > rol.clientHeight + 1, fim: fim && fim.getBoundingClientRect().bottom, doca: doca ? doca.getBoundingClientRect().top : innerHeight,
      vaza: [...document.querySelectorAll('#p-agora *')].filter(e => !e.closest('.sr') && e.getBoundingClientRect().right > innerWidth + 1).length, txt: q('#p-agora').innerText };
  });
  // 1. Os três iPhones (o $pot espera a visita ao dado novo terminar: o dado já foi visto)
  for (const [nome, w, h] of [['iPhone SE', 375, 647], ['iPhone 16', 393, 759], ['iPhone 16 Pro Max', 430, 836]]) {
    const { p, ctx } = await abrir(w, h, { 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    const r = await medir(p);
    ok(r.ag3, nome + ': abre a Agora nova');
    ok(!r.falar && r.eu === 'Olá!', nome + ': no alto, o lugar da pessoa (sem nome e sem foto, "Olá!"): ' + r.eu);
    ok(!r.diaVis && /^Hoje, 14\/12 · 15h40 · ao vivo$/.test(r.quando), nome + ': a data saiu do alto e ficou embaixo da cotação: ' + r.quando);
    ok(/Por que mexeu\?/.test(r.pq) && !/ver o dia/.test(r.pq) && !r.setaPq && /^Dólar (de lado|em alta|em queda)\./.test(r.mot.trim()), nome + ': "Por que mexeu?" com o texto do porquê (sem os motivos do dia, como o dólar está): ' + r.mot.trim());
    ok(r.conversa && r.conv.length > 5 && r.rot === 'agora' && r.ir && !r.entTit, nome + ': embaixo, o Entenda (conversa do $pot) sem título; a seta para os Stories fica na linha do "Por que mexeu?": ' + r.rot + ' | ' + r.conv);
    ok(r.slot && r.sw, nome + ': $pot no alto, entre a marca e o (?)');
    ok(/^R\$\s*5,74\d$/.test(r.preco.trim()) && r.precoPx <= 48 && r.rsPx <= 16, nome + ': taxa menor no alto, R$ pequeno: ' + r.preco + ' (' + r.precoPx + '/' + r.rsPx + ' px)');
    ok(!/sobre ontem/i.test(r.txt), nome + ': sem "sobre ontem"');
    ok(r.tag && /^5,7\d{2,3}$/.test(r.tag.t) && r.pt && Math.abs((r.tag.top + r.tag.height / 2) - (r.pt.top + r.pt.height / 2)) < 4 && r.tag.right <= r.figR + 2 && r.tag.left > r.pt.right, nome + ': etiqueta da taxa no eixo direito, na altura do último preço: ' + (r.tag && r.tag.t));
    // 21/12 (Diego, TestFlight): o $pot saía 16 px para a esquerda do lugar e ficava cortado na borda; a etiqueta da taxa
    // com 4 casas passava da tela; o candle do alerta só aparecia com o + aberto
    ok(r.sw && r.slotR && r.sw.left >= r.slotR.left - 1 && r.sw.left >= 4, nome + ': o $pot fica inteiro no lugar dele, sem cortar na borda: ' + JSON.stringify({ sw: r.sw && Math.round(r.sw.left), slot: r.slotR && Math.round(r.slotR.left) }));
    ok(r.tag && r.tag.right <= w - 4, nome + ': a etiqueta da taxa fica inteira dentro da tela (' + (r.tag && Math.round(r.tag.right)) + ' de ' + w + ')');
    ok(r.candle, nome + ': o candle do alerta aparece na tela inicial, sem abrir o +');
    { const tr = await p.evaluate(() => { const g = document.querySelector('#p-agora .ag3-tag'); g.style.letterSpacing = '2px'; return g.getBoundingClientRect().right; });
      ok(tr <= w - 4, nome + ': a etiqueta continua inteira quando a letra fica mais larga (fonte que carrega depois): ' + Math.round(tr)); }
    ok(r.dentroGraf === 0, nome + ': sem "agora 5,7xx" escrito dentro do gráfico');
    ok(r.objs === 1 && /US\$\s*3\.000/.test(r.obj) && /Valor estimado R\$/.test(r.obj) && /desde 10\/12/.test(r.obj), nome + ': um cartão largo do Meu objetivo com o valor e o "desde"');
    ok(r.velhos === 0, nome + ': sem os cartões Meu dólar/Vem aí antigos');
    ok(r.seg === 'none' && r.juros === 'none', nome + ': Dia/Semana/Mês/Ano, Selic e Fed escondidos até escolher no (?)');
    ok(r.anotar, nome + ': sem alerta, a pílula embaixo do gráfico diz "Anotar alerta"');
    ok(r.vaza === 0, nome + ': nada vaza para os lados');
    if (nome !== 'iPhone SE') ok(!r.rola && r.fim <= r.doca + 1, nome + ': tudo acima da barra, sem rolar (fim ' + Math.round(r.fim) + ', barra ' + Math.round(r.doca) + ')');
    ok(!/feche o c[âa]mbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d/i.test(r.txt), nome + ': tom sem "feche o câmbio", produto ou prazo');
    await ctx.close();
  }
  // 1b. 21/12 (Diego): a última fala do $pot não leva mais o rótulo "por enquanto", que não dizia nada
  { const { p, ctx } = await abrir(393, 759, { 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    let rf = '';
    for (let i = 0; i < 45 && !rf; i++) { rf = await p.evaluate(() => { const t = (document.querySelector('#conversa .cv-txt') || {}).textContent || ''; return /^Quando sair, eu te aviso aqui/.test(t) ? ((document.querySelector('#conversa .cv-rot') || {}).textContent || '').trim() : ''; }); if (!rf) { await p.clock.runFor(4000); await p.waitForTimeout(120); } }
    ok(rf === 'sem dado novo', 'a última fala do pregão tem o rótulo "sem dado novo" (não "por enquanto"): ' + rf);
    await ctx.close(); }
  // 1c. 21/12 noite (Diego): saíram os marcos do alto, com hora, nome e linha reta; com o dedo no gráfico fica só a linha do dedo
  { const { p, ctx } = await abrir(393, 759, { 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    const fb = await (await p.$('#fig')).boundingBox();
    const antes = await p.evaluate(() => document.querySelectorAll('#p-agora .ag3-marco, #p-agora .ag3-fio').length);
    await p.mouse.move(fb.x + fb.width * 0.3, fb.y + fb.height * 0.6); await p.mouse.down(); await p.mouse.move(fb.x + fb.width * 0.4, fb.y + fb.height * 0.6, { steps: 4 });
    const info = await p.evaluate(() => { const i = document.querySelector('#p-agora .arr-info'); return !!(i && i.textContent.trim()); });
    await p.mouse.up(); await p.waitForTimeout(200);
    ok(antes === 0 && info, 'sem marcos nem linhas retas no gráfico; o dedo mostra hora, taxa e variação: ' + JSON.stringify({ antes, info }));
    await ctx.close(); }
  // 2. O + mostra o período, a faixa do dia, Selic e Fed
  { const { p, ctx } = await abrir(393, 759, { 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    await p.click('.popup-header .cab-ajuda'); await p.click('[data-q4=mais]'); await p.waitForTimeout(500);
    const r = await medir(p);
    ok(r.juros !== 'none', 'pelo (?), "Mínima, máxima e juros" mostra Selic e Fed (os períodos ficam na própria escolha)');
    await ctx.close(); }
  // 3. Sem objetivo anotado e com alerta
  { const { p, ctx } = await abrir(393, 759, { 'spot-ag3-visto': 'ult:conf-eua', 'spot-alertas': JSON.stringify([{ valor: 5.744, dir: 'abaixo', criadoEm: Date.parse('2026-12-14T10:00:00-03:00') }]) });
    const r = await medir(p);
    ok(/Anotar meu objetivo/.test(r.obj), 'sem conta anotada, o cartão convida: Anotar meu objetivo');
    ok(!r.anotar, 'com alerta anotado, some o "Anotar alerta"');
    await ctx.close(); }
  // 4. Dado novo: o $pot pequeno vai ao lado do ponto, depois ao título "Por que mexeu?"; tocar no bloco marca como visto
  { const { p, ctx } = await abrir(393, 759, { 'spot-vencs': conta });
    // 21/12 noite (Diego): ele desce até perto do ponto e diz o que saiu (as regras completas estão em teste-grafico-pontos.js)
    const ponto = await p.evaluate(() => { const c = document.querySelector('#fig .fato[data-id="conf-eua"] .center'), s = document.querySelector('.sw.guia .sw-botao'), bl = document.querySelector('.ag3-balao'); if (!c || !s || !bl) return null;
      const a = c.getBoundingClientRect(), b = s.getBoundingClientRect(), dx = Math.max(b.left - a.right, a.left - b.right, 0), dy = Math.max(b.top - a.bottom, a.top - b.bottom, 0); return { dist: Math.hypot(dx, dy), txt: bl.innerText }; });
    ok(ponto && ponto.dist > 0 && ponto.dist <= 114 && /Confiança/.test(ponto.txt), 'dado novo: o $pot fica perto do ponto do dado (não em cima) e diz o que saiu: ' + JSON.stringify(ponto));
    await p.waitForTimeout(6300);
    // 21/12 (Diego, foto das 10h): o $pot pequeno parava em cima do texto; agora ele chama no próprio lugar, ao lado da fala
    const texto = await p.evaluate(() => { const sl = document.querySelector('#spot-slot'), s = document.querySelector('.sw .sw-botao'), t = document.querySelector('#p-agora .ag3-pq-t');
      const b = s.getBoundingClientRect(), tt = t.getBoundingClientRect(); return { noLugar: !!s.closest('#spot-slot'), chama: sl.classList.contains('ag3-chama'), cobre: b.right > tt.left + 2 && b.bottom > tt.top && b.top < tt.bottom }; });
    ok(texto.noLugar && texto.chama && !texto.cobre, 'depois, o $pot chama para o "Por que mexeu?" do lugar dele, sem cobrir o texto: ' + JSON.stringify(texto));
    await p.click('#p-agora .ag3-pq-t'); await p.waitForTimeout(400);
    const visto = await p.evaluate(() => localStorage.getItem('spot-ag3-visto'));
    ok(visto === 'ult:conf-eua', 'tocar no "Por que mexeu?" marca o dado como visto');
    await ctx.close(); }
  // 4b. Com o texto "POR QUE O DÓLAR..." do dia, o alto mostra Lá fora e Aqui; a seta do Entenda abre a Mesa (Stories)
  DG = { versao: 1, data: '2026-12-14', audio: { id: 'au14', url: 'https://app.mesadecambio.com.br/audio/2026-12-14.mp3', em: '2026-12-14T09:03:00-03:00', titulo: 'Leitura do Diego', duracaoSeg: 142 }, textos: [
    { id: 'ex1', tipo: 'expectativa', titulo: 'Expectativa do dólar - 14/12', em: '2026-12-14T06:40:00-03:00', publicadoEm: '2026-12-14T06:40:00-03:00',
      texto: '*EXPECTATIVA DO DÓLAR HOJE - 14/12*\n\n*Termômetros do pré-mercado (6h38)*\n• *Dólar global (DXY):* 106,1 (estável)\n• *Juros EUA 10 anos:* 4,95% ▲\n• *Nasdaq futuro:* +0,6% ▲\n\n*Destaque do dia*\nConfiança do consumidor nos EUA, às 12h' },
    { id: 'pq1', titulo: 'Por que o dólar caiu hoje', em: '2026-12-14T13:10:00-03:00', publicadoEm: '2026-12-14T13:10:00-03:00',
    texto: '*POR QUE O DÓLAR CAI HOJE - 14/12*\n\n• *Exterior:* dólar perde força lá fora depois da confiança do consumidor americano vir abaixo do esperado.\n• *Brasil:* investidor estrangeiro segue trazendo recursos para a bolsa, o que ajuda o real.' }] };
  for (const [nome, w, h] of [['iPhone 16', 393, 759], ['iPhone 16 Pro Max', 430, 836]]) {
    const { p, ctx } = await abrir(w, h, { 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    const r = await medir(p);
    ok(/LÁ FORA|Lá fora/.test(r.mot) && /AQUI|Aqui/.test(r.mot) && /confiança do consumidor/.test(r.mot) && /investidor estrangeiro/i.test(r.mot), nome + ': com o texto do dia, "Por que mexeu?" mostra Lá fora e Aqui');
    ok(!r.rola && r.fim <= r.doca + 1 && r.vaza === 0, nome + ': com os motivos, tudo acima da barra, sem rolar e sem vazar ' + JSON.stringify({ rola: r.rola, fim: r.fim, doca: r.doca, vaza: r.vaza, graf: r.grafH }));
    if (nome === 'iPhone 16') {
      // 20/12 tarde (Diego): a seta abre a sequência de Stories do dia (Mesa e depois Agenda), não a aba Mesa nem a folha solta
      await p.click('#p-agora [data-ag3-mesa]'); await p.waitForTimeout(500);
      const st = () => p.evaluate(() => { const el = document.querySelector('#ag3-st'); if (!el) return null; const r = el.getBoundingClientRect();
        return { cheia: r.top <= 1 && r.height >= innerHeight - 1, barras: el.querySelectorAll('.st-barras i').length, at: [...el.querySelectorAll('.st-barras i')].findIndex(i => i.classList.contains('at')),
          parte: ((el.querySelector('.st-barras u') || { dataset: {} }).dataset.parte || '1/1').split('/').map(Number), rot: el.querySelector('.st-rot').textContent, h3: ((el.querySelector('.st-c h3') || {}).textContent || '').trim(), folha: !!document.querySelector('#folha:not([hidden]) .folha'),
          bts: [...el.querySelectorAll('.st-bts .st-bt')].map(b => b.textContent.trim()), agenda: !!el.querySelector('.st-ag'), txt: el.innerText }; });
      const s0 = await st();
      ok(s0 && s0.cheia && s0.barras >= 3 && s0.at === 0 && /Notícias · 1 de \d+/.test(s0.rot) && s0.h3.length > 3 && !s0.folha, 'a seta do Entenda abre os Stories em tela cheia, com tracinhos, no 1º item da Mesa: ' + (s0 && s0.rot) + ' | ' + (s0 && s0.h3));
      // 21/12 (Diego): o Story fica como o post; o item que não cabe numa tela continua na seguinte. O modelo vale para o item inteiro
      const lerMd = () => p.evaluate(() => { const el = document.querySelector('#ag3-st'); return { nsm: !!el.querySelector('.nsm, .nsm-bt, [data-ct]'), obj: !!el.querySelector('.ag3-obj'), nums: [...el.querySelectorAll('.st-nums small')].map(x => x.textContent) }; });
      const md = await lerMd(); for (let i = 1; i < s0.parte[1]; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150); const m = await lerMd(); md.nsm = md.nsm || m.nsm; md.obj = md.obj || m.obj; md.nums = md.nums.concat(m.nums); }
      for (let i = 1; i < s0.parte[1]; i++) { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150); }
      ok(!md.nsm && md.obj && md.nums.indexOf('dólar agora') >= 0, 'item no modelo aprovado: números com o dólar agora e o Meu objetivo, sem o quadro Na sua mesa: ' + JSON.stringify(md));
      const ft = await p.evaluate(() => { const f = document.querySelector('#ag3-st .st-foto'); return f ? getComputedStyle(f).backgroundImage : ''; });
      ok(/imagens\//.test(ft), 'o item dos Stories tem a imagem de fundo do cartão da Mesa: ' + ft.slice(0, 80));
      ok(s0 && s0.bts.join('|') === 'Ver no gráfico|Enviar', 'cada item da Mesa tem "Ver no gráfico" e "Enviar": ' + (s0 && s0.bts.join('|')));
      let certo = true; for (let i = 1; i < s0.parte[1]; i++) { await p.mouse.click(370, 640); await p.waitForTimeout(300); const x = await st(); certo = certo && x && x.at === 0 && x.parte[0] === i + 1; }
      await p.mouse.click(370, 640); await p.waitForTimeout(300);
      const s1 = await st(); ok(certo && s1 && s1.at === 1, 'tocar à direita passa as telas do item e depois o próximo item');
      for (let i = 0; i < s0.parte[1]; i++) { await p.mouse.click(30, 640); await p.waitForTimeout(300); }
      const s2 = await st(); ok(s2 && s2.at === 0 && s2.parte[0] === 1, 'tocar à esquerda volta');
      const vistos = []; let sa = s2; for (let i = 0; i < 40 && sa && !sa.agenda; i++) {
        if (sa.parte[0] === 1) vistos.push(await p.evaluate(() => { const el = document.querySelector('#ag3-st'); return { eti: (el.querySelector('.st-eti') || {}).textContent || '', h3: (el.querySelector('.st-c h3') || {}).textContent || '', ouvir: !!el.querySelector('.st-play[data-st-tocar]'), nums: [...el.querySelectorAll('.st-tl > span:first-child')].map(x => x.textContent), cor: [...el.querySelectorAll('.st-tl')].filter(l => /[▲▼]/.test(l.textContent)).every(l => l.querySelector(/▲/.test(l.textContent) ? '.c-up' : '.c-dn')) && ![...el.querySelectorAll('.st-tl')].some(l => !/[▲▼]/.test(l.textContent) && l.querySelector('.c-up, .c-dn')) }; }));
        await p.mouse.click(370, 640); await p.waitForTimeout(250); sa = await st(); }
      const ho = vistos.map(v => (/(\d{1,2})h(\d{2})/.exec(v.eti) || []).slice(1).join('.')).map(Number), au = vistos.filter(v => /Áudio do Diego/.test(v.eti))[0], exv = vistos.filter(v => /Expectativa do dólar/.test(v.h3))[0];
      ok(ho.length && ho.every(h => h > 0) && ho.every((h, i) => !i || h <= ho[i - 1]), 'os itens da Mesa vão do mais recente ao mais antigo (Diego, 21/12): ' + vistos.map(v => v.eti).join(' | '));
      ok(au && au.ouvir && /^\w{3} \d{2} \w{3} · 9h03 · /.test(au.eti), 'o áudio da manhã entra na sequência, na hora dele, com o botão de ouvir');
      ok(exv && /^[^|]*DXY[^|]*\|Juros EUA[^|]*\|Nasdaq[^|]*$/.test(exv.nums.join('|')) && exv.cor, 'a Expectativa do dólar mostra os termômetros, com as setas e cores do post (Diego, 22/12): ' + JSON.stringify(exv));
      ok(sa && sa.agenda && /Agenda · 1 de \d+/.test(sa.rot) && /Fechamento do dólar/.test(sa.h3), 'depois da Mesa vem a Agenda (o fechamento das 17h primeiro): ' + (sa && sa.rot) + ' | ' + (sa && sa.h3));
      ok(sa && !/feche o c[âa]mbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d/i.test(sa.txt), 'Stories: tom sem "feche o câmbio", produto ou prazo');
      await p.click('#ag3-st .st-x'); await p.waitForTimeout(300);
      ok(!(await st()), 'o X fecha os Stories e volta à Agora');
    }
    await ctx.close();
  }
  // 4d. 21/12 (falhou no GitHub): porquê mais longo no iPhone 16. O bloco aperta, o gráfico não encolhe abaixo do mínimo
  // e tudo continua acima da barra, com Lá fora e Aqui à vista
  { const dg0 = DG; DG = JSON.parse(JSON.stringify(DG));
    DG.textos[1].texto = '*POR QUE O DÓLAR CAI HOJE - 14/12*\n\n• *Exterior:* dólar perde força lá fora depois da confiança do consumidor americano vir abaixo do esperado, e os juros dos títulos americanos de dez anos também recuam no dia.\n• *Brasil:* investidor estrangeiro segue trazendo recursos para a bolsa brasileira, o que ajuda o real e alivia a pressão sobre o câmbio nesta tarde.';
    const { p, ctx } = await abrir(393, 759, { 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    const r = await medir(p), g = await p.evaluate(() => document.querySelector('#fig').offsetHeight);
    ok(/LÁ FORA|Lá fora/.test(r.mot) && /AQUI|Aqui/.test(r.mot), 'porquê longo: Lá fora e Aqui continuam à vista');
    ok(!r.rola && r.fim <= r.doca + 1 && r.vaza === 0, 'porquê longo no iPhone 16: tudo acima da barra, sem rolar ' + JSON.stringify({ rola: r.rola, fim: r.fim, doca: r.doca }));
    ok(g >= 146, 'porquê longo: o gráfico não fica menor que o mínimo (' + g + ' px)');
    await ctx.close(); DG = dg0; }
  DG = null;
  // 4c. 20/12 (Diego): a tela simples saiu da Agora nova; quem tinha escolhido a simples abre a Agora nova, sem o botão
  { const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    const r = await p.evaluate(() => ({ ag3: !!document.querySelector('#p-agora .ag3-pq'), simples: document.body.classList.contains('tela-simples') || !!document.querySelector('.as-tela'), bt: !!document.querySelector('[data-trocar-tela]') }));
    ok(r.ag3 && !r.simples && !r.bt, 'sem tela simples na Agora nova (nem o botão), mesmo para quem tinha escolhido: ' + JSON.stringify(r));
    // "Ver no gráfico" nos Stories fecha e mostra o ponto do item na Agora
    await p.click('#p-agora [data-ag3-mesa]'); await p.waitForTimeout(400);
    for (let i = 0; i < 25; i++) { const h = await p.evaluate(() => (document.querySelector('#ag3-st .st-c h3') || {}).textContent || ''); if (/Confiança EUA/.test(h)) break; await p.mouse.click(370, 640); await p.waitForTimeout(250); }
    await p.click('#ag3-st [data-st-grafico]'); await p.waitForTimeout(400);
    const g = await p.evaluate(() => ({ aberto: !!document.querySelector('#ag3-st'), agora: !!document.querySelector('#p-agora .ag3-pq') && getComputedStyle(document.querySelector('#p-agora')).display !== 'none', pisca: document.querySelectorAll('#p-agora .ag3-pisca').length }));
    ok(!g.aberto && g.agora && g.pisca > 0, '"Ver no gráfico" fecha os Stories e mostra o ponto do dado na Agora: ' + JSON.stringify(g));
    await ctx.close(); }
  // 6. 21/12 (Diego): o (?) volta ao topo com o tour da Agora nova (os blocos de vidro saíram no mesmo dia, pedido dele)
  { const { p, ctx } = await abrir(393, 759, { 'spot-vencs': conta, 'spot-ag3-visto': 'ult:conf-eua' });
    const r = await p.evaluate(() => { const a = document.querySelector('.popup-header .cab-ajuda[data-tour]'); const bl = [...document.querySelectorAll('#p-agora .ag3-bloco')];
      return { ajuda: !!a && a.getBoundingClientRect().width > 0, blocos: bl.length, vidro: bl.every(e => /blur/.test(getComputedStyle(e).backdropFilter || getComputedStyle(e).webkitBackdropFilter || '')), dolar: !!document.querySelector('#p-agora .ag3-b-dolar #fig') }; });
    ok(r.ajuda, 'o (?) está no topo da Agora nova');
    // 21/12 manhã (Diego, TestFlight): a Agora volta ao desenho aprovado, sem os blocos de vidro
    ok(!r.vidro || r.blocos === 0, 'a Agora fica sem os blocos de vidro (decisão do Diego, 21/12): ' + JSON.stringify(r));
    await p.click('.popup-header .cab-ajuda'); await p.click('[data-q4=tour]'); await p.waitForTimeout(700);
    const t = await p.evaluate(() => { const bal = document.querySelector('.tour .tour-bal'); return bal ? bal.innerText : ''; });
    ok(/O dólar agora/.test(t) && /1 de 8/.test(t), 'pelo (?), "Como usar esta tela" abre o tour (8 passos): ' + t.replace(/\s+/g, ' ').slice(0, 60));
    await ctx.close(); }
  // 5. spot-agora = 'v2' volta à Agora anterior
  { const { p, ctx } = await abrir(393, 759, { 'spot-agora': 'v2' });
    const r = await medir(p);
    ok(!r.ag3 && r.velhos > 0, 'spot-agora = v2 volta à Agora anterior');
    await ctx.close(); }
  await b.close();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok');
  process.exit(falhas ? 1 : 0);
})();
