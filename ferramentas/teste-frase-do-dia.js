// 21/12/2026 noite (Diego): "o Por que mexeu deveria falar mais coisas no dia"; depois, "quem lê não pode achar que é um robô" e
// "algumas vezes o texto ficou enorme". Confere, com a linha real do dólar de 5 em 5 min de oito pregões:
//   a frase de reserva nunca desmente a taxa, não tem número, hora, motivo nem previsão, não se repete no dia nem no dia seguinte
//   e não fica trocando; a frase da rotina só aparece curta, na hora dela e enquanto combina com a taxa; na tela, no máximo 2
//   linhas de frase (iPhone SE) e um motivo só, e nada rola no iPhone 16. FOTOS=pasta guarda as telas; LISTA=1 mostra as frases.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-frase-do-dia.js
const fs = require('fs'), path = require('path');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const lib = f => (0, eval)(fs.readFileSync(path.join(__dirname, '../app-previa/lib', f), 'utf8'));
lib('frase-dia.js');
const FD = globalThis.SpotFraseDia, SER = ler('serie-5min-2026-12.json').dias, FR = ler('frases-2026-12.json').dias;
const BASE = { '2026-12-10': 5.686, '2026-12-11': 5.782, '2026-12-14': 5.7495, '2026-12-15': 5.773, '2026-12-16': 5.771, '2026-12-17': 5.776, '2026-12-18': 5.677, '2026-12-21': 5.659 }, DIAS = Object.keys(BASE);
const ptsDe = (dia, ate) => SER[dia].filter(x => x[0] <= ate).map(x => ({ em: dia + 'T' + x[0] + ':00-03:00', valor: x[1] }));
const comeco = (t, n = 2) => t.toLowerCase().replace(/[^\p{L}\s]/gu, '').split(/\s+/).slice(0, n).join(' ');

// 1. o banco da reserva
{ const todas = Object.values(FD.BANCO).flat();
  ok(todas.every(t => t.length <= FD.MAX && !/\d|%/.test(t)), todas.length + ' frases de reserva: curtas, sem número nem hora');
  ok(!todas.some(t => /por causa|porque|puxad|Fed|Copom|Focus|\bvai (subir|cair)|deve |tende|\bACC\b|\bACE\b|\bNDF\b|fech(e|ar) o c/i.test(t)), 'sem motivo inventado, previsão, produto ou chamada'); }
// 2. oito pregões reais, a cada 5 minutos
{ const erros = [], dias = []; let n = 0;
  for (const dia of DIAS) { const l = [];
    for (const [hora, valor] of SER[dia]) { const v = (valor / BASE[dia] - 1) * 100, o = { pontos: ptsDe(dia, hora), valor, base: BASE[dia], variacao: v, dia, fechou: hora >= '17:00' }, t = FD.reserva(o); if (!t) continue; n++;
      const s = FD.situacoes(o).pop(), e = m => erros.push(dia + ' ' + hora + ' ' + v.toFixed(2) + ' ' + m + ': ' + t);
      if (/^(abre|firme|puxou|perde|volta|forte|fim|fimForte)A$/.test(s) && v < 0) e('fala de alta com o dólar em queda'); if (/^(abre|firme|puxou|perde|volta|forte|fim|fimForte)B$/.test(s) && v > 0) e('fala de queda com o dólar em alta');
      if (/^(parado|devolveu|abreP|fimP|fimDev)/.test(s) && Math.abs(v) >= 0.45) e('fala de dia parado com o dólar mexendo');
      const mx = Math.max(...o.pontos.map(p => p.valor)), mn = Math.min(...o.pontos.map(p => p.valor)); if (s === 'firmeA' && (mx - valor) / BASE[dia] * 100 > 0.5 || s === 'firmeB' && (valor - mn) / BASE[dia] * 100 > 0.5) e('diz que não largou, mas largou');
      if (!l.length || l[l.length - 1][1] !== t) l.push([hora, t]); }
    dias.push(l); }
  ok(n > 750 && !erros.length, n + ' momentos reais: a frase nunca desmente a taxa ' + erros.slice(0, 6).join('\n'));
  ok(dias.every(l => new Set(l.map(x => x[1])).size === l.length && new Set(l.map(x => comeco(x[1], 3))).size === l.length), 'nenhuma frase nem começo se repete no mesmo dia');
  ok(dias.every((l, i) => !i || !l.some(x => dias[i - 1].some(y => comeco(y[1], 3) === comeco(x[1], 3)))), 'nem de um dia para o seguinte');
  ok(dias.every(l => l.length >= 2 && l.length <= 7), 'a frase só troca quando a situação muda: ' + dias.map(l => l.length).join(', ') + ' por dia');
  if (process.env.LISTA) dias.forEach((l, i) => console.log(DIAS[i] + '\n' + l.map(x => '   ' + x.join('  ')).join('\n'))); }
// 3. a frase da rotina
{ const dias = Object.keys(FR), M = FR['2026-12-21'], ag = h => new Date('2026-12-21T' + h + ':00-03:00');
  ok(dias.every((d, i) => FR[d].every((f, j) => f.texto.length <= FD.MAX && !/%/.test(f.texto) && !FR[d].concat(FR[dias[i - 1]] || []).some(g => g !== f && comeco(g.texto) === comeco(f.texto)))), 'exemplos da rotina: curtos e sem começo repetido');
  const P = (h, valor, de, o) => FD.publicada(Object.assign({ agora: ag(h), frases: M, valor, variacao: (valor / 5.659 - 1) * 100, valorEm: () => de }, o));
  ok(P('12:10', 5.675, 5.674) === M[1].texto, 'aparece a mais nova do momento'); ok(P('12:10', 5.70, 5.674) === null, 'some se o dólar andou mais de 0,30% depois dela');
  ok(P('09:20', 5.65, 5.66) === null, 'some se diz "mais caro" com o dólar em queda'); ok(P('17:55', 5.654, 5.654) === null && P('17:55', 5.654, 5.654, { fechou: true }) === M[3].texto, 'a do fechamento só com o mercado fechado');
  ok(FD.publicada({ agora: ag('12:10'), frases: [{ em: M[1].em, texto: 'x'.repeat(75) }], valor: 5.67, valorEm: () => 5.67 }) === null, 'comprida demais não aparece'); }

// 4. na tela
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch();
  async function abrir([w, h], dia, hora, o = {}) {
    const H = ler('hoje-' + dia + '.json'), D = ler('diego-' + dia + '.json'), now = Date.parse((o.hoje || dia) + 'T' + hora + ':00-03:00');
    H.frases = o.rotina ? FR[dia] : undefined; H.serie = []; H.cotacao.valor = H.cotacao.fechamentoAnterior = BASE[dia]; H.cotacao.variacaoPct = null; H.linhaDoTempo = (H.linhaDoTempo || []).filter(x => Date.parse(x.em) <= now);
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
      return { frase: (q('#p-agora .ag3-frase') || q('#p-agora .ag3-mot-f') || {}).textContent || '', lis: [...t.querySelectorAll('li:not([hidden])')].map(l => l.textContent), linhas: Math.round((q('#p-agora .ag3-frase').offsetHeight - parseFloat(getComputedStyle(q('#p-agora .ag3-frase')).paddingTop)) / parseFloat(getComputedStyle(q('#p-agora .ag3-frase')).lineHeight)), lisL: [...t.querySelectorAll('li')].map(l => Math.round(l.offsetHeight / parseFloat(getComputedStyle(l).lineHeight))), cortada: [...t.querySelectorAll('li:not([hidden]),p')].some(e => e.scrollHeight > e.clientHeight + 2),
        v: (q('#p-agora .ag3-v b') || {}).textContent || '', conversa: !!q('#p-agora .ag3-ent #conversa, #p-agora .ag3-ent .ag2-pregao'), graf: q('#fig').offsetHeight, rola: rol.scrollHeight - rol.clientHeight, fim: q('#p-agora .rodape').getBoundingClientRect().bottom, doca: doca.getBoundingClientRect().top,
        topoSpot: Math.min(...[...document.querySelectorAll('#spot-slot .sw-botao svg *')].map(e => e.getBoundingClientRect()).filter(x => x.width > 4 && x.height > 4).map(x => x.top)) - q('#rolagem').getBoundingClientRect().top,
        vaza: [...document.querySelectorAll('#p-agora *')].filter(e => !e.closest('.sr') && e.getBoundingClientRect().right > innerWidth + 1).length }; });
    if (FOTOS && o.foto) await p.screenshot({ path: path.join(FOTOS, o.foto + '.png') });
    await ctx.close(); console.log('      ' + dia.slice(8) + ' ' + hora + ' ' + w + 'px ' + JSON.stringify(r)); return r;
  }
  const I16 = [393, 759], SE = [375, 647], D21 = '2026-12-21', D17 = '2026-12-17';
  const cabe = (r, n) => { ok(r.rola <= 1 && r.fim <= r.doca + 1 && r.vaza === 0 && r.graf >= 170 && !r.cortada, n + ': sem rolar, sem cortar frase, gráfico com ' + r.graf + ' px'); ok(r.topoSpot >= -1, n + ': a plaquinha do $pot aparece inteira (' + Math.round(r.topoSpot) + ' px)'); ok(r.conversa, n + ': a conversa do $pot continua embaixo'); };
  const curto = (r, n) => ok(r.linhas <= 2 && r.lis.length <= 1 && r.lisL.every(x => x <= 2), n + ': frase em até 2 linhas e um motivo só (' + r.linhas + ' e ' + (r.lisL[0] || 0) + ' linhas): ' + r.frase + (r.lis[0] ? ' | ' + r.lis[0] : ''));
  const T = [];
  // o dia 21/12 com as frases da rotina, no 16 e no SE
  [['09:30', '1-manha-9h30'], ['12:00', '2-meio-do-dia-12h'], ['15:30', '3-tarde-15h30'], ['17:55', '4-fechamento-17h55']].forEach(([h, foto], i) => {
    T.push([I16, D21, h, { rotina: 1, foto }, r => { ok(r.frase === FR[D21][i].texto, h + ': a frase publicada'); curto(r, h); cabe(r, h); }]);
    T.push([SE, D21, h, { rotina: 1 }, r => { curto(r, 'SE ' + h); ok(!r.vaza && !r.cortada, 'SE ' + h + ': nada vaza nem corta'); }]); });
  T.push([I16, D17, '10:30', { rotina: 1, foto: '5-dia-forte-10h30' }, r => { ok(/^Lá fora/.test(r.lis[0]), 'dia forte: o motivo do "Por que" embaixo'); curto(r, 'dia forte'); cabe(r, 'dia forte'); }],
    [SE, D17, '15:35', { rotina: 1 }, r => curto(r, 'SE dia forte 15h35')], [I16, D17, '12:00', { rotina: 1 }, r => { ok(/^Lá fora · 10h26/.test(r.lis[0]), 'motivo com mais de 1 hora diz a hora dele'); cabe(r, 'dia forte 12h'); }],
    [I16, D17, '17:55', {}, r => { curto(r, 'dia forte, fechamento sem frase da rotina'); cabe(r, 'dia forte fechamento'); }],
    [I16, D21, '12:00', { foto: '6-reserva-12h' }, r => { ok(Object.values(FD.BANCO).flat().includes(r.frase), 'sem frase da rotina entra a reserva: ' + r.frase); cabe(r, 'reserva 12h'); }],
    [I16, D21, '17:55', {}, r => { ok(Object.values(FD.BANCO).flat().includes(r.frase), 'fechamento com "Em uma frase" comprido usa a reserva: ' + r.frase); curto(r, 'fechamento'); }],
    [I16, D21, '07:30', {}, r => { curto(r, '7h30'); cabe(r, '7h30'); }],
    [I16, '2026-12-18', '11:00', { hoje: '2026-12-19' }, r => { ok(!/agora|hoje/i.test(r.frase), 'sábado: nada no presente: ' + r.frase); cabe(r, 'sábado'); }]);
  for (let i = 0; i < T.length; i += 3) { const g = T.slice(i, i + 3), rs = await Promise.all(g.map(t => abrir(t[0], t[1], t[2], t[3]))); g.forEach((t, j) => t[4](rs[j])); }
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
