// 13/12 (Diego, iPhone): com US$ 350 mil anotados para 11/03 (compra de imóvel), a Checklist dizia "Anote em Meu dólar",
// como se nada estivesse anotado (só valia conta até 30 dias). E mudar o valor não chegava lá.
// Este teste garante que a checklist (e a resposta "Meus vencimentos") leem as contas que já existem, longe ou perto,
// com ou sem data, e acompanham a edição.
// Uso: servidor local na raiz (python3 -m http.server 8765) e node ferramentas/teste-checklist-conta.js
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const AGORA = new Date('2026-12-11T11:30:00-03:00').getTime();
const PERFIL = { objetivo: 'imovel', lado: 'paga', valor: 0, moeda: 'USD' };
async function abrir(b, ls) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.7445', pctChange: '-0.3', low: '5.73', high: '5.76', create_date: '2026-12-11 11:29:30' } }) }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  await ctx.route('**/goatcounter.com/**', r => r.fulfill({ status: 204, body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: AGORA });
  await p.addInitScript((ls) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1}');
    localStorage.setItem('spot-recados', JSON.stringify({ dia: '2026-12-11', calar: true, ja: {}, n: 0, ult: 0 }));
    for (const k in ls) localStorage.setItem(k, JSON.stringify(ls[k])); }, ls);
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4500);
  return { p, ctx };
}
const folha = (p) => p.evaluate(() => [...document.querySelectorAll('.folha .ck-cab h3, .folha .ck-cab p, .folha .pp-folha')].map(x => x.textContent).join(' ').replace(/\s+/g, ' '));
async function abrirCheck(p) { await p.evaluate(() => { const f = document.querySelector('[data-fechar]'); if (f) f.click(); }); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#t-check').click()); await p.waitForTimeout(900); return folha(p); }
(async () => { const b = await chromium.launch();
  // 1) a conta do print do Diego: US$ 350 mil para 11/03 (90 dias), lado compra de imóvel
  let { p, ctx } = await abrir(b, { 'spot-perfil': PERFIL, 'spot-vencs': [{ id: 'v1', origem: 'inicio', tipo: 'pagar', lado: 'paga', valor: 350000, moeda: 'USD', data: '2027-03-11', cotAnotada: 5.75, em: AGORA }] });
  let t = await abrirCheck(p);
  ok(!/Anote em Meu dólar/.test(t), 'conta a 90 dias: a checklist não pede para anotar de novo');
  ok(/US\$ 350 mil/.test(t) && /11\/03/.test(t) && /em 90 dias/.test(t), 'a checklist usa o valor e a data da conta: ' + t.slice(0, 160));
  ok(/imóvel/i.test(t), 'a checklist é a do lado escolhido (imóvel)');
  const abertos = await p.evaluate(() => [...document.querySelectorAll('.pp-c')].filter(x => !x.disabled).length), fechados = await p.evaluate(() => [...document.querySelectorAll('.pp-c')].filter(x => x.disabled).length);
  // 15/12 (Diego, redesenho): "O usuário não deve ser bloqueado em nada" — sem cadeado; cada fase tem o seu despertador.
  const nova = await p.evaluate(() => document.body.classList.contains('ag2'));
  if (nova) {
    const alarmes = await p.evaluate(() => document.querySelectorAll('.folha [data-ck-alarme]').length);
    ok(abertos > 0 && fechados === 0, 'longe da data: nenhuma fase bloqueada (' + abertos + ' abertos, ' + fechados + ' fechados)');
    ok(alarmes >= 2, 'cada fase tem botão de alerta (' + alarmes + ')');
  } else ok(abertos > 0 && fechados > 0, 'longe da data: "Com antecedência" já abre (' + abertos + ') e o resto espera (' + fechados + ')');
  // 2) editar valor e data no Meu dólar chega à checklist
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('spot-vencs')); l[0].valor = 420000; l[0].data = '2027-01-05'; l[0].editadoEm = Date.now(); localStorage.setItem('spot-vencs', JSON.stringify(l)); });
  t = await abrirCheck(p);
  ok(/US\$ 420 mil/.test(t) && /05\/01/.test(t) && !/350 mil/.test(t), 'depois de editar, a checklist mostra o valor e a data novos');
  await ctx.close();
  // 3) conta sem data: pede a data, não pede para anotar, e o botão abre a própria conta
  ({ p, ctx } = await abrir(b, { 'spot-perfil': PERFIL, 'spot-vencs': [{ id: 'v2', origem: 'inicio', tipo: 'pagar', lado: 'paga', valor: 350000, moeda: 'USD', data: '', cotAnotada: 5.75, em: AGORA }] }));
  ok(!(await p.evaluate(() => !!document.querySelector('.aviso-g.on'))), 'conta sem data não dispara aviso de vencimento');
  t = await abrirCheck(p);
  ok(/US\$ 350 mil/.test(t) && /sem data/.test(t) && !/Anote em Meu dólar/.test(t), 'conta sem data: a checklist pede a data da conta que existe');
  await p.click('[data-check-meu]'); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !!document.querySelector('#md .md-item.on #f-data')), '"Pôr a data" abre a própria conta para editar');
  await ctx.close();
  // 4) só o valor da tela de entrada (perfil, sem data): o mesmo
  ({ p, ctx } = await abrir(b, { 'spot-perfil': Object.assign({}, PERFIL, { valor: 80000 }) }));
  t = await abrirCheck(p);
  ok(/US\$ 80 mil/.test(t) && /sem data/.test(t), 'valor da entrada sem data: a checklist reconhece');
  await ctx.close();
  // 5) sem nada anotado: aí sim, convida a anotar
  ({ p, ctx } = await abrir(b, { 'spot-perfil': PERFIL }));
  t = await abrirCheck(p);
  ok(/Anote em Meu objetivo/.test(t), 'sem conta nenhuma: convida a anotar');
  await ctx.close();
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'TUDO CERTO'); process.exit(falhas ? 1 : 0);
})();
