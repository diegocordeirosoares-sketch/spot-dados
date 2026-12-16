// Fala da manhã do $pot (14/12, print do Diego às 8h41 de segunda):
// com as notícias do dia já publicadas, o $pot dizia "Às 6h tem a página do dia" e o topo dizia "sem conexão".
// Confere: (1) o roteiro escolhe a fala certa antes das 6h, depois das 6h sem página e com a página publicada;
// (2) no app, às 8h41 com a edição de segunda, a fala convida para a Mesa (botão leva à aba Mesa),
//     o topo diz "antes da abertura" e não "sem conexão", e a legenda do gráfico não fica embaixo do $pot.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-fala-manha.js
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };

// 1) roteiro puro
require(path.join(__dirname, '../app/lib/spot-conversa.js'));
const C = globalThis.SpotConversa;
const F = { pct: x => x.toFixed(2).replace('.', ',') + '%', num: (x, n) => x.toFixed(n).replace('.', ','), hora: () => '8h00', dataISO: i => i.slice(0, 10) };
const base = { F, momento: 'antes', variacao: null, cotacao: 5.74, ontem: 5.75, fatos: [], jaDisse: {}, fezTour: true, temAlerta: true, alertas: [], perfil: { lado: 'acompanha' } };
const fim = c => C.roteiro(Object.assign({}, base, c)).filter(f => f.id === 'fim')[0];
let f = fim({});
ok(/Às 6h tem a página do dia/.test(f.html) && !f.acao, 'antes das 6h, sem página: "Às 6h tem a página do dia"');
f = fim({ depoisDas6: true });
ok(/sai daqui a pouco/.test(f.html) && !/Às 6h/.test(f.html), 'depois das 6h, página atrasada: não promete as 6h');
f = fim({ depoisDas6: true, noticiasHoje: true });
ok(/notícias de hoje já saíram/.test(f.html) && f.acao && f.acao.ir === 'mesa', 'página publicada: diz que já saíram e o botão leva à Mesa');
ok(!/[—–]/.test(f.html) && !/feche|ACC|ACE|NDF|D\+\d/i.test(f.html), 'fala nova sem travessão e dentro da regra de tom');
f = C.roteiro(Object.assign({}, base, { momento: 'aberto', variacao: 0.2, noticiasHoje: true })).filter(x => x.id === 'fim')[0];
ok(/Por enquanto é isso/.test(f.html) && !f.acao, 'com o mercado aberto o fecho continua o mesmo');

// 2) no app
(async () => {
  const { chromium, devices } = require('playwright');
  const FIX = fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-manha.json'), 'utf8');
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: FIX }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.7425', pctChange: '-0.013', low: '5.742', high: '5.748', create_date: '2026-12-14 08:16:00' } }) }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: new Date('2026-12-14T08:41:00-03:00').getTime() });
  await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', valor: 100000, cotAnotada: 5.75, em: Date.now() - 3 * 864e5 }));
    localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 5.59, dir: 'abaixo' }])); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4000);
  for (let i = 0; i < 40; i++) { const t = await p.evaluate(() => (document.querySelector('#conversa .cv-rot') || {}).textContent || ''); if (/por enquanto/.test(t)) break; await p.clock.runFor(4000); await p.waitForTimeout(150); }
  await p.waitForTimeout(600);
  // 15/12 (Agora nova): o cartão "Entenda o movimento" é mais baixo; fala longa segue em duas partes e o botão vai na segunda
  const fala1 = await p.evaluate(() => (document.querySelector('#conversa') || {}).innerText || '');
  for (let i = 0; i < 6; i++) { const t = await p.evaluate(() => ({ r: (document.querySelector('#conversa .cv-rot') || {}).textContent || '', b: !!document.querySelector('#conversa .cv-acao') })); if (t.b || !/por enquanto/.test(t.r)) break; await p.clock.runFor(4000); await p.waitForTimeout(150); }
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const cv = document.querySelector('#conversa'), bt = cv && cv.querySelector('.cv-acao'), at = document.querySelector('.atualizado');
    const sw = document.querySelector('#spot-slot .sw-botao'), leg = [...document.querySelectorAll('.fita-leg > .leg-vista, .fita-leg > .leg-ontem, .fita-leg > .leg-aviso')].filter(e => e.offsetParent);
    let cobre = false;
    if (sw) { const s = sw.getBoundingClientRect(); leg.forEach(e => { const q = e.getBoundingClientRect(); if (q.right > s.left && q.left < s.right && q.bottom > s.top && q.top < s.bottom + 12) cobre = [e.textContent, Math.round(q.left), Math.round(q.right), Math.round(s.left), Math.round(s.right)].join(' '); }); }
    return { fala: cv ? cv.innerText : '', ir: bt ? bt.dataset.cvIr : null, topo: at ? at.textContent : '', noSlot: !!sw, cobre };
  });
  if (fala1 && fala1 !== r.fala) r.fala = fala1 + ' ' + r.fala;
  ok(/notícias de hoje já saíram/.test(r.fala) && !/Às 6h/.test(r.fala), 'app 8h41: fala diz que as notícias já saíram: ' + r.fala.replace(/\s+/g, ' '));
  ok(r.ir === 'mesa', 'app 8h41: botão da fala leva à Mesa');
  ok(/antes da abertura/.test(r.topo) && !/sem conexão/.test(r.topo), 'app 8h41: topo diz "antes da abertura": ' + r.topo);
  ok(!r.noSlot || !r.cobre, 'app 8h41: legenda do gráfico fora do caminho do $pot' + (r.cobre ? ': ' + r.cobre : ''));
  if (r.ir === 'mesa') {
    await p.click('#conversa .cv-acao'); await p.waitForTimeout(800);
    const aba = await p.evaluate(() => { const m = document.getElementById('p-mesa'); return m && !m.hidden; });
    ok(aba, 'tocar em "Ver na Mesa" abre a aba Mesa');
  }
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
