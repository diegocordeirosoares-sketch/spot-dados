// 28/12/2026 (Diego): o azul dele (#152036) escurece até o preto em TODAS as abas ("senão a cor muda quando a pessoa troca de aba"),
// o quadro do valor se separa pelo tom, sem fio (30/12), quem só acompanha vê as bandeiras dos EUA e do Brasil,
// e a viagem mostra o embarque do aeroporto, não mais a sanfona do avião.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-degrade.js
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
// a cor pintada de verdade: um ponto da foto da tela, na beirada, onde só existe o fundo
const pontos = async (p, b, w, ys) => { const f = (await p.screenshot()).toString('base64'), q = await b.newPage(); const r = await q.evaluate(async ([f, w, ys]) => { const i = new Image(); i.src = 'data:image/png;base64,' + f; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const k = i.width / w; return ys.map(y => [...x.getImageData(Math.round(3 * k), Math.round(y * k), 1, 1).data].slice(0, 3)); }, [f, w, ys]); await q.close(); return r; };
const perto = (a, b, t = 3) => a.every((v, i) => Math.abs(v - b[i]) <= t);
const quadro = p => p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, z = getComputedStyle(r.querySelector('#hoje')), f = r.querySelector('#foto'), g = getComputedStyle(f); return { fundo: z.backgroundImage + z.backgroundColor, sombra: z.boxShadow, foto: g.backgroundImage, ve: g.display !== 'none' && f.getBoundingClientRect().width > 100, alto: getComputedStyle(document.documentElement).getPropertyValue('--ceu-app') }; });
(async () => {
  const b = await chromium.launch(), T = [[393, 759], [375, 647]];
  await Promise.all(T.map(async ([w, h]) => {
    const { p, ctx } = await abrir(b, [w, h], { conta: true, alertas: [5.6], calmo: 1 }), onde = ' ' + w + 'x' + h, cores = [];
    for (const [i, n] of [[0, 'Agora'], [1, 'Notícias'], [2, 'Agenda'], [3, 'Plano']]) {
      if (i) { await p.evaluate(i => document.querySelector('#ag5').shadowRoot.querySelectorAll('nav button:not(.mais5)')[i].click(), i); await p.waitForTimeout(900); }
      const c = await pontos(p, b, w, [1, Math.round(h * .38), h - 3]); cores.push(c);
      ok(perto(c[0], [21, 32, 54]) && perto(c[2], [0, 0, 0]), n + onde + ': do azul do Diego ao preto ' + JSON.stringify(c));
      ok(c.every((x, k) => perto(x, cores[0][k], 4)), n + onde + ': mesmo fundo da Agora');
    }
    ok(!p.erros.length, 'sem erro' + onde + ' ' + p.erros.join(' | ')); await ctx.close();
  }).concat([
    (async () => { const { p, ctx } = await abrir(b, [393, 759], { conta: true, calmo: 1 }), q = await quadro(p); /* 30/12: acabamento aprovado pelo Diego, sem fio, luz nem sombra; o quadro do valor é o azul mais forte da tela */ok(/linear-gradient\(175deg, rgb\(38, 64, 111\), rgb\(27, 48, 88\)\)/.test(q.fundo), 'quadro do valor no azul forte ' + q.fundo); ok(q.sombra === 'none', 'quadro do valor sem fio nem sombra'); ok(/obj-aeroporto/.test(q.foto), 'viagem mostra o embarque do aeroporto'); await ctx.close(); })(),
    (async () => { const { p, ctx } = await abrir(b, [393, 759], { alertas: [5.6], calmo: 1 }), q = await quadro(p); ok(q.ve && /obj-bandeiras/.test(q.foto), 'quem só acompanha vê as bandeiras atrás do gráfico'); ok(await p.evaluate(() => fetch('imagens/agora/obj-bandeiras.jpg').then(r => r.ok)), 'a imagem das bandeiras existe'); await ctx.close(); })()
  ]));
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Degradê: tudo certo'); process.exit(falhas ? 1 : 0);
})();
