// 28/12/2026 (Diego): "textos estão grandes demais, precisa caber ali até o limite que não estoura a tela", "Resposta e Complemento
// precisam se fundir" e o post "ficou mal estruturado". Confere, na Agora nova, com as respostas aprovadas e com textos no limite do
// comando: o texto aparece inteiro, com a hora; o post tem título, variação do preço daquela hora, texto único e fonte, sem rolar.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-por-que-mexeu-post.js
const { abrir, ler, linha } = require('./agora-nova-cenario.js'), { chromium } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const AP = ler('analises-texto-unico-2026-12.json').respostas, enche = (t, n) => { let s = ''; while (s.length < n) s += t; return s.slice(0, n - 1).replace(/\s$/, 'o') + '.'; };
const F2 = [{ nome: 'InfoMoney', url: 'https://www.infomoney.com.br/x' }, { nome: 'Notícias Agrícolas', url: 'https://www.noticiasagricolas.com.br/x' }];
const LIMITE = { titulo: 'Mercado espera a decisão dos juros nos EUA.', texto: enche('O mercado busca proteção depois da notícia de fora e o dólar ganha força. ', 120), mais: enche('Os pesos mexicano e chileno também perdem valor, e o dólar avança contra o euro. ', 205), fontes: F2 };
LIMITE.titulo = LIMITE.titulo.slice(0, 34);
const em = h => '2026-12-21T' + h + ':00-03:00', DIA = l => ({ hora: '12:40', nome: 'Diego', calmo: 1, mexe: F => { F.analises = l; F.cotacao.fechamentoAnterior = 5.68; } });
const BASE = linha('2026-12-18', 1080, 5.69).pop().valor; // o fechamento de sexta que o servidor guarda, a mesma base da Agora
const VIDEO = { id: 'v', arquivo: 'videos/v.mp4', url: null, titulo: 'É hora de comprar?', em: '2026-12-21T10:40:00-03:00', duracao: '1:40', capa: 'imagens/diego.jpg' };
const TELAS = [[402, 777], [393, 759], [375, 647], [360, 640]], CONTA = { conta: { lado: 'paga' }, alertas: [5.6] };
(async () => {
  const b = await chromium.launch();
  async function ver(t, o) {
    const { p, ctx } = await abrir(b, t, o); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const s = document.querySelector('#ag5').shadowRoot, m = s.querySelector('#mot'); return { mot: m.textContent, hora: (m.querySelector('b') || {}).textContent || '', cortado: !s.querySelector('#mais').hidden || !!m.style.webkitLineClamp || m.scrollHeight > m.clientHeight + 2, linhas: Math.round(m.scrollHeight / parseFloat(getComputedStyle(m).lineHeight)) }; });
    await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#pq').click()); await p.waitForTimeout(900);
    r.post = await p.evaluate(() => { const st = document.querySelector('#ag3-st'), x = st && st.querySelector('.st-an'); if (!x) return null; const c = st.querySelector('.st-c'), f = x.querySelector('.st-fonte'), n = x.querySelector('.st-num strong');
      return { ordem: [...x.children].map(e => e.className || e.tagName).join(','), h3: x.querySelector('h3').textContent, num: n && n.textContent, rot: n && x.querySelector('.st-num small').textContent, leads: [...x.querySelectorAll('.st-lead')].map(e => e.textContent), corpos: new Set([...x.querySelectorAll('.st-lead')].map(e => getComputedStyle(e).fontSize)).size, fontes: f.querySelectorAll('a').length, folga: Math.round(st.querySelector('.st-pe').getBoundingClientRect().top - f.getBoundingClientRect().bottom), rola: c.scrollHeight - c.clientHeight, vaza: [...x.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length }; });
    // quantas respostas há nos Stories, andando até a Agenda
    r.vezes = 0; for (let i = 0; i < 4 && r.post; i++) { if (await p.evaluate(() => !!document.querySelector('#ag3-st .st-an'))) r.vezes++; await p.mouse.click(t[0] - 25, 300); await p.waitForTimeout(250); }
    r.erros = p.erros; await ctx.close(); return r;
  }
  const T = [];
  TELAS.forEach(t => [0, 1].forEach(c => T.push([t, Object.assign(DIA([Object.assign({ em: em('12:30') }, LIMITE)]), c ? CONTA : {}), LIMITE, 'no limite, ' + t.join('x') + (c ? ' com valor' : '')])));
  // com o vídeo do dia, do menor iPhone para cima; em 360x640 (Android antigo) o texto pode terminar em "Ler tudo"
  TELAS.slice(0, 3).concat([[375, 667]]).forEach(t => T.push([t, Object.assign(DIA([Object.assign({ em: em('12:30') }, LIMITE)]), { videos: [VIDEO], alertas: [5.6] }), LIMITE, 'no limite, ' + t.join('x') + ' com vídeo']));
  AP.forEach(a => T.push([[393, 759], DIA([Object.assign({}, a, { em: em('12:30') })]), a, 'aprovada de ' + a.em.slice(8, 10) + ' às ' + a.em.slice(11, 16)]));
  for (let i = 0; i < T.length; i += 4) { const g = T.slice(i, i + 4), rs = await Promise.all(g.map(x => ver(x[0], x[1]))); g.forEach(([, , a, n], j) => { const r = rs[j], s = r.post;
    ok(r.mot === '12h30 ' + a.texto && r.hora === '12h30' && !r.cortado, n + ': na Agora o texto vem inteiro, com a hora, em ' + r.linhas + ' linhas');
    ok(s && /^st-eti,H3,st-num,st-lead,st-lead,st-fonte$/.test(s.ordem) && s.h3 === a.titulo && s.leads[0] === a.texto && s.leads[1] === a.mais && s.corpos === 1, n + ': o post tem título, variação, texto único e fonte, nesta ordem');
    ok(s && s.fontes === a.fontes.length && s.folga >= 4 && s.rola <= 1 && !s.vaza, n + ': a fonte aparece sem rolar, com folga para letra mais larga (' + (s && s.folga) + ' px)');
    const v = s && /^Dólar a (5,\d{3}) às 12h30$/.exec(s.rot), pct = v && (parseFloat(v[1].replace(',', '.')) / BASE - 1) * 100;
    ok(v && s.num === (pct < 0 ? '−' : '+') + Math.abs(pct).toFixed(2).replace('.', ',') + '%', n + ': a variação bate com o preço escrito (' + (s && s.rot + ', ' + s.num) + ')'); ok(!r.erros.length, n + ': sem erro ' + r.erros.join(' | ')); }); }
  const [tres, sem] = await Promise.all([ver([393, 759], DIA([['10:35', 1], ['11:30', 2], ['12:30', 3]].map(([h, i]) => Object.assign({}, AP[i], { em: em(h) })))),
    ver([393, 759], DIA([{ em: em('12:30'), texto: AP[1].texto, mais: AP[1].mais, fontes: F2 }]))]);
  ok(tres.post && tres.post.h3 === AP[3].titulo && tres.vezes === 1 && tres.mot.includes(AP[3].texto), 'três respostas no dia: a Agora e os Stories mostram só a mais nova');
  ok(sem.post && sem.post.h3 === AP[1].texto, 'resposta sem título continua abrindo');
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
