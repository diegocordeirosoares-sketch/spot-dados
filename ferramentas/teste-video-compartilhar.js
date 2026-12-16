// 14/12: teste do vídeo para compartilhar (estilo B escolhido pelo Diego).
// 1. O dólar do vídeo nunca é de depois da hora do vídeo; fora do pregão vale o último fechamento, com o dia no rótulo.
// 2. A camada do vídeo: título e data nos primeiros 5 segundos e depois somem; a linha do tempo e o dólar ficam.
// 3. No app: o vídeo enviado como arquivo tem o botão de enviar; a folha só acende "Enviar o vídeo" com o arquivo baixado;
//    a chave do convite troca o arquivo; sem o arquivo pronto, avisa que ainda está sendo preparado.
// Uso: node ferramentas/teste-video-compartilhar.js (servidor local na porta 8765, na raiz do repositório)
const fs = require('fs'), path = require('path');
const { dolarDoVideo, dataTxt } = require('./video_compartilhar.js');
const RAIZ = path.resolve(__dirname, '..');
let falhas = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok    ' : 'FALHA ') + txt); if (!cond) falhas++; };

// 1. dólar do vídeo (dados guardados no histórico)
const d1 = dolarDoVideo('2026-12-04T11:40:00-03:00');
ok(d1 && d1.valor === 'R$ 5,681' && d1.rot === 'Dólar', 'pregão: último ponto até a hora do vídeo (10h35, R$ 5,681), não o das 12h18');
const d2 = dolarDoVideo('2026-12-04T08:00:00-03:00');
ok(d2 && d2.valor === 'R$ 5,679' && d2.pct === '1,64%' && d2.sentido === 'up' && d2.rot === 'Dólar quinta', 'antes da abertura: fechamento da véspera da edição do dia, nunca o ponto das 9h06');
const d3 = dolarDoVideo('2026-12-05T11:40:01-03:00');
ok(d3 && d3.valor === 'R$ 5,708' && d3.pct === '0,51%' && d3.rot === 'Dólar sexta', 'sábado: fechamento de sexta, com "sexta" no rótulo');
const d4 = dolarDoVideo('2026-12-08T08:00:00-03:00');
ok(d4 && d4.sentido === 'dn' && d4.rot === 'Dólar segunda', 'queda fica marcada como queda (verde no vídeo)');
ok(dolarDoVideo('2026-11-01T10:00:00-03:00') === null, 'sem dado guardado: não mostra dólar nenhum (nunca inventa)');
ok(dataTxt('2026-12-05T11:40:01-03:00') === 'Sáb 5 dez · 11h40', 'data do vídeo no horário de Brasília');

// 15/12 (Mesa nova): um dia por vez; volta pelos dias (‹) até achar o dia do vídeo
async function diaDoVideo(p) {
  for (let i = 0; i < 15 && !(await p.$('[data-midia^="vd-"]')); i++) {
    const foi = await p.evaluate(() => { const bt = document.querySelector('[data-mesa-ir][aria-label="Dia anterior"]'); if (!bt || bt.disabled) return false; bt.click(); return true; });
    if (!foi) break; await p.waitForTimeout(400);
  }
}
(async () => {
  const { chromium, devices } = require('playwright');
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  // os vídeos para compartilhar só existem no main depois do robô: aqui o teste serve um arquivo de vídeo qualquer do repositório
  const amostra = fs.readFileSync(path.join(RAIZ, 'videos', '20261205-114001.p1.mp4'));
  let falta = false; const pedidos = [];
  await ctx.route('**/videos/compartilhar/**', r => { pedidos.push(r.request().url().split('/').pop()); return falta ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'video/mp4', body: amostra }); });
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); falhas++; });
  await p.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"ponto":1,"vencs":1,"calc":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999'); localStorage.removeItem('spot-video-convite');
    navigator.canShare = () => true; navigator.share = (d) => { window.__enviou = (d.files || []).map(f => f.name); return Promise.resolve(); }; });
  await p.goto('http://localhost:8765/app/'); await p.waitForTimeout(5000);

  // 2. camada do vídeo
  const camada = await p.evaluate(async () => {
    const q = await SpotCartaoImagem.videoQuadro({ titulo: 'É hora de comprar?', dataTxt: 'Sáb 5 dez · 11h40', durSeg: 100, dolar: { valor: 'R$ 5,708', pct: '0,51%', sentido: 'up', rot: 'Dólar sexta' } });
    const g = q.canvas.getContext('2d'), soma = (x, y, w, h) => { const d = g.getImageData(x, y, w, h).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i] > 200 ? 1 : 0; return s; };
    const ver = (t) => { q.desenhar(t); return { titulo: soma(64, 450, 700, 80), pe: soma(64, 1600, 952, 50), livreCima: soma(0, 0, 1080, 250) }; };
    return { t2: ver(2), t7: ver(7), w: q.canvas.width, h: q.canvas.height };
  });
  ok(camada.w === 1080 && camada.h === 1920, 'vídeo em pé, 1080 x 1920');
  ok(camada.t2.titulo > 500, 'título aparece no começo');
  ok(camada.t7.titulo === 0, 'título some depois de uns 5 segundos (Diego: para não encobrir informação)');
  ok(camada.t7.pe > 500, 'linha do tempo e dólar continuam no pé');
  ok(camada.t2.livreCima === 0, 'faixa de 250 px de cima livre');

  // 3. app
  await p.click('#t-mesa'); await p.waitForTimeout(1500);
  // 15/12 (Mesa nova): um dia por vez; volta pelos dias (‹) até achar o dia do vídeo
  await diaDoVideo(p);
  await p.evaluate(() => document.querySelector('[data-midia^="vd-"]').click()); await p.waitForTimeout(1500);
  ok(await p.locator('[data-video-enviar]').count() === 1, 'vídeo enviado como arquivo tem o botão de enviar');
  await p.click('[data-video-enviar]');
  await p.waitForFunction(() => { const x = document.querySelector('[data-video-ir]'); return x && !x.disabled; }, null, { timeout: 20000 }).catch(() => {});
  ok(await p.evaluate(() => !document.querySelector('[data-video-ir]').disabled), 'Enviar o vídeo acende quando o arquivo baixou');
  await p.click('[data-video-ir]'); await p.waitForTimeout(300);
  let env = await p.evaluate(() => window.__enviou);
  ok(env && env.length === 1 && /20261205-114001\.mp4$/.test(env[0]) && !/convite/.test(env[0]), 'sem o convite: envia o vídeo sem convite');
  await p.click('[data-video-convite]');
  await p.waitForFunction(() => { const x = document.querySelector('[data-video-ir]'); return x && !x.disabled; }, null, { timeout: 20000 }).catch(() => {});
  await p.click('[data-video-ir]'); await p.waitForTimeout(300);
  env = await p.evaluate(() => window.__enviou);
  ok(env && /convite\.mp4$/.test(env[0]), 'com o convite: envia o arquivo com o convite');
  ok(pedidos.includes('20261205-114001.mp4') && pedidos.includes('20261205-114001.convite.mp4'), 'baixa o arquivo certo de cada versão');
  ok(await p.evaluate(() => localStorage.getItem('spot-video-convite') === '1'), 'lembra a escolha do convite');

  // vídeo ainda não preparado pelo robô (app aberto de novo, sem nada baixado)
  falta = true;
  await p.evaluate(() => { localStorage.setItem('spot-video-convite', '0'); });
  await p.reload(); await p.waitForTimeout(5000);
  await p.click('#t-mesa'); await p.waitForTimeout(1500);
  await diaDoVideo(p);
  await p.evaluate(() => document.querySelector('[data-midia^="vd-"]').click()); await p.waitForTimeout(1200);
  await p.evaluate(() => { const x = document.querySelector('[data-video-enviar]'); x && x.click(); });
  await p.waitForTimeout(1500);
  const aviso = await p.evaluate(() => ({ t: (document.querySelector('.vid-prep') || {}).textContent || '', des: document.querySelector('[data-video-ir]').disabled }));
  ok(/sendo preparado/.test(aviso.t) && aviso.des, 'sem o arquivo pronto: avisa e não deixa enviar');
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
