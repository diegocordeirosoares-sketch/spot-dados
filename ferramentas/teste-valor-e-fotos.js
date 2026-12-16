// 09/12 (Diego, mesmos erros de novo): (1) registrou US$ 100 mil e o app seguia fazendo conta com 50 mil;
// (2) os cartões da Mesa e as imagens de enviar ficavam sem foto. Testa com os dados reais do repositório.
const { chromium, devices } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const H = 3600e3;
async function abrir(b, dados, extra) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.abort());
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  if (extra) await extra(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.addInitScript((d) => { navigator.canShare = () => true; navigator.share = () => Promise.resolve();
    if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}'); localStorage.setItem('spot-apelido', 'diego'); localStorage.setItem('spot-novidades-avisadas', '9999');
    localStorage.setItem('spot-recados', JSON.stringify({ dia: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), calar: 1, ja: {} }));
    for (const k in d) localStorage.setItem(k, JSON.stringify(typeof d[k] === 'function' ? d[k]() : d[k])); }, dados);
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(5000);
  return { p, ctx };
}
const topo = p => p.evaluate(() => { const e = document.querySelector('.ct-topo'); return e ? e.textContent.replace(/\s+/g, ' ') : ''; });
async function nsmDoPrimeiro(p) {
  await p.click('#t-mesa'); await p.waitForTimeout(900);
  await p.evaluate(() => { const it = [...document.querySelectorAll('#p-mesa [data-mesa-item]')].find(e => /expectativa/.test(e.dataset.mesaItem)); it && it.click(); });
  await p.waitForTimeout(1200);
  return p.evaluate(() => { const e = document.querySelector('.folha-item .nsm, #folha .nsm'); return e ? e.textContent.replace(/\s+/g, ' ') : ''; });
}
(async () => { const b = await chromium.launch(); const agora = Date.now();
  // 1) perfil de 50 mil e, depois, 100 mil digitados no "Quanto fica em reais" pela tela
  let { p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', valor: 50000, cotAnotada: 5.7, em: agora - 72 * H } });
  ok(/US\$ 50 mil/.test(await topo(p)), 'começa com 50 mil');
  await p.evaluate(() => document.querySelector('#spot-slot .sw-botao, .sw-botao').click()); await p.waitForTimeout(1300);
  const temCalc = await p.evaluate(() => { const o = [...document.querySelectorAll('.sroda .sr-op')].find(e => /conta|reais/i.test(e.textContent)); if (o) o.click(); return !!o; });
  await p.waitForTimeout(1300);
  ok(temCalc && await p.locator('#calc-valor').count() === 1, 'abre o "Quanto fica em reais" pelo menu do $pot');
  await p.fill('#calc-valor', ''); await p.type('#calc-valor', '100000'); await p.waitForTimeout(1200);
  await p.evaluate(() => { const x = document.querySelector('#folha [data-fechar], #folha .fc-x'); x && x.click(); }); await p.waitForTimeout(800);
  ok(/US\$ 100 mil custariam hoje/.test(await topo(p)), 'topo passa para 100 mil sem recarregar: ' + await topo(p));
  const cv = await p.evaluate(() => (document.querySelector('#conversa') || {}).textContent || '');
  ok(!/50 mil/.test(cv), 'a fala do $pot na tela deixa de falar em 50 mil: ' + cv.replace(/\s+/g, ' ').slice(0, 140));
  await p.reload(); await p.waitForTimeout(5000);
  ok(/US\$ 100 mil custariam hoje/.test(await topo(p)), 'depois de fechar e abrir segue 100 mil');
  const n1 = await nsmDoPrimeiro(p); ok(/US\$ 100 mil custariam/.test(n1), '"Na sua mesa" do aviso usa 100 mil: ' + n1.slice(0, 120));
  await ctx.close();
  // 2) vencimento de 100 mil anotado depois do perfil
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', valor: 50000, cotAnotada: 5.7, em: agora - 72 * H }, 'spot-vencs': [{ id: 'v1', lado: 'paga', valor: 100000, data: '2027-01-01', desc: '', cotAnotada: 5.7, em: agora - H }] }));
  const n2 = await nsmDoPrimeiro(p); ok(/US\$ 100 mil custariam/.test(n2), '"Na sua mesa" usa o vencimento de 100 mil: ' + n2.slice(0, 120));
  await ctx.close();
  // 3) fotos: todo cartão da Mesa tem imagem, e toda imagem de enviar leva foto
  ({ p, ctx } = await abrir(b, { 'spot-perfil': { lado: 'paga', valor: 50000, cotAnotada: 5.7, em: agora - 72 * H } }));
  await p.evaluate(() => { const o = SpotCartaoImagem.desenhar; window.__fotos = []; SpotCartaoImagem.desenhar = function (info) { window.__fotos.push(info.foto && info.foto.url); return o.apply(this, arguments); }; });
  await p.click('#t-mesa'); await p.waitForTimeout(1200);
  const cards = await p.evaluate(() => [...document.querySelectorAll('#p-mesa .mc-dia')].map(e => !!e.querySelector('.mc-foto')));
  ok(cards.length > 0 && cards.every(Boolean), 'cartões dos dias na Mesa com foto: ' + JSON.stringify(cards));
  const chaves = await p.evaluate(() => [...document.querySelectorAll('#p-mesa [data-mesa-item]')].map(e => e.dataset.mesaItem).slice(0, 6));
  for (const k of chaves) {
    await p.evaluate(() => document.querySelectorAll('[data-fechar], .fc-x').forEach(f => f.click())); await p.waitForTimeout(500);
    await p.evaluate((k) => document.querySelector('#p-mesa [data-mesa-item="' + k + '"]').click(), k); await p.waitForTimeout(900);
    const n0 = await p.evaluate(() => window.__fotos.length);
    const env = await p.evaluate(() => { const b2 = [...document.querySelectorAll('[data-mi-env]')].pop(); if (b2) b2.click(); return !!b2; });
    await p.waitForTimeout(2200);
    const ult = await p.evaluate((n0) => window.__fotos.length > n0 ? window.__fotos[window.__fotos.length - 1] : null, n0);
    const img = await p.evaluate(() => { const i = document.querySelector('.folha-cartao'); return i ? i.naturalWidth : 0; });
    ok(env && !!ult && img > 0, 'env=' + env + ' img=' + img + ' imagem de enviar de ' + k + ' com foto (' + ult + ')');
  }
  await ctx.close();
  // 4) sem foto do robô para nada: a reserva varia de cartão para cartão
  ({ p, ctx } = await abrir(b, {}, async (c) => { await c.route(/fotos\/mesa\.json/, r => r.fulfill({ contentType: 'application/json', body: '{"versao":1,"dias":{}}' })); }));
  await p.click('#t-mesa'); await p.waitForTimeout(1200);
  const fundos = await p.evaluate(() => [...document.querySelectorAll('#p-mesa .mc-foto')].map(e => e.style.backgroundImage));
  ok(new Set(fundos).size >= Math.min(3, fundos.length), 'reserva varia nos cartões: ' + new Set(fundos).size + ' de ' + fundos.length);
  await ctx.close(); await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
