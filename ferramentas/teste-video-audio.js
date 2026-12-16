// 14/12: teste do vídeo do áudio (pedido do Diego): $pot menor; a plaquinha alterna a cada 10 s entre a taxa e o "$";
// nos últimos 5 s fica o "$" com a nota e a bandeira dos EUA do próprio desenho (etiqueta note-us). Sem seta na cabeça.
// Uso: node ferramentas/teste-video-audio.js (servidor local na porta 8765, na raiz do repositório)
const { chromium } = require('playwright');
let falhas = 0;
const ok = (cond, txt) => { console.log((cond ? 'ok    ' : 'FALHA ') + txt); if (!cond) falhas++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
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
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
