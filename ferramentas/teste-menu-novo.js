// 26/12/2026: "Meu perfil" no menu novo abria a escolha de objetivo, e a marca na Mesa e na Agenda ainda abria o menu antigo.
// Toca em cada item do menu, em cada aba, e confere que abre a tela que o nome promete, que dá para fechar e que o menu é um só.
// 31/12 (layout claro): no celular o menu virou a aba Mesa, uma só; cada linha dela tem de abrir o que promete, de qualquer aba de onde a pessoa venha.
// 01/01/2027: no iPad, no Duo aberto e no Mac, o mesmo do celular. No visual anterior (spot-visual azul) o menu abre pela marca, com os 8 itens.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-menu-novo.js
const { chromium } = require('playwright'), { abrir, aba } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const F = { conta: true, alertas: [5.6], foto: 1, nome: 'Diego Cordeiro', calmo: 1, espera: 900 };
// o que tem de estar escrito na tela que abre
const ITENS = [['Chamar', /Falar com a Mesa[\s\S]*Diego Cordeiro[\s\S]*Assessor especialista/, 'dentro'], ['Meu objetivo', /Meu objetivo[\s\S]*Viagem[\s\S]*R\$ 56\.635/, 'dentro'], ['Já tenho parte', /Já tenho parte[\s\S]*Quantos dólares/, 'dentro'], ['Alertas', /5,600/, 'dentro'], ['Fazer a conta', /Quanto fica em reais/, 'folha'], ['Cotações', /PTAX/, 'aba'], ['Dólar no ano', /menor|maior|média/i, 'story'], ['Meu perfil', /E-mail/i, 'folha'], ['Convidar alguém', /Convid|chama/i, 'folha']];
const NAO = { 'Meu perfil': /Qual é o seu\s+objetivo|Vou viajar/ };
const visivel = (p, onde) => p.evaluate(onde => { const R = document.querySelector('#ag5').shadowRoot, vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  if (onde === 'dentro') return (R.querySelector('.mx') || {}).innerText || ''; if (onde === 'aba') return (document.querySelector('.pane:not([hidden])') || {}).innerText || '';
  if (onde === 'story') return (document.querySelector('#ag3-st') || {}).innerText || ''; const q4 = document.querySelector('.q4-fundo,.e3'); if (vis(q4)) return q4.innerText; const f = document.querySelector('#folha'); return vis(f) ? f.innerText : ''; }, onde);
(async () => {
  const b = await chromium.launch(), fila = [];
  for (const de of ['Agora', 'Notícias', 'Agenda']) for (const it of ITENS) fila.push([de, it]);
  const mesaViva = p => p.evaluate(() => { const m = document.querySelector('#ag5').shadowRoot.querySelector('#cme'); return !!m.offsetHeight && m.querySelectorAll('[data-k]').length; });
  const um = async () => { while (fila.length) { const [de, [k, tem, onde]] = fila.shift(); try {
    const { p, ctx } = await abrir(b, [390, 763], F); p.setDefaultTimeout(5000); await aba(p, de, 400); await aba(p, 'Mesa', 500);
    ok(await mesaViva(p) === 9 && !(await p.locator('.pn-lin').count()), `${de}: a Mesa tem os 9 itens`);
    await p.locator('#cme [data-k]').filter({ hasText: k }).tap(); await p.waitForTimeout(1000);
    const t = await visivel(p, onde); ok(tem.test(t) && !(NAO[k] && NAO[k].test(t)), `${de}: "${k}" abre o que promete (${t.trim().replace(/\s+/g, ' ').slice(0, 60)})`);
    if (onde === 'folha') { await p.locator('#folha :is(.fc-volta,.n-volta,.fc-x,[data-fecha])').first().tap(); await p.waitForTimeout(900); ok(!(await visivel(p, 'folha')) && await mesaViva(p) === 9, `${de}: fechar "${k}" volta para a Mesa`); }
    if (k === 'Já tenho parte') { /* quem tem data registra no Plano: o X volta ao calendário das compras, e o seguinte fecha */ await p.locator('#ag5 .mx [data-x]').first().tap(); await p.waitForTimeout(700); ok(await p.locator('#sh8').getByText('Meus dólares').isVisible(), `${de}: o X de "${k}" volta para Meus dólares`); await p.locator('#sh8 [data-volta]').first().tap(); await p.waitForTimeout(700); ok(!(await p.locator('#sh8').isVisible()), `${de}: e o seguinte fecha`); } else if (onde === 'dentro') { await p.locator('#ag5 .mx [data-x]').first().tap(); await p.waitForTimeout(500); ok(!(await p.locator('#ag5 .mx').count()) && await mesaViva(p) === 9, `${de}: "${k}" fecha no X e volta para a Mesa`); }
    if (onde === 'aba') { await p.locator('.pane:not([hidden]) [data-sub-volta]').tap(); await p.waitForTimeout(700); ok(await mesaViva(p) === 9, `${de}: Voltar de "${k}" cai na Mesa`); }
    ok(!p.erros.length, `${de}: "${k}" sem erro ${p.erros.join('|')}`); await ctx.close();
  } catch (e) { ok(false, `${de} ${k}: ` + e.message.split('\n')[0]); } } };
  // no celular, o alto de cada aba só diz onde a pessoa está: nenhum toque ali abre menu antigo nem novo, e o nome só na Agora
  const altoC = async (nome, tela) => { const { p, ctx } = await abrir(b, tela || [390, 763], Object.assign({}, F, { nome, touch: true })); for (const n of ['Agora', 'Notícias', 'Mesa', 'Agenda', 'Plano']) { await aba(p, n); await p.touchscreen.tap(60 + (await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rl')) || 0)), 28); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, c = R.querySelector('#cola'); return { t: c.offsetHeight ? c.innerText.trim() : '', menu: !!R.querySelector('.mx') || !!document.querySelector('#folha.aberta,.sroda,#ag3-st') }; }); ok(!r.menu && r.t === (n === 'Agora' ? nome ? 'Olá, Diego' : 'Olá' : ''), `${tela ? tela.join('x') : 'iPhone'}${nome ? '' : ' sem nome'}, ${n}: o alto diz "${r.t}" e não abre menu`); } await ctx.close(); };
  // Diego, 26/12: o menu abre só pela marca; à direita, só o nome, sem foto e sem abrir nada. Vale em todas as abas e telas
  const alto = async () => { for (const [n, t, touch] of [['iPad', [1210, 834], true], ['Mac', [1280, 800], false]]) { const { p, ctx } = await abrir(b, t, Object.assign({}, F, { touch, nome: F.nome, ls: Object.assign({}, F.ls, { 'spot-visual': 'azul' }) }));
    for (const i of [0, 1, 2]) { const r = await p.evaluate(async i => { const R = document.querySelector('#ag5').shadowRoot, L = R.querySelector('#larga'), T = L.hidden ? R.querySelector('.app') : L.shadowRoot, W = innerWidth, espera = ms => new Promise(f => setTimeout(f, ms));
        [...T.querySelectorAll('nav button')].filter(b => /^(Agora|Notícias|Agenda|Plano)$/.test(b.innerText.trim()))[i].click(); await espera(500);
        const raizes = [document, R, L.shadowRoot].filter(Boolean), vis = e => { const c = e.getBoundingClientRect(); return e.getClientRects().length && c.top < 62 && c.bottom > 6 && c.left > W / 2 && getComputedStyle(e).visibility !== 'hidden'; }, topo = L.hidden && i ? [document] : [L.hidden ? R : L.shadowRoot];
        const nomes = topo.flatMap(r => [...r.querySelectorAll('#eu,.eu,.cab-eu')]).filter(vis), fotos = topo.flatMap(r => [...r.querySelectorAll('.zt img,.topo img,.popup-header img,.cab-falar')]).filter(vis);
        nomes.forEach(e => e.click()); await espera(300); const abriu = raizes.some(r => r.querySelector('.mx')) || !!document.querySelector('#folha.aberta'); return { nome: nomes.map(e => e.textContent.trim()).join('|'), fotos: fotos.length, abriu }; }, i);
      ok(r.nome === (n === 'Mac' ? '' : 'Olá, Diego') && !r.fotos && !(await p.locator('#ag5 .mx').count()), `${n}, aba ${i + 1}: à direita só "${r.nome}", sem foto e sem menu ${JSON.stringify(r)}`); }
    { await p.evaluate(() => [...document.querySelector('#ag5').shadowRoot.querySelector('#larga').shadowRoot.querySelectorAll('[data-a="menu"]')].filter(e => e.getClientRects().length)[0].click()); await p.waitForTimeout(600); ok(await p.locator('#ag5 .mx [data-k]').count() === 8 && await p.evaluate(() => [...document.querySelector('#ag5').shadowRoot.querySelector('#larga').shadowRoot.querySelectorAll('[data-a="menu"]')].filter(e => e.getClientRects().length).length) === 1, n + ': o menu abre pela marca, e só por ela'); }
    await ctx.close(); } };
  await Promise.all([um(), um(), um(), (async () => { await altoC('Diego Cordeiro'); await altoC(''); for (const t of [[1210, 834], [1280, 800], [951, 669], [834, 1210]]) await altoC('Diego Cordeiro', t); await alto(); })().catch(e => ok(false, 'alto: ' + e.message.split('\n')[0]))]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Menu: tudo certo'); process.exit(falhas ? 1 : 0);
})();
