// 27/12/2026 (Diego): "com texto maior vai caber? Talvez se tirarmos o Hoje, Semana, Mês e Ano...". O período virou um botão no alto do gráfico.
// Confere o dia cheio (texto no limite, vídeo e recado da agenda), o botão com as quatro opções, e a bolsa sem cor em Cotações.
const { chromium } = require('playwright'), { abrir, periodo } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const R = (p, f) => p.evaluate(`(${f})(document.querySelector('#ag5').shadowRoot)`);
const LONGO = 'Inflação americana veio abaixo do esperado e o mercado passou a apostar em corte de juros nos EUA. O dólar perdeu força no mundo e aqui caiu junto, com entrada de exportadores.';
const VIDEO = { id: '20261205-114001', arquivo: 'videos/20261205-114001.mp4', url: null, titulo: 'É hora de comprar?', em: '2026-12-21T10:40:00-03:00', duracao: '1:40', capa: 'videos/capas/20261205-114001.jpg' };
const TODOS = { nome: 'Diego', calmo: 1, hora: '14:25', alertas: [5.611], analise: LONGO }, casos = [];
for (const T of [[440, 870], [402, 777], [375, 667]]) for (const v of [0, 1]) casos.push(async b => {
  const n = T.join('x') + (v ? ' com vídeo' : ''), { p, ctx } = await abrir(b, T, Object.assign({}, TODOS, v ? { videos: [VIDEO] } : {}));
  const x = await R(p, r => { const q = s => { const e = r.querySelector(s); return e && !e.hidden && e.offsetHeight ? e.getBoundingClientRect() : null; }, m = r.querySelector('#mot'), et = Math.min(...[...r.querySelectorAll('#dq *')].map(e => e.getBoundingClientRect().top).filter(y => y > 0)); return { txt: m.scrollHeight <= m.clientHeight + 1 && !m.style.webkitLineClamp, vdo: !!q('#vdo'), prx: !!q('#prx'), livre: q('#prx') ? et - q('#prx').bottom : -1, graf: q('#sog').height }; });
  ok(x.txt, n + ': "Por que mexeu?" inteiro, sem Ler tudo'); ok(x.prx && x.livre >= 4 && x.vdo === !!v, n + ': recado da agenda' + (v ? ' e vídeo' : '') + ' na tela, sem encostar nos quadros (' + Math.round(x.livre) + ')');
  if (!v) ok(x.graf >= { 440: 200, 402: 144, 375: 90 }[T[0]], n + ': sem vídeo o gráfico cresce (' + x.graf + ')'); ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
for (const T of [[402, 777], [375, 553], [320, 568]]) casos.push(async b => {
  const n = T.join('x'), { p, ctx } = await abrir(b, T, TODOS), W = T[0];
  ok(await R(p, r => !r.querySelector('#sos') && r.querySelector('#sob8').textContent === 'Hoje'), n + ': sem a fileira, o botão diz Hoje');
  for (const [i, nome] of ['Hoje', 'Semana', 'Mês', 'Ano'].entries()) {
    ok(await periodo(p, i), n + ': opção ' + nome); await p.waitForTimeout(150);
    const x = await R(p, r => { const l = [...r.querySelector('.so2').children].map(e => e.getBoundingClientRect()).filter(q => q.width); return { b: r.querySelector('#sob8').textContent, g: r.querySelector('#sog svg').getAttribute('aria-label'), menu: !!r.querySelector('.m3'), junto: l.some((q, i) => i && q.left < l[i - 1].right - 14 || q.height > 46), fim: Math.max(...l.map(q => q.right)), linhas: r.querySelector('#sot').getBoundingClientRect().height }; });
    ok(x.b === nome && x.g.startsWith(['Dólar hoje', 'Dólar na semana', 'Dólar no mês', 'Dólar no ano'][i]) && !x.menu, n + ': ' + nome + ' muda o botão e o gráfico, e a lista fecha'); ok(!x.junto && x.fim <= W && x.linhas < 40, n + ': alto do gráfico em uma linha em ' + nome);
  }
  const bt = p.locator('#sob8'), menu = () => R(p, r => { const m = r.querySelector('.mp8'); if (!m) return null; const q = m.getBoundingClientRect(); return { n: m.children.length, marc: m.querySelectorAll('[aria-checked=true]').length, dentro: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight, alt: m.firstChild.getBoundingClientRect().height, ab: r.querySelector('#sob8').getAttribute('aria-expanded') }; });
  await bt.tap(); await p.waitForTimeout(250); const m = await menu(); ok(m && m.n === 4 && m.marc === 1 && m.dentro && m.alt >= 44 && m.ab === 'true', n + ': tocar abre as quatro opções, dentro da tela ' + JSON.stringify(m));
  await bt.tap(); await p.waitForTimeout(150); ok(!await menu(), n + ': tocar de novo fecha'); await bt.tap(); await p.touchscreen.tap(W - 30, T[1] - 8); await p.waitForTimeout(150); ok(!await menu(), n + ': tocar fora fecha');
  await p.keyboard.press('Escape'); await bt.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150); ok(!!await menu(), n + ': abre pelo teclado'); await p.keyboard.press('Escape'); ok(!await menu(), n + ': Esc fecha');
  ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1, mexe: F => { for (const k in F) if (F[k] && Array.isArray(F[k].itens)) F[k].itens.forEach(i => { if (/ibov|ewz|nqf/.test(i.id)) i.variacaoPct = 1.2; if (i.id === 'dxy') i.variacaoPct = 0.6; }); } });
  const l = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#p-consulta .lin')].map(e => [e.querySelector('div b').textContent.replace('Destaque', ''), [...(e.querySelector('.v') || { classList: [] }).classList].join(' ')])));
  ok(['Ibovespa', 'EWZ', 'Nasdaq futuro'].every(k => /\beq\b/.test(l[k] || '')), 'Cotações: bolsa subindo sem cor ' + JSON.stringify(l)); ok(/\bup\b/.test(l.DXY) && /\b(up|dn)\b/.test(l['Dólar à vista']), 'Cotações: dólar e DXY seguem com cor'); await ctx.close();
});
(async () => { const b = await chromium.launch(); for (let i = 0; i < casos.length; i += 3) await Promise.all(casos.slice(i, i + 3).map(f => f(b).catch(e => ok(false, e.message.split('\n')[0])))); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Período no gráfico: tudo certo'); process.exit(falhas ? 1 : 0); })();
