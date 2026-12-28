// 28/12/2026 (Diego: "depois que tirou do rodapé do gráfico os espaços foram de fato reaproveitados?... Porque não viu isso nos seus testes?").
// Os outros testes só viam se o dia cheio cabia. Este reprova espaço SOBRANDO. Com valor anotado a altura vai para a linha dentro do cartão.
// 28/12, 8h36, Diego viu o gráfico esticado de quem só acompanha: "sozinho não ficou legal, melhor permanecer como antes". Ali o gráfico tem o
// tamanho de sempre e a sobra se divide: nenhum vão entre as partes passa de 36, e o pé tem limite.
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const CURTO = 'Quinta queda seguida do dólar, de novo pequena, em dia de pouco negócio antes do Natal.', LONGO = 'Inflação americana veio abaixo do esperado e o mercado passou a apostar em corte de juros nos EUA. O dólar perdeu força no mundo e aqui caiu junto, com entrada de exportadores.';
const VIDEO = { id: '20261205-114001', arquivo: 'videos/20261205-114001.mp4', url: null, titulo: 'É hora de comprar?', em: '2026-12-21T10:40:00-03:00', duracao: '1:40', capa: 'videos/capas/20261205-114001.jpg' };
const DIAS = { 'texto curto': { analise: CURTO }, 'texto longo': { analise: LONGO }, 'texto longo e vídeo': { analise: LONGO, videos: [VIDEO] }, 'sem pregão': { dia: '2026-12-26', hora: '10:00' }, 'valor, texto curto': { analise: CURTO, conta: true }, 'valor, texto longo': { analise: LONGO, conta: true } };
const medir = p => p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, q = s => { const e = r.querySelector(s); return e && e.offsetHeight ? e.getBoundingClientRect() : null; };
  const pr = q('#pr'), ca = q('#hoje'), ti = q('#duo'), mo = q('#mot'), fim = Math.max(...['#mot', '#mais', '#vdo', '#prx'].map(s => (q(s) || {}).bottom || 0)), et = Math.min(...[...r.querySelectorAll('#dq *')].filter(e => e.offsetHeight || e.getBBox).map(e => e.getBoundingClientRect()).filter(e => e.height).map(e => e.top)), av = q('.inf9'), nav = q('nav'), dq = q('#dq'), sv = q('#sov');
  return { taxa: ca.top - pr.bottom, titulo: ti.top - ca.bottom, texto: mo.top - ti.bottom, pe: et - fim, graf: (q('#sog') || {}).height || 0, sov: sv ? sv.height : 0, svDentro: !sv || sv.bottom <= ca.bottom - 8, avCima: av.top + parseFloat(getComputedStyle(r.querySelector('.inf9')).paddingTop) - dq.bottom, avBaixo: nav.top - av.bottom, sovTx: sv ? r.querySelector('#sov').textContent : '' }; });
(async () => { const b = await chromium.launch(), casos = [];
  for (const T of [[440, 870], [402, 777], [390, 760], [375, 667]]) for (const [k, o] of Object.entries(DIAS)) casos.push(async () => {
    const n = T.join('x') + ', ' + k, { p, ctx } = await abrir(b, T, Object.assign({ nome: 'Diego', calmo: 1, hora: '14:25', alertas: [5.611] }, o)), m = await medir(p), v = !!o.conta, solto = v && !m.sov, so = !v;
    ok(m.pe >= 4 && m.pe <= (so ? 112 : 42), n + ': sem buraco em cima dos dois quadros (' + Math.round(m.pe) + ')');
    ok(m.titulo >= 7 && m.titulo <= (solto ? 48 : so ? 36 : 32) && m.taxa <= (v ? solto ? 44 : 30 : 26) && m.texto <= (solto ? 16 : 14), n + ': vãos no padrão ' + [m.taxa, m.titulo, m.texto].map(Math.round));
    ok(Math.abs(m.avCima - m.avBaixo) <= 3, n + ': aviso legal com a mesma folga em cima e embaixo ' + [m.avCima, m.avBaixo].map(Math.round)); ok(m.svDentro && !p.erros.length, n + ': gráfico dentro do cartão, sem erro ' + p.erros.join(' | '));
    if (T[0] === 402 && k === 'texto curto') ok(m.graf >= 130 && m.graf <= 160, n + ': gráfico no tamanho de sempre, sem esticar (' + m.graf + ')'); if (T[0] === 402 && k === 'texto longo e vídeo') ok(m.graf <= 130, n + ': com o dia cheio o gráfico diminui (' + m.graf + ')');
    if (T[0] === 402 && k === 'valor, texto curto') ok(m.sov >= 60 && /iniciou em 5,732/.test(m.sovTx) && /alerta 5,611/.test(m.sovTx) && /16\/12/.test(m.sovTx), n + ': a linha desde a anotação, com o alerta: ' + m.sovTx);
    if (k === 'texto curto' || k === 'valor, texto curto') { const antes = await medir(p); await p.setViewportSize({ width: T[0], height: T[1] - 1 }); await p.setViewportSize({ width: T[0], height: T[1] }); await p.waitForTimeout(400); const d = await medir(p); ok(Math.abs(d.graf - antes.graf) < 2 && Math.abs(d.sov - antes.sov) < 2, n + ': medir de novo não muda o tamanho'); }
    await ctx.close();
  });
  for (let i = 0; i < casos.length; i += 3) await Promise.all(casos.slice(i, i + 3).map(f => f().catch(e => ok(false, e.message.split('\n')[0])))); await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0); })();
