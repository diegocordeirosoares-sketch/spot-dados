// 21/12/2026 noite (Diego): "as linhas retas que avisam os acontecimentos vão complicar a cabeça do usuário. Melhor só os pontos
// no gráfico e quando sair um dado o mascote desce até próximo do ponto e avisa do dado que saiu. E de vez em quando ele avisa
// que se clicar no ponto do gráfico ele conta o que aconteceu." A linha do alerta fica; o áudio fica, com o microfone menor.
// Confere no iPhone 16 e no SE: sem linhas retas nem nomes; pontos em cima da linha do dólar; dois dados quase na mesma hora;
// o $pot e o balão sem cobrir linha, pontos ou números; uma visita só por dado; o toque abre o Story do ponto mais perto;
// o microfone pequeno, sem cobrir nada, abre o áudio; a dica rara, que para depois do primeiro toque e nunca divide o dia com
// outro lembrete. FOTOS=pasta guarda as telas.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-grafico-pontos.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const DIA = '2026-12-21', BASE = 5.659, hh = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const K = [[9, 5.678], [9.5, 5.6885], [10.2, 5.690], [11, 5.683], [12.4, 5.6795], [13.5, 5.681], [15.25, 5.676], [16, 5.664], [17, 5.656]];
const val = t => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const a = K[i - 1], b = K[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) + .0011 * Math.sin(t * 9) + .0007 * Math.sin(t * 23); } return 5.656; };
// dia do print do Diego (22/12): a linha sobe logo depois da primeira cotação
const KQ = [[9, 5.6465], [9.08, 5.6498], [9.17, 5.6468], [9.33, 5.6485], [9.5, 5.6518], [9.67, 5.6488], [9.83, 5.6472], [10, 5.6502], [10.17, 5.6478], [10.33, 5.6535], [10.7, 5.6565], [11, 5.6535], [11.5, 5.6445], [12, 5.6462], [14, 5.6405], [15.25, 5.642], [16, 5.638], [17, 5.6395]];
const naCurva = (k, t) => { for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1], b = k[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return k[k.length - 1][1]; };
const ORDEM = { prox: '2026-12-25', dias: [] };
(async () => {
  const b = await chromium.launch();
  async function abrir([w, h], hora, o) {
    const F = ler('hoje-2026-12-21.json'), D = ler('diego-2026-12-21.json'), now = Date.parse(DIA + 'T' + hora + ':00-03:00'), M = +hora.slice(0, 2) * 60 + +hora.slice(3);
    F.serie = []; F.fechamento = null; F.linhaDoTempo = F.linhaDoTempo.filter(x => Date.parse(x.em) <= now);
    F.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; });
    if (M > 635) F.agenda.find(a => a.id === 'a2').resultado = { frase: 'Veio em -0,21, abaixo do esperado', em: DIA + 'T10:30:00-03:00', fonte: 'Fed de Chicago' };
    if (o.juntos) F.agenda.push({ id: 'j2', tipo: 'dados-eua', em: DIA + 'T12:25:00-03:00', titulo: 'EUA: vendas de casas usadas', pais: 'US', resultado: { frase: 'Subiram 0,5% em novembro', em: DIA + 'T12:27:00-03:00', fonte: 'NAR' } });
    F.agenda.sort((x, y) => Date.parse(x.em) - Date.parse(y.em));
    D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.criadoEm || t.em) <= now);
    D.audio = o.audio ? { id: 'au21', url: 'https://app.mesadecambio.com.br/audio/x.mp3', em: DIA + 'T' + (o.audio === 1 ? '09:03' : o.audio) + ':00-03:00', titulo: 'Leitura do Diego', duracaoSeg: 142 } : null;
    const pontos = []; for (let m = 540; m <= M; m += 5) pontos.push({ em: DIA + 'T' + hh(m) + ':00-03:00', valor: +(o.cheio && m < 740 ? 5.6365 + (m / 5 % 2) * .021 : o.queda ? naCurva(KQ, m / 60) : val(m / 60)).toFixed(4) }); const U = pontos[pontos.length - 1];
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const J = (r, x) => ctx.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
    await J('**/hoje.json*', F); await J('**/diego.json*', D);
    await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: /serie(\?|$)/.test(r.request().url()) && !/dia=/.test(r.request().url()) ? JSON.stringify({ dia: DIA, pontos }) : '{"dia":"","pontos":[]}' }));
    await J(/awesomeapi|workers\.dev\/dolar/, { USDBRL: { bid: String(U.valor), create_date: DIA + ' ' + hora + ':00', pctChange: ((U.valor / BASE - 1) * 100).toFixed(2), low: o.queda ? '5.638' : '5.655', high: o.queda ? '5.6565' : '5.691' } });
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: now });
    await p.addInitScript(([o, now, ORDEM]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); const L = localStorage, S = (k, v) => L.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 });
      S('spot-vencs', [{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.72, em: Date.parse('2026-12-10T12:00:00-03:00') }]); S('spot-perfil', { lado: 'paga', conta: 'v1' });
      S('spot-lembretes', o.lemb || ORDEM); if (o.visto) S('spot-ag3-visto', 'ult:' + o.visto);
      S('spot-aviso-audio', { dia: '2026-12-21', id: 'au21', n: 1, ouviu: 1 });
      if (o.al) S('spot-alertas', [{ id: 'a1', valor: o.al, dir: 'acima', criadoEm: now }]); }, [o, now, ORDEM]);
    await p.goto(APP); await p.waitForSelector('#fig svg path.linha', { state: 'attached', timeout: 15000 }).catch(() => {}); await p.waitForTimeout(o.espera || 2900);
    // com a máquina ocupada o balão pode demorar: espera ele aparecer (se não vier em 15 s, a conferência falha como antes)
    if (o.fala) { await p.waitForSelector('.ag3-balao', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600); }
    return { p, ctx };
  }
  // o que o $pot, o balão, o microfone e o "Anotar alerta" cobrem (medido aqui, sem usar o código do app)
  const medir = p => p.evaluate(() => {
    const q = s => document.querySelector(s), R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const sv = q('#fig svg'), m = sv.getScreenCTM(), ln = sv.querySelector('path.linha'), linha = [];
    for (let d = 0; d <= ln.getTotalLength(); d += 2) { const k = ln.getPointAtLength(d); linha.push([m.a * k.x + m.e, m.d * k.y + m.f]); }
    const vis = e => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
    const nums = [...sv.querySelectorAll('text:not(.num-fato)')].filter(vis).map(e => [e.textContent, R(e)]).concat([...document.querySelectorAll('#p-agora .ag3-tag, #p-agora .ag3-n, #p-agora .ag3-v, #p-agora .ag3-leg')].map(e => [e.textContent, R(e)]));
    const pts = [...sv.querySelectorAll('.fato .center')].map(e => [e.parentNode.dataset.id, R(e)]);
    const cobre = (x, semPontos) => { if (!x || !x.w) return ['sem caixa']; const c = []; if (linha.some(k => k[0] > x.l && k[0] < x.r && k[1] > x.t && k[1] < x.b)) c.push('linha');
      nums.forEach(n => { if (n[1].w && x.l < n[1].r && x.r > n[1].l && x.t < n[1].b && x.b > n[1].t) c.push(n[0]); }); if (!semPontos) pts.forEach(n => { if (x.l < n[1].r && x.r > n[1].l && x.t < n[1].b && x.b > n[1].t) c.push('ponto ' + n[0]); }); return c; };
    const bl = q('.ag3-balao'), sw = q('.sw.guia .sw-botao'), mic = q('.ag3-mic'), an = q('.ag4-al');
    return { retas: document.querySelectorAll('#p-agora .ag3-marco, #p-agora .ag3-fio, #p-agora .fio-m').length, nomes: /Balança|confiança|atividade|Fecha\b|Áudio do Diego/i.test(q('#p-agora .fita-graf').innerText),
      longe: pts.map(n => { const cx = (n[1].l + n[1].r) / 2, cy = (n[1].t + n[1].b) / 2; return Math.min(...linha.map(k => Math.hypot(k[0] - cx, k[1] - cy))); }), pts, alerta: !!sv.querySelector('.aviso-lin'), eixo17: nums.some(n => n[0] === '17h'),
      bal: bl && R(bl).w ? { txt: bl.innerText, id: bl.dataset.id, cobre: cobre(R(bl)), dentro: R(bl).l >= 0 && R(bl).r <= innerWidth } : null, sw: sw ? { r: R(sw), cobre: cobre(R(sw)) } : null, mic: mic ? { r: R(mic), cobre: cobre(R(mic)) } : null, anotar: an && vis(an) ? cobre(R(an)) : null };
  });
  const story = p => p.evaluate(() => { const e = document.querySelector('#ag3-st'); return e ? (e.querySelector('.st-c h3') || {}).textContent || '' : null; });
  const centro = (r, id) => { const c = r.pts.find(x => x[0] === id)[1]; return [(c.l + c.r) / 2, (c.t + c.b) / 2]; };
  const foto = async (p, n) => { if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await p.screenshot({ path: path.join(FOTOS, n + '.png') }); } };
  async function aparelho(nome, tam) {
    const s = nome === 'SE' ? '-se' : '-16';
    await Promise.all([
      (async () => { // dia comum
        const { p, ctx } = await abrir(tam, '16:05', { visto: 'a4', al: 5.7 }), r = await medir(p); await foto(p, '1-dia-comum' + s);
        ok(r.retas === 0 && !r.nomes, nome + ': nenhuma linha reta nem nome de acontecimento no gráfico');
        ok(r.pts.length === 3 && r.longe.every(d => d < 1.6), nome + ': os pontos ficam em cima da linha do dólar: ' + r.longe.map(d => d.toFixed(1)));
        ok(r.alerta && r.eixo17, nome + ': a linha do alerta continua e o eixo vai até as 17h');
        ok(!r.bal && !r.sw, nome + ': sem dado novo, o $pot fica no lugar dele');
        const c = centro(r, 'a3'); await p.touchscreen.tap(c[0] + 9, c[1] + 13); await p.waitForTimeout(350);
        ok(/Zona do euro/i.test(await story(p) || ''), nome + ': tocar perto do ponto (16 px) abre o Story daquele dado: ' + await story(p));
        ok(await p.evaluate(() => !SpotDicaPonto.pode()), nome + ': depois do primeiro toque num ponto, a dica não volta');
        await ctx.close(); })(),
      (async () => { // saiu um dado, com alerta
        const { p, ctx } = await abrir(tam, '15:16', { al: 5.7, fala: 1 }), r = await medir(p); if (FOTOS) await p.waitForTimeout(900); await foto(p, '2-saiu-um-dado' + s);
        ok(r.bal && /Balança comercial/.test(r.bal.txt) && /15h14/.test(r.bal.txt), nome + ': o $pot diz o que saiu: ' + (r.bal && r.bal.txt.replace(/\n/g, ' | ')));
        ok(r.bal && !r.bal.cobre.length && r.bal.dentro && r.sw && !r.sw.cobre.length, nome + ': $pot e balão sem cobrir linha, pontos ou números: ' + JSON.stringify([r.bal && r.bal.cobre, r.sw && r.sw.cobre]));
        const oc = await p.evaluate(() => SpotLembretes.mostrar() || SpotDicaPonto.mostrar() || !!document.querySelector('.rc-fundo')); ok(!oc, nome + ': enquanto ele conta o dado, nenhum lembrete aparece junto');
        await p.evaluate(() => document.querySelector('.ag3-balao').click()); await p.waitForTimeout(350);
        ok(/Balança/i.test(await story(p) || ''), nome + ': tocar no balão abre o Story do dado');
        await ctx.close(); })(),
      (async () => { // 22/12: medido no meio de um pulinho, o $pot sentava em cima do ponto. O lugar não pode depender da hora da medida
        const { p, ctx } = await abrir(tam, '15:16', { al: 5.7, fala: 1 }), lugares = new Set(); await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1500)); // relógio parado: a fala não acaba no meio
        await p.evaluate(() => addEventListener('resize', () => { window.larguraVista = innerWidth; })); // entra depois do app: quando muda, ele já escolheu o lugar
        for (const t of [0, 420, 1860, 2580]) for (const w of [tam[0] + 20, tam[0]]) { await p.evaluate(t => (document.querySelector('.sw.guia .sw-botao') || document.body).getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), t);
          await p.setViewportSize({ width: w, height: tam[1] }); for (let i = 0; i < 100 && await p.evaluate(() => window.larguraVista) !== w; i++) await p.waitForTimeout(50); if (w === tam[0]) lugares.add(await p.evaluate(() => { const e = document.querySelector('.sw.guia'); return e ? e.style.left + ' ' + e.style.top : 'saiu do gráfico'; })); }
        ok(lugares.size === 1 && /px/.test([...lugares][0]), nome + ': o lugar do $pot no gráfico não muda com o pulinho dele: ' + [...lugares].join(' | ')); await ctx.close(); })(),
      (async () => { // sem alerta; uma visita só
        const { p, ctx } = await abrir(tam, '15:16', { fala: 1 }), r = await medir(p); await foto(p, '5-sem-alerta' + s);
        ok(r.bal && !r.bal.cobre.length && r.sw && !r.sw.cobre.length && r.anotar && !r.anotar.length, nome + ': "Anotar alerta" também não cobre a linha nem os pontos: ' + JSON.stringify([r.bal && r.bal.cobre, r.sw && r.sw.cobre, r.anotar]));
        await p.waitForTimeout(8000); const fim = await p.evaluate(() => (document.querySelector('.ag3-balao') || {}).innerText || 'sumiu'); await p.clock.runFor(60000); await p.waitForTimeout(500);
        const dep = await p.evaluate(() => (document.querySelector('.ag3-balao') || {}).innerText || 'nada');
        ok(fim === 'sumiu' && dep === 'nada', nome + ': o balão some sozinho, não se repete quando a cotação atualiza e a dica não vem na mesma abertura: ' + fim + ' | ' + dep);
        await ctx.close(); })(),
      (async () => { // áudio e alerta
        const { p, ctx } = await abrir(tam, '10:40', { visto: 'a2', al: 5.7, audio: 1 }), r = await medir(p); await foto(p, '3-audio-e-alerta' + s);
        ok(r.mic && r.mic.r.w <= 22 && r.mic.r.h <= 28 && !r.mic.cobre.length, nome + ': o microfone do áudio é pequeno e não cobre nada: ' + JSON.stringify(r.mic));
        // 22/12 (Diego): na mão, a miniatura rente à borda parecia entrar no celular. Ela nunca começa antes da margem do "R$"
        const mg = await p.evaluate(() => document.querySelector('#p-agora .ag3-n').getBoundingClientRect().left); ok(r.mic && r.mic.r.l >= mg - .5, nome + ': o microfone começa na margem dos textos: ' + r.mic.r.l + ' >= ' + mg);
        await p.touchscreen.tap(r.mic.r.l + 10, r.mic.r.t + 13); await p.waitForTimeout(350);
        ok(await p.evaluate(() => !!document.querySelector('.ouvir')), nome + ': tocar no microfone abre o áudio'); await ctx.close(); })(),
      ...['09:05', '12:00', '17:05'].map(async hora => { // o áudio na primeira cotação, com a linha subindo: antes ele colava na borda
        const { p, ctx } = await abrir(tam, hora, { visto: hora === '09:05' ? '' : hora === '12:00' ? 'a2' : 'a4', al: 5.662, audio: '09:00', queda: 1 }), r = await medir(p); await foto(p, '7-audio-na-abertura-' + hora.replace(':', '') + s);
        const mg = await p.evaluate(() => document.querySelector('#p-agora .ag3-n').getBoundingClientRect().left);
        const fio = await p.evaluate(() => { const f = document.querySelector('.ag3-mic-fio path'), ln = document.querySelector('#fig path.linha'), m = ln.getScreenCTM(), g = f.getScreenCTM(), L = []; for (let d = 0; d <= ln.getTotalLength(); d += 1) { const k = ln.getPointAtLength(d); L.push([m.a * k.x + m.e, m.d * k.y + m.f]); }
          let perto = 99; for (let d = 9; d <= f.getTotalLength(); d += 1) { const k = f.getPointAtLength(d), x = g.a * k.x + g.e, y = g.d * k.y + g.f; L.forEach(q => { perto = Math.min(perto, Math.hypot(q[0] - x, q[1] - y)); }); } return perto; });
        ok(r.mic && r.mic.r.l >= mg - .5 && !r.mic.cobre.length && fio > 1.5, nome + ', ' + hora + ': o microfone fica dentro da margem, sem cobrir nada, e o fio não corta a linha: ' + JSON.stringify([r.mic && r.mic.r.l, r.mic && r.mic.cobre, +fio.toFixed(1)]));
        ok(await p.evaluate(() => getComputedStyle(document.querySelector('.ag3-mic')).opacity === '1'), nome + ', ' + hora + ': com lugar livre, o microfone fica aceso');
        await ctx.close(); }),
      (async () => { // manhã sem nenhum lugar livre: a miniatura fica apagada, e o toque continua abrindo o áudio
        const { p, ctx } = await abrir(tam, '12:30', { visto: 'a3', al: 5.65, audio: '09:00', queda: 1, cheio: 1 }), r = await medir(p); await foto(p, '8-sem-lugar-livre' + s);
        const op = await p.evaluate(() => +getComputedStyle(document.querySelector('.ag3-mic')).opacity), mg = await p.evaluate(() => document.querySelector('#p-agora .ag3-n').getBoundingClientRect().left);
        const cobre = r.mic.cobre.length > 0; // 22/12: com a escala nova é no 16 que não sobra lugar; no SE sobra um vão em cima da linha
        ok((nome === 'SE' || cobre) && (cobre ? op < .5 && op > .25 : op === 1) && r.mic.r.l >= mg - .5, nome + ': o microfone apaga quando cobre a linha ou um número, e só então: ' + JSON.stringify([op, r.mic.cobre, r.mic.r.l]));
        const cdp = await ctx.newCDPSession(p), x = r.mic.r.l + 10, y = r.mic.r.t + 13; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400);
        ok(await p.evaluate(() => !!document.querySelector('.ouvir')), nome + ': mesmo sem lugar livre, o microfone continua abrindo o áudio no toque'); await ctx.close(); })(),
      (async () => { // dois dados quase na mesma hora
        const { p, ctx } = await abrir(tam, '14:00', { visto: 'j2', al: 5.7, juntos: 1 }), r = await medir(p); await foto(p, '6-dois-dados-juntos' + s);
        const a = centro(r, 'a3'), c = centro(r, 'j2'); ok(Math.hypot(a[0] - c[0], a[1] - c[1]) >= 10 && r.longe.every(d => d < 1.6), nome + ': dois dados com 1 minuto de diferença ficam lado a lado, na linha');
        await p.touchscreen.tap(a[0] - 2, a[1]); await p.waitForTimeout(350); const s1 = await story(p); await p.click('#ag3-st .st-x'); await p.waitForTimeout(500);
        const r2 = await medir(p), c2 = centro(r2, 'j2'); await p.touchscreen.tap(c2[0] + 2, c2[1]); await p.waitForTimeout(350); const s2 = await story(p);
        ok(/Zona do euro/i.test(s1 || '') && /casas usadas/i.test(s2 || ''), nome + ': cada um abre o seu Story: ' + s1 + ' | ' + s2); await ctx.close(); })(),
      (async () => { // dica do toque
        const { p, ctx } = await abrir(tam, '16:05', { visto: 'a4', al: 5.7 }); const deu = await p.evaluate(() => SpotDicaPonto.mostrar()); await p.waitForTimeout(700); const r = await medir(p); await foto(p, '4-dica-do-toque' + s);
        ok(deu && r.bal && /Toque num ponto/.test(r.bal.txt) && !r.bal.cobre.length && !r.sw.cobre.length, nome + ': de vez em quando ele lembra que o ponto aceita o toque, sem cobrir nada ' + JSON.stringify([deu, r.bal && r.bal.txt, r.bal && r.bal.cobre, r.sw && r.sw.cobre]));
        const g = await p.evaluate(() => ({ g: JSON.parse(localStorage.getItem('spot-dica-ponto')), pode: SpotDicaPonto.pode(), l: SpotLembretes.pode() }));
        ok(g.g.n === 1 && !g.pode && !g.l, nome + ': a dica não se repete no dia, e no dia dela não vem outro lembrete');
        const reg = await p.evaluate(() => { const t = v => { localStorage.setItem('spot-dica-ponto', JSON.stringify(v)); return SpotDicaPonto.pode(); }, r = [t({ n: 1, dia: '2026-12-18' }), t({ n: 1, dia: '2026-12-15' }), t({ n: 6, dia: '2026-11-01' })];
          localStorage.removeItem('spot-dica-ponto'); localStorage.setItem('spot-lembretes', '{"dias":["2026-12-21"],"prox":"2026-12-25"}'); r.push(SpotDicaPonto.pode()); return r; });
        ok(reg.join() === 'false,true,false,false', nome + ': folga de 5 dias, no máximo 6 vezes, e nunca no dia de outro lembrete: ' + reg); await ctx.close(); })()
    ]);
  }
  await aparelho('iPhone 16', [393, 759]); await aparelho('SE', [375, 647]);
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
