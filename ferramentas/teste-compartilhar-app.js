// Compartilhar o app pelo avião do topo (14/12, Diego: "a pessoa só vê um link e não sabe do que se trata").
// Confere:
//  1) o avião do topo manda a imagem de divulgação (imagens/divulgacao-app.jpg) junto com o texto e os dois links
//     (No iPhone: App Store / No navegador: app) num envio só, para chegar no WhatsApp como imagem com legenda;
//  2) o texto é o fixo do Diego (05/12) e passa pela trava de tom;
//  3) onde o navegador não manda arquivo (canShare sem files), vai só o texto com os links (como antes);
//  4) sem compartilhar nenhum, copia o texto e avisa "Link copiado".
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-compartilhar-app.js
// Com PREVIA=<pasta> salva a imagem da tela (iPhone, 390 px) e a da folha de compartilhar simulada.
const fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const BASE = process.env.APP || 'http://localhost:8765/app/';
const PREVIA = process.env.PREVIA || '';
const FIX = fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-pregao.json'), 'utf8');
const AGORA = new Date('2026-12-14T10:20:00-03:00').getTime();
let falhas = 0; const ok = (c, m, x) => { console.log((c ? 'ok ' : 'FALHA ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) falhas++; };

async function abrir(b, modo) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: FIX }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ status: 429, body: '{}' }));
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: AGORA });
  await p.addInitScript(([modo]) => {
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"menu":1,"calc":1,"vencs":1,"ponto":1,"mesa":1}');
    localStorage.setItem('spot-recados', JSON.stringify({ dia: '2026-12-14', calar: true, ja: {}, n: 0, ult: 0 }));
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ n: 2, ult: Date.now(), fim: true }));
    window.__envios = [];
    const guarda = d => { window.__envios.push({ text: d.text || '', url: d.url || '', files: (d.files || []).map(f => ({ name: f.name, type: f.type, size: f.size })) }); window.__ultimoArq = (d.files || [])[0] || null; return Promise.resolve(); };
    if (modo === 'nenhum') { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch (e) {} Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copiado = t; return Promise.resolve(); } } }); return; }
    Object.defineProperty(navigator, 'share', { value: guarda, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: d => modo === 'arquivo' ? true : !(d && d.files && d.files.length), configurable: true });
  }, [modo]);
  await p.goto(BASE); await p.waitForTimeout(1500);
  await p.clock.runFor(4000); await p.waitForTimeout(800);
  return { ctx, p };
}

(async () => {
  const b = await chromium.launch();
  const LOJA = 'https://apps.apple.com/br/app/id6845658877';

  // 1) com arquivo: imagem + texto + links
  let { ctx, p } = await abrir(b, 'arquivo');
  const botao = p.locator('.cab-comp[data-compartilhar]');
  ok(await botao.isVisible(), 'avião do topo visível');
  if (PREVIA) { fs.mkdirSync(PREVIA, { recursive: true }); await p.screenshot({ path: path.join(PREVIA, '1-iphone-topo.png') }); }
  await botao.click(); await p.waitForTimeout(300);
  let env = await p.evaluate(() => window.__envios);
  ok(env.length === 1, 'um envio só', env.length);
  const e0 = env[0] || { files: [], text: '' };
  ok(e0.files.length === 1 && e0.files[0].type === 'image/jpeg' && e0.files[0].size > 50000, 'vai a imagem de divulgação', e0.files);
  ok(/^Por que o dólar mexeu hoje\? O \$pot, da Mesa de Câmbio, mostra a cotação e explica em um minuto\./.test(e0.text), 'texto fixo do Diego', e0.text);
  ok(e0.text.includes('No iPhone: ' + LOJA), 'link da App Store no texto');
  ok(/No navegador: https?:\/\/\S+\/app\/$/.test(e0.text), 'link do navegador no texto (fim)', e0.text);
  ok(!e0.url, 'sem url solta (o WhatsApp a trocaria pela prévia do link)');
  fs.writeFileSync('/tmp/texto-compartilhar.txt', e0.text);
  if (PREVIA) {
    const dados = await p.evaluate(async () => { const f = window.__ultimoArq; if (!f) return ''; return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); });
    fs.writeFileSync(path.join(PREVIA, 'imagem-enviada.jpg'), Buffer.from(dados.split(',')[1] || '', 'base64'));
  }
  await ctx.close();

  // 2) navegador sem envio de arquivo: só o texto com os links
  ({ ctx, p } = await abrir(b, 'texto'));
  await p.locator('.cab-comp[data-compartilhar]').click(); await p.waitForTimeout(300);
  env = await p.evaluate(() => window.__envios);
  ok(env.length === 1 && !env[0].files.length && env[0].text.includes(LOJA) && /No navegador: http/.test(env[0].text), 'sem arquivo: só texto com os links', env);
  await ctx.close();

  // 3) sem compartilhar: copia
  ({ ctx, p } = await abrir(b, 'nenhum'));
  await p.locator('.cab-comp[data-compartilhar]').click(); await p.waitForTimeout(300);
  const cop = await p.evaluate(() => window.__copiado || '');
  ok(cop.includes(LOJA) && /No navegador: http/.test(cop), 'sem compartilhar: copia o texto com os links', cop);
  await ctx.close();

  // 4) trava de tom no texto
  const { execFileSync } = require('child_process');
  try { execFileSync('python3', [path.join(__dirname, 'conferir_texto.py'), '/tmp/texto-compartilhar.txt'], { stdio: 'pipe' }); ok(true, 'texto passa na trava de tom'); }
  catch (x) { ok(false, 'texto passa na trava de tom', String(x.stdout || x.message).slice(0, 300)); }

  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})();
