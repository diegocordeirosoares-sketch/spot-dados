// Teste do alerta da escada do dólar (tipo alerta e alerta-motivo do diego.json): o $pot fala o resumo na hora, um ponto só no gráfico, sem repetir em O que mexeu.
// Rodar com servidor em 8765; usa /tmp/pv/serie-hoje.json (série do dia gravada pelo Worker).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const base = JSON.parse(fs.readFileSync(require('path').join(__dirname, '..', 'diego.json'), 'utf8'));
base.textos = base.textos.filter(t => !/teste de aviso/.test(t.titulo));
const AL = { id: 'al1', tipo: 'alerta', titulo: '🔻 USD/BRL -1,0%', texto: 'O dólar cai *1,0%* frente ao real agora e vai a R$ 5,648. O motivo vem em seguida.', resumo: 'Dólar cai 1,0% e vai a R$ 5,648', criadoEm: '2026-12-07T11:18:30-03:00', publicadoEm: '2026-12-07T11:18:30-03:00', origem: 'rotina' };
const MO = { id: 'mo1', tipo: 'alerta-motivo', titulo: 'Por que o dólar caiu', texto: 'O governo anunciou corte de gastos maior que o esperado na nova etapa do plano fiscal.', resumo: 'Governo anunciou corte de gastos maior que o esperado', criadoEm: '2026-12-07T11:19:30-03:00', publicadoEm: '2026-12-07T11:19:30-03:00', origem: 'rotina' };
let atual = base;
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
 await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6480', ask: '5.649', pctChange: '-1.05', high: '5.715', low: '5.645', create_date: '2026-12-07 11:16:00' } }) }));
 const SER = fs.readFileSync('/tmp/pv/serie-hoje.json', 'utf8'); await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? SER : '{}' }));
 await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(atual) }));
 const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
 await p.clock.install({ time: new Date('2026-12-07T11:18:00-03:00') });
 await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 })); localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 5.732, dir: 'acima' }])); });
 await p.goto('http://localhost:8765/app/'); await p.waitForTimeout(9000);
 atual = Object.assign({}, base, { textos: base.textos.concat([AL]) });
 await p.clock.fastForward(61000); await p.waitForTimeout(2500);
 console.log('fala:', await p.evaluate(() => document.getElementById('conversa').textContent.trim()));
 console.log('pontos:', await p.evaluate(() => [...document.querySelectorAll('#fig .market-point')].map(x => x.getAttribute('aria-label'))));
 await p.screenshot({ path: '/tmp/pv/W/al1.png' });
 atual = Object.assign({}, base, { textos: base.textos.concat([AL, MO]) });
 await p.clock.fastForward(61000); await p.waitForTimeout(2000);
 await p.click('.doca .tabbar button >> nth=1'); await p.waitForTimeout(1200);
 console.log('mexeu:', await p.evaluate(() => [...document.querySelectorAll('#p-mexeu .ev-mexeu b')].slice(0, 4).map(b => b.textContent)));
 await p.screenshot({ path: '/tmp/pv/W/al2.png' });
 await b.close(); })();
