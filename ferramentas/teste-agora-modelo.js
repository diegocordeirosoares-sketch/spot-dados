// 22/12/2026 (Diego): a Agora no modelo que ele desenhou. Confere, no iPhone SE, 16 e 16 Pro Max:
// o $pot entre a marca e o (?); a foto da pessoa no canto (sem foto, "Olá, Diego", nunca uma bolinha vazia); a data fora do
// alto e junto da cotação; "Fechou ontem" e a variação fora do gráfico; no gráfico só a linha amarela do alerta, sem quadrinho;
// embaixo dele só o alerta, centralizado; o (?) abre a escolha com o período, mínima e máxima, o enviar e a ajuda; ao lado do
// "Por que mexeu?" a seta sem texto que leva aos Stories da Mesa; o texto fica abaixo do gráfico, cabe com ~180 letras, e
// o Meu objetivo por último, tudo sem rolar; a foto escolhida no Perfil fica só no aparelho; no app do iPhone a opção da foto
// só existe no build com permissão de câmera; antes das 9h a variação é a do último pregão, e não 17h contra 18h de ontem.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-agora-modelo.js     FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const hh = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
// uma imagem de verdade, do próprio repositório, faz o papel da foto da pessoa
const ARQ = path.join(__dirname, '../app-previa/imagens/diego.jpg'), FOTO = 'data:image/jpeg;base64,' + fs.readFileSync(ARQ).toString('base64');
const linha = (dia, ate) => { const l = []; for (let m = 540; m <= Math.min(ate, 1080); m += 5) l.push({ em: dia + 'T' + hh(m) + ':00-03:00', valor: +(5.678 - (m - 540) / 540 * .024 + .003 * Math.sin(m / 40)).toFixed(4) }); return l; };
(async () => {
  const b = await chromium.launch(), rede = [];
  // quando a fala troca, a tela se reencaixa em até meio segundo; a medida só vale com ela parada (600 ms sem mudar).
  // Uma tela que fica rolando continua parada nesse estado, e o teste acusa do mesmo jeito
  async function assentar(p) {
    let antes = '', desde = Date.now(); const fim = Date.now() + 8000;
    while (Date.now() < fim && Date.now() - desde < 600) {
      const x = await p.evaluate(() => { const r = document.querySelector('#rolagem'), f = document.querySelector('#fig'), c = document.querySelector('#conversa'); return [r && r.scrollHeight - r.clientHeight, f && f.offsetHeight, c && c.offsetHeight].join(); });
      if (x !== antes) { antes = x; desde = Date.now(); }
      await p.waitForTimeout(80);
    }
  }
  async function abrir([w, h], o) {
    const dia = o.dia || '2026-12-21', now = Date.parse(dia + 'T' + o.hora + ':00-03:00'), M = +o.hora.slice(0, 2) * 60 + +o.hora.slice(3), manha = M < 540;
    const F = ler('hoje-2026-12-21.json'), D = ler('diego-2026-12-21.json'); F.serie = [];
    F.edicao.data = dia; D.data = dia;
    if (manha) { F.agenda = []; F.linhaDoTempo = []; D.textos = []; F.resumo = null; Object.assign(F.cotacao, { valor: 5.656, fechamentoAnterior: 5.656, variacaoPct: null, observadoEm: '2026-12-21T17:00:00-03:00' });
      F.fechamento = { data: '2026-12-21', itens: [{ id: 'usd', nome: 'Dólar à vista', valor: 5.656, casas: 3, variacaoPct: o.pub === undefined ? -0.42 : o.pub }] }; }
    else { F.fechamento = null; F.linhaDoTempo = F.linhaDoTempo.filter(x => Date.parse(x.em) <= now); F.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; }); D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.criadoEm || t.em) <= now); }
    D.audio = o.aud ? { id: 'au', url: 'https://app.mesadecambio.com.br/audio/x.mp3', em: dia + 'T' + o.aud + ':00-03:00', titulo: 'Áudio da manhã', duracaoSeg: 157 } : null; if (o.analise) F.analises = [o.analise];
    const hoje = manha ? [] : linha(dia, M), ontem = linha('2026-12-21', 1080), U = hoje[hoje.length - 1];
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: FOTOS ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    ctx.on('request', r => { const d = r.postData(); if (d) rede.push(d); });
    const J = (r, x) => ctx.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
    await J('**/hoje.json*', F); await J('**/diego.json*', D);
    await ctx.route(/workers\.dev/, r => { const u = r.request().url(); r.fulfill({ contentType: 'application/json', body: JSON.stringify(/serie/.test(u) ? (/dia=2026-12-21/.test(u) && manha ? { dia: '2026-12-21', pontos: ontem } : !/dia=/.test(u) && U ? { dia, pontos: hoje } : { dia: '', pontos: [] }) : {}) }); });
    if (U) await J(/awesomeapi|workers\.dev\/dolar/, { USDBRL: { bid: String(U.valor), create_date: dia + ' ' + o.hora + ':00', pctChange: '-0.40', low: '5.655', high: '5.691' } }); else await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: now });
    await p.addInitScript(([o, now, FOTO]) => { if (o.nativo) window.SPOT_NATIVO = o.nativo; if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 });
      S('spot-vencs', [{ id: 'v1', tipo: 'importacao', lado: 'paga', valor: 100000, data: '2027-09-25', cotAnotada: 5.65, em: Date.parse('2026-12-20T12:00:00-03:00') }]); S('spot-perfil', { lado: 'paga', conta: 'v1' });
      S('spot-lembretes', { prox: '2027-12-25', dias: [] }); S('spot-ag3-visto', 'ult:a4'); S('spot-dica-ponto', { tocou: 1 }); if (o.aud) S('spot-aviso-audio', { dia: o.dia || '2026-12-21', id: 'au', n: 1, ouviu: 1 });
      if (o.nome) S('spot-nome', o.nome); if (o.foto) S('spot-foto', FOTO); if (o.al) S('spot-alertas', o.al.map((v, i) => ({ id: 'a' + i, valor: v, dir: 'acima', criadoEm: now }))); }, [o, now, FOTO]);
    await p.goto(APP); await p.waitForTimeout(3000); await assentar(p);
    return { p, ctx };
  }
  const medir = p => p.evaluate(() => {
    const q = s => document.querySelector(s), vis = e => !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 0, R = s => { const e = typeof s === 'string' ? q(s) : s; if (!vis(e)) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const rol = q('#rolagem'), eu = q('.cab-eu');
    return { marca: R('.marca-bt') || R('.popup-header .marca'), spot: R('.popup-header #spot-slot .sw-botao'), aj: R('.popup-header .cab-ajuda'), eu: R(eu), euTxt: eu ? eu.textContent.trim() : '', euImg: !!(eu && eu.querySelector('img') && eu.querySelector('img').naturalWidth), dia: vis(q('.popup-header .cab-dia')), falar: vis(q('.popup-header .cab-falar')),
      n: R('.ag3-n'), v: R('.ag4-l1 .ag3-v'), vTxt: (q('.ag4-l1 .ag3-v') || {}).textContent || '', quando: (q('.ag4-quando') || {}).textContent || '', qd: R('.ag4-quando'), fig: R('#fig'), graf: (q('#p-agora .fita-graf') || {}).innerText || '',
      tags: [...document.querySelectorAll('#fig .aviso-tag')].filter(vis).length, al: document.querySelectorAll('#fig .aviso-lin').length, cor: q('#fig .aviso-lin') ? getComputedStyle(q('#fig .aviso-lin')).stroke : '',
      pil: R('.ag4-al'), pilTxt: (q('.ag4-al-t') || {}).textContent || '', ac: R('.ag4-acoes'), nPx: q('.ag3-n') ? parseFloat(getComputedStyle(q('.ag3-n')).fontSize) : 0, ir: R('.ag3-pq-h [data-ag3-mesa]'), irTxt: ((q('.ag3-pq-h [data-ag3-mesa]') || {}).textContent || '').trim(), resumo: /Ver resumo/.test(q('#p-agora').innerText), seg: [...document.querySelectorAll('#p-agora .fita-seg')].filter(vis).length, mais: [...document.querySelectorAll('#p-agora .stats-dobra, #p-agora [data-graf-env]')].filter(vis).length, soltos: [...document.querySelectorAll('#p-agora .graf-env, #p-agora .graf-alerta:not(.ag4-al), #p-agora .per-dobra')].filter(vis).length,
      pq: R('.ag3-pq'), pqTxt: (q('.ag3-pq-t') || {}).textContent || '', cv: (q('#conversa .cv-txt') || {}).textContent || '', leg: (q('.leg-ontem') || {}).textContent || '', obj: R('.ag3-obj'), rod: R('#p-agora .rodape'), doca: R('.doca .tabbar'), rola: rol.scrollHeight - rol.clientHeight, vaza: [...document.querySelectorAll('#p-agora *, .popup-header *')].filter(e => vis(e) && !e.closest('.sr') && !e.closest('#spot-slot') && e.getBoundingClientRect().right > innerWidth + 1).length };
  });
  const foto = async (p, n) => { if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await p.screenshot({ path: path.join(FOTOS, n + '.png') }); } };
  const TELAS = { 'iPhone SE': [375, 647], 'iPhone 16': [393, 759], 'iPhone 16 Pro Max': [430, 836] };
  await Promise.all(Object.keys(TELAS).map(async nome => {
    const { p, ctx } = await abrir(TELAS[nome], { hora: '16:05', nome: 'Diego Cordeiro', al: [5.7, 5.9] }), r = await medir(p); await foto(p, 'dia-' + TELAS[nome][0]);
    ok(r.marca && r.spot && r.aj && r.eu && r.spot.l >= r.marca.r - 6 && r.spot.r <= r.aj.l + 6 && r.aj.r <= r.eu.l + 1 && r.eu.r <= TELAS[nome][0], nome + ': no alto, marca, $pot, (?) e a pessoa, nesta ordem');
    // a bolinha das novidades não cobre o visor, e a plaquinha da antena não encosta na borda do cartão nem quando ele flutua
    const top = await p.evaluate(async () => { const cab = document.querySelector('.popup-header').getBoundingClientRect().top, R = e => e.getBoundingClientRect(), s = document.querySelector('#spot-slot .sw-botao'), n = document.querySelector('#spot-slot .spot-n'); let menor = 1e9, corpo = null;
      // as peças são buscadas a cada medida: quando o rosto troca, o desenho é refeito, e a peça antiga mediria 0 (22/12)
      const vis = () => [...s.querySelectorAll('svg *')].filter(e => { const r = R(e); return r.width > 3 && r.height > 3 && !e.closest('defs') && !/^(g|svg)$/i.test(e.tagName) && !/halo/.test(e.getAttribute('class') || ''); });
      // o visor alterna o rosto e a variação: olha por até 12 s, até ver o número
      let nums = 0, cobre = false; const a = n && R(n);
      for (let i = 0; i < 48 && (i < 12 || !nums); i++) { vis().forEach(e => { menor = Math.min(menor, R(e).top); });
        [...s.querySelectorAll('svg text')].filter(e => /%/.test(e.textContent) && R(e).width > 3).forEach(e => { nums++; const b = R(e); cobre = cobre || !!a && a.right > b.left - 1 && a.left < b.right && a.bottom > b.top && a.top < b.bottom; });
        await new Promise(f => setTimeout(f, 250)); }
      return { folga: menor - cab, bolinha: a ? n.textContent : '', cobre, nums, marca: a ? a.left - R(document.querySelector('.marca-bt')).right : 0 }; });
    // 22/12: o corpo e o desenho do $pot se mexem em ritmos diferentes; aqui vale o pior encontro dos dois em cada movimento
    // (parado, chamando para o texto, reagindo à alta e à queda): antes subia 22 px na alta e 9 px na chamada, e cortava
    const pior = await p.evaluate(() => { const sl = document.querySelector('.popup-header .ag3-slot'), bt = sl.querySelector('.sw-botao'), svg = bt.querySelector('svg'), cab = document.querySelector('.popup-header').getBoundingClientRect().top;
      const partes = () => [...bt.querySelectorAll('svg *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && !e.closest('defs') && !/^(g|svg)$/i.test(e.tagName) && !/halo/.test(e.getAttribute('class') || ''); });
      const mede = () => { const an = [bt, svg].map(e => e.getAnimations()[0]).filter(Boolean), v = partes(); let m = 1e9; an.forEach(a => a.pause());
        for (let i = 0; i <= 20; i++) { if (an[0]) an[0].currentTime = an[0].effect.getTiming().duration * i / 20; for (let j = 0; j <= 10; j++) { if (an[1]) an[1].currentTime = an[1].effect.getTiming().duration * j / 10; v.forEach(e => { m = Math.min(m, e.getBoundingClientRect().top - cab); }); } }
        an.forEach(a => a.play()); return an.length ? +m.toFixed(1) : null; };
      const o = {}; ['ag3-chama', 'reage-sobe', 'reage-cai'].forEach(c => { sl.classList.remove(c); bt.classList.remove(c); }); o.parado = mede();
      [['chamando', sl, 'ag3-chama'], ['alta', bt, 'reage-sobe'], ['queda', bt, 'reage-cai']].forEach(([n, e, c]) => { e.classList.add(c); o[n] = mede(); e.classList.remove(c); }); return o; });
    ok(Object.values(pior).every(v => v !== null && v >= 1), nome + ': o $pot nunca passa da borda do cartão, em nenhum movimento: ' + JSON.stringify(pior));
    ok(top.folga >= 3, nome + ': o $pot aparece inteiro, com folga até a borda do cartão: ' + top.folga.toFixed(1));
    ok(!top.bolinha || !top.cobre && top.nums > 0 && top.marca >= 0, nome + ': a bolinha das novidades não cobre o visor nem a marca: ' + JSON.stringify(top));
    ok(r.euTxt === 'Olá, Diego' && !r.euImg, nome + ': sem foto, chama pelo primeiro nome, sem bolinha vazia: ' + r.euTxt);
    ok(!r.dia && !r.falar && r.quando === 'Hoje, 21/12 · 16h05 · ao vivo', nome + ': a data sai do alto e fica com a cotação: ' + r.quando);
    ok(r.qd.b <= r.fig.t + 1 && r.v.b <= r.fig.t && Math.abs((r.v.t + r.v.b) / 2 - (r.n.t + r.n.b) / 2) < 12 && r.v.l >= r.n.r && !/%|ao vivo|Fechou/.test(r.graf), nome + ': a variação fica ao lado da taxa e nada disso entra no gráfico');
    ok(r.tags === 0 && r.al >= 1 && !/alerta/i.test(r.graf), nome + ': no gráfico só a linha do alerta, sem o quadrinho');
    ok(r.pilTxt === 'Alerta R$ 5,700+1' && r.pil.t >= r.fig.b - 1 && r.pil.h <= 28 && Math.abs((r.pil.l + r.pil.r) / 2 - TELAS[nome][0] / 2) < 6, nome + ': o alerta mais perto fica no pé do gráfico, discreto e no meio: ' + r.pilTxt);
    ok(!r.mais && !r.soltos && !r.seg && !r.resumo, nome + ': sem +, enviar, períodos nem "Ver resumo" soltos na tela');
    ok(r.nPx <= 38 && r.ir && !r.irTxt && r.ir.w >= 44 && r.ir.t < r.pq.t + 30 && r.ir.r >= TELAS[nome][0] - 40, nome + ': taxa menor (' + r.nPx + ' px) e, à direita do título, a seta sem texto');
    { const t = await p.evaluate(() => { const b = document.querySelector('.ag4-al').getBoundingClientRect(), x = b.left + b.width / 2; return [b.top - 5, b.bottom + 5].every(y => (document.elementFromPoint(x, y) || document.body).closest('.ag4-al')); }); ok(t, nome + ': a área de toque do alerta é maior que o desenho'); }
    ok(r.pq.t >= r.pil.b && r.obj.t >= r.pq.b - 1 && r.rod.t >= r.obj.b, nome + ': o texto fica abaixo do gráfico e o objetivo por último');
    ok(!r.vaza && (nome === 'iPhone SE' || r.rola <= 1 && r.rod.b <= r.doca.t + 1), nome + ': nada vaza e a tela não rola (' + r.rola + ')');
    // o (?) abre a escolha: período, mínima e máxima, enviar e ajuda
    const abre = async () => { await p.click('.popup-header .cab-ajuda'); await p.waitForSelector('.q4'); };
    await abre(); const q = await p.evaluate(() => { const r = document.querySelector('.q4').getBoundingClientRect(); return { t: document.querySelector('.q4').innerText, cabe: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, alvo: Math.min(...[...document.querySelectorAll('.q4 button')].map(b => b.getBoundingClientRect().height)) }; });
    ok(!/^\s*Dia\s*$/m.test(q.t) && /Ver o gráfico de outro período/.test(q.t) && /Mínima, máxima e juros/.test(q.t) && /Enviar o gráfico/.test(q.t) && /Como usar esta tela/.test(q.t) && q.cabe && q.alvo >= 38, nome + ': o (?) abre a escolha, inteira na tela: ' + q.t.replace(/\s+/g, ' '));
    await p.keyboard.press('Escape'); ok(!await p.$('.q4'), nome + ': Esc fecha a escolha'); await abre(); await p.mouse.click(20, TELAS[nome][1] - 30); await p.waitForTimeout(100); ok(!await p.$('.q4') && await p.evaluate(() => !document.querySelector('#p-agora').hidden), nome + ': tocar fora fecha, sem trocar de aba');
    for (const f of ['semana', 'mes', 'ano']) { await abre(); await p.click('[data-q4=ver]'); ok(await p.evaluate(m => { const c = document.querySelector('.q4'), a = document.querySelector('.fita').dataset.modo; return /Qual período você quer ver/.test(c.innerText) && !c.querySelector('[aria-pressed]') && !c.querySelector('[data-fita=' + a + ']'); }), nome + ', ' + f + ': os períodos vêm num passo que diz que são do gráfico, sem nada marcado'); await p.click('.q4 [data-fita=' + f + ']'); await p.waitForTimeout(500); const x = await medir(p); ok(!await p.$('.q4') && await p.evaluate(m => document.querySelector('.fita').dataset.modo === m, f) && x.pil && !x.tags && !x.mais, nome + ', ' + f + ': troca o gráfico e o alerta continua no lugar'); }
    await p.click('.ag4-dia'); await p.waitForTimeout(400); ok(await p.evaluate(() => document.querySelector('.fita').dataset.modo === 'dia'), nome + ': "Voltar ao dia" volta ao gráfico do dia');
    await abre(); await p.click('[data-q4=mais]'); await p.waitForTimeout(500); ok(await p.evaluate(() => { const s = document.querySelector('.ag2-stats .stats'), j = document.querySelector('.ag3-juros'); return s.offsetHeight > 20 && j.offsetHeight > 10 && /Mínima/.test(s.innerText) && /Selic/.test(j.innerText); }), nome + ': mínima, máxima, Selic e Fed aparecem');
    await abre(); ok(/Esconder/.test(await p.innerText('.q4')), nome + ': e a mesma linha esconde de novo'); await p.click('[data-q4=mais]'); await p.waitForTimeout(400); ok(await p.evaluate(() => document.querySelector('.ag3-juros').offsetHeight === 0), nome + ': escondeu');
    for (const per of ['ano', 'semana', 'dia']) { // escolhe o gráfico para enviar sem trocar o da tela
      await abre(); await p.click('[data-q4=enviar]'); const t = await p.innerText('.q4'); if (per === 'ano') { ok(/Qual gráfico você quer enviar/.test(t) && /Hoje/.test(t) && /Semana/.test(t) && /Mês/.test(t) && /Ano/.test(t), nome + ': "Enviar o gráfico" pergunta qual: ' + t.replace(/\s+/g, ' ')); await p.click('[data-q4=volta]'); ok(/O que você quer ver/.test(await p.innerText('.q4')), nome + ': a seta volta à primeira escolha'); await p.click('[data-q4=enviar]'); }
      await p.evaluate(() => { const g = SpotCartaoImagem.grafico; SpotCartaoImagem.grafico = x => { window.__per = x.periodo; return g(x); }; });
      await p.click('.q4 [data-per=' + per + ']'); await p.waitForSelector('.pe2, .pe-tit, [data-pe-fmt]', { timeout: 8000 }).catch(() => {}); const i = await p.evaluate(() => ({ per: window.__per || '', tela: document.querySelector('.fita').dataset.modo, aberta: !!document.querySelector('.pe2, .pe-tit, [data-pe-fmt]') }));
      ok(!await p.$('.q4') && i.aberta && i.per === per && i.tela === 'dia', nome + ', enviar ' + per + ': a prévia abre com esse gráfico e a tela continua no dia: ' + JSON.stringify(i)); await p.reload(); await p.waitForTimeout(2600); }
    await p.click('.ag4-ir'); await p.waitForTimeout(600); ok(await p.evaluate(() => /Notícias/.test((document.querySelector('#ag3-st') || {}).innerText || '')), nome + ': a seta abre os Stories da Mesa'); await p.click('#ag3-st .st-x'); await p.waitForTimeout(500);
    await p.click('.ag4-al'); await p.waitForTimeout(500); ok(await p.evaluate(() => /5,70/.test((document.querySelector('.folha') || {}).innerText || '') || [...document.querySelectorAll('.folha input')].some(i => /5,70/.test(i.value))), nome + ': tocar no alerta abre aquele alerta para mudar');
    await ctx.close();
  }));
  const I = TELAS['iPhone 16'];
  // 22/12 (Diego: "você considerou textos maiores?"): resposta no limite de 180 letras, com a fala do $pot embaixo. Do mini para
  // cima tudo cabe; no SE o texto aparece inteiro e a tela rola até o Meu objetivo
  // 22/12 (Diego, no iPhone dele: "nosso gráfico não ficou no tamanho que caberia mais textos embaixo" e "meu áudio de hoje não
  // apareceu no gráfico"): com texto curto o gráfico tem a proporção da foto aprovada (154 px em 393 de largura), o espaço vira
  // os fatos do dia, e o áudio publicado antes das 9h fica no começo da linha
  await Promise.all([['15', [390, 763]], ['16', I], ['16 Pro', [402, 777]], ['Pro Max', [430, 836]]].map(async ([nome, t]) => {
    const { p, ctx } = await abrir(t, { hora: '15:55', nome: 'Diego', al: [5.78], aud: '08:38' }), r = await medir(p), prop = r.fig.h / t[0]; await foto(p, 'curto-' + nome.replace(' ', ''));
    ok(prop > .36 && prop < .43, 'iPhone ' + nome + ', texto curto: o gráfico fica na proporção aprovada (' + r.fig.h + ' px, ' + prop.toFixed(2) + ' da largura)');
    ok(r.rola <= 1 && r.rod.b <= r.doca.t && r.doca.t - r.rod.b < 40, 'iPhone ' + nome + ', texto curto: sem rolar e sem vão no pé (' + Math.round(r.doca.t - r.rod.b) + ' px)');
    const f = await p.evaluate(() => ({ li: [...document.querySelectorAll('.ag4-fatos li:not([hidden])')].map(l => l.innerText), mic: (m => m && { n: m.getAttribute('aria-label'), x: m.getBoundingClientRect().left, r: innerWidth })(document.querySelector('.ag3-mic')) }));
    if (/Pro/.test(nome)) ok(f.li.length && /^Saiu às \d+h/.test(f.li[0]), 'iPhone ' + nome + ': o espaço mostra o que saiu hoje: ' + f.li.join(' | '));
    ok(f.mic && /8h38/.test(f.mic.n) && f.mic.x < f.mic.r * .3, 'iPhone ' + nome + ': o áudio das 8h38 aparece no começo da linha: ' + JSON.stringify(f.mic));
    if (nome !== 'Pro Max') { let muda = 0, rep = 0, sobe = new Set(); for (let i = 0; i < 24; i++) { await p.clock.runFor(4000); await p.waitForTimeout(160); const x = await p.evaluate(() => ({ h: document.querySelector('#fig').offsetHeight, id: [...document.querySelectorAll('.ag4-fatos li:not([hidden])')].map(l => l.innerText), c: document.querySelector('#conversa').innerText })); if (/último dado/.test(x.c) && x.id.some(l => /^Saiu/.test(l))) rep++; if (x.id.join() !== f.li.join()) muda++; sobe.add(x.h); }
      ok(!muda, 'iPhone ' + nome + ': os fatos escritos não aparecem nem somem quando a fala troca'); ok(!rep, 'o $pot não repete o fato que já está escrito'); if (nome === '16 Pro') ok(Math.max(...sobe) - Math.min(...sobe) <= 24, 'a fala troca e o gráfico quase não mexe: ' + [...sobe].join(', ') + ' px'); }
    await ctx.close(); }));
  // no aparelho do Diego o fato cabia por 1,6 px e sumia quando outro navegador, com a letra um pouco mais larga, punha o título em duas linhas (GitHub).
  // Com menos tela ele conta menos, em frase inteira, e continua ali, sem rolar e com o gráfico no tamanho
  await Promise.all([777, 765, 750].map(async h => { const { p, ctx } = await abrir([402, h], { hora: '15:55', nome: 'Diego', al: [5.78], aud: '08:38' }), r = await medir(p); await foto(p, 'folga-' + h);
    const x = await p.evaluate(() => { const l = document.querySelector('.ag4-fatos li:not([hidden])'); return l && { t: l.innerText, v: [l.dataset.todo].concat(JSON.parse(l.dataset.curtos)) }; });
    ok(x && /^Saiu às \d+h/.test(x.t) && x.v.some(v => x.t.endsWith(v)) && x.v.every(v => /[.!?…]$/.test(v)) && r.rola <= 1 && r.fig.h >= 146, 'iPhone de 402x' + h + ': o fato de hoje continua escrito, em frase inteira, sem rolar (gráfico com ' + r.fig.h + ' px): ' + (x && x.t));
    await ctx.close(); }));
  { const { p, ctx } = await abrir(I, { dia: '2026-12-22', hora: '10:30', nome: 'Diego' }); await p.click('.popup-header .cab-ajuda'); await p.click('[data-q4=ver]'); await p.click('.q4 [data-fita=mes]'); await p.waitForTimeout(900);
    const xs = await p.evaluate(() => [...document.querySelectorAll('#fig text.ano-mes')].map(t => { const c = t.getBoundingClientRect(); return [t.textContent, c.left, c.right]; }));
    ok(xs.length > 2 && xs.every((x, i) => !i || x[1] > xs[i - 1][2] + 2), 'Mês: as datas embaixo não encostam uma na outra: ' + xs.map(x => x[0]).join(' ')); await ctx.close(); }
  const LONGO = 'Foram dois empurrões. O mundo voltou a arriscar, e o Tesouro pode ter vendido aqui cerca de US$ 670 milhões captados na China. Pagar US$ 10 mil ficou uns R$ 1.000 mais barato hoje.';
  ok(LONGO.length >= 178 && LONGO.length <= 180, 'texto de prova no limite (' + LONGO.length + ' letras)');
  await Promise.all([['SE', [375, 647]], ['mini', [375, 728]], ['15', [390, 763]], ['16', I], ['Pro Max', [430, 836]]].map(async ([nome, t]) => { for (const [hora, em, f] of [['15:55', '15:30'], ['17:58', '17:50', true]]) {
    const { p, ctx } = await abrir(t, { hora, nome: 'Diego', al: [5.78], analise: { em: '2026-12-21T' + em + ':00-03:00', texto: LONGO, mais: 'x', fechamento: f, fontes: [{ nome: 'B3', url: 'https://www.b3.com.br' }] } }); await p.waitForSelector('#conversa .cv-txt, .ag3-ent .ag2-pregao', { timeout: 8000 }).catch(() => {}); await assentar(p); const r = await medir(p); await foto(p, 'longo-' + nome.replace(' ', '') + '-' + hora.slice(0, 2));
    const x = await p.evaluate(() => { const a = document.querySelector('.ag3-an'), e = document.querySelector('.ag3-ent'); return { inteiro: !!a && a.scrollHeight <= a.clientHeight + 2, fim: a ? a.getBoundingClientRect().bottom : 1e9, ent: e.innerText.trim().length > 5, fimEnt: e.getBoundingClientRect().bottom }; });
    ok(r.pqTxt === LONGO && x.inteiro && x.ent && x.fimEnt <= r.doca.t && r.fig.h >= 146, 'iPhone ' + nome + ', ' + hora + ': o texto longo e a fala do $pot aparecem inteiros (gráfico com ' + r.fig.h + ' px)');
    ok(await p.evaluate(() => { const h = document.querySelector('.ag3-pq-h'), t = document.body.innerText; return /observações d/i.test(h.innerText) && h.offsetHeight < 30 && [...h.children].every((x, i, l) => !i || x.getBoundingClientRect().left >= l[i - 1].getBoundingClientRect().right - 1) && !/análise|analista/i.test(t); }), 'iPhone ' + nome + ', ' + hora + ': a resposta se chama "observações", nunca "análise", e cabe na linha do título');
    if (nome !== 'SE') ok(r.rola <= 1 && r.rod.b <= r.doca.t + 1, 'iPhone ' + nome + ', ' + hora + ': cabe tudo sem rolar (sobra ' + r.rola + ' px, rodapé ' + Math.round(r.rod.b) + ' de ' + Math.round(r.doca.t) + ')'); await ctx.close(); } }));
  await Promise.all([
    (async () => { // com foto; de manhã; variação do último pregão
      const { p, ctx } = await abrir(I, { dia: '2026-12-22', hora: '07:46', nome: 'Diego Cordeiro', foto: 1, al: [5.78] }), r = await medir(p); await foto(p, 'manha-foto');
      ok(r.euImg && !/Olá/.test(r.euTxt.replace(/.*Perfil.*/, '')) && r.eu.w >= 34 && Math.abs(r.eu.w - r.eu.h) < 14, 'com foto escolhida, ela aparece redonda no canto');
      ok(r.quando === 'Fechou ontem, 21/12 · 17h', 'antes da abertura, embaixo da taxa: ' + r.quando);
      ok(r.vTxt === '▼ 0,42%' && /Ontem caiu 0,42%/.test(r.pqTxt), 'antes das 9h a variação é a do último pregão, e o texto diz isso: ' + r.vTxt + ' | ' + r.pqTxt);
      ok(/fechei em R\$ 5,656\./.test(r.cv) && /ontem 5,656$/.test(r.leg.trim()), 'o fechamento de ontem é um número só na tela toda: ' + r.cv + ' | ' + r.leg);
      await p.click('.popup-header .cab-ajuda'); await p.click('[data-q4=enviar]'); await p.click('.q4 [data-per=dia]'); ok(/Começa às 9h/.test(await p.innerText('.q4')), 'antes das 9h, enviar o gráfico de hoje avisa que ele começa às 9h, em vez de não fazer nada'); await p.keyboard.press('Escape');
      ok(r.rola <= 1, 'de manhã também cabe sem rolar'); await ctx.close(); })(),
    (async () => { // nomes: sem nome e nome comprido
      const a = await abrir(I, { hora: '16:05' }), r = await medir(a.p); ok(r.euTxt === 'Olá!' && r.pilTxt === 'Anotar alerta', 'sem nome e sem alerta: "Olá!" e "Anotar alerta": ' + r.euTxt + ' | ' + r.pilTxt); await a.ctx.close();
      const c = await abrir(TELAS['iPhone SE'], { hora: '16:05', nome: 'Maximiliano Souza' }), x = await medir(c.p); ok(!x.vaza && x.eu.r <= 375 && x.spot.r <= x.aj.l + 6, 'nome comprido cabe no SE sem empurrar o $pot: ' + x.euTxt); await c.ctx.close(); })(),
    (async () => { // escolher a foto no Perfil
      const { p, ctx } = await abrir(I, { hora: '16:05', nome: 'Diego Cordeiro' }); await p.click('.cab-eu'); await p.waitForTimeout(600);
      ok(/Colocar sua foto/.test(await p.innerText('.folha')) && /só neste celular/.test(await p.innerText('.folha')), 'tocar no nome abre o Perfil, com a opção da foto e onde ela fica');
      await p.setInputFiles('#pf-foto-arq', ARQ); await p.waitForSelector('#pf-foto-ok'); await p.waitForTimeout(300);
      await p.evaluate(() => { const z = document.querySelector('.pf-zoom'); z.value = 2; z.dispatchEvent(new Event('input', { bubbles: true })); }); await p.click('#pf-foto-ok'); await p.waitForTimeout(500);
      const g = await p.evaluate(() => localStorage.getItem('spot-foto') || ''); ok(/^data:image\/jpeg;base64,/.test(g) && g.length < 60000, 'a foto recortada fica guardada no aparelho, pequena (' + g.length + ')');
      ok((await medir(p)).euImg && !rede.some(d => /data:image|spot-foto/.test(d) || d.includes(g.slice(40, 100))), 'ela aparece no alto e não é enviada para lugar nenhum');
      await p.click('#pf-foto-tira'); await p.waitForTimeout(400); ok(await p.evaluate(() => !localStorage.getItem('spot-foto') && document.querySelector('.cab-eu').textContent.trim() === 'Olá, Diego'), 'tirar a foto volta ao nome');
      await p.setInputFiles('#pf-foto-arq', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('nada') }); await p.waitForTimeout(500); ok(/Não consegui abrir/.test(await p.innerText('.folha')) && await p.evaluate(() => !localStorage.getItem('spot-foto')), 'arquivo que não é imagem: avisa e não guarda');
      await ctx.close(); })(),
    ...[[{ plataforma: 'ios' }, false], [{ plataforma: 'ios', camera: true }, true]].map(async ([nativo, tem]) => { const { p, ctx } = await abrir(I, { hora: '16:05', nome: 'Diego', nativo }); await p.click('.cab-eu'); await p.waitForTimeout(600);
      ok(!!(await p.$('#pf-foto-arq')) === tem, 'app do iPhone ' + (tem ? 'com' : 'sem') + ' permissão de câmera no build: ' + (tem ? 'mostra' : 'não mostra') + ' a opção da foto'); await ctx.close(); })
  ]);
  { const { p, ctx } = await abrir(I, { dia: '2026-12-22', hora: '07:46', nome: 'Diego', pub: null }), r = await medir(p); ok(!/Ontem (caiu|subiu)/.test(r.pqTxt), 'sem variação publicada, não inventa a do pregão: ' + r.vTxt + ' | ' + r.pqTxt);
    await p.locator('.doca .tabbar button', { hasText: 'Notícias' }).click(); await p.waitForTimeout(600); const m = await medir(p); ok(m.dia && m.falar && !m.eu, 'nas outras abas o alto continua com a data e o Falar com a Mesa'); await ctx.close(); }
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
