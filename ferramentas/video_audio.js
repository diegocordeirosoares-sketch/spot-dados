// 08/12 (Diego): vídeo do áudio para Reels, Stories e grupos. Roda no GitHub (workflow video-audio.yml):
// para cada áudio de diego.json (e do histórico recente) sem vídeo, abre o app num Chromium, desenha o quadro
// vertical (SpotCartaoImagem.audioQuadro) instante a instante e junta com o som no FFmpeg: audios/<nome>.mp4.
// Uso: node ferramentas/video_audio.js [--url http://localhost:8765/app/] [--so arquivo.m4a] [--refazer]
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright'), { spawn } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), FPS = process.argv.includes('--sufixo') ? 30 : 6; // 31/12: no desenho novo a linha mexe com a voz, então o vídeo é inteiro, 30 quadros por segundo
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

// a voz, 30 medidas por segundo, na mesma conta do app (SpotClaro.ouveVoz): o Chromium do robô não abre m4a
function vozDe(arq) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', arq, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 }), n = 266, o = [];
  for (let i = 0; (i + n) * 2 <= b.length; i += n) { let v = 0; for (let j = 0; j < n; j += 2) { const s = b.readInt16LE((i + j) * 2) / 32768; v += s * s; } o.push(Math.sqrt(v / (n / 2))); }
  const t = [...o].sort((x, y) => x - y)[Math.floor(o.length * .95)] || 1, k = 8000 / n / 30; // 266 amostras dão 30,08 medidas: acerta para 30
  return Array.from({ length: Math.floor(o.length / k) }, (_, i) => +Math.min(1, (o[Math.round(i * k)] || 0) / t).toFixed(3));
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
    await p.evaluate(async (x) => { const info = SpotInfoVideoAudio({ url: x.url, titulo: x.titulo, em: x.em, dur: x.dur }); info.durSeg = x.dur; info.voz = x.voz; window.__Q = await SpotCartaoImagem.audioQuadro(info); },
      { url: a.url, titulo: a.titulo, em: a.em, dur, voz: SUFIXO ? vozDe(a.arq) : null });
    const N = Math.ceil(dur * FPS), tmp = a.mp4 + '.tmp.mp4';
    const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', a.arq,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', FPS > 6 ? '27' : '23', '-r', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    const fim = new Promise((sim, nao) => { f.on('error', nao); f.on('close', c => c ? nao(new Error('ffmpeg saiu com ' + c)) : sim()); }); f.stdin.on('error', () => {}); // o -shortest pode fechar antes do último quadro
    for (let i = 0; i <= N; i++) {
      const u = await p.evaluate((fr) => { __Q.desenhar(fr); return __Q.canvas.toDataURL('image/jpeg', .9); }, i / N);
      if (!f.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await Promise.race([fim, new Promise(ok => f.stdin.once('drain', ok))]);
    }
    f.stdin.end(); await fim;
    fs.renameSync(tmp, a.mp4);
    console.log('pronto:', path.relative(RAIZ, a.mp4), Math.round(fs.statSync(a.mp4).size / 1e6) + ' MB');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
