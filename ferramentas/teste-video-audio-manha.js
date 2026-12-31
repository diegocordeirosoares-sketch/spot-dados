// 20/12 (Diego aprovou a v5): teste do vídeo do áudio da manhã do app de teste (/app-previa/, TestFlight).
// Amanhecer ao fundo, data clara numa linha, SEM taxa no $pot, linha do áudio com a nota andando e, aos 20 s, o $pot entra no botão.
// 31/12 (Diego mandou a captura: "o vídeo do áudio ao compartilhar está na versão antiga"): passa a cobrar o desenho do layout novo que ele
// aprovou: quadro creme no marinho, foto sempre no centro, $pot pequeno no canto dela, título antes da data e a linha mexendo com a voz.
// Uso: node ferramentas/teste-video-audio-manha.js (servidor local na porta 8765, na raiz do repositório)
const { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
let falhas = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok    ' : 'FALHA ') + txt); if (!cond) falhas++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\//, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"ponto":1,"vencs":1,"calc":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999'); });
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); falhas++; });
  await p.goto(APP);
  await p.waitForFunction(() => window.SpotInfoVideoAudio && window.SpotCartaoImagem && SpotCartaoImagem.audioQuadro && SpotCartaoImagem.dataDoAudio, null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const dur = 120;
    const info = SpotInfoVideoAudio({ url: 'audios/20261218-090057.m4a', titulo: 'Dólar · Áudio da manhã', em: '2026-12-18T12:03:00Z', dur });
    info.durSeg = dur;
    // o vídeo da manhã não usa o desenho do $pot com a taxa na antena
    const orig = XMLSerializer.prototype.serializeToString; let comTaxa = 0;
    XMLSerializer.prototype.serializeToString = function (n) { const s = orig.call(this, n); if (/antena-cot/.test(s)) comTaxa++; return s; };
    const q = await SpotCartaoImagem.audioQuadro(info);
    XMLSerializer.prototype.serializeToString = orig;
    const px = (fr, x, y) => { q.desenhar(fr); return Array.from(q.canvas.getContext('2d').getImageData(x, y, 1, 1).data); };
    const branco = (c) => c[0] > 245 && c[1] > 245 && c[2] > 245;
    const verde = (fr) => { q.desenhar(fr); const d = q.canvas.getContext('2d').getImageData(670, 580, 140, 130).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 90 && d[i + 1] > d[i] * 1.6 && d[i + 1] > d[i + 2] * 1.3) n++; return n; };
    const centro = (fr) => { q.desenhar(fr); const d = q.canvas.getContext('2d').getImageData(400, 485, 60, 150).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 240) n++; return n; };
    const faixa = (Q, fr) => { Q.desenhar(fr); return Q.canvas.getContext('2d').getImageData(150, 930, 780, 220).data; }, muda = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) > 40) n++; return n; };
    const v = await SpotCartaoImagem.audioQuadro(Object.assign({}, info, { voz: new Array(dur * 30).fill(.9) })), calado = faixa(q, .5), falando = faixa(v, .5);
    const letras = await (async () => { const f = CanvasRenderingContext2D.prototype.fillText, l = []; CanvasRenderingContext2D.prototype.fillText = function (x, a, y) { l.push([x, y]); return f.apply(this, arguments); }; (await SpotCartaoImagem.audioQuadro(info)).desenhar(.5); CanvasRenderingContext2D.prototype.fillText = f; return l; })();
    return { data: SpotCartaoImagem.dataDoAudio(info), dataEm: info.em, comTaxa, quadro: px(10 / dur, 150, 1330), quadroCanto: px(10 / dur, 990, 1400), ceu: px(10 / dur, 200, 120), pe: px(10 / dur, 540, 1880), spotAntes: verde(10 / dur), spotDepois: verde(30 / dur), foto: [centro(10 / dur), centro(30 / dur)], voz: muda(calado, falando), letras, tam: [q.canvas.width, q.canvas.height] };
  });
  const creme = c => c[0] === 255 && c[1] === 253 && c[2] === 248, y = x => (r.letras.find(l => l[0] === x) || [0, 0])[1];
  ok(r.data === 'Sexta, 18 de dezembro, 9h03', 'data clara numa linha, na hora de Brasília: ' + r.data);
  ok(r.dataEm === '2026-12-18T12:03:00Z', 'o vídeo recebe a hora do áudio');
  ok(r.comTaxa === 0 && !r.letras.some(l => /\d,\d{2}/.test(l[0])), 'o vídeo do áudio não leva a taxa');
  ok(creme(r.quadro) && creme(r.quadroCanto), 'quadro da frente no creme do app ' + r.quadro);
  ok(r.ceu[0] > r.ceu[2] && r.ceu[0] + r.ceu[1] + r.ceu[2] > 150, 'amanhecer ao fundo, acima do quadro (céu quente, não preto)');
  ok(r.pe[2] > r.pe[0] + 25 && r.pe[2] < 90, 'o pé é marinho, não preto ' + r.pe);
  ok(y('Dólar, áudio da manhã') > 0 && y('Dólar, áudio da manhã') < y(r.data) && !r.letras.some(l => /áudio.* · | · áudio/i.test(l[0])), 'título em cima da data, sem o pontinho no meio');
  ok(r.spotAntes > 1500 && r.spotDepois === 0, 'o $pot pequeno fica no canto da foto e, aos 20 s, entra no botão ' + r.spotAntes + ' ' + r.spotDepois);
  ok(r.foto.every(n => n === 0), 'a foto do Diego fica no centro o tempo todo ' + r.foto);
  ok(r.voz > 800, 'a linha mexe com a voz (' + r.voz + ' pontos)');
  ok(r.tam.join() === '1080,1920' && r.letras.every(l => l[1] >= 250 && l[1] <= 1670), 'em pé, com as faixas de 250 px livres');
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
