const { chromium, devices } = require('playwright');
// 13/12 (Diego): carrossel da Mesa
// 1) assinatura dos cards = marca da Mesa + mesadecambio_ com verificado (nunca a foto/nome do Diego);
// 2) expectativa da manhã, "Por que o dólar subiu/caiu" e fechamento entram como cartões;
// 3) ordem sempre do mais recente para o mais antigo.
// Usa a edição fixa de sexta 11/12 (ferramentas/fixtures) com o relógio no domingo 13/12; os dias 07 a 10/12 vêm de historico/.
const fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures');
const saida = process.argv[2] || '/tmp/teste-mesa-carrossel.png'; let falhas = 0;
const erro = m => { falhas++; console.log('FALHOU', m); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego' : 'hoje'; r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n + '-2026-12-11.json'), 'utf8') }); });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ status: 503, body: '' }));
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => erro('erro na página: ' + e.message));
  await p.clock.install({ time: new Date(process.env.AGORA || '2026-12-13T17:00:00-03:00') });
  await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 })); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(8000);
  await p.click('#t-mesa'); await p.waitForTimeout(2500);
  const cs = await p.evaluate(() => [...document.querySelectorAll('.mesa-cards .mc')].map(c => ({ eti: (c.querySelector('.mc-eti') || {}).textContent || '', tit: (c.querySelector('.mc-cab b') || {}).textContent || '', ass: (c.querySelector('.mc-ass') || {}).textContent || '', assImg: (c.querySelector('.mc-ass img') || {}).getAttribute ? c.querySelector('.mc-ass img').getAttribute('src') : '', verif: !!c.querySelector('.mc-ass .mc-verif'), video: c.classList.contains('mc-video'), num: (c.querySelector('.mc-atual strong') || {}).textContent || '' })));
  if (cs.length < 3) erro('poucos cartões: ' + cs.length);
  const MES = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  const quando = e => { const m = /(\d{1,2}) (\w{3})\w* · (?:[^·]+ · )?(\d{1,2})h(\d{2})/i.exec(e); return m ? MES[m[2].toLowerCase()] * 1e6 + +m[1] * 1e4 + +m[3] * 100 + +m[4] : null; };
  let ant = Infinity;
  cs.forEach((c, i) => {
    console.log(i + 1, '|', c.eti, '|', c.tit, '|', c.num, '|', c.ass);
    if (!c.video) {
      if (/diegocordeirosoares/i.test(c.ass) || /diego\.jpg/.test(c.assImg || '')) erro('assinatura com o Diego no cartão ' + (i + 1));
      if (!/mesadecambio_/.test(c.ass) || !/marca-mesa/.test(c.assImg || '') || !c.verif) erro('assinatura da Mesa faltando no cartão ' + (i + 1));
    }
    if (c.video) return; // vídeo não tem a hora na etiqueta
    const q = quando(c.eti); if (q == null) { erro('sem dia/hora na etiqueta: ' + c.eti); return; }
    if (q > ant) erro('fora de ordem (mais recente primeiro): ' + c.eti); ant = q;
  });
  if (!cs.some(c => /^Por que o d[óo]lar (subiu|caiu)/i.test(c.tit) && /%/.test(c.num))) erro('falta o cartão "Por que o dólar subiu/caiu" com a variação grande');
  // 17/12 (Diego): o "Por que" leva a faixa do Franklin que segue o título (caiu = Dólar em baixa; de lado só se o texto disser)
  const fx = await p.evaluate(() => [...document.querySelectorAll('.mesa-cards .mc')].filter(c => /^Por que/i.test((c.querySelector('.mc-cab b') || {}).textContent || '')).map(c => ((c.querySelector('.mc-foto') || {}).style || {}).backgroundImage || ''));
  if (!fx.length || !fx.every(u => /imagens\/faixas\/dolar-(alta|baixa|lado)\.jpg/.test(u))) erro('o "Por que" sem a faixa do Franklin: ' + fx.join(' | '));
  if (!fx.some(u => /dolar-baixa\.jpg/.test(u))) erro('o "Por que o dólar caiu" de 11/12 não levou a faixa Dólar em baixa');
  if (!cs.some(c => /^Fechamento do c[âa]mbio/i.test(c.tit) && /%/.test(c.num))) erro('falta o cartão do fechamento com a variação grande');
  if (!cs.some(c => /^Expectativa do d[óo]lar/i.test(c.tit))) erro('falta o cartão da expectativa da manhã');
  // um "Por que" por dia no carrossel: o mais novo (11/12 teve 9h55, 12h26 e 12h27; fica o das 12h27)
  const dias = {}; cs.filter(c => /^Por que/i.test(c.tit)).forEach(c => { const d = c.eti.split(' · ')[0]; dias[d] = (dias[d] || 0) + 1; });
  Object.keys(dias).forEach(d => { if (dias[d] > 1) erro('mais de um "Por que" em ' + d); });
  if (!cs.some(c => /^Por que/i.test(c.tit) && /11 dez · 12h27/.test(c.eti))) erro('o "Por que" de 11/12 não é o mais novo (12h27)');
  // tocar no cartão de texto abre o item; a seta abre a folha de enviar (não o item)
  const ix = cs.findIndex(c => /^Fechamento/i.test(c.tit));
  if (ix >= 0) {
    await p.evaluate(i => document.querySelectorAll('.mesa-cards .mc')[i].click(), ix); await p.waitForTimeout(800);
    const aberto = await p.evaluate(() => { const f = document.querySelector('.folha:not([hidden]), .folha.aberta, #folha:not([hidden])'); return f ? f.textContent : document.body.textContent; });
    if (!/Fechamento do c[âa]mbio/i.test(aberto)) erro('tocar no cartão do fechamento não abriu o texto');
  }
  await p.screenshot({ path: saida });
  if (process.env.TODAS) { const n = cs.length; await p.evaluate(() => document.querySelector('[data-fechar]') && document.querySelector('[data-fechar]').click()); await p.waitForTimeout(500);
    for (let i = 0; i < n; i++) { await p.evaluate(i => { const c = document.querySelectorAll('.mesa-cards .mc')[i]; c.parentNode.scrollLeft = c.offsetLeft - 20; window.scrollTo(0, 0); }, i); await p.waitForTimeout(400); await p.screenshot({ path: saida.replace('.png', '-' + (i + 1) + '.png') }); } }
  await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0);
})();
