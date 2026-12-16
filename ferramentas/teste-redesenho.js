// Teste do redesenho das abas (15/12, layout do GPT ajustado pelo Diego). Rodar antes de cada subida:
//   (cd <repo> && python3 -m http.server 8765 &) ; node ferramentas/teste-redesenho.js
// 1) Agenda · Vem aí: o próximo evento vem em destaque com a contagem certa (antes havia duas funções contagem()
//    com o mesmo nome e o Vem aí ficava sem "Em 4h10").
// 2) Mesa: um dia por vez (‹ › trocam o dia), filtros do +, nunca a palavra "Análise".
// 3) Card aberto do dado: rótulo, projeção, "No gráfico" e "Enviar".
// 4) Meu dólar (aba): conta mais próxima no alto, as outras embaixo, checklist sem cadeado e alerta por fase.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
async function abrir(b, agora, ls) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego' : 'hoje'; r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n + '-2026-12-15.json'), 'utf8') }); });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ status: 503, body: '' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date(agora) });
  await p.addInitScript(ls => {
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}');
    localStorage.setItem('spot-convite-avisos', '{"n":9,"fim":1}'); localStorage.setItem('spot-convite-perfil', '{"n":9}');
    localStorage.setItem('spot-recados', JSON.stringify({ calar: 1, dia: '2026-12-15', ja: {}, n: 0, ult: 0 }));
    for (const k in ls) localStorage.setItem(k, JSON.stringify(ls[k]));
  }, ls || {});
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(6000);
  return { p, ctx };
}
const texto = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
(async () => {
  const b = await chromium.launch();
  // ---------- 1) Agenda · Vem aí às 11h05: próximo = fala do Fed às 15h15 ----------
  let { p, ctx } = await abrir(b, '2026-12-15T11:05:00-03:00');
  ok(await p.evaluate(() => document.body.classList.contains('ag2')), 'layout novo ligado (body.ag2)');
  await p.click('#t-vem'); await p.waitForTimeout(900);
  const vem = await texto(p, '#p-vem');
  ok(/Agenda · Vem aí/.test(vem), 'título "Agenda · Vem aí"');
  const dest = await texto(p, '.vm-dest');
  ok(/Em 4h10/.test(dest) && /15h15/.test(dest) && /Williams/.test(dest), 'próximo evento em destaque com a contagem "Em 4h10": ' + dest.slice(0, 120));
  ok(/Já divulgados/i.test(vem) && /Ata do Copom/.test(vem), 'já divulgados embaixo (Ata do Copom)');
  ok((vem.match(/15\/12|15 de dezembro/g) || []).length <= 1, 'a data aparece uma vez só');
  // ---------- 2) Mesa: um dia por vez, filtros, sem "Análise" ----------
  await p.click('#t-mesa'); await p.waitForTimeout(1500);
  const d0 = await texto(p, '.mesa-datas');
  ok(/15 de dezembro/.test(d0), 'Mesa abre no dia de hoje: ' + d0);
  ok(!/an[áa]lise/i.test(await texto(p, '#p-mesa')), 'Mesa sem a palavra "Análise" (Diego: "Observações")');
  ok(await p.locator('#p-mesa .mesa-cards .mc').count() >= 1, 'cartões do dia');
  await p.click('#p-mesa [data-mesa-ir][aria-label="Dia anterior"]'); await p.waitForTimeout(700);
  const d1 = await texto(p, '.mesa-datas');
  ok(d1 !== d0 && /14 de dezembro/.test(d1), '‹ troca para o dia anterior: ' + d1);
  await p.click('#p-mesa [data-mesa-ir][aria-label="Próximo dia"]'); await p.waitForTimeout(700);
  await p.click('#p-mesa [data-mesa-filtros]'); await p.waitForTimeout(400);
  ok(await p.locator('#p-mesa [data-mesa-filtro]').count() === 5, 'o + abre 5 filtros (tudo, observações, dados, notícias, áudios e vídeos)');
  const todas = await p.locator('#p-mesa .mesa-lista li').count();
  await p.click('#p-mesa [data-mesa-filtro="dado"]'); await p.waitForTimeout(500);
  const dados = await p.locator('#p-mesa .mesa-lista li').count();
  ok(todas > 0 && dados > 0 && dados < todas, 'filtro "Dados e termômetros" mostra só parte da lista (' + dados + ' de ' + todas + ')');
  // ---------- 3) card aberto do dado (IGP-10, com resultado) ----------
  await p.click('#p-mesa [data-mesa-filtro="tudo"]'); await p.waitForTimeout(400);
  const achou = await p.evaluate(() => { const l = [...document.querySelectorAll('#p-mesa .mesa-lista [data-mesa-item]')].find(x => /IGP-10/.test(x.textContent)); if (l) l.click(); return !!l; });
  ok(achou, 'linha do IGP-10 na Mesa'); await p.waitForTimeout(1200);
  const card = await texto(p, '#folha');
  ok(/Dado divulgado/.test(card) && /IGP-10/.test(card), 'card aberto: rótulo "Dado divulgado" e título');
  ok(/Proje[çc][ãa]o/.test(card), 'card aberto: projeção ao lado do resultado');
  ok(await p.locator('#folha [data-item-grafico]').count() === 1 && /Enviar/.test(card), 'card aberto: botões "No gráfico" e "Enviar"');
  await ctx.close();
  // ---------- 4) Meu dólar ----------
  const AG = Date.parse('2026-12-12T12:00:00-03:00');
  ({ p, ctx } = await abrir(b, '2026-12-15T11:05:00-03:00', {
    'spot-perfil': { lado: 'paga', valor: 0, cotAnotada: 5.745, em: AG },
    'spot-vencs': [{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 250000, moeda: 'USD', data: '2027-01-20', desc: 'Fornecedor China', cotAnotada: 5.7445, em: AG },
      { id: 'v2', tipo: 'viagem', lado: 'paga', valor: 12000, moeda: 'USD', data: '2027-02-10', desc: 'Viagem', cotAnotada: 5.77, em: AG }]
  }));
  await p.click('#t-meu'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => { const s = document.getElementById('p-meu'); return !!s && s.getBoundingClientRect().height > 0; }), 'aba Meu dólar abre');
  const hero = await texto(p, '#p-meu .mu-hero');
  ok(/250 mil/.test(hero) && /20\/01/.test(hero), 'no alto, a conta mais próxima (US$ 250 mil, vence 20/01): ' + hero.slice(0, 100));
  const outras = await texto(p, '#p-meu .mu-contas');
  ok(/Outras contas/.test(outras) && /12 mil/.test(outras) && !/250 mil/.test(outras), 'embaixo, as outras contas (sem repetir a do alto)');
  ok(await p.locator('#p-meu [data-mu-nova]').count() === 1, 'botão + para anotar outra conta');
  ok(await p.locator('#p-meu [disabled], #p-meu .cadeado, #p-meu .ck-trava').count() === 0, 'nada bloqueado (sem cadeado)');
  const al = p.locator('#p-meu [data-ck-alarme]');
  ok(await al.count() >= 1, 'checklist com botão de alerta por fase (' + await al.count() + ')');
  if (await al.count()) {
    const fase = await al.first().getAttribute('data-ck-alarme');
    await al.first().click(); await p.waitForTimeout(500);
    const ls = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-check-alarmes') || '{}'));
    ok(Object.values(ls).some(o => o && o[fase]), 'tocar no despertador liga o aviso da fase ' + fase + ': ' + JSON.stringify(ls));
  }
  await ctx.close();
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
