// 17/12 tarde (Diego, build 186): na aba Mesa o primeiro item dos "Fatos do dia" aparece inteiro sem rolar, na altura do
// iPhone dele (402 x 777). O cartão grande do topo não sobra vazio: a faixa tem a altura do cartão que está na tela,
// em qualquer cartão que a pessoa deslizar, e nenhum cartão fica cortado. Dados reais do dia 17/12 (fixtures).
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FX = n => fs.readFileSync(path.join(__dirname, 'fixtures', n));
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 777 }, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: FX('hoje-mesa-2026-12-17.json') }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: FX('diego-mesa-2026-12-17.json') }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-17T15:10:00-03:00').getTime() });
  await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 })); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.clock.runFor(4000); await p.waitForTimeout(200); }
  await p.click('#t-mesa'); await p.waitForTimeout(1200);
  const n = await p.evaluate(() => document.querySelectorAll('#p-mesa .mesa-cards > .mc').length);
  ok(n >= 3, 'a Mesa do dia tem vários cartões no topo (' + n + ')');
  for (let k = 0; k < n; k++) {
    if (k) { await p.evaluate(k => { const m = document.querySelector('#p-mesa .mesa-cards'); m.scrollLeft = m.children[k].offsetLeft - m.children[0].offsetLeft; }, k); await p.waitForTimeout(900); }
    const m = await p.evaluate(k => { const r = e => e.getBoundingClientRect(), mc = document.querySelector('#p-mesa .mesa-cards'), c = mc.children[k];
      const filhos = [...c.children].filter(x => !x.classList.contains('mc-foto') && !x.classList.contains('mc-env') && r(x).height > 0);
      const fim = Math.max(...filhos.map(x => r(x).bottom));
      const li = document.querySelector('#p-mesa .mesa-lista > *'), txt = li && [...li.querySelectorAll('*')].filter(x => !x.children.length && x.textContent.trim() && r(x).height > 0);
      const doca = document.querySelector('.tabs-wrap.doca .tabbar') || document.querySelector('.tabbar');
      return { faixa: r(mc).height, cartao: r(c).height, cb: r(c).bottom, fb: r(mc).bottom, sobra: r(c).bottom - fim, liFim: txt && txt.length ? Math.max(...txt.map(x => r(x).bottom)) : null, doca: r(doca).top, titulo: (c.querySelector('.mc-cab b') || {}).textContent }; }, k);
    const nome = 'cartão ' + (k + 1) + ' (' + (m.titulo || '').slice(0, 30) + ')';
    ok(m.cb <= m.fb + 1, nome + ': inteiro, sem corte embaixo');
    ok(m.faixa - m.cartao <= 8, nome + ': faixa na altura do cartão (sobra ' + Math.round(m.faixa - m.cartao) + ' px, até 8)');
    ok(m.sobra <= 24, nome + ': sem vazio dentro do cartão (' + Math.round(m.sobra) + ' px, até 24)');
    ok(m.liFim != null && m.liFim <= m.doca - 2, nome + ': 1º dos Fatos do dia inteiro acima da barra sem rolar (fim ' + Math.round(m.liFim) + ', barra ' + Math.round(m.doca) + ')');
  }
  // 17/12 (Diego, TestFlight): o deslize parava no meio e pedia outro movimento. A altura da faixa não muda durante o
  // deslize (no iPhone isso trava o encaixe); só depois que ele termina. Cada cartão encaixa sozinho (snap-stop).
  await p.evaluate(() => { const m = document.querySelector('#p-mesa .mesa-cards'); m.style.scrollBehavior = 'auto'; m.scrollLeft = 0; }); await p.waitForTimeout(800);
  const desl = await p.evaluate(async () => { const m = document.querySelector('#p-mesa .mesa-cards'), alvo = m.children[1].offsetLeft - m.children[0].offsetLeft, h0 = m.style.height, alts = [], snap0 = m.style.scrollSnapType; m.style.scrollSnapType = 'none'; // dedo arrastando: o navegador só encaixa ao soltar
    for (let i = 1; i <= 10; i++) { m.scrollLeft = alvo * i / 10; await new Promise(r => setTimeout(r, 30)); alts.push(m.style.height); }
    m.style.scrollSnapType = snap0; m.scrollLeft = alvo; m.dispatchEvent(new Event('touchend')); await new Promise(r => setTimeout(r, 500)); return { h0, alts, h1: m.style.height, snap: getComputedStyle(m.children[1]).scrollSnapStop }; });
  ok(desl.alts.every(h => h === desl.h0), 'deslizando: a faixa não muda de altura no meio do movimento (' + [...new Set(desl.alts)].join(', ') + ')');
  ok(desl.h1 !== desl.h0, 'depois do deslize a faixa acompanha o cartão novo (' + desl.h0 + ' → ' + desl.h1 + ')');
  ok(desl.snap === 'always', 'cada cartão encaixa num deslize (scroll-snap-stop: always)');
  await b.close(); console.log(falhas ? 'FALHAS: ' + falhas : 'TUDO CERTO'); process.exit(falhas ? 1 : 0);
})();
