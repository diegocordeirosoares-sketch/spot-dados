// 30/12/2026 (Diego: a tela "ficou parecendo um esboço de um projeto"; aprovou a prévia do acabamento). O teste guarda:
// 1. quadros separados pelo tom, sem fio nem sombra, na Agora, na Agenda e no Plano; o gráfico de quem tem valor solto no fundo;
// 2. o valor manda: o "R$" e o dólar menores que ele; 3. a linha do dólar com o mesmo passo em todos os dias, só com preços que existiram;
// 4. letra de terminal só na hora, na data, no par e no eixo; 5. na barra, só a aba aberta acende; 6. as bandeiras de quem só acompanha apagadas.
// Uso: servidor em http://localhost:8765 e node ferramentas/teste-acabamento.js
const { chromium } = require('playwright'), { abrir, avisosLigados } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const PARTES = [{ id: 'b', dia: '2026-12-11', usd: 2000, rs: 11883, iof: 402, r: .035, lido: 1 }];
const CONTA = { valor: 50000, cotAnotada: 5.7034, em: Date.parse('2026-12-04T17:00:00-03:00'), compras: PARTES };
const ver = p => p.evaluate(() => {
  const r = document.querySelector('#ag5').shadowRoot, q = s => r.querySelector(s), c = s => { const e = q(s); return e && e.offsetHeight ? getComputedStyle(e) : null; }, px = s => c(s) ? parseFloat(c(s).fontSize) : 0;
  const som = ['#hoje', '#gr5', '#kq5 button', '#kt5 span', '#ler', '#pl'].filter(s => c(s) && c(s).boxShadow !== 'none'), sv = q('#sov svg'), d = sv && [...sv.querySelectorAll('path')].filter(e => e.getAttribute('fill') === 'none' && e.getAttribute('stroke-width') === '1.75')[0];
  const nav = [...r.querySelectorAll('#nav button')].map(b => [b.textContent.trim(), getComputedStyle(b.querySelector('span')).color]), mono = s => c(s) ? /Plex Mono/.test(c(s).fontFamily) : null;
  const caixa = s => { const e = q(s); return e && e.offsetHeight ? e.getBoundingClientRect() : null; }, fim = Math.max(...['#mot', '#prx', '#mais'].map(caixa).filter(Boolean).map(b => b.bottom));
  return { som, solto: c('#gr5') && c('#gr5').backgroundImage === 'none' && c('#gr5').backgroundColor === 'rgba(0, 0, 0, 0)', valor: px('#hv'), rs: px('#mo9'), dolar: px('#pr'), xs: d ? d.getAttribute('d').slice(1).split('L').map(a => +a.split(' ')[0]) : [], mar: r.querySelectorAll('#sov [data-cp]').length, nav, mono: { data: mono('.zc1 time'), par: mono('.zc1>span:not(#fl)'), titulo: mono('#pqh'), texto: mono('#mot') }, foto: c('#foto') ? +c('#foto').opacity : null, pe: Math.round(q('.rod5 .inf9').getBoundingClientRect().top - fim), largo: [...r.querySelectorAll('.kq5 button,.kq5 span,.kt5,.zl,.zv,.zr,.zc1')].filter(e => e.offsetHeight && e.scrollWidth > e.clientWidth + 1).map(e => e.className || e.id).concat(caixa('#pqh').right > caixa('#ler').left - 4 ? 'título em cima do Ler' : []).join() };
});
(async () => {
  const b = await chromium.launch(), casos = [];
  for (const t of [[320, 568], [375, 667], [402, 874], [440, 956]]) for (const [n, o] of [['com valor', { conta: CONTA, alertas: [5.65] }], ['só acompanha', { alertas: [5.65] }]]) casos.push(async () => {
    const { p, ctx } = await abrir(b, t, Object.assign({ nome: 'Diego', calmo: 1, analise: 'O dólar continua quase no mesmo valor de ontem. As contas do governo saíram como previsto e não mexeram no preço.' }, o)); await avisosLigados(p); const m = await ver(p), k = n + ' em ' + t.join('x') + ': ';
    ok(!m.som.length, k + 'quadros sem fio nem sombra ' + m.som.join()); ok(m.mono.data && m.mono.par && !m.mono.titulo && !m.mono.texto, k + 'letra de terminal na data e no par, nunca no título nem no texto');
    const cor = [...new Set(m.nav.slice(1).map(x => x[1]))]; ok(m.nav[0][0] === 'Agora' && cor.length === 1 && cor[0] !== m.nav[0][1], k + 'na barra só a aba aberta acende ' + JSON.stringify(m.nav)); ok(m.pe >= 0 && !m.largo, k + 'tudo cabe (' + m.pe + ') ' + m.largo);
    if (o.conta) { ok(m.solto, k + 'gráfico solto no fundo'); ok(m.rs <= m.valor * .65 && m.dolar < m.valor * .7, k + `o valor manda: ${m.valor}, R$ ${m.rs}, dólar ${m.dolar}`);
      const v = m.xs.slice(1).map((x, i) => x - m.xs[i]), mx = Math.max(...v), mn = Math.min(...v); ok(m.xs.length > 12 && mx <= mn * 2.2 + .3, k + `mesmo passo na linha inteira (${m.xs.length} pontos, de ${mn.toFixed(1)} a ${mx.toFixed(1)})`); ok(m.mar === 1, k + 'a parte anotada continua marcada'); }
    else ok(m.foto > .04 && m.foto <= .12, k + 'bandeiras apagadas ' + m.foto);
    ok(!p.erros.length, k + 'sem erro ' + p.erros.join(' | ')); await ctx.close(); });
  // o dedo na linha lê um preço e o dia dele
  casos.push(async () => { const { p, ctx } = await abrir(b, [402, 874], { conta: CONTA, alertas: [5.65], calmo: 1 }), c = await p.evaluate(() => { const k = document.querySelector('#ag5').shadowRoot.querySelector('#sov').getBoundingClientRect(); return [k.x, k.y + k.height / 2, k.width]; });
    const tx = []; await p.mouse.move(c[0] + 60, c[1]); await p.mouse.down(); for (const f of [.3, .5, .8]) { await p.mouse.move(c[0] + c[2] * f, c[1], { steps: 4 }); await p.waitForTimeout(80); tx.push(await p.evaluate(() => { const g = document.querySelector('#ag5').shadowRoot.querySelector('.le9'); return g ? g.textContent : ''; })); } await p.mouse.up();
    ok(tx.every(x => /R\$ 5,\d{3} (em \d\d\/\d\d|às)/.test(x)) && new Set(tx).size === 3, 'o dedo lê preço e dia: ' + tx.join(' | ')); await ctx.close(); });
  // as outras abas acompanham: nenhum quadro com fio
  for (const t of [[402, 874], [1024, 768]]) casos.push(async () => { const { p, ctx } = await abrir(b, t, { conta: CONTA, alertas: [5.65], calmo: 1 }); for (const n of ['Notícias', 'Agenda', 'Plano']) { await p.evaluate(n => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#nav button')].find(x => x.textContent.trim() === n).click(), n); await p.waitForTimeout(900); const r = await p.evaluate(() => { const R = [...document.querySelectorAll('.n-qd'), ...document.querySelector('#ag5').shadowRoot.querySelectorAll('#plano .bi7,#plano .ab7')].filter(e => e.offsetHeight); return { n: R.length, fio: R.filter(e => getComputedStyle(e).boxShadow !== 'none').length }; }); ok(!r.fio && (r.n || n === 'Plano'), `${n} em ${t.join('x')}: ${r.n} quadro(s), nenhum com fio`); } await ctx.close(); });
  for (let i = 0; i < casos.length; i += 4) await Promise.all(casos.slice(i, i + 4).map(f => f().catch(e => ok(false, e.message.split('\n')[0])))); await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
