// 26/12/2026 (Diego aprovou a v30): a Agora nova, o Plano, o menu e a barra das abas montados no app com os dados de verdade.
// Percorre como a pessoa: só acompanha, marca um preço, põe valor e objetivo, muda valor, muda objetivo, começa do zero, volta outro dia.
// Confere o que ficou guardado no aparelho (conta, alerta, perfil), o que a tela diz e que nada fica preso nem cortado.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-agora-v30.js [parte]     FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { abrir, periodo } = require('./agora-nova-cenario.js');
const PASTA = process.env.FOTOS && process.env.FOTOS !== '1' ? process.env.FOTOS : '', SO = process.argv[2];
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const FEITO = { conta: true, alertas: [5.6], foto: 1, nome: 'Diego Cordeiro', calmo: 1 };
const partes = [];
const parte = (nome, f) => partes.push([nome, f]);
// a tela nova mora numa área isolada: estas ajudas olham dentro dela
const ajuda = p => {
  const x = {
    toca: async (sel, txt) => { const r = await p.evaluate(([sel, txt]) => { const r = document.querySelector('#ag5').shadowRoot, e = [...r.querySelectorAll(sel)].filter(e => (!txt || e.textContent.includes(txt)) && e.getClientRects().length)[0]; if (!e) return 0; e.click(); return 1; }, [sel, txt]); if (!r) ok(false, 'achar o botão ' + sel + (txt ? ' "' + txt + '"' : '')); await p.waitForTimeout(420); },
    txt: sel => p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); return e ? (e.getAttribute('aria-label') && !e.children.length ? '' : '') + e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel),
    rot: sel => p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); return e && e.getAttribute('aria-label'); }, sel),
    tudo: () => p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#app').innerText.replace(/\s+/g, ' ')),
    ve: sel => p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > .05 && r.top < innerHeight && r.bottom > 0; }, sel),
    guardado: k => p.evaluate(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, k),
    escreve: async (sel, v) => { await p.evaluate(([s, v]) => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]); await p.waitForTimeout(150); },
    espera: ms => p.waitForTimeout(ms),
    foto: n => PASTA ? (fs.mkdirSync(PASTA, { recursive: true }), p.waitForTimeout(500).then(() => p.screenshot({ path: path.join(PASTA, n + '.png') }))) : null,
    volta: async () => { await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ag5'), null, { timeout: 15000 }); await p.waitForTimeout(900); }
  };
  x.preco = async v => { await x.toca('#dg'); await x.escreve('#gi', v); await x.toca('#dg'); await x.espera(700); await x.toca('#ok'); await x.espera(1500); };
  return x;
};

parte('acompanha: gráfico no cartão, um preço marcado em um passo', async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 }), t = ajuda(p);
  let s = await t.tudo(); ok(/Dólar hoje/.test(s) && (s.match(/Quer um aviso\? Criar alerta/g) || []).length === 1, 'quem só acompanha vê o dólar do dia e um convite só'); ok(!/USD 1\.000|Exemplo/.test(s), 'sem valor de exemplo');
  ok(await t.ve('#seg') || /Semana/.test(s), 'períodos no cartão'); ok(/Olá, Diego/.test(s), 'sem foto aparece "Olá, nome"');
  await t.toca('[data-marca]'); await t.foto('1-marcar'); await t.preco('5,70'); await t.foto('2-marcado');
  const a = await t.guardado('spot-alertas'); ok(a && a.length === 1 && a[0].valor === 5.7 && a[0].dir === 'acima', 'o alerta ficou guardado no app, com o lado certo: ' + JSON.stringify(a));
  s = await t.tudo(); ok(/Meu alerta 5,700/.test(s), 'a tela mostra o aviso marcado'); ok(!((await t.guardado('spot-vencs')) || []).length, 'marcar um preço não inventa uma conta');
  await t.volta(); ok(/5,700/.test(await t.tudo()), 'o aviso continua depois de fechar e abrir'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
});

parte('valor, objetivo e preço em 3 passos', async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 }), t = ajuda(p);
  await p.evaluate(() => { window.__rel = []; const N = window.SpotNativo; window.SpotNativo = Object.assign({}, N || {}, { pedir: (k, v) => { window.__rel.push([k, v]); return Promise.reject(new Error('desconhecido')); } }); });
  await t.toca('#alca'); await t.toca('#so4'); ok(/Passo 1 de 3/.test(await t.tudo()), 'mostra quantos passos faltam'); await t.foto('3-valor');
  await t.toca('[data-v1="10000"]'); await t.espera(500); ok(/Passo 1 de 3/.test(await t.tudo()) && await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, cor = s => getComputedStyle(R.querySelector(s)).backgroundColor; return R.querySelector('#vq3').getAttribute('aria-disabled') === 'true' && cor('#dt0 .n-v b') === 'rgb(47, 107, 168)' && cor('#vq3') !== 'rgb(47, 107, 168)'; }), 'com o valor escolhido, o dia fica aceso como próximo passo e o botão apagado'); await t.toca('#vq3'); ok(/Passo 1 de 3/.test(await t.tudo()), 'e não deixa passar sem ela'); await t.toca('[data-sem]'); await t.toca('#vq3'); await t.espera(500); ok(/Qual é o seu objetivo\?/.test(await t.tudo()), 'com valor e data respondidos, leva ao objetivo'); await t.foto('4-objetivo');
  await t.toca('[data-ob="Vou viajar"]'); await t.espera(500); ok(/Passo 3 de 3/.test(await t.tudo()), 'depois o aviso'); await t.foto('5-aviso');
  await t.preco('5,60'); await t.espera(900); await t.foto('6-pronto');
  const v = (await t.guardado('spot-vencs') || [])[0] || {}, pf = await t.guardado('spot-perfil'), a = await t.guardado('spot-alertas');
  ok(v.valor === 10000 && v.obj === 'viagem' && v.lado === 'paga' && !v.moeda && v.cotAnotada > 5 && v.origem === 'entrada', 'a conta ficou guardada: ' + JSON.stringify(v));
  ok(pf && pf.conta === v.id && pf.objetivo === 'viagem' && pf.lado === 'paga', 'o perfil aponta para ela'); ok(a && a[0] && a[0].valor === 5.6 && a[0].dir === 'abaixo', 'e o alerta também');
  const s = await t.tudo(), hv = await p.evaluate(() => { const e = document.querySelector('#ag5').shadowRoot.querySelector('#hv'); return e.getAttribute('aria-label') || e.textContent; }); ok(/USD 10\.000/.test(s) && /^5[67]\.\d{3}$/.test(hv.trim()), 'o cartão mostra quanto dá hoje: ' + hv);
  const r = await p.evaluate(() => window.__rel.filter(x => x[0] === 'relogio').pop()); ok(r && r[1].valor === 10000 && r[1].lado === 'paga' && r[1].aviso === 5.6 && r[1].moeda === 'USD', 'o relógio recebe a mesma conta: ' + JSON.stringify(r));
  await t.volta(); ok(/USD 10\.000/.test(await t.tudo()), 'continua depois de fechar e abrir'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
});

parte('da entrada direto para a Agora, com o que a pessoa disse', async b => {
  const { p, ctx } = await abrir(b, [402, 777], { calmo: 1, novo: 1, espera: 800 }), t = ajuda(p), clica = async s => { await p.click(s); await t.espera(700); };
  if (await p.$('.e3-abre')) await p.click('.e3-abre', { position: { x: 20, y: 20 } }).catch(() => {}); await p.waitForSelector('.e3-h h1'); await t.espera(900);
  await clica('.e3 [data-lado^="viagem"], .e3 button:has-text("Vou viajar")'); await clica('.e3 button:has-text("10 mil")'); await t.foto('e-aviso');
  for (let i = 0; i < 4 && await p.$('.e3'); i++) { const x = await p.$('.e3 button:has-text("Agora não"), .e3 button:has-text("Ver a Agora"), .e3 button:has-text("Continuar"), .e3 button:has-text("Começar")'); if (x) await x.click(); await t.espera(900); }
  ok(!await p.$('.e3'), 'a entrada sai da frente'); const s = await t.tudo(); await t.foto('e-agora');
  ok(/USD 10\.000/.test(s) && /Viagem/.test(s) && await t.ve('#hoje'), 'a Agora já mostra a viagem de USD 10.000'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
});

parte('mudar valor, objetivo e começar do zero', async b => {
  const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p), conta = async () => (await t.guardado('spot-vencs')).filter(v => !v.fim);
  await t.toca('#hv'); await t.foto('7-mudar'); await t.escreve('#vq0', '25000'); await t.toca('#vq3'); let c = await conta();
  ok(c.length === 1 && c[0].id === 'v1' && c[0].valor === 25000 && c[0].cotAnotada === 5.732 && c[0].data === '2027-03-12', 'mudar o valor mantém a conta, a data e o dólar de quando anotou: ' + JSON.stringify(c));
  await t.toca('#edob'); await t.toca('[data-l="1"]'); await t.toca('[data-ob="Exporto"]'); await t.espera(400); await t.foto('8-objetivo-trocado');
  if (await t.ve('#vq3')) await t.toca('#vq3'); if (await t.ve('#tr1')) await t.toca('#tr1'); await t.espera(400); c = await conta();
  ok(c.length === 1 && c[0].id === 'v1' && c[0].lado === 'recebe' && c[0].obj === 'recebe' && c[0].quem === 'empresa' && c[0].valor === 25000, 'trocar o objetivo mantém valor e data: ' + JSON.stringify(c[0]));
  ok(/receb/i.test(await t.txt('#hf')) && (await t.guardado('spot-perfil')).lado === 'recebe', 'a tela e o perfil passam para o lado de quem recebe: ' + await t.txt('#hf'));
  await t.toca('#hv'); await t.toca('#vqz'); await t.escreve('#vq0', '3000'); ok(await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#vq3').getAttribute('aria-disabled')) === 'true', 'operação nova pede uma data nova'); await t.toca('[data-sem]'); await t.toca('#vq3'); await t.espera(500); await t.toca('[data-l="0"]'); await t.toca('[data-ob="Mando para a família"]'); await t.espera(600);
  const l = await t.guardado('spot-vencs'); ok(l.length === 2 && l[0].fim && !l[1].fim && l[1].valor === 3000 && l[1].obj === 'familia', 'começar do zero guarda a anterior no histórico e abre outra: ' + JSON.stringify(l));
  ok(!((await t.guardado('spot-alertas')) || []).length, 'o aviso da conta antiga para junto'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
});

// 26/12 (Diego testando): vencimento na Agora, só acompanhar no objetivo, rolar sem mexer no alerta, um "Mudar alerta" só, data que não se pula, as duas bandeiras
parte('vencimento no cartão e bandeiras', async b => {
  for (const [n, c, re] of [['viagem', {}, /^Viagem Em 81 dias$/], ['pagar', { obj: 'paga', tipo: 'pagar', data: '2026-12-22' }, /^Contas Em 1 dia$/], ['receber', { lado: 'recebe', obj: 'recebe', tipo: 'receber', data: '2027-01-08' }, /^Trabalho Em 18 dias$/], ['hoje', { data: '2026-12-21' }, /^Viagem Hoje$/], ['sem data', { data: '' }, /^Viagem Pôr a data$/], ['valor enorme', { valor: 9900000 }, /^Viagem Em 81 dias$/]]) for (const T of [[402, 777], [375, 667]]) {
    const { p, ctx } = await abrir(b, T, { conta: c, calmo: 1, espera: 700 }), t = ajuda(p), x = await t.txt('#kt5');
    const cabe = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, B = s => R.querySelector(s).getBoundingClientRect(); const s = R.querySelector('#kt5').lastElementChild.getBoundingClientRect(), n = B('#kt5 b'), v = B('#kt5 svg'); return s.right <= B('#hoje').right - 10 && n.right <= v.left && v.right <= s.left - 6 && s.bottom <= B('#hl').top + 2 && s.top >= B('#hoje').top + 6; });
    ok(re.test(x) && await t.ve('#kt5') && cabe, `${n} ${T[0]}: "${x}" no cartão, sem encostar`);
    if (n === 'sem data') { await t.toca('#kt5 .sd5'); ok(/Para quando\s+Escolher/.test(await t.tudo()), 'tocar em "Pôr a data" abre a escolha da data'); }
    if (n === 'viagem') { const z = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot; return { f: R.querySelectorAll('#fl svg').length, t: R.querySelector('.zc1').innerText }; }); ok(z.f === 2 && /USD\/BRL/.test(z.t) && !/à vista/.test(z.t), 'duas bandeiras e USD/BRL no alto'); }
    await ctx.close();
  }
  const { p, ctx } = await abrir(b, [402, 777], { calmo: 1 }), t = ajuda(p); ok(!await t.ve('#kt5'), 'quem só acompanha não vê data'); await ctx.close();
});

parte('voltar a só acompanhar', async b => {
  const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p);
  await t.toca('#edob'); await t.toca('#soa9'); let s = await t.tudo(); ok(/vai para o seu histórico/.test(s) && /Seu aviso em 5,600 continua/.test(s), 'diz o que acontece com a operação e com o aviso');
  await t.toca('#sa2'); ok((await t.guardado('spot-vencs')).every(v => !v.fim) && /USD 10\.000/.test(await t.tudo()), 'manter não mexe em nada');
  await t.toca('#edob'); await t.toca('#soa9'); await t.toca('#sa1'); await t.espera(500); const v = await t.guardado('spot-vencs'), pf = await t.guardado('spot-perfil'), a = await t.guardado('spot-alertas');
  ok(v.length === 1 && v[0].fim && pf.lado === 'acompanha' && pf.conta === 'nenhuma' && a.length === 1 && a[0].valor === 5.6, 'a operação foi para o histórico, o perfil só acompanha e o aviso ficou');
  for (const q of ['na hora', 'depois de abrir de novo']) { s = await t.tudo(); ok(/Dólar hoje/.test(s) && !/USD 10\.000/.test(s) && /5,600/.test(s), q + ': a tela mostra só o dólar do dia'); if (q === 'na hora') await t.volta(); }
  ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
});

parte('rolar a tela não muda o preço do alerta', async b => {
  const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p), cdp = await ctx.newCDPSession(p);
  const dedo = async (x, y, dy) => { const T = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await T('touchStart', y); for (let i = 1; i <= 10 && dy; i++) { await T('touchMove', y + dy * i / 10); await t.espera(16); } await T('touchEnd'); await t.espera(700); };
  const le = () => p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, g = R.querySelector('#g').getBoundingClientRect(), l = [...R.querySelectorAll('#g text')].filter(e => /^(Alerta )?5,600$/.test(e.textContent)).pop(), r = l && l.getBoundingClientRect(); return { ed: R.querySelector('#fo').classList.contains('edt'), v: R.querySelector('#gr')?.getAttribute('aria-label'), rolagem: R.querySelector('#roda').scrollTop, g: [g.left, g.top, g.width, g.height], y: r && r.top + r.height / 2, x: r && r.left + r.width / 2 }; });
  await t.toca('#obs'); await t.espera(500); ok(await p.evaluate(() => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('button')].filter(e => e.getClientRects().length && /Mudar alerta/.test(e.innerText)).length) === 1, 'com tudo aberto há um "Mudar alerta" só');
  await t.toca('#ga'); await t.espera(700); let a = await le(); ok(a.ed && a.v === '5,600', 'Mudar alerta abre no gráfico grande com o preço atual');
  await dedo(a.g[0] + 120, a.g[1] + 90, 70); let d = await le(); ok(d.ed && d.v === '5,600' && d.rolagem !== a.rolagem, `arrastar fora da linha amarela rola a tela e o preço fica: ${d.v}, rolagem ${a.rolagem} para ${d.rolagem}`);
  await dedo(d.g[0] + 120, d.g[1] + 90, 0); d = await le(); ok(d.v === '5,600', 'tocar no gráfico não faz o preço pular'); ok((await t.guardado('spot-alertas'))[0].valor === 5.6, 'o alerta guardado é o mesmo');
  await dedo(d.g[0] + 120, d.y, -60); const e = await le(); ok(e.ed && +e.v.replace(',', '.') > 5.605 && e.rolagem === d.rolagem, 'arrastar a linha amarela muda o preço, sem rolar a tela: ' + e.v);
  await t.toca('#ec'); await t.espera(700); d = await le(); ok(!d.ed && (await t.guardado('spot-alertas'))[0].valor === 5.6, 'Cancelar deixa o alerta como estava');
  if (d.y) { await dedo(d.x, d.y, -70); ok(!(await le()).ed, 'rolar passando o dedo pela etiqueta do alerta não abre a mudança'); d = await le(); await dedo(d.x, d.y, 0); ok((await le()).ed, 'o toque parado na etiqueta abre'); } else ok(false, 'achar a etiqueta do alerta');
  ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
});

// 26/12 (Diego): "Sim, pode abrir direto na semana"
parte('mercado fechado: o gráfico abre na semana', async b => {
  for (const [n, o, sem] of [['sábado', { dia: '2026-12-26', hora: '10:00' }, true], ['antes das 9h', { dia: '2026-12-22', hora: '07:41' }, true], ['pregão', {}, false]]) {
    const { p, ctx } = await abrir(b, [402, 777], Object.assign({ conta: true, calmo: 1 }, o)), t = ajuda(p), per = () => p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#seg button.on').textContent);
    await t.toca('#irdh'); await t.espera(600); ok(await per() === (sem ? 'Semana' : 'Hoje') && await t.ve('#g svg'), n + ': abre em ' + await per());
    if (sem) { await t.toca('#seg button', 'Hoje'); ok(await per() === 'Hoje' && /9h/.test(await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#g').dataset.aviso)), n + ': quem toca em Hoje vê quando o dólar volta'); await t.toca('#irdh'); ok(await per() === 'Hoje', n + ': a escolha da pessoa fica'); }
    ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
  }
});

// 26/12 (Diego): "Pensei em deixar só dois quadros retangulares", o cartão com o título Acompanhamento e o $pot flutuando e orientando,
// sem a taxa na cabeça onde a tela já mostra a taxa
// 26/12 (Diego): três pontinhos em todo gráfico do dólar, com Compartilhar. O que sai é o que está na tela, sem o alerta nem o valor da pessoa
parte('três pontinhos compartilham o gráfico', async b => {
  const PER = ['Dólar hoje', 'Dólar na semana', 'Dólar no mês', 'Dólar no ano'];
  const manda = async (p, bt) => p.evaluate(async bt => {
    const R = document.querySelector('#ag5').shadowRoot, dorme = ms => new Promise(r => setTimeout(r, ms)), espera = async f => { for (let i = 0; i < 80 && !f(); i++) await dorme(100); return f(); };
    window.__env = null; navigator.canShare = () => true; navigator.share = async o => { window.__env = { t: o.text, n: o.files.length, k: o.files[0].size }; };
    const b = R.querySelector(bt), r = b.getBoundingClientRect(), quem = R.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!b.contains(quem)) return { erro: 'coberto' };
    b.click(); const m = R.querySelector('.m3'); if (!m) return { erro: 'a janelinha não abriu' }; const c = m.getBoundingClientRect(), s = { menu: m.innerText.trim(), dentro: c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight, alvo: Math.min(r.width, r.height), preco: (R.querySelector('#pr').getAttribute('aria-label') || '') };
    m.querySelector('button').click(); s.fechou = !R.querySelector('.m3'); const f = await espera(() => document.querySelector('.pe-seq img')); if (!f) return Object.assign(s, { erro: 'a prévia não abriu' });
    s.tit = document.querySelector('.pe-tit').innerText; await espera(() => { const x = document.querySelector('[data-pe-fmt="feed"]'); return x && !x.disabled; }); s.feed = !document.querySelector('[data-pe-fmt="feed"]').disabled; s.w = f.naturalWidth; s.h = f.naturalHeight;
    document.querySelector('[data-pe-normal]').click(); await espera(() => window.__env); s.env = window.__env; const x = document.querySelector('#folha [data-fechar]') || document.querySelector('[data-fechar]'); if (x) x.click(); await dorme(500); return s; }, bt);
  const bom = (s, i, v) => !s.erro && s.menu === 'Compartilhar' && s.dentro && s.fechou && s.alvo >= 44 && s.tit === 'Enviar' && s.w === 1080 && s.h === 1920 && s.feed && s.env && s.env.n === 1 && s.env.k > 20000 && s.env.t.startsWith(PER[i] + ': R$ ' + v) && !/US\$|5,600|10\.000|undefined|NaN/.test(s.env.t);
  { const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, { preco: 5.63 })), t = ajuda(p); await t.toca('#gr5'); await t.espera(700);
    for (let i = 0; i < 4; i++) { await p.evaluate(i => document.querySelector('#ag5').shadowRoot.querySelectorAll('#seg button')[i].click(), i); await t.espera(500); const s = await manda(p, '#p3g'); ok(bom(s, i, '5,630'), 'folha do gráfico, ' + PER[i] + ': ' + JSON.stringify(s)); }
    await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#p3g').click()); await p.mouse.click(60, 500); await t.espera(200); ok(!await t.ve('.m3'), 'tocar fora fecha a janelinha'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  for (const tam of [[375, 667], [320, 568], [440, 956]]) { const { p, ctx } = await abrir(b, tam, { nome: 'Diego', calmo: 1 }), t = ajuda(p);
    for (const i of [0, 1]) { await periodo(p, i); await t.espera(300); const s = await manda(p, '#p3s'), cabe = await p.evaluate(() => { const q = document.querySelector('#ag5').shadowRoot.querySelector('.so2'), l = [...q.children].map(e => e.getBoundingClientRect()); const v = l.filter(x => x.width); return v.every((x, i) => (i === v.length - 1 || x.height < 26) && (!i || v[i - 1].right <= x.left + 14)); });
      ok(bom(s, i, '5,664') && cabe, 'só acompanha, ' + tam.join('x') + ', ' + PER[i] + (cabe ? ': ' : ', cabeçalho apertado: ') + JSON.stringify(s)); }
    ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], { nome: 'Diego', calmo: 1, dia: '2026-12-26', hora: '11:00' }), t = ajuda(p); await periodo(p, 0); await t.espera(300); ok(!await t.ve('#p3s'), 'mercado fechado, em Hoje não há linha: os pontinhos somem'); await periodo(p, 1); await t.espera(300); ok(await t.ve('#p3s'), 'na semana eles voltam'); await ctx.close(); }
});
// 27/12 (Diego): o áudio da manhã abria o texto do Fechamento, faltava a seta de compartilhar o vídeo e o play do Story estava apagado
parte('ler e ouvir andam juntos e o áudio se compartilha', async b => {
  const EXP = 'Expectativa do dólar', FEC = 'Fechamento do dólar', tit = t => t.txt('.mx .tt strong');
  const abre = async (h, o, tam) => { const { p, ctx } = await abrir(b, tam || [390, 844], Object.assign({}, FEITO, { hora: h }, o)); return { p, ctx, t: ajuda(p) }; };
  { const { p, ctx, t } = await abre('14:25'); await t.toca('#ler'); await t.espera(600); ok(await tit(t) === EXP && await t.ve('.jt') && !await t.ve('#exo'), 'à tarde, Ler abre a Expectativa com o áudio da manhã no alto'); await ctx.close(); }
  { const { p, ctx, t } = await abre('18:20'); await t.toca('#ler'); await t.espera(600); ok(await tit(t) === FEC && !await t.ve('.jt'), 'depois do fechamento, Ler abre o Fechamento, sem o áudio da manhã');
    ok(/^Expectativa do dólar hoje .*7h01/.test(await t.txt('#exo') || ''), 'no pé fica a Expectativa do dia: ' + await t.txt('#exo')); await t.foto('ler-fechamento'); await t.toca('#exo'); await t.espera(600); ok(await tit(t) === EXP && await t.ve('.jt'), 'ela abre com o áudio dela'); await t.toca('[data-v]'); await t.espera(600); ok(await tit(t) === FEC, 'voltar devolve ao Fechamento');
    await t.toca('[data-x]'); await t.espera(700); await t.toca('#pl'); await t.espera(700); ok(await t.ve('#va') && /da manhã/.test(await t.txt('#vn')) && /Ler a expectativa/.test(await t.txt('#vle')), 'Ouvir abre o áudio da manhã'); await t.foto('ouvir'); await t.toca('#vle'); await t.espera(1200); ok(await tit(t) === EXP && await t.ve('.jt'), 'Ler enquanto ouve abre a Expectativa, não o Fechamento'); await t.foto('ler-enquanto-ouve');
    ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { ctx, t } = await abre('18:20', { mexe: (F, D) => { D.audio = Object.assign({}, D.audio, { titulo: 'Áudio do fechamento', em: '2026-12-21T17:58:00-03:00' }); } }); await t.toca('#ler'); await t.espera(600); ok(await tit(t) === FEC && await t.ve('.jt'), 'áudio gravado depois do fechamento anda com o Fechamento'); await ctx.close(); }
  { const { ctx, t } = await abre('14:25', { mexe: (F, D) => { D.textos = D.textos.filter(x => x.tipo !== 'expectativa'); } }); await t.toca('#pl'); await t.espera(700); ok(await t.ve('#va') && !await t.ve('#vle'), 'áudio sem texto do mesmo momento não oferece leitura trocada'); await ctx.close(); }
  for (const tam of [[390, 844], [320, 568], [1194, 834]]) { const { p, ctx, t } = await abre('18:20', {}, tam);
    const s = await p.evaluate(async () => { const R = document.querySelector('#ag5').shadowRoot, L = R.querySelector('#larga'), dorme = ms => new Promise(r => setTimeout(r, ms)), espera = async f => { for (let i = 0; i < 100 && !f(); i++) await dorme(100); return f(); };
      navigator.canShare = () => true; navigator.share = async o => { window.__env = { n: o.files.length, k: o.files[0].size, t: o.files.map(f => f.type).join() }; };
      const o = L && L.shadowRoot && [...L.shadowRoot.querySelectorAll('[data-a="ouvir"]')].filter(e => e.getClientRects().length)[0]; (o || R.querySelector('#pl')).click(); await dorme(900);
      const bt = R.querySelector('#venv'), r = bt.getBoundingClientRect(), quem = R.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!bt.contains(quem)) return { erro: 'coberto' };
      bt.click(); const v = await espera(() => document.querySelector('[data-pe-normal]')); if (!v) return { erro: 'a prévia não abriu' }; const vid = await espera(() => document.querySelector('.folha-vid')); if (!vid) return { erro: 'sem o vídeo' }; const acesos = [...document.querySelectorAll('.pe2 .n-bt.az')].filter(e => e.getClientRects().length).length, dois = [...document.querySelectorAll('.pe2 .n-bt:not(.folha-vid)')].filter(e => e.getClientRects().length).map(e => e.innerText.trim()).join(', '); vid.click(); await espera(() => window.__env); return { alvo: Math.min(r.width, r.height), larga: !!o, acesos, dois, tit: document.querySelector('.pe-tit') && document.querySelector('.pe-tit').innerText, env: window.__env }; });
    ok(!s.erro && s.alvo >= 44 && s.env && s.env.k > 20000 && /video/.test(s.env.t) && s.acesos === 1 && s.dois === 'Enviar só a imagem, Salvar imagem', 'a seta manda o vídeo do áudio, ' + tam.join('x') + ': ' + JSON.stringify(s)); await t.foto('enviar-' + tam[0]); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { p, ctx, t } = await abre('18:20'); const cor = await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ag3-st'; d.innerHTML = '<div class="st-play"><i class="st-play-bt"></i></div><div class="st-play tocando"><i class="st-play-bt"></i></div>'; document.body.appendChild(d); const c = [...d.querySelectorAll('i')].map(e => getComputedStyle(e, ':after')); const r = [c[0].borderLeftColor, c[1].backgroundColor, c[1].boxShadow]; d.remove(); return r; });
    ok(cor.every(c => /243, 246, 251/.test(c)), 'play e pausa do Story claros sobre o azul: ' + cor.join(' | ')); await ctx.close(); }
});
// 27/12 (Diego): "posso colocar mais áudios no dia"; "o app estar preparado para vídeos também"
const VIDEO = { id: '20261205-114001', arquivo: 'videos/20261205-114001.mp4', url: null, titulo: 'É hora de comprar?', em: '2026-12-21T10:40:00-03:00', duracao: '1:40', capa: 'videos/capas/20261205-114001.jpg' };
const TARDE = (F, D) => { const a = Object.assign({}, D.audio, { id: 't2', titulo: 'Áudio da tarde', url: D.audio.url.replace('20261221-085924', '20261222-083151'), duracaoSeg: 74, em: '2026-12-21T14:05:00-03:00' }); D.audios = [D.audio, a]; D.audio = a; };
parte('vários áudios e o vídeo do dia', async b => {
  const abre = async (o, tam) => { const { p, ctx } = await abrir(b, tam || [390, 844], Object.assign({}, FEITO, { hora: '14:25', videos: [VIDEO], mexe: TARDE }, o)); return { p, ctx, t: ajuda(p) }; };
  { const { p, ctx, t } = await abre({}); ok(await t.ve('#vdo') && /10h40.*É hora de comprar/.test(await t.txt('#vdo')), 'o vídeo do dia aparece na Agora: ' + await t.txt('#vdo')); await t.foto('agora');
    await t.toca('#pl'); await t.espera(700); ok(/da tarde/.test(await t.txt('#vn')) && !await t.ve('#vle') && /Áudio da manhã.*9h/.test(await t.txt('#vou')), 'Ouvir abre o mais novo, e o da manhã fica embaixo: ' + await t.txt('#vou')); await t.foto('dois-audios');
    await t.toca('#vou button'); await t.espera(400); ok(/da manhã/.test(await t.txt('#vn')) && /Áudio da tarde/.test(await t.txt('#vou')) && await t.ve('#vle'), 'tocar no da manhã troca o áudio e traz a leitura dele');
    await t.toca('#vx'); await t.espera(600); await t.toca('#gr5'); await t.espera(600); ok(await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelectorAll('.mau').length) === 2, 'os dois áudios estão no gráfico'); await t.foto('grafico'); await t.toca('#alca'); await t.espera(600);
    await t.toca('#vdo'); await t.espera(1200); ok(await p.evaluate(() => { const v = document.querySelector('#folha video'); return !!v && /20261205-114001/.test(v.src) && !!document.querySelector('#folha [data-video-enviar]'); }), 'tocar nele abre o vídeo, com o enviar'); await t.foto('video'); await p.evaluate(() => document.querySelector('#folha [data-fechar]').click()); await t.espera(500);
    await t.toca('#nav button:nth-of-type(2)'); await t.espera(900); const m = await p.evaluate(() => [...document.querySelectorAll('#p-mesa .n-md')].map(e => e.innerText.replace(/\s+/g, ' ').trim())); ok(m.length === 3 && /tarde.*14h05/.test(m[0]) && /É hora.*vídeo do Diego/.test(m[1]) && /manhã/.test(m[2]), 'a Mesa mostra os três, do mais novo ao mais cedo: ' + m.join(' | ')); await t.foto('mesa');
    await p.evaluate(() => document.querySelector('#p-mesa .n-qd').click()); await t.espera(700); for (let i = 0; i < 24; i++) { await p.keyboard.press('ArrowLeft'); await t.espera(320); } const V = []; for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => { const q = document.querySelector('#ag3-st'); return q && [q.querySelector('.st-play h3, .st-audio h3') && q.querySelector('.st-audio h3').innerText, !!q.querySelector('.st-capa')]; }); if (!s) break; if (s[0] && !V.includes(s[0])) { V.push(s[0]); if (s[1]) { await t.foto('story-video'); await p.evaluate(() => document.querySelector('#ag3-st .st-capa').click()); await t.espera(800); ok(await p.evaluate(() => { const v = document.querySelector('#folha video'), r = v && v.getBoundingClientRect(); return !!v && document.querySelector('#folha').contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }), 'a capa do Story abre o vídeo por cima'); await p.evaluate(() => document.querySelector('#folha [data-fechar]').click()); await t.espera(400); } } await p.mouse.click(350, 330); await t.espera(200); }
    ok(V.join() === 'Áudio da tarde,É hora de comprar?,Áudio da manhã', 'os Stories passam pelos três: ' + V.join(' | ')); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { ctx, t } = await abre({ videos: [Object.assign({}, VIDEO, { em: '2026-12-05T11:40:01-03:00' })], mexe: null }); ok(!await t.ve('#vdo') && !await t.ve('#vou'), 'vídeo de outro dia não fica na Agora, e um áudio só não abre lista'); await ctx.close(); }
  for (const tam of [[320, 568], [375, 667], [390, 844], [440, 956]]) { const { p, ctx, t } = await abre({ analise: 'O Fed disse que não tem pressa para cortar os juros nos EUA. O dólar ganhou força no mundo todo e aqui subiu junto. Pagar USD 10 mil ficou uns R$ 180 mais caro que ontem.' }, tam);
    const s = await p.evaluate(() => { const q = x => document.querySelector('#ag5').shadowRoot.querySelector(x).getBoundingClientRect(), v = q('#vdo'), m = q('#mot'), d = q('.rod5 .inf9'); return { v: [v.top, v.bottom].map(Math.round), m: Math.round(m.bottom), d: Math.round(d.top) }; }); ok(tam[1] < 700 ? !await t.ve('#vdo') : s.m <= s.v[0] && s.v[1] <= s.d - 4, 'com o motivo longo o vídeo cabe (ou, na tela muito baixa, fica só nos Stories), ' + tam.join('x') + ': ' + JSON.stringify(s)); ok(await p.evaluate(() => { const q = x => document.querySelector('#ag5').shadowRoot.querySelector(x), r = document.createRange(); r.selectNodeContents(q('#pqh')); const x = q('#prx').getBoundingClientRect(); return r.getBoundingClientRect().right <= q('#duo').getBoundingClientRect().left && (!x.height || x.bottom <= q('.rod5 .inf9').getBoundingClientRect().top); }), 'e o título e a linha de baixo ficam livres'); await t.foto('longo-' + tam[0]);
    await t.toca('#pl'); await t.espera(700); const a = await p.evaluate(() => { const q = x => document.querySelector('#ag5').shadowRoot.querySelector(x).getBoundingClientRect(); return [q('.vq').top - q('.vt0').bottom, innerHeight - q('#vou').bottom].map(Math.round); }); ok(a[0] >= 0 && a[1] >= 8, 'e os dois áudios cabem na tela do áudio: ' + a.join(' e ')); await t.foto('audio-' + tam[0]); await ctx.close(); }
  { const { p, ctx, t } = await abre({}, [1194, 834]); const L = f => p.evaluate(`(() => { const T = document.querySelector('#ag5').shadowRoot.querySelector('#larga').shadowRoot; return ${f}; })()`); ok(/É hora de comprar/.test(await L("(T.querySelector('.vd9')||{}).innerText")), 'no iPad o vídeo também aparece na Agora'); await t.foto('ipad');
    await L("T.querySelector('[data-v=\"1\"]').click()"); await t.espera(700); const n = await L("[...T.querySelectorAll('.li .fl')].map(e => e.innerText).filter(x => /do Diego/.test(x)).length"); ok(n === 3, 'e na lista da Mesa: ' + n); await L("[...T.querySelectorAll('.li .fl')].filter(e => /Vídeo do Diego/.test(e.innerText))[0].click()"); await t.espera(400); await t.foto('ipad-mesa'); await L("T.querySelector('[data-m]').click()"); await t.espera(900); ok(await p.evaluate(() => !!document.querySelector('#folha video')), 'Ver o vídeo abre no iPad'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
});
parte('dois quadros no pé, Acompanhamento e o $pot que orienta', async b => {
  const R = "const R = document.querySelector('#ag5').shadowRoot, q = s => R.querySelector(s);", ev = (p, x) => p.evaluate(`(() => { ${R} return ${x}; })()`);
  for (const [n, o, re, cor] of [['de lado', { preco: 5.67 }, /0,05%/, ''], ['em baixa', { preco: 5.63 }, /▼ −0,65%/, 'dn'], ['em alta', { preco: 5.7 }, /▲ \+?0,58%/, 'up'], ['fechado', { hora: '18:20' }, /−0,21%/, '']]) {
    const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, o)), t = ajuda(p), s = await t.txt('#vr');
    ok(re.test(s) && (!cor || await ev(p, `q('#vr').classList.contains('${cor}')`)) && await t.ve('#vr') && !await t.ve('#dq1'), n + ': a variação ao lado da taxa, na cor certa: ' + s);
    ok(await t.txt('#kq5') === 'Já tem uma parte? Anotar Meu alerta 5,600 Mudar' && await t.ve('#kq5 .a') && await t.txt('#kt5') === 'Viagem Em 81 dias', n + ': os dois quadros e o objetivo com os dias: ' + await t.txt('#kq5'));
    ok(!/^\s*(O )?dólar (está )?(de lado|em alta|em queda|fechou em)/i.test(await t.txt('#mot')) && (await t.txt('#mot')).length > 8, n + ': "Por que mexeu?" não repete o estado: ' + await t.txt('#mot')); await ctx.close();
  }
  { const { p, ctx } = await abrir(b, [390, 844], FEITO), t = ajuda(p);
    ok(!await t.ve('#fl2'), 'a folha fica guardada'); await t.toca('#gr5'); const tapa = () => ev(p, "(k => { const e = R.elementFromPoint(k.left + 60, k.top + k.height / 2); return !!e && !!e.closest('#fl2'); })(q('#kq5').getBoundingClientRect())"); for (let i = 0; i < 30 && !await tapa(); i++) await t.espera(100); ok(await t.ve('#g svg') && await t.ve('#seg') && await tapa(), 'o quadro do dólar abre o gráfico e os fatos'); await t.toca('#alca'); await t.espera(500); ok(await t.ve('#kq5') && !await t.ve('#fl2'), 'a alça volta para a tela');
    await t.toca('#kq5 .a'); await t.espera(400); ok(/Me avise quando o dólar chegar a 5,600/.test(await t.tudo()) && /Criar outro alerta/.test(await t.tudo()), 'Meu alerta abre a lista, com Criar outro'); await t.toca('#mdal'); await t.espera(400); ok(/Mudar meu preço/.test(await t.tudo()), 'Mudar abre a mudança do preço'); await t.toca('[data-x]'); await t.espera(600);
    await t.toca('.zr'); await t.espera(600); let s = await t.tudo(); ok(/Meu acompanhamento/.test(s) && /Menor desde o início/.test(s) && /Iniciou em 5,732/.test(s), 'a linha de baixo do cartão abre o seu acompanhamento completo'); await t.toca('#obs'); await t.espera(600); ok(await t.ve('#kq5') && !await t.ve('#fl2'), 'recolher volta para a tela');
    ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], { nome: 'Diego', calmo: 1 }), t = ajuda(p); ok(await t.txt('#kq5') === 'Vai precisar de dólar? Ver quanto dá Quer um aviso? Criar alerta' && !await t.ve('#kt5') && /De lado/.test(await t.txt('#sot')), 'só acompanha: convida a pôr um valor e a criar o alerta, sem repetir o gráfico'); await t.toca('#kq5 [data-i="cv5"]'); await t.espera(400); ok(/Passo 1 de 3/.test(await t.tudo()), 'Ver quanto dá começa os 3 passos'); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, { alertas: [5.67], ls: { 'spot-alertas': JSON.stringify([{ valor: 5.67, dir: 'abaixo', criadoEm: 0 }]) } })), t = ajuda(p); await t.espera(1500); const s1 = await t.txt('#kq5 .a'); ok(/Chegou/.test(s1), 'o quadro diz que chegou'); { await t.toca('#kq5 .a'); await t.espera(500); ok(await t.ve('.zam') && /Falar com a Mesa/.test(await t.txt('.zam')) && /Bateu 5,670/.test(await t.txt('#obl')), 'alerta que chegou leva a Falar com a Mesa'); } await ctx.close(); }
  // 27/12 (Diego): os dois valores juntos, inteiros em qualquer iPhone; e a borda clara uma vez na entrada do dia e uma depois das 17h
  for (const W of [320, 375, 402]) for (const v of [8000, 125340, 1250000]) { const { p, ctx } = await abrir(b, [W, 777], { nome: 'Diego', calmo: 1, conta: { rotulo: 'Viagem internacional', lado: 'paga', valor: v, moeda: 'USD', data: '2027-03-12' }, alertas: [5.565] });
    const x = await ev(p, "(() => { const cabe = b => { const r = b.getBoundingClientRect(); return b.scrollWidth <= b.clientWidth + 1 && r.right <= innerWidth && [...b.querySelectorAll('span,b,small')].every(z => { const k = z.getBoundingClientRect(); return k.right <= r.right - 6 && k.left >= r.left + 6; }); }, e = q('#kq5 .a'); return { t: e.innerText.replace(/\\s+/g, ' '), cabe: cabe(e), tam: Math.min(...[...e.querySelectorAll('span,b,small')].map(z => parseFloat(getComputedStyle(z).fontSize))), a: cabe(q('#kq5 button')) }; })()");
    ok(x.cabe && x.a && x.tam >= 12 && /5,565/.test(x.t), 'Meu alerta em ' + W + ' com USD ' + v + ': ' + x.t + ' (letra ' + x.tam + (x.cabe ? '' : ', cortado') + (x.a ? '' : ', o outro quadro cortado') + ')'); await ctx.close(); }
  for (const [hora, q] of [['14:25', 'm'], ['18:05', 'm']]) { const { p, ctx } = await abrir(b, [402, 777], Object.assign({}, FEITO, { calmo: 1, hora })), t = ajuda(p), aceso = () => p.waitForFunction(() => document.querySelector('#ag5').shadowRoot.querySelector('#mais5 b').classList.contains('conv9'), null, { timeout: 7000 }).then(() => 1, () => 0);
    ok(await aceso() && (await t.guardado('spot-ag5-luz-mesa')).v === q && !await ev(p, "q('#duo').classList.contains('conv9')"), hora + ': a borda clara passa no botão da Mesa, sozinha (29/12, Diego)'); await t.espera(3400); ok(!await ev(p, "q('#mais5 b').classList.contains('conv9')"), hora + ': e some');
    await t.toca('#nav button'); ok(!await aceso(), hora + ': não repete no mesmo dia'); await ctx.close(); }
  // 27/12 (Diego): marcou o alerta sem ter valor, o $pot convida uma vez, leve; quem não quis não vê de novo
  { const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 }), t = ajuda(p), fala = () => ev(p, "q('#fala').classList.contains('on') && q('#fala').textContent"), marca = async v => { const lista = await t.ve('#kq5 .a'); await t.toca(lista ? '#kq5 .a' : '#kq5 [data-i="dq2"]'); await t.espera(500); if (lista) { await t.toca('#mdal'); await t.espera(500); } await t.preco(v); await t.espera(1600); };
    await marca('5,60'); const f = await fala(); ok(/Marquei 5,600\. Toque em Ver quanto dá/.test(f) && await ev(p, "q('#kq5 [data-i=cv5]').classList.contains('conv9')") && !await ev(p, "!!q('.mx .mi')"), 'alerta sem valor: convite leve, com a borda no quadro certo: ' + f);
    await marca('5,59'); ok(!/Marquei/.test(await fala() || ''), 'quem não quis não vê o convite de novo'); if (await t.ve('.mx [data-x]')) await t.toca('.mx [data-x]'); await t.espera(500); await t.toca('#kq5 [data-i="cv5"]'); for (let i = 0; i < 30 && !/Passo \d de 3|Quanto você quer acompanhar/.test(await t.tudo()); i++) await t.espera(100); ok(/Passo 2 de 3/.test(await t.tudo()) || /Quanto você quer acompanhar/.test(await t.tudo()), 'e Ver quanto dá continua ali: ' + (await t.tudo()).slice(0, 160)); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [402, 777], Object.assign({}, FEITO, { alertas: [] })), t = ajuda(p); await t.toca('#kq5 [data-i="dq2"]'); await t.espera(500); await t.preco('5,60'); await t.espera(1600); ok(!/Marquei/.test(await ev(p, "q('#fala').textContent")), 'quem já tem valor não recebe o convite'); await ctx.close(); }
  // o $pot: mexe, orienta uma vez por abertura, não repete no dia e nunca cobre a taxa
  { const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, { calmo: 0 })), t = ajuda(p), /* 29/12: a vida dele saiu do laço de estilo e foi para lib/spot-vida.js; aqui se mede o movimento de verdade, parado na tela por 9 s */
      mov = await p.evaluate(async () => { const g = [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#sp svg.vida g[transform]')], v = g.map(() => new Set()); for (let i = 0; i < 180; i++) { g.forEach((e, k) => v[k].add(e.getAttribute('transform'))); await new Promise(f => setTimeout(f, 50)); } return v.map(x => x.size); }), an = mov.filter(n => n > 5).length;
    ok(an >= 3, '$pot mexe o corpo, o rosto e os olhos sozinho: ' + mov); ok(!await ev(p, "!!q('#sp .spot-antena-cot, #sp .spot-placar')"), 'na Agora ele não mostra a taxa na cabeça nem a variação no olho');
    await p.waitForFunction(() => document.querySelector('#ag5').shadowRoot.querySelector('#fala').classList.contains('on'), null, { timeout: 12000 }).catch(() => 0); await t.espera(500); const f = await ev(p, "q('#fala').classList.contains('on') && q('#fala').textContent"); ok(f && f.length < 75, 'ele orienta sozinho, em uma frase curta: ' + f);
    const B = await ev(p, "[q('#fala'), q('.zc2')].map(e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; })"); ok(B[0][1] <= B[1][0] + 1 && B[0][0] >= 0, 'o balão não cobre a taxa nem sai da tela: ' + B.join(' | ')); const d = await t.guardado('spot-ag5-dica'); ok(d && d.v.length === 1, 'fica anotado para não repetir hoje');
    for (const i of [2, 4]) { await t.toca(`#nav button:nth-of-type(${i})`); await t.espera(2500); const x = await p.evaluate(() => { const e = document.querySelector('.sw .spot-antena-cot text'); return e && [e.textContent, e.getBoundingClientRect().height]; }); ok(x && /^\d,\d{3}$/.test(x[0]) && x[1] >= 11, (i === 2 ? 'Notícias' : 'Agenda') + ': o $pot leva a taxa na cabeça, em tamanho de ler: ' + x); }
    await t.toca('#nav button:nth-of-type(5)'); ok(/^\d,\d{3}$/.test(await ev(p, "q('#sp3 .spot-antena-cot text').textContent")), 'Plano: o $pot também leva a taxa'); await t.toca('#sp3'); await t.espera(1200); ok(await t.ve('#g svg'), 'e tocar nele abre o gráfico'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], FEITO); ok(await ev(p, "getComputedStyle(q('#sp svg')).animationName") === 'none', 'quem pediu menos movimento vê o $pot parado'); await ctx.close(); }
});

parte('todos os objetivos que o app já guardou têm nome na tela nova', async b => {
  const CASOS = [['viagem', 'paga', 'pessoa'], ['paga', 'paga', 'pessoa'], ['recebe', 'recebe', 'pessoa'], ['familia', 'paga', 'pessoa'], ['familia', 'recebe', 'pessoa'], ['investe', 'paga', 'pessoa'], ['investe', 'recebe', 'pessoa'], ['estudo', 'paga', 'pessoa'], ['mudanca', 'paga', 'pessoa'], ['imovel', 'paga', 'pessoa'], ['imovel', 'recebe', 'pessoa'], ['paga', 'paga', 'empresa'], ['recebe', 'recebe', 'empresa'], ['empresa', 'paga', 'empresa'], ['empresa', 'recebe', 'empresa']];
  for (const [obj, lado, quem] of CASOS) {
    const { p, ctx } = await abrir(b, [402, 777], { conta: { obj, lado, quem, tipo: obj === 'viagem' ? 'viagem' : lado === 'recebe' ? 'receber' : 'pagar' }, calmo: 1, espera: 500 }), t = ajuda(p);
    const n = await t.txt('#obj9'), f = await t.txt('#hf'); await t.toca('#nav button:nth-of-type(5)'); await t.toca('[data-ab="ck"]'); const pl = await t.txt('#plano');
    ok(n && n.length > 3 && (lado === 'recebe') === /receb/i.test(f) && /Toque num objeto para resolver/.test(pl) && /(Conferir|Preencher|Dividir|Comparar|Fazer a conta|Marcar preço|Confirmar|Guardar|Definir|Escolher|Separar)/.test(pl) && !p.erros.length, `${quem} ${obj} ${lado}: "${n}" · ${f}` + p.erros.join('|')); await ctx.close();
  }
});

parte('abas, menu, notícias e leitura', async b => {
  const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p), aba = () => p.evaluate(() => [...document.querySelectorAll('.pane')].filter(e => !e.hidden && e.getClientRects().length).map(e => e.id).join());
  for (const [i, id] of [[2, 'p-mesa'], [4, 'p-vem']]) { await t.toca(`#nav button:nth-of-type(${i})`); const por = await p.evaluate(() => { const e = document.elementFromPoint(200, 400); return !!(e && e.closest('.pane')); }); ok((await aba()).includes(id) && por, 'a barra nova abre ' + id + ' e os toques chegam nela'); }
  await t.toca('#nav button:nth-of-type(5)'); ok(/dias até a viagem/.test(await t.txt('#plano')), 'Plano conta os dias'); await t.toca('#nav button:nth-of-type(1)');
  ok(await p.evaluate(() => document.querySelector('.popup').inert === true), 'a tela antiga por baixo não recebe foco');
  await t.toca('#mais5'); await t.toca('[data-k="ct"]', 'Cotações'); await t.espera(700); ok(await p.evaluate(() => document.querySelector('#ag5').hidden && !!document.elementFromPoint(200, 300).closest('.pane')), 'Cotações de referência abre inteira'); await t.foto('9-consulta');
  await p.evaluate(() => { const v = document.querySelector('#p-consulta [data-sub-volta]'); if (v) v.click(); }); await t.espera(600); ok(await p.evaluate(() => !document.querySelector('#ag5').hidden), 'e volta para a Agora');
  await t.toca('#pq'); await t.espera(700); ok(await p.evaluate(() => !!document.getElementById('ag3-st')), 'tocar no "Por que mexeu?" abre as notícias em sequência');
  await p.keyboard.press('Escape'); await t.espera(500); if (await p.evaluate(() => !!document.getElementById('ag3-st'))) { await p.evaluate(() => { const x = document.querySelector('#ag3-st [aria-label*="echar"]'); if (x) x.click(); }); await t.espera(500); } ok(await p.evaluate(() => !document.getElementById('ag3-st')), 'e fecha');
  await t.toca('#ler'); await t.espera(400); const s = await t.tudo(); ok(/Expectativa do dólar/.test(s) && /Boletim Focus/.test(s) && /Ouvir enquanto lê/.test(s), 'Ler abre a leitura inteira, com o áudio junto'); ok(!/[*_]{1}\w|US\$/.test(s), 'sem marca de formatação nem "US$"');
  ok(!/feche o câmbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d/i.test(s), 'sem produto, prazo ou "feche o câmbio"'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
});

// 27/12 (Diego): o alerta marcado no gráfico nos quatro períodos, no mesmo pontilhado fino do "antes"; longe da faixa, só a seta na borda
parte('alerta marcado no gráfico', async b => {
  const le = p => p.evaluate(() => { const g = document.querySelector('#ag5').shadowRoot.querySelector('#sog'), G = g.getBoundingClientRect(), l = g.querySelector('[data-al=linha]'), f = g.querySelector('[data-al=borda]'), base = [...g.querySelectorAll('path[stroke-dasharray]')].find(e => e !== l), c = [...g.querySelectorAll('text')].map(e => [e.textContent, e.getBoundingClientRect()]), tr = [];
    for (let i = 0; i < c.length; i++) { const A = c[i][1]; if (A.left < G.left - 1 || A.right > G.right + 1) tr.push('fora: ' + c[i][0]); for (let j = i + 1; j < c.length; j++) { const B = c[j][1]; if (A.left < B.right && B.left < A.right && A.top + 3 < B.bottom - 3 && B.top + 3 < A.bottom - 3) tr.push(c[i][0] + ' x ' + c[j][0]); } }
    return { linha: !!l, borda: !!f, igual: !l || !base || l.getAttribute('stroke-dasharray') === base.getAttribute('stroke-dasharray') && l.getAttribute('stroke-width') === base.getAttribute('stroke-width'), amarelo: (l || (f && f.querySelector('path')) || g).outerHTML.includes('#EFC55E'), t: c.map(x => x[0]).join('|'), tr }; });
  for (const T of [[402, 777], [375, 667], [320, 568]]) for (const [v, q] of [[5.655, ['linha', 'linha']], [5.672, ['linha', 'linha']], [5.45, ['borda', 'borda']], [5.95, ['borda', 'borda']]]) {
    const { p, ctx } = await abrir(b, T, { nome: 'Diego', calmo: 1, alertas: [v] }), t = ajuda(p), n = T.join('x') + ' ' + v;
    for (const k of [0, 1, 2, 3]) { await periodo(p, k); await t.espera(200); const r = await le(p); ok(r.linha !== r.borda && (k > 1 || r[q[k]]) && r.amarelo && r.igual, n + ' período ' + k + ': alerta marcado (' + (r.linha ? 'linha' : r.borda ? 'seta' : 'nada') + ')'); ok(r.borda === /alerta/.test(r.t) && await t.txt('#kq5 .a') === 'Meu alerta ' + v.toFixed(3).replace('.', ',') + ' Mudar' && !r.tr.length, n + ' período ' + k + ': textos sem se encostar ' + r.tr.join('; ')); }
    ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
  }
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 }), r = await le(p); ok(!r.linha && !r.borda, 'sem alerta, nada amarelo no gráfico'); await ctx.close();
  for (const [v, q] of [[5.655, 'M'], [5.4, 'borda']]) { const { p, ctx } = await abrir(b, [1280, 800], { nome: 'Diego', calmo: 1, alertas: [v] }), s = await p.evaluate(() => { const tem = r => [...r.querySelectorAll('.gg'), ...[...r.querySelectorAll('*')].filter(e => e.shadowRoot).flatMap(e => tem(e.shadowRoot))], g = tem(document).find(e => e.getClientRects().length); return g ? g.innerHTML : ''; }); ok(s.includes('#EFC55E') && s.includes(v.toFixed(3).replace('.', ',')) && s.includes('data-al="borda"') === (q === 'borda'), 'computador com alerta em ' + v); await ctx.close(); }
});
parte('manhã, fechado, fim de semana e alerta batido', async b => {
  for (const [n, o, re, nao] of [['7h41', { dia: '2026-12-22', hora: '07:41', conta: true }, /No fechamento.*Fechou ontem às 17h.*−0,42%.*Ler.*Ouvir/, /Atualizado/], ['sábado', { dia: '2026-12-26', hora: '10:00', conta: true }, /Fechou segunda às 17h.*Segunda O dólar volta a abrir às 9h/, /Atualizado/], ['18h20', { hora: '18:20', conta: true }, /No fechamento/, /xxx/]]) {
    const { p, ctx } = await abrir(b, [402, 777], Object.assign({ foto: 1, calmo: 1 }, o)), t = ajuda(p), s = await t.tudo(), v = (await t.txt('#vr') || '');
    ok(re.test(s.replace(/▼ ?/g, '')) && !nao.test(s), n + ': ' + s.slice(0, 260)); await t.foto('10-' + n); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close();
  }
});

parte('nada cortado nem sobreposto nos iPhones', async b => {
  const LONGO = 'O Fed disse que não tem pressa para cortar os juros nos EUA. O dólar ganhou força no mundo todo e aqui subiu junto. Pagar USD 10 mil ficou uns R$ 180 mais caro que ontem à tarde.';
  for (const T of [[402, 777], [402, 758], [390, 844], [375, 728], [375, 667], [420, 912], [440, 956]]) for (const [n, o] of [['só acompanha', {}], ['tudo marcado', FEITO], ['texto longo', Object.assign({}, FEITO, { analise: LONGO })], ['sábado', Object.assign({}, FEITO, { dia: '2026-12-26', hora: '10:00' })], ['valor grande', { conta: { valor: 1250000, obj: 'paga', quem: 'empresa', tipo: 'pagar' }, alertas: [5.6] }]]) {
    const { p, ctx } = await abrir(b, T, Object.assign({ calmo: 1, espera: 700 }, o));
    const r = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, q = s => R.querySelector(s), B = s => q(s).getBoundingClientRect(), out = [];
      const nav = B('#nav'), fl = B('.rod5 .inf9'), px = B('#prx'), mt = B('#mot'), av = nav.bottom <= innerHeight + 1; if (!av) out.push('barra fora'); const f = px.height ? px : mt; if (f.bottom > fl.top + 2) out.push('texto em cima do aviso ' + Math.round(f.bottom - fl.top));
      [...R.querySelectorAll('.zt *,.zq *,#ob *,nav *')].forEach(e => { if (!e.children.length && !e.closest('#dt9,#edob') && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden') { const b = e.getBoundingClientRect(); if (b.right > innerWidth + 1 || b.left < -1) out.push('fora: ' + e.textContent.slice(0, 20)); } });
      const pares = [['#tm', '#sp'], ['#vr', '#sp'], ['#kt5 b', '#kt5 span'], ['#sov', '#kq5'], ['#pqh', '#duo']]; pares.forEach(([a, b]) => { const A = q(a) && q(a).getClientRects().length && B(a), C = q(b) && q(b).getClientRects().length && B(b); if (A && C && A.width && C.width && A.right > C.left + 1 && A.left < C.right && A.bottom > C.top + 6 && A.top < C.bottom - 6) out.push(a + ' encosta em ' + b); });
      // 29/12 (Diego): os dois quadros, lado a lado, logo abaixo do gráfico e acima do "Por que mexeu?", em todo iPhone, sem nada cortado
      const K = [...R.querySelectorAll('#kq5 button')], [d1, d2] = K.map(e => e.getBoundingClientRect()); if (K.length !== 2 || d1.top !== d2.top || d1.height !== d2.height || d1.right > d2.left || d1.left < 0 || d2.right > innerWidth || d1.bottom > B('#pqh').top || d1.height < 44) out.push('os dois quadros fora do lugar');
      [...R.querySelectorAll('#kq5 span,#kq5 b,#kq5 small')].forEach(e => { if (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > e.parentNode.getBoundingClientRect().right - 6) out.push('texto cortado no quadro: ' + e.textContent); });
      if (q('#kt5').getClientRects().length && B('#kt5').bottom > B('.zob').top + 3) out.push('o nome do objetivo encosta em outro texto');
      const fr = q('#hf .fr'); if (fr && fr.getClientRects().length && fr.getBoundingClientRect().right > B('#hoje').right - 12) out.push('a frase do cartão sai dele');
      return out; });
    ok(!r.length && !p.erros.length, T.join('x') + ' ' + n + (r.length ? ': ' + r.slice(0, 4).join('; ') : '') + p.erros.join('|')); await ctx.close();
  }
});

(async () => {
  const b = await chromium.launch(), fila = partes.filter(x => !SO || (SO === '@caminhos' ? !/^(todos os objetivos|nada cortado)/.test(x[0]) : x[0].includes(SO)));
  const um = async () => { while (fila.length) { const [n, f] = fila.shift(); try { await f(b); } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); } } };
  await Promise.all([um(), um()]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Agora nova: tudo certo'); process.exit(falhas ? 1 : 0);
})();
