// Conta do topo da Agora (09/12, bug do Diego): mudou o valor/vencimento e o topo seguia com US$ 50 mil;
// e "a menos que em 08/12" no próprio dia 08/12 parecia ontem.
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const AGORA = new Date('2026-12-08T22:30:00-03:00').getTime(), H = 3600e3;
async function abrir(b, dados) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: AGORA });
  await p.addInitScript((d) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1}'); localStorage.setItem('spot-apelido', 'diego');
    for (const k in d) localStorage.setItem(k, JSON.stringify(d[k])); }, dados);
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
  return { p, ctx };
}
// 15/12 (Diego, Agora nova): a conta saiu do topo e foi para o cartão Meu dólar; a leitura é a mesma (rótulo falado do cartão)
const topo = p => p.evaluate(() => { const e = document.querySelector('.ct-topo'); if (e) return e.textContent.replace(/\s+/g, ' '); const m = document.querySelector('.ag2-meu'); return m ? (m.getAttribute('aria-label') || '').replace(/\s+/g, ' ') : ''; });
(async () => { const b = await chromium.launch();
  // 1) perfil antigo de 50 mil e vencimento de 100 mil anotado depois: vale o vencimento
  let { p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', valor: 50000, cotAnotada: 5.70, em: AGORA - 72 * H }, 'spot-vencs': [{ id: 'v1', lado: 'paga', valor: 100000, data: '2027-01-01', desc: '', cotAnotada: 5.70, em: AGORA - 2 * H }] });
  let t = await topo(p); ok(/US\$ 100 mil de 01\/01 custariam hoje/.test(t), 'vencimento anotado por último aparece no topo: ' + t);
  ok(/desde as 20h30/.test(t), 'anotado hoje diz a hora, não a data: ' + t);
  // 2) 17/12 (Diego escolheu: "o Meu dólar deve mostrar o do primeiro vencimento"): com uma conta com data, o cartão mostra
  // ESSA conta, a mesma da aba Meu dólar, mesmo que outro valor (perfil ou "Fazer a conta") tenha sido mexido depois
  await p.evaluate((a) => { localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', valor: 200000, cotAnotada: 5.70, em: a })); localStorage.setItem('spot-calc', JSON.stringify({ tipo: 'pagar', valor: 1000000, moeda: 'USD', cotAnotada: 5.70, em: a })); document.dispatchEvent(new Event('visibilitychange')); }, AGORA - 60e3);
  await p.waitForTimeout(800); t = await topo(p); ok(/US\$ 100 mil de 01\/01 custariam hoje/.test(t), 'perfil e "Fazer a conta" mexidos depois: o cartão segue na conta que vence primeiro: ' + t);
  // 3) depois de recarregar, continua a mesma conta, e é a mesma que a aba Meu dólar mostra no alto
  await p.reload(); await p.waitForTimeout(5000); t = await topo(p); ok(/US\$ 100 mil de 01\/01/.test(t), 'depois de fechar e abrir, segue a conta que vence primeiro: ' + t);
  await p.click('#t-meu'); await p.waitForTimeout(1200);
  const aba = await p.evaluate(() => { const h = document.querySelector('#p-meu .mu-hero'); return h ? h.textContent.replace(/\s+/g, ' ') : ''; });
  ok(/100/.test(aba) && !/200/.test(aba.split('Próximos')[0]), 'a aba Meu dólar mostra a mesma conta do cartão: ' + aba.slice(0, 90));
  await ctx.close();
  // 3b) sem nenhuma conta com data, a regra de 09/12 continua: mudou o valor anotado, o cartão acompanha
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', valor: 50000, cotAnotada: 5.70, em: AGORA - 72 * H } }));
  await p.evaluate((a) => { localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', valor: 200000, cotAnotada: 5.70, em: a })); document.dispatchEvent(new Event('visibilitychange')); }, AGORA - 60e3);
  await p.waitForTimeout(800); t = await topo(p); ok(/US\$ 200 mil custariam hoje/.test(t), 'sem conta com data, ao voltar ao app o cartão usa o valor novo: ' + t);
  await ctx.close();
  // 4) anotado ontem e há 3 dias
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', valor: 50000, cotAnotada: 5.60, em: AGORA - 24 * H } }));
  t = await topo(p); ok(/desde ontem/.test(t), 'anotado ontem diz "ontem": ' + t); await ctx.close();
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'recebe', valor: 50000, cotAnotada: 5.60, em: AGORA - 72 * H } }));
  t = await topo(p); ok(/desde 05\/12/.test(t) && /valeriam hoje/.test(t), 'anotado há dias diz a data (e "valeriam"): ' + t); await ctx.close();
  // 5) vencimento que já passou não vale
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', valor: 50000, cotAnotada: 5.60, em: AGORA - 72 * H }, 'spot-vencs': [{ id: 'v2', lado: 'paga', valor: 90000, data: '2026-12-01', cotAnotada: 5.6, em: AGORA - H }] }));
  t = await topo(p); ok(/US\$ 50 mil custariam/.test(t), 'vencimento vencido não toma o topo: ' + t); await ctx.close();
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
