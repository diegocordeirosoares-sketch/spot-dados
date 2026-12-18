// 17/12 noite (Diego no TestFlight, com 3 contas anotadas): "quando clico em Seu dólar só mostra os 300 mil; os outros
// vencimentos só aparecem lá embaixo. O usuário não sabe que tem mais." E "o sistema deixou anotar uma data que já passou".
// Confere: o cartão Seu dólar mostra a conta que vence primeiro em destaque e, no pé, quantas contas há e quanto somam;
// tocar no cartão abre o Meu dólar com TODAS as contas; tocar numa conta abre a Sua conta dela, com volta para a lista;
// um item de Próximos vencimentos abre direto a Sua conta; conta nova com data no passado não é anotada.
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FX = n => fs.readFileSync(path.join(__dirname, 'fixtures', n));
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 777 }, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: FX('hoje-mesa-2026-12-17.json') }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: FX('diego-mesa-2026-12-17.json') }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-17T19:36:00-03:00').getTime() });
  await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 }));
    const em = new Date('2026-12-13T12:00:00-03:00').getTime();
    localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'imovel', valor: 0, cotAnotada: 5.7445, em }));
    localStorage.setItem('spot-vencs', JSON.stringify([
      { id: 'v0', tipo: 'pagar', lado: 'paga', valor: 1000000, data: '2026-12-10', desc: '', cotAnotada: 5.70, em },
      { id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-02-10', desc: 'Casa Miami', cotAnotada: 5.7445, em },
      { id: 'v2', tipo: 'viagem', lado: 'paga', valor: 350000, data: '2027-03-11', desc: '', cotAnotada: 5.7613, em }])); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.clock.runFor(4000); await p.waitForTimeout(200); }
  await p.click('#t-meu'); await p.waitForTimeout(1200);
  const hero = await p.evaluate(() => { const h = document.querySelector('#p-meu .mu-hero'), t = h && h.querySelector('.mu-todas'), r = x => x.getBoundingClientRect();
    return { v: h && h.querySelector('.mu-v').textContent, todas: t ? t.textContent : '', visivel: !!t && r(t).bottom <= window.innerHeight && r(t).height > 0, dentro: !!t && r(t).bottom <= r(h).bottom + 1 }; });
  ok(/300/.test(hero.v), 'cartão Seu dólar com a conta que vence primeiro em destaque (' + hero.v + ')');
  ok(/2 contas/.test(hero.todas) && /650 mil/.test(hero.todas) && /Ver todas/.test(hero.todas), 'pé do cartão diz que há 2 contas que somam US$ 650 mil (' + hero.todas + ')');
  ok(hero.visivel && hero.dentro, 'o pé aparece na tela, dentro do cartão');
  // 18/12 (Diego, TestFlight): o título da aba e da lista é "Meu objetivo", não "Meu dólar"
  const tit = await p.evaluate(() => (document.querySelector('#p-meu .mu-cab h1') || {}).textContent);
  ok(tit === 'Meu objetivo', 'título da aba é "Meu objetivo" (' + tit + ')');
  const blt = await p.evaluate(() => (document.querySelector('#p-meu .mu-bloco.fixo .mu-bh b') || {}).textContent);
  ok(blt === 'O objetivo', 'o bloco da conta se chama "O objetivo" (' + blt + ')');
  await p.click('#p-meu .mu-hero'); await p.waitForTimeout(900);
  let r = await p.evaluate(() => ({ t: document.querySelector('#md h3').textContent, n: document.querySelectorAll('#md [data-md-abrir]').length }));
  ok(r.t === 'Meu objetivo' && r.n === 3, 'tocar no cartão abre o Meu objetivo com todas as contas (' + r.t + ', ' + r.n + ')');
  // 18/12 (Diego): a lista usa a mesma folhinha da Sua conta (mês, dia e dia da semana), não a caixinha "10 DEZ"
  r = await p.evaluate(() => [...document.querySelectorAll('#md .md-linha')].map(l => { const f = l.querySelector('.fdata'); return f ? [...f.children].map(c => c.textContent).join('|') : 'sem folhinha'; }));
  ok(r.length === 3 && r.every(x => /^[A-Z]{3}\|\d{1,2}\|[A-Z]{3}$/.test(x)), 'cada conta da lista tem a folhinha mês | dia | dia da semana (' + r.join(', ') + ')');
  ok(r.indexOf('MAR|11|QUI') >= 0, 'folhinha certa da viagem de 11/03 (QUI)');
  ok(!(await p.$('#md .md-linha .md-dia:not(.md-semdata)')), 'a caixinha antiga de data saiu da lista');
  await p.click('#md [data-md-abrir="v2"]'); await p.waitForTimeout(600);
  r = await p.evaluate(() => ({ t: document.querySelector('#md h3').textContent, c: (document.querySelector('#md .sc-cab') || {}).textContent || '', volta: !!document.querySelector('#md [data-md-voltar]') }));
  ok(r.t === 'Sua conta' && /Viagem/.test(r.c) && r.volta, 'tocar numa conta abre a Sua conta dela, com volta (' + r.c + ')');
  await p.click('#md [data-md-voltar]'); await p.waitForTimeout(500);
  r = await p.evaluate(() => ({ t: document.querySelector('#md h3').textContent, n: document.querySelectorAll('#md [data-md-abrir]').length }));
  ok(r.t === 'Meu objetivo' && r.n === 3, '"Todas as contas" volta para a lista');
  // conta nova com data que já passou
  await p.click('#md [data-md-form="venc"]'); await p.waitForTimeout(500);
  await p.fill('#md #f-valor', '1.000.000'); await p.fill('#md #f-data', '2026-12-10'); await p.click('#md #f-ok'); await p.waitForTimeout(500);
  r = await p.evaluate(() => ({ e: (document.querySelector('#md .md-erro-data') || {}).textContent || '', n: JSON.parse(localStorage.getItem('spot-vencs')).length }));
  ok(r.n === 3 && /já passou/.test(r.e), 'data no passado não é anotada e avisa (' + r.e + ')');
  await p.fill('#md #f-data', '2027-01-20'); await p.click('#md #f-ok'); await p.waitForTimeout(500);
  r = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-vencs')).length);
  ok(r === 4, 'com data à frente, a conta é anotada (' + r + ' contas)');
  await p.click('#folha .folha-x, #folha [data-fechar], .folha-fechar').catch(() => p.keyboard.press('Escape')); await p.waitForTimeout(800);
  // Próximos vencimentos: cada item abre direto a Sua conta daquela conta
  await p.evaluate(() => { const f = document.querySelector('.folha-fundo, #folha'); if (f && f.offsetHeight) { const x = document.querySelector('#folha [aria-label="Fechar"], #folha .x'); if (x) x.click(); } });
  await p.waitForTimeout(600);
  r = await p.evaluate(() => [...document.querySelectorAll('#p-meu .mu-ct')].map(c => !!c.querySelector('.fdata small') && !c.querySelector('.md-dia')));
  ok(r.length > 0 && r.every(Boolean), 'Próximos vencimentos também com a folhinha (' + r.length + ' itens)');
  const it = await p.$('#p-meu [data-mu-conta]:not(.mu-hero)');
  if (it) { await it.scrollIntoViewIfNeeded(); await it.click(); await p.waitForTimeout(800);
    r = await p.evaluate(() => (document.querySelector('#md h3') || {}).textContent);
    ok(r === 'Sua conta', 'item de Próximos vencimentos abre a Sua conta (' + r + ')'); }
  else ok(false, 'há itens em Próximos vencimentos');
  console.log('falhas: ' + falhas); await b.close(); process.exit(falhas ? 1 : 0);
})();
