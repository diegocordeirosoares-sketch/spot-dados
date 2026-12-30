// 28/12 (Diego): "o que foi postado hoje do boletim Focus não foi o que eu havia aprovado". Confere, com dias fixos, o cartão
// de cada resultado como a pessoa vê (Story) e como envia (imagem):
//  1. Focus com o arquivo do Banco Central atrasado: o quadro aprovado sai com os números do próprio texto, sem número velho;
//     com o arquivo da semana, vale o arquivo; no Story aparecem os dois anos do dólar;
//  2. Copom: taxa mantida, taxa que mudou com o arquivo oficial ainda não atualizado, e número errado (sem imagem própria);
//  3. Fed: a faixa inteira cabe na tela e o apoio não sai truncado;
//  4. IPCA, IPCA-15, PCE e Payroll: número grande, selo que combina com o texto e título sem "em resultado".
// Uso: node ferramentas/teste-cards-resultado.js (servidor local na raiz, porta 8765)
require('./com-agora-anterior.js');
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', R = path.join(__dirname, '..'), FIX = path.join(__dirname, 'fixtures');
let falhas = 0; const ok = (c, m) => { if (!c) falhas++; console.log(c ? 'ok    ' : 'FALHOU', m); };
const ler = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const FO = ler(path.join(FIX, 'focus-2026-12-11.json')); // duas semanas atrás em 28/12: é o arquivo atrasado
const J = { versao: 1, selic: { v: 13.75, desde: '2026-09-17', hist: [{ desde: '2026-08-06', v: 14 }, { desde: '2026-09-17', v: 13.75 }] }, fed: { de: 4, ate: 4.25 }, conferidoEm: '2026-12-14T18:37Z' };
const selic = (v, em) => Object.assign({}, J, { selic: { v, desde: '2026-08-06', hist: [{ desde: '2026-06-18', v: v + .25 }, { desde: '2026-08-06', v }] }, conferidoEm: em });
const FB = v => ({ v, ant: v }), focusNovo = { versao: 1, data: '2026-12-24', anos: ['2026', '2027'], itens: FO.itens.map(i => ({ k: i.k, u: i.u, anos: { 2026: FB(1.11), 2027: FB(2.22) } })) };
async function cartao(b, dia, rx, o) {
  o = o || {}; const fx = path.join(FIX, 'hoje-' + dia + '.json'), dv = path.join(FIX, 'diego-' + dia + '.json'), H = path.join(R, 'historico');
  const arq = { hoje: fs.existsSync(fx) && fs.existsSync(dv) ? fx : path.join(H, 'hoje-' + dia + '.json'), diego: fs.existsSync(fx) && fs.existsSync(dv) ? dv : path.join(H, dia + '.json') };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const dados = { hoje: ler(arq.hoje), diego: ler(arq.diego), juros: o.juros || J, focus: o.focus || FO };
  for (const n of Object.keys(dados)) await ctx.route('**/' + n + '.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(dados[n]) }));
  await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' })); await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message)); await p.clock.install({ time: new Date(dia + 'T20:00:00-03:00') });
  await p.addInitScript(() => { navigator.canShare = () => true; navigator.share = () => Promise.resolve(); ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); });
  await p.goto(APP); await p.waitForTimeout(3500); await p.click('#t-mesa'); await p.waitForTimeout(1000); await p.click('#p-mesa .me3-hero .me3-ver'); await p.waitForTimeout(600);
  await p.evaluate(() => { window.__q = []; ['selic', 'focus', 'stories'].forEach(nm => { const f = SpotCartaoImagem[nm]; SpotCartaoImagem[nm] = function (i) { window.__q.push({ nm, i: JSON.parse(JSON.stringify(Object.assign({}, i, { segue: 0 }))) }); return f.apply(this, arguments); }; }); });
  let st = null;
  for (let i = 0; i < 70; i++) {
    const s = await p.evaluate(() => { const e = document.querySelector('#ag3-st'); if (!e) return null; const h = e.querySelector('.st-c h3'), n = e.querySelector('.st-num strong'), u = e.querySelector('.st-barras u'); let dir = 0; if (n) { const g = document.createRange(); g.selectNodeContents(n); dir = g.getBoundingClientRect().right; }
      return { parte: u ? u.dataset.parte : '1/1', t: h ? h.textContent : '', tx: e.querySelector('.st-c').innerText.replace(/\s+/g, ' '), num: n ? n.textContent : '', cor: n ? n.className : '', selo: (e.querySelector('.st-selo') || {}).textContent || '', dir, proj: [...e.querySelectorAll('.st-proj span')].map(x => x.innerText.replace(/\s+/g, ' ')) }; });
    if (!s) break; if (/^1\//.test(s.parte) && rx.test(s.t)) { st = s; break; }
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(90);
  }
  if (!st) { ok(false, 'achou o Story de ' + dia + ' ' + rx); await ctx.close(); return { st: { proj: [] }, q: [] }; }
  await p.evaluate(() => { const e = [...document.querySelectorAll('#ag3-st button')].find(x => /Enviar/.test(x.textContent)); e && e.click(); });
  await p.waitForFunction(() => document.querySelector('.cartao-seq img, .ilha-cartao img'), null, { timeout: 15000 }).catch(() => {}); 
  const q = await p.evaluate(() => window.__q); await ctx.close(); return { st, q, esp: q.filter(x => x.nm !== 'stories')[0], ima: (q.filter(x => x.nm === 'stories')[0] || {}).i || {} };
}
(async () => {
  const b = await chromium.launch(), casos = [
    async () => { const { st, esp } = await cartao(b, '2026-12-28', /Focus/); const F = esp && esp.nm === 'focus' && esp.i.focus, v = k => F && F.itens.filter(i => i.k === k)[0].anos;
      ok(F && F.divulgado === '2026-12-28', 'Focus com o arquivo atrasado sai no quadro aprovado, com os números do texto');
      ok(F && v('Câmbio')[2026].v === 5.68 && v('Câmbio')[2027].v === 5.55 && v('Câmbio')[2027].ant === 5.55 && v('IPCA')[2026].v === 5.21 && v('IPCA')[2026].ant === 5.2 && v('Selic')[2027].v === 12.75 && v('PIB')[2027].v === .6, 'quadro com o dólar, o IPCA, a Selic e o PIB do texto');
      ok(F && !v('PIB')[2026] && !v('Selic')[2026], 'o que o texto não traz fica de fora, sem número velho');
      ok(st.proj.length === 6 && /Dólar 2026 R\$ 5,68 sem mudança/.test(st.proj[0]) && /Dólar 2027 R\$ 5,55 sem mudança/.test(st.proj[1]), 'Story do Focus mostra o dólar dos dois anos: ' + st.proj.join(' | ')); },
    async () => { const { esp } = await cartao(b, '2026-12-28', /Focus/, { focus: focusNovo }); ok(esp && esp.i.focus.data === '2026-12-24' && esp.i.focus.itens[0].anos[2026].v === 1.11, 'com o arquivo da semana, o quadro usa o arquivo do Banco Central'); },
    async () => { const { esp } = await cartao(b, '2026-12-09', /Copom/); ok(esp && esp.nm === 'selic' && esp.i.v === 13.75, 'Copom com a taxa mantida abre com a Meta Selic'); },
    async () => { const { esp } = await cartao(b, '2026-12-09', /Copom/, { juros: selic(14, '2026-10-01T12:00Z') }); ok(esp && esp.nm === 'selic' && esp.i.v === 13.75 && esp.i.hist[esp.i.hist.length - 1].v === 14, 'taxa mudou e o arquivo oficial ainda não: Meta Selic sai com o número da decisão'); },
    async () => { const { esp } = await cartao(b, '2026-12-09', /Copom/, { juros: selic(14, '2026-12-10T12:00Z') }); ok(!esp, 'arquivo conferido depois da reunião e diferente do cartão: sem a imagem própria'); },
    async () => { const { esp } = await cartao(b, '2026-12-09', /Copom/, { juros: selic(13.6, '2026-10-01T12:00Z') }); ok(!esp, 'diferença que não é de decisão do Copom: sem a imagem própria'); },
    async () => { const { st, ima } = await cartao(b, '2026-12-09', /Decisão do Fed/); ok(st.num === '4,00% a 4,25%' && st.dir <= 390 - 12, 'Fed: a faixa inteira cabe na tela (termina em ' + Math.round(st.dir) + ' de 390)'); ok(/Alta de 0,25 ponto/.test(st.tx) && !/Juros entre/i.test(st.tx) && !/Juros entre/i.test(JSON.stringify(ima.blocos)), 'Fed: o apoio diz só o que mudou'); },
    async () => { const { st, ima } = await cartao(b, '2026-12-11', /IPCA/); ok(st.t === 'IPCA de novembro' && ima.manchete === 'IPCA de novembro' && st.num === '+0,36%' && /linha/.test(st.selo), 'IPCA: título, número e selo (' + [st.t, st.num, st.selo].join(', ') + ')'); },
    async () => { const { st } = await cartao(b, '2026-12-23', /IPCA-15/); ok(st.num === '0,67%' && /em linha/i.test(st.selo) && !/c-up/.test(st.cor), 'IPCA-15: em linha, como o texto diz (' + st.selo + ')'); },
    async () => { const { st, ima } = await cartao(b, '2026-12-23', /PCE/); ok(st.num === '3,8%' && st.selo === 'Acima do esperado' && ima.projecao === '3,7%' && /No mês, \+0,1%/.test(st.tx), 'PCE: número grande de 12 meses contra o esperado (' + [st.num, st.selo].join(', ') + ')'); ok(/núcleo/i.test(JSON.stringify(ima.blocos)), 'PCE: o núcleo continua na tabela'); },
    async () => { const { st, ima } = await cartao(b, '2026-12-04', /Payroll/); ok(st.num === '−6 mil' && st.selo === 'Abaixo do esperado' && ima.projecao === '+90 mil' && ima.rotAtual === 'Vagas', 'Payroll: número grande e selo (' + [st.num, st.selo].join(', ') + ')'); ok(/Desemprego: 4,0% \(esperado 4,1%\)/.test(ima.texto) && /144 mil/.test(ima.texto), 'Payroll: desemprego, salário e a revisão de outubro continuam no texto'); }
  ];
  let k = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (k < casos.length) await casos[k++](); }));
  await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0);
})();
