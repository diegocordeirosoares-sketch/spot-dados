// Abre a versão de teste do app num dia fixo (21/12/2026, edição guardada em fixtures/) para os testes da Agora nova.
// Usado por teste-agora-v30.js; também serve para tirar fotos: node ferramentas/agora-nova-cenario.js pasta
const fs = require('fs'), path = require('path');
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
const ler = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
const hh = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const linha = (dia, ate, v0 = 5.678) => { const l = []; for (let m = 540; m <= Math.min(ate, 1080); m += 5) l.push({ em: dia + 'T' + hh(m) + ':00-03:00', valor: +(v0 - (m - 540) / 540 * .024 + .004 * Math.sin(m / 34) + .0015 * Math.sin(m / 7)).toFixed(4) }); return l; };
const FOTO = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, '../app-previa/imagens/diego.jpg')).toString('base64');
const CONTA = { id: 'v1', origem: 'entrada', obj: 'viagem', quem: 'pessoa', tipo: 'viagem', lado: 'paga', valor: 10000, data: '2027-03-12', cotAnotada: 5.732, em: Date.parse('2026-12-16T10:00:00-03:00') };
/* o: dia, hora, conta, alertas, nome, foto, analise, audio (hora), ls (o que mais guardar), ptax (false tira a do ano), semAoVivo (só a taxa da edição) */
// 31/12/2026: quinta sem pregão (a B3 não abre em 24 e 31/12), com a edição e o fechamento de verdade de 30/12
const doDia = (dia, pts) => { const l = []; for (let m = 540; m <= 1080; m += 5) { const i = Math.max(1, pts.findIndex(p => p[0] >= m)), a = pts[i - 1], z = pts[i]; l.push({ em: dia + 'T' + hh(m) + ':00-03:00', valor: +(a[1] + (z[1] - a[1]) * (m - a[0]) / (z[0] - a[0]) + .0022 * Math.sin(m / 9) + .0015 * Math.sin(m / 23)).toFixed(4) }); } return l; };
const SEMANA31 = { '2026-12-28': doDia('2026-12-28', [[540, 5.672], [700, 5.683], [900, 5.679], [1080, 5.681]]), '2026-12-29': doDia('2026-12-29', [[540, 5.68], [720, 5.684], [900, 5.675], [1080, 5.677]]), '2026-12-30': doDia('2026-12-30', [[540, 5.674], [640, 5.681], [690, 5.642], [740, 5.677], [850, 5.71], [925, 5.739], [980, 5.727], [1080, 5.718]]) };
async function abrir(b, [w, h], o = {}) {
  if (o.real31) o = Object.assign({ dia: '2026-12-31', hora: '12:46', folga: 1 }, o);
  const dia = o.dia || '2026-12-21', hora = o.hora || '14:25', now = Date.parse(dia + 'T' + hora + ':00-03:00'), M = +hora.slice(0, 2) * 60 + +hora.slice(3), util = ![0, 6].includes(new Date(dia + 'T12:00:00Z').getUTCDay()) && !o.folga, manha = util && M < 540, semPregao = !util || manha;
  const F = ler(o.real31 ? 'hoje-2026-12-30.json' : 'hoje-2026-12-21.json'), D = ler(o.real31 ? 'diego-2026-12-31.json' : 'diego-2026-12-21.json'); if (!o.real31) F.serie = [];
  if (dia !== '2026-12-21' && util) { F.edicao.data = dia; D.data = dia; }
  if (o.real31) {} else if (semPregao) { if (util) { F.agenda = o.agenda || []; F.linhaDoTempo = []; D.textos = []; } F.resumo = null; Object.assign(F.cotacao, { valor: 5.656, fechamentoAnterior: util ? 5.656 : 5.68, variacaoPct: null, observadoEm: '2026-12-21T17:00:00-03:00' });
    if (util) F.fechamento = { data: '2026-12-21', itens: [{ id: 'usd', nome: 'Dólar à vista', valor: 5.656, casas: 3, variacaoPct: -0.42 }] }; }
  else { F.linhaDoTempo = F.linhaDoTempo.filter(x => Date.parse(x.em) <= now); F.agenda.forEach(a => { if (a.resultado && Date.parse(a.resultado.em) > now) a.resultado = null; }); D.textos = D.textos.filter(t => Date.parse(t.publicadoEm || t.criadoEm || t.em) <= now); }
  if (D.audio) D.audio = o.audio === null || (semPregao && util) || now < Date.parse(D.audio.em) ? null : D.audio;
  if (o.analise) F.analises = [{ em: dia + 'T' + (o.analiseEm || hora) + ':00-03:00', texto: o.analise, fontes: [{ nome: 'x', url: 'https://exemplo.com' }], sentido: 0 }];
  if (o.mexe) o.mexe(F, D);
  const hoje = semPregao ? [] : linha(dia, M), U = o.preco || (hoje.length ? hoje[hoje.length - 1].valor : null); if (hoje.length && o.preco) hoje[hoje.length - 1].valor = o.preco;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || (process.env.FOTOS ? 2 : 1), isMobile: o.touch == null ? w < 900 : o.touch, hasTouch: o.touch == null ? w < 900 : o.touch, serviceWorkers: 'block', reducedMotion: o.calmo ? 'reduce' : 'no-preference' });
  const J = (r, x) => ctx.route(r, q => q.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }));
  await J('**/hoje.json*', F); await J('**/diego.json*', D); if (o.videos) await J('**/videos.json*', { versao: 1, videos: o.videos });
  const passado = { '2026-12-18': linha('2026-12-18', 1080, 5.69), '2026-12-17': linha('2026-12-17', 1080, 5.71), '2026-12-21': linha('2026-12-21', 1080) }; if (o.real31) Object.assign(passado, SEMANA31);
  await ctx.route(/workers\.dev/, r => { const u = r.request().url(), q = (/dia=([\d-]+)/.exec(u) || [])[1]; r.fulfill({ contentType: 'application/json', body: JSON.stringify(/serie/.test(u) ? (q ? { dia: q, pontos: passado[q] || [] } : hoje.length ? { dia, pontos: hoje } : o.real31 ? { dia, pontos: linha(dia, M, 5.7) } /* o servidor grava também em dia sem pregão */ : { dia: '', pontos: [] }) : {}) }); });
  await ctx.route(/goatcounter/, r => r.abort()); await ctx.route(/\.m4a|\.mp3/, r => r.abort());
  if (o.real31) await J(/awesomeapi|workers\.dev\/dolar/, { USDBRL: { bid: '5.716', create_date: o.fora ? dia + ' ' + hora + ':00' : '2026-12-30 17:59:00', pctChange: '0.70', low: '5.640', high: '5.741' } }); // fora: a fonte anda lá fora mesmo sem pregão aqui
  else if (U) await J(/awesomeapi|workers\.dev\/dolar/, { USDBRL: { bid: String(U), create_date: dia + ' ' + hora + ':00', pctChange: o.pct || '-0.40', low: '5.655', high: '5.691' } }); else await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.abort());
  if (o.semAoVivo) await ctx.route(/awesomeapi|workers\.dev/, r => r.abort());
  if (o.semAno) await ctx.route('**/historico/ano.json*', r => r.abort());
  const p = await ctx.newPage(); p.erros = []; p.on('pageerror', e => p.erros.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /Agora nova|Refused|script-src|style-src/.test(m.text())) p.erros.push(m.text()); });
  await p.clock.install({ time: now });
  await p.addInitScript(([o, now, FOTO, CONTA]) => {
    if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); const S = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    if (!o.novo) ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => S(k, '1')); S('spot-instalar-fechado', '9999999999999'); S('spot-usou', { tour: 1, alerta: 1, menu: 1, calc: 1, vencs: 1 }); S('spot-lembretes', { prox: '2027-12-25', dias: [] });
    if (o.conta) { S('spot-vencs', [Object.assign({}, CONTA, o.conta === true ? {} : o.conta)]); S('spot-perfil', { quem: 'pessoa', lado: (o.conta.lado || 'paga'), objetivo: o.conta.obj || 'viagem', conta: 'v1', valor: 0 }); } else if (!o.novo) S('spot-perfil', { lado: 'acompanha', objetivo: 'acompanha', conta: 'nenhuma', valor: 0 });
    if (o.alertas) S('spot-alertas', o.alertas.map(v => ({ valor: v, dir: v > 5.665 ? 'acima' : 'abaixo', criadoEm: now }))); if (o.nome) S('spot-nome', o.nome); if (o.foto) S('spot-foto', FOTO);
    Object.entries(o.ls || {}).forEach(([k, v]) => S(k, v));
  }, [Object.assign({}, o, { mexe: undefined }), now, FOTO, CONTA]);
  if (process.env.LENTO) await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.LENTO }); // LENTO=4 imita a máquina do GitHub
  if (o.pe) await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: o.pe, bottomMax: o.pe } }); // o traço de baixo do iPhone (34), com a página até a borda do vidro
  await p.goto(APP); await p.waitForFunction(() => document.body.classList.contains('ag5'), null, { timeout: 15000 }).catch(() => p.erros.push('a Agora nova não abriu')); await p.waitForTimeout(o.espera || 1500);
  return { p, ctx };
}
/* 27/12: o período do gráfico é um botão no alto; abre a lista e toca na opção (0 Hoje, 1 Semana, 2 Mês, 3 Ano). Devolve falso se a opção não existe */
const periodo = (p, i) => p.evaluate(i => { const r = document.querySelector('#ag5').shadowRoot, claro = document.documentElement.classList.contains('claro'), bt = r.querySelector(claro ? '#cpe' : '#sob8'); bt.click(); const o = r.querySelector((claro ? '.menc' : '.mp8') + ' [data-sp="' + i + '"]'); if (o) o.click(); else bt.click(); return !!o; }, i);
// 31/12 (layout claro): troca de aba pelo nome escrito na barra de baixo
const aba = async (p, nome, ms) => { await p.evaluate(n => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#nvc [data-aba]')].find(b => b.innerText.trim() === n).click(), nome); await p.waitForTimeout(ms || 900); };
// 28/12: celular com os avisos ligados, e a tela medida de novo (o quadro Meu alerta só diz "Ativo" assim)
const avisosLigados = async p => { await p.evaluate(() => { SpotAvisos.situacao = () => 'pode'; SpotAvisos.ligado = () => true; dispatchEvent(new Event('resize')); }); await p.waitForTimeout(500); };
module.exports = { aba, avisosLigados, abrir, periodo, CONTA, FOTO, linha, ler };
if (require.main === module) (async () => {
  const { chromium } = require('playwright'), pasta = process.argv[2] || 'fotos', b = await chromium.launch(); fs.mkdirSync(pasta, { recursive: true }); process.env.FOTOS = '1';
  const TXT = 'O Fed disse que não tem pressa para cortar os juros nos EUA. O dólar ganhou força no mundo todo e aqui subiu junto. Pagar USD 10 mil ficou uns R$ 180 mais caro que ontem à tarde.';
  const CENAS = { completa: { conta: true, alertas: [5.6], foto: 1, nome: 'Diego Cordeiro' }, acompanha: { foto: 1 }, 'acompanha-alerta': { alertas: [5.7], nome: 'Diego' }, longo: { conta: true, alertas: [5.6], foto: 1, analise: TXT }, manha: { dia: '2026-12-22', hora: '07:41', conta: true, foto: 1 }, fechou: { hora: '18:20', conta: true, foto: 1, alertas: [5.6] }, sabado: { dia: '2026-12-26', hora: '10:00', conta: true, foto: 1 } };
  const so = (process.argv[3] || Object.keys(CENAS).join()).split(','), T = (process.argv[4] || '402x777').split(',').map(x => x.split('x').map(Number));
  for (const t of T) await Promise.all(so.map(async k => { const { p, ctx } = await abrir(b, t, CENAS[k]); await p.screenshot({ path: path.join(pasta, k + '-' + t[0] + 'x' + t[1] + '.png') }); console.log(k, t.join('x'), p.erros.join(' | ') || 'ok'); await ctx.close(); }));
  await b.close();
})();
