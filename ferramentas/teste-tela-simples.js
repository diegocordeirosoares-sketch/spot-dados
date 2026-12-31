// 18/12 (Diego): tela simples da Agora para leigos (prévia). Confere, em iPhone SE, 16 e 16 Pro Max (área segura):
// tudo numa tela só, sem rolar e acima do pino $ da doca; nada vaza para os lados; contorno do Meu objetivo na cor
// do bolso (quem paga: dólar mais barato = verde; quem recebe: vermelho); foto e nome da pessoa só na tela simples;
// sem foto, o botão de pôr a foto; a tela completa continua sendo a padrão; tom sem "feche o câmbio" nem produto.
// 20/12 (Diego): na Agora nova a tela simples saiu; ela só existe na Agora anterior (spot-agora = 'v2'), onde este teste roda.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-tela-simples.js
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
const FOTO = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
(async () => {
  const { chromium } = require('playwright');
  const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-manha.json'), 'utf8'));
  const b = await chromium.launch();
  async function abrir(w, h, ls, fix) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(fix || FIX) }));
    await ctx.route(/workers\.dev|awesomeapi/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-14T11:10:00-03:00').getTime() });
    await p.addInitScript(ls => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); localStorage.setItem('spot-agora', 'v2');
      Object.keys(ls).forEach(k => localStorage.setItem(k, ls[k])); }, ls);
    await p.goto(APP); await p.waitForTimeout(3500);
    return { p, ctx };
  }
  const conta = lado => JSON.stringify([{ id: 'v1', tipo: 'viagem', lado, valor: 3000, data: '2027-01-20', cotAnotada: 9, em: Date.parse('2026-12-10T12:00:00-03:00') }]);
  // 1. Cabe numa tela, nos três iPhones (altura = tela menos barra de status e indicador)
  for (const [nome, w, h] of [['iPhone SE', 375, 647], ['iPhone 16', 393, 759], ['iPhone 16 Pro Max', 430, 836]]) {
    const { p, ctx } = await abrir(w, h, { 'spot-tela': 'simples', 'spot-vencs': conta('paga') });
    const r = await p.evaluate(() => { const t = document.querySelector('.as-tela'), d = document.querySelector('.tabs-wrap.doca .tabbar'), rol = document.querySelector('#rolagem');
      if (!t) return null;
      return { fim: t.lastElementChild.getBoundingClientRect().bottom, doca: d ? d.getBoundingClientRect().top : innerHeight, rola: rol.scrollHeight > rol.clientHeight + 1,
        vaza: [...t.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length,
        bolso: (document.querySelector('.as-meu') || {}).className || '', eu: !!document.querySelector('.as-dolar [data-as-foto]'),
        txt: t.innerText }; });
    ok(!!r, nome + ': abre a tela simples');
    if (!r) { await ctx.close(); continue; }
    ok(!r.rola && r.fim <= r.doca - 20 + 1, nome + ': tudo numa tela, acima do pino da doca (fim ' + Math.round(r.fim) + ', doca ' + Math.round(r.doca) + ')');
    ok(r.vaza === 0, nome + ': nada vaza para os lados');
    ok(/bolso-bom/.test(r.bolso), nome + ': quem paga com dólar mais barato desde a anotação tem contorno verde');
    ok(r.eu, nome + ': sem foto, mostra o botão para pôr a foto');
    ok(!/feche o c[âa]mbio|\bACC\b|\bACE\b|\bNDF\b|D\+\d/i.test(r.txt), nome + ': tom sem "feche o câmbio", produto ou prazo');
    await ctx.close();
  }
  // 2. Quem recebe: o mesmo movimento é contra o bolso (vermelho). Foto e nome aparecem.
  { const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': conta('recebe'), 'spot-foto': FOTO, 'spot-nome': 'gabriel müller' });
    const r = await p.evaluate(() => ({ bolso: (document.querySelector('.as-meu') || {}).className || '', img: !!document.querySelector('.as-eu img'), nome: (document.querySelector('.as-eu-n') || {}).textContent || '' }));
    ok(/bolso-ruim/.test(r.bolso), 'quem recebe com dólar mais barato tem contorno vermelho');
    ok(r.img, 'com foto escolhida, a foto aparece no Dólar à vista');
    ok(r.nome === 'Gabriel', 'o primeiro nome aparece embaixo da foto: ' + r.nome);
    await ctx.close(); }
  // 3. A tela completa continua a padrão e não mostra a foto
  { const { p, ctx } = await abrir(393, 759, { 'spot-foto': FOTO, 'spot-nome': 'Gabriel' });
    const r = await p.evaluate(() => ({ simples: !!document.querySelector('.as-tela'), eu: !!document.querySelector('[data-as-foto]') }));
    ok(!r.simples, 'sem escolha, abre a tela completa');
    ok(!r.eu, 'a foto da pessoa só aparece na tela simples');
    await ctx.close(); }
  // 4. 18/12 noite (Diego, TestFlight): texto grande que não cabe nem com os cortes deixa rolar até o rodapé sair de trás da barra
  { const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': conta('paga') });
    await p.evaluate(() => { const e = document.querySelector('.as-entenda .as-tit'), x = document.createElement('div'); x.style.cssText = 'font-size:15px;line-height:1.4';
      x.textContent = 'O dólar abriu em alta com o exterior, virou depois do leilão do Banco Central e terminou perto da mínima do dia. '.repeat(5); e.after(x); dispatchEvent(new Event('resize')); });
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const rol = document.querySelector('#rolagem'); rol.scrollTop = 1e6; const t = document.querySelector('.as-tela'), d = document.querySelector('.tabs-wrap.doca .tabbar');
      return { fim: t.lastElementChild.getBoundingClientRect().bottom, doca: d ? d.getBoundingClientRect().top : innerHeight }; });
    ok(r.fim <= r.doca - 20 + 1, 'texto grande: a tela rola até o rodapé ficar acima da barra (fim ' + Math.round(r.fim) + ', doca ' + Math.round(r.doca) + ')');
    const tit = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.as-entenda .as-tit')).fontSize));
    ok(tit <= 24, 'título do Entenda ("Dólar de lado") com no máximo 24 px: ' + tit);
    await ctx.close(); }
  // 5. 18/12 noite (Diego): "Evite textos muito longos. Mas também não muito curtos. Priorizar tudo na mesma tela". Fala longa
  //    entra em frases inteiras (sem "…" no meio), cabe sem rolar e não some (iPhone 16 e 16 Pro)
  for (const [nome, w, h] of [['iPhone 16', 393, 759], ['iPhone 16 Pro', 402, 777]]) {
    const { p, ctx } = await abrir(w, h, { 'spot-tela': 'simples', 'spot-vencs': conta('paga') });
    await p.evaluate(() => { const li = document.querySelector('.as-motivos li.as-fala'); if (!li) return;
      li.dataset.orig = '<b class="as-m-r">Como foi</b>O dólar fechou em queda de 0,32%, a segunda seguida, e terminou perto da mínima do dia. O Banco Central fez leilão de linha pela manhã e o exterior ajudou à tarde. Lá fora os juros americanos recuaram depois do dado de inflação. Aqui o mercado acompanhou o fiscal e a votação do orçamento. Amanhã tem o IPCA-15.';
      dispatchEvent(new Event('resize')); });
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const t = document.querySelector('.as-tela'), d = document.querySelector('.tabs-wrap.doca .tabbar'), rol = document.querySelector('#rolagem'), li = t.querySelector('.as-motivos li.as-fala');
      const vis = li && getComputedStyle(li).display !== 'none' && getComputedStyle(li.parentNode).display !== 'none';
      return { fim: t.lastElementChild.getBoundingClientRect().bottom, doca: d.getBoundingClientRect().top, rola: rol.scrollHeight > rol.clientHeight + 1,
        vis, txt: li ? li.textContent.replace(/^Como foi/, '') : '' }; });
    ok(!r.rola && r.fim <= r.doca - 20 + 1, nome + ', fala longa: cabe numa tela sem rolar (fim ' + Math.round(r.fim) + ', doca ' + Math.round(r.doca) + ')');
    ok(r.vis && /^O dólar fechou em queda de 0,32%, a segunda seguida, e terminou perto da mínima do dia\./.test(r.txt), nome + ', fala longa: fica pelo menos a 1ª frase inteira');
    ok(/[.!?]$/.test(r.txt) && !/…$/.test(r.txt) && r.txt.length <= 230, nome + ', fala longa: termina em frase inteira e não passa de 220 letras (' + r.txt.length + ')');
    await ctx.close();
  }
  // 6. 18/12 noite (composição do GPT aprovada pelo Diego): finalidade escolhida com a outra opção na seta, selo com o período,
  //    alerta com a condição e ⓘ ao lado da data com a taxa de quando anotou
  { const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': conta('paga'), 'spot-alertas': JSON.stringify([{ valor: 5.78, dir: 'acima', criadoEm: Date.now() }]) });
    const r = await p.evaluate(() => ({ fin: (document.querySelector('.as-fin') || {}).textContent || '', per: (document.querySelector('.as-var2 small') || {}).textContent || '',
      al: (document.querySelector('.as-al-v') || {}).textContent || '', bt: (document.querySelector('[data-trocar-tela] span') || {}).textContent || '' }));
    ok(r.fin === 'Viagem', 'Meu objetivo mostra a finalidade escolhida: ' + r.fin);
    ok(/^(no dia|desde \S+)$/.test(r.per), 'o selo da variação diz o período: ' + r.per);
    ok(/Acima de\s*R\$ 5,78/.test(r.al), 'o alerta mostra a condição e a taxa: ' + r.al);
    ok(r.bt === 'Ver gráfico', 'o botão do topo diz Ver gráfico: ' + r.bt);
    const fundo = await p.evaluate(() => [getComputedStyle(document.querySelector('.as-entenda')).backgroundColor, getComputedStyle(document.querySelector('.as-meu')).backgroundColor]);
    ok(fundo[0] !== 'rgb(0, 0, 0)' && fundo[0] === fundo[1], 'Entenda com o fundo de antes, igual aos outros cartões, não o preto puro (Diego 19/12): ' + fundo[0]);
    const gap = await p.evaluate(() => { const b = document.querySelector('.as-dif span b'); return b ? parseFloat(getComputedStyle(b).marginRight) : 0; });
    ok(gap >= 3, 'R$ da diferença não fica colado em "mais barato": ' + gap);
    await p.click('[data-as-fin]'); await p.waitForTimeout(200);
    const ops = await p.evaluate(() => [...document.querySelectorAll('[data-as-fin-op]')].map(b => b.firstChild.textContent));
    ok(ops.length === 1 && ops[0] === 'Trocar para Recebimento', 'a seta mostra só a outra opção de lado (Recebimento): ' + ops.join(','));
    await p.mouse.click(5, 300); await p.waitForTimeout(200);
    const anot = await p.evaluate(() => { const b = document.querySelector('[data-as-anot]'); return b ? b.getAttribute('data-as-anot') + ' ' + b.textContent.trim() : ''; });
    ok(anot.indexOf('9,000') === 0, 'ⓘ sem texto ao lado da data guarda a taxa de quando anotou: ' + anot);
    await ctx.close(); }
  // 7. 19/12 (Diego): um caminho só, pela seta. Sem caneta no cartão. A seta troca o lado, edita a conta da tela ou escolhe
  //    outra conta; depois de salvar, a pessoa confirma qual conta aparece na tela inicial. Sem escolher, fica a que vence primeiro
  { const dois = JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-01-20', cotAnotada: 9, em: Date.parse('2026-12-10T12:00:00-03:00') },
      { id: 'v2', tipo: 'receber', lado: 'recebe', valor: 50000, data: '2027-03-10', cotAnotada: 9, em: Date.parse('2026-12-11T12:00:00-03:00') }]);
    const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': dois, 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'importa', valor: 0 }) });
    const card = () => p.evaluate(() => document.querySelector('.as-meu .as-origem').textContent.trim() + ' / ' + document.querySelector('.as-fin').textContent.trim());
    const folha = () => p.evaluate(() => [...document.querySelectorAll('[data-esc-conta]')].map(b => (b.classList.contains('on') ? '*' : '') + b.innerText.replace(/\s+/g, ' ')));
    ok(/300\.000 \/ Pagamento/.test(await card()), 'sem escolha, a tela inicial mostra a conta que vence primeiro: ' + await card());
    ok(!(await p.$('.as-meu .as-meio2 [data-as-editar], .as-meu .as-origem svg')), 'sem caneta no cartão (um caminho só, pela seta)');
    await p.click('[data-as-fin]'); await p.waitForTimeout(200);
    const ops = await p.evaluate(() => [...document.querySelectorAll('.as-fin-menu button')].map(b => b.firstChild.textContent));
    ok(ops.join('|') === 'Trocar para Recebimento|Editar esta conta|Escolher outra conta', 'a seta: trocar o lado, editar esta conta, escolher outra: ' + ops.join('|'));
    await p.click('[data-as-outras]'); await p.waitForTimeout(500);
    const f1 = await folha();
    ok(f1.length === 2 && /^\*Pagamento/.test(f1[0]) && /vence primeiro/.test(f1[0]), 'escolher outra conta lista as contas, com a que vence primeiro marcada: ' + f1.join(' | '));
    ok(!(await p.$('#folha .esc-feito')), 'só escolher outra conta não diz "Conta salva"');
    await p.click('[data-esc-conta="v2"]'); await p.waitForTimeout(300);
    ok(/300\.000 \/ Pagamento/.test(await card()), 'tocar na opção só marca; a tela muda depois do Salvar: ' + await card());
    await p.click('#folha [data-esc-salvar]'); await p.waitForTimeout(400);
    const pr1 = await p.evaluate(() => { const f = document.querySelector('#folha .esc-pronto'); return f ? f.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/Pronto, está salvo.*Recebimento.*Ver a tela inicial/.test(pr1), 'depois do Salvar, a confirmação mostra o que ficou na tela inicial: ' + pr1);
    await p.click('#folha .esc-pronto [data-fechar]'); await p.waitForTimeout(400);
    ok(/50\.000 \/ Recebimento/.test(await card()), 'a conta escolhida vai para a tela inicial: ' + await card());
    // editar a conta da tela e confirmar
    await p.click('[data-as-fin]'); await p.waitForTimeout(200); await p.click('.as-fin-menu [data-as-editar]'); await p.waitForTimeout(700);
    await p.fill('#folha #f-valor', '60.000');
    await p.evaluate(() => { window.__fechou = 0; const f = document.getElementById('folha'); new MutationObserver(() => { if (!f.classList.contains('aberta')) window.__fechou++; }).observe(f, { attributes: true }); });
    await p.click('#folha #f-ok'); await p.waitForTimeout(900);
    const f2 = await folha();
    const est = await p.evaluate(() => ({ fechou: window.__fechou, clara: document.getElementById('folha').classList.contains('clara'), feito: (document.querySelector('#folha .esc-feito') || {}).innerText || '', salvar: !!document.querySelector('#folha [data-esc-salvar]') }));
    ok(est.fechou === 0 && est.clara, 'da Sua conta para a escolha, a mesma folha clara continua aberta (um fluxo só): ' + JSON.stringify(est));
    ok(/Conta salva/.test(est.feito) && est.salvar, 'a escolha diz que a conta foi salva e tem botão Salvar: ' + JSON.stringify(est));
    ok(f2.length === 2 && f2.some(t => /Recebimento EDITADA US\$ 60 mil/i.test(t)), 'depois de salvar a edição, a pessoa confirma qual conta aparece: ' + f2.join(' | '));
    ok(/300\.000 \/ Pagamento/.test(await card()), 'enquanto não escolhe, fica a que vence primeiro: ' + await card());
    await p.click('[data-esc-conta="v2"]'); await p.click('#folha [data-esc-salvar]'); await p.waitForTimeout(400);
    await p.click('#folha .esc-pronto [data-fechar]'); await p.waitForTimeout(400);
    ok(/60\.000 \/ Recebimento/.test(await card()), 'escolhida a editada, ela aparece com o valor novo: ' + await card());
    // trocar o lado
    await p.evaluate(() => { SpotRoda.inicio = o => setTimeout(() => o.aoTerminar({ lado: 'recebe', objetivo: 'exporta', valor: 80000, data: '2027-02-15' }), 50); });
    await p.click('[data-as-fin]'); await p.waitForTimeout(200); await p.click('[data-as-fin-op]'); await p.waitForTimeout(1300);
    const f3 = await folha();
    ok(await p.evaluate(() => document.getElementById('folha').classList.contains('clara') && /Lado trocado e salvo/.test(document.querySelector('#folha .esc-feito').innerText)), 'depois de trocar o lado, a escolha vem na folha clara, dizendo que salvou');
    ok(f3.length === 3 && f3.some(t => /Recebimento NOVA US\$ 80 mil/i.test(t)), 'depois de trocar o lado, a pessoa confirma qual conta aparece: ' + f3.join(' | '));
    ok(/300\.000 \/ Pagamento/.test(await card()), 'a troca fica salva no objetivo e, sem escolha, a tela mostra a que vence primeiro: ' + await card());
    const salvo = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-vencs')).some(v => v.valor === 80000));
    ok(salvo, 'a conta nova da troca de lado fica salva no Meu objetivo');
    await ctx.close(); }
  // 8. 19/12 (Diego): a figura na cabeça do $pot segue a conta da tela inicial, não o objetivo do perfil (antes: chapéu de estudo com Pagamento na tela)
  { const dois = JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-01-20', cotAnotada: 9, em: Date.parse('2026-12-10T12:00:00-03:00') },
      { id: 'v2', tipo: 'receber', lado: 'recebe', valor: 50000, data: '2027-03-10', cotAnotada: 9, em: Date.parse('2026-12-11T12:00:00-03:00') }]);
    const fig = p => p.evaluate(() => { const sv = document.querySelector('svg.spot-svg'), sym = sv && sv.querySelector('[id$="v-note-mix"]'), h = sym ? [...sym.children].pop().innerHTML : ''; const m = h.match(/#A62E25|#1D4C9A/g) || []; const u = m[m.length - 1]; return u === '#A62E25' ? 'sai' : u === '#1D4C9A' ? 'entra' : '?'; /* a seta da figura vem por último; as cores antes são os degradês */ });
    const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': dois, 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'estudo', valor: 0 }) });
    await p.waitForTimeout(600);
    let f = await fig(p); ok(f === 'sai', 'com Pagamento na tela inicial, a cabeça do $pot mostra o dinheiro saindo (não o chapéu do perfil): ' + f);
    await p.click('[data-as-fin]'); await p.waitForTimeout(200); await p.click('[data-as-outras]'); await p.waitForTimeout(500);
    await p.click('[data-esc-conta="v2"]'); await p.click('#folha [data-esc-salvar]'); await p.waitForTimeout(500);
    f = await fig(p); ok(f === 'entra', 'escolhido o Recebimento, a cabeça muda para o dinheiro entrando: ' + f);
    await ctx.close(); }
  // 9. 19/12 (auditoria): a troca de lado DE VERDADE, sem atalho na roda. Abre já no lado pedido, não pergunta de novo
  //    Pessoa ou Empresa, o toque em Pessoa/Empresa não abre o cartão do Diego e, no fim, vem a pergunta da conta da tela
  { const um = JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-01-20', cotAnotada: 9, em: Date.parse('2026-12-10T12:00:00-03:00') }]);
    for (const quem of ['empresa', '']) {
      const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': um, 'spot-perfil': JSON.stringify(Object.assign({ lado: 'paga', objetivo: 'paga', valor: 0 }, quem ? { quem } : {})) });
      const tela = () => p.evaluate(() => { const t = document.querySelector('.sr-tela.on'); return t ? t.getAttribute('data-t') + ' ' + t.innerText.replace(/\s+/g, ' ') : ''; });
      await p.click('[data-as-fin]'); await p.waitForTimeout(250); await p.click('[data-as-fin-op]'); await p.waitForTimeout(1800);
      let t = await tela();
      if (quem) ok(/^1 /.test(t), 'quem já é empresa não responde de novo Pessoa ou Empresa: ' + t.slice(0, 60));
      else { ok(/^q /.test(t), 'perfil antigo sem a resposta pergunta Pessoa ou Empresa: ' + t.slice(0, 60)); await p.click('.sr-tela.on [data-quem="empresa"]'); await p.waitForTimeout(1600);
        ok(!(await p.$('#folha.aberta')), 'tocar em Empresa na entrada não abre o cartão do Diego por trás'); }
      await p.click('.sr-tela.on button:has-text("Continuar")'); await p.waitForTimeout(1800);
      t = await tela(); ok(/Seu lado Recebo/.test(t), '"Trocar para Recebimento" chega com Recebo escolhido (' + (quem || 'sem quem') + '): ' + t.slice(0, 50));
      await p.fill('.sr-tela.on [data-dig]', '80000'); await p.click('.sr-tela.on [data-dig-ok]'); await p.waitForTimeout(1000);
      await p.evaluate(() => { const x = document.querySelector('.sr-tela.on input[type=date]'); x.value = '2027-02-15'; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(600);
      await p.click('.sr-tela.on button:visible:has-text("Entrar")'); await p.waitForTimeout(2500);
      const pr = await p.$('.sr-tela.on button:visible'); if (pr) await pr.click(); await p.waitForTimeout(3000);
      const f = await p.evaluate(() => ((document.querySelector('#folha.aberta') || {}).innerText || '').replace(/\s+/g, ' '));
      ok(/Lado trocado e salvo.*Qual conta aparece na tela inicial/.test(f) && !/Cuida da mesa/.test(f), 'no fim da troca de verdade vem a pergunta da conta da tela (não o cartão do Diego): ' + f.slice(0, 90));
      await ctx.close(); }
  }
  // 10. 19/12 (auditoria): sem conta anotada o iPhone SE também cabe sem rolar; o recado do ⓘ some quando abre outra tela
  { const { p, ctx } = await abrir(375, 647, { 'spot-tela': 'simples', 'spot-vencs': '[]', 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 0 }) });
    await p.waitForTimeout(800);
    ok(!(await p.evaluate(() => document.querySelector('#p-agora').classList.contains('as-rola'))), 'iPhone SE sem conta: cabe sem rolar');
    await ctx.close(); }
  { const um = JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-01-20', cotAnotada: 9, em: Date.parse('2026-12-10T12:00:00-03:00') }]);
    const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': um, 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 0 }) });
    await p.click('[data-as-anot]'); await p.waitForTimeout(400);
    const antes = await p.evaluate(() => !!document.querySelector('#sroda-recado.on'));
    await p.click('[data-mu-alerta]'); await p.waitForTimeout(600);
    const depois = await p.evaluate(() => !!document.querySelector('#sroda-recado.on'));
    ok(antes && !depois, 'o recado "Taxa quando você anotou" some quando abre outra tela: ' + antes + '/' + depois);
    await ctx.close(); }
  // 11. 19/12 (Diego, foto do iPhone): com 4 casas (5,6782) a etiqueta "desde quinta" encostava no número, e a linha
  //     "desde" do Meu objetivo sumia com a conta anotada há pouco. Agora: respiro de 8 px ou mais e a linha sempre aparece
  { const fix4 = JSON.parse(JSON.stringify(FIX)); fix4.cotacao.valor = 5.6782; fix4.cotacao.casas = 4;
    for (const [nome, w, h] of [['iPhone SE', 375, 647], ['iPhone 16', 393, 759], ['iPhone 16 Pro', 402, 777], ['iPhone 16 Pro Max', 430, 836]]) {
      const conta = JSON.stringify([{ id: 'v9', tipo: 'pagar', lado: 'paga', valor: 850000, data: '2027-01-10', cotAnotada: 5.6782, em: Date.parse('2026-12-14T11:00:00-03:00') }]);
      const { p, ctx } = await abrir(w, h, { 'spot-tela': 'simples', 'spot-vencs': conta, 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 0 }) }, fix4);
      await p.waitForTimeout(600);
      const r = await p.evaluate(() => { const b = document.querySelector('.as-preco > b'), v = document.querySelector('.as-var2');
        return { preco: b.textContent, gap: Math.round(v.getBoundingClientRect().left - (b.getBoundingClientRect().left + b.scrollWidth)), dif: (document.querySelector('.as-meu .as-dif') || {}).textContent || '' }; });
      ok(r.preco === '5,6782' && r.gap >= 8, nome + ': etiqueta da variação não encosta no número com 4 casas (' + r.gap + ' px)');
      ok(/R\$ 0 sem mudança desde/.test(r.dif), nome + ': conta anotada há pouco continua com a linha "desde": ' + r.dif);
      await ctx.close(); } }
  // 12. 19/12 (Diego): conta vencida avisa no quadro ("Sua conta venceu em dd/mm") e o iPhone recebe o aviso no dia do
  //     vencimento, às 9h, pela mesma ponte do relógio da checklist. Ao abrir o app sem avisos liberados, nada é marcado
  { const venc = JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2026-12-10', cotAnotada: 9, em: Date.parse('2026-12-01T12:00:00-03:00') }]);
    const { p, ctx } = await abrir(393, 759, { 'spot-tela': 'simples', 'spot-vencs': venc, 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 0 }) });
    const q = await p.evaluate(() => (document.querySelector('.as-meu') || {}).innerText || '');
    ok(/Sua conta venceu em 10\/12/.test(q) && /Pagamento · US\$ 300 mil/.test(q) && /Anotar a próxima conta/.test(q), 'conta vencida: o quadro diz que venceu e oferece anotar a próxima: ' + q.replace(/\s+/g, ' '));
    await ctx.close(); }
  { const um = JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-01-20', cotAnotada: 9, em: Date.parse('2026-12-10T12:00:00-03:00') }]);
    const ctx = await b.newContext({ viewport: { width: 393, height: 759 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(FIX) }));
    await ctx.route(/workers\.dev|awesomeapi/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
    await ctx.addInitScript(() => { window.__ped = []; window.SpotNativo = Object.assign(window.SpotNativo || {}, { pedir: (t, m) => { window.__ped.push([t, m]); return Promise.resolve({ ok: true }); } }); });
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-14T11:10:00-03:00').getTime() });
    await p.addInitScript(um => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); localStorage.setItem('spot-tela', 'simples'); localStorage.setItem('spot-agora', 'v2');
      localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 0 })); localStorage.setItem('spot-vencs', um); }, um);
    await p.goto(APP); await p.waitForTimeout(4500);
    const lemb = () => p.evaluate(() => window.__ped.filter(x => /^lembrete/.test(x[0])));
    ok((await lemb()).length === 0, 'ao abrir o app sem avisos liberados, nenhum aviso é marcado de surpresa');
    await p.click('[data-as-fin]'); await p.waitForTimeout(200); await p.click('.as-fin-menu [data-as-editar]'); await p.waitForTimeout(700);
    await p.fill('#folha #f-valor', '320.000'); await p.click('#folha #f-ok'); await p.waitForTimeout(600);
    const l = (await lemb()).filter(x => x[0] === 'lembrete' && x[1].lembrete === 'venc-v1')[0];
    ok(l && l[1].dia === '2027-01-20' && l[1].hora === 9 && /^O seu pagamento lá fora vence hoje\./.test(l[1].texto) && !/US\$|320/.test(l[1].texto), 'ao salvar a conta, o iPhone marca o aviso do vencimento (dia, 9h, texto): ' + JSON.stringify(l && l[1]));
    await ctx.close(); }
  await b.close();
  console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.log('ERRO', e); process.exit(1); });
