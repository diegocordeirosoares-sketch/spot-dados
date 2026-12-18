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
  await p.click('[data-conhecer]'); await p.waitForTimeout(1500); await p.click('[data-pular-nome]'); await p.waitForTimeout(900); await p.click('[data-quem="empresa"]'); await p.waitForTimeout(1500); // 18/12: nome e pessoa ou empresa antes do lado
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
  // ---------- 4) prints de 16/12 ~11h30: topo na área visível, + da Agora, fala sem vão, aba abre no topo ----------
  ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 664 }, serviceWorkers: 'block' });
  p = await ctx.newPage();
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-convite-avisos', '{"n":9,"fim":1}'); localStorage.setItem('spot-convite-perfil', '{"n":9}');
    localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', valor: 0, cotAnotada: 5.745, em: Date.now() - 3 * 864e5 }));
    localStorage.setItem('spot-vencs', JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 250000, data: '2027-01-20', desc: 'Fornecedor China', cotAnotada: 5.7445, em: Date.now() - 3 * 864e5 }])); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
  // Safari: 100vh é maior que a tela com a barra à vista; o app usa a altura que se vê (dvh) e a página não rola
  const alt = await p.evaluate(() => ({ app: Math.round(document.querySelector('.popup').getBoundingClientRect().height), tela: innerHeight, dvh: CSS.supports('height', '100dvh') && [...document.styleSheets].some(ss => { try { return [...ss.cssRules].some(r => /\.popup/.test(r.cssText) && /100dvh/.test(r.cssText)); } catch (e) { return false; } }), rolouPagina: Math.round(scrollY) }));
  ok(alt.dvh && alt.app <= alt.tela && alt.rolouPagina === 0, 'o app cabe na altura visível (dvh), a página não desce e o topo não entra embaixo do relógio ' + JSON.stringify(alt));
  // o + ao lado da legenda abre a faixa do dia, numa linha própria
  const mais = await p.evaluate(async () => { const bt = document.querySelector('#p-agora [data-dobra]'), st = document.querySelector('#p-agora .stats'); const antes = st && getComputedStyle(st).display; bt.click(); await new Promise(r => setTimeout(r, 300)); const st2 = document.querySelector('#p-agora .stats'), leg = document.querySelector('#p-agora .ag2-leg').getBoundingClientRect(), r = st2.getBoundingClientRect(); return { antes, aberto: bt.getAttribute('aria-expanded'), alto: Math.round(r.height), embaixo: r.top >= leg.bottom - 1, txt: st2.innerText.replace(/\s+/g, ' ').slice(0, 60) }; });
  ok(mais.antes === 'none' && mais.aberto === 'true' && mais.alto > 30 && mais.embaixo && /Mínima/.test(mais.txt), 'o + da Agora abre a faixa do dia (abertura, mínima, máxima) embaixo da legenda ' + JSON.stringify(mais));
  await p.evaluate(() => document.querySelector('#p-agora [data-dobra]').click()); await p.waitForTimeout(300);
  // a caixa da fala acompanha o texto: fala curta não deixa vão
  // com o mercado fechado o cartão mostra "Fechamento do câmbio" e a conversa só roda ao tocar (pedido do Diego): toca para ela aparecer
  if (await p.locator('#p-agora [data-ver-pregao]').count()) { await p.click('#p-agora [data-ver-pregao]'); await p.waitForTimeout(3500); }
  const fala = await p.evaluate(() => { const c = document.querySelector('#p-agora .ag2-entenda .conversa'), l = c && c.querySelector('.cv-linha'); if (!c || !l) return null; return { caixa: Math.round(c.getBoundingClientRect().height), texto: Math.round(l.getBoundingClientRect().height), teto: getComputedStyle(c).maxHeight }; });
  ok(fala && fala.caixa - fala.texto <= 8 && fala.teto === '104px', 'Entenda o movimento: sem vão embaixo da fala ' + JSON.stringify(fala));
  // Meu dólar: rola, abre a checklist, sai e volta pelo cartão da Agora -> abre no topo, com os blocos fechados
  await p.click('#t-meu'); await p.waitForTimeout(900);
  await p.evaluate(() => { const b = document.querySelector('#p-meu [data-mu-bloco="check"]'); if (b) b.click(); document.querySelector('#rolagem').scrollTop = 400; }); await p.waitForTimeout(500);
  await p.click('#t-agora'); await p.waitForTimeout(900);
  await p.evaluate(() => { const c = document.querySelector('#p-agora [data-ir="meu"], #p-agora .ag2-meu, #p-agora [data-meu]'); (c || document.querySelector('#t-meu')).click(); }); await p.waitForTimeout(900);
  const topo = await p.evaluate(() => ({ aba: !document.querySelector('#p-meu').hidden, y: document.querySelector('#rolagem').scrollTop, aberto: !!document.querySelector('#p-meu .mu-bloco.aberto.mu-duo-corpo') }));
  ok(topo.aba && topo.y === 0 && !topo.aberto, 'Meu dólar aberto da Agora começa no topo, sem a checklist aberta da vez anterior ' + JSON.stringify(topo));
  const some = await p.evaluate(async () => { const rl = document.querySelector('#rolagem'), sw = document.querySelector('.sw'); rl.scrollTop = 300; rl.dispatchEvent(new Event('scroll')); await new Promise(r => setTimeout(r, 300)); const rolado = sw ? getComputedStyle(sw).visibility : 'sem'; rl.scrollTop = 0; rl.dispatchEvent(new Event('scroll')); await new Promise(r => setTimeout(r, 300)); return { rolado, topo: sw ? getComputedStyle(sw).visibility : 'sem' }; });
  ok(some.rolado === 'hidden' && some.topo === 'visible', 'Meu dólar: ao rolar o $pot sai de cima dos cartões e volta no topo ' + JSON.stringify(some));
  // o fim da página (texto de privacidade) fica acima da doca
  const fim = await p.evaluate(async () => { const rl = document.querySelector('#rolagem'); rl.scrollTop = rl.scrollHeight; await new Promise(r => setTimeout(r, 300)); const els = [...document.querySelectorAll('#p-meu p, #p-meu small, #p-meu div')].filter(e => e.offsetHeight && !e.children.length); const ult = els.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0]; const dk = document.querySelector('.doca .tabbar') || document.querySelector('.doca'); return { fim: Math.round(ult.getBoundingClientRect().bottom), doca: Math.round(dk.getBoundingClientRect().top), txt: ult.textContent.slice(0, 40) }; });
  ok(fim.fim <= fim.doca, 'Meu dólar: o fim da página fica acima da doca ' + JSON.stringify(fim));
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
