// 28/12/2026 (Diego: "depois que tirou do rodapé do gráfico os espaços foram de fato reaproveitados?... Porque não viu isso nos seus testes?").
// Os outros testes só viam se o dia cheio cabia. Este reprova espaço SOBRANDO. Com valor anotado a altura vai para a linha dentro do cartão.
// 28/12, 8h36, Diego viu o gráfico esticado de quem só acompanha: "sozinho não ficou legal, melhor permanecer como antes". Ali o gráfico tem o
// tamanho de sempre e a sobra se divide: nenhum vão entre as partes passa de 36, e o pé tem limite.
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const CURTO = 'Quinta queda seguida do dólar, de novo pequena, em dia de pouco negócio antes do Natal.', LONGO = 'Inflação americana veio abaixo do esperado e o mercado passou a apostar em corte de juros nos EUA. O dólar perdeu força no mundo e aqui caiu junto, com entrada de exportadores.';
const VIDEO = { id: '20261205-114001', arquivo: 'videos/20261205-114001.mp4', url: null, titulo: 'É hora de comprar?', em: '2026-12-21T10:40:00-03:00', duracao: '1:40', capa: 'videos/capas/20261205-114001.jpg' };
const DIAS = { 'texto curto': { analise: CURTO }, 'texto longo': { analise: LONGO }, 'texto longo e vídeo': { analise: LONGO, videos: [VIDEO] }, 'sem pregão': { dia: '2026-12-26', hora: '10:00' }, 'valor, texto curto': { analise: CURTO, conta: true }, 'valor, texto longo': { analise: LONGO, conta: true } };
// 29/12 (Diego aprovou a tela nova): valor, quadro do dólar com o gráfico, dois quadros e o motivo. Os vãos entre os quadros são sempre iguais
const medir = p => p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, q = s => { const e = r.querySelector(s); return e && e.offsetHeight ? e.getBoundingClientRect() : null; }, soa = r.querySelector('.app').classList.contains('soa');
  const ca = q('#hoje'), g = q('#gr5'), k = q('#kq5'), ti = q('#pqh'), mo = q('#mot'), fim = Math.max(...['#mot', '#vdo', '#prx'].map(s => (q(s) || {}).bottom || 0)), av = q('.rod5 .inf9'), sv = q('#sov'), casa = soa ? ca : g;
  return { v1: soa ? null : g.top - ca.bottom, v2: k ? k.top - casa.bottom : null, titulo: ti.top - (k || casa).bottom, texto: mo.top - ti.bottom, pe: av.top - fim, nav: q('#nav').top - av.bottom, graf: (q('#sog') || {}).height || 0, sov: sv ? sv.height : 0, dentro: !sv || sv.bottom <= g.bottom - 6 && sv.top >= q('.zc').bottom - 6, sovTx: sv ? r.querySelector('#sov').textContent : '', q: !!k }; });
(async () => { const b = await chromium.launch(), casos = [];
  for (const T of [[440, 870], [402, 777], [390, 760], [375, 667]]) for (const [k, o] of Object.entries(DIAS)) casos.push(async () => {
    const n = T.join('x') + ', ' + k, { p, ctx } = await abrir(b, T, Object.assign({ nome: 'Diego', calmo: 1, hora: '14:25', alertas: [5.611] }, o)), m = await medir(p), so = !o.conta;
    ok(m.pe >= 4 && m.pe <= (so ? 112 : 42), n + ': sem buraco em cima do aviso (' + Math.round(m.pe) + ')'); ok(m.q, n + ': os dois quadros na tela');
    ok((so || m.v1 >= 8 && Math.abs(m.v1 - m.v2) <= 1) && m.v2 >= 8 && m.v2 <= 22 && m.titulo >= 9 && m.titulo <= 36 && m.texto <= 14, n + ': vãos iguais entre os quadros ' + [m.v1, m.v2, m.titulo, m.texto].map(Math.round));
    ok(m.nav >= 0 && m.dentro && !p.erros.length, n + ': aviso acima da barra e gráfico dentro do quadro, sem erro ' + p.erros.join(' | '));
    if (T[0] === 402 && k === 'texto curto') ok(m.graf >= 130 && m.graf <= 160, n + ': gráfico no tamanho de sempre, sem esticar (' + m.graf + ')'); if (T[0] === 402 && k === 'texto longo e vídeo') ok(m.graf <= 130, n + ': com o dia cheio o gráfico diminui (' + m.graf + ')');
    if (T[0] === 402 && k === 'valor, texto curto') { /* 30/12 (Diego): abre no preço de hoje; a linha desde a anotação fica no botão */ ok(m.sov >= 60 && /9h/.test(m.sovTx) && /17h/.test(m.sovTx), n + ': a linha de hoje: ' + m.sovTx); const poe = i => p.evaluate(i => { const r = document.querySelector('#ag5').shadowRoot; r.querySelector('#sov8').click(); r.querySelector('.mp8 [data-sp="' + i + '"]').click(); return r.querySelector('#sov').textContent; }, i), x = await poe(1); ok(/16\/12/.test(x) && /agora/.test(x), n + ': a linha desde a anotação: ' + x); await poe(0); }
    if (k === 'texto curto' || k === 'valor, texto curto') { const antes = await medir(p); await p.setViewportSize({ width: T[0], height: T[1] - 1 }); await p.setViewportSize({ width: T[0], height: T[1] }); await p.waitForTimeout(400); const d = await medir(p); ok(Math.abs(d.graf - antes.graf) < 2 && Math.abs(d.sov - antes.sov) < 2, n + ': medir de novo não muda o tamanho'); }
    await ctx.close();
  });
  for (let i = 0; i < casos.length; i += 3) await Promise.all(casos.slice(i, i + 3).map(f => f().catch(e => ok(false, e.message.split('\n')[0])))); await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0); })();
