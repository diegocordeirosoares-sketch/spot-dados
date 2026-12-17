// 17/12 (Diego): o vídeo do áudio baixado no app de teste (TestFlight, /app-previa/) saía no desenho antigo, diferente da
// prévia aprovada (foto do Diego ao lado do $pot). O robô faz agora um vídeo à parte com o app de teste
// (audios/<nome>.previa.mp4); o app de teste pede esse, e o app da loja continua pedindo audios/<nome>.mp4.
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const RAIZ = path.resolve(__dirname, '..'), FX = n => fs.readFileSync(path.join(__dirname, 'fixtures', n));
const BASE = (process.env.APP || 'http://localhost:8765/app/').replace(/app\/?$/, '');
async function pedidos(pasta) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 777 }, serviceWorkers: 'block' });
  // /app-previa/ é servido com os arquivos deste branch (app/), como a cópia que vai ao main
  await ctx.route(/\/app-previa\//, r => { const u = new URL(r.request().url()); const f = path.join(RAIZ, 'app', u.pathname.replace(/^\/app-previa\//, '') || 'index.html'); try { r.fulfill({ body: fs.readFileSync(fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f), contentType: /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.html?$|\/$/.test(f) || fs.statSync(f).isDirectory() ? 'text/html' : undefined }); } catch (e) { r.continue(); } });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: FX('hoje-mesa-2026-12-17.json') }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: FX('diego-mesa-2026-12-17.json') }));
  await ctx.route(/awesomeapi|workers\.dev|goatcounter/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const vistos = []; await ctx.route(/\/audios\//, r => { vistos.push(r.request().url()); r.fulfill({ status: 404, body: '' }); });
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, pasta + ': erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-17T15:10:00-03:00').getTime() });
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 })); });
  await p.goto(BASE + pasta + '/'); await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.clock.runFor(4000); await p.waitForTimeout(200); }
  await p.evaluate(() => document.querySelector('#t-mesa').click()); await p.waitForTimeout(1000);
  await p.evaluate(() => { const a = document.querySelector('#p-mesa .ma-audio'); if (a) a.click(); }); await p.waitForTimeout(1500);
  await b.close(); return vistos.filter(u => /\.mp4/.test(u));
}
(async () => {
  const pv = await pedidos('app-previa'), lj = await pedidos('app');
  ok(pv.length && pv.every(u => /\/audios\/20261217-090232\.previa\.mp4$/.test(u)), 'app de teste pede o vídeo do desenho novo (' + pv.map(u => u.split('/').pop()).join(', ') + ')');
  ok(lj.length && lj.every(u => /\/audios\/20261217-090232\.mp4$/.test(u)), 'app da loja continua pedindo o vídeo de sempre (' + lj.map(u => u.split('/').pop()).join(', ') + ')');
  const wf = fs.readFileSync(path.join(RAIZ, '.github/workflows/video-audio.yml'), 'utf8');
  ok(/--url http:\/\/localhost:8765\/app-previa\/ --sufixo \.previa/.test(wf), 'o robô do vídeo também faz o vídeo com o app de teste');
  const va = fs.readFileSync(path.join(RAIZ, 'ferramentas/video_audio.js'), 'utf8');
  ok(/SUFIXO \+ '\.mp4'/.test(va), 'video_audio.js grava com o sufixo pedido');
  console.log(falhas ? 'FALHAS: ' + falhas : 'TUDO CERTO'); process.exit(falhas ? 1 : 0);
})();
