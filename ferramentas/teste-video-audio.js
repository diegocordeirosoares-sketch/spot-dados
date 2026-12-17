// 14/12: teste do vídeo do áudio (pedido do Diego): $pot menor; a plaquinha alterna a cada 10 s entre a taxa e o "$";
// nos últimos 5 s fica o "$" com a nota e a bandeira dos EUA do próprio desenho (etiqueta note-us). Sem seta na cabeça.
// Uso: node ferramentas/teste-video-audio.js (servidor local na porta 8765, na raiz do repositório)
const { chromium } = require('playwright');
let falhas = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok    ' : 'FALHA ') + txt); if (!cond) falhas++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.addInitScript(() => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"ponto":1,"vencs":1,"calc":1,"mesa":1}'); localStorage.setItem('spot-novidades-avisadas', '9999'); });
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); falhas++; });
  await p.goto('http://localhost:8765/app/');
  await p.waitForFunction(() => window.SpotInfoVideoAudio && window.SpotCartaoImagem && SpotCartaoImagem.faseSpot, null, { timeout: 30000 });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const F = SpotCartaoImagem.faseSpot, dur = 112, fases = {};
    [0, 4.9, 5, 9.9, 10, 19.9, 20, 31, 106.9, 107, 111.9].forEach(t => { const f = F(t, dur); fases[t] = f.nome + (f.olhos2 ? '+olhos' : ''); });
    fases.curto = F(8, 9).nome;
    const info = SpotInfoVideoAudio({ url: 'audios/20261214-090504.m4a', titulo: 'Áudio da manhã', em: '2026-12-14T12:05:04Z', dur });
    const temTaxa = (s) => !!(s && s.querySelector('[id$="antena-cot"]'));
    const badgeVisivel = (s) => { const g = s && s.querySelector('#vq-badge'); return !!g && g.style.display !== 'none'; };
    const seta = (s) => !!(s && s.querySelector('[id$="placar"]'));
    info.durSeg = dur; const q = await SpotCartaoImagem.audioQuadro(info);
    q.desenhar(0.5); const px = q.canvas.getContext('2d').getImageData(540, 560, 1, 1).data;
    return { fases, taxa1: temTaxa(info.svg), taxaCif: temTaxa(info.svgCif), taxaFim: temTaxa(info.svgFim), badge1: badgeVisivel(info.svg), badgeCif: badgeVisivel(info.svgCif), badgeFim: badgeVisivel(info.svgFim),
      setaFim: seta(info.svgFim), setaCif: seta(info.svgCif), arte: info.svgFim && info.svgFim.querySelector('#vq-badge-art').getAttribute('href'), px: Array.from(px) };
  });
  const f = r.fases;
  ok(f[0] === 'taxa' && f[4.9] === 'taxa' && f[5] === 'taxa+olhos' && f[9.9] === 'taxa+olhos', '0 a 10 s: taxa na plaquinha (olhos com a variação na segunda metade)');
  ok(f[10] === 'cifrao' && f[19.9] === 'cifrao' && f[20] === 'taxa' && f[31] === 'cifrao', 'a cada 10 s troca entre a taxa e o "$"');
  ok(f[106.9] !== 'fim' && f[107] === 'fim' && f[111.9] === 'fim', 'últimos 5 s: fase final');
  ok(f.curto !== 'fim', 'áudio curtinho (até 10 s) não pula direto para o final');
  ok(r.taxa1 && !r.badge1, 'fase da taxa: plaquinha com a taxa, sem a nota');
  ok(!r.taxaCif && !r.badgeCif, 'fase do "$": o cifrão do desenho, sem a taxa e sem a nota');
  ok(!r.taxaFim && r.badgeFim && /note-(mix|us|gpt)$/.test(r.arte || ''), 'final: "$" com a nota e a bandeira dos EUA do próprio $pot');
  ok(!r.setaFim && !r.setaCif, 'nenhuma seta desenhada no "$" nem no final');
  ok(r.px[3] === 255, 'o quadro desenha sem erro');
  // 17/12 (Diego, TestFlight: "o mascote não fez o movimento combinado"): com a foto do Diego, igual ao app, aos 20 s o $pot
  // entra no botão de tocar e some; a foto vai para o centro. Antes disso os dois ficam lado a lado.
  const m = await p.evaluate(async () => {
    const dur = 150, info = SpotInfoVideoAudio({ url: 'audios/20261214-090504.m4a', titulo: 'Áudio da manhã', em: '2026-12-14T12:05:04Z', dur }); info.durSeg = dur;
    const q = await SpotCartaoImagem.audioQuadro(info), g = q.canvas.getContext('2d');
    const verde = (x0, y0, x1, y1) => { const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 1] > 140 && d[i] < 110 && d[i + 2] < 130) n++; return n; };
    const centroFoto = () => { const d = g.getImageData(0, 640, 1080, 1).data; let a = -1, z = -1; for (let x = 100; x < 980; x++) { const k = x * 4; const claro = d[k] > 235 && d[k + 1] > 233 && d[k + 2] > 228; if (!claro) { if (a < 0) a = x; z = x; } } return a < 0 ? null : (a + z) / 2; };
    const em = t => { q.desenhar(t / dur); return { spot: verde(560, 400, 1000, 820), foto: centroFoto() }; };
    return { t10: em(10), t19: em(19.5), t25: em(25), t60: em(60), t149: em(149) };
  });
  ok(m.t10.spot > 200 && m.t19.spot > 200, 'antes dos 20 s: o $pot ao lado da foto (' + m.t10.spot + ', ' + m.t19.spot + ')');
  ok(m.t25.spot < 20 && m.t60.spot < 20 && m.t149.spot < 20, 'depois dos 20 s: o $pot entrou no botão e não volta (' + [m.t25.spot, m.t60.spot, m.t149.spot].join(', ') + ')');
  ok(m.t10.foto != null && m.t10.foto < 470, 'antes: a foto à esquerda do par (' + Math.round(m.t10.foto) + ')');
  ok(m.t60.foto != null && Math.abs(m.t60.foto - 540) < 12, 'depois: a foto do Diego no centro (' + Math.round(m.t60.foto) + ')');
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
