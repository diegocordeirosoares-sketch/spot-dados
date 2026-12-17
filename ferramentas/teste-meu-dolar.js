// Meu dólar e calculadora (12/12, revisão pedida pelo Diego): moeda de cada conta, totais por lado,
// quem paga e recebe, cores pelo bolso e textos sem promessa de tarifa.
// Uso: servidor local na raiz (python3 -m http.server 8765) e node ferramentas/teste-meu-dolar.js [pasta-das-fotos]
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const AGORA = new Date('2026-12-11T18:30:00-03:00').getTime(), H = 3600e3, FOTOS = process.argv[2];
async function abrir(b, dados) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: AGORA });
  await p.addInitScript((d) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1}');
    localStorage.setItem('spot-venc-avisos', '{"v1":{"calar":1},"v2":{"calar":1},"v3":{"calar":1}}');
    for (const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, dados);
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
  return { p, ctx };
}
const painel = (p, id) => p.evaluate((id) => { const b = document.createElement('button'); b.dataset.pn = id; document.body.appendChild(b); b.click(); b.remove(); }, id);
const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ') : ''; }, sel);
const foto = async (p, nome) => { if (FOTOS) { await p.waitForTimeout(700); await p.screenshot({ path: FOTOS + '/' + nome }); } };
const casa = { id: 'v1', tipo: 'pagar', lado: 'paga', valor: 2000000, moeda: 'BRL', data: '2027-01-01', desc: 'Casa em Orlando', cotAnotada: 5.6, em: AGORA - 72 * H };
const cliente = { id: 'v2', tipo: 'receber', lado: 'recebe', valor: 80000, data: '2027-01-21', desc: 'Cliente EUA', cotAnotada: 5.6, em: AGORA - 48 * H };
const forn = { id: 'v3', tipo: 'pagar', lado: 'paga', valor: 50000, data: '2027-01-10', desc: 'Fornecedor China', cotAnotada: 5.6, em: AGORA - 24 * H };
(async () => { const b = await chromium.launch();
  // 1) o caso do print: R$ 2 milhões a pagar e US$ 80 mil a receber
  let { p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', objetivo: 'imovel', valor: 0, em: AGORA - 96 * H }, 'spot-vencs': [casa, cliente] });
  await painel(p, 'vencs'); await p.waitForTimeout(800);
  let t = await texto(p, '#md');
  ok(/Pago e recebo/.test(t), 'quem anotou os dois lados vê "Pago e recebo": ' + t.slice(0, 40));
  ok(!(await p.$('#md .md-total')), 'uma conta de cada lado: sem total repetido no alto');
  ok(!/US\$ 347,8 mil · hoje R\$ 2\.000\.000/.test(t), 'conta em reais não vira total em dólar');
  await p.click('[data-md-abrir="v1"]'); await p.waitForTimeout(400); await foto(p, '2-meu-dolar-dois-lados.png');
  const cores = await p.evaluate(() => Array.from(document.querySelectorAll('#md .cen-g > div')).map(d => d.className + ':' + d.querySelector('span').textContent));
  ok(cores[0].startsWith('bom:+') && cores[5].startsWith('ruim:−'), 'pagar em reais: dólar caindo compra mais (verde), subindo compra menos (vermelho): ' + cores.join(' '));
  // 17/12 noite (Diego): a conta abre a Sua conta dela; "Todas as contas" volta para a lista
  if (await p.$('#md [data-md-voltar]')) { await p.click('#md [data-md-voltar]'); await p.waitForTimeout(300); }
  await p.click('[data-md-abrir="v2"]'); await p.waitForTimeout(400);
  const cores2 = await p.evaluate(() => Array.from(document.querySelectorAll('#md .cen-g > div')).map(d => d.className + ':' + d.querySelector('span').textContent));
  ok(cores2[0].startsWith('ruim:−') && cores2[5].startsWith('bom:+'), 'receber em dólar: dólar subindo verde: ' + cores2.join(' '));
  // E eu com isso / Na sua mesa: os dois lados
  await ctx.close();
  // 2) duas contas a pagar (uma em reais, outra em dólar) e uma a receber: o total aparece, sem misturar moeda
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', objetivo: 'paga', valor: 0, em: AGORA - 96 * H }, 'spot-vencs': [casa, cliente, forn] }));
  await painel(p, 'vencs'); await p.waitForTimeout(800);
  t = await texto(p, '#md .md-total');
  ok(/A pagar \(2\) ?R\$ 2,3 milhões ?· hoje, tudo em reais/.test(t), 'total a pagar misturado soma em reais: ' + t);
  ok(/A receber ?US\$ 80 mil ?· hoje R\$ [\d.]+/.test(t), 'a receber em dólar: ' + t);
  await foto(p, '3-meu-dolar-total-por-lado.png');
  await ctx.close();
  // 3) duas contas em reais do mesmo lado
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', objetivo: 'paga', valor: 0, em: AGORA - 96 * H }, 'spot-vencs': [casa, Object.assign({}, casa, { id: 'v3', valor: 500000, desc: 'Escola', data: '2027-02-01' })] }));
  await painel(p, 'vencs'); await p.waitForTimeout(800);
  t = await texto(p, '#md .md-total'); ok(/A pagar \(2\) ?R\$ 2,5 milhões ?· hoje compram US\$ [\d,]+ mil/.test(t), 'só reais: total em reais e quanto compram em dólar: ' + t);
  await ctx.close();
  // 4) valor da tela de entrada em reais, ainda sem data: segue em reais em Meu dólar
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', objetivo: 'familia', valor: 30000, moeda: 'BRL', cotAnotada: 5.6, em: AGORA - 24 * H } }));
  await painel(p, 'vencs'); await p.waitForTimeout(800);
  t = await texto(p, '#md .md-lista'); ok(/R\$ 30 mil/.test(t) && !/US\$ 30 mil/.test(t), 'valor sem data em reais continua em reais: ' + t.slice(0, 80));
  await ctx.close();
  // 5) calculadora sem tarifa, sem D+5 e sem "cotação"
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', objetivo: 'paga', valor: 0, em: AGORA - 96 * H }, 'spot-calc': { tipo: 'importacao', valor: 500000, moeda: 'BRL' } }));
  await painel(p, 'conta'); await p.waitForTimeout(800);
  t = await texto(p, '#folha');
  ok(!/Zero na Mesa|banqueiro|D\+5|tarifa|limite de crédito/i.test(t), 'calculadora sem tarifa, D+5 e limite de crédito');
  ok(/Pedir orientação à Mesa/.test(t) && !/Pedir cotação/.test(t), 'botão pede orientação, não cotação');
  const wa = await p.getAttribute('#calc-wa', 'href'); ok(/orienta%C3%A7%C3%A3o/.test(wa) && !/cotar/.test(decodeURIComponent(wa)), 'mensagem do WhatsApp sem "cotar": ' + decodeURIComponent(wa).split('text=')[1]);
  await foto(p, '1-quanto-fica-em-dolar.png');
  await ctx.close();
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
