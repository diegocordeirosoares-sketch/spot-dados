// 22/12/2026 (Diego, print das 12h52: "os dados estão se sobrepondo"): com o dedo no gráfico, "12h05 5,658 0,15% sobre ontem"
// ficava em cima do "máx 5,677" e da linha do alerta. A leitura agora ocupa a linha da data, fora do gráfico, e o "máx"/"mín"
// cede quando a bolinha do dedo passa por cima. Varre o dia inteiro, com a máxima perto da esquerda como no print, com o alerta
// longe e perto da taxa, e também Semana, Mês e Ano.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-leitura-dedo.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const DIA = '2026-12-21', hh = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const P = [[540, 5.651], [550, 5.666], [560, 5.662], [580, 5.671], [595, 5.667], [610, 5.677], [630, 5.661], [640, 5.668], [660, 5.666], [680, 5.658], [690, 5.6715], [700, 5.659], [711, 5.646], [720, 5.653], [745, 5.661], [760, 5.656], [770, 5.661]];
const V = m => { for (let i = 1; i < P.length; i++) if (m <= P[i][0]) { const a = P[i - 1], b = P[i]; return +(a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0])).toFixed(4); } return 5.661; };
// dias úteis até 18/12, para Semana, Mês e Ano
const ANO = []; for (let t = Date.UTC(2025, 11, 19); t <= Date.UTC(2026, 11, 18); t += 864e5) { const w = new Date(t).getUTCDay(); if (w && w < 6) ANO.push({ d: new Date(t).toISOString().slice(0, 10), v: +(5.5 + .2 * Math.sin(t / 864e5 / 23)).toFixed(4) }); }
(async () => {
  const b = await chromium.launch();
  const caso = async ([nome, w, h, alerta, periodos]) => {
    const now = Date.parse(DIA + 'T12:52:00-03:00'), F = ler('hoje-2026-12-21.json'), D = ler('diego-2026-12-21.json'), pts = []; for (let m = 540; m <= 770; m += 5) pts.push({ em: DIA + 'T' + hh(m) + ':00-03:00', valor: V(m) });
    F.serie = []; F.fechamento = null; F.linhaDoTempo = F.linhaDoTempo.filter(x => Date.parse(x.em) <= now); F.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; });
    D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.em || 0) <= now); D.audio = null;
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const J = (r, x) => c.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
    await J('**/hoje.json*', F); await J('**/diego.json*', D); await J('**/historico/ano.json*', { versao: 1, fonte: 'PTAX', pontos: ANO });
    await c.route(/workers\.dev/, r => { const u = r.request().url(); r.fulfill({ contentType: 'application/json', body: JSON.stringify(/serie/.test(u) ? (/dia=/.test(u) ? { pontos: [] } : { dia: DIA, pontos: pts }) : {}) }); });
    await J(/awesomeapi|workers\.dev\/dolar/, { USDBRL: { bid: '5.661', create_date: DIA + ' 12:50:00', pctChange: '0.20', low: '5.646', high: '5.677' } }); await c.route(/goatcounter/, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); }); await p.clock.install({ time: now });
    await p.addInitScript(([now, alerta]) => { const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 });
      S('spot-vencs', [{ id: 'v1', tipo: 'importacao', lado: 'paga', valor: 100000, data: '2027-09-25', cotAnotada: 5.65, em: now - 9e8 }]); S('spot-perfil', { lado: 'paga', conta: 'v1' });
      S('spot-lembretes', { prox: '2027-12-25', dias: [] }); S('spot-dica-ponto', { tocou: 1 }); S('spot-nome', 'Diego Cordeiro'); S('spot-alertas', [{ id: 'a1', valor: alerta, dir: 'acima', criadoEm: now }]); }, [now, alerta]);
    await p.goto(APP); await p.waitForSelector('#fig .linha', { timeout: 15000 }); await p.waitForTimeout(1500);
    for (const per of periodos) {
      if (per !== 'dia') { await p.click('.popup-header .cab-ajuda'); await p.click('[data-q4=ver]'); await p.click('.q4 [data-fita=' + per + ']'); await p.waitForTimeout(900); }
      const f = await p.evaluate(() => { const r = document.querySelector('#fig').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }), y = f.y + f.h * .6, ruim = {}, lidos = new Set();
      const alt0 = await p.evaluate(() => document.querySelector('.ag-bloco').offsetHeight);
      await p.mouse.move(f.x + 30, y); await p.mouse.down();
      for (let x = 8; x < f.w * (per === 'dia' ? .6 : .9); x += 5) {
        await p.mouse.move(f.x + x, y);
        const o = await p.evaluate(() => {
          const v = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility !== 'hidden' && c.display !== 'none' && r.width > 1 && +c.opacity > .1; }, q = s => [...document.querySelectorAll(s)].filter(v), R = e => e.getBoundingClientRect(), i = q('.arr-info')[0], pt = q('.arr-pt')[0];
          if (!i || !pt) return { t: '', l: [] };
          const bt = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, T = q('#fig text,.ag3-tag,.ag3-n,.ag3-v,.ag3-vivo');
          return { t: i.textContent, l: T.filter(e => bt(R(i), R(e))).map(e => 'leitura em cima de ' + e.textContent).concat(q('.ano-ext-t').filter(e => bt(R(pt), R(e))).map(e => 'bolinha em cima de ' + e.textContent),
            q('#fig line').filter(e => R(e).top > R(i).top && R(e).top < R(i).bottom).map(() => 'linha atravessa a leitura'), R(i).right > innerWidth - 20 ? ['a leitura passa da margem'] : [], R(i).bottom > R(document.querySelector('#fig')).top + 2 ? ['a leitura entra no gráfico'] : []) }; });
        if (o.t) lidos.add(o.t); o.l.forEach(k => { ruim[k] = (ruim[k] || 0) + 1; });
      }
      const alt1 = await p.evaluate(() => document.querySelector('.ag-bloco').offsetHeight);
      await p.mouse.up(); await p.waitForTimeout(200);
      const n = nome + ', ' + per + ': '; ok(lidos.size > 15 && !Object.keys(ruim).length, n + 'o dedo leu ' + lidos.size + ' pontos e nada ficou em cima de nada ' + (Object.keys(ruim).length ? JSON.stringify(ruim) : '(' + [...lidos][9] + ')'));
      ok(alt0 === alt1 && await p.evaluate(() => !document.querySelector('.arr-info,.lendo,.cede') && /Hoje/.test(document.querySelector('.ag4-quando').innerText)), n + 'o cartão não muda de altura e a data volta ao soltar (' + alt0 + ', ' + alt1 + ')');
      await p.waitForTimeout(500); const sobra = await p.evaluate(() => document.querySelector('#p-agora .rodape').getBoundingClientRect().bottom - document.querySelector('.tabs-wrap.doca .tabbar').getBoundingClientRect().top);
      if (h > 700) ok(sobra <= 1, n + 'ao soltar, a tela se reencaixa e nada fica atrás da barra (' + sobra.toFixed(1) + ')');
    }
    await c.close();
  };
  await Promise.all([['iPhone do Diego', 402, 777, 5.78, ['dia', 'semana', 'mes', 'ano']], ['alerta perto da taxa', 402, 777, 5.683, ['dia']], ['iPhone SE', 375, 647, 5.78, ['dia', 'ano']],
    // nestas alturas a fala longa encolhia o gráfico em até 9 px embaixo do dedo (o GitHub achou, com a letra um pouco mais alta)
    ['402 x 768', 402, 768, 5.78, ['dia']], ['402 x 784', 402, 784, 5.78, ['dia']]].map(caso));
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
