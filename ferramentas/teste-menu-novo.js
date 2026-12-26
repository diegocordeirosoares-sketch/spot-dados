// 26/12/2026: "Meu perfil" no menu novo abria a escolha de objetivo, e a marca na Mesa e na Agenda ainda abria o menu antigo.
// Toca em cada item do menu, em cada aba, e confere que abre a tela que o nome promete, que dá para fechar e que o menu é um só.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-menu-novo.js
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const F = { conta: true, alertas: [5.6], foto: 1, nome: 'Diego Cordeiro', calmo: 1, espera: 900 };
// o que tem de estar escrito na tela que abre
const ITENS = [['vc', /USD|valor/i, 'dentro'], ['al', /5,600/, 'dentro'], ['fl', /Falar com a Mesa/, 'dentro'], ['ct', /PTAX/, 'aba'], ['pf', /E-mail/i, 'folha'], ['cv', /Convid|chama/i, 'folha']];
const NAO = { pf: /Qual é o seu\s+objetivo|Vou viajar/ };
const visivel = (p, onde) => p.evaluate(onde => { const R = document.querySelector('#ag5').shadowRoot, vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  if (onde === 'dentro') return (R.querySelector('.mx') || {}).innerText || ''; if (onde === 'aba') return (document.querySelector('.pane:not([hidden])') || {}).innerText || '';
  const q4 = document.querySelector('.q4-fundo,.e3'); if (vis(q4)) return q4.innerText; const f = document.querySelector('#folha'); return vis(f) ? f.innerText : ''; }, onde);
const abreMenu = async (p, aba, por) => { if (aba) { await p.locator('#ag5 .app nav button').nth(aba).click(); await p.waitForTimeout(400); }
  if (!aba) await p.click('#ag5 ' + por); else await p.evaluate(() => [...document.querySelectorAll('[data-painel]')].filter(e => e.getClientRects().length)[0].click()); await p.waitForTimeout(450); };
(async () => {
  const b = await chromium.launch(), fila = [];
  for (const [aba, nome] of [[0, 'Agora'], [1, 'Mesa'], [2, 'Agenda']]) for (const it of ITENS) fila.push([aba, nome, it]);
  const um = async () => { while (fila.length) { const [aba, nome, [k, tem, onde]] = fila.shift(); try {
    const { p, ctx } = await abrir(b, [390, 763], F); p.setDefaultTimeout(5000); await abreMenu(p, aba, '#eu');
    ok(await p.locator('#ag5 .mx [data-k]').count() === 6 && !(await p.locator('.pn-lin').count()), `${nome}: abre o menu novo, com os 6 itens`);
    const rot = (await p.locator(`#ag5 .mx [data-k="${k}"]`).innerText()).split('\n')[0]; await p.click(`#ag5 .mx [data-k="${k}"]`); await p.waitForTimeout(900);
    const t = await visivel(p, onde); ok(tem.test(t) && !(NAO[k] && NAO[k].test(t)), `${nome}: "${rot}" abre o que promete (${t.trim().replace(/\s+/g, ' ').slice(0, 60)})`);
    if (k === 'pf') { await p.locator('#folha .fc-volta').click(); await p.waitForTimeout(900); ok(await p.locator('#ag5 .mx [data-k]').count() === 6, `${nome}: Voltar do perfil cai no mesmo menu`); }
    if (onde === 'dentro') { await p.click('#ag5 .mx [data-x]'); await p.waitForTimeout(500); ok(!(await p.locator('#ag5 .mx').count()), `${nome}: "${rot}" fecha no X`); }
    ok(!p.erros.length, `${nome}: "${rot}" sem erro ${p.erros.join('|')}`); await ctx.close();
  } catch (e) { ok(false, `${nome} ${k}: ` + e.message.split('\n')[0]); } } };
  await Promise.all([um(), um(), um()]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Menu: tudo certo'); process.exit(falhas ? 1 : 0);
})();
