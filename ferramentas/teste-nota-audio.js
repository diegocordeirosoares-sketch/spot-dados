// 01/01/2027 (Diego, gravação do iPhone): aberto por Notícias, o áudio tocava, mas a nota, a linha e o tempo ficavam parados em 0:00.
// O "tocou" mexia na tela antiga do áudio, e ela cancelava o desenho da folha, porque as duas guardavam o relógio no mesmo lugar.
// Aqui o áudio anda no relógio da página e é aberto pelos dois caminhos: Notícias e o botão da barra.
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const S = (p, f) => p.evaluate(`(${f})(document.querySelector('#ag5').shadowRoot)`), F = { nome: 'Diego', hora: '20:30', real31: 1 };
const relogio = p => p.evaluate(() => { const P = HTMLMediaElement.prototype, E = new WeakMap(), d = e => E.get(e) || (E.set(e, { on: 0, t: 0, z: 0 }), E.get(e)), t = e => { const s = d(e); return s.t + (s.on ? (Date.now() - s.z) / 1000 : 0); };
  Object.defineProperty(P, 'paused', { get() { return !d(this).on; } }); Object.defineProperty(P, 'currentTime', { get() { return t(this); }, set(v) { const s = d(this); s.t = v; s.z = Date.now(); } });
  P.play = function () { const s = d(this); s.on = 1; s.z = Date.now(); const e = this; queueMicrotask(() => e.dispatchEvent(new Event('play'))); clearInterval(s.i); s.i = setInterval(() => window.__sem || e.dispatchEvent(new Event('timeupdate')), 250); return Promise.resolve(); };
  P.pause = function () { const s = d(this); s.t = t(this); s.on = 0; clearInterval(s.i); queueMicrotask(() => this.dispatchEvent(new Event('pause'))); }; });
const lugar = p => S(p, r => { const o = r.querySelector('#ouo'); if (!o || !o.querySelector('image')) return { x: -1, t: '', b: '' }; const q = o.getBoundingClientRect(), i = o.querySelector('image').getBoundingClientRect(); return { x: (i.x + i.width / 2 - q.x) / q.width * 100, t: r.querySelector('#ou0').textContent, b: r.querySelector('#oup').getAttribute('aria-label') }; });
const abre = { async Notícias(p) { await S(p, r => r.querySelectorAll('.tb button,.tb [data-aba]')[1].click()); await p.waitForTimeout(900); await p.evaluate(() => [...document.querySelectorAll('#p-mesa .n-md[data-midia^="au-"]')].find(e => e.getClientRects().length).click()); },
  async 'o botão da barra'(p) { await S(p, r => r.querySelector('#cxd').click()); await p.waitForTimeout(1200); await S(p, r => { const e = r.querySelector('#exu'); if (e) e.click(); }); await p.waitForTimeout(900); if ((await lugar(p)).b === 'Tocar') await S(p, r => r.querySelector('#oup').click()); } };
const casos = [];
// sem = sem os avisos de tempo do aparelho (só o desenho); parado = a tela não desenha sozinha (economia de bateria) e vale o aviso de tempo
for (const de of Object.keys(abre)) for (const m of ['', 'calmo', 'sem', 'parado']) casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 874], { ...F, calmo: m === 'calmo' ? 1 : 0 }), n = de + (m ? ' (' + m + ')' : '');
  await relogio(p); if (m === 'sem') await p.evaluate(() => { window.__sem = 1; }); await abre[de](p); await p.waitForTimeout(1500);
  if (m === 'parado') await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); await p.waitForTimeout(300);
  const a = await lugar(p); await p.waitForTimeout(3200); const c = await lugar(p);
  ok(a.b === 'Pausar' && a.x >= 0 && c.x > a.x + 1 && a.x < 6 && c.t !== a.t && c.t !== '0:00', n + ': tocando, a nota e o tempo andam, de ' + a.x.toFixed(1) + '% (' + a.t + ') a ' + c.x.toFixed(1) + '% (' + c.t + ')');
  await S(p, r => r.querySelector('#oup').click()); await p.waitForTimeout(500); const d = await lugar(p); await p.waitForTimeout(900); const e = await lugar(p);
  ok(e.b === 'Tocar' && d.x === e.x, n + ': em pausa, a nota para'); ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
(async () => { const b = await chromium.launch(), um = async () => { while (casos.length) try { await casos.shift()(b); } catch (e) { ok(false, e.message.split('\n')[0]); } }; await Promise.all([um(), um(), um()]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Nota do áudio: tudo certo'); process.exit(falhas ? 1 : 0); })();
