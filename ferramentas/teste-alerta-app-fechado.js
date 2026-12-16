// 16/12 (Diego): a Laís criou um alerta em R$ 5,760, o dólar foi a R$ 5,757 às 9h40 e nada chegou no topo do celular;
// o aviso só apareceu quando ela abriu o app. Causa: com os avisos desligados, o alerta ficava só no aparelho
// (SpotAvisos.sincronizar não manda nada) e o servidor não tinha o que conferir, mas a folha prometia
// "Com o app fechado, o aviso chega em até 5 minutos". Este teste confere que:
//  1) com os avisos desligados, criar o alerta liga o aviso com o app fechado e manda o alerta ao servidor;
//  2) com os avisos ligados, criar o alerta só sincroniza (não pede permissão de novo);
//  3) a caixinha do alerta diz quando ele só aparece com o app aberto e liga ali mesmo;
//  4) (Diego 16/12) com alerta e avisos desligados, o $pot convida ao abrir, no máximo uma vez por dia, com botão que
//     liga direto; "Agora não" dispensa até o dia seguinte; ligado ou sem alerta, não convida.
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
// SpotAvisos falso: o aparelho "pode" receber, a chamada ligar/sincronizar fica registrada em window.__av
const FALSO = `(function(){
  function ler(){try{return JSON.parse(localStorage.getItem('spot-avisos'))||{};}catch(e){return {};}}
  function gravar(o){localStorage.setItem('spot-avisos',JSON.stringify(o));}
  window.__av=[];
  window.SpotAvisos={nativo:false,abrirAjustes:function(){},situacao:function(){return 'pode';},
    ligado:function(){return !!ler().ligado;},textos:function(){return !!ler().textos;},
    ligar:function(a,t){window.__av.push({f:'ligar',a:JSON.parse(JSON.stringify(a||[])),t:!!t});gravar({ligado:true,textos:!!t});return Promise.resolve({ok:true,teste:201});},
    desligar:function(){gravar({ligado:false});return Promise.resolve();},
    sincronizar:function(a){if(!ler().ligado)return Promise.resolve(null);window.__av.push({f:'sincronizar',a:JSON.parse(JSON.stringify(a||[]))});return Promise.resolve({ok:true});},
    trocarTextos:function(){return Promise.resolve();},puxar:function(){return Promise.resolve(null);}};
})();`;
async function abrir(b, init, relogio) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route('**/app/lib/avisos.js*', r => r.fulfill({ contentType: 'application/javascript', body: FALSO }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  if (relogio) await p.clock.install({ time: Date.now() });
  await p.addInitScript((init) => {
    if (sessionStorage.getItem('pronto')) return; sessionStorage.setItem('pronto', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}');
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ n: 2, ult: 0, fim: 1, diaAlerta: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10) }));
    localStorage.setItem('spot-recados', JSON.stringify({ calar: 1, dia: new Date().toISOString().slice(0, 10), ja: {} }));
    Object.keys(init).forEach(k => localStorage.setItem(k, init[k]));
  }, init);
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4000);
  return { ctx, p };
}
async function criar(p, valor) {
  await p.click('.fita-faixa .graf-alerta'); await p.waitForTimeout(800);
  const nota = await p.textContent('.folha .folha-nota');
  const atual = await p.evaluate(() => { const t = document.querySelector('.folha-sub').textContent.replace(/[^\d,]/g, '').replace(',', '.'); return +t; });
  const v = valor || Math.round(atual * 0.995 * 1000) / 1000;
  await p.fill('#alerta-valor', String(v).replace('.', ',')); await p.click('#alerta-criar'); await p.waitForTimeout(2200);
  return { nota, v };
}
(async () => {
  const b = await chromium.launch();
  // 1) avisos desligados
  let { ctx, p } = await abrir(b, {});
  let r = await criar(p);
  ok(!/Com o app fechado, o aviso chega/.test(r.nota), 'desligado: a nota não promete o aviso com o app fechado (' + r.nota.trim() + ')');
  let av = await p.evaluate(() => window.__av);
  const lig = av.find(x => x.f === 'ligar');
  ok(!!lig, 'desligado: criar o alerta liga o aviso com o app fechado');
  ok(lig && lig.a.some(x => Math.abs(x.valor - r.v) < 0.0005), 'desligado: o alerta criado vai junto para o servidor (' + JSON.stringify(lig && lig.a) + ')');
  ok(lig && lig.t === false, 'desligado: ligar pelo alerta não liga os textos do Diego sozinho');
  ok(await p.evaluate(() => !!(JSON.parse(localStorage.getItem('spot-avisos')) || {}).ligado), 'desligado: depois de criar, o aparelho fica com o aviso ligado');
  await ctx.close();
  // 2) avisos já ligados
  ({ ctx, p } = await abrir(b, { 'spot-avisos': '{"ligado":true,"textos":true}' }));
  r = await criar(p);
  ok(/Com o app fechado, o aviso chega/.test(r.nota), 'ligado: a nota diz que chega com o app fechado');
  av = await p.evaluate(() => window.__av);
  ok(!av.some(x => x.f === 'ligar'), 'ligado: não pede permissão de novo');
  ok(av.some(x => x.f === 'sincronizar' && x.a.some(y => Math.abs(y.valor - r.v) < 0.0005)), 'ligado: o alerta novo é sincronizado com o servidor');
  await ctx.close();
  // 3) alerta antigo, criado com os avisos desligados (o caso da Laís)
  ({ ctx, p } = await abrir(b, { 'spot-alertas': JSON.stringify([{ valor: 5.1, dir: 'abaixo', criadoEm: Date.now() - 3600e3 }]) }));
  await p.click('.fita-faixa .graf-alerta'); await p.waitForTimeout(800);
  const txt = await p.textContent('.folha');
  ok(/só aparece com o app aberto/.test(txt), 'caixinha: avisa que o alerta só aparece com o app aberto');
  const bt = p.locator('[data-ca-ligar]'); ok(await bt.count() === 1, 'caixinha: tem o botão para avisar com o app fechado');
  if (await bt.count()) { await bt.click(); await p.waitForTimeout(500); }
  av = await p.evaluate(() => window.__av);
  ok(av.some(x => x.f === 'ligar' && x.a.some(y => y.valor === 5.1)), 'caixinha: o botão liga e manda o alerta antigo ao servidor');
  await ctx.close();
  // 4) convite diário do $pot
  const ALERTA = JSON.stringify([{ valor: 5.1, dir: 'abaixo', criadoEm: Date.now() - 86400e3 }]);
  const ONTEM = JSON.stringify({ n: 2, ult: 0, fim: 1, diaAlerta: '2000-01-01' });
  const temConvite = p => p.evaluate(() => { const c = document.querySelector('.sp-convite'); return !!(c && c.offsetParent); });
  const esperar = async (p) => { for (let i = 0; i < 40; i++) { if (await temConvite(p)) return true; await p.clock.runFor(2000); await p.waitForTimeout(100); } return temConvite(p); };
  ({ ctx, p } = await abrir(b, { 'spot-alertas': ALERTA, 'spot-convite-avisos': ONTEM }, true));
  ok(await esperar(p), 'convite: com alerta e avisos desligados, o $pot convida ao abrir');
  const tc = await p.evaluate(() => (document.querySelector('.sp-convite') || {}).textContent || '');
  ok(/alerta de R\$ 5,100 só aparece com o app aberto/.test(tc), 'convite: fala do alerta (' + tc.slice(0, 90) + ')');
  await p.click('[data-cvt-sim]'); await p.waitForTimeout(400);
  av = await p.evaluate(() => window.__av);
  ok(av.some(x => x.f === 'ligar' && x.t === false && x.a.some(y => y.valor === 5.1)), 'convite: o botão liga direto e manda o alerta ao servidor');
  await ctx.close();
  ({ ctx, p } = await abrir(b, { 'spot-alertas': ALERTA, 'spot-convite-avisos': ONTEM }, true));
  await esperar(p); await p.click('[data-cvt-nao]'); await p.waitForTimeout(500);
  await p.reload(); await p.waitForTimeout(3000);
  ok(!(await esperar(p)), 'convite: depois de "Agora não", não volta no mesmo dia');
  await p.evaluate(() => { const g = JSON.parse(localStorage.getItem('spot-convite-avisos')); g.diaAlerta = '2000-01-01'; localStorage.setItem('spot-convite-avisos', JSON.stringify(g)); });
  await p.reload(); await p.waitForTimeout(3000);
  ok(await esperar(p), 'convite: no dia seguinte volta (enquanto não ligar)');
  await ctx.close();
  ({ ctx, p } = await abrir(b, { 'spot-alertas': ALERTA, 'spot-convite-avisos': ONTEM, 'spot-avisos': '{"ligado":true,"textos":false}' }, true));
  ok(!(await esperar(p)), 'convite: com os avisos ligados, não convida');
  await ctx.close();
  ({ ctx, p } = await abrir(b, { 'spot-convite-avisos': ONTEM }, true));
  ok(!(await esperar(p)), 'convite: sem alerta (e convite geral já usado), não convida');
  await ctx.close();
  console.log('falhas: ' + falhas); await b.close(); process.exit(falhas ? 1 : 0);
})();
