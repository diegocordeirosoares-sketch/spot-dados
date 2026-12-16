const { chromium, devices } = require('playwright');
// 15/12 (Diego): "Ata do Copom" ficou sozinho numa tela inteira e o post saiu com 5 imagens quando cabia em menos.
// Regra permanente (docs/QUALIDADE.md, "Distribuição das telas"), conferida em TODOS os cards da Mesa da edição fixa
// de 15/12 (ferramentas/fixtures/*-2026-12-15.json, com os dias 03 a 14/12 do historico/): Copom, Fed, Focus, IPCA,
// payroll, "Por que o dólar subiu/caiu", agenda, fechamento, relatórios dos bancos.
//  1. nada repete o título da capa;
//  2. nenhuma tela só com título;
//  3. nenhuma tela de conteúdo quase vazia (menos de 30% ocupada) com um bloco só;
//  4. duas telas vizinhas que cabem numa só = erro (menos telas possível).
// Uso: node ferramentas/teste-distribuicao-telas.js  (servidor local na raiz: python3 -m http.server 8765)
const fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures'); let falhas = 0;
const erro = m => { falhas++; console.log('FALHOU', m); };
const pal = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%,]+/g, ' ').trim().split(' ').filter(w => w.length > 1);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego' : 'hoje'; r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n + '-2026-12-15.json'), 'utf8') }); });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ status: 503, body: '' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => erro('erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-15T08:20:00-03:00') });
  await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); navigator.canShare = () => true; navigator.share = () => Promise.resolve(); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(7000);
  await p.evaluate(() => { const o = SpotCartaoImagem.stories; SpotCartaoImagem.stories = function (info, f) { const r = o.apply(this, arguments); if (f !== 'feed') r.then(() => { window.__seq = window.__spotSeq; }); return r; }; });
  await p.click('#t-mesa'); await p.waitForTimeout(2500);
  const sels = ['[data-cartao-enviar]', '[data-mesa-enviar]'], vistos = [];
  // 15/12 (Mesa nova): um dia por vez; passa por todos os dias (‹) para conferir os cards da semana inteira
  for (let dia = 0; dia < 40; dia++) {
  if (dia > 0) { const foi = await p.evaluate(() => { const bt = document.querySelector('[data-mesa-ir][aria-label="Dia anterior"]'); if (!bt || bt.disabled) return false; bt.click(); return true; }); if (!foi) break; await p.waitForTimeout(500); }
  for (const sel of sels) {
    const n = await p.locator(sel).count();
    for (let i = 0; i < n; i++) {
      await p.evaluate(() => { window.__seq = null; });
      await p.evaluate(a => document.querySelectorAll(a[0])[a[1]].click(), [sel, i]);
      const s = await p.waitForFunction(() => window.__seq, null, { timeout: 15000 }).then(h => h.jsonValue()).catch(() => null);
      await p.evaluate(() => { const x = document.querySelector('#folha [data-fechar]'); if (x) x.click(); }); await p.waitForTimeout(200);
      if (!s) continue;
      vistos.push(s.capa); const antes = falhas; const C = s.cheia, cp = pal(s.capa), T = s.telas, nome = '"' + s.capa + '"';
      T.forEach((t, k) => {
        const ps = t.pecas.filter(q => !q.pe);
        ps.forEach(q => { if (q.titulo && q.tx && pal(q.tx).every(w => cp.includes(w))) erro(nome + ': tela ' + (k + 1) + ' repete a capa ("' + q.tx + '")'); });
        if (k > 0 && ps.length && ps.every(q => q.titulo)) erro(nome + ': tela ' + (k + 1) + ' só com título');
        if (k > 0 && ps.length && !ps[0].nova && !ps[0].bloco && t.usado < C * .3) erro(nome + ': tela ' + (k + 1) + ' quase vazia (' + Math.round(t.usado) + ' de ' + C + ')');
        if (k > 1 && ps.length && !ps[0].nova && !ps.some(q => q.bloco)) {
          const ant = T[k - 1].pecas.filter(q => !q.pe);
          if (ant.length && !ant.some(q => q.bloco) && T[k - 1].usado + t.usado <= C) erro(nome + ': telas ' + k + ' e ' + (k + 1) + ' cabem numa só');
        }
      });
      if (falhas > antes) console.log('   telas de ' + nome + ': ' + T.map((t, k) => (k + 1) + '=' + Math.round(t.usado) + '/' + Math.round(t.cap) + '[' + t.pecas.map(q => Math.round(q.h) + (q.titulo ? 't' : q.nova ? 'n' : q.pe ? 'f' : '')).join(',') + ']').join(' '));
      // 15/12 (Diego): Viés com hierarquia (sentido grande), sem a data repetida no título e com o aviso pequeno no pé
      if (/^expectativa do d[óo]lar/i.test(s.capa) && !T[T.length - 1].pecas.some(q => q.aviso) && !T.some(t => t.pecas.some(q => q.aviso))) erro(nome + ': Expectativa do dólar sem o aviso no pé');
      if (/^vi[ée]s para a abertura/i.test(s.capa)) {
        const ps = T.flatMap(t => t.pecas);
        if (/\d{1,2}\/\d{1,2}|atualizad/i.test(s.capa)) erro(nome + ': a data se repete no título do Viés');
        if (!ps.some(q => q.vies)) erro(nome + ': Viés sem o sentido do dólar em destaque');
        if (!T[T.length - 1].pecas.some(q => q.aviso)) erro(nome + ': Viés sem o aviso no pé');
        if (T.length > 1) erro(nome + ': Viés em ' + T.length + ' telas (cabe em uma)');
      }
      if (/^ata do copom · resultado/i.test(s.capa) && T.length > 4) erro(nome + ': ' + T.length + ' telas (cabe em 4 com "O que é o Copom?")');
    }
  }
  }
  console.log('cards conferidos:', vistos.length);
  // a edição fixa tem de cobrir os tipos que o Diego mais posta
  [/vi[ée]s para a abertura/i, /copom/i, /fed/i, /focus/i, /por que o d[óo]lar (subiu|caiu)/i, /agenda do c[âa]mbio/i, /payroll/i, /ipca/i, /fechamento/i, /grandes/i].forEach(re => { if (!vistos.some(v => re.test(v))) erro('nenhum card de ' + re); });
  if (vistos.length < 100) erro('poucos cards conferidos: ' + vistos.length);
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
