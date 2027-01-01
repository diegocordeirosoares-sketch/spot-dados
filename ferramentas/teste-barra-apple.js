// 31/12/2026 (Diego: "não tenho a mesma sensação de Liquid Glass de outros app"): no iPhone com iOS 26+ a barra é a peça da Apple
// (ios/Spot/BarraVidro.swift). Aqui, com um iPhone de mentira: a página entrega nomes e ícones, diz a aba certa e o lugar, some com a
// dela, chama a da Apple de volta quando nada cobre e a tira da frente de folha e Stories; o toque que volta troca de aba.
// Sem o aviso do iPhone (sistema anterior, Android, navegador), a barra da página fica como está. Foto: .github/workflows/barra-iphone.yml.
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js'), fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const iphone = (b, barra) => ({ newContext: async o => { const c = await b.newContext(o); await c.addInitScript(barra => { window.pedidos = []; window.SPOT_NATIVO = { plataforma: 'ios', versao: '1.0.2', barra }; window.SpotNativo = { pedir: async (a, d) => { pedidos.push([a, d]); return { ok: true }; } }; }, barra); return c; } });
const op = { pe: 34, nome: 'Diego', alertas: [5.6], calmo: 1 };
const ult = p => p.evaluate(() => { const l = pedidos.filter(x => x[0] === 'barra').pop(), n = document.querySelector('#ag5').shadowRoot.querySelector('#nvc'); return { e: l && l[1], some: getComputedStyle(n).opacity, aria: n.getAttribute('aria-hidden') }; });
const toca = (p, f, ms = 1200) => p.evaluate(f).then(() => p.waitForTimeout(ms));
(async () => {
  const b = await chromium.launch();
  { const { p, ctx } = await abrir(iphone(b, true), [402, 812], op); await p.waitForFunction(() => pedidos.some(x => x[0] === 'barra' && x[1].v), null, { timeout: 8000 }).catch(() => {});
    const pc = await p.evaluate(async () => { const m = (pedidos.find(x => x[0] === 'barra-pecas') || [])[1]; if (!m) return null; const tinta = async s => { const g = new Image(); g.src = 'data:image/png;base64,' + s; await g.decode(); const c = document.createElement('canvas'); c.width = c.height = 72; const x = c.getContext('2d'); x.drawImage(g, 0, 0); const d = x.getImageData(0, 0, 72, 72).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n / 5184; }; const l = []; for (const i of m.itens) l.push([i.nome, await tinta(i.img), await tinta(i.imgOn)]); l.push(['ab', await tinta(m.ab), .2]); return l; });
    ok(pc && pc.map(x => x[0]).join() === 'Agora,Notícias,Mesa,Agenda,Plano,ab' && pc.every(x => x[1] > .04 && x[1] < .6 && x[2] > .04 && x[2] < .6), 'entrega os cinco nomes e os ícones desenhados: ' + JSON.stringify(pc && pc.map(x => [x[0], +x[1].toFixed(2), +x[2].toFixed(2)])));
    let u = await ult(p); ok(u.e && u.e.v && u.e.m === 0 && u.e.tb[3] === 64 && Math.round(812 - u.e.tb[1] - 64) === 21 && u.e.xd[2] > 70 && u.e.nome && u.some === '0' && u.aria === 'true', 'na Agora, pede a barra no lugar da dela e a dela some: ' + JSON.stringify(u));
    for (const [i, n] of [[1, 'Notícias'], [4, 'Mesa'], [2, 'Agenda'], [3, 'Plano'], [0, 'Agora']]) { await p.evaluate(i => SpotBarra.aba(i), i); await p.waitForTimeout(1200); u = await ult(p); const on = await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#nvc .on').innerText.trim()); ok(u.e.v && u.e.m === i && on === n, 'o toque na barra da Apple abre ' + n + ' e ela marca ' + u.e.m); }
    await toca(p, () => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#cl button')].find(x => /Mudar$/.test(x.textContent.trim())).click()); u = await ult(p); ok(!u.e.v && u.some === '1', 'com a folha do alerta aberta, a da Apple sai da frente');
    await toca(p, () => { const f = [...document.querySelectorAll('button')].concat([...document.querySelector('#ag5').shadowRoot.querySelectorAll('button')]).filter(x => /^Fechar/.test(x.getAttribute('aria-label') || '') && x.getClientRects().length); f[f.length - 1].click(); }); u = await ult(p); ok(u.e.v && u.some === '0', 'fechou a folha, ela volta');
    await toca(p, () => SpotBarra.botao(), 2000); u = await ult(p); ok(!u.e.v, 'o botão do dia abre a tela dele e a barra sai: ' + JSON.stringify(u.e));
    const n0 = await p.evaluate(() => pedidos.length); await p.waitForTimeout(1500); ok(await p.evaluate(() => pedidos.length) - n0 < 3, 'parada, a página não fica mandando recado'); ok(!p.erros.length, 'sem erro na tela ' + p.erros.join()); await ctx.close(); }
  for (const [n, quem] of [['iPhone anterior ao iOS 26', iphone(b, false)], ['navegador', b]]) { const { p, ctx } = await abrir(quem, [402, 812], op); ok(await p.evaluate(() => getComputedStyle(document.querySelector('#ag5').shadowRoot.querySelector('#nvc')).opacity === '1' && !window.SpotBarra && !(window.pedidos || []).some(x => /^barra/.test(x[0]))), n + ': a barra da página fica como está'); await ctx.close(); }
  await b.close();
  const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), v = le('ios/Spot/BarraVidro.swift');
  ok(/#available\(iOS 26\.0, \*\)/.test(v) && /UITabBar\(\)/.test(v) && /barra: \\\(EstadoBarra\.temVidro\)/.test(le('ios/Spot/Navegador.swift')), 'o iPhone só oferece a barra da Apple no iOS 26 ou mais novo');
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
