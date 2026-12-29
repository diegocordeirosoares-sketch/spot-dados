// 29/12/2026, 11h54: o Diego aprovou a Agora nova ("Letra A e aprovado todos os ajustes até aqui"). Este teste guarda o que ele aprovou:
// barra com a Mesa no meio (rosto do Benjamin, sem o +), Notícias no lugar da antiga aba, atalhos do botão Mesa, marca do alto só marca,
// quadros vazios que convidam, tela Meu dólar médio com a conta por parte, frase "No que falta" e o contorno uma vez por dia.
// Rodar: servidor em http://localhost:8765 e node ferramentas/teste-agora-aprovada.js
const { chromium } = require('playwright'), { abrir, avisosLigados } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const PARTES = [{ id: 'a', dia: '2026-12-08', usd: 3000, rs: 17924, iof: 606, r: .035, lido: 1 }, { id: 'b', dia: '2026-12-11', usd: 2000, rs: 11883, iof: 402, r: .035, lido: 1 }, { id: 'c', dia: '2026-12-17', usd: 3000, rs: 17778, iof: 601, r: .035, lido: 1 }];
const TRES = { conta: { valor: 15000, cotAnotada: 5.6934, em: Date.parse('2026-12-04T10:00:00-03:00'), compras: PARTES }, alertas: [5.611] };
const LONGO = 'Dólar perde força no mundo e cai aqui pela quinta vez seguida. A queda é pequena porque há pouco negócio antes do Natal: com menos gente no mercado, uma ordem maior já mexe no preço.';
(async () => {
  const b = await chromium.launch(), E = (p, s) => p.evaluate(`(()=>{const r=document.querySelector('#ag5').shadowRoot,q=s=>r.querySelector(s),t=s=>q(s)?q(s).innerText.replace(/\\s+/g,' ').trim():'';${s}})()`);
  // toca com o dedo no meio do botão: um botão coberto por outro reprova
  const toca = async (p, s, ms = 1300) => { const c = await E(p, `const e=q(${JSON.stringify(s)});if(!e)return null;if(e.closest('.mx'))e.scrollIntoView({block:'nearest'});const k=e.getBoundingClientRect(),x=k.left+k.width/2,y=k.top+k.height/2,a=r.elementFromPoint(x,y);return{x,y,livre:!!a&&(e===a||e.contains(a)||a.contains(e))}`); if (!c || !c.livre) { ok(false, 'o dedo alcança ' + s); return; } await p.mouse.click(c.x, c.y); await p.waitForTimeout(ms); };
  const caso = async (n, tam, o, f) => { const { p, ctx } = await abrir(b, tam, Object.assign({ nome: 'Diego', calmo: 1 }, o)); try { await f(p); } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); } ok(!p.erros.length, n + ': sem erro na tela ' + p.erros.join(' | ')); await ctx.close(); };
  const G = [402, 874], folha = p => E(p, "return t('.mx')"), mesa = p => toca(p, '#mais5 b'), aba = p => E(p, "return [...r.querySelectorAll('#nav button')].findIndex(e=>e.classList.contains('on')||e.getAttribute('aria-selected')==='true'||e.getAttribute('aria-current'))");
  const casos = [
    () => caso('barra', G, TRES, async p => {
      ok(await E(p, "return t('#nav')") === 'Agora Notícias Mesa Agenda Plano', 'a barra diz Agora, Notícias, Mesa, Agenda, Plano');
      ok(!/\+/.test(await E(p, "return t('#mais5')")), 'o botão da Mesa não tem o +');
      await mesa(p); const k = await E(p, "return [...r.querySelectorAll('.mx [data-k]')].map(e=>e.dataset.k).join()"); ok(k === 'fl,vc,an,al,co,ct,pf,cv', 'atalhos na ordem aprovada: ' + k);
      const tx = await folha(p); ok(['Falar com a Mesa', 'Meu objetivo', 'Anotar', 'Alertas', 'Cotações de referência', 'Meu perfil', 'Convidar alguém'].every(x => tx.includes(x)), 'e os nomes certos');
    }),
    () => caso('marca', G, TRES, async p => { await p.mouse.click(60, 36); await p.waitForTimeout(900); ok(!await folha(p), 'a marca do alto é só marca: tocar não abre nada'); }),
    ...[['fl', /Falar com a Mesa|assessorar você/], ['al', /Alerta/], ['an', /Meu dólar médio/]].map(([k, re]) => () => caso('atalho ' + k, G, TRES, async p => { await mesa(p); await toca(p, `[data-k=${k}]`, 1700); const t = await folha(p); ok(re.test(t), 'o atalho leva ao lugar certo (' + k + '): ' + t.slice(0, 60)); })),
    () => caso('vazio', G, { conta: true, alertas: [] }, async p => {
      ok(await E(p, "return t('#kq5')") === 'Já tem uma parte? Anotar Quer um aviso? Criar alerta', 'quadros vazios convidam: ' + await E(p, "return t('#kq5')"));
      const cor = await E(p, "return [...r.querySelectorAll('#kq5 .cv9,#kq5 b,#kq5 em,#kq5 small,#kq5 i')].filter(e=>e.textContent.trim()==='Criar alerta').map(e=>getComputedStyle(e).color)[0]||''"), n = (cor.match(/\d+/g) || []).map(Number); ok(n[0] > 180 && n[1] > 140 && n[2] < n[0] - 40, '"Criar alerta" em amarelo ' + cor); }),
    () => caso('sem data', G, { conta: { data: '' }, alertas: [5.6] }, async p => { ok(/Pôr a data/.test(await E(p, "return t('#kt5')")), 'sem data, convida a pôr: ' + await E(p, "return t('#kt5')")); }),
    ...[['2026-12-22', 'Em 1 dia'], ['2026-12-21', 'Hoje']].map(([d, q]) => () => caso(q, G, { conta: { data: d }, alertas: [5.6] }, async p => { const t = await E(p, "return t('#kt5')"); ok(t.includes(q) && !/é Hoje/.test(t), 'os dias escritos certo: ' + t); })),
    () => caso('dia já passou', G, { conta: { data: '2026-12-18' }, alertas: [5.6] }, async p => { ok(!await E(p, "return q('#kt5')&&q('#kt5').offsetHeight") && /Ver quanto dá/.test(await E(p, "return t('#kq5')")), 'o dia já passou: o valor sai e o quadro convida de novo'); }),
    // a conta por parte tem que fechar com a soma que a pessoa faz de cabeça
    () => caso('Meu dólar médio', G, TRES, async p => {
      const fr = await E(p, "return t('#hf')"); ok(/^No que falta, R\$ [\d.]+ a (menos|mais) que em 04\/12$/.test(fr), 'a frase aprovada: ' + fr);
      const v = +fr.match(/R\$ ([\d.]+)/)[1].replace('.', ''), agora = await E(p, "return +q('#rg').dataset.v||0").catch(() => 0);
      await toca(p, '#kq5 .m', 1700); const t = await folha(p); ok(/Meu dólar médio/.test(t) && ['8 de dezembro', '11 de dezembro', '17 de dezembro'].every(d => t.includes(d)) && /Anotar/.test(t), 'a tela mostra cada parte e o botão Anotar: ' + t.slice(0, 200));
      ok(!/undefined|NaN|compras|comprou|feche o câmbio|\b(ACC|ACE|NDF)\b|D\+\d/i.test(t), 'textos no tom: nada de compra de moeda'); ok(t.includes(v.toLocaleString('pt-BR')), 'o valor da frase aparece na conta da tela: R$ ' + v);
      ok(await E(p, "const m=q('.mi');return m.scrollWidth<=m.clientWidth+1&&![...m.querySelectorAll('.pr5>*,.md5b *')].some(e=>e.scrollWidth>e.clientWidth+1)"), 'nada cortado na tabela'); }),
    // o contorno do Ler e Ouvir passa a cada entrada até a pessoa ler ou ouvir (regra antiga); o do Benjamin, uma vez por dia
    () => caso('contorno', G, Object.assign({}, TRES, { calmo: 0, espera: 1 }), async p => {
      const olha = async () => { const v = new Set(); for (let i = 0; i < 60; i++) { (await E(p, "return [...r.querySelectorAll('.luz9')].filter(e=>+e.style.opacity).map(e=>e.closest('#mais5')?'mesa':'motivo')")).forEach(x => v.add(x)); if (v.size > 1) break; await p.waitForTimeout(200); } return [...v].sort().join(); };
      ok(await olha() === 'mesa,motivo', 'primeiro acesso do dia: contorno no Ler e Ouvir e no Benjamin'); await p.waitForTimeout(3000); await p.reload(); await p.waitForFunction(() => document.querySelector('#ag5')); ok(await olha() === 'motivo', 'segunda vez no mesmo dia: o Benjamin não repete'); }),
    ...[[320, 568], [375, 667], [390, 844], [440, 956]].flatMap(t => [['três partes', TRES], ['valor enorme', { conta: { valor: 2500000, compras: [Object.assign({}, PARTES[0], { usd: 1250000, rs: 7412500, iof: 250000 })] }, alertas: [5.611] }], ['só acompanha', { alertas: [5.611] }]].map(([n, o]) => () => caso(n + ' em ' + t.join('x'), t, Object.assign({ analise: LONGO }, o), async p => {
      await avisosLigados(p); const m = await E(p, "const f=Math.max(...['#mot','#prx','#vdo'].map(s=>q(s)).filter(e=>e.offsetHeight).map(e=>e.getBoundingClientRect().bottom));return{pe:Math.round(q('.rod5 .inf9').getBoundingClientRect().top-f),largo:[...r.querySelectorAll('.kq5 button,.kq5 span,#hf,#kt5,.zl,.zv,.zr')].filter(e=>e.offsetHeight&&e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.id).join()}");
      ok(m.pe >= 0 && !m.largo, n + ' em ' + t.join('x') + ': tudo cabe (' + m.pe + ') ' + m.largo); }))),
    // Duo fechado: a barra fica em pé, na lateral, e a Mesa continua nela
    () => caso('Duo', [466, 678], TRES, async p => { await mesa(p); ok(/Falar com a Mesa/.test(await folha(p)), 'no iPhone Duo fechado o botão da Mesa abre os atalhos'); }),
  ];
  for (let i = 0; i < casos.length; i += 3) await Promise.all(casos.slice(i, i + 3).map(f => f())); await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
