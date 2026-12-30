// 21/12 (Diego): aba Objetivo da reformulação (prévia aprovada agora-v7) com o mini gráfico da TRAJETÓRIA REAL do dólar
// desde a anotação: cotação anotada, fechamento de cada dia útil depois dela (dias guardados ou PTAX do historico/ano.json)
// e o dólar de agora. Confere também alerta, checklist, o menor e o maior preço desde a anotação, o $pot com a fala e que tudo cabe acima da doca.
// Uso: APP=http://localhost:8765/app-previa/ node ferramentas/teste-objetivo-novo.js (servidor local na raiz, porta 8765)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..'), APP = process.env.APP || 'http://localhost:8765/app-previa/';
const FIX = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas/fixtures/hoje-2026-12-14-pregao.json')));
const ANO = JSON.parse(fs.readFileSync(path.join(RAIZ, 'historico/ano.json')));
let falhas = 0;
const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const EM_1711 = Date.parse('2026-11-17T12:00:00-03:00'), EM_HOJE = Date.parse('2026-12-14T10:00:00-03:00');
async function abrir(b, vencs, alertas, tela, op) {
  op = op || {};
  const ctx = await b.newContext({ viewport: tela || { width: 393, height: 759 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(op.hoje || FIX) }));
  await ctx.route('**/historico/ano.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(ANO) }));
  // linha do dia de 5 em 5 minutos (9h às 15h40), como a que o servidor grava
  let SER = { dia: '2026-12-14', pontos: [] }; for (let m = 0; m <= 400; m += 5) SER.pontos.push({ em: new Date(Date.parse('2026-12-14T09:00:00-03:00') + m * 60000).toISOString(), valor: +(5.771 - 0.02 * Math.sin(m / 60)).toFixed(4) });
  if (op.semSerie) SER = { dia: '', pontos: [] };
  await ctx.route(/workers\.dev/, r => { const u = r.request().url(); if (/serie(\?|$)/.test(u) && !/dia=/.test(u)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(SER) }); return r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }); });
  await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); falhas++; });
  await p.clock.install({ time: new Date(op.agora || '2026-12-14T15:40:00-03:00').getTime() });
  await p.addInitScript(([v, a]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-vencs', JSON.stringify(v)); if (a) localStorage.setItem('spot-alertas', JSON.stringify(a)); }, [vencs, alertas]);
  await p.goto(APP); await p.waitForTimeout(3500);
  await p.click('#t-meu'); await p.waitForTimeout(1200);
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  // 1. anotada em 17/11: a linha passa pelos fechamentos reais até hoje
  let { ctx, p } = await abrir(b, [{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.785, em: EM_1711 }], [{ id: 'a1', valor: 5.673, dir: 'abaixo' }]);
  let r = await p.evaluate(() => {
    const g = document.querySelector('#p-meu .mu3-g'), q = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
    const doca = document.querySelector('.tabs-wrap, .tabbar'), quem = document.querySelector('#p-meu .quem-rodape'), eq = quem && getComputedStyle(quem);
    const sw = document.querySelector('.sw'), dock = doca && doca.getBoundingClientRect();
    return { tit: q('#p-meu .mu3-tit'), pts: g && +g.dataset.pts, ini: g && +g.dataset.ini, fim: g && +g.dataset.fim, vals: g ? g.dataset.vals.split(' ').map(Number) : [],
      anot: !!document.querySelector('#p-meu .mu3-g-anot'), al: !!document.querySelector('#p-meu .mu3-g-al'), x: q('#p-meu .mu3-g-x'),
      pe: q('#p-meu .mu3-pe'), l1: q('#p-meu .mu3-l1'), v: q('#p-meu .mu3-v'), cAl: q('#p-meu .mu3-c-al'), cCk: q('#p-meu [data-check].mu3-c'), se: q('#p-meu .mu3-se'), quem: q('#p-meu .quem-rodape'), quemFoto: !!document.querySelector('#p-meu .quem-rodape img[src*="diego"]'), semContorno: !!eq && eq.borderTopWidth === '0px' && eq.boxShadow === 'none',
      spotFala: !!document.querySelector('#p-meu .mu3-spot svg'), swOculto: sw ? getComputedStyle(sw).visibility === 'hidden' : true,
      cabe: quem && dock ? quem.getBoundingClientRect().bottom <= dock.top + 2 : null, texto: document.querySelector('#p-meu').innerText };
  }).catch(e => ({ erro: e.message }));
  const ptax1811 = (ANO.pontos.find(x => x.d === '2026-11-18') || {}).v;
  ok(/objetivo/i.test(r.tit), 'título da aba: ' + r.tit);
  ok(r.pts >= 15, 'a linha tem os dias úteis desde 17/11 (pontos: ' + r.pts + ')');
  ok(r.ini === 5.785, 'começa na cotação anotada (5,785)');
  ok(ptax1811 != null && r.vals.includes(ptax1811), 'passa pelo fechamento real de 18/11 (' + ptax1811 + ')');
  ok(Math.abs(r.fim - FIX.cotacao.valor) < 0.01, 'termina no dólar de agora (' + r.fim + ')');
  ok(r.anot && r.al, 'linha pontilhada da cotação anotada e linha amarela do alerta');
  ok(/17\/11/.test(r.x) && /agora/.test(r.x), 'eixo: data da anotação e "agora"');
  ok(/VIAGEM · EU PAGO/i.test(r.l1) && /20\/01/.test(r.l1), 'linha de cima: tipo, lado e data: ' + r.l1);
  ok(/US\$ ?3\.000/.test(r.v), 'valor em dólar inteiro: ' + r.v);
  ok(/desde 17\/11/.test(r.pe) && /anotado a 5,785/.test(r.pe), 'pé: diferença desde a anotação e a cotação anotada');
  ok(/Meu alerta/i.test(r.cAl) && /Cair até/.test(r.cAl) && /faltam/.test(r.cAl), 'cartão Meu alerta: ' + r.cAl);
  ok(/Checklist/i.test(r.cCk) && /de 8(?!\d)/.test(r.cCk) && /próximo: 30 dias antes/.test(r.cCk), 'cartão Checklist: ' + r.cCk);
  // 21/12 (Diego): o ±1% dava o mesmo valor ao contrário; no lugar, o menor e o maior preço desde a anotação, com o dia
  const mn = Math.min(...r.vals), mx = Math.max(...r.vals), f3 = v => v.toFixed(3).replace('.', ',');
  ok(/menor preço\s*R\$ \d,\d{3}\s*\d{2}\/\d{2}/.test(r.se) && /maior preço\s*R\$ \d,\d{3}\s*\d{2}\/\d{2}/.test(r.se) && r.se.includes(f3(mn)) && r.se.includes(f3(mx)) && !/1%/.test(r.se), 'menor e maior preço desde a anotação, com o dia: ' + r.se);
  // passar o dedo no gráfico mostra o preço e a data; tocar no gráfico não abre a conta
  { const g = await p.$('#p-meu .mu3-g'), bb = await g.boundingBox();
    // 21/12 (Diego): o gráfico do objetivo faz o mesmo som do gráfico da Agora ao passar o dedo
    const temTique = await p.evaluate(() => { const ok = typeof window.spotTique === 'function'; window.__tq = 0; const t0 = window.spotTique; window.spotTique = () => { window.__tq++; try { t0(); } catch (e) {} }; return ok; });
    await p.mouse.move(bb.x + bb.width * 0.1, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * 0.3, bb.y + bb.height / 2, { steps: 4 });
    const m1 = await p.evaluate(() => (document.querySelector('#p-meu .mu3-g-mira b') || {}).textContent || '');
    await p.mouse.up(); await p.waitForTimeout(300);
    const abriu = await p.evaluate(() => !!document.querySelector('#folha.aberta, #folha .md-cab'));
    ok(/^R\$ \d,\d{3} \d{2}\/\d{2}$/.test(m1.trim()), 'ao passar o dedo, o preço e a data do ponto: ' + m1);
    ok(!abriu, 'passar o dedo no gráfico não abre a conta');
    const tq = await p.evaluate(() => window.__tq);
    ok(temTique && tq >= 1, 'passar o dedo no gráfico do objetivo faz o som a cada ponto (' + tq + ')'); }
  // 22/12 (Diego): no pé volta a foto dele, sem contorno; o $pot fica ao lado do título (o balão repetia o cartão Meu alerta)
  ok(r.spotFala, 'o $pot fica ao lado do título');
  ok(r.quemFoto && r.semContorno && /Diego Cordeiro/.test(r.quem) && /falar com a Mesa/i.test(r.quem), 'no pé, a foto do Diego sem contorno e o texto: ' + r.quem);
  ok(r.swOculto, 'o $pot que flutua some nesta aba (fica o do título)');
  ok(r.cabe === true, 'tudo até a foto do Diego cabe acima da doca (iPhone 16)');
  ok(!/feche o câmbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d|tarifa/i.test(r.texto), 'tom: sem "feche o câmbio", produto, tarifa ou prazo');
  // tocar no cartão grande abre a conta; tocar no alerta abre a folha do alerta
  await p.click('#p-meu .mu3-hero .mu3-l1'); await p.waitForTimeout(800); // 21/12: o gráfico do meio agora mostra preço e data ao toque; a conta abre pelo resto do cartão
  const conta = await p.evaluate(() => { const f = document.querySelector('#folha'); return f && !f.hidden ? f.innerText.slice(0, 80) : ''; });
  ok(/conta|3\.000|viagem/i.test(conta), 'tocar no cartão abre a conta: ' + conta.replace(/\s+/g, ' ').slice(0, 50));
  await p.evaluate(() => { const x = document.querySelector('#folha [data-fechar], #folha .folha-x'); if (x) x.click(); }); await p.waitForTimeout(500);
  await p.click('#t-agora'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => { const sw = document.querySelector('.sw'); return !sw || getComputedStyle(sw).visibility !== 'hidden'; }), 'de volta à Agora o $pot aparece de novo');
  await ctx.close();
  // 2. anotada hoje às 10h: a linha é a do dia depois da anotação; sem alerta: "Anotar alerta"
  ({ ctx, p } = await abrir(b, [{ id: 'v2', tipo: 'pagar', lado: 'paga', valor: 50000, data: '2027-02-10', cotAnotada: 5.76, em: EM_HOJE }], null));
  r = await p.evaluate(() => { const g = document.querySelector('#p-meu .mu3-g'); return { pts: g && +g.dataset.pts, ini: g && +g.dataset.ini, x: (document.querySelector('#p-meu .mu3-g-x') || {}).textContent || '',
    al: ((document.querySelector('#p-meu .mu3-c-al') || {}).textContent || '').replace(/\s+/g, ' ') }; });
  ok(r.pts >= 3 && r.ini === 5.76, 'anotada hoje: a linha do dia depois da anotação (pontos: ' + r.pts + ')');
  ok(/anotado 10h/.test(r.x), 'eixo diz a hora da anotação: ' + r.x);
  ok(/Anotar alerta/.test(r.al), 'sem alerta: convite para anotar');
  await ctx.close();
  // 3. iPhone SE: não quebra
  ({ ctx, p } = await abrir(b, [{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.785, em: EM_1711 }], [{ id: 'a1', valor: 5.673, dir: 'abaixo' }], { width: 375, height: 647 }));
  r = await p.evaluate(() => { const pn = document.querySelector('#p-meu'); return { larg: Math.max(...[...pn.querySelectorAll('*')].map(e => e.getBoundingClientRect().right)) }; });
  ok(r.larg <= 375 + 1, 'iPhone SE: nada passa da largura da tela (' + Math.round(r.larg) + ')');
  await ctx.close();
  // 4. 22/12 (Diego, 7h19): antes da abertura o fechamento de ontem aparecia como "hoje, 7h15" e "agora"
  const M22 = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas/fixtures/hoje-2026-12-22-manha.json')));
  const ler4 = () => { const q = s => ((document.querySelector('#p-meu ' + s) || {}).textContent || '').replace(/\s+/g, ' ').trim(); return { hoje: q('.mu3-hoje'), x: q('.mu3-g-x'), se: q('.mu3-se'), pe: q('.mu3-pe'), tudo: document.querySelector('#p-meu').innerText, qs: (document.querySelector('#p-meu .mu3-g') || { dataset: {} }).dataset.qs || '' }; };
  const conta22 = (em, cot) => [{ id: 'v4', tipo: 'pagar', lado: 'paga', valor: 100000, data: '2027-09-25', cotAnotada: cot || 5.6499, em: Date.parse(em) }], manha = { hoje: M22, agora: '2026-12-22T07:19:00-03:00', semSerie: true };
  ({ ctx, p } = await abrir(b, conta22('2026-12-21T14:10:00-03:00'), [{ id: 'a4', valor: 5.78, dir: 'acima' }], null, manha));
  r = await p.evaluate(ler4);
  ok(!/hoje, \d|agora|7h1/.test(r.tudo + r.qs), 'às 7h19 nenhum preço de ontem aparece como de hoje');
  ok(/maior preço\s*R\$ 5,656\s*ontem, 17h/.test(r.se) && /menor preço\s*R\$ 5,650\s*ontem, 14h10/.test(r.se), 'menor e maior preço com a hora certa: ' + r.se);
  ok(/^dá R\$ ?565\.600 no fechamento de ontem$/.test(r.hoje), 'o valor diz de que fechamento é: ' + r.hoje);
  ok(/ontem, 17h$/.test(r.x) && /desde ontem/.test(r.pe), 'eixo termina em "ontem, 17h": ' + r.x + ' | ' + r.pe);
  if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + '/manha.png' });
  await ctx.close();
  // anotou antes: o fechamento de ontem entra uma vez só
  ({ ctx, p } = await abrir(b, conta22('2026-12-16T12:00:00-03:00', 5.72), null, null, manha));
  r = await p.evaluate(ler4);
  ok(r.qs === '16/12|17/12|18/12|ontem, 17h', 'cada dia uma vez, e o último é o fechamento de ontem: ' + r.qs);
  await ctx.close();
  // anotou depois do fechamento: não há preço novo, então não há "subiu desde ontem"
  ({ ctx, p } = await abrir(b, conta22('2026-12-21T20:40:00-03:00'), null, null, manha));
  r = await p.evaluate(ler4);
  ok(await p.evaluate(() => { const e = document.querySelector('#p-agora .ag3-obj'); return !!e && /sem preço novo/.test(e.textContent) && !/610/.test(e.textContent); }), 'e o cartão da Agora também não inventa variação');
  ok(!/desde/.test(r.pe) && /Sem preço novo ainda/.test(r.pe) && !r.x && !r.se, 'anotou às 20h40: sem variação inventada: ' + r.pe);
  await ctx.close();
  // segunda antes da abertura: o fechamento é de sexta
  const S21 = JSON.parse(JSON.stringify(M22)); S21.edicao.data = '2026-12-21'; S21.cotacao.observadoEm = '2026-12-18T17:00:00-03:00';
  ({ ctx, p } = await abrir(b, conta22('2026-12-16T12:00:00-03:00', 5.72), null, null, { hoje: S21, agora: '2026-12-21T07:19:00-03:00', semSerie: true }));
  r = await p.evaluate(ler4);
  ok(/fechamento de sexta/.test(r.hoje) && /18\/12$/.test(r.x), 'segunda cedo: ' + r.hoje + ' | ' + r.x);
  await ctx.close();
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
