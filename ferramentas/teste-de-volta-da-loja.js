// 27/12/2026 (Diego: "veja se outros precisam e melhorias que já tinham sido aprovadas"): o que a loja tinha e a versão nova perdeu.
// Fechamento no alto da Mesa, a frase dele no "Por que mexeu?", a Expectativa em placar e linha do tempo, WhatsApp como botão principal, Selic e Fed.
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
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
  await p.evaluate(() => document.querySelector('#t-mesa').click()); await p.waitForTimeout(1200);
  const h = await p.evaluate(() => { const e = document.querySelector('#p-mesa .me3-hero'), v = e && e.querySelector('.me3-fech b'), L = innerWidth; return e && { t: e.innerText.replace(/\s+/g, ' '), cor: v && v.className, tam: v && parseFloat(getComputedStyle(v).fontSize), sai: [...e.querySelectorAll('*')].some(x => x.getBoundingClientRect().right > L), lista: [...document.querySelectorAll('#p-mesa .me3-li')].map(x => x.innerText).join(' ') }; });
  ok(h && /Fechamento do câmbio/.test(h.t) && /▼ ?0,1%/.test(h.t) && h.cor === 'dn' && h.tam >= 36 && /De lado/.test(h.t), n + ': Mesa abre no Fechamento, com a variação grande e o selo');
  ok(h && /Fechou em R\$ 5,649/.test(h.t) && /Quinta queda/.test(h.t) && !h.sai, n + ': fechou em, frase, nada fora da tela');
  ok(h && /Expectativa/.test(h.lista) && !/Fechamento/.test(h.lista), n + ': a Expectativa desce para a lista, sem repetir o Fechamento');
  ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1, hora: '11:00', mexe: so(E1) });
  await p.evaluate(() => document.querySelector('#t-mesa').click()); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => { const e = document.querySelector('#p-mesa .me3-hero'); return !!e && !e.querySelector('.me3-fech') && /PCE/.test(e.innerText); }), 'antes do Fechamento, a Expectativa segue no alto da Mesa');
  await p.evaluate(() => document.querySelector('#t-agora').click()); await p.waitForTimeout(700);
  await R(p, r => r.querySelector('#ler').click()); await p.waitForTimeout(1300);
  const x = await R(p, r => { const m = r.querySelector('.mi'); return { pl: [...m.querySelectorAll('.pl9 > div')].map(e => e.textContent), fi: [...m.querySelectorAll('.fi9 dt')].map(e => e.textContent.trim()), fd: [...m.querySelectorAll('.fi9 dd')].map(e => e.textContent.trim()), bt: [...m.querySelectorAll('.ac9 button')].map(e => e.textContent).join('|') }; });
  ok(x.pl.join('/') === 'DólarR$ 5,655/PTAXR$ 5,6635', 'Expectativa: Ontem em placar: ' + x.pl.join('/'));
  ok(x.fi.join(' ') === '9h 10h30 14h30' && x.fd[2] === 'Fluxo cambial', 'Expectativa: Hoje na linha do tempo: ' + x.fi.join(' '));
  ok(x.bt === 'Enviar|Falar com a Mesa', 'Expectativa: Enviar e Falar com a Mesa no pé');
  await R(p, r => r.querySelector('#exm').click()); await p.waitForTimeout(700);
  const f = await R(p, r => { const w = r.querySelector('.mi [data-wa]'), b = w && w.getBoundingClientRect(), o = [...r.querySelectorAll('.mi .sr9 a')].map(e => e.getBoundingClientRect()); return w && { t: w.textContent.trim(), l: b.width, h: b.height, href: w.href, o: o.map(z => Math.round(z.width)), y: o.every(z => z.top > b.bottom) }; });
  ok(f && f.t === 'Chamar no WhatsApp' && f.l > 280 && f.h >= 48 && /wa\.me|whatsapp/.test(f.href), 'Falar com a Mesa: WhatsApp é o botão principal');
  ok(f && f.o.length === 2 && f.y && f.o[0] === f.o[1] && f.o[0] > 130, 'Falar com a Mesa: Instagram e LinkedIn embaixo, do mesmo tamanho: ' + (f && f.o));
  await ctx.close();
});
casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 });
  const j = await p.evaluate(() => { const h = document.querySelector('#juros'), l = h && h.nextElementSibling; return l && l.innerText.replace(/\s+/g, ' '); });
  ok(j && /Selic.*\d,\d\d%/.test(j) && /Fed.*\d,\d\d–\d,\d\d%/.test(j), 'Cotações: Selic e Fed em Juros: ' + j); await ctx.close();
});
(async () => { const b = await chromium.launch(), um = async () => { while (casos.length) try { await casos.shift()(b); } catch (e) { ok(false, e.message.split('\n')[0]); } }; await Promise.all([um(), um(), um()]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'De volta da loja: tudo certo'); process.exit(falhas ? 1 : 0); })();
