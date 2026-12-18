// Áudio do dia (18/12, Diego):
//  1) no iPhone de um amigo a capa do áudio ficou em cima do ponto de agora do gráfico (o ponto no alto e a linha
//     descendo na mesma hora: nenhuma posição ficava livre e a capa ficava apagada por cima). Agora ela vai para o
//     lado e o fio sai inclinado até o ponto. Confere em 375, 390, 393, 402, 430 e 440 px.
//  2) o $pot avisa que tem áudio do Diego do dia e toca ali mesmo ("Ouvir agora" ou toque no $pot);
//     no máximo 3 vezes, só até o meio-dia, só para quem não ouviu, com 20 min entre uma e outra;
//     "Hoje não" dispensa só naquele dia (no dia seguinte, com áudio novo, volta); ouvir em outro lugar do app também conta.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-aviso-audio.js
// Com PREVIA=<pasta> salva as imagens.
const fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const BASE = process.env.APP || 'http://localhost:8765/app/';
const PREVIA = process.env.PREVIA || '';
const HOJE = fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-18.json'), 'utf8');
const DG = fs.readFileSync(path.join(__dirname, 'fixtures/diego-2026-12-18.json'), 'utf8'); // áudio das 9h04
const T = h => new Date('2026-12-18T' + h + ':00-03:00').getTime();
// linha do servidor como a do print: subida forte às 9h05, com o ponto de agora no alto, na hora do áudio
const PTS = [['08:30', 5.666], ['09:00', 5.6655], ['09:01', 5.665], ['09:02', 5.664], ['09:03', 5.670], ['09:04', 5.676], ['09:05', 5.6773]].map(([h, v]) => ({ em: '2026-12-18T' + h + ':00-03:00', valor: v }));
let falhas = 0; const ok = (c, m, x) => { console.log((c ? 'ok ' : 'FALHA ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) falhas++; };
const foto = async (p, nome) => { if (PREVIA) { fs.mkdirSync(PREVIA, { recursive: true }); await p.screenshot({ path: path.join(PREVIA, nome) }); } };

async function abrir(b, op) {
  op = op || {};
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: op.vp || { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: HOJE }));
  await ctx.route(/\/diego\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: op.dg || DG }));
  await ctx.route(/workers\.dev\/serie/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ dia: '2026-12-18', pontos: PTS }) }));
  await ctx.route(/workers\.dev\/dolar/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6773', low: '5.664', high: '5.678', pctChange: '0.13', create_date: '2026-12-18 09:05:00' } }) }));
  await ctx.route(/workers\.dev\/(?!dolar|serie)/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route(/\/audios\//, r => r.fulfill({ status: 404, body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: op.t || T('09:30') });
  await p.addInitScript(() => {
    if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"menu":1,"calc":1,"vencs":1,"ponto":1,"mesa":1}');
    localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 }));
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ fim: 1, n: 2, ult: 0 }));
    localStorage.setItem('spot-recados', JSON.stringify({ dia: '2026-12-18', calar: true, ja: {}, n: 0, ult: 0 }));
  });
  await p.goto(BASE); await p.waitForTimeout(2500);
  return { ctx, p };
}
const temAviso = p => p.evaluate(() => { const c = document.querySelector('.au-aviso'); return !!(c && c.offsetParent); });
async function esperarAviso(p, seg) { for (let i = 0; i < seg / 2; i++) { if (await temAviso(p)) return true; await p.clock.runFor(2000); await p.waitForTimeout(100); } return temAviso(p); }
const reg = p => p.evaluate(() => JSON.parse(localStorage.getItem('spot-aviso-audio') || '{}'));
async function reabrir(p, t) { await p.clock.setSystemTime(t); await p.reload(); await p.waitForTimeout(2500); }
const fora = p => p.mouse.click(195, 40);

(async () => {
  const b = await chromium.launch();

  // 1) capa do áudio no gráfico longe do ponto de agora
  for (const [w, h] of [[375, 667], [390, 844], [393, 759], [402, 874], [430, 836], [440, 956]]) {
    const { ctx, p } = await abrir(b, { vp: { width: w, height: h }, t: T('09:06') });
    const r = await p.evaluate(() => {
      const th = document.querySelector('#fita-midia .pend .pend-th'), pt = document.querySelector('#fig .agora-pt'), bt = th && th.closest('.pend');
      if (!th || !pt) return null;
      const a = th.getBoundingClientRect(), c = pt.getBoundingClientRect();
      const cobre = a.left < c.right + 2 && a.right > c.left - 2 && a.top < c.bottom + 2 && a.bottom > c.top - 2;
      return { cobre, apagada: bt.classList.contains('pend-apagada') };
    });
    ok(r && !r.cobre, w + ' px: a capa do áudio não cobre o ponto de agora', r);
    ok(r && !r.apagada, w + ' px: a capa do áudio fica inteira (não apagada)', r);
    if (w === 390) { await foto(p, '1-grafico-audio-ao-lado-do-ponto.png'); }
    await ctx.close();
  }

  // 2) aviso do $pot: aparece, cabe, com "Ouvir agora" e "Hoje não"; "Ouvir agora" toca ali mesmo e não volta mais
  let { ctx, p } = await abrir(b);
  ok(await esperarAviso(p, 30), 'o $pot avisa que tem áudio do Diego de hoje');
  const txt = await p.evaluate(() => document.querySelector('.au-aviso').innerText);
  ok(/áudio do Diego de hoje/i.test(txt) && /Ouvir agora/.test(txt) && /Hoje não/.test(txt), 'aviso com a frase, "Ouvir agora" e "Hoje não"', txt);
  ok(!/[—–]/.test(txt) && !/feche|ACC|ACE|NDF|D\+\d|tarifa/i.test(txt), 'aviso sem travessão e dentro da regra de tom', txt);
  const cx = await p.evaluate(() => { const r = document.querySelector('.au-aviso').getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
  ok(cx.l >= 0 && cx.r <= 390 && cx.t >= 0 && cx.b <= 844, 'aviso cabe na tela', cx);
  await foto(p, '2-spot-avisa-audio.png');
  await p.click('[data-au-ouvir].au-ouvir'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('.ouvir')), '"Ouvir agora" abre o áudio ali mesmo');
  ok((await reg(p)).ouviu === 1, 'fica marcado que ouviu');
  await foto(p, '3-ouvindo.png');
  await reabrir(p, T('10:30'));
  ok(!(await esperarAviso(p, 30)), 'depois de ouvir, o aviso não volta');
  await ctx.close();

  // 2b) tocar no próprio $pot também abre o áudio
  ({ ctx, p } = await abrir(b));
  ok(await esperarAviso(p, 30), 'aviso aparece (toque no $pot)');
  await p.click('.au-spot'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('.ouvir')), 'tocar no $pot abre o áudio');
  await ctx.close();

  // 3) no máximo 3 vezes, 20 min entre elas, só até o meio-dia
  ({ ctx, p } = await abrir(b, { t: T('09:10') }));
  ok(await esperarAviso(p, 30), '1ª vez');
  await fora(p); await p.waitForTimeout(400);
  await reabrir(p, T('09:20'));
  ok(!(await esperarAviso(p, 30)), 'com menos de 20 min não repete');
  await reabrir(p, T('09:35'));
  ok(await esperarAviso(p, 30), '2ª vez'); await fora(p); await p.waitForTimeout(400);
  await reabrir(p, T('10:00'));
  ok(await esperarAviso(p, 30), '3ª vez'); await fora(p); await p.waitForTimeout(400);
  await reabrir(p, T('10:30'));
  ok(!(await esperarAviso(p, 30)), 'a 4ª não aparece', await reg(p));
  await ctx.close();
  ({ ctx, p } = await abrir(b, { t: T('12:05') }));
  ok(!(await esperarAviso(p, 30)), 'depois do meio-dia não avisa');
  await ctx.close();

  // 4) "Hoje não" vale só para o dia
  ({ ctx, p } = await abrir(b));
  ok(await esperarAviso(p, 30), 'aviso aparece');
  await p.click('[data-au-hoje]'); await p.waitForTimeout(400);
  await reabrir(p, T('10:30'));
  ok(!(await esperarAviso(p, 30)), '"Hoje não": não volta no mesmo dia');
  ok((await reg(p)).dia === '2026-12-18', 'a dispensa é guardada com o dia (amanhã volta)', await reg(p));
  await ctx.close();

  // 5) ouvir pelo gráfico (fora do aviso) também conta
  ({ ctx, p } = await abrir(b, { t: T('09:10') }));
  await p.evaluate(() => { const x = document.querySelector('.rc-fundo'); if (x) x.remove(); });
  await p.evaluate(() => { const a = document.createElement('audio'); a.src = 'https://app.mesadecambio.com.br/audios/20261218-090057.m4a'; document.body.appendChild(a); a.play().catch(() => {}); });
  await p.waitForTimeout(300);
  ok((await reg(p)).ouviu === 1, 'dar play no áudio do dia em outro lugar conta como ouvido');
  await ctx.close();

  // 5b) não entra no meio de um toque: com a pessoa mexendo na tela, espera
  ({ ctx, p } = await abrir(b, { t: T('09:10') }));
  let entrou = false;
  for (let i = 0; i < 8; i++) { await p.mouse.click(195, 300); await p.evaluate(() => { const f = document.querySelector('#folha .folha-leve, [data-fechar]'); if (f) f.click(); }); await p.clock.runFor(2000); await p.waitForTimeout(80); if (await temAviso(p)) entrou = true; }
  ok(!entrou, 'com a pessoa tocando a tela a cada 2 s, o aviso espera');
  ok(await esperarAviso(p, 30), 'parou de mexer: o aviso aparece');
  await ctx.close();

  // 6) sem áudio de hoje (diego.json sem áudio) não avisa
  const semAudio = JSON.stringify(Object.assign(JSON.parse(DG), { audio: null }));
  ({ ctx, p } = await abrir(b, { dg: semAudio }));
  ok(!(await esperarAviso(p, 30)), 'sem áudio do dia, não avisa');
  await ctx.close();

  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
