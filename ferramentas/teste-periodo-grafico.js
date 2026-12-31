// 27/12/2026 (Diego): "com texto maior vai caber? Talvez se tirarmos o Hoje, Semana, Mês e Ano...". O período virou um botão no alto do gráfico.
// 31/12 (layout claro): o recado da agenda virou a fala do $pot e o vídeo mora no botão Abertura; o texto continua inteiro e o gráfico grande.
// Confere o dia cheio (texto no limite, vídeo e recado da agenda), o botão com as quatro opções, e a bolsa sem cor em Cotações.
const { chromium } = require('playwright'), { abrir, aba, periodo } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const R = (p, f) => p.evaluate(`(${f})(document.querySelector('#ag5').shadowRoot)`);
const LONGO = 'Inflação americana veio abaixo do esperado e o mercado passou a apostar em corte de juros nos EUA. O dólar perdeu força no mundo e aqui caiu junto, com entrada de exportadores.';
const VIDEO = { id: '20261205-114001', arquivo: 'videos/20261205-114001.mp4', url: null, titulo: 'É hora de comprar?', em: '2026-12-21T10:40:00-03:00', duracao: '1:40', capa: 'videos/capas/20261205-114001.jpg' };
const TODOS = { nome: 'Diego', calmo: 1, hora: '14:25', alertas: [5.611], analise: LONGO }, casos = [];
for (const T of [[440, 870], [402, 777], [375, 667]]) for (const v of [0, 1]) casos.push(async b => {
  const n = T.join('x') + (v ? ' com vídeo' : ''), { p, ctx } = await abrir(b, T, Object.assign({}, TODOS, v ? { videos: [VIDEO] } : {}));
  const x = await R(p, r => { const t = r.querySelector('#ctx'), h = r.querySelector('#ch1'), leg = r.querySelector('.leg').getBoundingClientRect(), nav = r.querySelector('#nvc').getBoundingClientRect(), cl = r.querySelector('#cl'); return { txt: t.scrollHeight <= t.clientHeight + 1 && h.scrollHeight <= h.clientHeight + 1, livre: nav.top - leg.bottom, rola: cl.scrollHeight - cl.clientHeight, graf: r.querySelector('#cg').getBoundingClientRect().height }; });
  ok(x.txt, n + ': a manchete e o texto do dia inteiros, sem reticências'); ok(x.livre >= 4 && x.rola <= 1, n + ': tudo numa tela, sem encostar o aviso do pé na barra (' + Math.round(x.livre) + ')');
  ok(x.graf >= { 440: 200, 402: 144, 375: 90 }[T[0]], n + ': o gráfico fica com a altura que sobra (' + x.graf + ')');
  if (v) { await p.locator('#cxd').tap(); await p.waitForTimeout(900); await p.locator('.mx [data-o="v"]').tap(); await p.waitForTimeout(400); ok(await R(p, r => /É hora de comprar/.test(r.querySelector('.mx .mi').innerText) && r.querySelector('#ouv').offsetHeight > 100), n + ': o vídeo do dia abre pelo botão Abertura'); await p.keyboard.press('Escape'); }
  ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
for (const T of [[402, 777], [375, 553], [320, 568]]) casos.push(async b => {
  const n = T.join('x'), { p, ctx } = await abrir(b, T, TODOS), W = T[0];
  ok(await R(p, r => r.querySelector('#cpe').offsetWidth && r.querySelector('#cpe').textContent.trim() === 'Hoje'), n + ': sem a fileira, o botão diz Hoje');
  for (const [i, nome] of ['Hoje', 'Semana', 'Mês', 'Ano'].entries()) {
    ok(await periodo(p, i), n + ': opção ' + nome); await p.waitForTimeout(150);
    const x = await R(p, r => { const l = [...r.querySelector('.c-gr .c-tp').children].filter(e => e.id !== 'cbd').map(e => e.getBoundingClientRect()).filter(q => q.width); return { b: r.querySelector('#cpe').textContent.trim(), g: r.querySelector('#cg').getAttribute('aria-label'), menu: !!r.querySelector('.menc'), junto: l.some((q, i) => i && q.left < l[i - 1].right - 1 || q.height > 46), fim: Math.max(...l.map(q => q.right)) }; });
    ok(x.b === nome && x.g.startsWith(nome + ':') && !x.menu, n + ': ' + nome + ' muda o botão e o gráfico, e a lista fecha'); ok(!x.junto && x.fim <= W, n + ': alto do gráfico em uma linha em ' + nome);
  }
  const bt = p.locator('#cpe'), menu = () => R(p, r => { const m = r.querySelector('.menc'); if (!m) return null; const q = m.getBoundingClientRect(); return { n: m.querySelectorAll('[data-sp]').length, marc: m.querySelectorAll('[aria-checked=true]').length, dentro: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight, alt: m.firstChild.getBoundingClientRect().height, ab: r.querySelector('#cpe').getAttribute('aria-expanded') }; });
  await bt.tap(); await p.waitForTimeout(250); const m = await menu(); ok(m && m.n === 4 && m.marc === 1 && m.dentro && m.alt >= 44 && m.ab === 'true', n + ': tocar abre as quatro opções, dentro da tela ' + JSON.stringify(m));
  await bt.tap(); await p.waitForTimeout(150); ok(!await menu(), n + ': tocar de novo fecha'); await bt.tap(); await p.touchscreen.tap(W - 30, T[1] - 8); await p.waitForTimeout(150); ok(!await menu(), n + ': tocar fora fecha');
  await p.keyboard.press('Escape'); await bt.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(150); ok(!!await menu(), n + ': abre pelo teclado'); await p.keyboard.press('Escape'); ok(!await menu(), n + ': Esc fecha');
  ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1, mexe: F => { for (const k in F) if (F[k] && Array.isArray(F[k].itens)) F[k].itens.forEach(i => { if (/ibov|ewz|nqf/.test(i.id)) i.variacaoPct = 1.2; if (i.id === 'dxy') i.variacaoPct = 0.6; }); } });
  await aba(p, 'Mesa'); await p.locator('#cme').getByText('Cotações', { exact: true }).tap(); await p.waitForTimeout(1200); // 31/12: os nomes ficaram por extenso
  const l = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#p-consulta .n-li')].map(e => [e.querySelector('.n-t b').textContent, [...(e.querySelector('.n-v em') || { classList: [] }).classList].join(' ')])));
  ok(['Ibovespa', 'Brasil em Nova York', 'Tecnologia nos EUA'].every(k => /\beq\b/.test(l[k] || '')), 'Cotações: bolsa subindo sem cor ' + JSON.stringify(l)); ok(/\bup\b/.test(l['Dólar no mundo']) && /\b(up|dn)\b/.test(l['Dólar']), 'Cotações: dólar e DXY seguem com cor'); await ctx.close();
});
(async () => { const b = await chromium.launch(); for (let i = 0; i < casos.length; i += 3) await Promise.all(casos.slice(i, i + 3).map(f => f(b).catch(e => ok(false, e.message.split('\n')[0])))); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Período no gráfico: tudo certo'); process.exit(falhas ? 1 : 0); })();
