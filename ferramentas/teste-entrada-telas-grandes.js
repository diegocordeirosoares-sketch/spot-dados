// 01/01/2027 (aprovada pelo Diego no cartão): a primeira vez no layout novo também no Duo, no iPad, no Mac e na janela do computador.
// Em 13 tamanhos faz os três toques de verdade e confere: nada sai da tela nem fica em cima de outro, os botões aparecem, o alto marinho
// vai de ponta a ponta, o preço e o lado ficam guardados e a Agora abre no layout novo. Também gira no meio e confere o visual anterior.
// Uso: APP=http://localhost:8765/app-previa/ node ferramentas/teste-entrada-telas-grandes.js     FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
const PASTA = process.env.FOTOS && process.env.FOTOS !== '1' ? process.env.FOTOS : ''; if (PASTA) fs.mkdirSync(PASTA, { recursive: true });
let falhas = 0; const ok = (c, m, x) => { console.log((c ? 'ok    ' : 'FALHA ') + m + (c || x == null ? '' : ' ' + JSON.stringify(x))); if (!c) falhas++; };
const TELAS = [['Duo aberto em pé', 669, 951, 1], ['Duo aberto deitado', 951, 669, 1], ['iPad em pé', 834, 1210, 1], ['iPad mini em pé', 744, 1133, 1], ['iPad deitado', 1210, 834, 1], ['iPad grande em pé', 1032, 1376, 1], ['Mac', 1280, 800, 0],
  ['janela cheia', 1920, 950, 0], ['janela de notebook', 1366, 620, 0], ['janela baixa', 1000, 430, 0], ['meia tela', 800, 600, 0], ['janela pequena', 700, 500, 0], ['janela estreita', 620, 800, 0]];
const medida = () => {
  const o = document.querySelector('.e4'), W = innerWidth, H = innerHeight, out = []; if (!o) return ['a entrada nova não está na tela'];
  const ve = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('svg,[aria-hidden=true]');
  const M = o.querySelector('.e4-meio'), pe = o.querySelector('.e4-pe').getBoundingClientRect(), g = o.querySelector('.e4-gv'), sv = g.querySelector('svg').getBoundingClientRect();
  if (getComputedStyle(o).backgroundColor !== 'rgb(246, 241, 230)') out.push('o fundo não é o claro');
  if (g.getBoundingClientRect().width < W - 1 || sv.right < W - 1) out.push('o alto marinho não vai até a borda');
  if (pe.bottom > H + 1) out.push('os botões do pé saem da tela');
  if (o.scrollWidth > W + 1) out.push('a tela passa da largura');
  const rola = M.scrollHeight - M.clientHeight; if (rola > 2 && !/auto|scroll/.test(getComputedStyle(M).overflowY)) out.push('o miolo corta e não rola: ' + rola); if (rola > 2 && H >= 660) out.push('rola sem precisar: ' + rola);
  [...o.querySelectorAll('button,h1,h2,p,small,b')].filter(ve).forEach(e => { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > W + 1) out.push('fora da tela: ' + e.textContent.slice(0, 24)); if (e.tagName === 'BUTTON' && r.height < 44) out.push('botão pequeno: ' + e.textContent.slice(0, 24)); });
  const q = [...o.querySelectorAll('button,h1,.e4-h p')].filter(ve).map(e => [e.textContent.trim().slice(0, 20), e.getBoundingClientRect(), M.contains(e)]);
  q.forEach((a, i) => q.slice(i + 1).forEach(b => { if (rola > 2 && a[2] !== b[2]) return; if (Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left) > 2 && Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top) > 2) out.push('um em cima do outro: ' + a[0] + ' e ' + b[0]); }));
  return out;
};
const toca = async (p, s, touch) => { const l = p.locator(s).first(); await l.waitFor(); await (touch ? l.tap() : l.click()); await p.waitForTimeout(900); };
const guarda = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
const um = async (b, [nome, w, h, touch], i) => {
  const { p, ctx } = await abrir(b, [w, h], { novo: 1, calmo: 1, touch: !!touch, espera: 900 }), rec = i % 2, foto = n => PASTA && p.screenshot({ path: path.join(PASTA, nome.replace(/ /g, '-') + '-' + n + '.png') });
  await p.waitForSelector('.e4 [data-rec]', { timeout: 15000 }); let m = await p.evaluate(medida); await foto(1); ok(!m.length, nome + ': o primeiro toque cabe e vai de ponta a ponta', m);
  await toca(p, `.e4 [data-rec="${rec}"]`, touch); m = await p.evaluate(medida); await foto(2); ok(!m.length, nome + ': o preço do alerta cabe', m);
  const al = await p.$eval('.e4 [data-al].on', e => +e.dataset.al); await toca(p, '.e4 [data-al-ok]', touch);
  for (let k = 0; k < 4 && await p.$('.e4'); k++) { for (const s of ['.e4 [data-al-nao]', '.e4 [data-cv-nao]']) if (await p.$(s)) { await toca(p, s, touch); break; } await p.waitForTimeout(500); }
  const pf = await guarda(p, 'spot-perfil') || {}, as = await guarda(p, 'spot-alertas') || [];
  ok(!await p.$('.e4') && pf.lado === (rec ? 'recebe' : 'paga') && as.length === 1 && as[0].valor === al && as[0].dir === (rec ? 'acima' : 'abaixo'), nome + ': o lado e o alerta ficam guardados', [pf, as, al]);
  ok(await p.evaluate(() => ['claro', 'lg'].every(c => document.documentElement.classList.contains(c)) && !document.documentElement.classList.contains('espera')) && !p.erros.length, nome + ': a Agora abre no layout novo, sem erro', p.erros); await ctx.close();
};
(async () => {
  const b = await chromium.launch(), fila = TELAS.map((t, i) => () => um(b, t, i));
  fila.push(async () => { // girar no meio não perde o passo nem corta o alto
    const { p, ctx } = await abrir(b, [834, 1210], { novo: 1, calmo: 1, touch: true, espera: 900 }); await toca(p, '.e4 [data-rec="0"]', 1); const a = await p.$eval('.e4 [data-al].on', e => e.dataset.al); await p.setViewportSize({ width: 1210, height: 834 }); await p.waitForTimeout(900);
    const m = await p.evaluate(medida); ok(!m.length && a === await p.$eval('.e4 [data-al].on', e => e.dataset.al), 'girar o iPad no meio: segue no mesmo passo, inteiro na tela', m); await ctx.close();
  }, async () => { // o visual anterior segue inteiro com a chave
    const { p, ctx } = await abrir(b, [1280, 800], { novo: 1, calmo: 1, ls: { 'spot-visual': 'azul' }, espera: 900 }); ok(!await p.$('.e4') && !!await p.$('.e3'), 'com spot-visual azul, a entrada anterior'); await ctx.close();
  });
  await Promise.all([0, 1, 2].map(async () => { while (fila.length) await fila.shift()().catch(e => ok(false, 'um caso não terminou', e.message.slice(0, 300))); }));
  await b.close(); console.log(falhas ? falhas + ' falhas' : 'Entrada nas telas grandes: tudo certo'); process.exit(falhas ? 1 : 0);
})();
