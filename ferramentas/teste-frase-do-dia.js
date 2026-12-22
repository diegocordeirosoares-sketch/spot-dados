// 21/12/2026 noite (Diego): "o Por que mexeu deveria falar mais coisas no dia". Confere a frase do momento (lib/frase-dia.js)
// com a linha real do dólar de 5 em 5 min e os textos publicados de 17 e 21/12:
//   a frase bate com o % da tela a cada 5 min de cinco dias reais; nunca diz motivo nem prevê preço; vira quando o dólar vira;
//   motivo só copiado de texto publicado, nunca antes da hora dele; o Lá fora / Aqui continua; no iPhone 16 nada rola e o
//   gráfico não encolhe abaixo do mínimo. FOTOS=pasta guarda as telas.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-frase-do-dia.js
const fs = require('fs'), path = require('path');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const lib = f => (0, eval)(fs.readFileSync(path.join(__dirname, '../app-previa/lib', f), 'utf8'));
lib('spot-logica.js'); lib('frase-dia.js');
const F = globalThis.SpotLogica.fmt, FD = globalThis.SpotFraseDia, SER = ler('serie-5min-2026-12.json').dias;
const BASE = { '2026-12-15': 5.773, '2026-12-16': 5.771, '2026-12-17': 5.776, '2026-12-18': 5.677, '2026-12-21': 5.659 };
const ptsDe = (dia, ate) => SER[dia].filter(x => x[0] <= ate).map(x => ({ em: dia + 'T' + x[0] + ':00-03:00', valor: x[1] }));
const mov = (pontos, base, mais) => { const u = pontos[pontos.length - 1].valor; return FD.movimento(Object.assign({ F, pontos, valor: u, base, variacao: (u / base - 1) * 100, ref: 'ontem' }, mais)); };

// 1. cinco dias reais, a cada 5 minutos
{ let n = 0; const erros = [];
  for (const dia in BASE) for (const [hora, valor] of SER[dia]) {
    const pts = ptsDe(dia, hora), fechou = hora >= '17:00', t = mov(pts, BASE[dia], { fechou }), v = (valor / BASE[dia] - 1) * 100; if (!t) continue; n++;
    const e = m => erros.push(dia + ' ' + hora + ' (' + v.toFixed(2) + '%) ' + m + ': ' + t);
    if (/(agora sobe|em (leve )?alta( forte)?\.$)/.test(t) && !/abriu em alta de [\d,]+%\.$/.test(t) && v < 0) e('diz alta com o dólar em queda');
    if (/(agora cai|em (leve )?queda( forte)?\.$)/.test(t) && !/abriu em queda de [\d,]+%\.$/.test(t) && v > 0) e('diz queda com o dólar em alta');
    if (/quase igual a ontem\.$/.test(t) && !/^O dólar abriu/.test(t) && Math.abs(v) >= 0.05) e('diz quase igual');
    if (/devolveu tudo/.test(t) && v >= 0.05 || /recuperou tudo/.test(t) && v <= -0.05) e('diz tudo');
    const mx = Math.max(...pts.map(p => p.valor)), mn = Math.min(...pts.map(p => p.valor));
    if (/perto da máxima/.test(t) && (mx - valor) / BASE[dia] * 100 > 0.4 || /perto da mínima/.test(t) && (valor - mn) / BASE[dia] * 100 > 0.4) e('longe do extremo');
    if (/por causa|porque|após|depois d|com o? ?exterior|puxad|Fed|Copom|Focus|\bvai\b|deve |tende/i.test(t)) e('motivo ou previsão');
    if (t.split(/[.!?]\s/).length > 2 || t.length > 130) e('comprida');
    if (hora < '17:00' && /fechou/.test(t) || fechou && /agora|está/.test(t)) e('tempo do verbo');
  }
  ok(n > 450 && !erros.length, n + ' momentos reais conferidos contra a taxa' + (erros.length ? '\n' + erros.slice(0, 8).join('\n') : '')); }
// 2. casos de borda
{ const P = vs => vs.map((v, i) => ({ em: new Date(Date.parse('2026-12-21T09:00:00-03:00') + i * 6e5).toISOString(), valor: 5 * (1 + v / 100) }));
  ok(/recuperou tudo e agora sobe\.$/.test(mov(P([0, -.4, -.8, 0, .2, .29, .29]), 5).replace('sobe pouco', 'sobe')), 'caiu e virou: ' + mov(P([0, -.4, -.8, 0, .2, .29, .29]), 5));
  ok(/^Dia de vaivém/.test(mov(P([0, .5, 0, -.5, .1]), 5)), 'dois extremos: ' + mov(P([0, .5, 0, -.5, .1]), 5));
  ok(FD.movimento({ F, pontos: P([0, .5, .5]), valor: 5.025, base: 5, variacao: 1.2, ref: 'ontem' }) === null, 'base diferente da do % da tela: a frase se cala');
  ok(mov(P([.2]), 5) === null, 'um ponto só: sem frase'); }
// 3. frase e motivo escritos
{ const t = (tipo, hora, texto) => ({ tipo, titulo: 'x', texto, publicadoEm: '2026-12-21T' + hora + ':00-03:00' }), ag = h => new Date('2026-12-21T' + h + ':00-03:00');
  const meio = t('alerta-motivo', '12:00', '*POR QUE O DÓLAR ANDA DE LADO*\n\n*Em uma frase:* manhã calma, com agenda leve.');
  const E = (h, valor, de, ts) => FD.escrita({ F, agora: ag(h), textos: ts || [meio], valor, variacao: (valor / 5 - 1) * 100, valorEm: () => de });
  ok(E('12:30', 5.01, 5.008).txt === 'Manhã calma, com agenda leve.', 'o "Em uma frase" do meio do dia aparece');
  ok(E('13:45', 5.01, 5.008) === null, 'depois de 90 min ele sai');
  ok(E('12:30', 5.04, 5.008) === null, 'se o dólar andou mais de 0,30% depois dele, ele sai');
  ok(E('18:00', 5.02, 5, [t('fechamento', '17:50', '*Em uma frase:* o dólar fechou em queda.')]) === null, 'fechamento que contradiz a taxa não aparece'); }

// 4. na tela
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch();
  async function abrir([w, h], dia, hora, o = {}) {
    const H = ler('hoje-' + dia + '.json'), D = ler('diego-' + dia + '.json'), now = Date.parse((o.hoje || dia) + 'T' + hora + ':00-03:00');
    H.serie = []; H.cotacao.valor = H.cotacao.fechamentoAnterior = BASE[dia]; H.cotacao.variacaoPct = null; H.linhaDoTempo = (H.linhaDoTempo || []).filter(x => Date.parse(x.em) <= now);
    H.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; });
    if (now < Date.parse(dia + 'T17:50:00-03:00')) H.resumo = null;
    D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.criadoEm) <= now); if (o.sem) D.textos = D.textos.filter(t => !o.sem.test(t.titulo + t.texto));
    const pontos = o.hoje ? ptsDe(dia, '17:00') : ptsDe(dia, hora), U = pontos[pontos.length - 1];
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const J = (r, x) => ctx.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
    await J('**/hoje.json*', H); await J('**/diego.json*', D);
    await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: /serie(\?|$)/.test(r.request().url()) && !/dia=/.test(r.request().url()) && U ? JSON.stringify({ dia, pontos }) : '{"dia":"","pontos":[]}' }));
    await ctx.route(/awesomeapi/, r => U ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: String(U.valor), create_date: dia + ' ' + U.em.slice(11, 19), pctChange: ((U.valor / BASE[dia] - 1) * 100).toFixed(2), low: String(Math.min(...pontos.map(x => x.valor))), high: String(Math.max(...pontos.map(x => x.valor))) } }) }) : r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: now });
    await p.addInitScript(now => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 });
      S('spot-vencs', [{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.72, em: Date.parse('2026-12-10T12:00:00-03:00') }]); S('spot-perfil', { lado: 'paga', conta: 'v1' });
      S('spot-lembretes', { prox: '2026-12-31', dias: [] }); S('spot-dica-ponto', { tocou: 1 }); S('spot-aviso-audio', { dia: '2026-12-21', id: 'x', n: 1, ouviu: 1 }); }, now);
    await p.goto(APP); await p.waitForTimeout(FOTOS && o.foto ? 11500 : 3000);
    // a fala que acabou de crescer reencaixa o gráfico em até 120 ms
    for (let i = 0; i < 6 && w > 380 && await p.evaluate(() => { const x = document.querySelector('#rolagem'); return x.scrollHeight - x.clientHeight > 1; }); i++) await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const q = s => document.querySelector(s), rol = q('#rolagem'), t = q('#p-agora .ag3-pq-t'), doca = q('.tabs-wrap.doca .tabbar');
      return { frase: (q('#p-agora .ag3-frase') || q('#p-agora .ag3-mot-f') || {}).textContent || '', lis: [...t.querySelectorAll('li:not([hidden])')].map(l => l.textContent), cortada: [...t.querySelectorAll('li:not([hidden]),p')].some(e => e.scrollHeight > e.clientHeight + 2),
        v: (q('#p-agora .ag3-v b') || {}).textContent || '', conversa: !!q('#p-agora .ag3-ent #conversa, #p-agora .ag3-ent .ag2-pregao'), graf: q('#fig').offsetHeight, rola: rol.scrollHeight - rol.clientHeight, fim: q('#p-agora .rodape').getBoundingClientRect().bottom, doca: doca.getBoundingClientRect().top,
        topoSpot: Math.min(...[...document.querySelectorAll('#spot-slot .sw-botao svg *')].map(e => e.getBoundingClientRect()).filter(x => x.width > 4 && x.height > 4).map(x => x.top)) - q('#rolagem').getBoundingClientRect().top,
        vaza: [...document.querySelectorAll('#p-agora *')].filter(e => !e.closest('.sr') && e.getBoundingClientRect().right > innerWidth + 1).length }; });
    if (FOTOS && o.foto) await p.screenshot({ path: path.join(FOTOS, o.foto + '.png') });
    await ctx.close(); console.log('      ' + dia.slice(8) + ' ' + hora + ' ' + w + 'px ' + JSON.stringify(r)); return r;
  }
  const I16 = [393, 759], SE = [375, 647], D21 = '2026-12-21', D17 = '2026-12-17';
  const cabe = (r, n) => { ok(r.rola <= 1 && r.fim <= r.doca + 1 && r.vaza === 0 && r.graf >= 170 && !r.cortada, n + ': sem rolar, sem cortar frase, gráfico com ' + r.graf + ' px'); ok(r.topoSpot >= -1, n + ': a plaquinha do $pot aparece inteira (' + Math.round(r.topoSpot) + ' px)'); ok(r.conversa, n + ': a conversa do $pot continua embaixo'); };
  const T = [
    [I16, D21, '07:30', {}, r => { ok(/destaque é o Boletim Focus/.test(r.frase), '7h30: a linha da Expectativa: ' + r.frase); cabe(r, '7h30'); }],
    [I16, D21, '08:56', {}, r => { ok(!/às 8h25/.test(r.frase) && /Focus/.test(r.lis[0] || ''), '8h56: o Focus já saiu, então a frase não o anuncia mais e a leitura dele aparece: ' + r.lis[0]); cabe(r, '8h56'); }],
    [I16, D21, '09:30', { foto: '1-manha-9h30' }, r => { ok(/chegou a subir 0,37% às 9h15, devolveu parte e agora sobe pouco/.test(r.frase) && /▲/.test(r.v), '9h30: ' + r.frase); cabe(r, '9h30'); }],
    [I16, D21, '12:00', { foto: '2-meio-do-dia-12h' }, r => { ok(/às 9h45, devolveu parte e agora sobe pouco/.test(r.frase), '12h: ' + r.frase); cabe(r, '12h'); }],
    [I16, D21, '15:30', { foto: '3-tarde-15h30' }, r => { ok(/12h45/.test(r.frase) && /Balança comercial semanal · 15h18/.test(r.lis[0]), '15h30: ' + r.frase + ' | ' + r.lis[0]); cabe(r, '15h30'); }],
    [I16, D21, '17:55', { foto: '4-fechamento-17h55' }, r => { ok(/^Dia de pouca variação; o dólar subiu de manhã, devolveu tudo à tarde/.test(r.frase), 'fechamento: a frase que o Diego citou: ' + r.frase); cabe(r, 'fechamento'); }],
    [I16, D17, '10:30', { foto: '5-dia-forte-10h30' }, r => { ok(/queda/.test(r.frase) && /^Lá fora/.test(r.lis[0]) && /^Aqui/.test(r.lis[1]), 'dia forte: frase + Lá fora + Aqui: ' + r.frase); cabe(r, 'dia forte 10h30'); }],
    [I16, D17, '12:00', {}, r => { ok(/^Lá fora · 10h26/.test(r.lis[0]), 'motivo com mais de 1 hora diz a hora dele: ' + r.lis[0]); cabe(r, 'dia forte 12h'); }],
    [I16, D17, '17:55', { foto: '6-dia-forte-fechamento' }, r => { ok(/apetite por risco/.test(r.frase) && r.lis.length === 2, 'dia forte, fechamento: ' + r.frase); cabe(r, 'dia forte fechamento'); }],
    [I16, D21, '12:00', { sem: /./ }, r => ok(/devolveu parte/.test(r.frase) && !r.lis.length, 'sem texto publicado: só o movimento, sem motivo')],
    [SE, D21, '12:00', {}, r => ok(r.vaza === 0 && !r.cortada && r.graf >= 150, 'SE em dia calmo: nada vaza nem corta (gráfico ' + r.graf + ' px, rola ' + r.rola + ')')],
    [SE, D17, '10:30', {}, r => ok(r.vaza === 0 && !r.cortada && r.graf >= 150, 'SE em dia forte: nada vaza nem corta (gráfico ' + r.graf + ' px, rola ' + r.rola + ')')],
    [I16, '2026-12-18', '11:00', { hoje: '2026-12-19' }, r => { ok(/^Na sexta, /.test(r.frase) && !/agora|está/.test(r.frase), 'sábado: diz o dia e nada no presente: ' + r.frase); cabe(r, 'sábado'); }]
  ];
  for (let i = 0; i < T.length; i += 3) { const g = T.slice(i, i + 3), rs = await Promise.all(g.map(t => abrir(t[0], t[1], t[2], t[3]))); g.forEach((t, j) => t[4](rs[j])); }
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
