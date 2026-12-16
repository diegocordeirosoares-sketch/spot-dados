// 09/12 (Diego: "No câmbio" cinza escuro em fundo preto, ilegível; e "Na sua mesa" antes do texto).
// Abre cada item da Mesa (textos do Diego, dados, resultados, notícias), as abas e as folhas principais,
// em 390 e 375 px, e acusa: texto com contraste abaixo de 3:1 contra o fundo real e "Na sua mesa" antes da notícia.
const { chromium, devices } = require('playwright');
let falhas = 0, vistos = 0; const ok = (c, m) => { if (!c) { console.log('FALHA ' + m); falhas++; } };
const AGORA = new Date(process.env.AGORA || Date.now()).getTime();
async function medir(p, onde) {
  const r = await p.evaluate(() => {
    const cor = (s) => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
    const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const fundo = (el) => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null; const c = cor(cs.backgroundColor); if ((c[3] == null ? 1 : c[3]) > 0.5) return c; } return [17, 19, 21, 1]; };
    const out = [];
    const raiz = document.querySelector('#folha:not([hidden])') || document.querySelector('.painel:not([hidden]), main') || document.body;
    raiz.querySelectorAll('*').forEach((el) => {
      const txt = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      if (!txt) return;
      const rc = el.getBoundingClientRect(); if (!rc.width || !rc.height || rc.bottom < 0 || rc.top > innerHeight) return;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < 0.5 || el.closest('[aria-hidden="true"],.sr,svg')) return;
      let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; if (op < 0.5) return;
      const bg = fundo(el); if (!bg) return; // sobre foto: não dá para medir
      const fg = cor(cs.color), a = fg[3] == null ? 1 : fg[3];
      const mix = fg.slice(0, 3).map((c, i) => c * a + bg[i] * (1 - a));
      const l1 = lum(mix), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (ratio < 3) out.push(ratio.toFixed(2) + ' "' + txt.slice(0, 40) + '" (' + el.className + ')');
    });
    const f = document.querySelector('#folha:not([hidden])'), ordem = [];
    if (f) { const n = f.querySelector('.nsm'), t = f.querySelector('.rico-claro, .fi-noticia'); if (n && t && (n.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) ordem.push('"Na sua mesa" antes da notícia'); }
    return { out, ordem };
  });
  vistos++;
  r.out.forEach((x) => ok(false, onde + ': contraste ' + x));
  r.ordem.forEach((x) => ok(false, onde + ': ' + x));
}
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 375]) {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: w, height: w === 375 ? 667 : 844 }, serviceWorkers: 'block' });
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', (r) => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', (e) => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: AGORA });
    await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach((k) => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1}'); localStorage.setItem('spot-apelido', 'diego');
      localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', valor: 100000, cotAnotada: 5.7, em: Date.now() - 86400000 }));
      const h = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); localStorage.setItem('spot-recados', JSON.stringify({ dia: h, calar: true, ja: {}, n: 0, ult: 0 })); });
    await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4500);
    await medir(p, w + ' Agora');
    await p.goto((process.env.APP || 'http://localhost:8765/app/') + '?aba=mesa'); await p.waitForTimeout(4000);
    await medir(p, w + ' Mesa');
    const chaves = await p.evaluate(() => Array.from(document.querySelectorAll('[data-mesa-item]')).map((e) => e.dataset.mesaItem));
    for (const k of chaves) {
      await p.evaluate((k) => { const e = document.querySelector('[data-mesa-item="' + k + '"]'); e.scrollIntoView({ block: 'center' }); e.click(); }, k);
      await p.waitForTimeout(700);
      // rola a folha até o fim para medir tudo
      for (let i = 0; i < 4; i++) { await medir(p, w + ' item ' + k + ' (parte ' + (i + 1) + ')'); const fim = await p.evaluate(() => { const f = document.querySelector('#folha:not([hidden]) .folha-corpo, #folha:not([hidden])'); if (!f) return true; const s = f.querySelector('.fc-rol') || f; const a = s.scrollTop; s.scrollTop += 400; return s.scrollTop === a; }); if (fim) break; }
      await p.evaluate(() => { const x = document.querySelector('#folha:not([hidden]) [data-fechar]'); if (x) x.click(); }); await p.waitForTimeout(400);
    }
    await ctx.close();
  }
  await b.close(); console.log('telas medidas: ' + vistos + ' · falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
