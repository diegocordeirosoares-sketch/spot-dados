// 01/01/2027 (Diego): "Não concordo em ficar assim... deixe o Mascote em 3D na tela fazendo algo até que ele se conecte com o servidor".
// Enquanto a Agora não chega: o $pot aparece já no primeiro desenho (sem pedir nada à internet), mexe, e sai sozinho sem segurar ninguém.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const { abrir } = require('./agora-nova-cenario.js');
(async () => {
  const b = await chromium.launch(); let falhas = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) falhas++; console.log((c ? 'ok    ' : 'FALHA ') + t + (c ? '' : ' ' + JSON.stringify(x))); };
  const pag = fs.readFileSync(path.join(__dirname, '../app-previa/index.html'), 'utf8'), capa = pag.slice(pag.indexOf('<div id="espera"'), pag.indexOf('<div class="popup">'));
  ok(/class="ab-para"[^>]*src="data:image\/webp;base64,/.test(capa), 'o primeiro $pot vem dentro da página'); ok(!/<i style=/.test(capa), 'os quadros vazios saíram');
  const em = p => p.evaluate(() => { const H = document.documentElement.classList, s = document.querySelector('.ab-spot'), r = s.getBoundingClientRect(), m = e => getComputedStyle(e).transform, v = e => +getComputedStyle(e).opacity; return { capa: H.contains('espera'), anda: H.contains('ab-anda'), larg: r.width, meio: Math.abs(r.left + r.width / 2 - innerWidth / 2), dentro: r.top > 0 && r.bottom < innerHeight, quadro: m(document.querySelector('.ab-col')) + m(document.querySelector('.ab-lin')), t1: v(document.querySelectorAll('.ab-txt')[0]), t2: v(document.querySelectorAll('.ab-txt')[1]) }; });
  await Promise.all([['iPhone', [390, 844]], ['iPhone pequeno', [375, 667]], ['iPad', [820, 1180]], ['deitado', [844, 390]]].map(async ([nome, tam]) => {
    const { p, ctx } = await abrir(b, tam, { conta: true, alertas: [5.6], nome: 'Diego', touch: true }); let solta; const preso = new Promise(r => solta = r);
    await ctx.route(/painel\.js/, async r => { await preso; await r.continue(); }); await p.reload({ waitUntil: 'commit' });
    await p.waitForFunction(() => document.documentElement.classList.contains('ab-anda'), null, { timeout: 8000 }).catch(() => 0);
    const a = await em(p); ok(a.capa && a.anda && a.larg > 100 && a.meio < 2 && a.dentro, nome + ': o $pot está inteiro e no meio enquanto a tela não chega', a);
    const q = new Set(); for (let i = 0; i < 8; i++) { q.add((await em(p)).quadro); await p.waitForTimeout(110); } ok(q.size >= 4, nome + ': ele se mexe', q.size);
    await p.waitForTimeout(900); const c = await em(p); ok(c.t1 > .9 && c.t2 < .1, nome + ': se demora, diz que está buscando o dólar', c);
    solta(); await p.waitForFunction(() => !document.documentElement.classList.contains('espera'), null, { timeout: 15000 }); ok(await p.evaluate(() => document.body.classList.contains('ag5') && getComputedStyle(document.getElementById('espera')).pointerEvents === 'none' || getComputedStyle(document.getElementById('espera')).display === 'none'), nome + ': na saída os toques já valem para a tela');
    await p.waitForTimeout(2500); ok(await p.evaluate(() => getComputedStyle(document.getElementById('espera')).display === 'none' && !/ab-/.test(document.documentElement.className)), nome + ': a abertura some inteira', await p.evaluate(() => document.documentElement.className)); ok(!p.erros.length, nome + ': sem erro', p.erros); await ctx.close();
  }));
  { const { p, ctx } = await abrir(b, [390, 844], { conta: true, calmo: 1 }); await ctx.route(/painel\.js/, async r => { await new Promise(s => setTimeout(s, 1500)); await r.continue(); }); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('.ab-para', { timeout: 8000 }); await p.waitForTimeout(700); const a = await em(p); ok(a.capa && !a.anda && a.larg > 100, 'quem pede menos movimento vê o $pot parado', a); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], { conta: true }); await ctx.route(/spot-abre-/, r => r.abort()); await p.reload(); await p.waitForFunction(() => !document.documentElement.classList.contains('espera'), null, { timeout: 15000 }).catch(() => 0); ok(!(await em(p)).capa, 'sem o arquivo do movimento o app abre igual'); await ctx.close(); }
  await b.close(); console.log(falhas ? falhas + ' falhas de ' + n : 'tudo certo (' + n + ')'); process.exit(falhas ? 1 : 0);
})();
