// 20/12 (Diego aprovou a v5): teste do vídeo do áudio da manhã do app de teste (/app-previa/, TestFlight).
// Amanhecer ao fundo, quadro da frente branco puro, data clara numa linha, SEM taxa no $pot (a taxa fica para o
// fechamento), linha do áudio com a nota andando e, aos 20 s, o $pot entra no botão e a foto do Diego vai ao centro.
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
    return {
      data: SpotCartaoImagem.dataDoAudio(info), dataEm: info.em, comTaxa,
      quadro: px(10 / dur, 150, 1100), quadroCanto: px(10 / dur, 990, 1400),
      ceu: px(10 / dur, 200, 120), pe: px(10 / dur, 540, 1880),
      spotAntes: branco(px(10 / dur, 705, 690)), spotDepois: branco(px(30 / dur, 705, 690)),
      fotoAntes: branco(px(10 / dur, 640, 470)), fotoDepois: branco(px(30 / dur, 640, 470))
    };
  });
  const claro = c => c[0] > 245 && c[1] > 245 && c[2] > 245, soma = c => c[0] + c[1] + c[2];
  ok(r.data === 'Sexta, 18 de dezembro · 9h03', 'data clara numa linha, na hora de Brasília: ' + r.data);
  ok(r.dataEm === '2026-12-18T12:03:00Z', 'o vídeo recebe a hora do áudio');
  ok(r.comTaxa === 0, 'o $pot do vídeo da manhã não leva a taxa na antena');
  ok(claro(r.quadro) && claro(r.quadroCanto), 'quadro da frente em branco puro');
  ok(soma(r.ceu) > 150 && r.ceu[0] > r.ceu[2], 'amanhecer ao fundo, acima do quadro (céu quente, não preto)');
  ok(soma(r.pe) < 120, 'o pé escurece (convite do app legível)');
  ok(!r.spotAntes && r.spotDepois, 'aos 20 s o $pot sai do lado da foto (entra no botão)');
  ok(r.fotoAntes && !r.fotoDepois, 'depois a foto do Diego vai ao centro');
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
