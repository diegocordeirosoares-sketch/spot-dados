// 27/12/2026 (Diego: "veja se outros precisam e melhorias que já tinham sido aprovadas"): o que a loja tinha e a versão nova perdeu.
// Fechamento no alto da Mesa, a frase dele no "Por que mexeu?", a Expectativa em placar e linha do tempo, WhatsApp como botão principal, Selic e Fed, e o aviso "Não constitui recomendação de investimento" no pé da Agora.
// 31/12: refeito para o layout claro: o Fechamento abre Notícias como manchete, com o quadro embaixo; as leituras ficam em Mesa, áudio e Fechamento.
const { chromium } = require('playwright'), { abrir, aba } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const R = (p, f) => p.evaluate(`(${f})(document.querySelector('#ag5').shadowRoot)`);
const FECHA = '*FECHAMENTO DO CÂMBIO - 21/12*\n\n• *Dólar:* R$ 5,649 (-0,10%) ▼\n• *PTAX dólar:* R$ 5,6568\n\n*Em uma frase:* quinta queda seguida do dólar, de novo pequena, em dia de pouco negócio antes do Natal.';
const EXPE = '*EXPECTATIVA DO DÓLAR HOJE - 21/12*\n\n*Termômetros do pré-mercado (6h58)*\n• *Dólar global (DXY):* 106,25 (+0,1%) ▲\n• *Petróleo:* -3,1% ▼\n\n*Destaque do dia*\n10h30: Inflação PCE dos EUA. Medida preferida do Fed.\n\n*Ontem*\nDólar R$ 5,655 | PTAX R$ 5,6635\n\n*Hoje*\n9h IPCA-15 | 10h30 PIB dos EUA | 14h30 fluxo cambial';
const texto = (tipo, tit, t, h) => ({ id: tipo + '-teste', tipo, titulo: tit, texto: t, criadoEm: '2026-12-21T' + h + ':00-03:00', publicadoEm: '2026-12-21T' + h + ':00-03:00' });
const so = (...l) => (F, D) => { D.textos = l; };
const F1 = texto('fechamento', 'Fechamento do câmbio - 21/12', FECHA, '17:51'), E1 = texto('expectativa', 'Expectativa do dólar hoje - 21/12', EXPE, '07:01');
const casos = [];
for (const T of [[402, 777], [320, 568]]) casos.push(async b => {
  const n = T.join('x'), { p, ctx } = await abrir(b, T, { nome: 'Diego', calmo: 1, hora: '18:05', mexe: so(E1, F1) });
  const m = await R(p, r => r.textContent); ok(/Quinta queda seguida do dólar/.test(m) && !/Fechou quase igual a ontem/.test(m), n + ': "Por que mexeu?" traz a frase do Fechamento');
  await aba(p, 'Notícias', 1200);
  const h = await p.evaluate(() => { const e = document.querySelector('#p-mesa .pc-nt'), q = e && e.nextElementSibling, v = q && q.querySelector('.pc-d3 .dn,.pc-d3 .up'), L = innerWidth, tx = x => x.innerText.replace(/\s+/g, ' '); return q && { t: tx(e), q: tx(q), cor: v && v.className, tit: parseFloat(getComputedStyle(e.querySelector('h2')).fontSize), num: v && parseFloat(getComputedStyle(v).fontSize), sai: [...e.querySelectorAll('h2,p,b'), ...q.querySelectorAll('*')].some(x => x.getBoundingClientRect().right > L), lista: [...document.querySelectorAll('#p-mesa .n-li[data-ag3-st]')].map(x => x.innerText).join(' ') }; });
  ok(h && /^Fechamento, às 17h51 O dólar hoje fechou DE LADO/.test(h.t) && /▼ ?0,1%/.test(h.q) && /\bdn\b/.test(h.cor) && h.tit >= 24 && h.num >= 15, n + ': Notícias abre no Fechamento, com o estado, a variação e a cor: ' + JSON.stringify(h));
  ok(h && /Fechou em R\$ 5,649/.test(h.q) && /Quinta queda/.test(h.t) && !h.sai, n + ': fechou em, frase, nada fora da tela');
  ok(h && /Expectativa/.test(h.lista) && !/Fechamento/.test(h.lista), n + ': a Expectativa desce para a lista, sem repetir o Fechamento');
  ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1, hora: '11:00', mexe: so(E1) });
  await aba(p, 'Notícias', 1200);
  ok(await p.evaluate(() => { const e = document.querySelector('#p-mesa .pc-nt'); return !!e && !document.querySelector('#p-mesa .pc-d3') && /Boletim Focus/.test(e.innerText) && [...document.querySelectorAll('#p-mesa .n-li')].some(l => /^Expectativa do dólar/.test(l.innerText)); }), 'antes do Fechamento, o destaque do dia que já saiu fica no alto e a Expectativa segue na lista (29/12, aprovado)');
  await aba(p, 'Agora', 700); await p.locator('#ag5 #cxd').tap(); await p.waitForTimeout(1300); await p.locator('#ag5 #oul').tap(); await p.waitForTimeout(1300);
  const x = await R(p, r => { const sec = t => { const h = [...r.querySelectorAll('.mi h2.n-sec')].find(e => e.textContent.indexOf(t) === 0), o = []; for (let e = h && h.nextElementSibling; e && e.classList.contains('n-li'); e = e.nextElementSibling) o.push([e.querySelector('.n-t b'), e.querySelector('.n-v b'), e.querySelector('.n-v small'), e.querySelector('.n-t small')].map(x => x ? x.textContent.trim() : '')); return o; }; const m = r.querySelector('.mi'); return { pl: sec('Ontem').map(e => e[0] + e[1]), fi: [...m.querySelectorAll('.f9-fi b')].map(e => e.textContent), fd: [...m.querySelectorAll('.f9-fi p')].map(e => e.textContent), bt: [...m.querySelectorAll('#exm,#exe')].map(e => e.textContent).join('|') }; });
  ok(x.pl.join('/') === 'DólarR$ 5,655/PTAXR$ 5,6635', 'Expectativa: Ontem em placar: ' + x.pl.join('/'));
  ok(x.fi.join(' ') === '9h 10h30 14h30' && x.fd[2] === 'Fluxo cambial', 'Expectativa: Hoje na linha do tempo: ' + x.fi.join(' '));
  ok(x.bt === 'Falar com a Mesa|Enviar', 'Expectativa: Falar com a Mesa e Enviar no pé');
  await R(p, r => r.querySelector('#exm').click()); await p.waitForTimeout(700);
  const f = await R(p, r => { const w = r.querySelector('.mi [data-wa]'), b = w && w.getBoundingClientRect(), o = [...r.querySelectorAll('.mi .n-lks a')].map(e => e.getBoundingClientRect()); return w && { t: w.textContent.trim(), l: b.width, h: b.height, href: w.href, o: o.map(z => Math.round(z.width)), y: o.every(z => z.top > b.bottom) }; });
  ok(f && f.t === 'Chamar no WhatsApp' && f.l > 280 && f.h >= 48 && /wa\.me|whatsapp/.test(f.href), 'Falar com a Mesa: WhatsApp é o botão principal');
  ok(f && f.o.length === 2 && f.y && f.o[0] === f.o[1] && f.o[0] > 130, 'Falar com a Mesa: Instagram e LinkedIn embaixo, do mesmo tamanho: ' + (f && f.o));
  await ctx.close();
});
casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 });
  const j = await aba(p, 'Mesa', 700).then(() => p.locator('#ag5 #cme [data-k=cotacoes]').tap()).then(() => p.waitForTimeout(1200)).then(() => p.evaluate(() => { const h = document.querySelector('#juros'), l = h && h.nextElementSibling; return l && l.innerText.replace(/\s+/g, ' '); }));
  ok(j && /Selic.*\d,\d\d%/.test(j) && /Fed.*\d(,\d\d)? a \d,\d\d%/.test(j), 'Cotações: Selic e Fed em Juros: ' + j); await ctx.close();
});
// o aviso do rodapé: sempre à vista na Agora, sem rolar, inteiro, sem encostar em nada; e também na leitura, no Dólar hoje e nas outras abas
const LONGO = FECHA.replace(/quinta queda.*/, 'quinta queda seguida do dólar, de novo pequena, em dia de pouco negócio antes do Natal, com o Fluxo cambial positivo e o PCE dos EUA dentro do que os economistas esperavam hoje.');
const AV = /Conteúdo informativo\. Não constitui recomendação de investimento\./;
for (const T of [[440, 870], [402, 777], [375, 667], [360, 640], [320, 568]]) casos.push(async b => {
  const n = T.join('x'), { p, ctx } = await abrir(b, T, { nome: 'Diego', calmo: 1, hora: '18:05', mexe: so(E1, texto('fechamento', 'Fechamento do câmbio - 21/12', LONGO, '17:51')) });
  const x = await R(p, r => { const q = s => r.querySelector(s).getBoundingClientRect(), e = r.querySelector('#cl .leg'), c = r.querySelector('#cl'), g = document.createRange(); g.selectNodeContents(e); const al = q('#cli').bottom, nv = q('#nvc').top; c.scrollTop = c.scrollHeight; const t = g.getBoundingClientRect(), tx = q('#ctx'); return { t: e.textContent, tam: parseFloat(getComputedStyle(e).fontSize), l: t.left, r: t.right, a: t.top - q('#cli').bottom, z: q('#nvc').top - t.bottom, lista: nv - al, et: q('#cgr').top - tx.bottom }; });
  ok(AV.test(x.t) && x.tam >= 11 && x.l >= 4 && x.r <= T[0] - 4 && x.a >= 0 && x.z >= 0, n + ': aviso inteiro acima das abas (' + [x.a, x.z].map(Math.round) + '; ' + Math.round(Math.min(x.l, T[0] - x.r)) + ' de margem)');
  if (T[1] >= 640) ok(x.lista >= 0, n + ': a lista com o botão do alerta inteira acima das abas, sem rolar: ' + Math.round(x.lista));
  ok(x.et >= 0, n + ': texto longo não encosta no gráfico: ' + Math.round(x.et)); await ctx.close();
});
casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1, hora: '18:05', mexe: so(E1, F1) });
  await p.locator('#ag5 #cxd').tap(); await p.waitForTimeout(1000); const m = await R(p, r => r.querySelector('.mi').textContent); ok(AV.test(m), 'aviso na leitura do texto'); await R(p, r => r.querySelector('.mi [data-x]').click()); await p.waitForTimeout(800);
  for (const a of ['Notícias', 'Agenda']) { await aba(p, a, 900); const t = await p.evaluate(a => (document.querySelector('.pane:not([hidden])') || document.body).textContent, a); ok(AV.test(t), 'aviso na aba ' + a); }
  await aba(p, 'Mesa', 900); ok(AV.test(await R(p, r => r.querySelector('#cl').textContent)), 'aviso na aba Mesa'); await aba(p, 'Plano', 900); ok(AV.test(await R(p, r => r.querySelector('#plano').textContent)), 'aviso no Plano'); await ctx.close();
});
for (const T of [[1280, 800], [820, 1100]]) casos.push(async b => {
  const { p, ctx } = await abrir(b, T, { nome: 'Diego', calmo: 1, hora: '18:05' });
  for (const [i, a] of ['Agora', 'Notícias', 'Agenda', 'Plano'].entries()) {
    await p.evaluate(i => document.querySelector('#ag5').shadowRoot.querySelector('#larga').shadowRoot.querySelectorAll('.nv button[data-v]')[i].click(), i); await p.waitForTimeout(900);
    const x = await p.evaluate(i => { const c = document.querySelector('#ag5').shadowRoot.querySelector('#larga').shadowRoot, r = i === 3 ? document.querySelector('#ag5').shadowRoot : c, e = [...r.querySelectorAll('.inf9,.di')].filter(e => e.getClientRects().length && (i !== 3 || e.closest('#plano')))[0]; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return { t: e.textContent, v: b.top >= 0 && b.bottom <= innerHeight && b.width > 200 }; }, i);
    ok(x && AV.test(x.t) && x.v, T.join('x') + ': aviso na aba ' + a);
  } await ctx.close();
});
(async () => { const b = await chromium.launch(), um = async () => { while (casos.length) try { await casos.shift()(b); } catch (e) { ok(false, e.message.split('\n')[0]); } }; await Promise.all([um(), um(), um()]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'De volta da loja: tudo certo'); process.exit(falhas ? 1 : 0); })();
