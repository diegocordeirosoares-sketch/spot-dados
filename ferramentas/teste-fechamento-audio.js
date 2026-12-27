// 27/12/2026 (Diego): 1) na tela do áudio dentro do app a nota de dólar ficava parada em 0:00 (no vídeo baixado andava);
// 2) a tela do Fechamento perdeu o que já era bom na loja: variação grande, selo, fechou em | anterior, placar em linhas, linha do tempo e frase.
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const R = (p, f) => p.evaluate(`(${f})(document.querySelector('#ag5').shadowRoot)`);
const FECHA = '*FECHAMENTO DO CÂMBIO - 21/12*\n\n• *Dólar:* R$ 5,649 (-0,10%) ▼\n• *PTAX dólar:* R$ 5,6568\n• *PTAX euro:* R$ 6,0358\n• *Ibovespa:* perto de 166,7 mil (+0,5%)\n\n*O filme do dia*\n• *9h:* IPCA-15 subiu 0,67% em dezembro e 5,08% em 12 meses, em linha com o esperado.\n• *Manhã:* dólar foi à mínima de R$ 5,639 logo cedo e à máxima de R$ 5,673 perto das 11h.\n• *10h30:* inflação PCE dos EUA ficou em 3,8% em 12 meses (esperado 3,7%); núcleo em 3,4%, em linha.\n• *Tarde:* dólar voltou a cair com a boa recepção aos nomes da equipe econômica.\n\n*Lá fora:* índice do dólar subiu perto de 0,2%; a moeda americana avançou contra o rand sul-africano e o peso chileno.\n\n*Em uma frase:* quinta queda seguida do dólar, de novo pequena.\n\n*Próximo pregão:* segunda-feira, 28/12.\n\n_Mesa de Câmbio_\n_Informação para decisões financeiras._';
const mexe = (F, D) => { D.textos = D.textos.filter(t => t.tipo !== 'fechamento').concat({ id: 'fch-teste', tipo: 'fechamento', titulo: 'Fechamento do câmbio - 21/12', texto: FECHA, criadoEm: '2026-12-21T17:51:00-03:00', publicadoEm: '2026-12-21T17:51:00-03:00' }); };
const casos = [];
for (const T of [[402, 777], [320, 568], [440, 870]]) casos.push(async b => {
  const n = T.join('x'), { p, ctx } = await abrir(b, T, { nome: 'Diego', calmo: 1, hora: '18:05', mexe });
  await R(p, r => r.querySelector('#ler').click()); await p.waitForTimeout(1300);
  const x = await R(p, r => { const q = s => r.querySelector('.fec9 ' + s), t = s => q(s) ? q(s).textContent.trim() : ''; const m = r.querySelector('.mi'), dir = m.getBoundingClientRect().right; return { num: t('.fv9 b'), cor: q('.fv9 b') && q('.fv9 b').className, tam: q('.fv9 b') && parseFloat(getComputedStyle(q('.fv9 b')).fontSize), selo: t('.fv9 em'), pre: t('.fo9'), pl: [...r.querySelectorAll('.pl9>div')].map(e => e.textContent), filme: r.querySelectorAll('.fi9 dt').length, dd: t('.fi9 dt:nth-of-type(2)+dd'), fr: t('.fr9'), sai: [...m.querySelectorAll('.ex9 *')].filter(e => e.getBoundingClientRect().right > dir + 1).length, bt: t('#exe') + '|' + t('#exm') }; });
  ok(/▼\s*0,1%/.test(x.num) && x.cor === 'dn' && x.tam >= 40 && x.selo === 'De lado', n + ': variação grande, com triângulo, cor e selo');
  ok(/Fechou em\s*R\$ 5,649/.test(x.pre) && /Fechamento anterior\s*R\$ 5,\d{3}/.test(x.pre), n + ': fechou em e fechamento anterior lado a lado');
  ok(x.pl.length === 3 && /^PTAX dólarR\$ 5,6568$/.test(x.pl[0]) && /^Ibovespaperto de 166,7 mil\+0,5%$/.test(x.pl[2]), n + ': placar em linhas ' + x.pl.join(' / '));
  ok(x.filme === 4 && /^Dólar foi/.test(x.dd) && /^Quinta queda/.test(x.fr), n + ': filme do dia na linha do tempo, frase em destaque e maiúscula no começo');
  ok(!x.sai && x.bt === 'Enviar|Falar com a Mesa', n + ': nada sai da tela, com Enviar e Falar com a Mesa');
  await R(p, r => { r.querySelector('.mi').scrollTop = 420; }); await p.waitForTimeout(300);
  const y = await R(p, r => { const t = r.querySelector('.mi .tt'), s = getComputedStyle(t), b = t.querySelector('[data-x]').getBoundingClientRect(), z = t.getBoundingClientRect(); return { fundo: s.backgroundImage, nome: t.querySelector('strong').textContent, dentro: b.top >= z.top && b.bottom <= z.bottom + 4 }; });
  ok(/gradient/.test(y.fundo) && y.nome === 'Fechamento do dólar' && y.dentro, n + ': rolando, o X fica numa barra com fundo e nome, sem cobrir o texto');
  ok(!p.erros.length, n + ': sem erro ' + p.erros.join(' | ')); await ctx.close();
});
// áudio de mentira que toca de verdade no relógio da página: play avisa logo e o tempo corre
for (const calmo of [0, 1]) casos.push(async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo });
  await p.evaluate(() => { const P = HTMLMediaElement.prototype, E = new WeakMap(), d = e => E.get(e) || (E.set(e, { on: 0, t: 0, z: 0 }), E.get(e)), t = e => { const s = d(e); return s.t + (s.on ? (Date.now() - s.z) / 1000 : 0); };
    Object.defineProperty(P, 'paused', { get() { return !d(this).on; } }); Object.defineProperty(P, 'currentTime', { get() { return t(this); }, set(v) { const s = d(this); s.t = v; s.z = Date.now(); } });
    P.play = function () { const s = d(this); s.on = 1; s.z = Date.now(); queueMicrotask(() => this.dispatchEvent(new Event('play'))); return Promise.resolve(); }; P.pause = function () { const s = d(this); s.t = t(this); s.on = 0; queueMicrotask(() => this.dispatchEvent(new Event('pause'))); }; });
  const L = r => ({ x: parseFloat(r.querySelector('#vo').style.left) || 0, t: r.querySelector('#v0').textContent, vis: getComputedStyle(r.querySelector('#va')).visibility });
  await R(p, r => r.querySelector('#pl').click()); await p.waitForTimeout(1500); const a = await R(p, L); await p.waitForTimeout(3200); const c = await R(p, L);
  ok(a.vis === 'visible' && c.x > a.x && c.t !== '0:00', 'a nota anda na tela do áudio' + (calmo ? ' (movimento reduzido)' : '') + ': de ' + a.x.toFixed(2) + '% (' + a.t + ') a ' + c.x.toFixed(2) + '% (' + c.t + ')');
  await R(p, r => r.querySelector('#vp').click()); await p.waitForTimeout(400); const d1 = await R(p, L); await p.waitForTimeout(900); const d2 = await R(p, L); ok(d1.x === d2.x, 'em pausa, a nota para'); await ctx.close();
});
(async () => { const b = await chromium.launch(), um = async () => { while (casos.length) try { await casos.shift()(b); } catch (e) { ok(false, e.message.split('\n')[0]); } }; await Promise.all([um(), um(), um()]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Fechamento e nota do áudio: tudo certo'); process.exit(falhas ? 1 : 0); })();
