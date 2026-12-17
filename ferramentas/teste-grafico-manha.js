// 17/12 (Diego, TestFlight às 8h: "na lateral esquerda não tem as taxas e no gráfico não está mostrando as linhas"):
// de manhã a linha do Dia tem um ponto só (ou poucos, quase iguais). A escala ficava estreita demais para qualquer
// rótulo de taxa, o fechamento de ontem e o aviso ficavam fora e não havia linha nenhuma, só os fatos soltos.
// Confere, com 1 ponto e com 3 pontos quase iguais: taxas no eixo esquerdo (visíveis), linha de ontem, linha até
// a hora de agora e os fatos da manhã em cima da linha.
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hoje-manha-2026-12-17.json'), 'utf8'));
const CASOS = [
  { nome: '1 ponto (5h13)', pontos: [['05:13', 5.7559]] },
  { nome: '3 pontos quase iguais', pontos: [['05:13', 5.7559], ['06:40', 5.7561], ['07:20', 5.7558]] }
];
(async () => { const b = await chromium.launch();
  for (const caso of CASOS) {
    const d = JSON.parse(JSON.stringify(FIX)), ult = caso.pontos[caso.pontos.length - 1];
    d.serie = caso.pontos.map(([h, v]) => ({ id: 'p' + h.replace(':', ''), em: '2026-12-17T' + h + ':00-03:00', valor: v, casas: 4, fonte: 'Mercado', url: null, evento: null }));
    d.cotacao.valor = ult[1]; d.cotacao.observadoEm = '2026-12-17T' + ult[0] + ':00-03:00';
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 874 }, serviceWorkers: 'block' });
    await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(d) }));
    await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
    await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
    await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-17T08:02:00-03:00').getTime() });
    await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
      localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 })); localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 5.75, dir: 'abaixo' }])); });
    await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(2500);
    for (let i = 0; i < 3; i++) { await p.clock.runFor(4000); await p.waitForTimeout(200); }
    const r = await p.evaluate(() => {
      const svg = document.querySelector('#fig svg'); if (!svg) return null; const sb = svg.getBoundingClientRect();
      const taxas = [...svg.querySelectorAll('text')].filter(t => /^\d,\d{3}$/.test(t.textContent.trim())).map(t => { const q = t.getBoundingClientRect(); return { x0: q.left, x1: q.right, y: q.top, vis: q.width > 0 && q.left >= sb.left - 1 && getComputedStyle(t).display !== 'none' && +getComputedStyle(t).opacity > 0 }; });
      const linha = svg.querySelector('path.linha'), esp = svg.querySelector('path.linha-espera');
      const comp = el => el ? el.getTotalLength() : 0;
      const lo = svg.querySelector('line.ontem'), yOntem = lo ? +lo.getAttribute('y1') : null, nt = svg.querySelector('text.pre-ab');
      const fatos = [...svg.querySelectorAll('.market-point.fato')].map(g => { const m = g.transform.baseVal.consolidate(); return m ? m.matrix.f : null; });
      return { taxas, compLinha: comp(linha) + comp(esp), ontem: !!lo, yOntem, nota: nt ? nt.textContent : '', fatos };
    });
    ok(!!r, caso.nome + ': gráfico do Dia desenhado');
    if (r) {
      ok(r.taxas.filter(t => t.vis).length >= 2, caso.nome + ': taxas no eixo esquerdo (' + r.taxas.filter(t => t.vis).length + ')');
      // 17/12 noite (decisão do Diego, cartão "Sem linha até as 9h"): antes das 9h a linha do pregão não começa; ficam a
      // escala, a linha de ontem, os fatos da manhã sobre ela e a nota "A linha do dia começa às 9h"
      ok(r.compLinha === 0, caso.nome + ': nenhuma linha azul antes das 9h (' + Math.round(r.compLinha) + ' px)');
      ok(/começa às 9h/.test(r.nota), caso.nome + ': nota "' + r.nota + '"');
      ok(r.ontem, caso.nome + ': linha do fechamento de ontem aparece');
      ok(r.fatos.length >= 2 && r.fatos.every(y => y != null && Math.abs(y - r.yOntem) < 3), caso.nome + ': fatos da manhã sobre a linha de ontem');
    }
    await ctx.close();
  }
  console.log('falhas: ' + falhas); await b.close(); process.exit(falhas ? 1 : 0);
})();
