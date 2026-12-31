// 28/12/2026 (Diego): o azul dele (#152036) escurece até o preto em TODAS as abas ("senão a cor muda quando a pessoa troca de aba"),
// o quadro do valor se separa pelo tom, sem fio (30/12), quem só acompanha vê as bandeiras dos EUA e do Brasil,
// e a viagem mostra o embarque do aeroporto, não mais a sanfona do avião.
// 31/12 (layout claro aprovado): no celular o alto é o marinho #0B1F3B e o resto o fundo claro #F6F1E6, iguais nas CINCO abas; o quadro continua
// separado pelo tom, as bandeiras vão no quadro do dólar e a foto do aeroporto mora no Plano. (A foto da notícia escurece o marinho em até 9 pontos.)
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-degrade.js
const { chromium } = require('playwright'), { abrir, aba } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
// a cor pintada de verdade: um ponto da foto da tela, na beirada, onde só existe o fundo
const pontos = async (p, b, w, ys) => { const f = (await p.screenshot()).toString('base64'), q = await b.newPage(); const r = await q.evaluate(async ([f, w, ys]) => { const i = new Image(); i.src = 'data:image/png;base64,' + f; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const k = i.width / w; return ys.map(y => [...x.getImageData(Math.round(3 * k), Math.round(y * k), 1, 1).data].slice(0, 3)); }, [f, w, ys]); await q.close(); return r; };
const perto = (a, b, t = 3) => a.every((v, i) => Math.abs(v - b[i]) <= t);
(async () => {
  const b = await chromium.launch(), T = [[393, 759], [375, 647]];
  await Promise.all(T.map(async ([w, h]) => {
    const { p, ctx } = await abrir(b, [w, h], { conta: true, alertas: [5.6], calmo: 1 }), onde = ' ' + w + 'x' + h, cores = [];
    for (const n of ['Agora', 'Notícias', 'Mesa', 'Agenda', 'Plano']) {
      await aba(p, n); const c = await pontos(p, b, w, [1, Math.round(h * .38), h - 3]); cores.push(c);
      ok(perto(c[0], [11, 31, 59], 10) && perto(c[2], [246, 241, 230]), n + onde + ': o marinho em cima e o fundo claro embaixo ' + JSON.stringify(c));
      ok([0, 2].every(k => perto(c[k], cores[0][k], k ? 0 : 10)), n + onde + ': as mesmas cores da Agora');
    }
    ok(!p.erros.length, 'sem erro' + onde + ' ' + p.erros.join(' | ')); await ctx.close();
  }).concat([
    ...[{ conta: true }, { alertas: [5.6] }].map(async o => { const { p, ctx } = await abrir(b, [393, 759], Object.assign({ calmo: 1 }, o)), n = o.conta ? 'com valor' : 'só acompanha', q = await p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, g = getComputedStyle(r.querySelector('#cgr')), f = [...r.querySelectorAll('#cbd svg')].map(e => e.getBoundingClientRect().width); return { fundo: g.backgroundColor, fio: g.borderTopWidth, atras: getComputedStyle(r.querySelector('.app')).backgroundColor, f }; });
      ok(q.fundo === 'rgb(255, 253, 248)' && q.fio === '0px' && q.atras === 'rgb(246, 241, 230)', n + ': o quadro do dólar se separa pelo tom, sem fio ' + JSON.stringify(q)); ok(q.f.length === 2 && q.f.every(x => x >= 18), n + ': vê as bandeiras dos EUA e do Brasil');
      if (o.conta) { await aba(p, 'Plano'); ok(await p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot; return [...r.querySelectorAll('#plano *')].some(e => e.offsetHeight > 100 && /obj-aeroporto/.test(getComputedStyle(e).backgroundImage)); }), 'viagem mostra o embarque do aeroporto, no Plano'); ok(await p.evaluate(() => fetch('imagens/agora/obj-aeroporto.jpg').then(r => r.ok)), 'a imagem do aeroporto existe'); } await ctx.close(); })
  ]));
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Degradê: tudo certo'); process.exit(falhas ? 1 : 0);
})();
