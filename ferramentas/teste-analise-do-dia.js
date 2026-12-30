// 21/12/2026 noite (Diego): "Preciso responder ali o que diz a pergunta: Por que mexeu? Falas soltas não resolvem, precisa ter
// contexto e dados"; e "algumas vezes o texto ficou enorme". Confere, com respostas escritas para quatro pregões reais e a linha
// do dólar de 5 em 5 min: a resposta aparece com a hora dela, em poucas linhas, e o Story traz o complemento e as fontes; ela sai
// da tela quando o dólar vira, quando fica velha ou quando sai um "Por que" mais novo; sem resposta, o app não inventa motivo.
// FOTOS=pasta guarda as telas. Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-analise-do-dia.js
const fs = require('fs'), path = require('path');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
(0, eval)(fs.readFileSync(path.join(__dirname, '../app-previa/lib/analise-dia.js'), 'utf8'));
const AD = globalThis.SpotAnaliseDia, SER = ler('serie-5min-2026-12.json').dias, AN = ler('analises-2026-12.json').dias;
const BASE = { '2026-12-11': 5.782, '2026-12-17': 5.776, '2026-12-18': 5.677, '2026-12-21': 5.659 };
const ptsDe = (dia, ate) => SER[dia].filter(x => x[0] <= ate).map(x => ({ em: dia + 'T' + x[0] + ':00-03:00', valor: x[1] }));

// 1. a regra, sem tela
{ const l = AN['2026-12-21'], ag = h => new Date('2026-12-21T' + h + ':00-03:00');
  const A = (h, valor, de, o) => AD.atual(Object.assign({ analises: l, agora: ag(h), valor, base: 5.659, valorEm: () => de }, o));
  ok(A('10:30', 5.68, 5.68).a === l[0], 'aparece a mais nova do momento'); ok(!A('09:30', 5.68, 5.68).a, 'antes da hora dela não aparece');
  ok(A('11:00', 5.65, 5.68).virou === l[0], 'dólar em alta virou queda: a resposta sai'); ok(A('11:00', 5.70, 5.68).a === l[0], 'andou mais no mesmo sentido: fica'); ok(A('11:00', 5.73, 5.68).virou === l[0], 'disparou depois dela: sai');
  ok(!A('14:10', 5.68, 5.68).a, 'mais de 4 horas depois: sai'); ok(!A('16:00', 5.66, null).a, 'sem saber o dólar daquela hora: não aparece');
  ok(A('18:00', 5.654, 5.654, { fechou: true }).a === l[2] && !A('17:05', 5.654, 5.654, { fechou: true }).a, 'mercado fechado: só a do fechamento');
  ok(Object.values(AN).flat().every(a => a.texto.length <= 180 && a.mais.length <= 320 && a.fontes.length), 'exemplos no tamanho e com fonte'); }

// 2. na tela
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch();
  async function abrir([w, h], dia, hora, o = {}) {
    const H = ler('hoje-' + dia + '.json'), D = ler('diego-' + dia + '.json'), now = Date.parse((o.hoje || dia) + 'T' + hora + ':00-03:00');
    H.analises = o.analise ? AN[dia].filter(a => Date.parse(a.em) <= now) : undefined; H.serie = []; H.cotacao.valor = H.cotacao.fechamentoAnterior = BASE[dia]; H.cotacao.variacaoPct = null; H.linhaDoTempo = (H.linhaDoTempo || []).filter(x => Date.parse(x.em) <= now);
    H.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; });
    if (now < Date.parse(dia + 'T17:50:00-03:00')) H.resumo = null;
    D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.criadoEm) <= now); if (o.sem) D.textos = D.textos.filter(t => !o.sem.test(t.titulo + t.texto));
    const pontos = o.hoje ? ptsDe(dia, '17:00') : ptsDe(dia, hora), U = pontos[pontos.length - 1];
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const J = (r, x) => ctx.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
    await J('**/hoje.json*', H); await J('**/diego.json*', D);
    await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: /serie(\?|$)/.test(r.request().url()) && !/dia=/.test(r.request().url()) && U ? JSON.stringify({ dia, pontos }) : '{"dia":"","pontos":[]}' }));
    await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => U ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: String(U.valor), create_date: dia + ' ' + U.em.slice(11, 19), pctChange: ((U.valor / BASE[dia] - 1) * 100).toFixed(2), low: String(Math.min(...pontos.map(x => x.valor))), high: String(Math.max(...pontos.map(x => x.valor))) } }) }) : r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.stack.slice(0, 400)); });
    await p.clock.install({ time: now });
    await p.addInitScript(now => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 });
      S('spot-vencs', [{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.72, em: Date.parse('2026-12-10T12:00:00-03:00') }]); S('spot-perfil', { lado: 'paga', conta: 'v1' });
      S('spot-lembretes', { prox: '2026-12-31', dias: [] }); S('spot-dica-ponto', { tocou: 1 }); S('spot-aviso-audio', { dia: '2026-12-21', id: 'x', n: 1, ouviu: 1 }); }, now);
    await p.goto(APP); await p.waitForTimeout(FOTOS && o.foto ? 11500 : 3000);
    // a fala que acabou de crescer reencaixa o gráfico em até 120 ms
    for (let i = 0; i < 6 && w > 380 && await p.evaluate(() => { const x = document.querySelector('#rolagem'); return x.scrollHeight - x.clientHeight > 1; }); i++) await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const q = s => document.querySelector(s), rol = q('#rolagem'), t = q('#p-agora .ag3-pq-t'), a = q('#p-agora .ag3-an'), doca = q('.tabs-wrap.doca .tabbar');
      const lin = e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; };
      return { analise: a ? a.textContent : '', linhas: a ? lin(a) : 0, hora: (q('#p-agora .ag3-pq-h span') || {}).textContent || '', nota: (q('#p-agora .ag3-an-nota') || {}).textContent || '', bloco: t.textContent, lis: t.querySelectorAll('li').length, cortada: [...t.querySelectorAll('p')].some(e => e.scrollHeight > e.clientHeight + 2),
        v: (q('#p-agora .ag3-v b') || {}).textContent || '', conversa: !!q('#p-agora .ag3-ent #conversa, #p-agora .ag3-ent .ag2-pregao'), graf: q('#fig').offsetHeight, area: q('#fig').offsetHeight - 46, rola: rol.scrollHeight - rol.clientHeight, fim: q('#p-agora .rodape').getBoundingClientRect().bottom, doca: doca.getBoundingClientRect().top,
        topoSpot: Math.min(...[...document.querySelectorAll('#spot-slot .sw-botao svg *')].map(e => e.getBoundingClientRect()).filter(x => x.width > 4 && x.height > 4).map(x => x.top)) ,
        vaza: [...document.querySelectorAll('#p-agora *')].filter(e => !e.closest('.sr') && e.getBoundingClientRect().right > innerWidth + 1).length }; });
    if (FOTOS && o.foto) await p.screenshot({ path: path.join(FOTOS, o.foto + '.png') });
    if (o.story) { await p.locator('#p-agora .ag3-an').click(); await p.waitForTimeout(FOTOS ? 2500 : 900);
      r.story = await p.evaluate(() => { const st = document.querySelector('#ag3-st'), x = st && st.querySelector('.st-an'); if (!x) return null; const f = [...x.querySelectorAll('.st-fonte a')];
        return { txt: x.textContent, h3: x.querySelector('h3').textContent, fontes: f.map(a => a.href), fim: x.getBoundingClientRect().bottom, bts: Math.min(...[...st.querySelectorAll('.st-bt')].map(e => e.getBoundingClientRect().top)), bt: [...st.querySelectorAll('.st-bt')].map(e => e.textContent).join('|') }; });
      if (FOTOS && o.foto) await p.screenshot({ path: path.join(FOTOS, o.foto + '-story.png') }); }
    if (o.mesa) { await p.evaluate(() => { document.querySelectorAll('.st-x,[data-st-fechar]').forEach((e, i) => i || e.click()); }); await p.waitForTimeout(500); await p.locator('.tabs-wrap.doca .tabbar button', { hasText: 'Notícias' }).click(); await p.waitForTimeout(700); r.mesa = await p.evaluate(() => document.querySelectorAll('#p-mesa .me3-li').length); }
    await ctx.close(); console.log('      ' + dia.slice(8) + ' ' + hora + ' ' + w + 'px ' + JSON.stringify(r)); return r;
  }
  const I16 = [393, 759], SE = [375, 647], D11 = '2026-12-11', D17 = '2026-12-17', D18 = '2026-12-18', D21 = '2026-12-21';
  const cabe = (r, n) => { ok(r.rola <= 1 && r.fim <= r.doca + 1 && !r.vaza && r.area >= 100 && !r.cortada, n + ': sem rolar nem cortar, linha do gráfico com ' + r.area + ' px de altura (gráfico ' + r.graf + ')'); ok(r.topoSpot >= -1, n + ': a plaquinha do $pot aparece inteira'); ok(r.conversa, n + ': a conversa do $pot continua embaixo'); };
  const tem = (r, a, n) => { ok(r.analise === a.texto && r.linhas <= 5 && !r.lis, n + ': a resposta, inteira, em ' + r.linhas + ' linhas'); ok(r.hora === (a.fechamento ? 'observações do fechamento' : 'observações das ' + a.em.slice(11, 13).replace(/^0/, '') + 'h' + a.em.slice(14, 16).replace('00', '')), n + ': diz de quando ela é (' + r.hora + ')'); };
  const T = [];
  // cada resposta 20 minutos depois de escrita, no 16 e no SE
  const FT = { '2026-12-21T10:00': '1-dia-calmo-10h', '2026-12-18T11:30': '2-dia-calmo-11h30', '2026-12-17T10:00': '3-dia-forte-10h', '2026-12-17T17:50': '4-dia-forte-fechamento' };
  Object.keys(AN).forEach(dia => AN[dia].forEach(a => { const d = new Date(Date.parse(a.em) + 5 * 60000 - 3 * 3600000).toISOString().slice(11, 16), foto = FT[a.em.slice(0, 16)], n = dia.slice(8) + ' ' + d;
    T.push([I16, dia, d, { analise: 1, foto, story: 1 }, r => { tem(r, a, n); cabe(r, n); const s = r.story; ok(s && s.h3 === a.texto && s.txt.includes(a.mais) && s.fontes.length === a.fontes.length && s.fim <= s.bts + 1 && s.txt.includes('Fonte: '), n + ': o Story traz complemento e fontes, sem passar por baixo do botão'); }]);
    T.push([SE, dia, d, { analise: 1 }, r => { tem(r, a, 'SE ' + n); ok(!r.vaza && !r.cortada, 'SE ' + n + ': nada vaza nem corta'); }]); }));
  T.push([I16, D21, '12:00', { foto: '5-sem-analise' }, r => { ok(!r.analise && !r.hora && r.bloco, 'sem análise: como o dólar está, sem motivo inventado: ' + r.bloco); cabe(r, 'sem análise'); }],
    [I16, D17, '11:00', { }, r => { ok(!r.analise && r.lis, 'sem análise e com "Por que" publicado: ficam os motivos dele'); cabe(r, 'motivos publicados'); }],
    [I16, D21, '10:25', { analise: 1, mesa: 1 }, r => ok(r.mesa > 0, 'a aba Mesa continua abrindo com ' + r.mesa + ' itens')],
    [I16, D21, '14:30', { analise: 1 }, r => ok(!r.analise, 'análise de mais de 4 horas não aparece')],
    [I16, D18, '11:00', { analise: 1, hoje: '2026-12-19' }, r => ok(!r.analise, 'sábado: nenhuma análise de sexta como se fosse de hoje')]);
  for (let i = 0; i < T.length; i += 3) { const g = T.slice(i, i + 3), rs = await Promise.all(g.map(t => abrir(t[0], t[1], t[2], t[3]))); g.forEach((t, j) => t[4](rs[j])); }
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
