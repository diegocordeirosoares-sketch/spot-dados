// 31/12/2026: apanhado de falhas pedido pelo Diego. Um caso para cada correção: calculadora que parte do objetivo, objetivo que
// passou do dia, texto do Perfil, alerta longe demais, "Anotar como conta", arredondamento, R$ junto do número, ícone e frase repetida.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-apanhado-31-12.js [caso]
const { chromium } = require('playwright'), { abrir, aba } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const T = [402, 778], REC = { obj: 'recebe', tipo: 'receber', lado: 'recebe', valor: 3000 };
const S = (p, f, a) => p.evaluate(([f, a]) => eval('(' + f + ')')(document.querySelector('#ag5').shadowRoot, a), [f.toString(), a]);
// toque de dedo no meio do elemento, na página ou dentro da Agora
const toca = async (p, sel, ms = 700) => { const c = await p.evaluate(s => { const a = [...document.querySelectorAll(s), ...document.querySelector('#ag5').shadowRoot.querySelectorAll(s)].filter(x => x.getClientRects().length).pop(); if (!a) return null; a.scrollIntoView({ block: 'nearest' }); const q = a.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, sel); if (!c) throw new Error('não achei ' + sel); await p.touchscreen.tap(...c); await p.waitForTimeout(ms); };
const calc = async p => { await aba(p, 'Mesa'); await p.evaluate(() => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('button')].filter(b => b.getClientRects().length && /Quanto fica em reais|Calculadora|Fazer a conta/i.test(b.innerText)).pop().click()); await p.waitForSelector('#calc-valor'); await p.waitForTimeout(400); return ver(p); };
const ver = p => p.evaluate(() => ({ v: document.querySelector('#calc-valor').value, t: document.querySelector('[data-tipo].on').dataset.tipo, r: document.querySelector('#calc-res').innerText.replace(/\s+/g, ' '), w: decodeURIComponent(document.querySelector('#calc-wa').href), b: document.querySelector('#calc-anotar').textContent }));
const casos = [
  async function calculadora(b) {
    for (const [nm, conta, tipo, valor] of [['viagem', {}, 'outros', '10.000'], ['importa', { obj: 'paga', quem: 'empresa', tipo: 'pagar', valor: 45000 }, 'importacao', '45.000'], ['investe', { obj: 'investe', tipo: 'pagar', valor: 7000 }, 'investimento', '7.000'], ['exporta', { ...REC, quem: 'empresa' }, 'exportacao', '3.000'], ['recebe do trabalho', REC, 'recebimento', '3.000'], ['recebe de imóvel', { ...REC, obj: 'imovel' }, 'recebimento', '3.000']]) {
      const { p, ctx } = await abrir(b, T, { conta, calmo: 1 }), c = await calc(p); ok(c.t === tipo && c.v === valor, nm + ': a calculadora abre em ' + c.t + ', ' + c.v);
      if (tipo === 'recebimento') { ok(/IOF de 0,38%/.test(c.r) && !/IR Não incide/.test(c.r), nm + ': desconta 0,38% ' + c.r); ok(/Outros recebimentos: US\$ 3\.000/.test(c.w) && !/Exporta/.test(c.w), nm + ': o WhatsApp não diz Exportação'); }
      await ctx.close();
    }
    let x = await abrir(b, T, { conta: { compras: [{ id: 'a', dia: '2026-12-20', usd: 4000, rs: 23500, iof: 700, r: .035 }] }, calmo: 1 }), c = await calc(x.p); ok(c.v === '6.000', 'com parte comprada, a conta é do que falta: ' + c.v); await x.ctx.close();
    const em = Date.parse('2026-12-20T10:00:00-03:00');
    x = await abrir(b, T, { conta: true, calmo: 1, ls: { 'spot-calc': { tipo: 'importacao', valor: 2500, em } } }); c = await calc(x.p); ok(c.v === '2.500' && c.t === 'importacao', 'a conta que a pessoa fez depois do objetivo continua lá'); await x.ctx.close();
    x = await abrir(b, T, { conta: true, calmo: 1, ls: { 'spot-calc': { tipo: 'exportacao', valor: 10000 } } }); c = await calc(x.p); ok(c.t === 'outros', 'conta antiga em que ela nunca mexeu não vale'); await x.ctx.close();
  },
  async function anotar(b) {
    let { p, ctx } = await abrir(b, T, { calmo: 1 }); let c = await calc(p); ok(c.b === 'Anotar como conta', 'sem objetivo: ' + c.b); await p.fill('#calc-valor', '2500'); await toca(p, '#calc-anotar', 1500);
    let v = await S(p, s => ({ v: (s.querySelector('#vq0') || {}).value, t: (s.querySelector('.mx') || {}).innerText })); ok(v.v === '2.500' && /Quanto você quer acompanhar/.test(v.t), 'abre a folha nova já com o valor: ' + v.v); ok(await p.evaluate(() => document.querySelector('#folha').hidden || !document.querySelector('#folha').classList.contains('aberta')), 'a tela antiga não abre'); await ctx.close();
    ({ p, ctx } = await abrir(b, T, { conta: true, calmo: 1 })); c = await calc(p); await p.fill('#calc-valor', '12000'); await toca(p, '#calc-anotar', 1500); v = await S(p, s => ({ v: s.querySelector('#vq0').value, t: s.querySelector('.mx').innerText.replace(/\s+/g, ' ') })); ok(v.v === '12.000' && /A atual vai para o histórico/.test(v.t) && /Manter a conta atual/.test(v.t), 'com objetivo, avisa que o atual vai para o histórico: ' + v.v);
    const l = () => p.evaluate(() => JSON.parse(localStorage.getItem('spot-vencs'))); ok((await l()).length === 1 && !(await l())[0].fim, 'antes de confirmar, nada muda'); await toca(p, '[data-sem]', 500); await toca(p, '#vq3', 900); await toca(p, '[data-ob]', 900); const d = await l(); ok(d.length === 2 && !!d[0].fim && d[0].valor === 10000 && d[1].valor === 12000 && !d[1].fim, 'confirmou: a conta nova entra e a antiga fica guardada'); await ctx.close();
  },
  async function passou(b) {
    const D = '2026-12-20', antes = Date.parse('2026-12-16T10:00:00-03:00'), depois = Date.parse('2026-12-21T09:00:00-03:00'), ls = { 'spot-alertas': [{ valor: 5.6, dir: 'abaixo', criadoEm: antes }, { valor: 5.75, dir: 'acima', criadoEm: depois }] };
    let { p, ctx } = await abrir(b, T, { conta: { data: D }, calmo: 1, ls }); const g = () => p.evaluate(() => ({ v: JSON.parse(localStorage.getItem('spot-vencs'))[0], a: JSON.parse(localStorage.getItem('spot-alertas') || '[]').map(x => x.valor), c: JSON.parse(localStorage.getItem('spot-perfil')).conta }));
    let x = await g(); ok(x.v.fim && x.v.alertas.join() === '5.6' && x.c === 'nenhuma', 'o objetivo que passou do dia vai para o histórico com o alerta que tinha'); ok(x.a.join() === '5.75', 'o alerta dele para; o marcado depois do dia continua: ' + x.a);
    for (let i = 0; i < 12 && !await p.$('.sp-lemb'); i++) { await p.clock.runFor(4000); await p.waitForTimeout(150); } const t = await p.evaluate(() => (document.querySelector('.sp-lemb') || {}).innerText || ''); ok(/O dia do seu objetivo passou/.test(t) && /US\$ 10 mil, 20\/12/.test(t) && /desliguei o alerta de 5,600/.test(t), 'o $pot conta uma vez: ' + t.replace(/\s+/g, ' ')); ok(!await p.evaluate(() => localStorage.getItem('spot-objetivo-passou')), 'e não repete'); await ctx.close();
    ({ p, ctx } = await abrir(b, T, { conta: { data: '2026-12-21' }, calmo: 1, ls })); x = await g(); ok(!x.v.fim && x.a.length === 2, 'no próprio dia nada muda'); await ctx.close();
    ({ p, ctx } = await abrir(b, T, { conta: { data: '' }, calmo: 1, ls })); x = await g(); ok(!x.v.fim && x.a.length === 2, 'sem data também não'); await ctx.close();
  },
  async function perfil(b) {
    const { p, ctx } = await abrir(b, [375, 667], { conta: true, calmo: 1 }); await aba(p, 'Mesa'); await p.evaluate(() => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('button')].filter(b => b.getClientRects().length && /perfil/i.test(b.innerText)).pop().click()); await p.waitForSelector('[data-pf="email"]'); await p.waitForTimeout(400);
    const t = await p.evaluate(() => document.querySelector('[data-pf="email"]').innerText); ok(/Guarda o objetivo e os alertas/.test(t) && !/tudo/i.test(t), 'o Perfil só promete o que vai para a conta: ' + t.replace(/\s+/g, ' ')); await toca(p, '[data-pf="email"]', 800);
    const e = await p.evaluate(() => (document.querySelector('.pf-txt') || {}).innerText || ''); ok(/só neste celular/.test(e) && !/tudo volta/.test(e), 'e a tela do e-mail diz o que não vai'); await ctx.close();
  },
  async function longe(b) {
    const { p, ctx } = await abrir(b, T, { conta: true, alertas: [5.6], calmo: 1 }); await S(p, s => s.querySelector('#calb,[data-marca],#cal') && 1); await p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot; [...r.querySelectorAll('button')].filter(x => x.getClientRects().length && /alerta/i.test(x.innerText + (x.getAttribute('aria-label') || ''))).pop().click(); }); await p.waitForTimeout(900);
    if (!await S(p, s => !!(s.querySelector('#dg') || {}).isConnected)) { await p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot; [...r.querySelectorAll('.mx button')].filter(x => /Mudar/i.test(x.innerText)).pop().click(); }); await p.waitForTimeout(900); }
    const digita = async n => { await toca(p, '#dg', 300); await S(p, (s, n) => { const g = s.querySelector('#gi'); g.value = n; g.dispatchEvent(new Event('input')); g.blur(); }, n); await p.waitForTimeout(500); return S(p, s => ({ b: s.querySelector('#ok').textContent, t: s.querySelector('#nt').textContent, i: !s.querySelector('#gi').hidden })); };
    let v = await digita('9,00'); ok(v.b === 'Escolher outro preço' && /O alerta vai de 4,\d{3} a 6,\d{3}\./.test(v.t), 'longe demais: ' + v.b + ' | ' + v.t); await toca(p, '#ok', 400); ok(await S(p, s => !s.querySelector('#gi').hidden), 'o botão abre o número de novo'); await S(p, s => s.querySelector('#gi').blur());
    v = await digita('5,50'); ok(v.b !== 'Escolher outro preço', 'perto: ' + v.b); await toca(p, '#ok', 900); ok((await p.evaluate(() => JSON.parse(localStorage.getItem('spot-alertas')).map(x => x.valor).join())) === '5.5', 'e o alerta é marcado'); await ctx.close();
  },
  async function pequenos(b) {
    const { p, ctx } = await abrir(b, [390, 745], { conta: { obj: 'familia', tipo: 'pagar', valor: 10000 }, calmo: 1, preco: 5.6635 });
    await toca(p, '#cobz', 500); ok(await S(p, s => { const b = [...s.querySelectorAll('.c-ob .x b')]; return b.length > 0 && b.every(x => x.getClientRects().length === 1 && getComputedStyle(x).whiteSpace === 'nowrap'); }), 'o valor em reais não se parte na virada da linha');
    await toca(p, '#cobn', 700); await toca(p, '#vqz', 500); ok(await S(p, s => { const i = s.querySelector('[data-sem] .n-i svg'); return !!i && i.getBoundingClientRect().width > 10; }), '"Ainda não sei o dia" tem ícone'); await ctx.close();
    const n = await abrir(b, T, { novo: 1, calmo: 1, preco: 5.6635 }), r = await n.p.evaluate(async () => { const t = async f => (await (await fetch(f)).text()); return [await t('lib/entrada-clara.js'), await t('lib/agora-nova.js'), await t('lib/entrada-nova.js')].map(x => /v ?\+ ?1e-7\)\.toFixed\(3\)/.test(x)); }); ok(r.every(Boolean), 'a entrada e a Agora arredondam o dólar do mesmo jeito'); await n.ctx.close();
  },
  async function custo(b) {
    const { p, ctx } = await abrir(b, [390, 745], { conta: true, calmo: 1 }); await aba(p, 'Plano'); await toca(p, '[data-ab="ck"]', 800);
    const c = await S(p, s => { const e = [...s.querySelectorAll('*')].filter(x => x.getClientRects().length && x.textContent.trim() === 'Comparar').pop(); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); await p.touchscreen.tap(...c);
    await p.waitForTimeout(700); const t = await S(p, s => [...s.querySelectorAll('.tt8')].filter(x => x.getClientRects().length).map(x => x.textContent)); ok(t.length > 0 && t.filter(x => /total em reais/i.test(x)).length === 1, 'custo de cada forma: a frase aparece uma vez ' + t.join(' | ')); await ctx.close();
  },
  // o fechamento é o último preço, das 18h (escolha do Diego em 31/12): Agora, Notícias e Cotações dizem o mesmo número e a mesma variação
  async function fechamento(b) {
    const le = async p => { const a = await S(p, s => (s.querySelector('#cnu').getAttribute('aria-label') || s.querySelector('#cnu').textContent.replace(/\s/g, '')) + ' ' + s.querySelector('#cva').innerText + ' ' + s.querySelector('#cl').innerText.replace(/\s+/g, ' ')); await aba(p, 'Notícias'); const n = await p.evaluate(() => (document.querySelector('#p-mesa .pc-d3') || {}).innerText || ''), c = await p.evaluate(() => { const h = JSON.parse(localStorage.getItem('spot-hoje')); const i = (h.fechamento.itens || []).find(x => x.id === 'usd'); return [h.fechamento.data, i.valor.toFixed(3).replace('.', ','), Math.abs(i.variacaoPct).toFixed(2).replace('.', ',')]; }); return { a, n: n.replace(/\s+/g, ' '), c }; };
    for (const [nm, o] of [['véspera de Ano-Novo', {}], ['sábado', { dia: '2027-01-02', hora: '10:00' }], ['madrugada, antes da edição', { dia: '2027-01-04', hora: '02:00', folga: 1 }], ['manhã de segunda', { dia: '2027-01-04', hora: '08:10', folga: 1 }]]) {
      const { p, ctx } = await abrir(b, T, { real31: 1, calmo: 1, ...o }), v = await le(p); ok(/5,720/.test(v.a) && /0,72%/.test(v.a) && !/5,716|5,727|0,70%|0,89%/.test(v.a), nm + ': Agora ' + (v.a.match(/\d,\d{3}|\d,\d\d%/g) || []).slice(0, 4)); ok(/5,720/.test(v.n) && /0,72%/.test(v.n) && /5,679/.test(v.n), nm + ': Notícias ' + v.n); await ctx.close();
    }
    for (const [nm, o] of [['depois das 18h', { hora: '18:20' }], ['manhã seguinte', { dia: '2026-12-22', hora: '07:41' }]]) { const { p, ctx } = await abrir(b, T, { calmo: 1, ...o }), v = await le(p); ok(nm === 'depois das 18h' ? /5,65\d/.test(v.a) : v.a.includes(v.c[1]) && v.a.includes(v.c[2] + '%'), nm + ': Agora e Cotações batem ' + v.c + ' ' + (v.a.match(/\d,\d{3}|\d,\d\d%/g) || []).slice(0, 4)); await ctx.close(); }
  },
  // "Exportação não tem IOF"; as outras entradas, 0,38%: o Plano e a calculadora dizem o mesmo
  async function exporta(b) {
    for (const [nm, conta, sem] of [['exportação', { ...REC, quem: 'empresa' }, 1], ['trabalho', { ...REC, quem: 'pessoa' }, 0], ['família', { ...REC, obj: 'familia', quem: 'pessoa' }, 0], ['venda de imóvel', { ...REC, obj: 'imovel', quem: 'pessoa' }, 0]]) {
      const { p, ctx } = await abrir(b, T, { conta, calmo: 1 }), c = await calc(p); ok(sem ? /IOF Não incide/.test(c.r) : /IOF de 0,38%/.test(c.r), nm + ', calculadora: ' + c.r); await ctx.close();
      const n = await abrir(b, T, { conta, calmo: 1 }); await aba(n.p, 'Plano'); await toca(n.p, '[data-ab="co"]', 800); await toca(n.p, '[data-reg]', 800); const t = await S(n.p, s => s.querySelector('#ip7').textContent); ok(sem ? t === 'Exportação não tem IOF.' : /^0,38%/.test(t), nm + ', Plano: ' + t); await n.ctx.close();
    }
  },
  // quem anota mais dólares do que o objetivo continua com o objetivo dele, e a tela diz quanto passou
  async function passar(b) {
    for (const [nm, conta, no, ag] of [['compra', { compras: [{ id: 'a', dia: '2026-12-20', usd: 15000, rs: 87000, iof: 2900, r: .035 }] }, /US\$ ?10\.000 Está tudo na mão, e passou US\$ ?5\.000\./, /Comprou US\$ ?15\.000, US\$ ?5\.000 a mais, e pagou/], ['recebimento', { ...REC, compras: [{ id: 'a', dia: '2026-12-20', usd: 4000, rs: 22600, iof: 86, r: .0038 }] }, /US\$ ?3\.000 Está tudo na conta, e passou US\$ ?1\.000\./, /Recebeu US\$ ?4\.000, US\$ ?1\.000 a mais, que deram/], ['exato', { compras: [{ id: 'a', dia: '2026-12-20', usd: 10000, rs: 58000, iof: 1900, r: .035 }] }, /US\$ ?10\.000 Está tudo na mão\./, /Comprou US\$ ?10\.000, e pagou/]]) {
      const { p, ctx } = await abrir(b, [390, 745], { conta, calmo: 1 }), l = t => t.replace(/\s+/g, ' ').replace(/USD /g, 'US$ '), a = l(await S(p, s => s.querySelector('#hoje').innerText)); ok(ag.test(a), nm + ', Agora: ' + a.slice(0, 160));
      ok(await S(p, s => { const w = s.querySelector('#hoje').getBoundingClientRect().right; return [...s.querySelectorAll('#hoje *')].every(e => e.children.length || !e.getClientRects().length || e.getBoundingClientRect().right <= w + 1); }), nm + ', Agora: cabe na tela'); const q = l(await S(p, s => s.querySelector('#cobz').innerText)); ok(nm === 'exato' ? /Média de 5,800/.test(q) : /US\$ ?(15\.000 a 5,800|4\.000 a 5,650)/.test(q), nm + ', quadro do objetivo: ' + q); await aba(p, 'Plano'); const t = l(await S(p, s => s.querySelector('.bi9').innerText)); ok(no.test(t), nm + ', Plano: ' + t); await ctx.close();
    }
  },
  // "Aceitar dólar acima 3%": o preço entra quando se confirma; um número solto e absurdo continua fora
  async function forte(b) {
    const v = async p => S(p, s => (s.querySelector('#cnu').getAttribute('aria-label') || s.querySelector('#cnu').textContent).replace(/\s/g, '')), ant = (x, h) => ({ 'spot-viva': { data: '2026-12-21', valor: x, variacaoPct: -.4, observadoEm: '2026-12-21T' + h + ':00-03:00', fonte: 'Dólar à vista', pontos: [{ em: '2026-12-21T' + h + ':00-03:00', valor: x }] } });
    for (const [nm, o, sim] of [['sobe 5% e a variação da fonte confirma', { preco: 5.94, pct: '5.0' }, '5,94'], ['cai 5% e a leitura anterior confirma', { preco: 5.38, ls: ant(5.385, '14:20') }, '5,38'], ['um número solto', { preco: 5.94 }, ''], ['30% é erro, mesmo repetido', { preco: 7.4, pct: '30', ls: ant(7.4, '14:20') }, '']]) {
      const { p, ctx } = await abrir(b, T, { conta: true, calmo: 1, ...o }), x = await v(p); ok(sim ? x.includes(sim) : !/5,94|7,40/.test(x), nm + ': ' + x); await ctx.close();
    }
  },
  // o dado que não veio sai da Agenda e de Notícias no fim do dia; durante o dia continua lá, aguardando
  async function semresultado(b) {
    const mexe = F => { F.agenda = [{ id: 'nv', em: '2026-12-21T10:00:00-03:00', titulo: 'Dado que não veio', nomeCurto: 'Dado que não veio', pais: 'BR', tipo: 'dado-br', resultado: null }].concat(F.agenda.filter(e => Date.parse(e.em) > Date.parse('2026-12-21T10:00:00-03:00'))); };
    for (const [nm, hora, tem] of [['15h', '15:00', 1], ['18h30', '18:30', 1], ['19h10', '19:10', 0]]) {
      const { p, ctx } = await abrir(b, T, { calmo: 1, hora, mexe }); await aba(p, 'Agenda'); const a = await p.evaluate(() => document.querySelector('#p-vem').innerText); await aba(p, 'Notícias'); const n = await p.evaluate(() => document.querySelector('#p-mesa').innerText);
      ok(/Dado que não veio/.test(a) === !!tem, nm + ', Agenda: ' + (tem ? 'aguardando' : 'saiu da lista')); ok(tem || !/Dado que não veio/.test(n), nm + ', Notícias'); await ctx.close();
    }
  }];
(async () => { const b = await chromium.launch(), q = process.argv[2]; for (const f of casos) if (!q || f.name === q) await f(b).catch(e => ok(false, f.name + ': ' + e.message.split('\n')[0])); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0); })();
