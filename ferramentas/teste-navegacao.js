// Teste de navegação do app (rodar antes de cada subida):
//   (cd <repo> && python3 -m http.server 8765 &) ; node ferramentas/teste-navegacao.js
// Abre o app no tamanho do iPhone (app instalado, 390x844), percorre os caminhos e confere que cada tela abre
// e fecha (X, Voltar, Fechar, toque fora, voltar do navegador) sem deixar nada cobrindo o app.
const { chromium, devices } = require('playwright');
const BASE = process.env.APP || 'http://localhost:8765/app/';
let falhas = 0, ok = 0;
const conta = (cond, nome, extra) => { if (cond) { ok++; } else { falhas++; console.log('FALHOU:', nome, extra || ''); } };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  const p = await ctx.newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  await p.addInitScript(() => {
    try { if (sessionStorage.getItem('nav-ok')) return; sessionStorage.setItem('nav-ok', '1'); } catch (e) { return; }
    localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999');
    localStorage.setItem('spot-usou', '{"tour":1}'); localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 }));
    localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 6.90, dir: 'acima', criadoEm: Date.now() }]));
    // recado de dado forte (ex.: Copom 1 h antes) depende do relógio real e cobre a tela: calado no teste
    var hj = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10); localStorage.setItem('spot-recados', JSON.stringify({ dia: hj, calar: true, ja: {}, n: 0, ult: 0 }));
  });
  await p.goto(BASE); await p.waitForTimeout(3500);

  // nada cobrindo o app: sem folha aberta, sem tela em roda, toque no meio cai no app
  const limpo = async (nome) => {
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const f = document.getElementById('folha'), roda = document.querySelector('.sroda'), tour = document.querySelector('.tour');
      const alvo = document.elementFromPoint(195, 420), doca = document.elementFromPoint(195, 800);
      return { folha: !!(f && !f.hidden), roda: !!roda, tour: !!(tour && tour.offsetParent), alvo: alvo ? (alvo.closest('#rolagem') ? 'app' : alvo.className || alvo.tagName) : null, doca: !!(doca && doca.closest('.doca')), bodyCls: document.body.className };
    });
    conta(!r.folha && !r.roda && !r.tour && r.alvo === 'app' && r.doca, nome + ': app livre depois de fechar', JSON.stringify(r));
  };
  const clica = async (sel, nome) => { const e = await p.$(sel); conta(!!e, nome + ': achou ' + sel); if (e) { await e.click(); await p.waitForTimeout(700); } return !!e; };
  const folhaAberta = async () => p.evaluate(() => { const f = document.getElementById('folha'); return !!(f && !f.hidden && f.classList.contains('aberta')); });
  const fecharFolhaFora = async () => { await p.mouse.click(195, 30); };

  // 1) as abas da doca (08/12: Agora e Mesa; Alertas é botão) e as telas que abrem pelo $pot (Vem aí, Consulta)
  // 10/12 (Diego): doca só Agora e Mesa; Vem aí aparece na doca só quando se chega nele deslizando; Alertas fica na linha da Faixa
  // 15/12 (Diego, redesenho): a doca passa a ter Agora, Mesa, Agenda (o Vem aí) e Meu dólar
  const nAbas = await p.$$eval('.doca .tabbar [role=tab]', l => l.filter(e => e.offsetParent).length);
  conta(nAbas === 4, 'doca com 4 abas (Agora, Mesa, Agenda, Meu dólar)', nAbas);
  for (let i = 0; i < nAbas; i++) {
    await p.click('.doca .tabbar [role=tab]:visible >> nth=' + i); await p.waitForTimeout(600);
    const vis = await p.evaluate(() => [...document.querySelectorAll('.pane')].filter(x => !x.hidden).map(x => x.id));
    conta(vis.length === 1, 'aba ' + i + ' mostra um painel', vis.join(','));
  }
  conta(!(await p.$('#t-mexeu')) && (await p.isVisible('#t-vem')) && (await p.isVisible('#t-meu')) && !(await p.$('#t-consulta')) && !(await p.isVisible('#t-alertas')), 'Mexeu, Consulta e Alertas fora da doca; Agenda e Meu dólar nela');
  await p.click('#t-agora'); await p.waitForTimeout(500);
  await clica('.fita-faixa .graf-alerta', 'Alertas na Faixa do dia'); conta(await folhaAberta(), 'Alertas abre a folha'); await fecharFolhaFora(); await limpo('alertas da faixa');
  // deslizar: Agora -> Mesa -> Vem aí (aparece na doca) -> Mesa -> Agora; em cima do gráfico não troca
  const desliza = async (dx, y) => { await p.evaluate(([dx, y]) => { if (y < 0) { for (let yy = 120; yy < 720; yy += 20) { const e = document.elementFromPoint(195, yy); if (e && e.closest('#rolagem') && !e.closest('.fig, .fita-graf, .mesa-cards, .mesa-chips, button, a')) { y = yy; break; } } } const el = document.elementFromPoint(195, y) || document.querySelector('#rolagem'); const T = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y }); el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [T(250)], changedTouches: [T(250)] })); el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [T(250 + dx)] })); }, [dx, y]); await p.waitForTimeout(500); return p.evaluate(() => [...document.querySelectorAll('.pane')].filter(x => !x.hidden).map(x => x.id).join(',')); };
  const yGraf = await p.evaluate(() => { const r = document.querySelector('#fig').getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
  conta(await desliza(-200, yGraf) === 'p-agora', 'deslizar no gráfico não troca de tela');
  conta(await desliza(-200, -1) === 'p-mesa', 'deslizar leva à Mesa');
  conta(await desliza(-200, -1) === 'p-vem', 'deslizar leva ao Vem aí');
  conta(await p.isVisible('#t-vem'), 'Vem aí aceso na doca');
  conta(await desliza(200, -1) === 'p-mesa' && (await p.isVisible('#t-vem')), 'voltar deslizando à Mesa (a Agenda fica na doca)');
  conta(await desliza(200, -1) === 'p-agora', 'voltar deslizando à Agora');
  await p.click('#t-agora'); await p.waitForTimeout(500);
  // Dia/Semana/Mês/Ano
  for (const m of ['semana', 'mes', 'ano', 'dia']) { const e = await p.$('[data-fita="' + m + '"]'); if (e) { await e.click(); await p.waitForTimeout(400); } }
  conta(erros.length === 0, 'sem erro de página nas abas', erros.join(' | '));

  // 2) painel da marca: cada item abre e fecha
  const itens = ['lado', 'vencs', 'falar']; // 08/12: menu da marca só com a parte gerencial (o resto fica no $pot)
  for (const it of itens) {
    await clica('[data-painel]', 'painel');
    conta(await folhaAberta(), 'painel abre');
    await clica('[data-pn="' + it + '"]', 'painel/' + it);
    if (it === 'lado') {
      await p.waitForTimeout(1500);
      conta(!!(await p.$('.sroda')), 'lado: tela do lado abriu');
      const x = await p.$('.sroda [data-sair]:not([hidden])');
      conta(!!x, 'lado: X visível');
      if (x) { await x.click(); await p.waitForTimeout(1200); }
      await limpo('painel/lado (X)');
      continue;
    }
    if (it === 'vem' || it === 'consulta') {
      await p.waitForTimeout(500);
      conta(await p.evaluate(a => !document.getElementById('p-' + a).hidden, it), it + ': abriu a tela');
      await clica('#p-' + it + ' [data-sub-volta]', it + ' voltar');
      conta(await p.evaluate(() => !document.getElementById('p-agora').hidden), it + ': Voltar volta para a Agora');
      await limpo('painel/' + it + ' (voltar)');
      continue;
    }
    if (it === 'mim' || it === 'mexeu') {
      await clica('#folha [data-pn="painel"]', it + ' voltar'); conta(await folhaAberta(), it + ': Voltar volta ao painel');
    }
    await fecharFolhaFora(); await limpo('painel/' + it + ' (toque fora)');
  }
  // fechar pelo botão Fechar/data-fechar onde existe
  await clica('[data-quem]', 'feito por'); const bf = await p.$('#folha [data-fechar]'); if (bf) await bf.click(); else await fecharFolhaFora(); await limpo('falar com a mesa');

  // 3) topo: avisos (candle), compartilhar, tour
  await clica('.fita-faixa [data-avisos]', 'avisos'); conta(await folhaAberta(), 'avisos abre'); await fecharFolhaFora(); await limpo('avisos');
  await clica('[data-tour]', 'tour'); await p.waitForTimeout(800);
  for (let k = 0; k < 20; k++) { const prox = await p.$('[data-tour-seg]'); if (!prox) break; await prox.click().catch(() => {}); await p.waitForTimeout(450); }
  const fimT = await p.$('[data-tour-sair]'); if (fimT) await fimT.click().catch(() => {});
  await p.click('#t-agora').catch(() => {}); await limpo('tour');

  // 4) menu do $pot (roda): abre, cada opção que abre resposta tem Voltar e X
  const abrirRoda = async () => { await p.evaluate(() => { const b = document.querySelector('#spot-slot .sw-botao, .spot-widget .sw-botao, .sw-botao'); b && b.click(); }); await p.waitForTimeout(1300); return !!(await p.$('.sroda')); };
  conta(await abrirRoda(), 'menu do $pot abre');
  await clica('.sroda .sr-fechar', 'menu X'); await limpo('menu do $pot (X)');
  conta(await abrirRoda(), 'menu do $pot abre de novo');
  await p.evaluate(() => { const f = document.querySelector('.sroda .sr-fundo'); f && f.click(); }); await limpo('menu do $pot (toque fora)');
  const nOp = await (async () => { await abrirRoda(); const n = await p.$$eval('.sroda .sr-op', l => l.length); await p.click('.sroda .sr-fechar').catch(() => {}); await p.waitForTimeout(800); return n; })();
  for (let i = 0; i < nOp; i++) {
    await abrirRoda();
    const ops = await p.$$('.sroda .sr-op'); if (!ops[i]) continue;
    await ops[i].evaluate(e => e.click()); await p.waitForTimeout(1500);
    const roda = await p.$('.sroda.on'), volta = roda && await p.$('.sroda [data-voltar]');
    const tela = await p.evaluate(() => { const r = document.querySelector('.sroda'); return r ? r.className + ' | ' + (r.querySelector('.sr-corpo') ? r.querySelector('.sr-corpo').textContent.slice(0, 40) : '') : 'fechou'; });
    if (roda && volta && await volta.isVisible()) { await volta.evaluate(e => e.click()); await p.waitForTimeout(800); conta(!!(await p.$('.sroda .sr-op')), 'menu opção ' + i + ': Voltar volta às opções', tela); await p.evaluate(() => { const x = document.querySelector('.sroda .sr-fechar'); x && x.click(); }); }
    else if (roda) { const x = await p.$('.sroda .sr-fechar'); if (x) await x.evaluate(e => e.click()); }
    await p.waitForTimeout(1200); if (await folhaAberta()) await fecharFolhaFora();
    await p.waitForTimeout(500); await p.click('#t-agora').catch(() => {});
    await limpo('menu opção ' + i);
  }

  // 5) voltar do navegador com folha aberta não deve deixar a folha presa
  await clica('[data-painel]', 'painel p/ voltar'); await p.goBack().catch(() => {}); await p.waitForTimeout(800);
  if (!(await p.$('#rolagem'))) { await p.goto(BASE); await p.waitForTimeout(3000); }
  await fecharFolhaFora(); await limpo('voltar do navegador');

  // 6) 08/12 (Diego): com um aviso da Mesa aberto, o $pot nunca some (acima do cartão ou pequeno no cabeçalho)
  await p.click('#t-mesa').catch(() => {}); await p.waitForTimeout(900);
  const nItens = await p.$$eval('#p-mesa [data-mesa-item]', a => a.length);
  for (let i = 0; i < Math.min(nItens, 8); i++) {
    await p.evaluate((i) => document.querySelectorAll('#p-mesa [data-mesa-item]')[i].click(), i); await p.waitForTimeout(900);
    const vis = await p.evaluate(() => {
      const sp = document.querySelector('.mi-spot'), fo = document.querySelector('#folha .folha'); if (!sp || !fo) return 'sem $pot';
      const r = sp.getBoundingClientRect(), rf = fo.getBoundingClientRect();
      if (r.width < 30 || r.top < 0 || r.bottom > innerHeight) return 'fora da tela ' + Math.round(r.top);
      if (!sp.classList.contains('mi-spot-p') && r.bottom - 10 > rf.top) return 'atrás do cartão';
      return '';
    });
    conta(!vis, '$pot visível no aviso ' + (i + 1), vis);
    await p.evaluate(() => { const x = document.querySelector('#folha [data-fechar]'); x && x.click(); }); await p.waitForTimeout(400);
  }
  await p.click('#t-agora').catch(() => {});

  conta(erros.length === 0, 'sem erro de página', erros.join(' | '));
  console.log('ok:', ok, 'falhas:', falhas);
  await b.close(); process.exit(falhas ? 1 : 0);
})();
