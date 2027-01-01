// 01/01/2027: falhas achadas no feriado, no domingo e na segunda em que a edição atrasa. Um caso para cada correção.
const { chromium } = require('playwright'), { abrir, aba } = require('./agora-nova-cenario.js');
let falhas = 0, n = 0; const ok = (c, t, x) => { n++; if (!c) falhas++; console.log((c ? 'ok    ' : 'FALHA ') + t + (c ? '' : ': ' + x)); };
const T = [402, 874], velha = (F, D) => { F.edicao.data = '2026-12-30'; D.data = '2026-12-31'; }, BASE = { real31: 1, conta: true, nome: 'Diego', calmo: 1 };
// o texto que está mesmo à vista, na Agora nova ou na aba
const ver = p => p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot, out = []; [...r.querySelectorAll('*'), ...document.querySelectorAll('#rolagem *, #folha *, #ag3-st *')].forEach(e => { if (!e.getClientRects().length || /^(STYLE|SCRIPT)$/.test(e.tagName)) return; [...e.childNodes].forEach(c => { if (c.nodeType === 3 && c.textContent.trim()) out.push(c.textContent.trim()); }); }); return out.join(' ').replace(/\s+/g, ' '); });
const toca = (p, t) => p.evaluate(t => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('button'), ...document.querySelectorAll('button')].find(b => b.getClientRects().length && b.innerText.includes(t)).click(), t);
const casos = [
  async b => { // segunda, depois das 9h, com a edição de quarta ainda no ar
    const { p, ctx } = await abrir(b, T, { ...BASE, dia: '2027-01-04', hora: '09:40', folga: 0, mexe: velha }); let t = await ver(p);
    ok(/As notícias de hoje ainda não saíram/.test(t) && !/Nenhum dado importante/.test(t), 'sem a edição do dia, a Agora não diz que nenhum dado saiu', t.slice(0, 300));
    ok(/que na quarta/.test(t), 'a comparação é com quarta, o último pregão', t.slice(0, 300));
    await aba(p, 'Notícias'); t = await ver(p); ok(/−US\$ 2,2 bi/.test(t) && !/Ata do Fed \(16h\)/.test(t), 'a quarta continua com o número do fluxo e sem repetir a ata', t.slice(0, 700));
    await aba(p, 'Agenda'); t = await ver(p); ok(/Fechamento do dólar às 18h/.test(t) && /O último preço do dia/.test(t) && !/17h/.test(t), 'a Agenda diz o fechamento das 18h', t.slice(0, 300)); await ctx.close();
  },
  async b => { // noite sem dado nenhum
    const { p, ctx } = await abrir(b, T, { ...BASE, real31: 0, dia: '2026-12-21', hora: '19:10', mexe: (F, D) => { F.linhaDoTempo = []; F.agenda = []; F.resumo = null; F.analises = []; D.textos = []; } }), t = await ver(p);
    ok(!/importante saiu até agora/.test(t), 'com o dia fechado, não diz "até agora"', t.slice(0, 300)); await ctx.close();
  },
  async b => { // domingo, feriado só na China
    const { p, ctx } = await abrir(b, T, { ...BASE, dia: '2027-01-03', hora: '20:10' }); await aba(p, 'Agenda'); const t = await ver(p);
    ok(/Hoje é feriado na China/.test(t), 'domingo: o feriado é na China', t.slice(0, 300)); await ctx.close();
  },
  async b => { // feriado: Cotações no mesmo dia da Agora
    const { p, ctx } = await abrir(b, T, { ...BASE, dia: '2027-01-01', hora: '09:30' }); await aba(p, 'Agenda'); let t = await ver(p); ok(/Hoje é feriado Ano-Novo/.test(t), 'dia 1º: feriado aqui, sem dizer o lugar', t.slice(0, 200));
    await aba(p, 'Mesa'); await toca(p, 'Cotações'); await p.waitForTimeout(900); t = await ver(p);
    ok(/30 dez/.test(t) && /R\$ 5,720/.test(t) && /\+0,72%/.test(t) && /Venda, 30\/12/.test(t) && /5,6768/.test(t), 'Cotações traz o fechamento de quarta, como a Agora', t.slice(0, 400));
    ok(/O euro e o Ibovespa deste dia entram na próxima edição/.test(t) && /No radar 30 dez, às/.test(t), 'e diz o que falta e de que dia é o radar', t.slice(0, 500)); await ctx.close();
    const y = await abrir(b, T, { ...BASE, dia: '2027-01-01', hora: '09:30' }); await aba(y.p, 'Mesa'); await toca(y.p, 'Fazer a conta'); await y.p.waitForTimeout(900); t = await ver(y.p); ok(/das 18h00 de 30 dez/.test(t), 'a calculadora diz de que dia é o preço', t.slice(-500)); await y.ctx.close();
    const z = await abrir(b, T, { ...BASE, dia: '2027-01-01', hora: '09:30' }); await aba(z.p, 'Notícias'); await toca(z.p, 'Ler o fechamento'); await z.p.waitForTimeout(1200); t = await ver(z.p); ok(/Fechamento da véspera/.test(t) && !/Fechamento de ontem/.test(t), 'o Story de quarta não chama terça de ontem', t.slice(0, 400)); await z.ctx.close();
  },
  async b => { // nas telas grandes do layout novo o número fica em Notícias, com o mesmo sinal
    const { p, ctx } = await abrir(b, [1180, 820], { ...BASE, dia: '2027-01-01', hora: '09:30', touch: true }); await aba(p, 'Notícias'); const t = await ver(p);
    ok(/−US\$ 2,2 bi/.test(t) && /−R\$ 12,4 bi/.test(t), 'tela grande, Notícias: saída e déficit com o sinal de menos', t.slice(0, 900)); await ctx.close();
  },
  async b => { // Fatos da Agora larga, que é do visual anterior: saída e déficit com o sinal
    const { p, ctx } = await abrir(b, [1180, 820], { ...BASE, dia: '2027-01-01', hora: '09:30', touch: true, ls: { 'spot-visual': 'azul' } }), t = await ver(p);
    ok(/−USD 2,2 bi/.test(t) && /−R\$ 12,4 bi/.test(t), 'Fatos do dia: saída e déficit com o sinal de menos', (t.match(/Fatos.{0,400}/) || [t.slice(0, 400)])[0]); await ctx.close();
  }
];
(async () => { const b = await chromium.launch(); for (let i = 0; i < casos.length; i += 2) await Promise.all(casos.slice(i, i + 2).map(c => c(b).catch(e => ok(false, 'o caso não terminou', e.message.slice(0, 300))))); await b.close(); console.log(falhas ? falhas + ' falhas de ' + n : 'tudo certo (' + n + ')'); process.exit(falhas ? 1 : 0); })();
