// 14/12 (Diego escolheu o estilo B): os vídeos que ele posta no app viram vídeo para compartilhar (Reels, Stories, grupos).
// Roda no GitHub (workflow video-compartilhar.yml): para cada vídeo de videos.json enviado como arquivo (arquivo ou partes),
// junta as partes, abre o app num Chromium, desenha a camada (SpotCartaoImagem.videoQuadro) instante a instante e o FFmpeg
// põe o vídeo por baixo, com o som. Saem duas versões, e o Diego escolhe na hora de enviar:
//   videos/compartilhar/<id>.mp4          sem o convite do app
//   videos/compartilhar/<id>.convite.mp4  com o ícone e o selo da App Store no alto à direita
// Vídeo que é só link do Instagram fica de fora (não dá para baixar).
// Uso: node ferramentas/video_compartilhar.js [--url http://localhost:8765/app/] [--so <id>] [--refazer] [--ate <segundos>]
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '..'), FPS = 6, PASTA = path.join(RAIZ, 'videos', 'compartilhar');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL_APP = arg('--url', 'http://localhost:8765/app/'), SO = arg('--so', null), REFAZER = process.argv.includes('--refazer'), ATE = +arg('--ate', 0) || 0;
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const seguro = (p) => typeof p === 'string' && /^videos\/[\w.-]+\.(mp4|mov|m4v|webm)$/i.test(p);

// data e hora de Brasília a partir do "em" (2026-12-05T11:40:01-03:00)
function brasilia(em) {
  const d = new Date(new Date(em).getTime() - 3 * 3600e3);
  return { iso: d.toISOString().slice(0, 10), dia: d.getUTCDay(), d: d.getUTCDate(), m: d.getUTCMonth(), h: d.getUTCHours(), min: d.getUTCMinutes() };
}
function dataTxt(em) { const b = brasilia(em); return DIAS[b.dia] + ' ' + b.d + ' ' + MESES[b.m] + ' · ' + b.h + 'h' + String(b.min).padStart(2, '0'); }
const num = (v, c) => v.toFixed(c).replace('.', ',');

// arquivo do dia (o da raiz, se for do dia; senão o do histórico)
function dadosDoDia(iso) {
  try { const h = JSON.parse(fs.readFileSync(path.join(RAIZ, 'hoje.json'), 'utf8')); if (h.edicao && h.edicao.data === iso) return h; } catch (e) {}
  try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'historico', 'hoje-' + iso + '.json'), 'utf8')); } catch (e) { return null; }
}
// O dólar na hora do vídeo: o último ponto do gráfico do dia até a hora do vídeo. Fora do pregão (noite, fim de semana, feriado)
// vale o fechamento do último pregão, e o rótulo diz o dia ("Dólar sexta"). Sem dado confiável, não mostra nada.
function dolarDoVideo(em) {
  const t0 = new Date(em).getTime();
  for (let k = 0; k < 6; k++) {
    const iso = new Date(t0 - 3 * 3600e3 - k * 86400e3).toISOString().slice(0, 10), h = dadosDoDia(iso);
    if (!h || h.feriado || h.mercadoFechado) continue;
    const serie = (h.serie || []).filter(p => p && typeof p.valor === 'number' && p.valor > 1 && p.valor < 20 && p.em);
    const ant = h.cotacao && typeof h.cotacao.fechamentoAnterior === 'number' ? h.cotacao.fechamentoAnterior : null;
    if (!serie.length) continue;
    // nunca um ponto depois da hora do vídeo (seria um dólar que ainda não existia); antes da abertura vale o dia anterior
    const antes = k === 0 ? serie.filter(p => new Date(p.em).getTime() <= t0 + 5 * 60e3) : serie;
    if (!antes.length) {
      // antes da abertura: o fechamento da véspera que a própria edição do dia traz (o mesmo que o app mostra)
      const f = h.fechamento, u = f && /^\d{4}-\d{2}-\d{2}$/.test(f.data || '') && (f.itens || []).find(i => i && i.id === 'usd' && typeof i.valor === 'number' && i.valor > 1 && i.valor < 20);
      if (u) { const pf = typeof u.variacaoPct === 'number' ? u.variacaoPct : null;
        return { valor: 'R$ ' + num(u.valor, 3), pct: pf == null ? '' : num(Math.abs(pf), 2) + '%', sentido: pf == null || Math.abs(pf) < 0.005 ? 'eq' : pf > 0 ? 'up' : 'dn', rot: 'Dólar ' + DIAS_LONGOS[new Date(f.data + 'T12:00:00Z').getUTCDay()] }; }
      continue;
    }
    const ponto = antes[antes.length - 1];
    const pct = ant ? (ponto.valor / ant - 1) * 100 : null;
    const sentido = pct == null || Math.abs(pct) < 0.005 ? 'eq' : pct > 0 ? 'up' : 'dn';
    return { valor: 'R$ ' + num(ponto.valor, 3), pct: pct == null ? '' : num(Math.abs(pct), 2) + '%', sentido, rot: k === 0 ? 'Dólar' : 'Dólar ' + DIAS_LONGOS[brasilia(ponto.em).dia] };
  }
  return null;
}

function paraFazer() {
  let lista = [];
  try { lista = JSON.parse(fs.readFileSync(path.join(RAIZ, 'videos.json'), 'utf8')).videos || []; } catch (e) { return []; }
  return lista.filter(v => v && /^[\w-]+$/.test(v.id || '') && v.em && (!SO || v.id === SO)).map(v => {
    const partes = Array.isArray(v.partes) && v.partes.length && v.partes.every(seguro) ? v.partes : null;
    const fontes = partes || (seguro(v.arquivo) ? [v.arquivo] : []);
    return { v, fontes: fontes.map(p => path.join(RAIZ, p)), saida: path.join(PASTA, v.id + '.mp4'), convite: path.join(PASTA, v.id + '.convite.mp4') };
  }).filter(x => x.fontes.length && x.fontes.every(f => fs.existsSync(f)) && (REFAZER || !fs.existsSync(x.saida) || !fs.existsSync(x.convite)));
}

function sonda(arq) {
  const o = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:stream_side_data=rotation:format=duration', '-of', 'json', arq]).toString());
  const v = (o.streams || []).find(s => s.codec_type === 'video') || {}, rot = Math.abs(+(((v.side_data_list || [])[0] || {}).rotation || 0));
  return { dur: +o.format.duration || 0, w: rot === 90 ? v.height : v.width, h: rot === 90 ? v.width : v.height, som: (o.streams || []).some(s => s.codec_type === 'audio') };
}

function montar(fonte, info, quadros, conviteArq, saida) {
  // vídeo em pé cobre a tela; vídeo deitado fica inteiro no meio, com ele mesmo desfocado e escuro atrás
  const emPe = info.w / info.h < 0.7;
  const base = emPe ? '[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1[v]'
    : '[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:2,eq=brightness=-0.25[f];[b]scale=1080:-2[p];[f][p]overlay=0:(H-h)/2,setsar=1[v]';
  const ent = ['-i', fonte, '-framerate', String(FPS), '-i', path.join(quadros, 'f%05d.png')];
  let fc = base + ';[1:v]format=rgba[o];[v][o]overlay=0:0:eof_action=repeat[m]';
  if (conviteArq) { ent.push('-i', conviteArq); fc += ';[m][2:v]overlay=0:0[m2]'; }
  fc += ';[' + (conviteArq ? 'm2' : 'm') + ']format=yuv420p[s]';
  const som = info.som ? ['-map', '0:a:0', '-c:a', 'aac', '-b:a', '128k'] : [];
  const tmp = saida + '.tmp.mp4';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...(ATE ? ['-t', String(ATE)] : []), ...ent, '-filter_complex', fc, '-map', '[s]', ...som,
    ...(ATE ? ['-t', String(ATE)] : []), '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-maxrate', '2M', '-bufsize', '4M', '-r', '30',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', tmp]);
  fs.renameSync(tmp, saida);
}

if (require.main === module) (async () => {
  const fila = paraFazer();
  if (!fila.length) { console.log('nenhum vídeo para preparar'); return; }
  const { chromium } = require('playwright');
  fs.mkdirSync(PASTA, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('erro na página:', e.message));
  await p.goto(URL_APP); await p.waitForFunction(() => window.SpotCartaoImagem && window.SpotCartaoImagem.videoQuadro, null, { timeout: 30000 });
  await p.waitForTimeout(2000);
  for (const x of fila) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vcomp-')), fonte = path.join(tmp, 'fonte' + path.extname(x.fontes[0]));
    // as partes são pedaços do mesmo arquivo (o gerencial corta de 7 em 7 MB): juntar é emendar os bytes
    fs.writeFileSync(fonte, Buffer.concat(x.fontes.map(f => fs.readFileSync(f))));
    const s = sonda(fonte), dur = ATE ? Math.min(ATE, s.dur) : s.dur;
    if (!(s.dur > 0) || !s.w) { console.log('vídeo ilegível:', x.v.id); continue; }
    const info = { titulo: x.v.titulo || 'Vídeo da Mesa', dataTxt: dataTxt(x.v.em), durSeg: s.dur, dolar: dolarDoVideo(x.v.em) };
    console.log('vídeo', x.v.id, Math.round(s.dur) + ' s', s.w + 'x' + s.h, info.dolar ? info.dolar.rot + ' ' + info.dolar.valor + ' ' + info.dolar.pct : 'sem dólar');
    await p.evaluate(async (i) => { window.__VQ = await SpotCartaoImagem.videoQuadro(i); window.__VC = await SpotCartaoImagem.videoConvite(); }, info);
    const quadros = path.join(tmp, 'q'); fs.mkdirSync(quadros);
    const N = Math.ceil(dur * FPS);
    for (let i = 0; i <= N; i++) {
      const u = await p.evaluate((t) => { __VQ.desenhar(t); return __VQ.canvas.toDataURL('image/png'); }, i / FPS);
      fs.writeFileSync(path.join(quadros, 'f' + String(i).padStart(5, '0') + '.png'), Buffer.from(u.split(',')[1], 'base64'));
    }
    const cv = path.join(tmp, 'convite.png');
    fs.writeFileSync(cv, Buffer.from((await p.evaluate(() => __VC.toDataURL('image/png'))).split(',')[1], 'base64'));
    montar(fonte, s, quadros, null, x.saida);
    montar(fonte, s, quadros, cv, x.convite);
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log('pronto:', path.relative(RAIZ, x.saida), Math.round(fs.statSync(x.saida).size / 1e6) + ' MB;', path.relative(RAIZ, x.convite), Math.round(fs.statSync(x.convite).size / 1e6) + ' MB');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });

module.exports = { dolarDoVideo, dataTxt };
