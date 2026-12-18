// 13/12 (Diego): na entrada e na troca de lado, o valor vem junto com a data; Meu dólar sem "Falar com a Mesa",
// com "Editar valor e data", "Excluir" em vermelho que pede confirmação, e formulário que diz "Nova conta".
// Uso: servidor local na raiz (python3 -m http.server 8765) e node ferramentas/teste-meu-dolar-data.js
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const AGORA = new Date('2026-12-11T11:30:00-03:00').getTime(), H = 3600e3;
async function abrir(b, ls, fresco) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.7445', pctChange: '-0.3', low: '5.73', high: '5.76', create_date: '2026-12-11 11:29:30' } }) }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  await ctx.route('**/goatcounter.com/**', r => r.fulfill({ status: 204, body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: AGORA });
  await p.addInitScript(([ls, fresco]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); if (fresco) return;
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1}');
    localStorage.setItem('spot-recados', JSON.stringify({ dia: '2026-12-11', calar: true, ja: {}, n: 0, ult: 0 }));
    for (const k in ls) localStorage.setItem(k, JSON.stringify(ls[k])); }, [ls, fresco]);
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4500);
  return { p, ctx };
}
const painel = (p, id) => p.evaluate((id) => { const b = document.createElement('button'); b.dataset.pn = id; document.body.appendChild(b); b.click(); b.remove(); }, id);
const opc = (p, t) => p.evaluate((t) => { const o = [...document.querySelectorAll('.sr-opc')].find(x => x.textContent.trim().startsWith(t)); o.click(); }, t);
const ficha = (p, t) => p.evaluate((t) => [...document.querySelectorAll('.sr-ficha')].find(f => f.textContent === t).click(), t);
const vis = (p, s) => p.evaluate((s) => { const e = document.querySelector(s); return !!(e && e.offsetParent); }, s);
const lista = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('spot-vencs') || '[]'));
// 18/12: a entrada pede o nome (aqui pulado) e Pessoa ou Empresa antes do lado
async function ateValor(p, lado) { await p.mouse.click(195, 250); await p.waitForTimeout(1500); await p.click('[data-pular-nome]'); await p.waitForTimeout(900); await p.click('[data-quem="empresa"]'); await p.waitForTimeout(1500); await opc(p, lado); await p.waitForTimeout(400); await opc(p, lado); await p.waitForTimeout(2500); }
(async () => { const b = await chromium.launch();
  // 1) entrada: a ficha não entra mais direto; pede a data, e Entrar só acende com ela
  let { p, ctx } = await abrir(b, {}, true);
  await ateValor(p, 'Pago');
  // 13/12 (Diego, iPhone): o teclado cobria o campo. Digitando, o campo precisa ficar acima da metade de baixo da tela
  await p.focus('[data-dig]'); await p.waitForTimeout(700);
  let fundo = await p.evaluate(() => document.querySelector('[data-dig]').getBoundingClientRect().bottom);
  ok(fundo < 340, 'digitando o valor, o campo fica acima do teclado (termina em ' + Math.round(fundo) + ' px de 844)');
  await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(400);
  await ficha(p, '50 mil'); await p.waitForTimeout(1000);
  await p.focus('[data-qdata]'); await p.waitForTimeout(700);
  fundo = await p.evaluate(() => document.querySelector('[data-qdata]').getBoundingClientRect().bottom);
  ok(fundo < 420, 'escolhendo a data, o campo fica acima do teclado (termina em ' + Math.round(fundo) + ' px)');
  await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(400);
  ok(await vis(p, '[data-qdata]'), 'depois do valor aparece o campo da data');
  ok(/Data do pagamento/.test(await p.textContent('[data-qrot]')), 'rótulo "Data do pagamento"');
  ok(await p.isDisabled('[data-ok3]'), 'sem data o Entrar fica apagado');
  ok(await vis(p, '[data-sem-data]'), 'dá para entrar sem data ("Ainda não sei a data")');
  await p.fill('[data-qdata]', '2027-01-15'); await p.waitForTimeout(200);
  ok(!(await p.isDisabled('[data-ok3]')), 'com data o Entrar acende');
  await p.click('[data-ok3]'); await p.waitForTimeout(4500);
  let l = await lista(p);
  ok(l.length === 1 && l[0].valor === 50000 && l[0].data === '2027-01-15' && l[0].origem === 'inicio' && l[0].lado === 'paga', 'valor e data da entrada viram uma conta com data: ' + JSON.stringify(l));
  const pf = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-perfil')));
  ok(pf && !pf.valor && pf.lado === 'paga', 'o perfil não guarda um segundo valor solto');
  // 2) Meu dólar: sem Falar com a Mesa, Editar e Excluir com confirmação
  await painel(p, 'vencs'); await p.waitForTimeout(900); await p.click('#md .md-linha'); await p.waitForTimeout(400);
  let t = (await p.textContent('#md')).replace(/\s+/g, ' ');
  ok(!/Falar com a Mesa|Fale com a Mesa/.test(t), 'Meu dólar sem "Falar com a Mesa"');
  ok(/Editar valor e data/.test(t) && /Excluir/.test(t) && !/Apagar/.test(t), 'ações: "Editar valor e data" e "Excluir" (sem "Apagar")');
  await p.click('#md [data-md-apagar]'); await p.waitForTimeout(300);
  ok((await lista(p)).length === 1 && /Excluir esta conta\?/.test(await p.textContent('#md')), 'Excluir pede confirmação antes de apagar');
  await p.click('#md [data-md-nao]'); await p.waitForTimeout(300);
  ok((await lista(p)).length === 1, 'Cancelar mantém a conta');
  // 17/12 noite (Diego): a conta abre a Sua conta dela; "Todas as contas" volta para a lista, onde fica o + Anotar
  if (await p.$('#md [data-md-voltar]')) { await p.click('#md [data-md-voltar]'); await p.waitForTimeout(300); }
  await p.click('#md [data-md-form="venc"]'); await p.waitForTimeout(400);
  t = (await p.textContent('#md')).replace(/\s+/g, ' ');
  ok(/Nova conta/.test(t) && /Fica separado do que já está anotado/.test(t), 'formulário diz que é uma conta nova');
  ok(!(await p.$('#md .md-mais')), 'ao abrir a conta nova, a de cima fecha');
  await p.click('#md [data-md-form=""]'); await p.waitForTimeout(300);
  await p.click('#md .md-linha'); await p.waitForTimeout(300); await p.click('#md [data-md-apagar]'); await p.waitForTimeout(200); await p.click('#md [data-md-apagar-sim]'); await p.waitForTimeout(300);
  ok((await lista(p)).length === 0, 'confirmado, a conta sai');
  await ctx.close();
  // 3) troca de lado: valor e data voltam prontos e a conta é substituída, não duplicada
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', objetivo: 'paga', valor: 0, em: AGORA - H }, 'spot-vencs': [{ id: 'v1', origem: 'inicio', tipo: 'pagar', lado: 'paga', valor: 50000, data: '2027-01-15', desc: '', cotAnotada: 5.7, em: AGORA - H }] }));
  await p.evaluate(() => { const b = document.createElement('span'); b.setAttribute('data-meu-lado', ''); document.body.appendChild(b); b.click(); b.remove(); }); await p.waitForTimeout(2000);
  await p.click('[data-quem="empresa"]'); await p.waitForTimeout(1500);
  await opc(p, 'Recebo'); await p.waitForTimeout(400); await opc(p, 'Recebo'); await p.waitForTimeout(2500);
  ok(await p.inputValue('[data-qdata]') === '2027-01-15', 'trocando o lado, a data anotada volta pronta');
  ok(/Data do recebimento/.test(await p.textContent('[data-qrot]')), 'rótulo muda para "Data do recebimento"');
  await p.click('[data-ok3]'); await p.waitForTimeout(4500);
  l = await lista(p); ok(l.length === 1 && l[0].lado === 'recebe' && l[0].data === '2027-01-15', 'a conta da entrada é trocada, sem duplicar: ' + JSON.stringify(l));
  await ctx.close();
  // 4) quem já tinha valor sem data (caso do print): aviso de data em destaque, sem Falar com a Mesa
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', objetivo: 'paga', valor: 300000, cotAnotada: 5.7445, em: AGORA - 10 * H } }));
  await painel(p, 'vencs'); await p.waitForTimeout(900); await p.click('#md .md-linha'); await p.waitForTimeout(400);
  t = (await p.textContent('#md')).replace(/\s+/g, ' ');
  ok(/Falta a data desta conta/.test(t) && !/Falar com a Mesa/.test(t), 'sem data: aviso claro e sem Falar com a Mesa');
  await p.click('#md [data-md-editar]'); await p.waitForTimeout(400);
  ok(await p.inputValue('#f-valor') === '300.000', 'editar mostra o valor para mudar');
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'f-data'), 'o cursor vai direto para a data que falta');
  await ctx.close();
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
