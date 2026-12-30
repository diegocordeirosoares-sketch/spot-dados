// 21/12 (Diego): "Acima da média ›" na Agora da versão de teste, o cartão para enviar (Stories e feed) e o toque no aviso.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; APP=http://localhost:8765/app-previa/ node ferramentas/teste-caro-tela.js
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
(async () => {
  const { chromium } = require('playwright');
  const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-pregao.json'), 'utf8')); FIX.serie = [];
  const PT = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/ptax-2021-2026.json'), 'utf8')).pontos.filter(x => x.d > '2025-11-10' && x.d <= '2026-12-14');
  const pontos = []; for (let i = 0; i <= 80; i++) { const m = 540 + i * 5; pontos.push({ em: '2026-12-14T' + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + ':00-03:00', valor: +(5.75 + 0.016 * Math.sin(i / 25)).toFixed(4) }); }
  const conta = JSON.stringify([{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.52, em: Date.parse('2026-12-10T12:00:00-03:00') }]);
  const b = await chromium.launch();
  async function abrir(w, h, op) {
    op = op || {};
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const j = (r, x) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(x) });
    await ctx.route('**/hoje.json*', r => j(r, FIX));
    await ctx.route('**/historico/ano.json*', r => op.semAno ? r.fulfill({ status: 404, body: '' }) : j(r, { versao: 1, pontos: op.pontos || PT }));
    await ctx.route(/workers\.dev/, r => j(r, /serie(\?|$)/.test(r.request().url()) && !/dia=/.test(r.request().url()) ? { dia: '2026-12-14', pontos } : { dia: '', pontos: [] }));
    if (op.consulta) await ctx.route(/workers\.dev\/consulta/, r => j(r, op.consulta));
    await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => j(r, { USDBRL: { bid: '5.7473', create_date: '2026-12-14 15:40:00', pctChange: '-0.05', low: '5.744', high: '5.768' } }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: Date.parse(op.hora || '2026-12-14T15:40:00-03:00') });
    await p.addInitScript(([c]) => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
      localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'viagem', valor: 3000 })); localStorage.setItem('spot-vencs', c); localStorage.setItem('spot-ag3-visto', 'ult:x');
      window.__env = []; navigator.canShare = () => true; navigator.share = d => { window.__env.push({ n: (d.files || []).length, t: d.text || '' }); return Promise.resolve(); }; }, [conta]);
    await p.goto((op.app || APP) + (op.q || '')); await p.waitForTimeout(2600);
    return { p, ctx };
  }
  // 22/12: o rótulo comprido era cortado por um pai com overflow e o teste não via; agora mede contra todos os pais
  const CORTADO = "window.cortado=function(c){if(!c)return false;var a=c.getBoundingClientRect(),e=c.querySelector('em').getBoundingClientRect(),p=c;if(e.right>a.right+1||c.scrollWidth>c.clientWidth+1)return true;while((p=p.parentElement)&&p!==document.body){var s=getComputedStyle(p);if(s.overflowX!=='visible'){var r=p.getBoundingClientRect();if(e.right>r.right+.5||a.left<r.left-.5)return true}}return false}";
  const medir = p => p.evaluate(CORTADO).then(() => p.evaluate(() => { const q = s => document.querySelector(s), R = e => e && e.getBoundingClientRect(), c = q('#p-agora [data-caro]'), rol = q('#rolagem'), l = q('#p-agora .leg-ontem');
    return { corte: cortado(c), t: c ? c.textContent.trim() : '', esq: c && R(c).left, dir: c && R(c).right, alt: c && R(c).height, meio: c && (R(c).top + R(c).bottom) / 2, leg: l && R(l), bts: R(q('#p-agora .ag2-faixa')), ac: R(q('#p-agora .ag4-acoes')), fig: R(q('#fig')).height, rola: rol.scrollHeight > rol.clientHeight + 1 }; }));
  const figSem = {};
  await Promise.all([['iPhone SE', 375, 647], ['iPhone 16', 393, 759], ['iPhone 16 Pro Max', 430, 836]].map(async ([nome, w, h]) => {
    const s = await abrir(w, h, { semAno: true }), r0 = await medir(s.p); await s.ctx.close();
    ok(!r0.t, nome + ': sem a PTAX do ano, nada aparece');
    const { p, ctx } = await abrir(w, h), r = await medir(p);
    ok(r.t === 'Acima da média›' && !r.corte && await p.evaluate(() => { const e = document.querySelector('[data-caro] em'); return !!e && e.getBoundingClientRect().height > 8 && getComputedStyle(e).borderTopWidth === '0px'; }), nome + ': "' + r.t + '"');
    ok(r.esq >= r.leg.right && r.dir <= r.bts.right + 1 && r.ac.top >= r.leg.bottom && Math.abs(r.meio - (r.leg.top + r.leg.height / 2)) < 3 && r.alt >= 34, nome + ': cabe na linha do "sexta", acima do alerta e dos botões, com área de toque (' + [r.leg.right, r.esq, r.dir, r.bts.right, r.alt].map(Math.round) + ')');
    ok(Math.abs(r.fig - r0.fig) < 1 && r.rola === r0.rola, nome + ': o gráfico não encolhe e a tela não passa a rolar (' + r0.fig + ' e ' + r.fig + ')');
    // o nome de dia mais comprido (segunda) com o rótulo mais comprido
    const lg = await p.evaluate(() => { document.querySelector('.leg-ontem').lastChild.textContent = 'segunda 5,750'; document.querySelector('[data-caro]').firstChild.textContent = 'Abaixo da média'; const a = document.querySelector('[data-caro]').getBoundingClientRect(), l = document.querySelector('.leg-ontem').getBoundingClientRect(), z = document.querySelector('.ag2-faixa').getBoundingClientRect(); return [l.right, a.left, a.right, z.right + 1, l.height, cortado(document.querySelector('[data-caro]'))]; });
    ok(lg[0] <= lg[1] && lg[2] <= lg[3] && lg[4] < 24 && !lg[5], nome + ': também cabe com "segunda" e "Abaixo da média" (' + lg.map(Math.round) + ')');
    await ctx.close();
  }));
  // o cartão, os dois formatos e o envio
  { const { p, ctx } = await abrir(393, 759); if (FOTOS) await p.screenshot({ path: FOTOS + '/agora.png' });
    await p.click('[data-caro]'); await p.waitForSelector('#ag3-st .st-caro'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.querySelector('.pe2')), 'o toque abre o Story, sem a prévia de encaminhamento');
    if (FOTOS) await p.screenshot({ path: FOTOS + '/story-dia.png' });
    // toque no lado direito (não há próxima tela) fecha; deslizar para baixo e o X também
    await p.mouse.click(360, 330); ok(await p.evaluate(() => !document.querySelector('#ag3-st')), 'tocar à direita na única tela fecha, sem prender a pessoa');
    await p.click('[data-caro]'); await p.evaluate(() => { const e = document.querySelector('#ag3-st .st-caro'), t = y => new Touch({ identifier: 1, target: e, clientX: 200, clientY: y }); e.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(200)], changedTouches: [t(200)] })); e.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(400)] })); });
    ok(await p.evaluate(() => !document.querySelector('#ag3-st')), 'deslizar para baixo fecha');
    await p.click('[data-caro]'); await p.click('#ag3-st .st-x'); ok(await p.evaluate(() => !document.querySelector('#ag3-st')), 'o X fecha');
    await p.click('[data-caro]'); await p.click('#ag3-st [data-st-enviar]'); await p.waitForSelector('.pe-seq img'); await p.waitForFunction(() => !document.querySelector('[data-pe-fmt="feed"]').disabled);
    const r = await p.evaluate(async () => { const im = document.querySelector('.pe-seq img'), f = document.querySelector('.pe-seq-feed img'); await Promise.all([im.decode(), f.decode()]); return { t: document.querySelector('.pe-tit').textContent, s: [im.naturalWidth, im.naturalHeight], f: [f.naturalWidth, f.naturalHeight] }; });
    ok(r.t === 'O dólar está caro ou barato?' && r.s.join() === '1080,1920' && r.f.join() === '1080,1350', 'o Enviar abre a prévia de encaminhamento, em Stories e em feed: ' + JSON.stringify(r));
    await p.waitForTimeout(500); if (FOTOS) await p.screenshot({ path: FOTOS + '/folha.png' });
    if (FOTOS) for (const [s, n] of [['.pe-seq img', 'dia-stories'], ['.pe-seq-feed img', 'dia-feed']]) fs.writeFileSync(FOTOS + '/' + n + '.png', Buffer.from(await p.evaluate(s => { const m = document.querySelector(s), c = document.createElement('canvas'); c.width = m.naturalWidth; c.height = m.naturalHeight; c.getContext('2d').drawImage(m, 0, 0); return c.toDataURL('image/png').split(',')[1]; }, s), 'base64'));
    await p.click('.pe-bts [data-pe-normal]'); const e = await p.evaluate(() => window.__env[0]);
    ok(e && e.n === 1 && /^O dólar está caro ou barato\? Acima da média do ano\. Hoje: R\$ 5,\d{3} · Média do ano: R\$ 5,\d{3} · Máxima: R\$ 5,\d{3} \(PTAX\)\./.test(e.t) && /apps\.apple\.com/.test(e.t), 'Enviar manda 1 imagem e o texto: ' + (e && e.t.split('\n')[0]));
    ok(!/3\.000/.test(e.t) && !/feche o c[âa]mbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d|compre\b/i.test(e.t), 'sem o valor da pessoa e no tom');
    await ctx.close(); }
  // toque no aviso
  { const { p, ctx } = await abrir(393, 759, { q: '?caro=2026-05-11', pontos: JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/ptax-2021-2026.json'), 'utf8')).pontos.filter(x => x.d <= '2026-12-14') });
    await p.waitForSelector('#ag3-st .st-caro'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => [document.querySelector('.st-caro h3').textContent, location.search, document.querySelectorAll('.pe2').length, document.querySelector('.st-caro-n').textContent, document.querySelector('.st-caro-a').textContent]);
    ok(t[0] === 'O menor dólar em 3 meses' && t[1] === '' && t[2] === 0 && t[3] === 'R$4,897' && /11\/05/.test(t[4]), 'o toque no aviso abre o Story daquele dia: ' + t.join(' | '));
    if (FOTOS) await p.screenshot({ path: FOTOS + '/story-menor.png' });
    await p.click('#ag3-st [data-st-enviar]'); await p.waitForSelector('.pe-seq img'); await p.waitForFunction(() => !document.querySelector('[data-pe-fmt="feed"]').disabled); await p.waitForTimeout(500);
    if (FOTOS) { await p.screenshot({ path: FOTOS + '/folha-menor.png' }); for (const [s, n] of [['.pe-seq img', 'menor-stories'], ['.pe-seq-feed img', 'menor-feed']]) fs.writeFileSync(FOTOS + '/' + n + '.png', Buffer.from(await p.evaluate(s => { const m = document.querySelector(s), c = document.createElement('canvas'); c.width = m.naturalWidth; c.height = m.naturalHeight; c.getContext('2d').drawImage(m, 0, 0); return c.toDataURL('image/png').split(',')[1]; }, s), 'base64')); }
    await p.click('.fc-x'); await p.waitForTimeout(600); ok(await p.evaluate(() => !!document.querySelector('#ag3-st .st-caro')), 'fechar a prévia volta ao Story'); await p.click('#ag3-st [data-st-fechar]'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => { const f = document.querySelector('#folha'); return !document.querySelector('#ag3-st') && (!f || f.hidden || !f.classList.contains('aberta')); }), 'fechou, não reabre'); await ctx.close(); }
  { const { p, ctx } = await abrir(393, 759, { q: '?caro=2020-01-01' }); ok(await p.evaluate(() => !document.querySelector('.pe2')), 'dia que não existe: abre a Agora normal'); await ctx.close(); }
  // letra de ler no celular: nada abaixo de 13 px, nada cortado nem rolando, nos tamanhos de iPhone
  await Promise.all([['SE', 375, 647], ['16', 393, 759], ['16 Pro Max', 430, 836]].map(async ([nome, w, h]) => {
    for (const q of ['', '?caro=2026-05-11']) {
      const { p, ctx } = await abrir(w, h, { q, pontos: JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/ptax-2021-2026.json'), 'utf8')).pontos.filter(x => x.d <= '2026-12-14') });
      if (!q) await p.click('[data-caro]'); await p.waitForSelector('.st-caro-g svg'); await p.waitForTimeout(400);
      const m = await p.evaluate(() => { const c = document.querySelector('#ag3-st .st-c'), f = [...document.querySelectorAll('.st-caro p, .st-caro small, .st-caro b, .st-caro h3, .st-caro text')].map(e => parseFloat(getComputedStyle(e).fontSize)), fora = [...document.querySelectorAll('.st-caro *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth + .5); }).length;
        const g = document.querySelector('.st-caro-g').getBoundingClientRect(), tx = [...document.querySelectorAll('.st-caro text')].map(e => e.getBoundingClientRect()); return { min: Math.min(...f), rola: c.scrollHeight - c.clientHeight, fora, g: Math.round(g.height), txt: tx.every(r => r.left >= g.left - 1 && r.right <= g.right + 1 && r.top >= g.top - 1 && r.bottom <= g.bottom + 1), cola: tx.some((a, i) => tx.some((b, k) => k > i && !(a.bottom < b.top || b.bottom < a.top || a.right < b.left || b.right < a.left))) }; });
      if (FOTOS && nome === "SE" && !q) await p.screenshot({ path: FOTOS + "/story-se.png" });
      ok(m.min >= 13 && m.rola <= 1 && !m.fora && m.g >= 120 && m.txt && !m.cola, 'iPhone ' + nome + (q ? ' (menor valor)' : '') + ': cabe, sem rolar, letra legível: ' + JSON.stringify(m)); await ctx.close(); }
  }));
  // 22/12 (Diego: "por que caro, se está abaixo da máxima?"): rótulo, média e máxima na mesma tela, sem contradição,
  // acima, abaixo e na média; em dia de recorde o toque na Agora explica a média (o recorde é do aviso)
  { const TODOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/ptax-2021-2026.json'), 'utf8')).pontos;
    await Promise.all([['acima', '2026-12-21', 393, 759], ['acima-se', '2026-12-21', 375, 647], ['abaixo', '2026-10-13', 393, 759], ['abaixo-se', '2026-10-13', 375, 647], ['media', '2026-10-02', 393, 759], ['recorde', '2026-11-23', 393, 759]].map(async ([nome, dia, w, h]) => {
      const { p, ctx } = await abrir(w, h, { hora: dia + 'T15:40:00-03:00', pontos: TODOS.filter(x => x.d <= dia).slice(-400) });
      const agora = (await medir(p)).t; if (FOTOS) await p.screenshot({ path: FOTOS + '/agora-' + nome + '.png' });
      await p.click('[data-caro]'); await p.waitForSelector('.st-caro-g svg'); await p.waitForTimeout(400); if (FOTOS) await p.screenshot({ path: FOTOS + '/story-' + nome + '.png' });
      const t = await p.evaluate(() => { const q = document.querySelector('.st-caro-n'), n = [...document.querySelectorAll('.st-caro .st-nums span')].map(e => [e.querySelector('small').textContent, parseFloat(e.querySelector('b').textContent.replace(',', '.')), e.scrollWidth <= e.clientWidth + 1]); return { n, r: q.textContent, cabe: q.scrollWidth <= q.clientWidth + 1, tit: document.querySelector('.st-caro h3').textContent, ap: document.querySelector('.st-caro-a').textContent, med: !!document.querySelector('.st-med') && document.querySelector('.st-med-t').textContent, c: document.querySelector('#ag3-st .st-c').scrollHeight - document.querySelector('#ag3-st .st-c').clientHeight }; });
      const [hj, md, mx] = t.n.map(x => x[1]), d = (hj / md - 1) * 100;
      ok(agora === t.r.replace(' do ano', '') + '›' && t.tit === 'O dólar está caro ou barato?' && t.n.length === 3 && t.n[1][0] === 'Média do ano' && t.med === 'média' && t.cabe && t.n.every(x => x[2]) && t.c <= 1 && (/^Acima/.test(t.r) ? hj > md : /^Abaixo/.test(t.r) ? hj < md : /^Na/.test(t.r) && Math.abs(d) < 1.05) && (nome === 'media' ? /^Na/ : /^abaixo/.test(nome) ? /^Abaixo/ : /^Acima/).test(t.r) && t.n[2][0] === (nome === 'recorde' ? 'Mínima' : 'Máxima') && (nome === 'recorde' ? mx < hj : mx >= hj), nome + ': o rótulo bate com os números: ' + JSON.stringify(t));
      if (FOTOS) { await p.click('#ag3-st [data-st-enviar]'); await p.waitForSelector('.pe-seq img'); await p.waitForFunction(() => !document.querySelector('[data-pe-fmt="feed"]').disabled); await p.waitForTimeout(400);
        for (const [s, n] of [['.pe-seq img', 'img-stories-'], ['.pe-seq-feed img', 'img-feed-']]) fs.writeFileSync(FOTOS + '/' + n + nome + '.png', Buffer.from(await p.evaluate(s => { const m = document.querySelector(s), c = document.createElement('canvas'); c.width = m.naturalWidth; c.height = m.naturalHeight; c.getContext('2d').drawImage(m, 0, 0); return c.toDataURL('image/png').split(',')[1]; }, s), 'base64')); }
      await ctx.close(); })); }
  // 21/12: o robô do historico/ano.json atrasou e às 19h44 a tela ainda dizia sexta; a PTAX final de hoje vem do servidor
  const U = (bol) => ({ dia: '2026-12-14', ptax: { USD: { boletins: bol, anterior: { venda: 5.71, dia: '2026-12-11' } }, EUR: null }, radar: [] }), atrasado = PT.filter(x => x.d < '2026-12-11'), noite = '2026-12-14T19:44:00-03:00';
  { const { p, ctx } = await abrir(393, 759, { hora: noite, pontos: atrasado, consulta: U([{ tipo: 'parcial', n: 1, venda: 5.9, hora: '10:04' }, { tipo: 'final', n: null, venda: 5.6759, hora: '13:03' }]) });
    await p.click('[data-caro]'); const t = await p.evaluate(() => document.querySelector('.st-caro').textContent); ok(/PTAX de 14\/12/.test(t) && /Hoje5,676/.test(t), 'arquivo atrasado: usa a PTAX final de hoje'); await ctx.close(); }
  { const { p, ctx } = await abrir(393, 759, { hora: noite, pontos: atrasado, consulta: U([{ tipo: 'parcial', n: 1, venda: 5.9, hora: '10:04' }]) });
    await p.click('[data-caro]'); const t = await p.evaluate(() => document.querySelector('.st-caro').textContent); ok(/PTAX de 11\/12/.test(t) && /Em 11\/125,710/.test(t), 'só parcial: fica a final do dia útil anterior, nunca a parcial'); await ctx.close(); }
  // PTAX parada há mais de uma semana, e o app da loja
  { const { p, ctx } = await abrir(393, 759, { pontos: PT.filter(x => x.d < '2026-12-04') }); ok(!(await medir(p)).t, 'PTAX velha (mais de 7 dias): não diz nada'); await ctx.close(); }
  { const { p, ctx } = await abrir(393, 759, { app: APP.replace('/app-previa/', '/app/') }); ok(await p.evaluate(() => !document.querySelector('[data-caro]') && !window.SpotCaro), 'o app da loja (/app/) não muda'); await ctx.close(); }
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
