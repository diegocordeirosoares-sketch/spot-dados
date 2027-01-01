// 27/12/2026 (Diego: "Lembro que tinham outras moedas aqui também, Cad/Brl, Euro/BRL"): euro, dólar canadense, libra, dólar
// australiano e dirham na fita do alto da Agora (iPad) e em Cotações (celular). Servidor (GET /moedas) e tela. Rodar com o site em localhost:8765.
import { createRequire } from 'node:module';
import { tratar, Cotacao, Moedas, MOEDAS, intervaloMoedas, buscarMoeda } from '../worker/src/index.js';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const PR = { EUR: 6.0443, CAD: 3.9398, GBP: 7.2303, AUD: 3.6732, AED: 1.5379 }, brt = (t) => new Date(t - 3 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
function fonte(o = {}) {
  const f = async (url, q) => {
    f.n++; f.heads.push(q.headers); const k = /last\/(\w{3})-BRL/.exec(url), y = /chart\/(\w{3})BRL=X/.exec(url), t = f.agora - (o.velha || 0);
    if (k) { if (o.recusa || (o.sem || []).includes(k[1])) return new Response('{"code":"CoinNotExists"}', { status: o.recusa ? 429 : 404 }); return new Response(JSON.stringify({ [k[1] + 'BRL']: { bid: String(o.bid || PR[k[1]]), pctChange: '-0.10', create_date: brt(t) } })); }
    if (y && !(o.semY || ['AED']).includes(y[1])) return new Response(JSON.stringify({ chart: { result: [{ meta: { regularMarketPrice: 6.1, chartPreviousClose: 6, regularMarketTime: t / 1000 } }] } }));
    return new Response('{}', { status: 404 });
  };
  f.n = 0; f.heads = []; f.agora = Date.now(); return f;
}
const em = (iso) => new Date(iso), P0 = em('2026-12-16T14:00:00Z');

// 1) servidor
ok(intervaloMoedas(P0) === 300 && intervaloMoedas(em('2026-12-16T23:00:00Z')) === 1800 && intervaloMoedas(em('2026-12-19T14:00:00Z')) === 10800, 'busca de 5 em 5 min no pregão, 30 min fora, 3 h no fim de semana');
let f = fonte(), m = new Moedas({ COTACAO_CHAVE: 'chave-de-teste' }); f.agora = +P0;
const rs = await Promise.all([1, 2, 3].map(() => m.pegar(P0, f)));
ok(f.n === 5 && MOEDAS.every((k) => rs[2][k].v === PR[k] && rs[2][k].pct === -.1), '3 celulares juntos = uma busca por moeda, com as cinco');
await m.pegar(new Date(+P0 + 290e3), f); ok(f.n === 5, 'antes de 5 min não busca de novo'); ok(f.heads[0]['x-api-key'] === 'chave-de-teste', 'a chave vai no cabeçalho');
f = fonte({ sem: ['AED'] }); f.agora = +P0; let r = await new Moedas({}).pegar(P0, f); ok(!r.AED && Object.keys(r).length === 4, 'sem o dirham na fonte, só ele fica fora');
f = fonte({ recusa: 1 }); f.agora = +P0; r = await new Moedas({}).pegar(P0, f); ok(r.EUR && r.EUR.v === 6.1 && Math.abs(r.EUR.pct - 1.6667) < .001, 'a fonte recusou: entra a reserva');
for (const [n, o] of [['preço absurdo', { bid: 6044 }], ['preço de semanas atrás', { velha: 20 * 86400e3 }], ['texto no lugar do preço', { bid: 'abc' }]]) { f = fonte(Object.assign({ semY: MOEDAS }, o)); f.agora = +P0; ok(await buscarMoeda({}, 'EUR', f, P0) === null, n + ' não entra'); }
m = new Moedas({}); f = fonte(); f.agora = +P0; await m.pegar(P0, f); const cai = fonte({ recusa: 1, semY: MOEDAS });
r = await m.pegar(new Date(+P0 + 301e3), cai); ok(r.EUR, 'uma falha não tira a moeda'); for (const s of [602, 903, 1204]) r = await m.pegar(new Date(+P0 + s * 1e3), cai); ok(!r.EUR, 'sem resposta em 4 buscas, a moeda sai em vez de ficar parada');
let dol = 0, moe = 0; { const a = new Cotacao(null, {}), b = new Moedas({}), fa = async () => { dol++; return new Response('{}', { status: 404 }); }, fb = async (u) => { if (/last/.test(u)) moe++; return new Response('{}', { status: 404 }); };
  for (let s = 0; s < 86400; s += 15) { const t = new Date(Date.UTC(2026, 11, 16, 3) + s * 1e3); await a.pegar(t, (u) => /last/.test(u) ? fa() : new Response('{}', { status: 404 })); await b.pegar(t, fb); } }
const mes = (dol + moe) * 22 + 9 * (48 + 40) + 288 * 22; ok(mes < 100000, 'dólar e moedas juntos cabem na cota do mês: ' + mes + ' de 100 mil');
const FT = fonte(), env = { FETCH: FT, INSCRICOES: { get: async () => null } }, resp = await tratar(new Request('https://x/moedas', { headers: { Origin: 'https://app.mesadecambio.com.br' } }), env), txt = await resp.text();
ok(resp.status === 200 && JSON.parse(txt).moedas.CAD.v === PR.CAD && !/awesome|yahoo/i.test(txt), '/moedas responde, sem o nome da fonte');
const ob = new Cotacao(null, { FETCH: async (u, q) => /USD-BRL/.test(u) ? new Response(JSON.stringify({ USDBRL: { bid: '5.4', pctChange: '0', create_date: brt(Date.now()) } })) : FT(u, q) });
ok((await (await ob.fetch('https://cotacao/dolar')).json()).USDBRL.bid === 5.4 && (await (await ob.fetch('https://cotacao/moedas')).json()).moedas.GBP.v === PR.GBP, 'o objeto da cotação atende /dolar como antes e /moedas');

// 2) tela
const b = await chromium.launch(), nc = b.newContext.bind(b); let resposta = null;
b.newContext = async (o) => { const c = await nc(o), rt = c.route.bind(c); c.route = async (u, h) => { await rt(u, h); if (String(u) === String(/workers\.dev/)) await rt(/workers\.dev\/moedas/, (q) => q.fulfill({ contentType: 'application/json', body: JSON.stringify(resposta) })); }; return c; };
const TODAS = Object.fromEntries(MOEDAS.map((k, i) => [k, { v: PR[k], pct: i % 2 ? .21 : -.1 }]));
// 31/12: no layout claro elas moram em Cotações, com o nome por extenso; no visual anterior (spot-visual azul) continuam na fita do alto
const NOME = { EUR: 'Euro', CAD: 'Dólar canadense', GBP: 'Libra', AUD: 'Dólar australiano', AED: 'Dirham dos Emirados' };
const celular = async (T, q) => { resposta = q; const a = await abrir(b, T, { nome: 'Diego', calmo: 1, conta: true, touch: true }); await a.p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#nvc [data-aba="4"]').click()); await a.p.waitForTimeout(500); await a.p.locator('#ag5 #cme [data-k=cotacoes]').tap(); await a.p.waitForTimeout(1500);
  a.x = await a.p.evaluate((N) => { const S = [...document.querySelectorAll('#p-consulta .pc-se,#p-consulta h2')].find((e) => /^Outras moedas/.test(e.textContent)), l = [...document.querySelectorAll('#p-consulta .n-li')].filter((e) => N.includes(e.querySelector('b').textContent.trim())); return { titulo: !!S && S.offsetHeight > 0, depois: !l.length || !!([...document.querySelectorAll('#p-consulta .n-li')].find((e) => e.querySelector('b').textContent.trim() === 'Dólar').compareDocumentPosition(l[0]) & 4), t: l.map((e) => e.querySelector('b').textContent.trim()), v: l.map((e) => e.querySelector('.n-v').innerText.replace(/\s+/g, ' ').trim()), cor: l.map((e) => getComputedStyle(e.querySelector('.n-v em')).color), alt: [...new Set(l.map((e) => Math.round(e.getBoundingClientRect().height)))], larg: l.every((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth) }; }, Object.values(NOME)); return a; };
for (const T of [[402, 777], [320, 568], [1180, 820], [951, 669]]) { // 01/01/2027: iPad e Duo aberto também em Cotações
  const { p, ctx, x } = await celular(T, { moedas: TODAS }), n = T.join('x');
  ok(x.titulo && x.depois && x.t.join() === Object.values(NOME).join(), n + ': as cinco moedas em Cotações, depois do dólar: ' + x.t.join(', '));
  ok(/6,044/.test(x.v[0]) && /1,538/.test(x.v[4]) && x.cor[0] === 'rgb(0, 122, 50)' && x.cor[1] === 'rgb(208, 20, 43)', n + ': preço com três casas, caindo verde e subindo vermelho: ' + x.v.join(' | '));
  ok(x.alt.length === 1 && x.larg, n + ': todas as linhas com a mesma altura, sem passar da tela ' + x.alt); ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
}
for (const [n, q, esp] of [['servidor sem resposta', {}, ''], ['só euro, e libra inválida', { moedas: { EUR: TODAS.EUR, GBP: { v: 'x' } } }, 'Euro']]) {
  const { p, ctx, x } = await celular([402, 777], q); ok(x.t.join() === esp && x.titulo === !!esp && !p.erros.length, n + ': ' + (x.t.join(', ') || 'a parte não aparece')); await ctx.close();
}
{ resposta = { moedas: TODAS }; const { p, ctx } = await abrir(b, [1180, 820], { nome: 'Diego', calmo: 1, conta: true, ls: { 'spot-visual': 'azul' } }), t = await p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, L = r.querySelector('#larga'); return [r, L && L.shadowRoot].filter(Boolean).flatMap((q) => [...q.querySelectorAll('*')]).filter((e) => !e.children.length && /^[A-Z]{3}\/BRL$/.test(e.textContent.trim()) && e.getClientRects().length).map((e) => e.textContent.trim()); }); ok(['EUR', 'CAD', 'GBP', 'AUD', 'AED'].every((k) => t.includes(k + '/BRL')), 'iPad: as cinco continuam na fita ' + t.join()); await ctx.close(); }
await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
