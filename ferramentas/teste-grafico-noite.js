// 17/12 noite (Diego no TestFlight, quatro pontos):
// 1) "o app mostra queda de 1,94%, na internet está 1,59%": a base da variação era o preço de ontem às 17h (5,776)
//    guardado pela rotina; o fechamento de verdade é o último preço que o servidor gravou ontem (até as 18h).
// 2) "de manhã diz que a partir das 9h tem gráfico, mas às 7h já começa uma linha reta": nada antes das 9h entra
//    na linha do Dia; até o 1º preço do pregão ficam a escala, a linha de ontem e os fatos da manhã, com a nota.
// 3) "o alerta não pode encobrir a linha azul do gráfico": a etiqueta do alerta procura um trecho livre.
// 4) "o candle amarelo e o encaminhar estão muito grandes e você sumiu com o +": Semana, Mês e Ano com os mesmos
//    botões do Dia e o + que abre a faixa do período.
// Dados reais de 17/12 (fixtures), iPhone do Diego (402 x 777).
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FX = n => fs.readFileSync(path.join(__dirname, 'fixtures', n));
const APP = process.env.APP || 'http://localhost:8765/app/', SHOT = process.env.SHOT || '';
// a linha que o servidor gravou ontem (16/12): fechou às 18h em 5,7627; às 17h estava em 5,776
const ONTEM = { dia: '2026-12-16', pontos: [['09:00', 5.79], ['12:00', 5.77], ['17:00', 5.776], ['17:30', 5.768], ['18:00', 5.7627]].map(([h, v]) => ({ em: '2026-12-16T' + h + ':00-03:00', valor: v })) };
async function abrir(b, o) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 777 }, serviceWorkers: 'block' });
  const hoje = JSON.parse(FX(o.hoje || 'hoje-mesa-2026-12-17.json')); if (o.mexer) o.mexer(hoje);
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(hoje) }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: o.diego ? FX(o.diego) : '{}' }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => o.viva ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: o.viva }) }) : r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/serie' && u.searchParams.get('dia') === '2026-12-16') return o.semOntem ? r.abort() : r.fulfill({ contentType: 'application/json', body: JSON.stringify(ONTEM) });
    if (u.pathname === '/serie') return r.fulfill({ contentType: 'application/json', body: JSON.stringify(o.serieHoje || { dia: '', pontos: [] }) });
    return r.fulfill({ contentType: 'application/json', body: '{}' });
  });
  await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date(o.hora).getTime() });
  await p.addInitScript(al => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 }));
    if (al) localStorage.setItem('spot-alertas', JSON.stringify(al)); }, o.alertas || null);
  await p.goto(APP); await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.clock.runFor(4000); await p.waitForTimeout(200); }
  return { p, ctx };
}
const selo = p => p.evaluate(() => { const e = [...document.querySelectorAll('#p-agora .selo-var, #p-agora [class*="selo"]')].find(x => /\d,\d{2}%/.test(x.textContent) && x.offsetWidth); return e ? e.textContent.trim() : null; });
// a linha azul passa por dentro da caixa da etiqueta do alerta? (amostra o caminho da linha)
const cobre = p => p.evaluate(() => {
  const svg = document.querySelector('#fig svg'), ln = svg && svg.querySelector('path.linha'), tags = svg ? [...svg.querySelectorAll('.aviso-tag rect')] : [];
  if (!ln || !tags.length) return { tags: tags.length, cobre: null };
  const L = ln.getTotalLength(), pts = []; for (let i = 0; i <= 600; i++) pts.push(ln.getPointAtLength(L * i / 600));
  const cob = tags.some(r => { const x = +r.getAttribute('x'), y = +r.getAttribute('y'), w = +r.getAttribute('width'), h = +r.getAttribute('height');
    return pts.some(q => q.x >= x && q.x <= x + w && q.y >= y && q.y <= y + h); });
  return { tags: tags.length, cobre: cob };
});
(async () => { const b = await chromium.launch();
  // 1) base da variação: 18h, 5,6639. Contra o fechamento de ontem do servidor (5,7627) = 1,71%, e não 1,94%
  { const { p, ctx } = await abrir(b, { hora: '2026-12-17T18:36:00-03:00', viva: { bid: '5.6639', pctChange: '-1.94', low: '5.65', high: '5.78', create_date: '2026-12-17 18:00:00' } });
    const s = await selo(p); ok(s && /1,71%/.test(s), 'variação contra o fechamento de ontem do servidor: ' + s);
    const fe = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-fech-ontem') || 'null'));
    ok(fe && fe.valor === 5.7627 && fe.dia === '2026-12-16', 'fechamento de ontem guardado no aparelho (' + (fe && fe.valor) + ')');
    await ctx.close(); }
  // sem a cotação ao vivo, o ponto do servidor usa a mesma base
  { const { p, ctx } = await abrir(b, { hora: '2026-12-17T18:36:00-03:00', serieHoje: { dia: '2026-12-17', pontos: [{ em: '2026-12-17T09:00:00-03:00', valor: 5.73 }, { em: '2026-12-17T18:00:00-03:00', valor: 5.6639 }] } });
    const s = await selo(p); ok(s && /1,71%/.test(s), 'sem a cotação ao vivo, a do servidor tem a mesma base: ' + s); await ctx.close(); }
  // sem a linha de ontem no servidor, fica a base de antes (nada quebra)
  { const { p, ctx } = await abrir(b, { hora: '2026-12-17T18:36:00-03:00', semOntem: true, viva: { bid: '5.6639', pctChange: '-1.70', low: '5.65', high: '5.78', create_date: '2026-12-17 18:00:00' } });
    const s = await selo(p); ok(s && /1,70%/.test(s), 'sem a linha de ontem, fica a variação da fonte: ' + s); await ctx.close(); }
  // 2) manhã: às 7h com um preço das 5h13 (madrugada) não há linha; há escala, linha de ontem, fatos e a nota
  for (const caso of [{ h: '07:10', pts: [['05:13', 5.7559]], nota: /começa às 9h/ }, { h: '09:02', pts: [['05:13', 5.7559], ['07:20', 5.7558]], nota: /1º preço/ }]) {
    const { p, ctx } = await abrir(b, { hoje: 'hoje-manha-2026-12-17.json', hora: '2026-12-17T' + caso.h + ':00-03:00', alertas: [{ valor: 5.75, dir: 'abaixo' }],
      mexer: d => { d.serie = caso.pts.map(([h, v]) => ({ id: 'p' + h, em: '2026-12-17T' + h + ':00-03:00', valor: v, casas: 4, fonte: 'Mercado', url: null, evento: null })); d.cotacao.valor = caso.pts[caso.pts.length - 1][1]; d.cotacao.observadoEm = '2026-12-17T' + caso.pts[caso.pts.length - 1][0] + ':00-03:00'; } });
    const r = await p.evaluate(() => { const svg = document.querySelector('#fig svg'), sb = svg.getBoundingClientRect();
      const taxas = [...svg.querySelectorAll('text')].filter(t => /^\d,\d{2,3}$/.test(t.textContent.trim()) && t.getBoundingClientRect().left >= sb.left - 1);
      const nota = svg.querySelector('text.pre-ab');
      return { linha: !!svg.querySelector('path.linha'), espera: !!svg.querySelector('path.linha-espera'), ontem: !!svg.querySelector('line.ontem'), taxas: taxas.length,
        nota: nota ? nota.textContent : '', fatos: svg.querySelectorAll('.market-point.fato').length,
        // a etiqueta do alerta (5,750, abaixo da escala) não encosta nos rótulos das horas
        horas: (() => { const t = svg.querySelector('.aviso-tag rect'); if (!t) return null; const a = t.getBoundingClientRect();
          return [...svg.querySelectorAll('text')].filter(x => /^\d{1,2}h$/.test(x.textContent.trim())).some(x => { const q = x.getBoundingClientRect(); return q.left < a.right && q.right > a.left && q.top < a.bottom && q.bottom > a.top; }); })() };
    });
    if (SHOT) await p.screenshot({ path: SHOT + '-manha-' + caso.h.replace(':', '') + '.png' });
    ok(!r.linha && !r.espera, caso.h + ': nenhuma linha antes do 1º preço do pregão');
    ok(caso.nota.test(r.nota), caso.h + ': nota "' + r.nota + '"');
    ok(r.ontem && r.taxas >= 2, caso.h + ': escala (' + r.taxas + ' taxas) e linha de ontem');
    ok(r.fatos >= 2, caso.h + ': fatos da manhã no gráfico (' + r.fatos + ')');
    ok(r.horas === false, caso.h + ': etiqueta do alerta abaixo da escala não cobre as horas (' + r.horas + ')');
    await ctx.close();
  }
  // depois das 9h a linha começa no 1º preço do pregão (o das 5h13 fica fora)
  { const { p, ctx } = await abrir(b, { hoje: 'hoje-manha-2026-12-17.json', hora: '2026-12-17T10:30:00-03:00',
      mexer: d => { d.serie = [['05:13', 5.7559], ['09:05', 5.741], ['09:40', 5.735], ['10:20', 5.738]].map(([h, v]) => ({ id: 'p' + h, em: '2026-12-17T' + h + ':00-03:00', valor: v, casas: 4, fonte: 'Mercado', url: null, evento: null })); d.cotacao.valor = 5.738; d.cotacao.observadoEm = '2026-12-17T10:20:00-03:00'; } });
    const r = await p.evaluate(() => { const svg = document.querySelector('#fig svg'), ln = svg.querySelector('path.linha'); if (!ln) return null;
      const x0 = +ln.getAttribute('d').match(/^M([\d.]+)/)[1], t9 = [...svg.querySelectorAll('text')].find(t => t.textContent.trim() === '9h');
      return { x0, x9: t9 ? +t9.getAttribute('x') : null, n: (ln.getAttribute('d').match(/[ML]/g) || []).length }; });
    ok(r && r.x9 != null && r.x0 >= r.x9 - 1 && r.n === 3, 'às 10h30 a linha começa no preço das 9h05 (' + JSON.stringify(r) + ')');
    await ctx.close(); }
  // 3) e 4) alerta em 5,780 com os dados de 17/12: a etiqueta não cobre a linha na Semana e no Ano; botões iguais aos do Dia
  { const { p, ctx } = await abrir(b, { hora: '2026-12-17T18:36:00-03:00', diego: 'diego-mesa-2026-12-17.json', alertas: [{ valor: 5.78, dir: 'acima' }],
      viva: { bid: '5.6639', pctChange: '-1.94', low: '5.65', high: '5.78', create_date: '2026-12-17 18:00:00' } });
    const tam = () => p.evaluate(() => [...document.querySelectorAll('#p-agora .fita button')].filter(x => x.offsetWidth && (x.matches('.graf-env') || x.matches('.stats-dobra'))).map(x => Math.round(x.getBoundingClientRect().width)));
    const dia = await tam();
    for (const m of ['semana', 'mes', 'ano']) {
      await p.click('[data-fita="' + m + '"]'); await p.waitForTimeout(1000);
      const t = await tam(); ok(t.length === 3 && t.every((w, i) => w === dia[i]), m + ': 3 botões do mesmo tamanho do Dia (' + t.join(',') + ' x ' + dia.join(',') + ')');
      if (m !== 'mes') { const c = await cobre(p); ok(c.tags >= 1 && c.cobre === false, m + ': a etiqueta do alerta não cobre a linha (' + JSON.stringify(c) + ')'); }
      await p.click('[data-dobra-per]'); await p.waitForTimeout(300);
      const st = await p.evaluate(() => { const e = document.querySelector('.per-stats'); return e && e.offsetHeight ? [...e.children].map(x => x.textContent) : []; });
      // 17/12 noite (Diego): igual ao app da loja, sem caixa preta; e a faixa escrita no rodapé some com o + aberto
      const vis = await p.evaluate(() => { const e = document.querySelector('.per-stats'), f = document.querySelector('.fita-semana');
        return { fundo: getComputedStyle(e).backgroundColor, faixa: getComputedStyle(f.querySelector('b')).visibility + '/' + getComputedStyle(f.querySelector('span')).visibility }; });
      ok(/rgba\(0, 0, 0, 0\)|transparent/.test(vis.fundo), m + ': a faixa aberta fica no azul do gráfico, sem caixa preta (' + vis.fundo + ')');
      ok(vis.faixa === 'hidden/hidden', m + ': com o + aberto, a faixa escrita no rodapé some (' + vis.faixa + ')');
      ok(st.length === 4 && /Início/.test(st[0]) && /Mínima/.test(st[1]) && /Máxima/.test(st[2]) && /Variação\s*[▲▼]?\d/.test(st[3]), m + ': o + abre a faixa do período (' + st.join(' | ') + ')');
      if (SHOT) await p.screenshot({ path: SHOT + '-' + m + '.png' });
      await p.click('[data-dobra-per]'); await p.waitForTimeout(200);
      ok(await p.evaluate(() => getComputedStyle(document.querySelector('.fita-semana b')).visibility === 'visible'), m + ': fechado o +, a faixa escrita volta');
    }
    await ctx.close(); }
  console.log('falhas: ' + falhas); await b.close(); process.exit(falhas ? 1 : 0);
})();
