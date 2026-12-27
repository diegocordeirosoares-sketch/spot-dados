// 08/12 (Diego): vídeo do áudio para Reels, Stories e grupos. Roda no GitHub (workflow video-audio.yml):
// para cada áudio de diego.json (e do histórico recente) sem vídeo, abre o app num Chromium, desenha o quadro
// vertical (SpotCartaoImagem.audioQuadro) instante a instante e junta com o som no FFmpeg: audios/<nome>.mp4.
// Uso: node ferramentas/video_audio.js [--url http://localhost:8765/app/] [--so arquivo.m4a] [--refazer]
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..'), FPS = 6;
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL_APP = arg('--url', 'http://localhost:8765/app/'), SO = arg('--so', null), REFAZER = process.argv.includes('--refazer');
// 17/12 (Diego): o app de teste (/app-previa/, TestFlight) tem o desenho novo do áudio (foto do Diego ao lado do $pot).
// Com --sufixo .previa o vídeo sai desse app em audios/<nome>.previa.mp4, e o app da loja segue com o seu audios/<nome>.mp4.
const SUFIXO = arg('--sufixo', '');

function audiosParaFazer() {
  const lista = [], vistos = new Set();
  const juntar = (f) => { try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); for (const a of [...(Array.isArray(d.audios) ? d.audios : []), d.audio]) if (a && a.url) lista.push(a); } catch (e) {} };
  juntar(path.join(RAIZ, 'diego.json'));
  const hist = path.join(RAIZ, 'historico');
  if (fs.existsSync(hist)) fs.readdirSync(hist).filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().slice(-1).forEach(n => juntar(path.join(hist, n)));
  return lista.filter(a => {
    const nome = path.basename(new URL(a.url, 'https://x/').pathname);
    if (!/\.(m4a|mp3|aac|wav|ogg)$/i.test(nome) || vistos.has(nome)) return false; vistos.add(nome);
    if (SO && nome !== SO) return false;
    a.arq = path.join(RAIZ, 'audios', nome); a.mp4 = a.arq.replace(/\.[^.]+$/, SUFIXO + '.mp4');
    return fs.existsSync(a.arq) && (REFAZER || !fs.existsSync(a.mp4));
  });
}

(async () => {
  const fila = audiosParaFazer();
  if (!fila.length) { console.log('nenhum áudio sem vídeo'); return; }
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"ponto":1,"vencs":1,"calc":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999');
    localStorage.setItem('spot-recados', JSON.stringify({ dia: new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), calar: 1, ja: {} })); });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('erro na página:', e.message));
  await p.goto(URL_APP); await p.waitForFunction(() => window.SpotInfoVideoAudio && window.SpotCartaoImagem && window.SpotCartaoImagem.audioQuadro, null, { timeout: 30000 });
  await p.waitForTimeout(3000);
  for (const a of fila) {
    const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.arq]).toString().trim() || a.duracaoSeg || 0;
    if (!(dur > 0)) { console.log('sem duração:', a.arq); continue; }
    console.log('vídeo de', path.basename(a.arq), Math.round(dur) + ' s');
    await p.evaluate(async (x) => { const info = SpotInfoVideoAudio({ url: x.url, titulo: x.titulo, em: x.em, dur: x.dur }); info.durSeg = x.dur; window.__Q = await SpotCartaoImagem.audioQuadro(info); },
      { url: a.url, titulo: a.titulo, em: a.em, dur });
    const pasta = fs.mkdtempSync('/tmp/quadros-'), N = Math.ceil(dur * FPS);
    for (let i = 0; i <= N; i++) {
      const u = await p.evaluate((fr) => { __Q.desenhar(fr); return __Q.canvas.toDataURL('image/jpeg', .9); }, i / N);
      fs.writeFileSync(path.join(pasta, 'f' + String(i).padStart(5, '0') + '.jpg'), Buffer.from(u.split(',')[1], 'base64'));
    }
    const tmp = a.mp4 + '.tmp.mp4';
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(pasta, 'f%05d.jpg'), '-i', a.arq,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-r', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', tmp]);
    fs.renameSync(tmp, a.mp4); fs.rmSync(pasta, { recursive: true, force: true });
    console.log('pronto:', path.relative(RAIZ, a.mp4), Math.round(fs.statSync(a.mp4).size / 1e6) + ' MB');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
