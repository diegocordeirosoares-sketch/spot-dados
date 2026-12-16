// 16/12 (Diego, no Safari do iPhone): (1) na primeira abertura, o balão "Eu acompanho o dólar..." colava no botão verde;
// (2) no passo do valor, o teclado cobria o campo "Digite outro valor"; (3) a barra do Safari que aparece e some ao rolar
// (muda só um pouco a altura) fazia o $pot pular de lugar. Precisa do servidor local: python3 -m http.server 8765
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
(async () => {
  const b = await chromium.launch();
  // ---------- 1 e 2) primeira abertura, numa tela baixa (Safari com as barras) ----------
  let ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 664 }, serviceWorkers: 'block' });
  let p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.addInitScript(() => {
    // teclado de mentira: a área visível (visualViewport) encolhe como no iPhone quando o teclado abre
    const fs = []; const vv = { height: innerHeight, offsetTop: 0, width: innerWidth, addEventListener: (t, f) => fs.push(f), removeEventListener() {} };
    Object.defineProperty(window, 'visualViewport', { get: () => vv, configurable: true });
    window.__teclado = h => { vv.height = innerHeight - h; fs.forEach(f => f()); };
  });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4500);
  const gap = await p.evaluate(() => { const d = document.querySelector('.sr-tela[data-t="0"] .sr-diz'), e = document.querySelector('.sr-tela[data-t="0"] .sr-pe'); if (!d || !e) return null; const bt = e.querySelector('.sr-btn'); return Math.round(bt.getBoundingClientRect().top - d.getBoundingClientRect().bottom); });
  ok(gap != null && gap >= 16, 'primeira tela: respiro entre o balão e o botão verde (' + gap + ' px)');
  await p.click('[data-conhecer]'); await p.waitForTimeout(1500);
  // escolhe um lado na roda e continua
  await p.evaluate(() => { const o = document.querySelector('.sr-tela[data-t="1"] [data-lado], .sr-tela[data-t="1"] .sr-opc'); if (o) o.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  await p.waitForTimeout(800);
  await p.evaluate(() => { const c = document.querySelector('[data-continuar]'); if (c) c.click(); }); await p.waitForTimeout(1500);
  const temCampo = await p.evaluate(() => { const t = document.querySelector('.sr-tela[data-t="2"]'); return !!t && getComputedStyle(t).opacity === '1' && !!t.querySelector('[data-dig]'); });
  ok(temCampo, 'chegou ao passo do valor');
  await p.focus('[data-dig]'); await p.evaluate(() => window.__teclado(340)); await p.waitForTimeout(900);
  const pos = await p.evaluate(() => { const i = document.querySelector('[data-dig]').getBoundingClientRect(), ini = document.querySelector('.sr-ini'); return { fundo: Math.round(i.bottom), topo: Math.round(i.top), visivel: innerHeight - 340, cls: ini.classList.contains('sr-teclado') }; });
  ok(pos.cls && pos.topo >= 0 && pos.fundo <= pos.visivel, 'teclado aberto: o campo "Digite outro valor" fica acima do teclado ' + JSON.stringify(pos));
  await ctx.close();
  // ---------- 3) barra do Safari: a altura muda um pouco ao rolar e o $pot não pula ----------
  ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 664 }, serviceWorkers: 'block' });
  p = await ctx.newPage();
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-convite-avisos', '{"n":9,"fim":1}'); localStorage.setItem('spot-convite-perfil', '{"n":9}'); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
  await p.click('#t-mesa'); await p.waitForTimeout(5000);
  const onde = () => p.evaluate(() => { const s = document.querySelector('.sw'); if (!s) return null; const r = s.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); });
  const antes = await onde();
  let mudou = 0;
  for (const h of [720, 664, 720, 664]) { await p.setViewportSize({ width: 390, height: h }); await p.waitForTimeout(700); const agora = await onde(); if (h === 664 && agora !== antes) mudou++; }
  ok(antes && mudou === 0, 'barra do Safari aparecendo e sumindo (altura 664 ↔ 720): o $pot fica no lugar na Mesa (' + antes + ')');
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
