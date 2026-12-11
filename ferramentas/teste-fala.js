// Editar pela fala (11/12): gravar o pedido, texto ao vivo (reconhecimento simulado), corrigir, enviar com o áudio;
// sem texto, o pedido vai marcado para o Whisper transcrever. O áudio sobe antes do pedido.
// Uso: PRONTOS=/tmp/se/semana/prontos.json SAIDA=/tmp/x/ node ferramentas/teste-fala.js pc|fone
const { chromium, devices } = require('playwright'); const mock = require('./teste-conteudo-mock.js');
const modo = process.argv[2] || 'pc', fone = modo === 'fone', O = (process.env.SAIDA || '/tmp/') + 'fl-' + modo + '-';
const BASE = 'http://localhost:8765/gerencial/conteudo/', POST = process.env.POST || '2026-12-11-c2-esperar', VID = process.env.VID || 'v-2026-12-13-metade';
const FALA = 'troca a frase do último slide por uma pergunta sobre o prazo da fatura';
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }); const er = [], falhas = [];
  const opts = fone ? { ...devices['iPhone 13'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' };
  const ctx = await b.newContext({ ...opts, permissions: ['microphone'] }); const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  // reconhecimento de fala simulado: devolve a frase aos pedaços, como o Safari faz
  await p.addInitScript(fala => {
    window.__semReconhecer = false;
    class SR { start() { if (window.__semReconhecer) throw new Error('sem'); const p = fala.split(' '); let i = 0; this._t = setInterval(() => { i = Math.min(p.length, i + 3); const r = [[{ transcript: p.slice(0, i).join(' ') }]]; r[0].isFinal = i === p.length; this.onresult && this.onresult({ results: r }); if (i === p.length) clearInterval(this._t); }, 150); } stop() { clearInterval(this._t); } }
    window.webkitSpeechRecognition = SR; window.SpeechRecognition = SR;
  }, FALA);
  p.on('pageerror', e => er.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) er.push('console: ' + m.text()); });
  p.on('dialog', d => d.accept());
  const reg = { puts: [], leituras: 0 }; await mock(p, reg);
  await p.goto(BASE + '#inicio'); await mock.cofre(p); await p.reload(); await p.waitForTimeout(600);
  await p.click('#in-abrir'); await p.fill('#senha-in', 'senha-teste'); await p.click('#senha-ok');
  await p.waitForSelector('#in-semana .pl-dia'); await p.waitForTimeout(1000);

  // 1) post: atalho "Pedir pela fala" abre gravando, o texto aparece, corrige e envia com o áudio
  await p.goto(BASE + '#posts/' + POST); await p.waitForTimeout(1200);
  if (!(await p.isVisible('#bt-falar'))) falhas.push('post aberto sem o botão de falar');
  await p.click('#bt-falar'); await p.waitForTimeout(1800);
  if (!(await p.isVisible('#aj-dlg'))) falhas.push('pedido não abriu');
  if (!(await p.$('#fl-caixa.on'))) falhas.push('não começou a gravar');
  if (!/Gravando/.test(await p.textContent('#fl-st'))) falhas.push('sem o relógio da gravação');
  await p.screenshot({ path: O + '01-gravando.png' });
  await p.click('#fl-bt'); await p.waitForTimeout(800);
  const txt = await p.inputValue('#aj-texto');
  if (txt !== FALA) falhas.push('texto ao vivo diferente: ' + txt);
  if (!(await p.isVisible('#fl-audio'))) falhas.push('sem o áudio para ouvir de novo');
  await p.fill('#aj-texto', txt + ', sem mudar a foto');
  await p.screenshot({ path: O + '02-conferir.png' });
  await p.click('#aj-ok'); await p.waitForTimeout(1500);
  const iA = reg.puts.findIndex(c => c.startsWith('semana/pedidos/audio/')), iP = reg.puts.findIndex(c => /^semana\/pedidos\/[^/]+\.json$/.test(c));
  if (iA < 0) falhas.push('áudio não subiu'); if (iP < 0) falhas.push('pedido não subiu'); if (iA > iP) falhas.push('pedido subiu antes do áudio');
  if (iA >= 0 && !(reg.arquivos[reg.puts[iA]].length > 1000)) falhas.push('áudio vazio');
  if (!reg.ajuste || reg.ajuste.pedido !== FALA + ', sem mudar a foto' || reg.ajuste.audio !== reg.puts[iA] || reg.ajuste.transcrever) falhas.push('pedido com texto errado: ' + JSON.stringify(reg.ajuste));
  if (await p.isVisible('#aj-dlg')) falhas.push('pedido não fechou');

  // 2) vídeo, navegador sem reconhecimento: só o áudio, marcado para o Whisper
  await p.evaluate(() => { window.__semReconhecer = true; });
  reg.ajuste = null; const n0 = reg.puts.length;
  await p.goto(BASE + '#videos/' + VID); await p.waitForTimeout(1500);
  await p.click('#bt-ajuste'); await p.waitForTimeout(300);
  if (!(await p.isDisabled('#aj-ok'))) falhas.push('enviar liberado sem texto nem áudio');
  await p.click('#fl-bt'); await p.waitForTimeout(1600); await p.click('#fl-bt'); await p.waitForTimeout(700);
  if (await p.inputValue('#aj-texto')) falhas.push('texto apareceu sem reconhecimento');
  if (await p.isDisabled('#aj-ok')) falhas.push('enviar travado com áudio gravado');
  if (!/transcrito no GitHub/.test(await p.textContent('#fl-sub'))) falhas.push('não avisou que transcreve no GitHub');
  await p.screenshot({ path: O + '03-so-audio.png' });
  await p.click('#aj-ok'); await p.waitForTimeout(1500);
  if (!reg.ajuste || !reg.ajuste.transcrever || reg.ajuste.pedido !== '' || !reg.ajuste.audio || reg.ajuste.post !== VID) falhas.push('pedido só com áudio errado: ' + JSON.stringify(reg.ajuste));
  if (!reg.puts.slice(n0).some(c => c.startsWith('semana/pedidos/audio/'))) falhas.push('áudio do vídeo não subiu');

  // 3) apagar o áudio volta ao começo
  await p.click('#bt-ajuste'); await p.waitForTimeout(300); await p.click('#fl-bt'); await p.waitForTimeout(1200); await p.click('#fl-bt'); await p.waitForTimeout(600);
  await p.click('#fl-apagar'); await p.waitForTimeout(200);
  if (!(await p.isDisabled('#aj-ok')) || await p.isVisible('#fl-audio')) falhas.push('apagar áudio não limpou');
  await p.click('#aj-cancelar');
  console.log(JSON.stringify({ modo, falhas, erros: er }));
  await b.close(); process.exit(falhas.length || er.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
