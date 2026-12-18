// 16/12 (Diego aprovou): na primeira abertura, onde o aparelho pode receber avisos com o app fechado, a entrada ganha
// um 4º passo "Posso te avisar?" com o pedido do celular saindo do toque em "Ativar avisos". "Agora não" segue sem pedir.
// Onde não dá (avisos já ligados ou aparelho sem suporte), a entrada continua com 3 passos.
// Precisa do servidor local: python3 -m http.server 8765
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
async function entrada(b, pode, toque) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.addInitScript(pode => {
    // aparelho que pode receber avisos (ou não), sem pedir nada de verdade ao navegador
    let a; window.__ligou = 0;
    Object.defineProperty(window, 'SpotAvisos', { configurable: true, get: () => a, set: v => { a = v; v.situacao = () => pode ? 'pode' : 'sem-suporte'; v.ligado = () => false; v.ligar = () => { window.__ligou++; return Promise.resolve(true); }; } });
  }, pode);
  await p.goto((process.env.APP || 'http://localhost:8765/app/') + '?ini=1'); await p.waitForTimeout(4500);
  await p.click('[data-conhecer]'); await p.waitForTimeout(1500);
  // 18/12 (Diego): a entrada pede o nome (aqui pulado) e Pessoa ou Empresa antes do lado: +2 passos
  await p.click('[data-pular-nome]'); await p.waitForTimeout(900); await p.click('[data-quem="empresa"]'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const o = document.querySelector('.sr-tela[data-t="1"] [data-lado], .sr-tela[data-t="1"] .sr-opc'); if (o) o.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  await p.waitForTimeout(800);
  await p.evaluate(() => { const c = document.querySelector('[data-continuar]'); if (c) c.click(); }); await p.waitForTimeout(1800);
  const passos = await p.evaluate(() => (document.querySelector('.sr-etapas span') || {}).textContent || '');
  await p.evaluate(() => { const f = document.querySelector('.sr-tela[data-t="2"] .sr-ficha[data-v="0"]'); if (f) f.click(); }); await p.waitForTimeout(400);
  await p.evaluate(() => { const r = [...document.querySelectorAll('.sr-tela[data-t="2"] [data-ok2], .sr-tela[data-t="2"] [data-sem-data]')].find(x => x.offsetParent); if (r) r.click(); }); await p.waitForTimeout(2500);
  const r = { passos, tela4: await p.evaluate(() => { const t = document.querySelector('.sr-tela[data-t="4"]'); return t && t.classList.contains('on') ? t.innerText.replace(/\s+/g, ' ') : null; }), etapa: await p.evaluate(() => (document.querySelector('.sr-etapas span') || {}).textContent || '') };
  if (r.tela4 && toque) { await p.click('[data-' + toque + ']'); await p.waitForTimeout(800); r.pronto = await p.evaluate(() => (document.querySelector('[data-pronto]') || {}).textContent); r.ligou = await p.evaluate(() => window.__ligou); await p.waitForTimeout(3500); r.saiu = await p.evaluate(() => !document.querySelector('.sr-ini')); r.convite = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-convite-avisos') || '{}').n || 0); }
  await ctx.close(); return r;
}
(async () => {
  const b = await chromium.launch();
  let r = await entrada(b, true, 'av-sim');
  ok(/de 6$/.test(r.passos), 'aparelho que pode receber: a entrada mostra 6 passos (nome e pessoa ou empresa + 4) (' + r.passos + ')');
  ok(r.tela4 && /Posso te avisar\?/.test(r.tela4) && /Seu alerta de preço/.test(r.tela4) && /Ativar avisos/.test(r.tela4) && /Agora não/.test(r.tela4) && r.etapa === '6 de 6', 'passo "Posso te avisar?" com o que chega e os dois botões: ' + (r.tela4 || '').slice(0, 90));
  ok(r.ligou === 1 && /^Avisos ligados/.test(r.pronto || '') && r.saiu, 'Ativar avisos pede ao celular (1 vez), diz "Avisos ligados" e entra no app ' + JSON.stringify({ ligou: r.ligou, pronto: r.pronto, saiu: r.saiu }));
  ok(r.convite >= 1, 'o convite do $pot para os avisos não repete logo depois da entrada (contado: ' + r.convite + ')');
  r = await entrada(b, true, 'av-nao');
  ok(r.ligou === 0 && /^Agora eu te mostro/.test(r.pronto || '') && r.saiu, '"Agora não" não pede nada e entra no app ' + JSON.stringify({ ligou: r.ligou, pronto: r.pronto }));
  r = await entrada(b, false, null);
  ok(/de 5$/.test(r.passos) && !r.tela4, 'aparelho sem avisos: a entrada segue com 5 passos (nome e pessoa ou empresa + 3) e sem o pedido (' + r.passos + ')');
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
