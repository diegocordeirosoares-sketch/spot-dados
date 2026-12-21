// 21/12 (Diego): "E se fosse antes?" (quanto o mesmo valor custou em cada mês) e o convite em nome de quem chama,
// que leva SÓ o nome, depois do # do link: nada de valor, data ou objetivo, e nada chega ao servidor.
// Uso: servidor local (8765) e APP=http://localhost:8765/app-previa/ node ferramentas/teste-antes-convite.js · FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', RAIZ = APP.replace('app-previa/', ''), FOTOS = process.env.FOTOS, F = n => path.join(__dirname, 'fixtures', n);
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
require('../app-previa/lib/antes.js'); require('../convite/convite.js');
const { SpotAntes: A, SpotConvite: C } = globalThis, PT = JSON.parse(fs.readFileSync(F('ptax-2021-2026.json'), 'utf8')).pontos.filter(x => x.d <= '2026-12-14');
// 1. a conta dos meses, conferida por outro caminho
{ const ms = A.meses(PT, '2026-12-14'), mao = k => { const v = PT.filter(x => x.d.startsWith(k)).map(x => x.v); return v.reduce((a, b) => a + b) / v.length; };
  ok(ms.length === 12 && ms[0].m === '2025-12' && ms[11].m === '2026-11' && ms.every(x => Math.abs(x.v - mao(x.m)) < 1e-9), 'os 12 meses fechados, com a média da PTAX: ' + ms.map(x => x.m.slice(5) + ' ' + x.v.toFixed(3)).join(', '));
  ok(A.destaque(ms, 5.75, 'paga').m === '2026-05' && A.nome('2026-05') === 'maio', 'quem paga compara com o mês mais barato (maio)');
  ok(A.destaque(ms, 4.5, 'paga').m === ms.slice().sort((a, b) => b.v - a.v)[0].m && A.destaque(ms, 5.5, 'recebe').m === '2026-11', 'hoje melhor que todos: compara com o pior; quem recebe olha o mais alto');
  ok(A.meses(PT.filter(x => x.d > '2026-08-10'), '2026-12-14').length === 0 && A.meses(null, '2026-12-14').length === 0, 'com menos de 6 meses inteiros, nada aparece');
  ok(A.meses(PT, '2026-01-15')[0].m === '2025-01' && A.meses(PT, '2026-01-15')[11].m === '2025-12', 'a virada do ano funciona'); }
// 2. o nome do convite é texto de estranho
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
    async () => { // quem paga: cartão, folha, toque num mês e o caminho para o alerta
      const { p, ctx } = await abrir({ ls: base(VG) }); await p.click('#t-meu'); await p.waitForTimeout(700); await foto(p, '1-objetivo');
      const mai = A.meses(PT, '2026-12-14').find(x => x.m === '2026-05').v * 3000, rs = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
      let t = await txt(p, '.mu3-ant'); ok(t.includes('Em maio, custaria ' + rs(mai)), 'cartão na aba Objetivo: ' + t);
      await p.click('.mu3-ant'); await p.waitForTimeout(600); await foto(p, '2-antes'); t = await txt(p, '#folha');
      ok(/US\$ 3\.000 custariam em cada mês/.test(t) && t.includes(rs(mai)) && /R\$ [\d.]+ a mais que em maio/.test(t) && /não diz para onde o dólar vai/.test(t), 'a folha compara maio e hoje: ' + t.slice(0, 260)); ok(await dentro(p), 'a folha cabe na tela');
      ok(!/compre|aproveite|feche|vai subir|vai cair|[—–]/i.test(t), 'sem sugerir comprar nem prever');
      const c = await p.locator('.ant-g circle[data-k="1"]').boundingBox(); await p.mouse.click(c.x + 3, c.y + 60); t = await txt(p, '#folha'); ok(/em janeiro R\$/.test(t) && /que em janeiro/.test(t), 'tocar em jan mostra janeiro, sem precisar acertar o ponto');
      await p.click('[data-ant-al]'); await p.waitForTimeout(500); ok(await p.$('#fa3-valor'), '"Me avise" abre a folha do alerta'); await ctx.close(); },
    async () => { // quem recebe, reais e SE
      const { p, ctx } = await abrir({ ls: { ...base({ ...VG, tipo: 'receber', obj: 'recebe', lado: 'recebe', valor: 50000 }), 'spot-alertas': [{ valor: 5.9, dir: 'acima', criadoEm: EM }] }, tela: { width: 375, height: 647 } }); await p.click('#t-meu'); await p.waitForTimeout(700); await p.click('.mu3-ant'); await p.waitForTimeout(500);
      const t = await txt(p, '#folha'), cor = await p.$eval('[data-ant-d] b', e => e.className); ok(/valeriam em cada mês/.test(t) && /em maio/.test(t) && /a mais que em maio/.test(t) && cor === 'c-dn', 'quem recebe: hoje está acima de todos os meses, compara com o mais baixo, e o ganho sai verde: ' + t.slice(0, 200)); ok(await dentro(p) && !(await p.$('[data-ant-al]')), 'cabe no iPhone SE; com alerta, não pede outro'); await ctx.close();
      const x = await abrir({ ls: base({ ...VG, moeda: 'BRL', valor: 20000 }) }); await x.p.click('#t-meu'); await x.p.waitForTimeout(700); ok(/compraria US\$/.test(await txt(x.p, '.mu3-ant')), 'conta em reais: mostra quantos dólares compraria'); await x.ctx.close();
      const y = await abrir({ ls: base(VG), semAno: true }); await y.p.click('#t-meu'); await y.p.waitForTimeout(700); ok(!(await y.p.$('.mu3-ant')) && await y.p.$('.mu3-hero'), 'sem a PTAX do ano, o cartão não aparece e a aba segue'); await y.ctx.close(); },
    async () => { // primeira entrada: aparece uma vez, sem pedir o alerta de novo
      const { p, ctx } = await abrir({}); const tq = async s => { await p.click(s); await p.waitForTimeout(350); };
      for (const s of ['[data-comecar]', '[data-lado="viagem"]', '[data-seguir]', '[data-v="3000"]', '[data-mes="2027-01"]', '[data-dia="2027-01-20"]', '[data-ver]', '[data-al-nao]']) await tq(s); if (await p.$('[data-av-nao]')) await tq('[data-av-nao]');
      await p.waitForSelector('#folha .ant-g'); const t = await txt(p, '#folha'); ok(/Viagem anotada/.test(t) && !/Me avise/.test(t), 'logo depois de anotar pela primeira vez, mostra os meses, sem insistir no alerta'); await foto(p, '0-primeira-vez');
      await tq('.ant .fa3-ok'); await p.reload(); await p.waitForTimeout(3500); ok(!(await p.$('#folha:not([hidden]) .ant')), 'e não volta sozinho ao reabrir'); await ctx.close(); },
    async () => { // convite no app
      const { p, ctx, pedidos } = await abrir({ ls: { ...base(VG), 'spot-nome': 'Marina Teste' } }); await p.click('.marca-bt'); await p.waitForTimeout(500); await foto(p, '3-menu'); await p.click('[data-pn="convidar"]'); await p.waitForTimeout(600);
      ok(await p.inputValue('#cvd-nome') === 'Marina', 'já vem com o primeiro nome, se a pessoa deu'); await foto(p, '4-convite'); await p.fill('#cvd-nome', 'Marina <b>'); ok(await dentro(p), 'a folha do convite cabe na tela');
      await p.click('[data-cvd-ir]'); let e = await p.evaluate(() => window.__env[0]); ok(Object.keys(e).join() === 'text' && e.text === C.texto('Marina b'), 'a mensagem: ' + e.text.replace(/\n/g, ' '));
      ok(!/3\.?000|20\/01|viagem|R\$|US\$/i.test(e.text), 'sem valor, data ou objetivo');
      await p.fill('#cvd-nome', ''); ok(/sem nome/.test(await txt(p, '[data-cvd-ir]')), 'dá para enviar sem nome'); await p.click('[data-cvd-ir]'); e = await p.evaluate(() => window.__env[1]); ok(/^Você foi convidado/.test(e.text) && !/#/.test(e.text), 'sem nome: ' + e.text.replace(/\n/g, ' '));
      await p.waitForTimeout(500); ok(!pedidos.some(x => /Marina/.test(x)), 'nenhum pedido à rede leva o nome (' + pedidos.length + ' conferidos)'); await ctx.close(); },
    async () => { // a chegada: o servidor não vê o nome
      const vistos = []; const srv = http.createServer((q, r) => { vistos.push(q.url + ' ' + JSON.stringify(q.headers)); const f = path.join(__dirname, '..', q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (er, d) => { r.writeHead(er ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0); const base2 = 'http://localhost:' + srv.address().port;
      const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
      let { p, ctx, pedidos } = await abrir({ url: base2 + '/convite/' + new URL(C.link('Marina')).hash, ua: IOS }); await foto(p, '5-chegada');
      ok(await txt(p, 'h1') === 'Marina convidou você para acompanhar o dólar' && await p.getAttribute('#bt1', 'href') === 'https://apps.apple.com/br/app/id6845658877', 'no iPhone: o nome de quem chamou e a App Store'); ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight && !!document.querySelector('#spot svg')), 'cabe numa tela, com o $pot');
      ok(vistos.length > 3 && !vistos.concat(pedidos).some(x => /Marina/.test(x)), 'o nome não chega ao servidor nem sai em pedido nenhum (' + vistos.length + ' pedidos)'); await ctx.close();
      ({ p, ctx } = await abrir({ url: base2 + '/convite/#de=' + encodeURIComponent('<img src=x onerror=window.mal=1>'), tela: { width: 360, height: 640 } })); ok(await p.evaluate(() => !window.mal && !document.querySelector('h1 *')) && /\/app\/$/.test(await p.getAttribute('#bt1', 'href')), 'link adulterado vira só texto; no Android abre o app'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'cabe em 360'); await ctx.close();
      ({ p, ctx } = await abrir({ url: base2 + '/convite/' })); ok(await txt(p, 'h1') === 'Você foi convidado para acompanhar o dólar', 'sem nome, o convite funciona'); await ctx.close(); srv.close(); srv.closeAllConnections && srv.closeAllConnections();
      const h = fs.readFileSync(path.join(__dirname, '../convite/index.html'), 'utf8'), im = /convite\/(capa\.\w+)"/.exec(h); ok(im && fs.existsSync(path.join(__dirname, '../convite', im[1])) && fs.statSync(path.join(__dirname, '../convite', im[1])).size < 300000, 'a imagem do cartão do WhatsApp existe e é leve'); }
  ].map(f => f().catch(e => { falhas++; console.log('FALHA ' + e.message.split('\n').slice(0, 3).join(' ')); })));
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
