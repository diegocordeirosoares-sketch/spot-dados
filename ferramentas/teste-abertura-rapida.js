// 01/01/2027 (Diego, com foto dos quadros vazios: "quando clico para abrir o app fica uns 2 segundos assim"): a tela esperava o servidor
// responder e só então buscava o programa dela, um arquivo por vez. Quem já usou o app tem de ver o último preço sem esperar servidor nenhum.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) falhas++; console.log((c ? 'ok    ' : 'FALHA ') + t + (c ? '' : ': ' + x)); };
const H = fs.readFileSync(path.join(__dirname, '../app-previa/index.html'), 'utf8'), W = fs.readFileSync(path.join(__dirname, '../app-previa/web.js'), 'utf8');
const scripts = H.match(/<script [^>]*src=[^>]*>/g);
ok(scripts.length > 20 && scripts.every(s => / (defer|async) /.test(s)), 'os arquivos da página vêm todos juntos, e não um por vez', scripts.filter(s => !/ (defer|async) /.test(s)).join());
const pre = (H.match(/rel="preload" as="script" href="([^"]+)"/) || [])[1], usa = (W.match(/s\.src = '(painel\.js[^']*)'/) || [])[1]; ok(pre && pre === usa, 'o programa da tela é buscado logo no começo, no mesmo endereço que é usado', pre + ' / ' + usa);
const txt = p => p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#cnt').innerText.replace(/\s+/g, ' ') + ' | ' + document.querySelector('#ag5').shadowRoot.host.shadowRoot.textContent.replace(/\s+/g, ' ').slice(0, 0));
(async () => {
  const b = await chromium.launch();
  const caso = async (nome, o, avanca, confere) => {
    const { p, ctx } = await abrir(b, [402, 874], { conta: true, nome: 'Diego', calmo: 1, ...o }); await p.waitForTimeout(600);
    // o servidor não responde até a gente soltar
    let solta; const preso = new Promise(r => { solta = r; }); await ctx.route(/workers\.dev|awesomeapi|hoje\.json|diego\.json/, async r => { await preso; await r.fallback().catch(() => {}); });
    if (avanca) await p.clock.fastForward(avanca);
    await p.reload({ waitUntil: 'commit' });
    const abriu = await p.waitForFunction(() => document.body && document.body.classList.contains('ag5') && !document.documentElement.classList.contains('espera'), null, { timeout: 12000 }).then(() => p.evaluate(() => !!window.SPOT_BUSCANDO), () => false);
    ok(abriu, nome + ': a Agora abre com o servidor ainda calado', 'só abriu depois da resposta'); await p.waitForTimeout(150); const antes = await txt(p); solta(); await p.waitForFunction(() => !window.SPOT_BUSCANDO, null, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(1200); const depois = await txt(p);
    ok(!/sem internet|ainda não chegou/.test(antes), nome + ': não diz que falta internet enquanto busca', antes); confere(antes, depois); ok(!p.erros.length, nome + ': sem erro', p.erros.join()); await ctx.close();
  };
  await caso('reabrir no mesmo dia', { alertas: [5.6] }, 0, (a, d) => ok(/O dólar agora/.test(d), 'o preço de agora entra quando chega', d));
  await caso('reabrir 3 horas depois', { hora: '10:25' }, 3 * 3600e3, a => ok(/último preço que vi.*Buscando o preço de agora/.test(a), 'preço de horas atrás não passa por preço de agora', a));
  await caso('feriado', { real31: 1, dia: '2027-01-01', hora: '11:55' }, 0, (a, d) => ok(/mercado está fechado/.test(a) && a === d, 'feriado: abre pronto e não muda', a + ' >> ' + d));
  await b.close(); console.log(falhas ? falhas + ' falhas de ' + n : 'tudo certo (' + n + ')'); process.exit(falhas ? 1 : 0);
})();
