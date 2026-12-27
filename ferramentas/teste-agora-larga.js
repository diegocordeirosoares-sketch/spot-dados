// 26/12/2026 (Diego aprovou as prévias de 25/12): a Agora nova no iPhone Duo (fechado e aberto), no iPad e no Mac.
// Confere a arrumação certa em cada tela, as quatro abas, que nada fica cortado nem em cima de nada, que as folhas abrem e
// guardam, e que girar ou abrir o aparelho troca a arrumação sem perder a aba.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-agora-larga.js     FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
const PASTA = process.env.FOTOS && process.env.FOTOS !== '1' ? process.env.FOTOS : '';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const TELAS = [['Duo fechado', 466, 678, 'duofora', true], ['Duo aberto em pé', 669, 951, 'duop', true], ['Duo aberto deitado', 951, 669, 'duol', true], ['iPad em pé', 834, 1210, 'ipadp', true], ['iPad mini em pé', 744, 1133, 'ipadp', true], ['iPad deitado', 1210, 834, 'ipadl', true], ['Mac', 1280, 800, 'mac', false],
  // 26/12/2026 (Diego: "em uma página aberta ele ficava quebrado"): o link aberto no computador, com a janela de qualquer tamanho
  ['janela cheia', 1920, 950, 'mac', false], ['janela de notebook', 1366, 620, 'mac', false], ['janela baixa', 1000, 430, 'mac', false], ['janela média', 960, 900, 'duol', false], ['meia tela', 800, 600, 'duol', false], ['janela pequena', 700, 500, 'duop', false], ['janela estreita', 620, 800, 'duop', false]];
const LONGO = 'O Fed disse que não tem pressa para cortar os juros nos EUA. O dólar ganhou força no mundo todo e aqui subiu junto. Pagar USD 10 mil ficou uns R$ 180 mais caro que ontem à tarde.';
const raiz = "const R = document.querySelector('#ag5').shadowRoot, L = R.querySelector('#larga'), T = L.hidden ? R.querySelector('.app') : L.shadowRoot;";
const vai = (p, i) => p.evaluate(`(() => { ${raiz} [...T.querySelectorAll('nav button')].filter(b => /^(Agora|Mesa|Agenda|Plano)$/.test(b.innerText.trim()))[${i}].click(); })()`).then(() => p.waitForTimeout(500));
const cortes = p => p.evaluate(`(() => { ${raiz} const out = [], W = innerWidth, visivel = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  if (L.hidden) return out;
  T.querySelectorAll('.tx *,.cv *,.pq *,.ft *,.li *,.le *,.dg *,nav *,.gh *,.sg *').forEach(e => { if (e.children.length || !e.textContent.trim() || !visivel(e)) return; const b = e.getBoundingClientRect(); if (b.right > W + 1 || b.left < -1) out.push('fora da tela: ' + e.textContent.slice(0, 24)); });
  const co = T.querySelector('.corpo'), cr = co.getBoundingClientRect(); if (co.scrollWidth > co.clientWidth + 1) out.push('a tela passa da largura: ' + co.scrollWidth + ' em ' + co.clientWidth);
  T.querySelectorAll('.corpo .cv,.corpo .lo,.corpo .sg,.corpo .le,.corpo .dg,.corpo .ft').forEach(e => { if (visivel(e) && e.getBoundingClientRect().right > cr.right + 1) out.push('quadro cortado na lateral: ' + e.className); });
  T.querySelectorAll('.cv .r>span:first-child').forEach(e => { if (visivel(e) && e.scrollWidth > e.clientWidth + 1) out.push('frase cortada no cartão: ' + e.textContent); });
  const h = T.querySelector('.pq h2'), lo = T.querySelector('.pq .lo'); if (h && lo && visivel(lo) && lo.getBoundingClientRect().left - h.getBoundingClientRect().right < 6) out.push('título encostado em Ler e Ouvir');
  T.querySelectorAll('.cv,.cv .r').forEach(c => { if (c.scrollWidth > c.clientWidth + 1) out.push('texto cortado no cartão: ' + c.innerText.slice(0, 40)); });
  const cx = ['.tx', '.gr', '.cv', '.pq', '.ft'].map(s => [s, T.querySelector(s)]).filter(x => x[1]).map(x => [x[0], x[1].getBoundingClientRect()]);
  cx.forEach((a, i) => cx.slice(i + 1).forEach(b => { const x = Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left), y = Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top); if (x > 2 && y > 2) out.push(a[0] + ' em cima de ' + b[0]); }));
  const g = T.querySelector('.gg'); if (g && (!g.querySelector('path') || g.clientHeight < 90)) out.push('gráfico vazio ou baixo: ' + g.clientHeight); return out; })()`);
(async () => {
  const b = await chromium.launch(), fila = TELAS.slice();
  const um = async () => { while (fila.length) { const [n, w, h, m, touch] = fila.shift(); try {
    for (const [q, o] of [['tudo marcado', { conta: { valor: 100000 }, alertas: [5.6], foto: 1, analise: LONGO }], ['só acompanha', { nome: 'Diego' }]]) {
      const { p, ctx } = await abrir(b, [w, h], Object.assign({ touch, calmo: 1, espera: 900 }, o));
      const cls = await p.evaluate(() => { const c = document.querySelector('#ag5'); return c.classList.contains('fora') ? 'duofora' : c.shadowRoot.querySelector('#larga').hidden ? 'iphone' : c.shadowRoot.querySelector('#larga').shadowRoot.querySelector('.T').className.replace('T ', ''); });
      ok(cls === m, `${n}, ${q}: arrumação ${cls}`);
      for (let i = 0; i < 4; i++) { await vai(p, i); const c = await cortes(p); const tx = await p.evaluate(`(() => { ${raiz} return L.hidden ? (${i} === 1 || ${i} === 2 ? document.querySelector('.pane:not([hidden])').innerText : R.querySelector('${i === 3 ? '#plano' : '.app'}').innerText) : ${i} === 3 ? R.querySelector('#plano').innerText : T.querySelector('.corpo').innerText; })()`);
        ok(!c.length && tx.trim().length > 40 && !/US\$|undefined|NaN|feche o câmbio/.test(m === 'duofora' && (i === 1 || i === 2) ? '' : tx), `${n}, ${q}: aba ${i + 1}` + (c.length ? ': ' + c.slice(0, 3).join('; ') : '')); if (PASTA) { fs.mkdirSync(PASTA, { recursive: true }); await p.screenshot({ path: path.join(PASTA, `${m}-${w}-${q === 'tudo marcado' ? 'a' : 'b'}${i + 1}.png`) }); } }
      if (q === 'tudo marcado' && m !== 'duofora') {
        await vai(p, 0); await p.evaluate(`(() => { ${raiz} T.querySelector('[data-a="valor"]').click(); })()`); await p.waitForTimeout(400);
        const f = await p.evaluate(`(() => { ${raiz} const x = R.querySelector('.mx'), r = x && x.getBoundingClientRect(); return x && getComputedStyle(R.querySelector('.app')).visibility !== 'hidden' && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })()`); ok(f, n + ': a folha do valor abre inteira na tela');
        await p.evaluate(`(() => { ${raiz} const e = R.querySelector('#vq0'); e.value = '30000'; e.dispatchEvent(new Event('input')); R.querySelector('#vq3').click(); })()`); await p.waitForTimeout(700);
        const v = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-vencs'))[0]), t = await p.evaluate(`(() => { ${raiz} return T.querySelector('.cv').innerText; })()`); ok(v.valor === 30000 && /USD 30\.000/.test(t), n + ': o valor novo fica guardado e aparece no cartão');
      }
      ok(!p.erros.length, `${n}, ${q}: sem erro ${p.erros.join('|')}`); await ctx.close();
    } } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); } } };
  const gira = async () => { const { p, ctx } = await abrir(b, [466, 678], { conta: true, calmo: 1 }); await vai(p, 3); for (const [w, h, m] of [[669, 951, 'duop'], [951, 669, 'duol'], [466, 678, ''], [402, 777, '']]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(600); const r = await p.evaluate(`(() => { ${raiz} return { m: L.hidden ? '' : T.querySelector('.T').className.replace('T ', ''), on: T.querySelector('nav .on').innerText.trim(), pl: /dias até a viagem/.test(R.querySelector('#plano').innerText) && R.querySelector('#plano').getClientRects().length > 0 }; })()`); ok(r.m === m && r.on === 'Plano' && r.pl, `abrir, girar e fechar o Duo (${w}x${h}) mantém o Plano aberto: ${JSON.stringify(r)}`); } ok(!p.erros.length, 'girar sem erro ' + p.erros.join('|')); await ctx.close(); };
  // Mês e Ano vêm da PTAX do ano, que chega depois da primeira pintura: aparecem quando ela chega e somem se ela não vier
  const periodos = async () => { for (const [n, t, sel, sem] of [['iPhone', [402, 777], '#sos button', 0], ['iPhone sem a PTAX', [402, 777], '#sos button', 1], ['iPad', [1210, 834], '[data-p]', 0], ['iPad sem a PTAX', [1210, 834], '[data-p]', 1]]) { const { p, ctx } = await abrir(b, t, { touch: true, semAno: sem, espera: 2500 }); const v = await p.evaluate(`(() => { ${raiz} return [...(L.hidden ? R : T).querySelectorAll('${sel}')].filter(e => e.getClientRects().length).map(e => e.textContent).join(' '); })()`); ok(v === (sem ? 'Hoje Semana' : 'Hoje Semana Mês Ano'), n + ': períodos do gráfico: ' + v); await ctx.close(); } };
  await Promise.all([um(), um(), periodos().catch(e => ok(false, 'períodos: ' + e.message.split('\n')[0])), gira().catch(e => ok(false, 'girar: ' + e.message.split('\n')[0]))]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Telas largas: tudo certo'); process.exit(falhas ? 1 : 0);
})();
