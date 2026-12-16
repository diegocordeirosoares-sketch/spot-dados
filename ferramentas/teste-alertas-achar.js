// Achar e ligar os alertas (14/12, Diego: "o usuário não conseguiu achar fácil para ativar os alertas").
// Confere:
//  1) o $pot convida para ligar os alertas numa abertura tranquila, quem já usa o app e está com os avisos desligados;
//     "Ligar os alertas" liga de uma vez (e o convite não volta); "Agora não" só volta depois de 3 dias, no máximo 2 vezes;
//     onde o aparelho não recebe aviso com o app fechado (iPhone no Safari, fora da tela de início), não convida;
//  2) o menu da Mesa (toque na marca) tem Alertas com o estado (desligados/ligados) e abre a folha dos alertas;
//  3) deslizar a tela para a direita na Agora abre o mesmo menu; começando colado na borda (voltar do Safari)
//     ou em cima do gráfico, não abre; deslizar para a esquerda com o menu aberto fecha;
//  4) o compartilhar do topo usa o mesmo avião de papel das outras setas de envio do app;
//  5) a dica e o tour não mandam procurar Alertas "na barra de baixo" (ele saiu de lá em 10/12).
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-alertas-achar.js
// Com PREVIA=<pasta> salva as imagens da prévia (iPhone, 390 px).
const fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const BASE = process.env.APP || 'http://localhost:8765/app/';
const PREVIA = process.env.PREVIA || '';
const FIX = fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-pregao.json'), 'utf8');
const AGORA = new Date('2026-12-14T10:20:00-03:00').getTime();
let falhas = 0; const ok = (c, m, x) => { console.log((c ? 'ok ' : 'FALHA ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) falhas++; };

async function abrir(b, op) {
  op = op || {};
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: FIX }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ status: 429, body: '{}' }));
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: /inscrever/.test(r.request().url()) ? '{"ok":true,"teste":201}' : '{"dia":"","pontos":[]}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: AGORA - (op.diasAtras || 0) * 864e5 });
  await p.addInitScript(([op]) => {
    // app do iPhone (App Store): o aviso vem pela Apple; aqui a ponte nativa responde que o usuário permitiu
    if (op.nativo !== false) { window.SPOT_NATIVO = { plataforma: 'ios' }; window.SpotNativo = { pedir: () => Promise.resolve(op.nega ? { ok: false, erro: 'negado' } : { ok: true, token: 'teste', amb: 's' }) }; }
    if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"menu":1,"calc":1,"vencs":1,"ponto":1,"mesa":1}');
    localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 }));
    localStorage.setItem('spot-recados', JSON.stringify({ dia: '2026-12-14', calar: true, ja: {}, n: 0, ult: 0 }));
    if (op.convite) localStorage.setItem('spot-convite-avisos', JSON.stringify(op.convite));
    if (op.ligado) localStorage.setItem('spot-avisos', JSON.stringify({ ligado: true, textos: true, em: Date.now(), token: 'teste', amb: 's' }));
  }, [op]);
  await p.goto(BASE); await p.waitForTimeout(3000);
  return { ctx, p };
}
const temConvite = p => p.evaluate(() => { const c = document.querySelector('.sp-convite'); return !!(c && c.offsetParent); });
async function esperarConvite(p, seg) { for (let i = 0; i < seg / 2; i++) { if (await temConvite(p)) return true; await p.clock.runFor(2000); await p.waitForTimeout(120); } return temConvite(p); }
const foto = async (p, nome) => { if (PREVIA) { fs.mkdirSync(PREVIA, { recursive: true }); await p.screenshot({ path: path.join(PREVIA, nome) }); } };
const desliza = (p, x0, dx, y) => p.evaluate(([x0, dx, y]) => {
  const el = document.elementFromPoint(x0, y) || document.body;
  const T = x => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
  el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [T(x0)], changedTouches: [T(x0)] }));
  el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [T(x0 + dx)] }));
}, [x0, dx, y]);
const menuAberto = p => p.evaluate(() => { const f = document.getElementById('folha'); return !!(f && !f.hidden && f.classList.contains('suspensa') && f.classList.contains('aberta')); });
const yLivre = p => p.evaluate(() => { for (let y = 140; y < 720; y += 16) { const e = document.elementFromPoint(195, y); if (e && e.closest('#rolagem') && !e.closest('.fig, .fita-graf, button, a, .mesa-cards, .mesa-chips')) return y; } return 300; });

(async () => {
  const b = await chromium.launch();

  // 1) convite: aparece, liga de uma vez e não volta
  let { ctx, p } = await abrir(b);
  ok(await esperarConvite(p, 40), 'o $pot convida para ligar os alertas (avisos desligados)');
  const txt = await p.evaluate(() => document.querySelector('.sp-convite').innerText);
  ok(/avise/.test(txt) && /Ligar os alertas/.test(txt) && /Agora não/.test(txt), 'convite com a pergunta, "Ligar os alertas" e "Agora não"', txt);
  ok(!/[—–]/.test(txt) && !/feche|ACC|ACE|NDF|D\+\d|tarifa/i.test(txt), 'convite sem travessão e dentro da regra de tom');
  const caixa = await p.evaluate(() => { const r = document.querySelector('.sp-convite').getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
  ok(caixa.l >= 0 && caixa.r <= 390 && caixa.t >= 0 && caixa.b <= 844, 'convite cabe na tela', caixa);
  await foto(p, '1-convite-do-spot.png');
  await p.click('[data-cvt-sim]'); await p.waitForTimeout(400);
  const lig = await p.evaluate(() => ({ t: document.querySelector('.sp-convite').innerText, av: JSON.parse(localStorage.getItem('spot-avisos') || '{}') }));
  ok(lig.av.ligado === true && /ligados/.test(lig.t), '"Ligar os alertas" liga na hora e confirma', lig);
  await foto(p, '2-convite-ligou.png');
  await p.clock.runFor(4000); await p.waitForTimeout(500);
  ok(!(await temConvite(p)) && !(await p.$('.rc-fundo')), 'o convite fecha sozinho depois de ligar');
  await p.reload(); await p.waitForTimeout(2500);
  ok(!(await esperarConvite(p, 40)), 'com os alertas ligados o convite não volta');
  // 2) menu da Mesa com Alertas "ligados"
  await p.click('.marca-bt'); await p.waitForTimeout(700);
  const pnLig = await p.evaluate(() => { const b = document.querySelector('#folha [data-pn="avisos"]'); return b ? b.innerText.replace(/\s+/g, ' ') : null; });
  ok(pnLig && /Alertas/.test(pnLig) && /ligados/.test(pnLig), 'menu da Mesa mostra Alertas ligados', pnLig);
  await ctx.close();

  // "Agora não": não volta antes de 3 dias; volta depois; no máximo 2 vezes
  ({ ctx, p } = await abrir(b));
  ok(await esperarConvite(p, 40), 'convite aparece para quem nunca viu');
  await p.click('[data-cvt-nao]'); await p.waitForTimeout(500); await p.clock.runFor(1000); await p.waitForTimeout(300);
  ok(!(await temConvite(p)), '"Agora não" fecha');
  const reg = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-convite-avisos')));
  ok(reg && reg.n === 1 && !reg.fim, 'guarda que convidou uma vez', reg);
  await p.reload(); await p.waitForTimeout(2500);
  ok(!(await esperarConvite(p, 40)), 'não convida de novo no mesmo dia');
  await ctx.close();
  ({ ctx, p } = await abrir(b, { convite: { n: 1, ult: AGORA - 4 * 864e5 } }));
  ok(await esperarConvite(p, 40), 'depois de 3 dias convida de novo');
  await ctx.close();
  ({ ctx, p } = await abrir(b, { convite: { n: 2, ult: AGORA - 30 * 864e5 } }));
  ok(!(await esperarConvite(p, 40)), 'depois de 2 convites não insiste');
  await ctx.close();
  // iPhone no Safari, fora da tela de início: não recebe com o app fechado, então não convida
  ({ ctx, p } = await abrir(b, { nativo: false }));
  ok(!(await esperarConvite(p, 40)), 'iPhone no Safari (sem tela de início) não recebe o convite');
  await ctx.close();
  // negou no iPhone: diz que fica desligado e onde mudar
  ({ ctx, p } = await abrir(b, { nega: true }));
  await esperarConvite(p, 40); await p.click('[data-cvt-sim]'); await p.waitForTimeout(400);
  const neg = await p.evaluate(() => ({ t: (document.querySelector('.sp-convite') || {}).innerText || '', av: JSON.parse(localStorage.getItem('spot-avisos') || '{}') }));
  ok(!neg.av.ligado && /menu da Mesa/.test(neg.t), 'quem não permite vê que fica desligado e onde ligar depois', neg);
  await ctx.close();

  // 2) e 3) menu da Mesa com Alertas e o gesto de deslizar (convite já visto para não cobrir)
  ({ ctx, p } = await abrir(b, { convite: { n: 1, ult: AGORA } }));
  // 4) topo: compartilhar com o mesmo avião das outras setas de envio
  const ic = await p.evaluate(() => ({ topo: document.querySelector('.cab-comp path').getAttribute('d'), env: (document.querySelector('[data-graf-env] path') || {}).getAttribute && document.querySelector('[data-graf-env] path').getAttribute('d') }));
  ok(ic.topo && ic.topo === ic.env, 'compartilhar do topo = avião de papel do envio do gráfico', ic);
  if (PREVIA) await p.screenshot({ path: path.join(PREVIA, '0-topo-depois.png'), clip: { x: 0, y: 0, width: 390, height: 120 } });
  await foto(p, '3-agora-antes-de-deslizar.png');
  const y = await yLivre(p);
  await desliza(p, 10, 220, y); await p.waitForTimeout(700);
  ok(!(await menuAberto(p)), 'começando colado na borda (voltar do Safari) não abre o menu');
  const yG = await p.evaluate(() => { const r = document.querySelector('#fig').getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
  await desliza(p, 100, 220, yG); await p.waitForTimeout(700);
  ok(!(await menuAberto(p)), 'deslizar em cima do gráfico não abre o menu');
  await desliza(p, 90, 220, y); await p.waitForTimeout(800);
  ok(await menuAberto(p), 'deslizar para a direita na Agora abre o menu da Mesa');
  const pn = await p.evaluate(() => [...document.querySelectorAll('#folha [data-pn]')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
  ok(pn.some(x => /^Alertas/.test(x) && /desligados/.test(x)), 'menu da Mesa tem Alertas desligados', pn);
  await foto(p, '4-menu-da-mesa-com-alertas.png');
  await desliza(p, 300, -200, 200); await p.waitForTimeout(700);
  ok(!(await menuAberto(p)), 'deslizar para a esquerda fecha o menu');
  await p.click('.marca-bt'); await p.waitForTimeout(700);
  ok(await menuAberto(p), 'toque na marca continua abrindo o menu');
  await p.click('#folha [data-pn="avisos"]'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => !!document.querySelector('#folha #av-lig')), 'Alertas do menu abre a folha com a chave de ligar');
  await foto(p, '5-alertas-pelo-menu.png');
  await p.click('#folha .fc-x'); await p.waitForTimeout(600);
  // na Mesa, deslizar para a direita continua voltando à Agora (não abre o menu)
  await p.click('#t-mesa'); await p.waitForTimeout(600);
  await desliza(p, 90, 220, await yLivre(p)); await p.waitForTimeout(700);
  ok(!(await menuAberto(p)) && await p.evaluate(() => !document.getElementById('p-agora').hidden), 'na Mesa, deslizar para a direita volta à Agora');
  // 5) textos que mandavam procurar Alertas na barra de baixo
  const js = fs.readFileSync(path.join(__dirname, '../app/painel.js'), 'utf8');
  ok(!/Alertas, na barra de baixo/.test(js) && !/x: 'Agora, Mesa e Alertas/.test(js), 'dica e tour sem "Alertas na barra de baixo"');
  await ctx.close();

  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo ok');
  process.exit(falhas ? 1 : 0);
})();
