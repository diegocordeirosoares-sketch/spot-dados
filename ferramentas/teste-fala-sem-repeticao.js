// 22/12/2026 (print do Diego das 15h25): o "Por que mexeu?" dizia o nome do dado duas vezes ("EUA: confiança do consumidor.
// Confiança do consumidor nos EUA caiu para 92,2 pontos"), e a última fala quebrava em duas linhas em volta do rótulo "sem dado
// novo". Confere a regra (o nome só sai quando a frase já o diz inteiro) e, na tela, o "Saiu às", as falas e a última fala.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-fala-sem-repeticao.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const DIA = '2026-12-21', hh = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const P = [[540, 5.651], [550, 5.666], [560, 5.662], [580, 5.671], [595, 5.667], [610, 5.677], [630, 5.661], [640, 5.668], [660, 5.666], [680, 5.658], [690, 5.6715], [700, 5.659], [711, 5.646], [720, 5.653], [745, 5.661], [760, 5.656], [770, 5.661]];
const V = m => { for (let i = 1; i < P.length; i++) if (m <= P[i][0]) { const a = P[i - 1], b = P[i]; return +(a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0])).toFixed(4); } return 5.661; };
const FRASE = 'Confiança do consumidor nos EUA caiu para 92,2 pontos, bem abaixo do esperado.';
require('../app-previa/lib/spot-conversa.js'); const R = globalThis.SpotConversa.repeteNome;
if (R) { ok(R('EUA: confiança do consumidor', FRASE) && R('Focus', 'Focus manteve a projeção do dólar.'), 'a frase que já diz o nome do dado vem sozinha');
  ok(!R('Confiança do consumidor nos EUA', 'Caiu 10,2 pontos, para 92,2.') && !R('Confiança do consumidor (FGV)', FRASE) && !R('Balança comercial', 'O país vendeu mais. A balança comercial subiu.'), 'o nome fica quando falta alguma palavra dele na primeira frase'); } else ok(false, 'a regra existe');
(async () => {
  const b = await chromium.launch();
  const caso = async ([nome, w, h]) => {
    const now = Date.parse(DIA + 'T12:52:00-03:00'), F = ler('hoje-2026-12-21.json'), D = ler('diego-2026-12-21.json'), pts = []; for (let m = 540; m <= 770; m += 5) pts.push({ em: DIA + 'T' + hh(m) + ':00-03:00', valor: V(m) });
    F.serie = []; F.fechamento = null; F.linhaDoTempo = F.linhaDoTempo.filter(x => Date.parse(x.em) <= now); F.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; });
    D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.em || 0) <= now); D.audio = null;
    const ag = F.agenda.filter(a => a.resultado && Date.parse(a.resultado.em) <= now).pop(); ag.titulo = 'EUA: confiança do consumidor'; ag.em = ag.resultado.em = DIA + 'T12:00:00-03:00'; ag.resultado.frase = FRASE;
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const J = (r, x) => c.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
    await J('**/hoje.json*', F); await J('**/diego.json*', D); 
    await c.route(/workers\.dev/, r => { const u = r.request().url(); r.fulfill({ contentType: 'application/json', body: JSON.stringify(/serie/.test(u) ? (/dia=/.test(u) ? { pontos: [] } : { dia: DIA, pontos: pts }) : {}) }); });
    await J(/awesomeapi|workers\.dev\/dolar/, { USDBRL: { bid: '5.661', create_date: DIA + ' 12:50:00', pctChange: '0.20', low: '5.646', high: '5.677' } }); await c.route(/goatcounter/, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); }); await p.clock.install({ time: now });
    await p.addInitScript((now) => { const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 });
      S('spot-vencs', [{ id: 'v1', tipo: 'importacao', lado: 'paga', valor: 100000, data: '2027-09-25', cotAnotada: 5.65, em: now - 9e8 }]); S('spot-perfil', { lado: 'paga', conta: 'v1' });
      S('spot-lembretes', { prox: '2027-12-25', dias: [] }); S('spot-dica-ponto', { tocou: 1 }); S('spot-nome', 'Diego Cordeiro'); S('spot-alertas', [{ id: 'a1', valor: 5.78, dir: 'acima', criadoEm: now }]); }, now);
    await p.goto(APP); await p.waitForSelector('#fig .linha', { timeout: 15000 }); await p.waitForTimeout(1500);
    const falas = new Set(); let fim = null, base = 0;
    for (let i = 0; i < 60 && !fim; i++) {
      const o = await p.evaluate(() => { const t = document.querySelector('#conversa .cv-txt'), r = document.querySelector('#conversa .cv-linha:not(.cv-pensa) .cv-rot'); if (!t || !r) return null;
        const linha = e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), g = document.createRange(), n = w.nextNode(); g.selectNodeContents(n); return g.getClientRects()[0]; }, m = document.createElement('u'); m.style.cssText = 'display:inline-block;width:0;height:0'; r.appendChild(m); const br = m.getBoundingClientRect().bottom; t.insertBefore(m, t.firstChild); const bt = m.getBoundingClientRect().bottom; m.remove();
        return { t: t.textContent, rot: r.textContent.trim(), dif: Math.abs(br - bt), ao_lado: getComputedStyle(t).display === 'inline', linhas: Math.round(document.querySelector('#conversa .cv-linha').offsetHeight / 20) }; });
      if (o) { falas.add(o.t); if (o.ao_lado) base = Math.max(base, o.dif); if (/Quando sair/.test(o.t) && o.rot === 'sem dado novo') fim = o; }
      if (!fim) { await p.clock.runFor(3000); await p.waitForTimeout(80); }
    }
    const saiu = await p.evaluate(() => { const l = document.querySelector('.ag4-fatos li:not([hidden])'); return l ? l.innerText.replace(/\s+/g, ' ') : ''; }), vezes = t => (t.match(/confiança do consumidor/gi) || []).length;
    if (process.env.FOTO) { await p.clock.runFor(3000); await p.screenshot({ path: process.env.FOTO + nome.replace(/ /g, '-') + '.png' }); }
    if (w > 390) ok(saiu === 'Saiu às 12h ' + FRASE, nome + ': o "Saiu às" conta o dado uma vez só: ' + saiu);
    const dobro = [...falas].filter(t => vezes(t) > 1); ok(falas.size > 3 && !dobro.length, nome + ': nenhuma das ' + falas.size + ' falas repete o nome ' + dobro.join(' | '));
    ok(fim && fim.linhas <= 1, nome + ': a última fala cabe numa linha ao lado do rótulo ' + JSON.stringify(fim)); ok(base < .6, nome + ': o rótulo na mesma linha de base do texto (' + base.toFixed(1) + ')');
    await c.close();
  };
  await Promise.all([['iPhone do Diego', 402, 777], ['iPhone SE', 375, 647]].map(caso));
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
