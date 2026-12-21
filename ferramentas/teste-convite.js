// 21/12 (Diego): convite em nome de quem chama. Leva SÓ o nome, depois do # do link: nada de valor, data ou objetivo,
// e nada chega ao servidor. O "E se fosse antes?" saiu por decisão dele no mesmo dia.
// Uso: servidor local (8765) e APP=http://localhost:8765/app-previa/ node ferramentas/teste-convite.js · FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', RAIZ = APP.replace('app-previa/', ''), FOTOS = process.env.FOTOS, F = n => path.join(__dirname, 'fixtures', n);
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
require('../convite/convite.js');
const { SpotConvite: C } = globalThis, PT = JSON.parse(fs.readFileSync(F('ptax-2021-2026.json'), 'utf8')).pontos.filter(x => x.d <= '2026-12-14');
// 1. o nome do convite é texto de estranho
{ ok(fs.readFileSync(path.join(__dirname, '../convite/convite.js'), 'utf8') === fs.readFileSync(path.join(__dirname, '../app-previa/lib/convite.js'), 'utf8'), 'a página e o app usam a mesma regra (arquivos iguais)');
  ok(C.limpar('  José   D’Ávila-Souza ') === "José D'Ávila-Souza" && C.ler(new URL(C.link('Zoë Ñandú')).hash) === 'Zoë Ñandú', 'nomes com acento, hífen e apóstrofo passam inteiros');
  for (const x of ['<img src=x onerror=alert(1)>', 'http://golpe.com/pix', '"><script>', 'Ana\n\nLigue 27 99999', '\u202Eoãçatoc', '💰💰', '%', 'a'.repeat(500)]) { const n = C.limpar(x); ok(!/[<>"&/:.\d\n\u202E%]/.test(n) && Array.from(n).length <= 24, 'limpa ' + JSON.stringify(x.slice(0, 30)) + ' → ' + JSON.stringify(n)); }
  ok(C.ler('#de=%E0%A4%A') === '' && C.ler('') === '' && C.ler('#x=1') === '' && C.link('') === 'https://app.mesadecambio.com.br/convite/', 'link quebrado ou sem nome não dá erro');
  const u = new URL(C.link('Diego')); ok(u.search === '' && u.pathname === '/convite/' && u.hash === '#de=Diego', 'o nome vai só depois do #: ' + u.href);
  ok(!/feche|ACC|ACE|NDF|D\+\d|tarifa|vai subir|vai cair|[—–]/i.test(C.texto('Diego')), 'tom da mensagem: ' + C.texto('Diego').replace(/\n/g, ' ')); }
(async () => {
  const FIX = JSON.parse(fs.readFileSync(F('hoje-2026-12-14-pregao.json'), 'utf8')), pontos = []; for (let m = 0; m <= 400; m += 5) pontos.push({ em: new Date(Date.parse('2026-12-14T09:00:00-03:00') + m * 6e4).toISOString(), valor: +(5.75 + .01 * Math.sin(m / 60)).toFixed(4) });
  const b = await chromium.launch(), EM = Date.parse('2026-12-10T12:00:00-03:00'), VG = { id: 'v1', tipo: 'viagem', obj: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.72, em: EM };
  async function abrir(op) {
    const ctx = await b.newContext({ viewport: op.tela || { width: 393, height: 759 }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: op.ua });
    const j = (r, x) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }), pedidos = [];
    ctx.on('request', r => pedidos.push(r.url() + ' ' + (r.headers().referer || '') + ' ' + (r.postData() || '')));
    await ctx.route('**/hoje.json*', r => j(r, FIX)); await ctx.route('**/historico/ano.json*', r => op.semAno ? r.fulfill({ status: 404, body: '' }) : j(r, { versao: 1, pontos: PT }));
    await ctx.route(/workers\.dev/, r => j(r, /serie(\?|$)/.test(r.request().url()) && !/dia=/.test(r.request().url()) ? { dia: '2026-12-14', pontos } : { dia: '', pontos: [] })); await ctx.route(/awesomeapi/, r => j(r, {})); await ctx.route(/goatcounter/, r => r.fulfill({ status: 204, body: '' }));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); }); p.on('console', m => { if (/Content Security/.test(m.text())) { falhas++; console.log('CSP', m.text()); } });
    if (!op.url) await p.clock.install({ time: Date.parse('2026-12-14T15:40:00-03:00') });
    await p.addInitScript(ls => { window.__env = []; navigator.share = d => { window.__env.push(d); return Promise.resolve(); }; if (!ls) return; ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); for (const k in ls) localStorage.setItem(k, typeof ls[k] === 'string' ? ls[k] : JSON.stringify(ls[k])); }, op.ls || null);
    await p.goto(op.url || APP); await p.waitForTimeout(op.url ? 500 : 2600); return { p, ctx, pedidos };
  }
  const base = v => ({ 'spot-vencs': [v], 'spot-perfil': { quem: 'pessoa', lado: v.lado, objetivo: v.obj, valor: 0, conta: v.id } }), foto = async (p, n) => { if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(FOTOS, n + '.png') }); } };
  const txt = (p, s) => p.evaluate(s => document.querySelector(s).innerText.replace(/[\s\u00a0]+/g, ' '), s), dentro = p => p.evaluate(() => { const f = document.querySelector('#folha .folha').getBoundingClientRect(); return f.left >= 0 && f.right <= innerWidth && f.top >= 0 && [...document.querySelectorAll('#folha .folha *')].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= f.left - 1 && r.right <= f.right + 1); }); });
  await Promise.all([
    async () => { // convite no app
      const { p, ctx, pedidos } = await abrir({ ls: { ...base(VG), 'spot-nome': 'Marina Teste' } }); await p.click('.marca-bt'); await p.waitForTimeout(500); await foto(p, '3-menu'); await p.click('[data-pn="convidar"]'); await p.waitForTimeout(600);
      ok(await p.inputValue('#cvd-nome') === 'Marina', 'já vem com o primeiro nome, se a pessoa deu'); await foto(p, '4-convite'); await p.fill('#cvd-nome', 'Marina <b>'); ok(await dentro(p), 'a folha do convite cabe na tela');
      await p.click('[data-cvd-ir]'); let e = await p.evaluate(() => window.__env[0]); ok(Object.keys(e).join() === 'text' && e.text === C.texto('Marina b'), 'a mensagem: ' + e.text.replace(/\n/g, ' '));
      ok(!/3\.?000|20\/01|viagem|R\$|US\$/i.test(e.text), 'sem valor, data ou objetivo'); ok(await p.evaluate(() => !/E se fosse antes/.test(document.body.innerText) && !window.SpotAntes) && !/ningu[ée]m v[êe]|n[ãa]o v[ãa]o/i.test(await txt(p, '#folha')), 'a folha não fala em valor escondido, e o "E se fosse antes?" não está no app');
      await p.fill('#cvd-nome', ''); ok(/sem nome/.test(await txt(p, '[data-cvd-ir]')), 'dá para enviar sem nome'); await p.click('[data-cvd-ir]'); e = await p.evaluate(() => window.__env[1]); ok(/^Vem acompanhar o dólar comigo\?/.test(e.text) && !/#/.test(e.text), 'sem nome: ' + e.text.replace(/\n/g, ' '));
      await p.waitForTimeout(500); ok(!pedidos.some(x => /Marina/.test(x)), 'nenhum pedido à rede leva o nome (' + pedidos.length + ' conferidos)'); await ctx.close(); },
    async () => { // a chegada: o servidor não vê o nome
      const vistos = []; const srv = http.createServer((q, r) => { vistos.push(q.url + ' ' + JSON.stringify(q.headers)); const f = path.join(__dirname, '..', q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (er, d) => { r.writeHead(er ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0); const base2 = 'http://localhost:' + srv.address().port;
      const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
      let { p, ctx, pedidos } = await abrir({ url: base2 + '/convite/' + new URL(C.link(FOTOS ? 'Diego' : 'Marina')).hash, ua: IOS }); await foto(p, '5-chegada');
      ok(await txt(p, 'h1') === 'Marina te chamou para acompanhar o dólar' && await p.getAttribute('#bt1', 'href') === 'https://apps.apple.com/br/app/id6845658877', 'no iPhone: o nome de quem chamou e a App Store'); { const t = await txt(p, 'main'); ok(/Conte ao \$pot o que você vai fazer com o dólar.*no dia a dia, até o seu objetivo\./.test(t) && await txt(p, '#bt1') === 'Começar' && !/ningu[ée]m v[êe]|valor do outro|cada um anota/i.test(t), 'a chegada chama para começar, sem falar do valor de ninguém: ' + t); } for (const [w, h] of [[375, 553], [393, 660], [430, 740], [393, 759]]) { await p.setViewportSize({ width: w, height: h }); ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth && !!document.querySelector('#spot svg')), 'cabe numa tela de ' + w + ' x ' + h + ', com o $pot'); }
      ok(vistos.length > 3 && !vistos.concat(pedidos).some(x => /Marina/.test(x)), 'o nome não chega ao servidor nem sai em pedido nenhum (' + vistos.length + ' pedidos)'); await ctx.close();
      ({ p, ctx } = await abrir({ url: base2 + '/convite/#de=' + encodeURIComponent('<img src=x onerror=window.mal=1>'), tela: { width: 360, height: 640 } })); ok(await p.evaluate(() => !window.mal && !document.querySelector('h1 *')) && /\/app\/$/.test(await p.getAttribute('#bt1', 'href')), 'link adulterado vira só texto; no Android abre o app'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'cabe em 360'); await ctx.close();
      ({ p, ctx } = await abrir({ url: base2 + '/convite/' })); ok(await txt(p, 'h1') === 'Te chamaram para acompanhar o dólar', 'sem nome, o convite funciona'); await ctx.close(); srv.close(); srv.closeAllConnections && srv.closeAllConnections();
      const h = fs.readFileSync(path.join(__dirname, '../convite/index.html'), 'utf8'), im = /convite\/(capa\.\w+)"/.exec(h); ok(im && fs.existsSync(path.join(__dirname, '../convite', im[1])) && fs.statSync(path.join(__dirname, '../convite', im[1])).size < 300000, 'a imagem do cartão do WhatsApp existe e é leve'); }
  ].map(f => f().catch(e => { falhas++; console.log('FALHA ' + e.message.split('\n').slice(0, 3).join(' ')); })));
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
