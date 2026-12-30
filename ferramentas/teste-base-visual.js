// 22/12/2026: a base visual da Agora (letras, contraste, azul da marca, uma margem só), sem mudar a ordem aprovada.
// Confere, do iPhone SE ao Pro Max: nenhuma letra abaixo de 11 px (o mínimo da Apple); contraste de pelo menos 4,5 para 1 no
// texto pequeno, medido na tela; a letra mono só nos dois rótulos; marca, cotação, gráfico, texto, objetivo e aviso legal na
// mesma margem; os dois cartões com a mesma largura; "R$" e o número nunca em linhas diferentes; a etiqueta da taxa sem
// encostar nas taxas do eixo; área de toque de 44 px no alto e na barra; o cartão no azul-marinho liso #101D2F (Diego, 22/12); e a bolinha
// amarela da marca no lugar dela, à direita.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-base-visual.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const hh = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const DIA = '2026-12-21', LONGO = 'Foram dois empurrões. O mundo voltou a arriscar, e o Tesouro pode ter vendido aqui cerca de US$ 670 milhões captados na China. Pagar US$ 10 mil ficou uns R$ 1.000 mais barato hoje.';
const linha = ate => { const l = []; for (let m = 540; m <= ate; m += 5) l.push({ em: DIA + 'T' + hh(m) + ':00-03:00', valor: +(5.678 - (m - 540) / 540 * .024 + .003 * Math.sin(m / 40)).toFixed(4) }); return l; };
(async () => {
  const b = await chromium.launch();
  async function abrir([w, h], longo) {
    const now = Date.parse(DIA + 'T16:05:00-03:00'), F = ler('hoje-2026-12-21.json'), D = ler('diego-2026-12-21.json'), pts = linha(965), U = pts[pts.length - 1];
    F.serie = []; F.fechamento = null; F.linhaDoTempo = F.linhaDoTempo.filter(x => Date.parse(x.em) <= now); F.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; });
    D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.em || 0) <= now); D.audio = null;
    if (longo) F.analises = [{ em: DIA + 'T15:30:00-03:00', texto: LONGO, mais: 'x', fontes: [{ nome: 'B3', url: 'https://www.b3.com.br' }] }];
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const J = (r, x) => ctx.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
    await J('**/hoje.json*', F); await J('**/diego.json*', D);
    await ctx.route(/workers\.dev/, r => { const u = r.request().url(); r.fulfill({ contentType: 'application/json', body: JSON.stringify(/serie/.test(u) ? (/dia=/.test(u) ? { pontos: [] } : { dia: DIA, pontos: pts }) : {}) }); });
    await J(/awesomeapi|workers\.dev\/dolar/, { USDBRL: { bid: String(U.valor), create_date: DIA + ' 16:05:00', pctChange: '-0.40', low: '5.655', high: '5.691' } }); await ctx.route(/goatcounter/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: now });
    await p.addInitScript(now => { const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 });
      S('spot-vencs', [{ id: 'v1', tipo: 'importacao', lado: 'paga', valor: 100000, data: '2027-09-25', cotAnotada: 5.65, em: Date.parse('2026-12-10T12:00:00-03:00') }]); S('spot-perfil', { lado: 'paga', conta: 'v1' });
      S('spot-lembretes', { prox: '2027-12-25', dias: [] }); S('spot-dica-ponto', { tocou: 1 }); S('spot-ag3-visto', 'ult:a4'); S('spot-nome', 'Diego Cordeiro'); S('spot-alertas', [{ id: 'a1', valor: 5.7, dir: 'acima', criadoEm: now }]); }, now);
    await p.goto(APP); await p.waitForSelector('#conversa .cv-txt', { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(1500);
    return { p, ctx };
  }
  const medir = p => p.evaluate(() => {
    const q = s => document.querySelector(s), vis = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility !== 'hidden' && r.width > 1 && r.height > 1 && !e.closest('[hidden],.sr'); };
    const txt = [];
    [q('.popup-header'), q('#p-agora'), q('.doca')].forEach(R => { const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) { const e = n.parentElement, t = n.textContent.trim(); if (!t || t === '›' || !vis(e) || e.closest('.sw-botao,.sw,defs,style,title')) continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getClientRects()[0]; if (!r || !r.width) continue; const c = getComputedStyle(e);
      txt.push({ t: t.slice(0, 34), px: parseFloat(c.fontSize), fam: c.fontFamily.split(',')[0].replace(/["']/g, ''), cor: e.closest('svg') ? c.fill : c.color, x: r.left, y: r.top, w: r.width, h: r.height, rot: !!e.closest('.ag3-pq-h b,.ag3-obj-r') }); } });
    const esq = s => { const e = q(s); if (!e || !vis(e)) return null; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) { if (!n.textContent.trim() || n.parentElement.closest('.sr')) continue; const g = document.createRange(); g.selectNodeContents(n); return g.getClientRects()[0].left; } return null; };
    const X = s => { const e = q(s); return e && e.getBoundingClientRect(); };
    const alcance = e => { const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dentro = (x, y) => { const a = document.elementFromPoint(x, y); return !!a && (a === e || e.contains(a)); }; let v = 0, h = 0; for (let i = -40; i <= 40; i++) { if (dentro(cx, cy + i)) v++; } for (let i = -90; i <= 90; i++) if (dentro(cx + i, cy)) h++; return [h, v]; };
    const tag = X('.ag3-tag'), gr = [...document.querySelectorAll('#fig text')].filter(vis).map(e => ({ t: e.textContent, r: e.getBoundingClientRect(), eixo: e.classList.contains('eixo-d'), hora: e.classList.contains('eixo-h') }));
    const m = q('.marca-bt'), af = getComputedStyle(m, ':after'), mr = m.getBoundingClientRect();
    return { txt, margem: { marca: X('.marca-mesa').left, cotacao: esq('.ag4-l0 b'), moeda: esq('.ag3-n'), quando: esq('.ag4-quando'), linha: Math.min(...[...document.querySelectorAll('#fig .grade')].map(e => e.getBoundingClientRect().left)), resposta: esq('.ag3-pq-t'), objetivo: esq('.ag3-obj-r'), aviso: esq('#p-agora .rodape') },
      cartoes: [X('.ag-bloco'), X('.ag3-obj')].map(r => [r.left, r.right]), pintado: parseFloat(getComputedStyle(document.body).getPropertyValue('--ag4-h')) - X('.popup-header').height - X('.ag-bloco').height, nove: gr.filter(g => g.hora)[0], quebrados: [...document.querySelectorAll('#p-agora .nq')].filter(e => vis(e) && e.getClientRects().length > 1).map(e => e.textContent), nq: document.querySelectorAll('#p-agora .nq').length,
      fatoRepetido: [...document.querySelectorAll('.ag4-fatos li:not([hidden])')].some(l => { const t = l.innerText, f = t.replace(/^Saiu às \S+\s*/, '').slice(0, 18); return t.split(f).length > 2; }),
      tag: tag && tag.width ? gr.filter(g => g.r.right > tag.left - 1 && g.r.left < tag.right + 1 && g.r.bottom > tag.top + 1 && g.r.top < tag.bottom - 1).map(g => g.t) : ['sem etiqueta'],
      toque: [['marca', m], ['(?)', q('.cab-ajuda')], ['pessoa', q('.cab-eu')]].concat([...document.querySelectorAll('.doca .tab')].filter(vis).map(e => [e.textContent.trim(), e])).map(([n, e]) => [n].concat(alcance(e))),
      bolinha: m.classList.contains('pf-incompleto') ? [af.width, parseFloat(af.right)] : null, marcaR: mr.right,
      ponto: getComputedStyle(q('#fig .agora-pt')).fill, fundo: getComputedStyle(q('.ag-bloco')).backgroundImage, titulos: [...document.querySelectorAll('#p-agora [role=heading]')].map(e => e.textContent.trim()), largura: document.documentElement.scrollWidth - innerWidth };
  });
  // contraste de verdade: a cor da letra contra o fundo que está atrás dela na foto da tela
  const contraste = async (p, l) => { const img = (await p.screenshot()).toString('base64'); return p.evaluate(async ([img, l]) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + img; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const c = k.getContext('2d', { willReadFrequently: true }); c.drawImage(i, 0, 0); const e = i.width / innerWidth;
    const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, L = a => .2126 * f(a[0]) + .7152 * f(a[1]) + .0722 * f(a[2]);
    return l.filter(t => t.y > 0 && t.y + t.h < innerHeight).map(t => { const d = c.getImageData(Math.max(0, t.x * e), t.y * e, Math.max(2, t.w * e), Math.max(2, t.h * e)).data, cor = L(t.cor.match(/[\d.]+/g).map(Number)), v = []; for (let j = 0; j < d.length; j += 4) v.push(L([d[j], d[j + 1], d[j + 2]])); v.sort((a, b) => a - b);
      const fundo = v[Math.floor(v.length * (cor > .18 ? .3 : .7))]; return [t.t, t.px, (Math.max(cor, fundo) + .05) / (Math.min(cor, fundo) + .05)]; }); }, [img, l]); };
  const TELAS = { 'iPhone SE': [375, 647], 'iPhone mini': [375, 728], 'iPhone do Diego': [402, 777], 'iPhone Pro Max': [430, 836] };
  const casos = []; Object.keys(TELAS).forEach(n => [0, 1].forEach(l => casos.push([n, l])));
  const um = async ([nome, longo]) => {
    const { p, ctx } = await abrir(TELAS[nome], longo), r = await medir(p), n = nome + (longo ? ', texto longo' : '') + ': ';
    const peq = r.txt.filter(t => t.px < 11); ok(!peq.length, n + 'nenhuma letra abaixo de 11 px' + (peq.length ? ': ' + peq.map(t => t.t + ' ' + t.px).join(' · ') : ' (' + r.txt.length + ' textos)'));
    const ct = await contraste(p, r.txt.filter(t => t.px < 18)), ruim = ct.filter(c => c[2] < 4.5); ok(ct.length > 15 && !ruim.length, n + 'contraste de 4,5 ou mais no texto pequeno; o menor: ' + JSON.stringify((ruim.length ? ruim : [ct.sort((a, b) => a[2] - b[2])[0]]).map(c => [c[0], +c[2].toFixed(2)])));
    const tam = [...new Set(r.txt.map(t => t.px))].sort((a, b) => a - b), mono = r.txt.filter(t => /mono/i.test(t.fam) && !t.rot); ok(tam.length <= 8 && !mono.length, n + 'poucos tamanhos de letra e mono só nos rótulos: ' + tam.join(' ') + (mono.length ? ' · mono fora do lugar: ' + mono.map(t => t.t).join(', ') : ''));
    const mg = Object.entries(r.margem).filter(([, v]) => v == null || Math.abs(v - 24) > 2); ok(!mg.length, n + 'tudo começa na mesma margem de 24 px' + (mg.length ? ': ' + JSON.stringify(mg) : ''));
    ok(Math.abs(r.cartoes[0][0] - r.cartoes[1][0]) < 1 && Math.abs(r.cartoes[0][1] - r.cartoes[1][1]) < 1 && r.largura <= 0, n + 'os dois cartões têm a mesma largura e nada passa da tela');
    ok(r.pintado > -.6, n + 'a cor do cartão vai até o pé dele (' + r.pintado.toFixed(1) + ')');
    ok(r.nove && r.nove.t === '9h' && r.nove.r.left >= 23, n + 'o "9h" não passa da margem');
    ok(!r.quebrados.length && (!longo || r.nq >= 3), n + '"R$" e o número na mesma linha (' + r.nq + ')' + r.quebrados.join(' · '));
    ok(!r.fatoRepetido, n + 'o fato do dia aparece uma vez só');
    ok(!r.tag.length, n + 'a etiqueta da taxa não encosta nos números do eixo ' + r.tag.join(' · '));
    const cur = r.toque.filter(t => t[1] < 44 || t[2] < 44); ok(r.toque.length === 7 && !cur.length, n + 'área de toque de 44 px no alto e na barra' + (cur.length ? ': ' + JSON.stringify(cur) : ''));
    ok(!/91, ?140, ?255/.test(r.ponto) && /rgb\(16, 29, 47\)/.test(r.fundo) && (r.fundo.match(/rgba?\([^)]+\)/g) || []).every(c => c === 'rgb(16, 29, 47)'), n + 'o cartão é o azul-marinho liso da referência do Diego (#101D2F) e o ponto não é lilás ' + r.ponto);
    ok(r.bolinha && r.bolinha[0] === '8px' && r.bolinha[1] < 0, n + 'a bolinha amarela da marca continua à direita dela');
    ok(/Dólar/.test(r.titulos[0]) && /Por que mexeu/.test(r.titulos[1]), n + 'os títulos existem para quem usa o VoiceOver');
    await ctx.close();
  };
  await Promise.all([0, 1, 2].map(async () => { let c; while (c = casos.shift()) await um(c); }));
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
