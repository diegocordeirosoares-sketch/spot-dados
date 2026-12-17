// 17/12 tarde (Diego testou o build 186 no TestFlight). Cada ponto vira conferência, numa tela da altura do iPhone dele
// (402 x 777, a área do app sem a barra do relógio):
// barra de baixo fina e flutuante como no app da loja; o (1) dos alertas batidos no botão dos alertas, não no +;
// cartões Meu dólar e Vem aí baixos (diferença e "desde" na mesma linha, evento em 2 linhas); a foto do "Feito por Diego
// Cordeiro" acima da barra no fim da tela; selo da "Sua conta" verde escuro (não o verde forte do fundo escuro) e dentro da caixa.
const { chromium, devices } = require('playwright'); const fs = require('fs'); const path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hoje-manha-2026-12-17.json'), 'utf8'));
(async () => { const b = await chromium.launch();
  const d = JSON.parse(JSON.stringify(FIX));
  d.serie = [['05:13', 5.7559], ['09:05', 5.722], ['10:30', 5.729], ['10:46', 5.7331]].map(([h, v]) => ({ id: 'p' + h.replace(':', ''), em: '2026-12-17T' + h + ':00-03:00', valor: v, casas: 4, fonte: 'Mercado', url: null, evento: null }));
  d.cotacao.valor = 5.7331; d.cotacao.observadoEm = '2026-12-17T10:46:00-03:00';
  d.agenda = [{ id: 'g1', em: '2026-12-17T11:00:00-03:00', pais: 'BR', tipo: 'dados-br', titulo: 'Coletiva de Gabriel Galípolo sobre o Relatório de Política Monetária', descricao: 'x', fonte: 'Banco Central' }];
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 777 }, serviceWorkers: 'block' });
  await ctx.route(/\/hoje\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(d) }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date('2026-12-17T10:50:00-03:00').getTime() });
  await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 }));
    const em = Date.now() - 4 * 864e5;
    // quem paga e anotou com o dólar mais alto: hoje paga menos (selo verde, "a menos"), valor grande para o selo ficar largo
    localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'imovel', valor: 0, cotAnotada: 5.79, em }));
    localStorage.setItem('spot-vencs', JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 1000000, data: '2027-02-10', desc: 'Casa Miami', cotAnotada: 5.79, em }]));
    localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 5.78, dir: 'acima' }])); });
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.clock.runFor(4000); await p.waitForTimeout(200); }
  const box = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, s);

  // 1) barra de baixo fina e flutuante
  const tb = await box('.tabs-wrap.doca .tabbar'), vh = 777;
  ok(tb && tb.h <= 50, 'barra de baixo fina (' + (tb && Math.round(tb.h)) + ' px, até 50)');
  ok(tb && tb.b < vh - 4 && tb.x > 4, 'barra flutua, com margem nas laterais e embaixo');
  const lado = await p.evaluate(() => { const t = document.querySelector('.doca #t-agora'), i = t && t.querySelector('.doca-ic'), x = t && t.querySelector('.doca-txt'); if (!i || !x) return null; const a = i.getBoundingClientRect(), c = x.getBoundingClientRect(); return Math.abs((a.top + a.bottom) / 2 - (c.top + c.bottom) / 2) < 6 && c.left > a.left; });
  ok(lado, 'ícone e nome lado a lado na barra (como no app da loja)');

  // 2) o (1) fica no botão dos alertas
  await p.evaluate(() => { const n = document.querySelector('#p-agora .ag2-bts>.graf-alerta .graf-n'); if (n) { n.hidden = false; n.textContent = '1'; } });
  const n1 = await box('#p-agora .ag2-bts>.graf-alerta .graf-n'), al = await box('#p-agora .ag2-bts>.graf-alerta'), mais = await box('#p-agora .ag2-bts>.stats-dobra');
  const cx = n1 && (n1.x + n1.r) / 2;
  ok(n1 && al && cx >= al.x && cx <= al.r + 10 && (!mais || cx < mais.x), 'o (1) dos alertas está no botão dos alertas, não no +');

  // 3) cartões baixos
  const cm = await box('#p-agora .ag2-meu'), cv = await box('#p-agora .ag2-vem');
  ok(cm && cm.h <= 94, 'cartão Meu dólar baixo (' + (cm && Math.round(cm.h)) + ' px, até 94 com US$ 1 milhão; era 127)');
  ok(cv && cv.h <= 94, 'cartão Vem aí baixo (' + (cv && Math.round(cv.h)) + ' px, até 94 com US$ 1 milhão; era 127)');
  // com valor grande (US$ 1 milhão) a diferença fica larga: o "desde" desce inteiro, nunca cortado com reticências
  const desde = await p.evaluate(() => { const t = document.querySelector('#p-agora .ag2-dif .ag2-desde'), c = document.querySelector('#p-agora .ag2-meu'); if (!t || !c) return null; const a = t.getBoundingClientRect(), b = c.getBoundingClientRect(); return { inteiro: t.scrollWidth <= t.clientWidth + 1 && a.right <= b.right - 4, txt: t.textContent }; });
  ok(desde && desde.inteiro, '"' + (desde && desde.txt) + '" inteiro dentro do cartão Meu dólar');
  const linhasNome = await p.evaluate(() => { const e = document.querySelector('#p-agora .ag2-vem .ag2-nome'); if (!e) return 0; return Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)); });
  ok(linhasNome > 0 && linhasNome <= 2, 'nome do evento em até 2 linhas (' + linhasNome + ')');

  // 6) rodada 2 (Diego comparou com o app da loja): botões do gráfico de 30 px; cartões no preto liso (sem véu cinza);
  // Entenda em alto relevo quando o $pot informa; foto do rodapé à vista o tempo todo (no alto, no meio e no fim da tela)
  const bts = await p.evaluate(() => [...document.querySelectorAll('#p-agora .ag2-bts>*')].map(e => Math.round(e.getBoundingClientRect().width)));
  ok(bts.length === 3 && bts.every(w => w > 0 && w <= 32), 'botões do gráfico pequenos como no app da loja (' + bts.join(', ') + ' px, até 32)');
  const fosco = await p.evaluate(() => { const bg = getComputedStyle(document.body).backgroundColor; return ['#p-agora .ag2-meu', '#p-agora .ag2-vem', '#p-agora .ag2-entenda'].map(s => { const c = getComputedStyle(document.querySelector(s)).backgroundColor; return c === bg || c === 'rgba(0, 0, 0, 0)' ? '' : s + ' ' + c; }).filter(Boolean); });
  ok(fosco.length === 0, 'cartões no preto liso do fundo, sem véu cinza (' + (fosco.join('; ') || 'ok') + ')');
  for (let k = 0; k < 6; k++) { await p.clock.runFor(5000); await p.waitForTimeout(250); }
  const relevo = await p.evaluate(() => { const c = document.getElementById('conversa'), e = document.querySelector('#p-agora .ag2-entenda'); return { novo: !!(c && c.classList.contains('cv-novo')), sombra: e ? getComputedStyle(e).boxShadow : '' }; });
  ok(relevo.novo && /rgba\(0, 0, 0, 0\.9/.test(relevo.sombra), 'Entenda o movimento em alto relevo quando o $pot informa');
  const fotoVis = async () => p.evaluate(() => { const f = document.querySelector('#p-agora .quem-rodape img, #p-agora .quem-rodape .quem-foto, #p-agora .quem-rodape'), t = document.querySelector('.tabs-wrap.doca .tabbar'); const a = f.getBoundingClientRect(), tb = t.getBoundingClientRect(); const topo = tb.top < innerHeight ? tb.top : innerHeight; return a.height > 0 && a.top >= 0 && a.bottom <= topo + 1; });
  ok(await fotoVis(), 'foto do rodapé à vista com a tela no alto');
  // Diego: "e quando tiver texto maior como vai ficar o Entenda?": fala longa (4 linhas) inteira, nada escondido atrás da foto fixa
  let pior = 0;
  for (let k = 0; k < 14; k++) { await p.clock.runFor(3000); await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const c = document.getElementById('conversa'), e = document.querySelector('#p-agora .ag2-entenda'), f = document.querySelector('#p-agora .quem-rodape'); return { cortado: c.scrollHeight > c.clientHeight + 1, sobra: Math.round(f.getBoundingClientRect().top - e.getBoundingClientRect().bottom), n: c.textContent.length }; });
    if (r.cortado || r.sobra < 0) pior++; }
  ok(pior === 0, 'Entenda com fala longa: texto inteiro e acima da foto fixa do rodapé, com a tela no alto');
  const umaLinhaRod = await p.evaluate(() => { const f = document.querySelector('#p-agora .quem-rodape'); return Math.round(f.getBoundingClientRect().height); });
  ok(umaLinhaRod <= 48, 'rodapé fixo enxuto (' + umaLinhaRod + ' px, até 48)');
  await p.evaluate(() => { const r = document.querySelector('#rolagem'); r.scrollTop = Math.round((r.scrollHeight - r.clientHeight) / 2); }); await p.waitForTimeout(500);
  ok(await fotoVis(), 'foto do rodapé à vista com a tela no meio');
  // 4) rodapé com a foto acima da barra no fim da tela
  await p.evaluate(() => { const r = document.querySelector('#rolagem'); r.scrollTop = r.scrollHeight; }); await p.waitForTimeout(700);
  const rod = await box('#p-agora .quem-rodape'), tb2 = await box('.tabs-wrap.doca .tabbar');
  const tbTop = tb2 && tb2.y < vh ? tb2.y : vh;
  ok(rod && rod.b <= tbTop - 2, 'foto e "Feito por Diego Cordeiro" acima da barra no fim da tela (rodapé ' + (rod && Math.round(rod.b)) + ', barra ' + Math.round(tbTop) + ')');

  // 5) Sua conta: selo verde escuro e dentro da caixa
  await p.evaluate(() => { const r = document.querySelector('#rolagem'); r.scrollTop = 0; });
  await p.click('#t-meu'); await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector('.mu-hero').click()); await p.waitForTimeout(1000); // 17/12 noite (Diego): o cartão abre a lista de todas as contas; a conta da lista abre a Sua conta
  await p.evaluate(() => { const id = document.querySelector('.mu-hero').dataset.muConta, r = document.querySelector('#md [data-md-abrir="' + id + '"]'); if (r) r.click(); }); await p.waitForTimeout(800);
  const selo = await p.evaluate(() => { const s = document.querySelector('.md-so-conta .sc-par strong.selo-var'), c = document.querySelector('.md-so-conta'); if (!s || !c) return null; const a = s.getBoundingClientRect(), b = c.getBoundingClientRect(); return { cor: getComputedStyle(s).color, cls: s.className, dentro: a.right <= b.right + 0.5 && a.left >= b.left - 0.5, umaLinha: a.height < parseFloat(getComputedStyle(s).fontSize) * 2 }; });
  ok(selo && /c-dn/.test(selo.cls), 'Sua conta: quem paga e o dólar caiu, selo verde (' + (selo && selo.cls) + ')');
  ok(selo && selo.cor === 'rgb(30, 122, 71)', 'Sua conta: selo verde escuro no fundo claro (' + (selo && selo.cor) + ')');
  ok(selo && selo.dentro, 'Sua conta: selo dentro da caixa');
  ok(selo && selo.umaLinha, 'Sua conta: o valor do selo não parte em duas linhas');
  // 17/12 (Diego): o $pot pequeno, em movimento, no topo da Sua conta, ao lado do título e dentro da folha
  const sp = await p.evaluate(() => { const w = document.querySelector('.md-so .md-spot'), g = w && w.querySelector('svg'), h = document.querySelector('.md-so h3'), fo = document.querySelector('#md') && document.querySelector('#md').parentElement; if (!g || !h || !fo) return null; const a = g.getBoundingClientRect(), t = h.getBoundingClientRect(), f = fo.getBoundingClientRect();
    return { vivo: w.classList.contains('spot-vivo') && getComputedStyle(g).animationName !== 'none', alt: a.height, aoLado: a.left > t.right && a.top < t.bottom && a.bottom > t.top, dentro: a.top >= f.top - 1 && a.right <= f.right + 1, pos: [a.top, a.right, f.top, f.right].map(Math.round).join(' ') }; });
  ok(sp && sp.vivo, 'Sua conta: $pot no topo, em movimento');
  ok(sp && sp.alt <= 70 && sp.aoLado, 'Sua conta: $pot pequeno, ao lado do título (' + (sp && Math.round(sp.alt)) + ' px)');
  ok(sp && sp.dentro, 'Sua conta: $pot dentro da folha (não sobe para o X) (' + (sp && sp.pos) + ')');
  // 7) (Diego 17/12, 14h20) Semana, Mês e Ano: a linha de PTAX/dias em cima não pode empurrar o Entenda para trás da foto;
  // e o botão de enviar do Ano manda o gráfico de 12 meses (antes mandava o cartão do Dia)
  await p.evaluate(() => { const f = document.querySelector('[data-fechar]'); if (f) f.click(); }); await p.waitForTimeout(500);
  await p.click('#t-agora'); await p.waitForTimeout(1200);
  for (const f of ['semana', 'mes', 'ano']) {
    await p.click('[data-fita="' + f + '"]'); await p.waitForTimeout(1200);
    await p.evaluate(() => { document.querySelector('#rolagem').scrollTop = 0; }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const e = document.querySelector('#p-agora .ag2-entenda'), ft = document.querySelector('#p-agora .quem-rodape'); return Math.round(ft.getBoundingClientRect().top - e.getBoundingClientRect().bottom); });
    ok(r >= 0, f + ': Entenda inteiro acima da foto fixa, sem rolar (folga ' + r + ' px)');
  }
  await p.evaluate(() => { window.__per = []; const g = SpotCartaoImagem.grafico; SpotCartaoImagem.grafico = function (info, fmt) { window.__per.push(info && info.periodo); return g.apply(this, arguments); }; });
  await p.click('#p-agora [data-graf-env]'); await p.waitForTimeout(2500);
  const per = await p.evaluate(() => window.__per);
  ok(per.length && per.every(x => x === 'ano'), 'Ano: enviar manda o gráfico de 12 meses (' + per.join(',') + ')');
  console.log('falhas: ' + falhas); await b.close(); process.exit(falhas ? 1 : 0);
})();
