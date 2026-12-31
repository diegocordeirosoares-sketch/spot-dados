// 26/12/2026 (Diego: "as cores internas de outras abas e sub telas de menus estão abrindo com a cor branca", "você sumiu com
// minha foto aqui", "você sumiu com o botão ler e ouvir"). Abre todas as telas, folhas e opções do app e confere, em cada uma:
// nenhum quadro claro, letra legível no fundo dela, nada de "US$" nem "undefined", e a folha inteira dentro da tela.
// Depois: a foto do Diego em "Falar com a Mesa", vinda do menu, da Mesa e da Agenda; e Ler e Ouvir em feriado, fim de semana e manhã.
// 31/12: refeito para o layout claro. A exigência é a mesma, ao contrário: nenhum quadro do azul antigo sobrando no papel claro, letra legível no
// fundo dela (também em cima do alto marinho e da foto), um amarelo só (#F9D34A), nada de "USD" nem "undefined", folha inteira na tela.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-cores-telas.js [filtro]     FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { abrir, aba, ler } = require('./agora-nova-cenario.js');
const RAIZ = path.join(__dirname, '../app-previa'), PASTA = process.env.FOTOS && process.env.FOTOS !== '1' ? process.env.FOTOS : '', FILTRO = new RegExp(process.argv[2] || '.');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
// as funções do painel são internas: o teste serve o mesmo arquivo com uma porta para chamá-las
const NOMES = ['curtoTm', 'abrirCaro', 'abrirStoriesAg3', 'abrirMidia', 'abrirItemMesa', 'caixaAlerta', 'folhaAlerta', 'folhaAlerta3', 'folhaTermo', 'folhaCalc', 'folhaMeuDolar', 'folhaPainel', 'folhaConta', 'folhaPasso', 'folhaTrocaEmail', 'folhaConvite', 'folhaCheck', 'folhaContato', 'escolherContaTela', 'pronto', 'telaInicial', 'abrirMenuRoda', 'irPara', 'hojeData', 'estado', 'fatosDoDia', 'textosDoDia', 'midiaDoDia'];
const comPorta = b => ({ newContext: async o => { const c = await b.newContext(o); await c.route(/painel\.js/, r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(RAIZ, 'painel.js'), 'utf8').replace('\n  function iniciar() {', '\n  window.TELAS = {' + NOMES.join(',') + '};\n  function iniciar() {') })); return c; } });
const chama = (p, js) => p.evaluate(`(() => { const x = window.TELAS, dia = x.hojeData(x.estado.dados); ${js} })()`);
const TELAS = {
  'aba Notícias': "x.irPara('mesa')", 'aba Agenda': "x.irPara('vem')", 'Cotações de referência': "x.irPara('consulta')",
  'Meu perfil': 'x.folhaConta()', 'perfil: apagar conta': "x.folhaConta('apagar')", 'perfil: nome': "x.folhaPasso('apelido', { seguir: true })", 'perfil: e-mail': "x.folhaPasso('email', { seguir: true })", 'perfil: código': "x.folhaPasso('codigo', { email: 'a@exemplo.com', seguir: true })", 'perfil: telefone': "x.folhaPasso('telefone', { seguir: true })", 'perfil: trocar e-mail': 'x.folhaTrocaEmail()',
  'Convidar alguém': 'x.folhaConvite()', 'Fazer a conta': 'x.folhaCalc()', 'Falar com a Mesa': 'x.folhaContato()', Checklist: 'x.folhaCheck()', Alertas: 'x.folhaAlerta()', 'Alertas (caixa)': 'x.caixaAlerta()', 'Alertas (passos)': 'x.folhaAlerta3()',
  'Meu objetivo': "x.folhaMeuDolar('venc')", 'conta da tela inicial': 'x.escolherContaTela(null, false)', 'conta salva': 'x.pronto()', 'palavra explicada': 'x.folhaTermo(0)', 'Trocar de objetivo': 'x.telaInicial(true)',
  'Caro ou barato': 'x.abrirCaro()', 'Story da Mesa': 'x.abrirStoriesAg3(0)', 'Story do Focus': 'x.abrirStoriesAg3(3)', 'Story da Agenda': 'x.abrirStoriesAg3(10)', 'Áudio do Diego': 'x.abrirMidia(x.midiaDoDia(dia)[0].id)',
  'texto do Diego': "x.abrirItemMesa('tx:' + dia + ':' + x.textosDoDia(dia)[0].id)", 'dado do dia': "x.abrirItemMesa('ft:' + dia + ':' + x.fatosDoDia(x.estado.dados).filter(f => f.agenda)[0].id)",
  'enviar um Story': "x.abrirStoriesAg3(0); setTimeout(() => [...document.querySelectorAll('#ag3-st button')].filter(b => /Enviar/.test(b.innerText))[0].click(), 700)",
  // 31/12: o menu do $pot virou a aba Mesa, e o toque no $pot leva às novidades; cada linha da Mesa é conferida no lugar das opções do menu
  'toque no $pot': "document.querySelector('#ag5').shadowRoot.querySelector('#sp').click()", 'aba Mesa, a lista': "document.querySelector('#ag5').shadowRoot.querySelector('#nvc [data-aba=\"4\"]').click()", 'aba Plano': "document.querySelector('#ag5').shadowRoot.querySelector('#nvc [data-aba=\"3\"]').click()"
};
['falar', 'objetivo', 'partes', 'media', 'alertas', 'conta', 'cotacoes', 'caro', 'perfil', 'convite'].forEach(k => { TELAS['Mesa, ' + k] = `const r = document.querySelector('#ag5').shadowRoot; r.querySelector('#nvc [data-aba="4"]').click(); setTimeout(() => r.querySelector('#cme [data-k=${k}]').click(), 300)`; });
// na página: quadros claros à vista, letra sem contraste com o fundo sólido dela, texto errado e folha cortada
const CONFERE = () => {
  const out = [], W = innerWidth, H = innerHeight, cor = c => { const n = (c.match(/[\d.]+/g) || []).map(Number); return n.length < 3 ? null : { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const todos = [], anda = r => r.querySelectorAll('*').forEach(e => { todos.push(e); if (e.shadowRoot) anda(e.shadowRoot); }); anda(document);
  const naTela = e => { const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || b.right < 0 || b.left > W || b.bottom < 0 || b.top > H) return false; const x = Math.min(W - 2, Math.max(1, b.left + b.width / 2)), y = Math.min(H - 2, Math.max(1, b.top + b.height / 2)); let t = document.elementFromPoint(x, y); while (t && t.shadowRoot) { const i = t.shadowRoot.elementFromPoint(x, y); if (!i || i === t) break; t = i; } return !!t && (t === e || e.contains(t) || t.contains(e)); };
  // o esquema das 14 cores (Diego, 26/12): os cinzas são azulados e o amarelo é um só. Bandeiras e fotos ficam de fora
  const CINZA = (c, onde) => { const x = cor(c); if (!x || x.a < .1) return; const mx = Math.max(x.r, x.g, x.b), mn = Math.min(x.r, x.g, x.b);
    if (mx - mn < 9 && mx > 70 && mx < 238) out.push('cinza sem azul ' + c + ' em ' + onde);
    if (x.r > 150 && x.g > 120 && x.b < x.r * .75 && x.g < x.r && x.g > x.r * .6 && !(x.r === 249 && x.g === 211 && x.b === 74) && !/\.rib/.test(onde)) out.push('outro amarelo ' + c + ' em ' + onde);
    if (x.r === 126 && x.g === 140 && x.b === 161) out.push('letra de apoio antiga em ' + onde); };
  // o alto marinho e a foto ficam atrás da letra, em outra peça: quem está em cima deles é medido contra o tom mais claro do marinho
  const FAIXAS = todos.filter(e => e.matches('.gv,.pc-gv,.st-foto,.st-capa') && e.getClientRects().length), noAlto = (e, dono) => { const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return FAIXAS.some(f => { const q = f.getBoundingClientRect(); let d = f, dentro = false; while (d && !dentro) { d = d.parentNode && d.parentNode.host ? d.parentNode.host : d.parentElement; dentro = d === dono; } return dentro && x >= q.left && x <= q.right && y >= q.top && y <= q.bottom; }); }, sobe = q => q.parentElement || (q.getRootNode().host || null);
  // os escuros do desenho novo: marinho do botão, tinta, e os véus; os azuis do desenho antigo não voltam
  const NOVO = ['18,58,99', '11,31,59', '6,16,32', '20,32,58'];
  todos.forEach(e => { if (e.closest('svg') || e.tagName === 'SELECT' || !naTela(e)) return; const s = getComputedStyle(e), n = e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 30); CINZA(s.backgroundColor, 'fundo ' + n); if (parseFloat(s.borderTopWidth)) CINZA(s.borderTopColor, 'borda ' + n); });
  todos.forEach(e => {
    if (e.closest('svg') || /^(IMG|SCRIPT|STYLE|BR|HTML|HEAD|LINK|META|CANVAS)$/.test(e.tagName)) return; const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity < .3) return;
    const b = e.getBoundingClientRect(), f = cor(s.backgroundColor), nome = e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 30);
    if (f && f.a > .5 && lum(f) < .25 && Math.max(f.r, f.g, f.b) === f.b && b.width * b.height > 900 && naTela(e) && !NOVO.includes([f.r, f.g, f.b].join())) out.push('quadro do azul antigo: ' + nome + ' ' + s.backgroundColor);
    const g = s.backgroundImage; if (/gradient/.test(g) && b.width * b.height > 900 && !e.matches('.gv,.pc-gv')) { const l = (g.match(/rgba?\([^)]*\)/g) || []).map(cor).filter(c => c && c.a > .5 && lum(c) < .25 && Math.max(c.r, c.g, c.b) === c.b && !NOVO.includes([c.r, c.g, c.b].join())); if (l.length && naTela(e)) out.push('degradê do azul antigo: ' + nome + ' ' + g.slice(0, 80)); }
    const tx = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(); if (!tx || !naTela(e)) return;
    if (/\bUSD\b|undefined|NaN/.test(tx)) out.push('texto: ' + tx.slice(0, 40));
    CINZA(s.color, 'letra ' + tx.slice(0, 20));
    if (s.fontFamily && /Plex|Inter|mono/i.test(s.fontFamily.split(',')[0]) && !(/Plex Serif/.test(s.fontFamily) && parseFloat(s.fontSize) >= 21)) out.push('letra de outro padrão: ' + s.fontFamily.split(',')[0] + ' em ' + tx.slice(0, 20));
    let q = e, fundo = null; while (q && !fundo) { const c = cor(getComputedStyle(q).backgroundColor); if (getComputedStyle(q).backgroundImage !== 'none' && !(c && c.a > .9)) break; if (c && c.a > .9 || !(q instanceof HTMLElement)) fundo = c; if (fundo && noAlto(e, q)) fundo = { r: 18, g: 58, b: 99, a: 1 }; q = sobe(q); }
    const c = cor(s.color); if (fundo && c && c.a > .5) { const a = lum(c), z = lum(fundo), k = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (k < 3) out.push('letra apagada (' + k.toFixed(1) + '): ' + tx.slice(0, 24)); }
  });
  const fo = document.querySelector('#folha.aberta .folha'); if (fo) { const b = fo.getBoundingClientRect(); if (b.left < 0 || b.right > W || b.top < 0 || b.bottom > H + 1) out.push('folha fora da tela'); if (fo.scrollWidth > fo.clientWidth + 1) out.push('folha rola para o lado'); const x = fo.querySelector('.fc-x'); if (x) { const r = x.getBoundingClientRect(); if (r.left < b.left || r.right > b.right || r.top < b.top) out.push('X fora da folha'); } }
  return [...new Set(out)];
};
const FALAR = () => { const r = document.querySelector('#ag5').shadowRoot, i = r.querySelector('.mx .n-li .n-i img[src*="diego"]'), b = i && i.getBoundingClientRect(); return !!i && b.width > 40 && i.naturalWidth > 0 && /Diego Cordeiro/.test(r.querySelector('.mx').innerText) && /Assessor especialista em câmbio/.test(r.querySelector('.mx').innerText); };
(async () => {
  const b = await chromium.launch(), fila = Object.keys(TELAS).filter(k => FILTRO.test(k)), C = { conta: true, alertas: [5.6], nome: 'Diego', calmo: 1, espera: 700 };
  const um = async () => { while (fila.length) { const k = fila.shift(); try {
    const { p, ctx } = await abrir(comPorta(b), [402, 777], C); await chama(p, TELAS[k]); await p.waitForTimeout(/enviar/.test(k) ? 3500 : /\$pot/.test(k) ? 2300 : 1300);
    // 28/12: com a máquina ocupada a folha ainda subia quando era medida; mede só depois que ela para (no máximo 6 s)
    await Promise.race([p.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})))).then(() => {}), new Promise(f => setTimeout(f, 6000))]);
    // 29/12: a subida da folha podia começar depois da conferência acima (GitHub, "perfil: e-mail"); espera ela ficar no mesmo lugar por 5 medidas seguidas, até 6 s. A exigência é a mesma
    await p.evaluate(async () => { let igual = 0, antes = ''; for (const fim = performance.now() + 6000; igual < 5 && performance.now() < fim;) { const f = document.querySelector('#folha.aberta .folha'), b = f && f.getBoundingClientRect(), a = b ? [b.top, b.bottom, b.left].join() : ''; igual = a === antes ? igual + 1 : 0; antes = a; await new Promise(z => setTimeout(z, 100)); } });
    const r = await p.evaluate(CONFERE); ok(!r.length && !p.erros.length, k + (r.length ? ': ' + r.slice(0, 4).join('; ') : '') + p.erros.join('|'));
    if (PASTA) { fs.mkdirSync(PASTA, { recursive: true }); await p.screenshot({ path: path.join(PASTA, k.replace(/[^\wÀ-ú]+/g, '-') + '.png') }); } await ctx.close();
  } catch (e) { ok(false, k + ': ' + e.message.split('\n')[0]); } } };
  const falar = async () => { for (const [n, a, alvo] of [['na Mesa', 'Mesa', '#ag5 #cme [data-k=falar]'], ['em Notícias', 'Notícias', '#p-mesa [data-quem]'], ['nas Cotações', 'Mesa', '#p-consulta [data-quem]']]) { const { p, ctx } = await abrir(comPorta(b), [402, 777], C); await aba(p, a, 700); if (/Cota/.test(n)) { await p.locator('#ag5 #cme [data-k=cotacoes]').tap(); await p.waitForTimeout(900); }
    await p.locator(alvo).first().tap({ timeout: 8000 }); await p.waitForTimeout(900); ok(await p.evaluate(FALAR), 'Falar com a Mesa ' + n + ': foto, nome e apresentação do Diego'); await ctx.close(); } };
  // sem edição no dia, os dois botões seguem com a última (o diego.json já é o aviso do feriado)
  const lerOuvir = async () => { const D = ler('diego-2026-12-21.json');
    for (const [n, dia, hora, folga] of [['sábado', '2026-12-26', '10:00', 1], ['feriado', '2026-12-25', '11:00', 1], ['manhã antes da edição', '2026-12-22', '05:30', 0]]) {
      const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1, dia, hora, folga, espera: 2500, mexe: (F, G) => { G.data = dia; G.audio = null; G.textos = [{ id: 'aviso', tipo: 'outro', titulo: 'Feriado de Natal', texto: 'Sem pregão hoje.', publicadoEm: dia + 'T06:58:00-03:00' }]; }, ls: { 'spot-dias': { '2026-12-21': { d: ler('hoje-2026-12-21.json'), dg: D } } } });
      const tx = await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#cnt').innerText); ok(folga ? /O mercado está fechado hoje.*O dólar volta (na|no|amanhã)[^.]*às 9h/.test(tx.replace(/\s+/g, ' ')) : /O dólar abre às 9h.*vale o preço do último fechamento/.test(tx.replace(/\s+/g, ' ')), 'Ler ' + n + ': a manchete diz quando o dólar abre: ' + tx.replace(/\s+/g, ' ').slice(0, 90));
      await p.locator('#ag5 #cxd').tap(); await p.waitForTimeout(900); const t = await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('.mx').innerText); ok(/21 de dezembro/.test(t), 'Ler ' + n + ': o botão abre a última edição, com a data');
      const u = p.locator('#ag5 .mx #exu'); ok(await u.count() === 1, 'Ouvir ' + n + ': o áudio da edição continua a um toque'); if (await u.count()) { await u.tap(); await p.waitForTimeout(900); ok(await p.evaluate(() => { const m = document.querySelector('#ag5').shadowRoot.querySelector('.mx'); return /Ler o texto inteiro/.test(m.innerText) && /21 de dezembro/.test(m.innerText) && !!m.querySelector('#oup'); }), 'Ouvir ' + n + ': o áudio abre com a data e o botão de tocar'); }
      await ctx.close(); } };
  // o horário ao lado de "Dólar à vista" não encosta no $pot, em nenhuma das frases; o $pot não ganha moldura; projeção do Focus não vira decisão do Copom
  const detalhes = async () => {
    // a hora saiu do alto e mora embaixo do ponto do gráfico; no alto ficam o nome e a fala, que não encostam no $pot
    const TOCA = f => { const s = document.querySelector('#ag5').shadowRoot, z = s.querySelector('#sp').getBoundingClientRect(), t = [...s.querySelectorAll('#cola b,#cst,#ch1')], b = t[0]; if (f) b.textContent = f; const bate = t.filter(e => { const g = document.createRange(); g.selectNodeContents(e); const a = g.getBoundingClientRect(), c = e.getBoundingClientRect(), d = Math.min(a.right, c.right); return d > z.left + 4 && a.left < z.right && a.bottom > z.top && a.top < z.bottom - 6; }).map(e => e.textContent); return { bate, hora: [...s.querySelectorAll('#cg text.f')].map(e => e.textContent).join(), frase: b.textContent, tm: t[1].textContent }; };
    for (const W of [402, 375]) for (const [q, o] of [['fechou às 17h', { hora: '17:30', mexe: F => { F.cotacao.observadoEm = '2026-12-21T17:00:00-03:00'; }, semAoVivo: 1 }], ['pregão', {}], ['antes da abertura', { dia: '2026-12-22', hora: '08:25' }]]) { const { p, ctx } = await abrir(comPorta(b), [W, W === 375 ? 667 : 777], Object.assign({ conta: true, nome: 'Diego', calmo: 1 }, o));
      for (const f of ['', 'Olá, Maria Fernanda de Albuquerque Cavalcanti']) { const r = await p.evaluate(TOCA, f); ok(!r.bate.length && r.frase && r.tm, `Detalhe ${W}, ${q}: "${r.frase}" e "${r.tm}" não encostam no $pot ${r.bate}`); if (q === 'pregão') ok(/^\d+:\d\d|^\d+h/.test(r.hora), `Detalhe ${W}: a hora do preço fica embaixo do ponto: ${r.hora}`); }
      await ctx.close(); }
    for (const [onde, js] of [['pelo quadro da Agora', "document.querySelector('#ag5').shadowRoot.querySelector('#cli [data-k=alerta]').click()"], ['na folha de Alertas', "x.folhaAlerta(); (function tenta(n) { const e = [...document.querySelector('#ag5').shadowRoot.querySelectorAll('.mx button')].filter(e => /Mudar/.test(e.innerText))[0]; if (e) setTimeout(() => e.click(), 500); else if (n) setTimeout(() => tenta(n - 1), 100); })(30)"]]) {
      const { p, ctx } = await abrir(comPorta(b), [402, 777], C); await chama(p, js); await p.waitForFunction(() => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#ok')].some(e => e.getClientRects().length), null, { timeout: 15000 }).catch(() => 0); await p.waitForTimeout(900);
      const r = await p.evaluate(() => { const e = [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#ok')].filter(x => x.getClientRects().length)[0]; return e && [e.innerText, getComputedStyle(e).backgroundColor]; }); ok(r && /Me avise/.test(r[0]) && r[1] === 'rgb(249, 211, 74)', 'Detalhe: "Me avise nesse preço" amarelo ' + onde + ': ' + r); if (PASTA) await p.screenshot({ path: path.join(PASTA, 'aviso-' + onde.replace(/[^\wÀ-ú]+/g, '-') + '.png') });
      const c = await p.evaluate(CONFERE); ok(!c.filter(x => /cinza|amarelo|apoio/.test(x)).length, 'Detalhe: cores do esquema ' + onde + ' ' + c.filter(x => /cinza|amarelo|apoio/.test(x)).slice(0, 3).join('; ')); await ctx.close(); }
    const { p, ctx } = await abrir(comPorta(b), [402, 777], C); await chama(p, "x.irPara('mesa')"); await p.waitForTimeout(900);
    ok(await p.evaluate(() => { const e = document.querySelector('.sw.mini'), s = e && getComputedStyle(e); return !e || /, 0\)$/.test(s.borderTopColor) || !parseFloat(s.borderTopWidth); }), 'Detalhe: $pot pequeno sem moldura');
    await chama(p, TELAS['dado do dia']); await p.waitForTimeout(900); const t = await p.evaluate(() => document.querySelector('#folha').innerText); ok(/Focus/.test(t) && !/Copom sobe/.test(t), 'Detalhe: Focus sem "Copom sobe a Selic"'); await ctx.close(); };
  await Promise.all([um(), um(), um(), FILTRO.test('Falar') && falar().catch(e => ok(false, 'falar: ' + e.message.split('\n')[0])), FILTRO.test('Ler') && lerOuvir().catch(e => ok(false, 'ler e ouvir: ' + e.message.split('\n')[0])), FILTRO.test('Detalhe') && detalhes().catch(e => ok(false, 'detalhes: ' + e.message.split('\n')[0]))]);
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Cores das telas: tudo certo'); process.exit(falhas ? 1 : 0);
})();
