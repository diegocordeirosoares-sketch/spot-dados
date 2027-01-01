// 29/12/2026 (Diego: "na tela inicial não está aparecendo o aviso (1) ou 2 no mascote sobre atualizações"; "precisa dar mais vida ao mascote"):
// o número do $pot é a conta dos pontos azuis de Notícias, igual na Agora, no Plano e na tela larga; abrir uma coisa tira só ela; fechar e abrir o app não zera.
// E a vida dele: os gestos mexem o corpo, assentam no lugar, o desenho não perde peça e quem pede menos movimento vê ele parado.
// Uso: servidor em http://localhost:8765 e node ferramentas/teste-spot-vida.js
const { chromium } = require('playwright'), { abrir, aba, periodo } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const O = { nome: 'Diego', conta: true, alertas: [5.6], foto: 1, espera: 2500 };
// n = Agora, w = $pot de Notícias, pontos = pontos azuis de Notícias, l = tela larga
const le = p => p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, L = r.querySelector('#larga'), t = e => e && !e.hidden ? e.textContent : '';
  return { n: t(r.querySelector('#sp .n5')), plano: t(r.querySelector('.sp3 .n5')), w: t(document.querySelector('.spot-n')), l: L.shadowRoot ? t(L.shadowRoot.querySelector('.sp .n5')) : '', pontos: document.querySelectorAll('#p-mesa .nv').length }; });
const S = (p, f) => p.evaluate(`(()=>{const r=document.querySelector('#ag5').shadowRoot,q=s=>r.querySelector(s);${f}})()`);
const volta = async p => { await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ag5')); await p.waitForTimeout(2500); };
const guarda = (p, deixa) => p.evaluate(deixa => { const k = [...document.querySelectorAll('#p-mesa .nv')].map(e => { const x = e.closest('[data-mesa-item],[data-midia]') || e.closest('.pc-nt').querySelector('[data-mesa-item]') /* 31/12: a bolinha do destaque fica no quadro dele */; return x.dataset.mesaItem || 'md:' + x.dataset.midia; }); const ja = (JSON.parse(localStorage.getItem('spot-mesa-abertos')) || {}).k || []; localStorage.setItem('spot-mesa-abertos', JSON.stringify({ dia: '2026-12-21', k: ja.concat(k.slice(deixa)) })); }, deixa);
(async () => {
  const b = await chromium.launch();
  const numero = async () => {
    const { p, ctx } = await abrir(b, [402, 874], O); /* na abertura um item sai da lista quando o dado chega (7 vira 6): espera os dois números se acertarem, até 5 s; se não se acertarem, a conferência de baixo acusa */ for (let i = 0; i < 25; i++) { const z = await le(p); if (z.w === z.n && z.n === String(z.pontos)) break; await p.waitForTimeout(200); }
    let x = await le(p); const n0 = x.pontos;
    ok(n0 > 1 && x.n === String(n0) && x.w === x.n, `Agora: o número do $pot (${x.n}) é a conta dos pontos azuis de Notícias (${n0})`);
    await aba(p, 'Plano'); x = await le(p); ok(x.plano === String(n0), `Plano: o mesmo número (${x.plano})`); ok(await S(p, "return !!q('.sp3 [id$=antenna]').querySelector('path[stroke]').getBoundingClientRect().width&&!q('.sp3 .spot-antena-cot')"), 'Plano: o $pot tem o cifrão na antena'); await aba(p, 'Agora');
    const c = await S(p, "const a=q('#sp .n5').getBoundingClientRect(),z=q('#sp-visor')||q('#sp svg'),g=q('#cola b').getBoundingClientRect();return{l:a.left,r:a.right,pr:g.right,w:a.width,fs:parseFloat(getComputedStyle(q('#sp .n5')).fontSize)}");
    ok(c.w >= 16 && c.r <= 402 && c.l > c.pr, `o número tem tamanho para ler (${c.w}px) e não encosta no nome`);
    await p.locator('#cxd').click(); await p.waitForTimeout(900); await p.locator('#oul').click(); await p.waitForTimeout(1200); x = await le(p); ok(x.n === String(n0 - 1) && x.pontos === n0 - 1, `leu o texto da Abertura: sai só o que foi lido (${x.n})`);
    await volta(p); x = await le(p); ok(x.n === String(n0 - 1) && x.pontos === n0 - 1, `fechou e abriu de novo: o número não zera (${x.n}, ${x.pontos} pontos)`);
    await guarda(p, 2); await volta(p); await S(p, "q('#sp').click()"); await p.waitForTimeout(1500);
    let v = await p.evaluate(() => { const e = document.querySelector('#p-mesa .nv').getBoundingClientRect(); return e.width > 0 && e.top > 0 && e.bottom < innerHeight; }); ok(v, 'com 2 novidades, tocar no $pot leva a Notícias com a primeira à vista');
    await guarda(p, 1); await volta(p); await S(p, "q('#sp').click()"); await p.waitForTimeout(1500);
    v = await p.evaluate(() => { const s = document.querySelector('#ag3-st'); return !!s && s.innerText.trim().length > 20; }); ok(v, 'com 1 novidade, tocar no $pot abre ela direto');
    await p.keyboard.press('Escape'); await guarda(p, 0); await volta(p); x = await le(p); ok(x.n === '' && x.w === '' && !x.pontos, 'tudo aberto: sem número e sem ponto');
    ok(!p.erros.length, 'sem erro na página ' + p.erros); await ctx.close();
  };
  const larga = async () => { const { p, ctx } = await abrir(b, [1180, 820], O); for (let i = 0; i < 25; i++) { const z = await le(p); if (z.w === z.n && z.n === String(z.pontos)) break; await p.waitForTimeout(200); } const w = (await le(p)).w; await aba(p, 'Plano'); const x = Object.assign(await le(p), { w }); ok(x.n && x.n === String(x.pontos) && x.plano === x.n && x.w === x.n, `iPad: o mesmo número na Agora, no Plano e em Notícias (${x.n}, ${x.plano}, ${x.w})`); ok(!p.erros.length, 'iPad sem erro ' + p.erros); await ctx.close(); };
  const vida = async () => {
    const { p, ctx } = await abrir(b, [402, 874], O);
    const r = await p.evaluate(async () => { const pre = 'tv-', d = document.createElement('div'); d.style = 'position:fixed;left:150px;top:300px;width:100px;z-index:9'; const o = document.querySelector('#ag5').shadowRoot.querySelector('#sp svg'), id = o.querySelector('[id$="shell"]').id.slice(0, -5);
      document.body.append(d); d.append(o.cloneNode(true)); const s = d.firstChild; s.querySelectorAll('[id]').forEach(e => { e.id = e.id.replace(id, pre); }); [...s.querySelectorAll('g')].reverse().forEach(g => { if (!g.id && !g.attributes.length || g.getAttribute('transform') && !g.id && g.querySelector('[id$="eyes"]')) g.replaceWith(...g.childNodes); });
      const pecas = () => s.querySelectorAll('rect,path,circle,ellipse,text,line,polyline,polygon').length, antes = pecas(), V = SpotVida.ligar(s, pre), W = ms => new Promise(f => setTimeout(f, ms)), max = {};
      // 31/12: em máquina lenta o ponto alto do gesto cai entre duas medidas; aí o gesto é repetido. O tamanho exigido é o mesmo
      for (const g of ['chega', 'novidade', 'sobe', 'desce', 'toque', 'conta', 'feliz']) { let m = 0; for (let vez = 0; vez < 4 && m < 5; vez++) { V.gesto(g); for (let i = 0; i < 25; i++) { await W(30); const z = V.medidas(); m = Math.max(m, Math.abs(z.y), Math.abs(z.s) * 100, Math.abs(z.ey) * 20); } await W(500); } max[g] = Math.round(m); }
      V.para({ x: 200, y: 700 }, 900); await W(500); const baixo = V.medidas().ey; V.para({ x: 0, y: 340 }, 900); await W(500); const esq = V.medidas().ex; V.dorme(true); await W(2600); const f = V.medidas(); const fim = { y: Math.abs(f.y), r: Math.abs(f.r), ex: Math.abs(f.ex), ey: Math.abs(f.ey) }; V.fim(); return { antes, depois: pecas(), max, baixo, esq, fim }; });
    ok(r.antes === r.depois && r.antes > 10, `o desenho oficial não perde nem ganha peça (${r.antes})`);
    ok(Object.values(r.max).every(v => v >= 5), 'cada gesto mexe de verdade: ' + JSON.stringify(r.max));
    ok(r.baixo > .6 && r.esq < -.6, `olha para baixo (${r.baixo.toFixed(2)}) e para o lado (${r.esq.toFixed(2)}) de onde está a coisa`);
    ok(Object.values(r.fim).every(v => v < .1), 'depois do gesto ele volta ao lugar: ' + JSON.stringify(r.fim)); ok(!p.erros.length, 'gestos sem erro ' + p.erros); await ctx.close();
  };
  const calmo = async () => { const { p, ctx } = await abrir(b, [402, 874], { ...O, calmo: true }), a = await S(p, "return q('#sp svg').outerHTML"); await p.waitForTimeout(3500); ok(a === await S(p, "return q('#sp svg').outerHTML"), 'menos movimento ligado no iPhone: ele fica parado'); const x = await le(p); ok(x.n === String(x.pontos), 'e o número aparece igual'); await ctx.close(); };
  /* 31/12 (Diego: "o mascote na aba Agora está praticamente estático, a sombra está imperceptível"): num dia sem pregão ele também se mexe, e a sombra aparece no alto azul */
  const vivo = async () => {
    const { p, ctx } = await abrir(b, [402, 874], { real31: 1, espera: 2500 });
    const r = await p.evaluate(async () => { const s = document.querySelector('#ag5').shadowRoot.querySelector('#sp svg'), c = s.querySelector('[id$="shell"]'), o = s.querySelector('ellipse[filter]'), y = [], l = [], a = new Set(); for (let i = 0; i < 60; i++) { await new Promise(f => setTimeout(f, 100)); y.push(c.getBoundingClientRect().top); l.push(o.getBoundingClientRect().width); a.add(c.parentNode.getAttribute('transform')); }
      const v = z => Math.max(...z) - Math.min(...z); return { y: v(y), l: v(l) / Math.max(...l), gestos: a.size, op: +getComputedStyle(o).opacity, cor: o.getAttribute('fill') }; });
    ok(r.y >= 3 && r.y <= 16, `sem pregão: ele flutua de verdade, sem sair do lugar (${r.y.toFixed(1)} px)`); ok(r.l >= .12, `a sombra encolhe quando ele sobe (${Math.round(r.l * 100)}%)`); ok(r.gestos > 3, 'sem pregão: também balança e olha em volta'); ok(r.cor === '#000' && r.op >= .3, `a sombra é escura para aparecer no azul (${r.op.toFixed(2)})`); ok(!p.erros.length, 'sem erro ' + p.erros); await ctx.close();
  };
  /* 31/12 (Diego: "quero que ele se movimente na aba também e nas outras abas"): o mesmo movimento nas cinco abas, e um pulinho ao chegar em cada uma */
  const abas = async () => {
    const { p, ctx } = await abrir(b, [402, 874], { real31: 1, conta: true, espera: 2000 });
    for (const a of ['Notícias', 'Mesa', 'Agenda', 'Plano', 'Agora']) {
      await aba(p, a, 60);
      const r = await p.evaluate(async a => { const R = document.querySelector('#ag5').shadowRoot, s = a === 'Plano' ? R.querySelector('#sp3 svg') : /Not|Agenda/.test(a) ? document.querySelector('.sw-botao svg') : R.querySelector('#sp svg'), c = s.querySelector('[id$="shell"]'), $ = s.querySelector('[id$="antenna"] path[stroke]'), y = [], x = [], topo = [], g = new Set(); for (let i = 0; i < 45; i++) { await new Promise(f => setTimeout(f, 80)); const q = c.getBoundingClientRect(); if (i > 8) { y.push(q.top); } /* os primeiros quadros podem ser ele voltando de outra aba */ if ($) topo.push($.getBoundingClientRect().top); g.add(c.parentNode.getAttribute('transform')); }
        // o passeio de lado leva 10 s para ir e voltar: anda com o relógio dele em vez de esperar uma volta inteira
        const A = c.parentNode.getAnimations()[0]; if (A) { const t0 = A.currentTime; A.pause(); for (let i = 0; i < 12; i++) { A.currentTime = i * 850; x.push(c.getBoundingClientRect().left); } A.currentTime = t0; A.play(); } else x.push(0);
        const v = z => Math.max(...z) - Math.min(...z); return { vida: s.classList.contains('vida'), y: v(y), x: v(x), g: g.size, larg: s.getBoundingClientRect().width, topo: topo.length ? Math.min(...topo) : 9 }; }, a);
      ok(r.topo >= -3, `${a}: o cifrão não sai pelo alto da tela (${r.topo.toFixed(1)} px)`);
      ok(r.vida && r.larg > 40 && r.y >= 3 && r.y <= 20 && r.x >= 4 && r.x <= 18 && r.g > 4, `${a}: o $pot chega, flutua e balança (${r.y.toFixed(1)} px, ${r.x.toFixed(1)} de lado, ${r.g} posições)`);
    }
    ok(!p.erros.length, 'abas sem erro ' + p.erros); await ctx.close();
  };
  /* 31/12 (Diego: "fazer o que já está fazendo no app da loja"): em Notícias ele desce até a primeira notícia que a pessoa não abriu; lida, passa à próxima; lidas todas, volta para o alto */
  const guia = async () => {
    const { p, ctx } = await abrir(b, [402, 874], O); await p.waitForTimeout(2000); await aba(p, 'Notícias', 1800);
    const onde = () => p.evaluate(() => { const s = document.querySelector('.sw'), q = s.querySelector('[id$="shell"]').getBoundingClientRect(), l = [...document.querySelectorAll('#p-mesa .n-nv')], y = q.top + q.height / 2, i = l.findIndex(e => { const r = e.getBoundingClientRect(); return y > r.top && y < r.bottom; }), rg = document.createRange(); let cobre = 0;
      const w = document.createTreeWalker(document.querySelector('#p-mesa'), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) cobre++; }
      return { guia: s.classList.contains('guia'), i, item: i < 0 ? '' : l[i].dataset.mesaItem, cobre, alto: document.body.classList.contains('spot-alto'), y: Math.round(y) }; });
    ok(!(await p.$('.ag3-balao')), 'o balão do gráfico não vem junto para Notícias'); const a = await onde(); ok(a.guia && a.i === 0 && !a.cobre, `Notícias: o $pot desce até a primeira que você não abriu, sem cobrir texto (linha ${a.i + 1}, ${a.cobre} coberto)`);
    await p.click(`#p-mesa [data-mesa-item="${a.item}"]`); await p.waitForTimeout(1200); await p.keyboard.press('Escape'); await p.waitForTimeout(1800);
    const z = await onde(); ok(z.guia && z.item && z.item !== a.item && !z.cobre, `lida, ele passa à próxima (${a.y} para ${z.y})`);
    await guarda(p, 0); await volta(p); await aba(p, 'Notícias', 1500); const f = await onde(); ok(!f.guia && f.alto, 'lidas todas, ele volta para o alto'); ok(!p.erros.length, 'guia sem erro ' + p.erros); await ctx.close();
  };
  /* 01/01 (Diego: "às vezes fica olhando para a direita onde não tem nada"): no canto da tela ele só olha para dentro dela, com o mercado fechado e aberto.
   * E a fala do gráfico diz o que a pessoa ganha ao arrastar, com a palavra certa para o período */
  const olhar = async () => {
    await Promise.all([['mercado fechado', { real31: 1, conta: true }], ['mercado aberto', { conta: true }]].map(async ([n, o]) => {
      const { p, ctx } = await abrir(b, [402, 874], { ...o, espera: 300 });
      const r = await p.evaluate(async () => { const R = document.querySelector('#ag5').shadowRoot, s = R.querySelector('#sp svg'), g = s.querySelector('[id$="eyes"]').parentNode, x = [], y = []; for (let i = 0; i < 300; i++) { await new Promise(f => setTimeout(f, 80)); const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute('transform')); x.push(+m[1]); y.push(+m[2] - 186); } return { dir: Math.max(...x), esq: Math.min(...x), baixo: Math.max(...y) }; });
      ok(r.dir < 3, `${n}: no canto direito, ele não olha para fora da tela (${r.dir.toFixed(1)})`); ok(r.esq < -8 && r.baixo > 2, `${n}: e continua olhando para dentro (${r.esq.toFixed(1)}, ${r.baixo.toFixed(1)})`); ok(!p.erros.length, n + ': sem erro ' + p.erros); await ctx.close();
    }));
  };
  const convite = async () => {
    await Promise.all([[402, 874], [375, 667], [320, 568]].map(async t => {
      const { p, ctx } = await abrir(b, t, { conta: true, alertas: [5.6], nome: 'Maria Fernanda', calmo: 1 }); await guarda(p, 0); await volta(p); await S(p, "const e=document.createElement('style');e.textContent='.falac{letter-spacing:.2px!important}';r.append(e)"); // no GitHub a letra sai mais larga
      for (const [i, q] of [[0, 'hora'], [2, 'dia']]) { await periodo(p, i); let f = null; for (let k = 0; k < 9 && !f; k++) { await S(p, "q('#sp').click()"); await p.waitForTimeout(150); f = await S(p, "const f=q('#cfala'),b=f.getBoundingClientRect(),n=q('#cola').getBoundingClientRect(),g=document.createRange();g.selectNodeContents(f);return/^Arraste/.test(f.textContent)?{t:f.textContent,ok:(!n.width||b.left>=n.right-1)&&b.right<=innerWidth&&[...g.getClientRects()].every(r=>r.left>=b.left&&r.right<=b.right&&r.top>=b.top&&r.bottom<=b.bottom),l:new Set([...g.getClientRects()].map(r=>Math.round(r.top))).size}:null"); }
        ok(f && f.t === 'Arraste o dedo no gráfico e veja o preço de cada ' + q && f.ok && f.l <= 2, `${t.join('x')}: a fala do gráfico está completa e cabe em duas linhas: ${JSON.stringify(f)}`); }
      await ctx.close();
    }));
  };
  const CASOS = { numero, larga, vida, calmo, vivo, abas, guia, olhar, convite }, so = process.argv[2]; // node teste-spot-vida.js olhar,convite roda só esses
  if (so) await Promise.all(so.split(',').map(k => CASOS[k]())); else { await Promise.all([numero(), larga(), vida(), calmo()]); await Promise.all([vivo(), abas(), guia()]); await Promise.all([olhar(), convite()]); } await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'TUDO CERTO'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
