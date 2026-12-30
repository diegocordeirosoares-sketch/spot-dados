// 26/12 (revisão de UX, etapa 1), na loja (app/) e na versão de teste (app-previa/):
// 1) "Fica guardado só neste aparelho" era dito também a quem tem conta por e-mail, que guarda tudo na conta;
// 2) com a internet caída, "ao vivo" e "Atualizado às" ficavam na tela por até 20 min;
// 3) notícia de antes das 9h saía com o preço das 9h (Mesa e Stories).
// Relógio e dados fixos de 21/12, 16h05. Uso: node ferramentas/teste-horario-e-guarda.js   (FOTOS=pasta guarda as telas)
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path');
const FX = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8')), F = process.env.FOTOS, BASE = process.env.BASE || 'http://localhost:8765/';
let falhas = 0; const ok = (c, m, x) => { console.log((c ? 'ok    ' : 'FALHA ') + m + (c || x == null ? '' : ' -> ' + JSON.stringify(x))); if (!c) falhas++; };
const DIA = '2026-12-21', AGORA = Date.parse(DIA + 'T16:05:00-03:00');
const linha = (FX('serie-5min-2026-12.json').dias[DIA] || []).filter(x => x[0] <= '16:05').map(x => ({ em: DIA + 'T' + x[0] + ':00-03:00', valor: x[1] })), ult = linha[linha.length - 1].valor;
function edicao() {
  const h = FX('hoje-2026-12-21.json'), d = FX('diego-2026-12-21.json'), ja = x => Date.parse(x) <= AGORA;
  h.linhaDoTempo = h.linhaDoTempo.filter(x => ja(x.em)); h.fechamento = null; h.serie = h.serie.filter(x => ja(x.em));
  h.agenda.forEach(a => { if (a.resultado && !ja(a.resultado.em)) a.resultado = null; });
  d.textos = (d.textos || []).filter(t => ja(t.publicadoEm || t.criadoEm)); d.audio = null; return { h, d };
}
async function abrir(b, app, o = {}) {
  const { h, d } = edicao(), hora = { v: o.taxaDe || '16:04:40' };
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo' });
  const J = x => r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(typeof x === 'function' ? x() : x) });
  const cot = () => ({ USDBRL: { bid: String(ult), pctChange: '0.05', low: '5.655', high: '5.691', create_date: DIA + ' ' + hora.v } });
  await ctx.route(/\/hoje\.json/, J(h)); await ctx.route(/\/diego\.json/, J(d));
  await ctx.route(/workers\.dev/, r => /\/dolar/.test(r.request().url()) ? J(cot)(r) : /\/serie/.test(r.request().url()) ? J(/dia=/.test(r.request().url()) ? { dia: '', pontos: [] } : { dia: DIA, pontos: linha })(r) : J({})(r));
  await ctx.route(/awesomeapi|workers\.dev\/dolar/, J(cot));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', app, e.message); });
  await p.clock.install({ time: AGORA });
  await p.addInitScript(([ls, agora]) => {
    if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1'));
    S('spot-agora', 'v3'); // a Agora anterior continua por baixo da nova; as frases daqui são dela
    S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 }); S('spot-lembretes', { prox: '2027-12-25', dias: [] }); S('spot-apelido', 'diego'); S('spot-nome', 'Diego');
    S('spot-vencs', [{ id: 'v1', tipo: 'importacao', lado: 'paga', valor: 100000, data: '2027-03-25', cotAnotada: 5.72, em: agora - 3 * 864e5 }]); S('spot-perfil', { quem: 'empresa', lado: 'paga', conta: 'v1', objetivo: 'paga', valor: 0, em: agora - 3 * 864e5 });
    S('spot-alertas', [{ valor: 5.6, dir: 'abaixo', criadoEm: agora - 3 * 864e5 }]);
    for (const k in ls) S(k, ls[k]);
  }, [o.ls || {}, AGORA]);
  await p.goto(BASE + app + '/'); await p.waitForTimeout(4000); return { p, ctx, hora };
}
const horario = p => p.evaluate(() => { const e = document.querySelector('.ag4-quando') || document.querySelector('.atualizado'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
const passar = async (p, min) => { for (let i = 0; i < min; i++) { await p.clock.runFor(60000); await p.waitForTimeout(250); } await p.waitForTimeout(500); };
const foto = async (p, n) => { if (F) await p.screenshot({ path: path.join(F, n + '.png') }); };
(async () => {
  const b = await chromium.launch();
  for (const app of ['app', 'app-previa']) {
    const pv = app === 'app-previa', n = pv ? 'teste: ' : 'loja: ';
    // ---------- o horário da taxa ----------
    let { p, ctx, hora } = await abrir(b, app), t = await horario(p);
    ok(pv ? /16h04 · ao vivo$/.test(t) : /^Atualizado às 16h04/.test(t), n + 'taxa de segundos atrás segue como estava', t); await foto(p, app + '-1-ao-vivo');
    await passar(p, 5); t = await horario(p);
    ok(!/ao vivo/.test(t) && /[Aa]tualizado às 16h04/.test(t) && !/sem conexão/.test(t), n + 'a fonte responde mas o preço não anda há 6 min: diz só a hora', t);
    await ctx.unrouteAll(); await ctx.route('**/*', r => r.abort('internetdisconnected'));
    await passar(p, 3); t = await horario(p);
    ok(!/ao vivo|tualizado/.test(t) && /última taxa às 16h04 · sem conexão$|^Última taxa às 16h04, sem conexão/.test(t), n + 'a internet cai: "sem conexão" em até 3 min (antes: 20)', t); await foto(p, app + '-2-sem-conexao');
    await ctx.close();

    // ---------- notícia de antes das 9h ----------
    ({ p, ctx } = await abrir(b, app)); await p.click('#t-mesa'); await p.waitForTimeout(1500);
    let l = await p.evaluate(() => [...document.querySelectorAll('#p-mesa .me3-li, #mesa-2026-12-21 + ul .ev-mexeu')].map(e => { const h = e.querySelector('.me3-h, .h'), v = e.querySelector('.me3-c > i, .m .p'); return { h: h ? h.textContent.trim() : '', v: v ? v.textContent.trim() : '' }; }));
    const min = h => { const m = /^(\d+)h(\d*)$/.exec(h); return m ? +m[1] * 60 + +(m[2] || 0) : null; };
    const antes = l.filter(x => min(x.h) != null && min(x.h) < 540), dep = l.filter(x => min(x.h) >= 540);
    ok(antes.length > 0 && antes.every(x => !x.v), n + 'na Mesa, ' + antes.length + ' itens de antes das 9h sem preço', l); ok(dep.length > 0 && dep.every(x => /\d,\d{3}/.test(x.v)), n + 'e os ' + dep.length + ' de depois com o preço da hora', dep);
    await p.evaluate(() => { const e = [...document.querySelectorAll('#p-mesa .me3-li, #mesa-2026-12-21 + ul .ev-mexeu')].filter(x => /^[678]h/.test((x.querySelector('.me3-h, .h') || {}).textContent || ''))[0]; if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(400); await foto(p, app + '-3-mesa');
    if (pv) { // os Stories de cada item da lista, um por um
      const n9 = [], q = await p.evaluate(() => document.querySelectorAll('#p-mesa .me3-li').length);
      for (let i = 0; i < q; i++) {
        const h = await p.evaluate(i => { const e = document.querySelectorAll('#p-mesa .me3-li')[i], t = e.querySelector('.me3-h').textContent.trim(); e.click(); return t; }, i); await p.waitForTimeout(700);
        const x = await p.evaluate(() => { const e = document.querySelector('.st-dol'); return e ? e.textContent.replace(/\s+/g, ' ') : ''; }); if (min(h) < 540) n9.push([h, x]);
        if (h === '8h15') await foto(p, app + '-3b-story');
        await p.evaluate(() => { const f = document.querySelector('[data-st-fechar], .st-x, .st-fechar'); if (f) f.click(); }); await p.waitForTimeout(500);
      }
      ok(n9.some(x => /dólar agora/.test(x[1])) && n9.every(x => !/dólar às/.test(x[1])), n + 'os Stories de antes das 9h mostram só o dólar agora', n9);
    }
    await ctx.close();

    // ---------- onde fica guardado ----------
    const nota = async ls => {
      const a = await abrir(b, app, { ls }); if (pv) await a.p.click('#t-meu'); await a.p.waitForTimeout(900);
      if (!pv) { await a.p.evaluate(() => { const x = document.createElement('button'); x.dataset.pn = 'vencs'; document.body.appendChild(x); x.click(); x.remove(); }); await a.p.waitForTimeout(900); }
      const t = await a.p.evaluate(() => [...document.querySelectorAll('.folha-nota')].map(e => e.textContent.trim()).filter(x => /guardado/.test(x)).join(' | '));
      await a.p.evaluate(() => { const e = [...document.querySelectorAll('.folha-nota')].filter(x => /guardado/.test(x.textContent))[0]; if (e) e.scrollIntoView({ block: 'center' }); }); await a.p.waitForTimeout(400);
      return { t, p: a.p, ctx: a.ctx };
    };
    let r = await nota({}); ok(r.t === 'Fica guardado só neste aparelho.', n + 'sem conta: só neste aparelho', r.t); await foto(r.p, app + '-4-sem-conta'); await r.ctx.close();
    r = await nota({ 'spot-conta': { token: 'tk', email: 'a@teste.com' } }); ok(r.t === 'Fica guardado na sua conta, para não se perder se você trocar de aparelho.', n + 'com conta: diz que fica na conta', r.t); await foto(r.p, app + '-5-com-conta'); await r.ctx.close();
    if (pv) { r = await nota({ 'spot-avisos': { ligado: true } }); ok(/^Fica guardado neste aparelho\. Só o preço do alerta vai/.test(r.t), n + 'sem conta e com avisos ligados: diz que o preço do alerta vai ao servidor', r.t); await r.ctx.close(); }
  }
  for (const app of ['app', 'app-previa']) ok(!/A Mesa não recebe esses dados/.test(fs.readFileSync(path.join(__dirname, '..', app, 'painel.js'), 'utf8')), app + ': a promessa antiga saiu do código');
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
