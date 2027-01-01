// 26/12/2026 (Diego aprovou a v30): a Agora, o Plano, a Mesa e a barra das abas montados no app com os dados de verdade.
// Percorre como a pessoa: só acompanha, marca um preço, põe objetivo e valor, muda valor, muda objetivo, começa do zero, volta outro dia.
// Confere o que ficou guardado no aparelho (conta, alerta, perfil), o que a tela diz e que nada fica preso, ilegível nem cortado.
// 31/12: refeito para o layout claro, que o Diego aprovou para o app inteiro (e aprovou refazer os testes um a um, com a mesma exigência). No celular
// tudo é tocado com o dedo, no meio do botão: botão coberto por outro reprova, e a cada toque as letras da tela são medidas contra o fundo.
// 01/01/2027: iPad, computador e iPhone Duo também no layout novo; as partes deles exigem o mesmo do celular.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-agora-v30.js [parte]     FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { abrir, periodo, aba } = require('./agora-nova-cenario.js');
const PASTA = process.env.FOTOS && process.env.FOTOS !== '1' ? process.env.FOTOS : '', SO = process.argv[2];
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const FEITO = { conta: true, alertas: [5.6], foto: 1, nome: 'Diego Cordeiro', calmo: 1 };
const partes = [];
const parte = (nome, f) => partes.push([nome, f]);
// letras contra o fundo: 3 é o mínimo para se ler; quem está sobre foto ou degradê fica com os testes de cor
const apagadas = p => p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, m = R.querySelector('.mx .mi'), out = [], n = c => (c.match(/[\d.]+/g) || []).map(Number), L = ([r, g, b]) => { const f = x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  for (const e of (m || R.querySelector('#cl')).querySelectorAll('*')) { if (e.closest('svg,[aria-disabled=true],:disabled') || ![...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()) || !e.getClientRects().length) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity < .3) continue;
    let q = e, f = null; while (q && q.nodeType === 1) { const c = getComputedStyle(q), k = n(c.backgroundColor); if (c.backgroundImage !== 'none') { f = null; break; } if (k.length === 3) { f = k; break; } if (k[3] > 0) { f = null; break; } if (q === (m || R.querySelector('#cl'))) break; q = q.parentNode; }
    if (!f) continue; const a = L(n(s.color)), b = L(f), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (r < 3) out.push(e.textContent.trim().slice(0, 18) + ' ' + r.toFixed(1)); }
  return out; });
// a tela mora numa área isolada: estas ajudas olham dentro dela
const ajuda = p => {
  const x = {
    toca: async (sel, txt, ms) => {
      // máquina lenta: espera o botão assentar (a folha pode estar subindo), até 3 s; quem continua coberto reprova e diz por quê
      let r; for (let i = 0; i < 30; i++) { r = await p.evaluate(([sel, txt]) => { const R = document.querySelector('#ag5').shadowRoot, e = [...R.querySelectorAll(sel)].filter(e => (!txt || e.textContent.includes(txt)) && e.getClientRects().length)[0]; if (!e) return { n: 1 }; if (e.closest('.mx,#cl')) e.scrollIntoView({ block: 'nearest' }); const k = e.getBoundingClientRect(), X = k.left + k.width / 2, Y = k.top + k.height / 2, a = R.elementFromPoint(X, Y), d = document.elementFromPoint(X, Y); return { X, Y, livre: !!a && (e === a || e.contains(a) || a.contains(e) && a.matches('button,label')), por: Math.round(X) + ',' + Math.round(Y) + ' ' + (a ? a.tagName + '#' + a.id + '.' + a.className : 'nada') + ' / ' + (d ? d.tagName + '.' + d.className : 'nada') }; }, [sel, txt]); if (!r.n && r.livre) break; await p.waitForTimeout(100); }
      if (r.n || !r.livre) ok(false, (r.n ? 'achar o botão ' : 'o dedo alcança ') + sel + (txt ? ' "' + txt + '"' : '') + (r.por ? ' (' + r.por + ')' : '')); else await p.touchscreen.tap(r.X, r.Y); await p.waitForTimeout(ms || 650);
      const f = await apagadas(p); if (f.length) ok(false, 'letras que se leem depois de tocar em ' + sel + ': ' + f.slice(0, 5).join(' | ')); },
    txt: sel => p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel),
    folha: () => x.txt('.mx .mi').then(s => s || ''), agora: () => x.txt('#cl').then(s => s || ''),
    ve: sel => p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > .05 && r.top < innerHeight && r.bottom > 0; }, sel),
    guardado: k => p.evaluate(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, k),
    escreve: async (sel, v) => { await p.evaluate(([s, v]) => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, v]); await p.waitForTimeout(150); },
    espera: ms => p.waitForTimeout(ms),
    foto: n => PASTA ? (fs.mkdirSync(PASTA, { recursive: true }), p.waitForTimeout(500).then(() => p.screenshot({ path: path.join(PASTA, n + '.png') }))) : null,
    volta: async () => { await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ag5'), null, { timeout: 15000 }); await p.waitForTimeout(900); },
    fecha: async () => { if (await x.ve('.mx [data-x]')) await x.toca('.mx [data-x]', '', 500); for (let i = 0; i < 30 && await x.ve('.mx .mi'); i++) await p.waitForTimeout(100); if (await x.ve('.mx .mi')) ok(false, 'a folha fecha no X'); },
    limpo: async n => { ok(!p.erros.length, n + 'sem erro: ' + p.erros.join('|')); }
  };
  x.preco = async v => { await x.toca('#dg'); await x.escreve('#gi', v); await x.toca('#dg'); await x.espera(500); await x.toca('#ok', '', 900); if (await x.ve('#svc')) { ok(/^Alerta (mudado|marcado)/.test(await x.folha()), 'a mesma folha confirma o preço, sem sumir'); await x.toca('#svc', '', 900); } else await x.espera(800); };
  return x;
};
const ACOMP = 'Qual é o seu objetivo? Contar Alerta de preço Criar alerta';

parte('acompanha: um convite de cada, um preço marcado em um passo', async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 }), t = ajuda(p);
  let s = await t.agora(); ok(/Olá, Diego/.test(s) && /O dólar agora, DE LADO/.test(s) && await t.txt('#cli') === ACOMP, 'quem só acompanha vê o dólar do dia e um convite de cada: ' + await t.txt('#cli')); ok(!/1\.000|Exemplo/.test(s) && !await t.ve('#cob'), 'sem valor de exemplo');
  ok(await t.txt('#cpe') === 'Hoje' && await t.ve('#cg svg'), 'o gráfico e o período no quadro do dólar');
  await t.toca('#cli [data-k=alerta]'); await t.foto('1-marcar'); await t.preco('5,70'); await t.foto('2-marcado');
  const a = await t.guardado('spot-alertas'); ok(a && a.length === 1 && a[0].valor === 5.7 && a[0].dir === 'acima', 'o alerta ficou guardado no app, com o lado certo: ' + JSON.stringify(a));
  await t.fecha(); ok(/Alerta em 5,700 Mudar/.test(await t.txt('#cli')), 'a tela mostra o aviso marcado'); ok(!((await t.guardado('spot-vencs')) || []).length, 'marcar um preço não inventa uma conta');
  await t.volta(); ok(/Alerta em 5,700/.test(await t.txt('#cli')), 'o aviso continua depois de fechar e abrir'); await t.limpo(''); await ctx.close();
});

parte('objetivo, valor e preço em 3 passos', async b => {
  const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 }), t = ajuda(p);
  await p.evaluate(() => { window.__rel = []; const N = window.SpotNativo; window.SpotNativo = Object.assign({}, N || {}, { pedir: (k, v) => { window.__rel.push([k, v]); return Promise.reject(new Error('desconhecido')); } }); });
  await t.toca('#cli [data-k=primeiro]'); let s = await t.folha(); ok(/Qual é o seu objetivo\?/.test(s) && /Passo 1 de 3/.test(s), 'começa pelo objetivo e mostra quantos passos faltam'); await t.foto('3-objetivo');
  await t.toca('[data-ob="Vou viajar"]', '', 900); s = await t.folha(); ok(/Quanto você quer acompanhar/.test(s) && /Passo 2 de 3/.test(s), 'depois o valor'); await t.foto('4-valor');
  await t.toca('[data-v1="10000"]'); ok(/Passo 2 de 3/.test(await t.folha()) && await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, f = e => getComputedStyle(e).backgroundColor, A = R.querySelector('#vq3'); return A.getAttribute('aria-disabled') === 'true' && f(A) !== 'rgb(18, 58, 99)'; }) && /O dia Escolher/.test(await t.folha()), 'com o valor escolhido, falta o dia e o botão espera apagado');
  await t.toca('#vq3'); ok(/Passo 2 de 3/.test(await t.folha()), 'e não deixa passar sem ele'); await t.toca('[data-sem]'); ok(await p.evaluate(() => getComputedStyle(document.querySelector('#ag5').shadowRoot.querySelector('#vq3')).backgroundColor) === 'rgb(18, 58, 99)', 'respondido, o botão acende'); await t.toca('#vq3', '', 900);
  s = await t.folha(); ok(/Passo 3 de 3/.test(s), 'e por fim o aviso'); await t.foto('5-aviso'); await t.preco('5,60'); await t.espera(900); await t.foto('6-pronto');
  const v = (await t.guardado('spot-vencs') || [])[0] || {}, pf = await t.guardado('spot-perfil'), a = await t.guardado('spot-alertas');
  ok(v.valor === 10000 && v.obj === 'viagem' && v.lado === 'paga' && !v.moeda && v.cotAnotada > 5 && v.origem === 'entrada', 'a conta ficou guardada: ' + JSON.stringify(v));
  ok(pf && pf.conta === v.id && pf.objetivo === 'viagem' && pf.lado === 'paga', 'o perfil aponta para ela'); ok(a && a[0] && a[0].valor === 5.6 && a[0].dir === 'abaixo', 'e o alerta também');
  await t.fecha(); s = await t.txt('#cob'); ok(/^Viagem US\$ 10\.000 R\$ 5[67]\.\d{3} Anotado hoje$/.test(s), 'o quadro mostra quanto dá hoje: ' + s);
  const r = await p.evaluate(() => window.__rel.filter(x => x[0] === 'relogio').pop()); ok(r && r[1].valor === 10000 && r[1].lado === 'paga' && r[1].aviso === 5.6 && r[1].moeda === 'USD', 'o relógio recebe a mesma conta: ' + JSON.stringify(r)); ok(r[1].rotulo === 'Vou viajar' && r[1].falta === 10000 && r[1].temParte === false && r[1].semObj === false, 'e os widgets sabem o objetivo e quanto falta');
  await t.volta(); ok(/US\$ 10\.000/.test(await t.txt('#cob')), 'continua depois de fechar e abrir'); await t.limpo(''); await ctx.close();
});

// 31/12: o toque num widget do iPhone roda exatamente o que está em ios/Spot/Navegador.swift (portas), esperando a página montar
parte('o toque no widget abre a tela certa', async b => {
  const src = fs.readFileSync(path.join(__dirname, '../ios/Spot/Navegador.swift'), 'utf8'), porta = h => JSON.parse('"' + src.match(new RegExp('"' + h + '": "((?:[^"\\\\]|\\\\.)*)"'))[1] + '"');
  const molde = src.match(/evaluateJavaScript\("(\(function\(\)\{var n=0;.*?)" \+ js \+ "(.*?)", completionHandler/);
  for (const tela of [[402, 777], [820, 1106]]) for (const [h, sel, m] of [['agenda', '[data-aba="2"][aria-current=page]', 'agenda abre a aba Agenda'], ['ouvir', '.mx .mi', 'ouvir abre a Abertura ou o Fechamento'], ['alertas', '.mx .mi', 'alerta abre a folha do alerta']]) {
    const { p, ctx } = await abrir(b, tela, FEITO), t = ajuda(p); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('body'); await p.evaluate(molde[1] + porta(h) + molde[2]);
    let v = false; for (let i = 0; i < 60 && !v; i++) { await t.espera(250); v = await p.evaluate(s => { const a = document.querySelector('#ag5'), e = a && a.shadowRoot && a.shadowRoot.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel) ; }
    await t.foto('toque-' + h + tela[0]); ok(v, m + (tela[0] > 500 ? ', no iPad' : '')); await t.limpo(''); await ctx.close();
  }
});

// 31/12 (Diego, "Concordo!"): no celular a entrada pede só o lado e o preço do alerta; o objetivo vem depois, por convite
parte('da entrada direto para a Agora, com o que a pessoa disse', async b => {
  for (const [lado, dir, ls] of [['0', 'abaixo', 'paga'], ['1', 'acima', 'recebe']]) {
    const { p, ctx } = await abrir(b, [402, 777], { calmo: 1, novo: 1, espera: 800 }), t = ajuda(p), clica = async s => { await p.locator(s).first().tap(); await t.espera(900); };
    await p.waitForSelector('.e4 [data-rec]'); await clica(`.e4 [data-rec="${lado}"]`); await t.foto('e-aviso'); await clica('.e4 [data-al-ok]');
    for (let i = 0; i < 4 && await p.$('.e4'); i++) { for (const s of ['.e4 [data-al-nao]', '.e4 [data-cv-nao]']) if (await p.$(s)) { await clica(s); break; } await t.espera(500); }
    ok(!await p.$('.e4'), 'a entrada sai da frente'); await t.fecha(); const a = (await t.guardado('spot-alertas') || [])[0] || {}, n = (a.valor || 0).toFixed(3).replace('.', ','), s = await t.txt('#cli') || ''; await t.foto('e-agora');
    ok(a.dir === dir && (await t.guardado('spot-perfil')).lado === ls && s === `Qual é o seu objetivo? Contar Alerta em ${n} Mudar`, `a Agora já mostra o alerta ${dir} e convida a contar o objetivo: ${s}`);
    await t.toca('#cli [data-k=primeiro]'); ok(await p.evaluate(l => document.querySelector('#ag5').shadowRoot.querySelector(`.mx [data-l="${l}"]`).getAttribute('aria-checked'), lado) === 'true', 'o objetivo já abre do lado que ela disse'); await t.limpo(''); await ctx.close();
  }
});

parte('mudar valor, objetivo e começar do zero', async b => {
  const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p), conta = async () => (await t.guardado('spot-vencs')).filter(v => !v.fim);
  await t.toca('#cobn'); await t.foto('7-mudar'); await t.escreve('#vq0', '25000'); await t.toca('#vq3', '', 900); let c = await conta();
  ok(c.length === 1 && c[0].id === 'v1' && c[0].valor === 25000 && c[0].cotAnotada === 5.732 && c[0].data === '2027-03-12', 'mudar o valor mantém a conta, a data e o dólar de quando anotou: ' + JSON.stringify(c));
  await t.fecha(); await t.toca('#cobn'); await t.toca('#oba9'); await t.toca('[data-l="1"]'); await t.toca('[data-ob="Exporto"]', '', 900); await t.foto('8-objetivo-trocado');
  if (await t.ve('#vq3')) await t.toca('#vq3', '', 900); if (await t.ve('#tr1')) await t.toca('#tr1', '', 900); c = await conta();
  ok(c.length === 1 && c[0].id === 'v1' && c[0].lado === 'recebe' && c[0].obj === 'recebe' && c[0].quem === 'empresa' && c[0].valor === 25000 && c[0].data === '2027-03-12', 'trocar o objetivo mantém valor e data: ' + JSON.stringify(c[0]));
  await t.fecha(); ok(/Já recebi parte/.test(await t.txt('#cli')) && (await t.guardado('spot-perfil')).lado === 'recebe', 'a tela e o perfil passam para o lado de quem recebe: ' + await t.txt('#cli'));
  await t.toca('#cobn'); await t.toca('#vqz', '', 900); if (await t.ve('.mx [data-ob]')) { await t.toca('[data-l="0"]'); await t.toca('[data-ob="Mando para a família"]', '', 900); }
  await t.escreve('#vq0', '3000'); ok(await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#vq3').getAttribute('aria-disabled')) === 'true', 'operação nova pede uma data nova'); await t.toca('[data-sem]'); await t.toca('#vq3', '', 900); if (await t.ve('.mx [data-ob]')) { await t.toca('[data-l="0"]'); await t.toca('[data-ob="Mando para a família"]', '', 900); }
  const l = await t.guardado('spot-vencs'); ok(l.length === 2 && l[0].fim && !l[1].fim && l[1].valor === 3000 && l[1].obj === 'familia', 'começar do zero guarda a anterior no histórico e abre outra: ' + JSON.stringify(l));
  ok(!((await t.guardado('spot-alertas')) || []).length, 'o aviso da conta antiga para junto'); await t.limpo(''); await ctx.close();
});

// 26/12 (Diego testando): o vencimento, só acompanhar no objetivo, rolar sem mexer no alerta, um "Mudar" só, data que não se pula, as duas bandeiras.
// 31/12: no layout claro os dias saíram do quadro da Agora e ficam no Plano e na folha do objetivo
parte('vencimento no Plano e na folha, e as bandeiras', async b => {
  for (const [n, c, nome, re, pl] of [['viagem', {}, 'Viagem', /Em 81 dias 12\/03\/2027/, /81 dias até a viagem/], ['pagar', { obj: 'paga', tipo: 'pagar', data: '2026-12-22' }, 'Contas', /Falta 1 dia 22\/12\/2026/, /\b1 dia até/], ['receber', { lado: 'recebe', obj: 'recebe', tipo: 'receber', data: '2027-01-08' }, 'Trabalho', /Em 18 dias 08\/01\/2027/, /18 dias até/], ['hoje', { data: '2026-12-21' }, 'Viagem', /21\/12\/2026/, /É hoje/], ['sem data', { data: '' }, 'Viagem', /Para quando Escolher/, /Pôr a data/], ['valor enorme', { valor: 9900000 }, 'Viagem', /Em 81 dias 12\/03\/2027/, /81 dias até/]]) for (const T of [[402, 777], [375, 667]]) {
    const { p, ctx } = await abrir(b, T, { conta: c, calmo: 1, espera: 700 }), t = ajuda(p), x = await t.txt('#cobn');
    const cabe = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, q = R.querySelector('#cob'), k = q.getBoundingClientRect(), a = R.querySelector('#cobn .a').getBoundingClientRect(), z = R.querySelector('#cobz').getBoundingClientRect(); return q.scrollWidth <= q.clientWidth + 1 && a.right <= z.left + 1 && z.right <= k.right - 8 && [...q.querySelectorAll('b,span,small')].every(e => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === 'inline'); });
    ok(x.startsWith(nome + ' US$ ') && cabe, `${n} ${T[0]}: "${x}" no quadro, sem encostar`);
    if (n === 'viagem') { const z = await p.evaluate(() => { const r = document.querySelector('#ag5').shadowRoot.querySelector('#cbd'); return [r.querySelectorAll('svg').length, r.getBoundingClientRect().width > 20]; }); ok(z[0] === 2 && z[1], 'duas bandeiras ao lado da taxa'); }
    if (/^(pagar|hoje)$/.test(n)) { await p.waitForSelector('.aviso-g.on .ou-folha', { timeout: 12000 }).catch(() => 0); await t.espera(500); const av = await p.evaluate(() => { const e = document.querySelector('.aviso-g'); if (!e) return ''; const s = e.innerText; e.querySelector('[data-ag-fim]').click(); return s; }); ok(/é (hoje|amanhã)/.test(av), `${n} ${T[0]}: o aviso do vencimento aparece: ` + av.replace(/\s+/g, ' ').slice(0, 60)); await p.waitForFunction(() => !document.querySelector('.aviso-g'), null, { timeout: 5000 }).catch(() => 0); }
    await t.toca('#cobn'); const f = await t.folha(); ok(re.test(f), `${n} ${T[0]}: a folha diz o dia: ` + (f.match(/Para quando.{0,34}/) || [f.slice(0, 90)])[0]);
    if (n === 'sem data') ok(await p.evaluate(() => { const e = document.querySelector('#ag5').shadowRoot.querySelector('#vq2'), k = e && e.getBoundingClientRect(); return !!e && e.type === 'date' && k.width > 40 && k.height > 30; }), 'tocar em Escolher abre o calendário do celular');
    await t.fecha(); await aba(p, 'Plano'); const P = await t.txt('#plano') || ''; ok(pl.test(P) && !/\b1 dias|0 dia|é Hoje/.test(P), `${n} ${T[0]}: o Plano conta os dias: ` + (P.match(pl) || [P.slice(0, 90)])[0]);
    await t.limpo(n + ' '); await ctx.close();
  }
  const { p, ctx } = await abrir(b, [402, 777], { calmo: 1 }), t = ajuda(p); ok(!await t.ve('#cob') && !/dias/.test(await t.agora()), 'quem só acompanha não vê data'); await ctx.close();
});

// 31/12: o aviso do vencimento caía em cima da folha que a pessoa tinha acabado de abrir (visto na máquina lenta do GitHub)
parte('o aviso espera a folha fechar', async b => {
  const { p, ctx } = await abrir(b, [402, 777], { conta: { data: '2026-12-21' }, calmo: 1, espera: 0 }), t = ajuda(p), aviso = () => p.evaluate(() => !!document.querySelector('.aviso-g'));
  await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#cobn').click()); await t.espera(500); ok(!await aviso() && await t.ve('.mx .mi'), 'a folha abriu antes do aviso'); await t.espera(6000); ok(!await aviso() && await t.ve('.mx .mi'), 'com a folha aberta, nenhum aviso cai em cima dela');
  await t.fecha(); await p.waitForSelector('.aviso-g .ou-folha', { timeout: 8000 }).catch(() => 0); ok(await aviso() && /é hoje/.test(await p.evaluate(() => document.querySelector('.aviso-g').innerText)), 'fechou a folha, o aviso do dia aparece'); await t.limpo(''); await ctx.close();
});

parte('voltar a só acompanhar', async b => {
  const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p), ate = async () => { await t.toca('#cobn'); await t.toca('#oba9'); await t.toca('#soa9'); };
  await ate(); let s = await t.folha(); ok(/vai para o seu histórico/.test(s) && /Seu aviso em 5,600 continua/.test(s), 'diz o que acontece com a operação e com o aviso');
  await t.toca('#sa2', '', 900); await t.fecha(); ok((await t.guardado('spot-vencs')).every(v => !v.fim) && /US\$ 10\.000/.test(await t.txt('#cob')), 'manter não mexe em nada');
  await ate(); await t.toca('#sa1', '', 1000); const v = await t.guardado('spot-vencs'), pf = await t.guardado('spot-perfil'), a = await t.guardado('spot-alertas');
  ok(v.length === 1 && v[0].fim && pf.lado === 'acompanha' && pf.conta === 'nenhuma' && a.length === 1 && a[0].valor === 5.6, 'a operação foi para o histórico, o perfil só acompanha e o aviso ficou');
  for (const q of ['na hora', 'depois de abrir de novo']) { ok(!await t.ve('#cob') && await t.txt('#cli') === 'Qual é o seu objetivo? Contar Alerta em 5,600 Mudar', q + ': a tela mostra só o dólar do dia'); if (q === 'na hora') await t.volta(); }
  await aba(p, 'Mesa'); await t.toca('#cme [data-k=objetivo],#cme [data-k=primeiro]'); ok(/Qual é o seu objetivo\?/.test(await t.folha()), 'e pela Mesa dá para escolher outro'); await t.limpo(''); await ctx.close();
});

// 31/12: o preço do alerta agora se marca numa folha própria; na Agora nada do gráfico muda o alerta
parte('rolar a tela não muda o preço do alerta', async b => {
  const { p, ctx } = await abrir(b, [375, 560], FEITO), t = ajuda(p), cdp = await ctx.newCDPSession(p), vale = async () => (await t.guardado('spot-alertas'))[0].valor;
  const dedo = async (x, y, dy) => { const T = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await T('touchStart', y); for (let i = 1; i <= 10 && dy; i++) { await T('touchMove', y + dy * i / 10); await t.espera(16); } await T('touchEnd'); await t.espera(700); };
  ok(await p.evaluate(() => [...document.querySelector('#ag5').shadowRoot.querySelectorAll('button')].filter(e => e.getClientRects().length && /Mudar$/.test(e.innerText.trim())).length) === 1, 'há um "Mudar" só');
  const rol = () => p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#cl').scrollTop), meio = s => p.evaluate(s => { const r = document.querySelector('#ag5').shadowRoot.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
  let m = await meio('#cg'); const r0 = await rol(); await dedo(m[0], m[1] + 20, -90); const r1 = await rol(); ok(r1 > r0 && !await t.ve('.mx .mi') && await vale() === 5.6, `rolar com o dedo no gráfico rola a tela (${r0} para ${Math.round(r1)}) e não mexe no alerta`);
  m = await meio('#cli [data-k=alerta]'); await dedo(m[0], m[1], 80); ok(!await t.ve('.mx .mi') && await vale() === 5.6, 'rolar passando o dedo pela linha do alerta não abre a mudança'); await t.toca('#cli [data-k=alerta]', '', 900); ok(/Mudar meu preço/.test(await t.folha()), 'o toque parado abre');
  await ctx.close();
  { const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p), cdp = await ctx.newCDPSession(p); const dedo = async (x, y, dy) => { const T = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await T('touchStart', y); for (let i = 1; i <= 10 && dy; i++) { await T('touchMove', y + dy * i / 10); await t.espera(16); } await T('touchEnd'); await t.espera(700); };
    const le = () => p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, l = [...R.querySelectorAll('.mx svg text')].filter(e => /^5,\d{3}$/.test(e.textContent) && !e.matches('.vivo')).pop(), g = l && l.closest('svg').getBoundingClientRect(), r = l && l.getBoundingClientRect(), s = (R.querySelector('.mx .mi') || {}).innerText || ''; return { v: l && l.textContent, x: r && r.left + r.width / 2, y: r && r.top + r.height / 2, g: g && [g.left, g.top, g.width, g.height], s: s.replace(/\s+/g, ' ') }; });
    await t.toca('#cli [data-k=alerta]', '', 1000); let a = await le(); ok(a.v === '5,600', 'Mudar abre com o preço atual marcado');
    await dedo(a.g[0] + 90, a.g[1] + 40, 70); let d = await le(); ok(d.v === '5,600', 'arrastar longe da linha amarela não muda o preço: ' + d.v); await dedo(a.g[0] + 90, a.g[1] + 40, 0); ok((await le()).v === '5,600', 'tocar no gráfico não faz o preço pular');
    d = await le(); await dedo(d.x, d.y, -50); const e = await le(); ok(+String(e.v).replace(',', '.') > 5.605, 'arrastar a linha amarela muda o preço: ' + e.v); ok((await t.guardado('spot-alertas'))[0].valor === 5.6, 'e nada é guardado antes de confirmar');
    await t.fecha(); ok((await t.guardado('spot-alertas'))[0].valor === 5.6 && /5,600/.test(await t.txt('#cli')), 'fechar no X deixa o alerta como estava'); await t.limpo(''); await ctx.close(); }
});

// 26/12 (Diego): "Sim, pode abrir direto na semana". 31/12 (Diego): "não é bom privar as pessoas de ver o dia": abre no último pregão, com o nome dele
parte('mercado fechado: o gráfico abre no último dia', async b => {
  for (const [n, o, sem] of [['sábado', { dia: '2026-12-26', hora: '10:00' }, true], ['antes das 9h', { dia: '2026-12-22', hora: '07:41' }, true], ['pregão', {}, false]]) {
    const { p, ctx } = await abrir(b, [402, 777], Object.assign({ conta: true, calmo: 1 }, o)), t = ajuda(p), per = () => t.txt('#cpe');
    ok(await per() === (sem ? 'Segunda' : 'Hoje') && await t.ve('#cg svg'), n + ': abre em ' + await per());
    if (sem) { ok(/às 9h/.test(await t.txt('#cnt')), n + ': o alto diz quando o dólar volta: ' + (await t.txt('#cnt')).slice(0, 90)); await t.toca('#cpe'); const m = await t.txt('.menc'); ok(!/^Hoje|\bHoje\b/.test(m), n + ': sem pregão, o período não se chama Hoje: ' + m); await t.toca('.menc [data-sp="2"]'); ok(await per() === 'Mês', n + ': troca'); await aba(p, 'Agenda'); await aba(p, 'Agora'); ok(await per() === 'Mês', n + ': a escolha da pessoa fica'); }
    await t.limpo(n + ' '); await ctx.close();
  }
});

// 26/12 (Diego): em todo gráfico do dólar, compartilhar. O que sai é o que está na tela, sem o alerta nem o valor da pessoa.
// 31/12: os três pontinhos viraram "Enviar este gráfico", no fim da lista de períodos
parte('compartilhar o gráfico', async b => {
  const PER = ['Dólar hoje', 'Dólar na semana', 'Dólar no mês', 'Dólar no ano'];
  const manda = async (p, t) => { await p.evaluate(() => { window.__env = null; navigator.canShare = () => true; navigator.share = async o => { window.__env = { t: o.text, n: o.files.length, k: o.files[0].size }; }; });
    await t.toca('#cpe'); const m = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, m = R.querySelector('.menc'); if (!m) return { erro: 'a lista não abriu' }; const c = m.getBoundingClientRect(), e = m.querySelector('[data-env]'); return { menu: e && e.innerText.trim(), dentro: c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight, alvo: e && e.getBoundingClientRect().height }; }); if (m.erro) return m; await t.toca('.menc [data-env]');
    return p.evaluate(async s => { const R = document.querySelector('#ag5').shadowRoot, dorme = ms => new Promise(r => setTimeout(r, ms)), espera = async f => { for (let i = 0; i < 100 && !f(); i++) await dorme(100); return f(); };
      s.fechou = !R.querySelector('.menc'); const f = await espera(() => document.querySelector('.pe-seq img')); if (!f) return Object.assign(s, { erro: 'a prévia não abriu' });
      s.tit = document.querySelector('.pe-tit').innerText; await espera(() => { const x = document.querySelector('[data-pe-fmt="feed"]'); return x && !x.disabled; }); s.feed = !document.querySelector('[data-pe-fmt="feed"]').disabled; s.w = f.naturalWidth; s.h = f.naturalHeight;
      document.querySelector('[data-pe-normal]').click(); await espera(() => window.__env); s.env = window.__env; const x = document.querySelector('#folha [data-fechar]') || document.querySelector('[data-fechar]'); if (x) x.click(); await dorme(700); return s; }, m); };
  // o que está no alto do quadro (bandeiras, taxa, variação e período) cabe dentro dele, sem encostar
  const cabeA = p => p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, B = s => R.querySelector(s).getBoundingClientRect(), v = ['#cbd', '#cnu', '#cva', '#cpe'].map(B).filter(x => x.width); return v.every((x, i) => !i || v[i - 1].right <= x.left + 1) && v[v.length - 1].right <= B('#cgr').right - 8; });
  const bom = (s, i, v) => !s.erro && s.menu === 'Enviar este gráfico' && s.dentro && s.fechou && s.alvo >= 44 && s.tit === 'Enviar' && s.w === 1080 && s.h === 1920 && s.feed && s.env && s.env.n === 1 && s.env.k > 20000 && s.env.t.startsWith(PER[i] + ': R$ ' + v) && !/US\$|5,600|10\.000|undefined|NaN/.test(s.env.t);
  { const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, { preco: 5.63 })), t = ajuda(p);
    for (let i = 0; i < 4; i++) { await periodo(p, i); await t.espera(400); const s = await manda(p, t); ok(bom(s, i, '5,630') && await cabeA(p), PER[i] + ': ' + JSON.stringify(s)); }
    await t.toca('#cpe'); await p.touchscreen.tap(60, 640); await t.espera(400); ok(!await t.ve('.menc'), 'tocar fora fecha a lista'); await t.fecha(); await t.limpo(''); await ctx.close(); }
  for (const tam of [[375, 667], [320, 568], [440, 956]]) { const { p, ctx } = await abrir(b, tam, { nome: 'Diego', calmo: 1 }), t = ajuda(p);
    for (const i of [0, 1]) { await periodo(p, i); await t.espera(300); const s = await manda(p, t), cabe = await cabeA(p);
      ok(bom(s, i, '5,664') && cabe, 'só acompanha, ' + tam.join('x') + ', ' + PER[i] + (cabe ? ': ' : ', cabeçalho apertado: ') + JSON.stringify(s)); }
    await t.limpo(''); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], { nome: 'Diego', calmo: 1, dia: '2026-12-26', hora: '11:00' }), t = ajuda(p); const s = await manda(p, t); ok(!s.erro && s.env && /^Dólar na segunda: R\$/.test(s.env.t), 'mercado fechado: sai o último dia, que é o que está na tela: ' + JSON.stringify(s)); await ctx.close(); }
});
// 31/12: "Semana" e "Último dia" passavam da borda do quadro em alguns iPhones
parte('o alto do quadro do dólar cabe em todo iPhone', async b => {
  for (const T of [[320, 568], [360, 740], [375, 667], [390, 844], [402, 777], [440, 956]]) for (const o of [{}, { dia: '2026-12-26', hora: '11:00' }]) { const { p, ctx } = await abrir(b, T, Object.assign({ nome: 'Diego', calmo: 1 }, o)), R = [];
    for (const i of [0, 1, 2, 3]) { if (!await periodo(p, i)) continue; await p.waitForTimeout(150); R.push(await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, B = s => R.querySelector(s).getBoundingClientRect(), v = ['#cbd', '#cnu', '#cva', '#cpe'].map(B).filter(x => x.width); return [R.querySelector('#cpe').innerText.trim(), v.every((x, i) => !i || v[i - 1].right <= x.left + 1) && v[v.length - 1].right <= B('#cgr').right - 9, Math.round(B('#cgr').right - v[v.length - 1].right)]; })); }
    ok(R.length >= 3 && R.every(x => x[1]), T.join('x') + (o.dia ? ' sábado' : '') + ': ' + R.map(x => x[0] + ' ' + x[2]).join(', ')); await ctx.close(); }
});
// 27/12 (Diego): o áudio da manhã abria o texto do Fechamento, faltava a seta de compartilhar o vídeo e o play do Story estava apagado.
// 31/12: ler e ouvir moram no botão Abertura, que vira Fechamento
parte('ler e ouvir andam juntos e o áudio se compartilha', async b => {
  const EXP = 'Expectativa do dólar', FEC = 'Fechamento do dólar', tit = t => t.txt('.mx .tt strong');
  const abre = async (h, o, tam) => { const { p, ctx } = await abrir(b, tam || [390, 844], Object.assign({}, FEITO, { hora: h }, o)); return { p, ctx, t: ajuda(p) }; };
  { const { p, ctx, t } = await abre('14:25'); ok(await t.txt('#cxd') === 'Abertura', 'à tarde o botão é Abertura'); await t.toca('#cxd', '', 900); ok(await t.ve('#oup') && /9h/.test(await t.txt('.ouq')), 'ele abre o áudio da manhã: ' + await t.txt('.ouq')); await t.toca('#oul', '', 900); ok(await tit(t) === EXP && await t.ve('.jt') && !await t.ve('#exo'), 'e Ler o texto inteiro abre a Expectativa com o mesmo áudio no alto'); await t.foto('ler-enquanto-ouve'); await t.limpo(''); await ctx.close(); }
  { const { p, ctx, t } = await abre('18:20'); ok(await t.txt('#cxd') === 'Fechamento', 'depois do fechamento o botão é Fechamento'); await t.toca('#cxd', '', 900); ok(await tit(t) === FEC && !await t.ve('.jt'), 'e abre o Fechamento, sem o áudio da manhã'); await t.foto('ler-fechamento');
    ok(/^Expectativa do dólar hoje .*7h01/.test(await p.evaluate(() => (document.querySelector('#ag5').shadowRoot.querySelector('#exo') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim())), 'no pé fica a Expectativa do dia'); await t.toca('#exo', '', 900); ok(await tit(t) === EXP && await t.ve('.jt'), 'ela abre com o áudio dela'); await t.toca('[data-v]', '', 900); ok(await tit(t) === FEC, 'voltar devolve ao Fechamento'); await t.limpo(''); await ctx.close(); }
  { const { p, ctx, t } = await abre('18:20', { mexe: (F, D) => { D.audio = Object.assign({}, D.audio, { titulo: 'Áudio do fechamento', em: '2026-12-21T17:58:00-03:00' }); } }); await t.toca('#cxd', '', 900); ok(await tit(t) === 'Fechamento do dia' && await t.ve('#oup'), 'áudio gravado depois do fechamento abre no botão Fechamento'); await t.toca('#oul', '', 900); ok(await tit(t) === FEC && await t.ve('.jt'), 'e anda com o texto do Fechamento'); await t.limpo(''); await ctx.close(); }
  { const { p, ctx, t } = await abre('14:25', { mexe: (F, D) => { D.textos = D.textos.filter(x => x.tipo !== 'expectativa'); } }); await t.toca('#cxd', '', 900); ok(await t.ve('#oup') && !await t.ve('#oul'), 'áudio sem texto do mesmo momento não oferece leitura trocada, nem abre o Fechamento de sexta no lugar dele'); ok(await t.txt('#cxd') === 'Abertura', 'e o botão continua Abertura'); await t.limpo(''); await ctx.close(); }
  for (const tam of [[390, 844], [320, 568], [1194, 834]]) { const { p, ctx } = await abre('14:25', { touch: true }, tam), t = ajuda(p), cel = true, lg = await p.evaluate(() => document.documentElement.classList.contains('lg')); await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async o => { window.__env = { n: o.files.length, k: o.files[0].size, t: o.files.map(f => f.type).join() }; }; });
    if (cel) await t.toca('#cxd', '', 900);
    const s = await p.evaluate(async cel => { const R = document.querySelector('#ag5').shadowRoot, L = R.querySelector('#larga'), dorme = ms => new Promise(r => setTimeout(r, ms)), espera = async f => { for (let i = 0; i < 100 && !f(); i++) await dorme(100); return f(); };
      const o = !cel && [...L.shadowRoot.querySelectorAll('[data-a="ouvir"]')].filter(e => e.getClientRects().length)[0]; if (o) { o.click(); await dorme(900); }
      const bt = R.querySelector(cel ? '#oue' : '#venv'), r = bt.getBoundingClientRect(), quem = R.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!bt.contains(quem)) return { erro: 'coberto' };
      bt.click(); const v = await espera(() => document.querySelector('[data-pe-normal]')); if (!v) return { erro: 'a prévia não abriu' }; const vid = await espera(() => document.querySelector('.folha-vid')); if (!vid) return { erro: 'sem o vídeo' }; const acesos = [...document.querySelectorAll('.pe2 .n-bt.az')].filter(e => e.getClientRects().length).length, dois = [...document.querySelectorAll('.pe2 .n-bt:not(.folha-vid)')].filter(e => e.getClientRects().length).map(e => e.innerText.trim()).join(', '); vid.click(); await espera(() => window.__env); return { alvo: Math.min(r.width, r.height), larga: !!o, acesos, dois, env: window.__env }; }, cel);
    ok(!s.erro && s.alvo >= 44 && lg === tam[0] > 900 && s.env && s.env.k > 20000 && /video/.test(s.env.t) && s.acesos === 1 && s.dois === 'Enviar só a imagem, Salvar imagem', 'a seta manda o vídeo do áudio, ' + tam.join('x') + ': ' + JSON.stringify(s)); await t.foto('enviar-' + tam[0]); await t.limpo(''); await ctx.close(); }
  { const { p, ctx, t } = await abre('18:20'); const cor = await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ag3-st'; d.innerHTML = '<div class="st-play"><i class="st-play-bt"></i></div><div class="st-play tocando"><i class="st-play-bt"></i></div>'; document.body.appendChild(d); const c = [...d.querySelectorAll('i')].map(e => getComputedStyle(e, ':after')); const r = [c[0].borderLeftColor, c[1].backgroundColor, c[1].boxShadow]; d.remove(); return r; });
    ok(cor.every(c => /255, 248, 235/.test(c)), 'play e pausa do Story claros sobre o azul: ' + cor.join(' | ')); await ctx.close(); }
});
// 27/12 (Diego): "posso colocar mais áudios no dia"; "o app estar preparado para vídeos também"
const VIDEO = { id: '20261205-114001', arquivo: 'videos/20261205-114001.mp4', url: null, titulo: 'É hora de comprar?', em: '2026-12-21T10:40:00-03:00', duracao: '1:40', capa: 'videos/capas/20261205-114001.jpg' };
const TARDE = (F, D) => { const a = Object.assign({}, D.audio, { id: 't2', titulo: 'Áudio da tarde', url: D.audio.url.replace('20261221-085924', '20261222-083151'), duracaoSeg: 74, em: '2026-12-21T14:05:00-03:00' }); D.audios = [D.audio, a]; D.audio = a; };
parte('vários áudios e o vídeo do dia', async b => {
  const abre = async (o, tam) => { const { p, ctx } = await abrir(b, tam || [390, 844], Object.assign({}, FEITO, { hora: '14:25', videos: [VIDEO], mexe: TARDE }, o)); return { p, ctx, t: ajuda(p) }; };
  { const { p, ctx, t } = await abre({}); await t.toca('#cxd', '', 900); ok(/^Às 9h Às 14h05 Vídeo$/.test(await t.txt('.mx .n-seg')) && /14h05/.test(await t.txt('.ouq')), 'o botão abre o áudio mais novo, com o da manhã e o vídeo ao lado: ' + await t.txt('.mx .n-seg')); await t.foto('dois-audios');
    await t.toca('.mx [data-o]', 'Às 9h'); ok(/, 9h/.test(await t.txt('.ouq')) && await t.ve('#oul'), 'tocar no da manhã troca o áudio e traz a leitura dele: ' + await t.txt('#oul')); await t.toca('.mx [data-o]', 'Às 14h05'); ok(await t.txt('#oul') === 'Ler a expectativa do dia', 'o da tarde, sem texto próprio, diz qual leitura é'); await t.toca('.mx [data-o]', 'Vídeo'); ok(/É hora de comprar\? Diego Cordeiro, 10h40/.test(await t.folha()), 'e o vídeo mostra a capa, o nome e a hora'); await t.foto('video-capa');
    await t.toca('#ouv', '', 1400); ok(await p.evaluate(() => { const v = document.querySelector('#folha video'); return !!v && /20261205-114001/.test(v.src) && !!document.querySelector('#folha [data-video-enviar]'); }), 'tocar nele abre o vídeo, com o enviar'); await t.foto('video'); await p.evaluate(() => document.querySelector('#folha [data-fechar]').click()); await t.espera(600);
    await aba(p, 'Notícias', 1100); const m = await p.evaluate(() => document.querySelector('#p-mesa').innerText.replace(/\s+/g, ' ')); ok(!/Áudio da tarde/.test(m) && /Áudio da manhã/.test(m) && /É hora de comprar\? Vídeo do Diego, 1:40 Ver/.test(m), 'em Notícias ficam o vídeo do dia e o áudio anterior; o mais novo mora no botão (31/12, Diego)'); await t.foto('noticias');
    await p.locator('#p-mesa .n-nv').first().tap(); await t.espera(900); ok(await p.evaluate(() => !!document.querySelector('#ag3-st')), 'a notícia abre em Story'); for (let i = 0; i < 24; i++) { await p.keyboard.press('ArrowLeft'); await t.espera(320); } const V = []; for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => { const q = document.querySelector('#ag3-st'); const h = q && q.querySelector('.stc-h h3,.st-audio h3'); return q && [h && (q.querySelector('.st-capa') || q.querySelector('.st-play')) && h.innerText, !!q.querySelector('.st-capa')]; }); if (!s) break; if (s[0] && !V.includes(s[0])) { V.push(s[0]); if (s[1]) { await t.foto('story-video'); await p.evaluate(() => document.querySelector('#ag3-st .st-capa').click()); await t.espera(800); ok(await p.evaluate(() => { const v = document.querySelector('#folha video'), r = v && v.getBoundingClientRect(); return !!v && document.querySelector('#folha').contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }), 'a capa do Story abre o vídeo por cima'); await p.evaluate(() => document.querySelector('#folha [data-fechar]').click()); await t.espera(400); } } await p.keyboard.press('ArrowRight'); await t.espera(320); }
    ok(V.join() === 'Áudio da tarde,É hora de comprar?,Áudio da manhã', 'os Stories passam pelos três: ' + V.join(' | ')); await t.limpo(''); await ctx.close(); }
  { const { ctx, t } = await abre({ videos: [Object.assign({}, VIDEO, { em: '2026-12-05T11:40:01-03:00' })], mexe: null }); await t.toca('#cxd', '', 900); ok(await t.ve('#oup') && !await t.ve('.mx .n-seg') && !await t.ve('#ouv'), 'vídeo de outro dia não aparece, e um áudio só não abre lista'); await ctx.close(); }
  { const { ctx, t } = await abre({ audio: null, mexe: (F, D) => { D.audio = null; D.audios = []; } }); await t.toca('#cxd', '', 900); ok(await t.txt('.mx .tt strong') === 'Vídeo do dia' && await t.ve('#ouv'), 'só com o vídeo, o botão abre o vídeo'); await ctx.close(); }
  for (const tam of [[320, 568], [375, 667], [390, 844], [440, 956]]) { const { p, ctx, t } = await abre({}, tam); await t.toca('#cxd', '', 900);
    const a = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, m = R.querySelector('.mx .mi'), f = [...m.querySelectorAll('button,b,p,span')].filter(e => e.getClientRects().length && !e.closest('.ouo') && e.innerText.trim()).filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'; }).map(e => e.innerText.slice(0, 20)), r = m.querySelector('#oup').getBoundingClientRect(); return { f, toca: r.top > 0 && r.bottom < innerHeight }; }); ok(!a.f.length && a.toca, 'os dois áudios e o vídeo cabem na folha, ' + tam.join('x') + ': ' + JSON.stringify(a)); await t.foto('audio-' + tam[0]); await ctx.close(); }
  { const { p, ctx, t } = await abre({ touch: true }, [1194, 834]); await t.toca('#cxd', '', 900); ok(/^Às 9h Às 14h05 Vídeo$/.test(await t.txt('.mx .n-seg')), 'no iPad o botão também traz os dois áudios e o vídeo'); await t.toca('.mx [data-o]', 'Vídeo'); await t.toca('#ouv', '', 1400); ok(await p.evaluate(() => !!document.querySelector('#folha video')), 'e o vídeo abre no iPad'); await p.evaluate(() => document.querySelector('#folha [data-fechar]').click()); await t.espera(600);
    await aba(p, 'Notícias', 1100); ok(/É hora de comprar\? Vídeo do Diego, 1:40 Ver/.test(await p.evaluate(() => document.querySelector('#p-mesa').innerText.replace(/\s+/g, ' '))), 'e está em Notícias, como no celular'); await t.foto('ipad-claro'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { p, ctx, t } = await abre({ ls: { 'spot-visual': 'azul' } }, [1194, 834]); const L = f => p.evaluate(`(() => { const T = document.querySelector('#ag5').shadowRoot.querySelector('#larga').shadowRoot; return ${f}; })()`); ok(/É hora de comprar/.test(await L("(T.querySelector('.vd9')||{}).innerText")), 'no iPad o vídeo também aparece na Agora'); await t.foto('ipad');
    await L("T.querySelector('[data-v=\"1\"]').click()"); await t.espera(700); const n = await L("[...T.querySelectorAll('.li .fl')].map(e => e.innerText).filter(x => /do Diego/.test(x)).length"); ok(n === 3, 'e na lista da Mesa: ' + n); await L("[...T.querySelectorAll('.li .fl')].filter(e => /Vídeo do Diego/.test(e.innerText))[0].click()"); await t.espera(400); await t.foto('ipad-mesa'); await L("T.querySelector('[data-m]').click()"); await t.espera(900); ok(await p.evaluate(() => !!document.querySelector('#folha video')), 'Ver o vídeo abre no iPad'); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
});
parte('linhas da Agora, variação e o $pot que orienta', async b => {
  const R = "const R = document.querySelector('#ag5').shadowRoot, q = s => R.querySelector(s);", ev = (p, x) => p.evaluate(`(() => { ${R} return ${x}; })()`);
  for (const [n, o, re, cor, st] of [['de lado', { preco: 5.67 }, /^▲ 0,05%$/, 'up', /DE LADO/], ['em baixa', { preco: 5.63 }, /^▼ 0,65%$/, 'dn', /em QUEDA/], ['em alta', { preco: 5.7 }, /^▲ 0,58%$/, 'up', /em ALTA/], ['fechado', { hora: '18:20' }, /^▼ 0,21%$/, 'dn', /fechou DE LADO/]]) {
    const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, o)), t = ajuda(p), s = await t.txt('#cva'), h = await t.txt('#cst');
    ok(re.test(s) && await ev(p, `q('#cva').classList.contains('${cor}')`) && st.test(h), n + ': a variação ao lado da taxa, na cor certa, e o estado no alto: ' + s + ' | ' + h);
    ok(await ev(p, "getComputedStyle(q('#cva')).color") === (cor === 'up' ? 'rgb(208, 20, 43)' : 'rgb(0, 122, 50)'), n + ': dólar subindo vermelho, caindo verde');
    ok(await t.txt('#cli') === 'Já tenho parte Anotar Alerta em 5,600 Mudar' && await t.txt('#cobn') === 'Viagem US$ 10.000', n + ': as duas linhas e o objetivo: ' + await t.txt('#cli'));
    const m = await t.txt('#ch1') + ' ' + (await t.txt('#ctx') || ''); ok(!/^\s*(O )?dólar (está )?(de lado|em alta|em queda|fechou em)/i.test(m) && m.length > 8, n + ': a manchete não repete o estado: ' + m); await ctx.close();
  }
  { const { p, ctx } = await abrir(b, [390, 844], FEITO), t = ajuda(p);
    await t.toca('#cobz'); let s = await t.txt('#cob .x'); ok(/^Em 16\/12, quando você anotou, custavam R\$ 57\.320\. Agora custam R\$ [\d.]+ a menos\.$/.test(s), 'tocar no valor abre a comparação desde o início: ' + s); await t.toca('#cobz'); ok(!await t.ve('#cob .x'), 'e tocar de novo recolhe');
    await periodo(p, 4); await t.espera(400); ok(await t.txt('#cpe') === 'Início' && /5,732/.test(await t.txt('#cg')), 'Início mostra desde a taxa em que anotou: ' + await t.txt('#cg')); await periodo(p, 0);
    await aba(p, 'Mesa'); await t.toca('#cme [data-k=alertas]', '', 900); s = await t.folha(); ok(/5,600/.test(s) && /outro alerta/i.test(s), 'Alertas, na Mesa, abre a lista, com Criar outro: ' + s.slice(0, 120)); await t.toca('#mdal', '', 900); ok(/Mudar meu preço/.test(await t.folha()), 'Mudar abre a mudança do preço'); await t.fecha(); await t.limpo(''); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], { nome: 'Diego', calmo: 1 }), t = ajuda(p); ok(await t.txt('#cli') === ACOMP && !await t.ve('#cob') && /DE LADO/.test(await t.txt('#cst')), 'só acompanha: convida a contar o objetivo e a criar o alerta'); await t.toca('#cli [data-k=primeiro]'); ok(/Passo 1 de 3/.test(await t.folha()), 'Contar começa os 3 passos'); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, { alertas: [5.67], ls: { 'spot-alertas': JSON.stringify([{ valor: 5.67, dir: 'abaixo', criadoEm: 0 }]) } })), t = ajuda(p); await p.waitForSelector('.aviso-g .ou-folha', { timeout: 12000 }).catch(() => 0); await t.espera(600); let s = await p.evaluate(() => (document.querySelector('.aviso-g .ou-folha') || { innerText: '' }).innerText.replace(/\s+/g, ' ')); ok(/O dólar chegou a 5,670/.test(s) && /Falar com a Mesa/.test(s) && /Criar outro alerta/.test(s) && !/feche o câmbio/i.test(s), 'alerta que chegou se apresenta sozinho e leva a Falar com a Mesa: ' + s); await t.foto('chegou'); await p.locator('.aviso-g [data-ag-fim]').tap(); await t.espera(800); s = await t.txt('#cli'); ok(/Chegou em 5,670 Falar/.test(s), 'e a linha diz que chegou'); await t.toca('#cli [data-k=falar]', '', 900); ok(/Falar com a Mesa/.test(await t.folha()) && /assessor/i.test(await t.folha()), 'Falar abre a conversa com a Mesa'); await ctx.close(); }
  // 27/12 (Diego): os dois valores juntos, inteiros em qualquer iPhone
  for (const W of [320, 375, 402]) for (const v of [8000, 125340, 1250000]) { const { p, ctx } = await abrir(b, [W, 777], { nome: 'Diego', calmo: 1, conta: { rotulo: 'Viagem internacional', lado: 'paga', valor: v, moeda: 'USD', data: '2027-03-12' }, alertas: [5.565] });
    const x = await ev(p, "(() => { const L = [q('#cob'), ...R.querySelectorAll('#cli .ln')], cabe = b => { const r = b.getBoundingClientRect(); return b.scrollWidth <= b.clientWidth + 1 && r.right <= innerWidth && [...b.querySelectorAll('span,b,small,i')].filter(z => z.getClientRects().length && !z.closest('svg')).every(z => { const k = z.getBoundingClientRect(); return k.right <= r.right + .5 && k.left >= r.left - 1 && (z.scrollWidth <= z.clientWidth + 1 || getComputedStyle(z).display === 'inline'); }); }, tx = L.flatMap(b => [...b.querySelectorAll('span,b,small,i')]).filter(z => z.innerText && z.getClientRects().length); return { t: q('#cob').innerText.replace(/\\s+/g, ' ') + ' | ' + q('#cli').innerText.replace(/\\s+/g, ' '), cabe: L.map(cabe), tam: Math.min(...tx.map(z => parseFloat(getComputedStyle(z).fontSize))) }; })()");
    ok(x.cabe.every(Boolean) && x.tam >= 12 && /5,565/.test(x.t) && x.t.includes(v.toLocaleString('pt-BR')), W + ' com US$ ' + v + ': ' + x.t + ' (letra ' + x.tam + (x.cabe.every(Boolean) ? '' : ', cortado ' + x.cabe) + ')'); await ctx.close(); }
  // 31/12 (Diego): a luz corre só no botão Abertura/Fechamento; a parte dela está em teste-agora-aprovada.js. Aqui, que cada momento do dia tem a sua
  { const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p); await p.waitForFunction(() => document.querySelector('#ag5').shadowRoot.querySelector('#cxd.acesa'), null, { timeout: 12000 }).catch(() => 0); ok(await ev(p, "q('#cxd').classList.contains('acesa')") && await ev(p, "!!q('#cxd em')"), 'Abertura ainda não aberta: acesa, com a bolinha'); await t.toca('#cxd', '', 900); await t.fecha(); ok(!await ev(p, "q('#cxd').classList.contains('acesa') || !!q('#cxd em')"), 'depois de aberta, apaga'); await p.clock.setFixedTime(new Date('2026-12-21T18:20:00-03:00')).catch(() => 0); await ctx.close(); }
  // 27/12 (Diego): marcou o alerta sem ter valor: nada insiste. No layout claro o $pot só confirma, uma frase curta, e o convite do objetivo já está na lista
  { const { p, ctx } = await abrir(b, [402, 777], { nome: 'Diego', calmo: 1 }), t = ajuda(p), fala = () => t.txt('#cfala'); await t.toca('#cli [data-k=alerta]', '', 900); await t.preco('5,60'); await t.espera(1200); const abriu = await t.ve('.mx .mi'); await t.fecha(); const f = await fala();
    ok(!/Marquei|Ver quanto dá/.test(f || '') && (!f || f.length < 45), 'alerta sem valor: só a confirmação, sem insistir: ' + f + (abriu ? '' : ' (a folha fechou sozinha)')); ok(await t.txt('#cli') === 'Qual é o seu objetivo? Contar Alerta em 5,600 Mudar', 'o alerta aparece e o convite do objetivo continua ali'); await t.toca('#cli [data-k=primeiro]', '', 900); ok(/Passo 1 de [23]|Quanto você quer acompanhar|Qual é o seu objetivo/.test(await t.folha()), 'e abre'); await t.limpo(''); await ctx.close(); }
  // o $pot: mexe, fala uma vez, curto, e nunca cobre a taxa
  { const { p, ctx } = await abrir(b, [390, 844], Object.assign({}, FEITO, { calmo: 0 })), t = ajuda(p),
      mov = await p.evaluate(async () => { const g = [...document.querySelector('#ag5').shadowRoot.querySelectorAll('#sp svg.vida g[transform]')], v = g.map(() => new Set()); for (let i = 0; i < 180; i++) { g.forEach((e, k) => v[k].add(e.getAttribute('transform'))); await new Promise(f => setTimeout(f, 50)); } return v.map(x => x.size); }), an = mov.filter(n => n > 5).length;
    ok(an >= 3, '$pot mexe o corpo, o rosto e os olhos sozinho: ' + mov); ok(!await ev(p, "!!q('#sp .spot-antena-cot, #sp .spot-placar')"), 'na Agora ele não mostra a taxa na cabeça nem a variação no olho');
    await t.volta(); await p.waitForFunction(() => { const f = document.querySelector('#ag5').shadowRoot.querySelector('#cfala'); return f && !f.hidden && f.textContent; }, null, { timeout: 20000, polling: 100 }).catch(() => 0); const B = await ev(p, "(() => { const f = q('#cfala'); if (f.hidden) return null; const r = f.getBoundingClientRect(); return { t: f.textContent, r: [r.left, r.top, r.right, r.bottom].map(Math.round), taxa: q('#cnu').getBoundingClientRect().top, est: q('#cst').getBoundingClientRect().top }; })()");
    ok(B && B.t.length < 75 && B.r[0] >= 0 && B.r[1] >= 0 && B.r[2] <= 390 && B.r[3] <= B.taxa, 'ele orienta sozinho, em uma frase curta, sem cobrir a taxa: ' + JSON.stringify(B));
    await aba(p, 'Plano', 2000); const pl = await ev(p, "(q('#sp3 .spot-antena-cot text')||{}).textContent"); ok(!pl || /^\d,\d{3}$/.test(pl), 'Plano: se ele leva a taxa, ela está inteira: ' + pl); await t.limpo(''); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [390, 844], FEITO); ok(await ev(p, "getComputedStyle(q('#sp svg')).animationName") === 'none', 'quem pediu menos movimento vê o $pot parado'); await ctx.close(); }
});

parte('todos os objetivos que o app já guardou têm nome na tela nova', async b => {
  const CASOS = [['viagem', 'paga', 'pessoa'], ['paga', 'paga', 'pessoa'], ['recebe', 'recebe', 'pessoa'], ['familia', 'paga', 'pessoa'], ['familia', 'recebe', 'pessoa'], ['investe', 'paga', 'pessoa'], ['investe', 'recebe', 'pessoa'], ['estudo', 'paga', 'pessoa'], ['mudanca', 'paga', 'pessoa'], ['imovel', 'paga', 'pessoa'], ['imovel', 'recebe', 'pessoa'], ['paga', 'paga', 'empresa'], ['recebe', 'recebe', 'empresa'], ['empresa', 'paga', 'empresa'], ['empresa', 'recebe', 'empresa']];
  for (const [obj, lado, quem] of CASOS) {
    const { p, ctx } = await abrir(b, [402, 777], { conta: { obj, lado, quem, tipo: obj === 'viagem' ? 'viagem' : lado === 'recebe' ? 'receber' : 'pagar' }, calmo: 1, espera: 500 }), t = ajuda(p);
    const n = (await t.txt('#cobn') || '').replace(/ US\$.*/, ''), f = await t.txt('#cli') || '', ic = await p.evaluate(() => { const e = document.querySelector('#ag5').shadowRoot.querySelector('#cobn svg'); return !!e && e.getBoundingClientRect().width > 12; }); await aba(p, 'Plano'); if (await t.ve('#ab7 [data-ab="ck"]')) await t.toca('#ab7 [data-ab="ck"]'); const pl = await t.txt('#plano') || '';
    ok(n.length > 3 && n !== 'Meu valor' && ic && (lado === 'recebe') === /receb/i.test(f) && /(Conferir|Preencher|Dividir|Comparar|Fazer a conta|Marcar preço|Confirmar|Guardar|Definir|Escolher|Separar)/.test(pl) && !p.erros.length, `${quem} ${obj} ${lado}: "${n}" · ${f}` + p.erros.join('|')); await ctx.close();
  }
});

parte('abas, Mesa, notícias e leitura', async b => {
  const { p, ctx } = await abrir(b, [402, 777], FEITO), t = ajuda(p), quais = () => p.evaluate(() => [...document.querySelectorAll('.pane')].filter(e => !e.hidden && e.getClientRects().length).map(e => e.id).join());
  for (const [i, id] of [[1, 'p-mesa'], [2, 'p-vem']]) { await t.toca(`#nvc [data-aba="${i}"]`, '', 900); if (!(await quais()).includes(id)) { await t.toca('#nvc [data-aba]', id === 'p-vem' ? 'Agenda' : 'Notícias', 900); } const por = await p.evaluate(() => { const e = document.elementFromPoint(200, 400); return !!(e && e.closest('.pane')); }); ok((await quais()).includes(id) && por, 'a barra abre ' + id + ' e os toques chegam nela'); }
  await t.toca('#nvc [data-aba]', 'Plano', 900); ok(/dias até a viagem/.test(await t.txt('#plano')), 'Plano conta os dias'); await t.toca('#nvc [data-aba]', 'Agora', 900);
  ok(await p.evaluate(() => document.querySelector('.popup').inert === true), 'a tela antiga por baixo não recebe foco');
  await t.toca('#nvc [data-aba]', 'Mesa', 900); await t.toca('#cme [data-k=cotacoes]', '', 1100); ok(await p.evaluate(() => { const e = document.elementFromPoint(200, 300); return !!(e && e.closest('.pane') && e.closest('#p-consulta')); }), 'Cotações abre inteira'); await t.foto('9-consulta');
  await p.evaluate(() => { const v = document.querySelector('#p-consulta [data-sub-volta]'); if (v) v.click(); }); await t.espera(900); ok(await t.ve('#nvc') && await p.evaluate(() => !document.querySelector('#ag5').hidden && !(document.elementFromPoint(200, 300) || document.body).closest('#p-consulta')), 'e volta'); await t.toca('#nvc [data-aba]', 'Agora', 900);
  await t.toca('#cnt', '', 1000); ok(await p.evaluate(() => !!document.getElementById('ag3-st')), 'tocar na manchete abre as notícias em sequência');
  await p.keyboard.press('Escape'); await t.espera(600); if (await p.evaluate(() => !!document.getElementById('ag3-st'))) { await p.evaluate(() => { const x = document.querySelector('#ag3-st [aria-label*="echar"]'); if (x) x.click(); }); await t.espera(600); } ok(await p.evaluate(() => !document.getElementById('ag3-st')), 'e fecha');
  await t.toca('#cxd', '', 900); await t.toca('#oul', '', 900); const s = await t.folha(); ok(/Expectativa do dólar/.test(s) && /Boletim Focus/.test(s) && /Ouvir enquanto lê/.test(s), 'Ler abre a leitura inteira, com o áudio junto'); ok(!/[*_]{1}\w|undefined|NaN/.test(s), 'sem marca de formatação');
  ok(!/feche o câmbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d/i.test(s), 'sem produto, prazo ou "feche o câmbio"'); await t.limpo(''); await ctx.close();
});

// 27/12 (Diego): o alerta marcado no gráfico, no mesmo pontilhado fino do "antes"; longe da faixa, só a seta na borda.
// 31/12: no celular o preço aparece escrito na linha do alerta e marcado no gráfico da folha dele; 01/01/2027: iPad, Duo aberto e computador iguais ao celular
parte('alerta marcado no gráfico', async b => {
  for (const T of [[402, 777], [375, 667], [320, 568], [1194, 834], [951, 669]]) for (const v of T[0] > 900 ? [5.655, 5.45] : [5.655, 5.672, 5.45, 5.95]) { const { p, ctx } = await abrir(b, T, { nome: 'Diego', calmo: 1, alertas: [v], touch: true }), t = ajuda(p), n = v.toFixed(3).replace('.', ','), l = T.join('x') + ' ' + v;
    ok(await t.txt('#cli .ln:last-child') === 'Alerta em ' + n + ' Mudar', l + ': o preço escrito na linha'); await t.toca('#cli [data-k=alerta]', '', 1000);
    const r = await p.evaluate(([n, v]) => { const R = document.querySelector('#ag5').shadowRoot, T = [...R.querySelectorAll('.mx svg text')].filter(e => e.getClientRects().length && e.textContent), a = T.find(e => e.textContent === n && !e.matches('.vivo')), c = T.find(e => e.matches('.vivo')), B = e => e.getBoundingClientRect(), g = a && B(a.closest('svg')), am = [...R.querySelectorAll('.mx svg [stroke-dasharray]')].some(e => /F9D34A|EFC55E|E7A90B|D9A/i.test(e.outerHTML) || /rgb\((2[0-4]\d|25\d), (1[5-9]\d|2[0-2]\d), \d{1,2}\)/.test(getComputedStyle(e).stroke)), tr = []; for (let i = 0; i < T.length; i++) { const A = B(T[i]); if (A.left < -1 || A.right > innerWidth + 1) tr.push('fora ' + T[i].textContent); for (let j = i + 1; j < T.length; j++) { const C = B(T[j]); if (A.left < C.right && C.left < A.right && A.top + 3 < C.bottom - 3 && C.top + 3 < A.bottom - 3) tr.push(T[i].textContent + ' x ' + T[j].textContent); } } return { tem: !!a, am, lado: a && (c ? (B(a).top - B(c).top) * (v < 5.664 ? 1 : -1) > 0 : Math.abs(v - 5.664) < .012) /* colado no preço de agora, o número dele dá lugar ao do alerta */, tr }; }, [n, v]);
    ok(r.tem && r.am && r.lado && !r.tr.length, l + ': na folha, a linha amarela no lugar certo e os textos sem se encostar ' + JSON.stringify(r)); await t.limpo(''); await ctx.close(); }
  const le = p => p.evaluate(() => { const g = document.querySelector('#ag5').shadowRoot.querySelector('#sog'), G = g.getBoundingClientRect(), l = g.querySelector('[data-al=linha]'), f = g.querySelector('[data-al=borda]'), base = [...g.querySelectorAll('path[stroke-dasharray]')].find(e => e !== l), c = [...g.querySelectorAll('text')].map(e => [e.textContent, e.getBoundingClientRect()]), tr = [];
    for (let i = 0; i < c.length; i++) { const A = c[i][1]; if (A.left < G.left - 1 || A.right > G.right + 1) tr.push('fora: ' + c[i][0]); for (let j = i + 1; j < c.length; j++) { const B = c[j][1]; if (A.left < B.right && B.left < A.right && A.top + 3 < B.bottom - 3 && B.top + 3 < A.bottom - 3) tr.push(c[i][0] + ' x ' + c[j][0]); } }
    return { linha: !!l, borda: !!f, igual: !l || !base || l.getAttribute('stroke-dasharray') === base.getAttribute('stroke-dasharray') && l.getAttribute('stroke-width') === base.getAttribute('stroke-width'), amarelo: (l || (f && f.querySelector('path')) || g).outerHTML.includes('#EFC55E'), t: c.map(x => x[0]).join('|'), tr }; });
  for (const [v, q] of [[5.655, ['linha', 'linha']], [5.672, ['linha', 'linha']], [5.45, ['borda', 'borda']], [5.95, ['borda', 'borda']]]) { const { p, ctx } = await abrir(b, [466, 678], { nome: 'Diego', calmo: 1, alertas: [v] }), n = 'iPhone Duo ' + v;
    for (const k of [0, 1, 2, 3]) { await periodo(p, k); await p.waitForTimeout(200); const r = await le(p); ok(r.linha !== r.borda && (k > 1 || r[q[k]]) && r.amarelo && r.igual && r.borda === /alerta/.test(r.t) && !r.tr.length, n + ' período ' + k + ': alerta marcado (' + (r.linha ? 'linha' : r.borda ? 'seta' : 'nada') + ') ' + r.tr.join('; ')); } ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); }
  { const { p, ctx } = await abrir(b, [466, 678], { nome: 'Diego', calmo: 1 }), r = await le(p); ok(!r.linha && !r.borda, 'sem alerta, nada amarelo no gráfico'); await ctx.close(); }
  for (const [v, q] of [[5.655, 'M'], [5.4, 'borda']]) { const { p, ctx } = await abrir(b, [1280, 800], { nome: 'Diego', calmo: 1, alertas: [v], ls: { 'spot-visual': 'azul' } }), s = await p.evaluate(() => { const tem = r => [...r.querySelectorAll('.gg'), ...[...r.querySelectorAll('*')].filter(e => e.shadowRoot).flatMap(e => tem(e.shadowRoot))], g = tem(document).find(e => e.getClientRects().length); return g ? g.innerHTML : ''; }); ok(s.includes('#EFC55E') && s.includes(v.toFixed(3).replace('.', ',')) && s.includes('data-al="borda"') === (q === 'borda'), 'computador com alerta em ' + v); await ctx.close(); }
});
parte('manhã, fechado, fim de semana e alerta batido', async b => {
  for (const [n, o, re, nao] of [['7h41', { dia: '2026-12-22', hora: '07:41', conta: true }, /O dólar fechou segunda DE LADO O dólar abre às 9h.*▼ 0,21% Segunda.*R\$ 56\.550/ /* 31/12: vale o último preço, das 18h, o mesmo das 18h20 abaixo */, /O dólar agora|Atualizado/], ['sábado', { dia: '2026-12-26', hora: '10:00', conta: true }, /O dólar fechou segunda em QUEDA O mercado está fechado hoje É fim de semana\. .*O dólar volta na segunda, 28\/12, às 9h\..*▼ 0,42% Segunda/, /O dólar agora|Atualizado/], ['18h20', { hora: '18:20', conta: true }, /O dólar hoje fechou DE LADO.*▼ 0,21% Hoje/, /O dólar agora/]]) {
    const { p, ctx } = await abrir(b, [402, 777], Object.assign({ foto: 1, calmo: 1 }, o)), t = ajuda(p), s = await t.agora();
    ok(re.test(s) && !nao.test(s), n + ': ' + s.slice(0, 260)); await t.foto('10-' + n); await t.limpo(''); await ctx.close();
  }
});

parte('nada cortado nem sobreposto nos iPhones', async b => {
  const LONGO = 'O Fed disse que não tem pressa para cortar os juros nos EUA. O dólar ganhou força no mundo todo e aqui subiu junto. Pagar USD 10 mil ficou uns R$ 180 mais caro que ontem à tarde.';
  for (const T of [[402, 777], [402, 758], [390, 844], [375, 728], [375, 667], [420, 912], [440, 956]]) for (const [n, o] of [['só acompanha', {}], ['tudo marcado', FEITO], ['texto longo', Object.assign({}, FEITO, { analise: LONGO })], ['sábado', Object.assign({}, FEITO, { dia: '2026-12-26', hora: '10:00' })], ['valor grande', { conta: { valor: 1250000, obj: 'paga', quem: 'empresa', tipo: 'pagar' }, alertas: [5.6] }]]) {
    const { p, ctx } = await abrir(b, T, Object.assign({ calmo: 1, espera: 700 }, o));
    const r = await p.evaluate(() => { const R = document.querySelector('#ag5').shadowRoot, q = s => R.querySelector(s), B = s => q(s).getBoundingClientRect(), out = [], v = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
      const nav = B('#nvc'), cl = q('#cl'); if (nav.bottom > innerHeight + 1) out.push('barra fora');
      [...R.querySelectorAll('#cl *,#nvc *')].forEach(e => { if (!e.children.length && e.textContent.trim() && v(e) && !e.closest('svg')) { const b = e.getBoundingClientRect(); if (b.right > innerWidth + 1 || b.left < -1) out.push('fora: ' + e.textContent.slice(0, 20)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.closest('#cnu')) out.push('cortado: ' + e.textContent.slice(0, 20)); } });
      // cada bloco abaixo do anterior, sem encostar: alto, gráfico, objetivo, lista e aviso
      const S = ['#cola', '#cst', '#ch1', '#ctx', '#cgr', '#cob', '#cli', '.leg'].filter(s => v(q(s)) && B(s).height); S.forEach((s, i) => { if (i && B(S[i - 1]).bottom > B(s).top + 1) out.push(S[i - 1] + ' encosta em ' + s); });
      const pares = [['#cola b', '#sp'], ['#cst', '#sp'], ['#cva', '#cpe'], ['#cnu', '#cva'], ['#cobn .a', '#cobz']]; pares.forEach(([a, b]) => { if (!v(q(a)) || !v(q(b))) return; const A = B(a), C = B(b); if (A.right > C.left + 1 && A.left < C.right && A.bottom > C.top + 6 && A.top < C.bottom - 6) out.push(a + ' encosta em ' + b); });
      // as duas linhas inteiras acima da barra sem rolar; só o aviso do pé pode ficar para rolar, e rolando ele aparece todo
      const L = [...R.querySelectorAll('#cli .ln')]; if (L.length !== 2 || L.some(e => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().bottom > nav.top + 1)) out.push('as duas linhas fora do lugar'); if (B('#cg').height < 60) out.push('gráfico baixo demais: ' + Math.round(B('#cg').height));
      cl.scrollTop = cl.scrollHeight; if (B('.leg').bottom > nav.top + 1) out.push('o aviso fica atrás da barra ' + Math.round(B('.leg').bottom - nav.top)); return out; }), f = await apagadas(p);
    ok(!r.length && !f.length && !p.erros.length, T.join('x') + ' ' + n + (r.length ? ': ' + r.slice(0, 4).join('; ') : '') + (f.length ? ' apagadas: ' + f.slice(0, 4).join(' | ') : '') + p.erros.join('|')); await ctx.close();
  }
});

(async () => {
  const b = await chromium.launch(), fila = partes.filter(x => !SO || (SO === '@caminhos' ? !/^(todos os objetivos|nada cortado)/.test(x[0]) : x[0].includes(SO)));
  const um = async () => { while (fila.length) { const [n, f] = fila.shift(), f0 = falhas; try { await f(b); } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); } if (falhas > f0) console.log('FALHA na parte: ' + n); } };
  await Promise.all([um(), um(), um()]); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Agora nova: tudo certo'); process.exit(falhas ? 1 : 0);
})();
