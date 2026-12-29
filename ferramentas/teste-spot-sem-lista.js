// 29/12/2026 (Diego, com foto do iPhone): "O mascote ainda está com opções". A lista antiga do $pot tinha sobrado em Notícias e na Agenda.
// Ele escolheu: tocar no $pot abre a notícia nova; sem novidade, ele fala uma frase curta; "Fazer a conta" vai para o botão Mesa.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-spot-sem-lista.js
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const F = { nome: 'Diego', conta: true, alertas: [5.6], hora: '14:42', calmo: 1 };
const aba = (p, i) => p.evaluate(i => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#nav button:not(.mais5)')][i].click(), i).then(() => p.waitForTimeout(1200));
const pontos = p => p.evaluate(() => document.querySelectorAll('#p-mesa .nv').length);
const ve = p => p.evaluate(() => ({ lista: !!document.querySelector('.sroda') || /Toque numa opção/.test(document.body.innerText), story: (document.querySelector('#ag3-st .st-topo,#ag3-st') || { innerText: '' }).innerText + (document.querySelector('#ag3-st') || { innerText: '' }).innerText, ouvir: !!document.querySelector('.ouvir'), frase: (document.querySelector('#sp-frase.on') || { textContent: '' }).textContent, cabe: (f => { if (!f) return true; const r = f.getBoundingClientRect(), s = document.querySelector('.sw').getBoundingClientRect(); return r.left >= 8 && r.right <= innerWidth - 8 && r.top >= 0 && r.bottom < innerHeight && (r.bottom <= s.top + 2 || r.top >= s.bottom - 2); })(document.querySelector('#sp-frase.on')) }));
// espera o $pot pousar antes de tocar, e a tela responder antes de olhar
const tocaSpot = async p => { const onde = () => p.evaluate(() => { const q = document.querySelector('.sw').getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2 + 8]; }); await p.waitForFunction(() => { const q = document.querySelector('.sw').getBoundingClientRect(); return q.width > 20 && q.x > 20; }, null, { timeout: 15000 }); let a = await onde(), c; for (let i = 0; i < 25; i++) { await p.waitForTimeout(150); c = await onde(); if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 1) break; a = c; }
  await p.mouse.click(...c); for (let i = 0; i < 25; i++) { await p.waitForTimeout(120); const v = await ve(p); if (v.lista || v.story || v.ouvir || v.frase) break; } await p.waitForTimeout(300); };
const fecha = p => p.evaluate(() => { const x = document.querySelector('#ag3-st .st-x') || document.querySelector('.ouvir .ou-x:not(.ou-env)'); if (x) x.click(); }).then(() => p.waitForTimeout(700));
(async () => {
  const b = await chromium.launch(), casos = [
    ...[[1, 'Notícias', [390, 844]], [2, 'Agenda', [390, 844]], [1, 'Notícias', [320, 568]]].map(([i, n, t]) => async () => {
      const { p, ctx } = await abrir(b, t, F); n += ' ' + t.join('x'); await aba(p, i); let antes = await pontos(p), v, passos = 0; ok(antes >= 3, n + ': há novidades para ver (' + antes + ')');
      for (; passos < antes + 2; passos++) { await tocaSpot(p); v = await ve(p); if (v.lista) break; if (!passos) ok(/12h26/.test(v.story), n + ': o primeiro toque abre a notícia mais nova'); if (v.frase) break; if (!v.story && !v.ouvir) break; await fecha(p); }
      ok(!v.lista, n + ': a lista de opções não abre mais'); ok(passos === antes && !await pontos(p) && v.frase, n + ': cada toque abre uma novidade, sem repetir, e no fim ele fala (' + passos + ' de ' + antes + ')');
      ok(v.frase.length < 75 && v.cabe && !/undefined|NaN/.test(v.frase), n + ': a frase cabe e não cobre o $pot: ' + v.frase); ok(!p.erros.length, n + ': sem erro ' + p.erros.join('|')); await ctx.close(); }),
    async () => { const { p, ctx } = await abrir(b, [390, 844], F), R = s => p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); e.click(); }, s); await R('#mais5 b'); await p.waitForTimeout(700);
      const t = await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('.mx').innerText); ok(/Fazer a conta\s+Quanto dá em reais, já com o IOF/.test(t), 'o botão Mesa tem Fazer a conta'); await R('.mx [data-k=co]'); await p.waitForTimeout(1200);
      const f = await p.evaluate(() => (document.querySelector('#folha.aberta') || { innerText: '' }).innerText); ok(/Quanto fica em reais/.test(f) && /IOF/.test(f), 'e ela abre a conta em reais com o IOF'); ok(!p.erros.length, 'Mesa: sem erro ' + p.erros.join('|')); await ctx.close(); }];
  await Promise.all(casos.map(f => f().catch(e => ok(false, e.message.split('\n')[0])))); await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
